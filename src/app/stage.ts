import { byId } from '../core/dom';
import { currentStage } from '../core/screen';

/** Fits the layout into the window. What is left at the sides of other formats is for the wallpaper. */
export function fitStage(): void {
  const { left, top, scale } = currentStage();
  const { style } = byId('stage');
  style.transform = scale === 1 && !left && !top ? '' : `translate(${left}px, ${top}px) scale(${scale})`;
  style.setProperty('--spare-x', `${left / scale}px`);
  style.setProperty('--spare-y', `${top / scale}px`);
}
