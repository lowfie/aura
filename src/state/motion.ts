/**
 * How much moves on the screen. By itself it follows the TV: new ones get everything, old ones only what the
 * graphics chip does alone, and any TV that cannot keep up gets less.
 */
import { isOldTv } from '../core/oldBrowser';
import { createSignal } from '../core/signal';
import { settings } from './settings';

/**
 * rich: also falling snow, flowing wallpapers, tiles that come in one by one.
 * calm: slides and the highlight. reduced: nothing.
 */
export type Motion = 'rich' | 'calm' | 'reduced';

let pace: Motion = isOldTv ? 'calm' : 'rich';

/** The TV turned out to be slower than expected. */
export const paceChanged = createSignal();

export const motion = (): Motion => (settings.motion === 'auto' ? pace : settings.motion);
export const isRich = (): boolean => motion() === 'rich';
/** Short movements of what is a layer anyway. */
export const isMoving = (): boolean => motion() !== 'reduced';

/** One step less, until the next start. What the user has chosen by hand stays. */
export function slowDown(): void {
  if (settings.motion !== 'auto' || pace === 'reduced') return;
  pace = pace === 'rich' ? 'calm' : 'reduced';
  paceChanged.emit();
}
