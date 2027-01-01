/** Things Aura asks the TV to do. Each resolves to whether the TV accepted. */
import { closeRunning, HOMEBREW_CHANNEL_ID } from './homebrew';
import { markRunning, refreshTv, tv } from './homeChooser';

const LAUNCH_URI = 'luna://com.webos.applicationManager/launch';
export const TV_SETTINGS_APP = 'com.palm.app.settings';

async function succeeds(name: string, call: Promise<unknown>): Promise<boolean> {
  try {
    await call;
    return true;
  } catch (error) {
    console.warn(name, error);
    return false;
  }
}

export async function launchApp(id: string, params?: object): Promise<boolean> {
  try {
    const reply = await HomeChooser.lunaCall(LAUNCH_URI, params ? { id, params } : { id });
    return reply.returnValue === true;
  } catch (error) {
    console.warn('launch', id, error);
    return false;
  }
}

/** Opens Home Chooser or, where it is not installed, Homebrew Channel, which offers it. */
export const openHomeChooser = async (): Promise<boolean> =>
  (await launchApp(HomeChooser.HOME_CHOOSER_ID)) || launchApp(HOMEBREW_CHANNEL_ID);

/** Opens Home Chooser's question whether Aura should become the home screen. */
export async function requestHome(): Promise<boolean> {
  const accepted = await succeeds('requestHome', HomeChooser.requestHome());
  void refreshTv();
  return accepted;
}

/** Home Chooser closes apps only for the chosen home screen; otherwise Homebrew Channel does it. */
export async function closeApp(id: string): Promise<boolean> {
  markRunning(id, false);
  const isClosed = await succeeds('closeApp', tv.isHome ? HomeChooser.closeApp({ id }) : closeRunning(id));
  if (!isClosed) markRunning(id, true);
  return isClosed;
}

/** The TV asks the owner to confirm. */
export const uninstallApp = (id: string): Promise<boolean> =>
  succeeds('uninstallApp', HomeChooser.uninstallApp({ id }));
