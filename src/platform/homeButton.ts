/**
 * The Home button while Aura is in front. The TV then does not open its home screen again: it gives the key to the
 * app, but only to one that has asked for it, and it looks at that only when the app comes to the front.
 */
import { tv } from './homeChooser';

const HOME_KEY = '_WEBOS_ACCESS_POLICY_KEYS_HOME';

interface SystemWindow {
  setProperty?: (name: string, value: string) => void;
}

/**
 * Since webOS 25 (Chrome 120) Home leaves an app that has asked just the same, so Aura asks before it is seen.
 * Older TVs may leave it all to the app, which is right only for the chosen home screen.
 */
const canAskAtOnce = Number(/Chrome\/(\d+)/.exec(navigator.userAgent)?.[1]) >= 120;

export function askForHomeKey(): void {
  const { PalmSystem } = window as { PalmSystem?: { window?: SystemWindow } };
  PalmSystem?.window?.setProperty?.(HOME_KEY, String(canAskAtOnce || tv.isHome));
}
