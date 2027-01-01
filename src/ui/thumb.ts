/** A light patch that slides under the highlighted button of a group: one layer for all of them. */

/** Comes from nowhere in place instead of flying in. Measures are read before anything is written. */
export function placeThumb(thumb: HTMLElement, target: HTMLElement | null | undefined, isBright: boolean): void {
  thumb.classList.toggle('on', !!target);
  thumb.classList.toggle('bright', isBright);
  if (!target) return;
  const { offsetLeft: x, offsetTop: y, offsetWidth: width, offsetHeight: height } = target;
  const isNew = !thumb.style.width;
  if (isNew) thumb.style.transition = 'none';
  thumb.style.width = `${width}px`;
  thumb.style.height = `${height}px`;
  thumb.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  if (!isNew) return;
  void thumb.offsetWidth;
  thumb.style.transition = '';
}
