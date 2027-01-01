/** A light patch that slides under the highlighted button of a group: one layer for all of them. */
import { FOCUSED_CLASS } from '../core/focus';

/**
 * Puts it under the highlighted button, or else under the active one. The first time it is simply there instead of
 * flying in. Measures are read before anything is written.
 */
export function placeThumb(thumb: HTMLElement, group: ParentNode, button: string): void {
  const highlighted = group.querySelector<HTMLElement>(`${button}.${FOCUSED_CLASS}`);
  const target = highlighted ?? group.querySelector<HTMLElement>(`${button}.active`);
  thumb.classList.toggle('on', !!target);
  thumb.classList.toggle('bright', !!highlighted);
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
