export type Child = Node | string | null | undefined | false;
type Attributes = Record<string, string>;

const isAttributes = (value: Child | Attributes): value is Attributes =>
  typeof value === 'object' && value !== null && !(value instanceof Node);

/**
 * Creates an element: `h('div.card.wide', { title: 'Hi' }, child, 'text')`.
 * The attributes can be left out. Strings are set as text, never as HTML.
 */
export function h(spec: string, ...args: (Child | Attributes)[]): HTMLElement {
  const [tag, ...classes] = spec.split('.');
  const element = document.createElement(tag);
  if (classes.length) element.className = classes.join(' ');
  for (const arg of args) {
    if (!arg) continue;
    if (isAttributes(arg)) {
      for (const [name, value] of Object.entries(arg)) element.setAttribute(name, value);
    } else {
      element.append(arg);
    }
  }
  return element;
}

/** A canvas with this many pixels; how large it is shown is up to the styles. */
export function canvasOf(width: number, height: number, className = ''): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height, className });
  return canvas;
}

/** Looks up an element that index.html is known to contain. */
export function byId(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`index.html has no #${id}`);
  return element;
}
