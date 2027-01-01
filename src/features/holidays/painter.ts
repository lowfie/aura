/**
 * Draws the particles on their canvas. With WebGL all of them are one command for the graphics chip. On an ordinary
 * canvas each is a command of its own, and on a TV that takes half of the time there is for a frame.
 */
import type { Particle } from './particle';
import { sprite } from './sprites';

export interface Painter {
  /** Replaces what is on the canvas. The resolution is the canvas's share of the layout's size. */
  paint: (particles: Particle[], resolution: number) => void;
  /** Gives back what the graphics chip holds for it. */
  dispose?: () => void;
}

export const createPainter = (canvas: HTMLCanvasElement): Painter => quickPainter(canvas) ?? plainPainter(canvas);

// ---- one command for each particle ----

function plainPainter(canvas: HTMLCanvasElement): Painter {
  const context = canvas.getContext('2d');
  return {
    paint(particles, resolution) {
      if (!context) return;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      for (const { drawing, x, y, size, opacity, angle } of particles) {
        const { image } = sprite(drawing);
        if (!image) continue;
        const cos = Math.cos(angle) * resolution;
        const sin = Math.sin(angle) * resolution;
        context.setTransform(cos, sin, -sin, cos, x * resolution, y * resolution);
        context.globalAlpha = opacity;
        context.drawImage(image, -size / 2, -size / 2, size, size);
      }
    },
  };
}

// ---- one command for all ----

/** All pictures share one texture: a sheet of cells, each as large as a sprite. */
const CELL = 128;
const COLUMNS = 8;
const ROWS = 4;
/** More than the largest scene and everything that is thrown about. */
const MAX_PARTICLES = 640;
/** x, y, place on the sheet across and down, opacity. */
const NUMBERS = 5;
/** Two triangles for the four corners. */
const TRIANGLES = [0, 1, 2, 2, 1, 3];

const CORNERS = `
  attribute vec2 place;
  attribute vec3 look;
  uniform vec2 size;
  varying vec3 shown;
  void main() {
    gl_Position = vec4(place.x / size.x * 2.0 - 1.0, 1.0 - place.y / size.y * 2.0, 0.0, 1.0);
    shown = look;
  }`;
const PIXELS = `
  precision mediump float;
  uniform sampler2D sheet;
  varying vec3 shown;
  void main() {
    gl_FragColor = texture2D(sheet, shown.xy, -0.8) * shown.z; // a sharper copy than the chip would take
  }`;

type PaintAll = Painter['paint'];

/** Null when the TV has no WebGL. */
function quickPainter(canvas: HTMLCanvasElement): Painter | null {
  const gl = canvas.getContext('webgl', { antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  let paintAll = prepare(gl);
  // The TV takes the memory of an app in the background; then all has to be made again.
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    paintAll = null;
  });
  canvas.addEventListener('webglcontextrestored', () => (paintAll = prepare(gl)));
  return {
    paint: (particles, resolution) => paintAll?.(particles, resolution),
    dispose: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}

function prepare(gl: WebGLRenderingContext): PaintAll | null {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, CORNERS],
    [gl.FRAGMENT_SHADER, PIXELS],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);

  const numbers = new Float32Array(MAX_PARTICLES * 4 * NUMBERS);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, numbers.byteLength, gl.DYNAMIC_DRAW);
  const order = Uint16Array.from({ length: MAX_PARTICLES * 6 }, (_, i) => Math.floor(i / 6) * 4 + TRIANGLES[i % 6]);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
  const step = NUMBERS * numbers.BYTES_PER_ELEMENT;
  for (const [name, count, offset] of [
    ['place', 2, 0],
    ['look', 3, 2],
  ] as const) {
    const attribute = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, count, gl.FLOAT, false, step, offset * numbers.BYTES_PER_ELEMENT);
  }
  const size = gl.getUniformLocation(program, 'size');
  const cellOf = createSheet(gl);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // the pictures carry their transparency in their colours already

  return (particles, resolution) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(size, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    let count = 0;
    for (const particle of particles) {
      const cell = cellOf(particle.drawing);
      if (cell === null || count === MAX_PARTICLES) continue;
      write(numbers, count++, particle, resolution, cell);
    }
    if (!count) return;
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, numbers.subarray(0, count * 4 * NUMBERS));
    gl.drawElements(gl.TRIANGLES, count * 6, gl.UNSIGNED_SHORT, 0);
  };
}

/** The four corners of one particle. */
function write(
  numbers: Float32Array,
  index: number,
  { x, y, size, opacity, angle }: Particle,
  resolution: number,
  cell: number,
): void {
  const cos = (Math.cos(angle) * size * resolution) / 2;
  const sin = (Math.sin(angle) * size * resolution) / 2;
  const column = cell % COLUMNS;
  const row = Math.floor(cell / COLUMNS);
  let at = index * 4 * NUMBERS;
  for (let corner = 0; corner < 4; corner++) {
    const right = corner % 2;
    const down = corner >> 1;
    const across = right * 2 - 1;
    const along = down * 2 - 1;
    numbers[at++] = x * resolution + across * cos - along * sin;
    numbers[at++] = y * resolution + across * sin + along * cos;
    numbers[at++] = (column + right) / COLUMNS;
    numbers[at++] = (row + down) / ROWS;
    numbers[at++] = opacity;
  }
}

/** Puts pictures on the sheet when they are needed for the first time. Null while a picture is still loading. */
function createSheet(gl: WebGLRenderingContext): (drawing: string) => number | null {
  const cells = new Map<string, number>();
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  const [width, height] = [COLUMNS * CELL, ROWS * CELL];
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  // Smaller copies of the sheet: a flake is a tenth of its picture, and would flicker without them.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return (drawing) => {
    const known = cells.get(drawing);
    if (known !== undefined) return known;
    const { image } = sprite(drawing);
    if (!image || cells.size === COLUMNS * ROWS) return null; // there are fewer pictures than cells
    const cell = cells.size;
    cells.set(drawing, cell);
    const [left, top] = [(cell % COLUMNS) * CELL, Math.floor(cell / COLUMNS) * CELL];
    gl.texSubImage2D(gl.TEXTURE_2D, 0, left, top, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    return cell;
  };
}
