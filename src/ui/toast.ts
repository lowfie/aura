import { byId } from '../core/dom';

const SHOWN_MS = 3200;
let hideTimer = 0;

/** Shows a short message at the bottom of the screen; one that stays is there until `hideToast`. */
export function toast(text: string, { stays = false } = {}): void {
  const element = byId('toast');
  element.textContent = text;
  element.classList.add('on');
  clearTimeout(hideTimer);
  if (!stays) hideTimer = window.setTimeout(hideToast, SHOWN_MS);
}

export function hideToast(): void {
  clearTimeout(hideTimer);
  byId('toast').classList.remove('on');
}
