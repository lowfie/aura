/** Boxes, texts and icons for the drawing of a screen, see sketch.ts. Measures are those of the 1920 x 1080 stage. */
import { pictureOf, svgUrl, type Picture } from '../../core/images';
import { STAGE_HEIGHT } from '../../core/screen';
import { iconMarkup, type IconName } from '../../ui/icons';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextStyle {
  size: number;
  weight?: number;
  color?: string;
  align?: CanvasTextAlign;
  family?: string;
  /** Space between the letters, in em like in CSS. */
  gap?: string;
  /** Longer texts are cut off. */
  width?: number;
}

export interface Pen {
  /** Null until it has loaded; then `onLoad` is called. */
  picture: (url: string, height: number) => Picture | null;
  fillBox: (box: Box, corner: number, color: string | CanvasGradient) => void;
  /** Light from above on glass and tiles. */
  shine: (box: Box, corner: number, strength: number, height?: number) => void;
  circle: (x: number, y: number, r: number, color: string) => void;
  drawIcon: (name: IconName, x: number, y: number, size: number, color: string) => void;
  text: (content: string, x: number, y: number, style: TextStyle) => void;
  textWidth: (content: string, style: TextStyle) => number;
  outline: (content: string, x: number, y: number, style: TextStyle) => void;
}

export function createPen(context: CanvasRenderingContext2D, textColor: string, onLoad: () => void): Pen {
  const scale = context.canvas.height / STAGE_HEIGHT;
  const picture = (url: string, height: number) => pictureOf(url, height * scale, onLoad);

  function fillBox({ x, y, width, height }: Box, corner: number, color: string | CanvasGradient): void {
    const r = Math.min(corner, height / 2, width / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + width, y, x + width, y + height, r);
    context.arcTo(x + width, y + height, x, y + height, r);
    context.arcTo(x, y + height, x, y, r);
    context.arcTo(x, y, x + width, y, r);
    context.fillStyle = color;
    context.fill();
  }

  function shine(box: Box, corner: number, strength: number, height = 120): void {
    const light = context.createLinearGradient(0, box.y, 0, box.y + height);
    light.addColorStop(0, `rgba(255, 255, 255, ${strength})`);
    light.addColorStop(1, 'rgba(255, 255, 255, 0)');
    fillBox(box, corner, light);
  }

  function circle(x: number, y: number, r: number, color: string): void {
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fillStyle = color;
    context.fill();
  }

  function drawIcon(name: IconName, x: number, y: number, size: number, color: string): void {
    const art = picture(svgUrl(iconMarkup(name, color)), size);
    if (art) context.drawImage(art.image, x - size / 2, y - size / 2, size, size);
  }

  function setFont({ size, weight = 500, family = 'Inter', align = 'left', gap = '0em' }: TextStyle): void {
    context.font = `${weight} ${size}px '${family}', Inter, sans-serif`;
    context.textAlign = align;
    context.letterSpacing = `${parseFloat(gap) * size}px`;
  }

  function textWidth(content: string, style: TextStyle): number {
    setFont(style);
    return context.measureText(content).width;
  }

  function text(content: string, x: number, y: number, style: TextStyle): void {
    setFont(style);
    context.fillStyle = style.color ?? textColor;
    context.fillText(shorten(content, style.width), x, y);
  }

  function outline(content: string, x: number, y: number, style: TextStyle): void {
    setFont(style);
    context.strokeStyle = style.color ?? textColor;
    context.lineWidth = 5;
    context.strokeText(content, x, y);
  }

  function shorten(content: string, width = Infinity): string {
    if (context.measureText(content).width <= width) return content;
    let length = content.length - 1;
    while (length > 1 && context.measureText(`${content.slice(0, length)}…`).width > width) length--;
    return `${content.slice(0, length)}…`;
  }

  return { picture, fillBox, shine, circle, drawIcon, text, textWidth, outline };
}
