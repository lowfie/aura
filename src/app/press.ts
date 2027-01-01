/** From this on a press of OK or of the pointer is a long one. */
export const HOLD_MS = 550;

let pressed: HTMLElement | null = null;

/** Shows at once that a press has arrived; what it does comes only with the release. */
export function showPress(element: HTMLElement | null): void {
  pressed?.classList.remove('pressed');
  pressed = element;
  pressed?.classList.add('pressed');
}
