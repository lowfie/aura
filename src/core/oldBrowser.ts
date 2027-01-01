/**
 * Adds what the launcher uses and the browsers of webOS 5 and 6 (Chrome 68 and 79) lack.
 * The build translates new syntax; functions and the gap between flex items are missing all the same.
 * It is imported before everything else.
 */

/** webOS 6 and older: these TVs are also much slower. */
export const isOldTv = !CSS.supports('inset', '0px');

function add(target: object, name: string, value: unknown): void {
  if (!(name in target)) Object.defineProperty(target, name, { value, configurable: true, writable: true });
}

add(Array.prototype, 'flatMap', function <T, U>(this: T[], make: (item: T, index: number, all: T[]) => U | U[]): U[] {
  return ([] as U[]).concat(...this.map(make));
});

add(String.prototype, 'replaceAll', function (this: string, search: string, replacement: string): string {
  return this.split(search).join(replacement);
});

const replaceChildren = function (this: Element, ...children: (Node | string)[]): void {
  while (this.lastChild) this.lastChild.remove();
  this.append(...children);
};
add(Element.prototype, 'replaceChildren', replaceChildren);

/** Never settles when the animation is cancelled; the real one fails then. */
function finished(this: Animation): Promise<Animation> {
  if (this.playState === 'finished') return Promise.resolve(this);
  return new Promise((resolve) => this.addEventListener('finish', () => resolve(this), { once: true }));
}
if (!('finished' in Animation.prototype)) {
  Object.defineProperty(Animation.prototype, 'finished', { get: finished, configurable: true });
}

/** An animation may begin or end in whatever state the element has. Before Chrome 84 that state must be written out. */
function completeFrames(element: Element, frames: Keyframe[]): Keyframe[] {
  const names = new Set<string>();
  for (const frame of frames) Object.keys(frame).forEach((name) => names.add(name));
  ['offset', 'easing', 'composite'].forEach((name) => names.delete(name));
  const style = getComputedStyle(element);
  const own: Keyframe = {};
  names.forEach((name) => (own[name] = style.getPropertyValue(name)));
  return frames.map((frame, i) => (i === 0 || i === frames.length - 1 ? { ...own, ...frame } : frame));
}

function takesPartialFrames(): boolean {
  try {
    document
      .createElement('i')
      .animate([{ opacity: 0 }, {}], 1)
      .cancel();
    return true;
  } catch {
    return false;
  }
}
if (!takesPartialFrames()) {
  // eslint-disable-next-line @typescript-eslint/unbound-method -- called with the element below
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (frames, options) {
    return animate.call(this, Array.isArray(frames) ? completeFrames(this, frames) : frames, options);
  };
}

/** `CSS.supports('gap')` is also true where only grids have it, so it is measured. See noFlexGap.css. */
function hasFlexGap(): boolean {
  const probe = document.createElement('div');
  probe.className = 'flex-gap-probe';
  probe.append(document.createElement('i'), document.createElement('i'));
  document.body.append(probe);
  const height = probe.scrollHeight;
  probe.remove();
  return height > 0;
}
document.documentElement.classList.toggle('no-flex-gap', !hasFlexGap());
