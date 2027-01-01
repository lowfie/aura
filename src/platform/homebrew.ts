/**
 * The TV without Home Chooser: Homebrew Channel, which a rooted TV has anyway, asks it with root rights.
 * It answers once and does not report changes, so the lists are read again when Aura comes into view.
 */
import './vendor/homechooser.js';

export const HOMEBREW_CHANNEL_ID = 'org.webosbrew.hbchannel';
export const EXEC_URI = 'luna://org.webosbrew.hbchannel.service/exec';
const APPS_URI = 'luna://com.webos.applicationManager';
const INPUTS_URI = 'luna://com.webos.service.eim/getAllInputStatus';

interface ExecReply {
  returnValue?: boolean;
  errorText?: string;
  stdoutString?: string;
  stdoutBytes?: string;
}

interface InputDevice {
  id: string;
  appId: string;
  label?: string;
  connected?: boolean;
}

export const readLaunchPoints = async (): Promise<HomeChooser.LaunchPoint[]> =>
  (await ask<{ launchPoints: HomeChooser.LaunchPoint[] }>(`${APPS_URI}/listLaunchPoints`)).launchPoints;

export const readRunning = async (): Promise<HomeChooser.RunningApp[]> =>
  (await ask<{ running: HomeChooser.RunningApp[] }>(`${APPS_URI}/running`)).running;

export const readInputs = async (): Promise<HomeChooser.Input[]> =>
  (await ask<{ devices: InputDevice[] }>(INPUTS_URI)).devices.map(({ id, appId, label, connected }) => ({
    id: appId,
    inputId: id,
    label,
    connected,
    params: {},
  }));

export const closeRunning = async (id: string): Promise<unknown> => ask(`${APPS_URI}/closeByAppId`, { id });

/** A picture of another app, as a data URL. */
export async function readPicture(path: string): Promise<string> {
  const { stdoutBytes } = await execute(`cat ${quote(path)}`);
  return `data:${path.endsWith('.svg') ? 'image/svg+xml' : 'image/png'};base64,${stdoutBytes ?? ''}`;
}

/** One question to a service of the TV. */
async function ask<T>(uri: string, parameters: object = {}): Promise<T> {
  const { stdoutString = '' } = await execute(`luna-send -n 1 ${quote(uri)} ${quote(JSON.stringify(parameters))}`);
  const reply = JSON.parse(stdoutString) as T & { returnValue?: boolean; errorText?: string };
  if (reply.returnValue !== true) throw new Error(reply.errorText ?? `${uri} refused`);
  return reply;
}

async function execute(command: string): Promise<ExecReply> {
  const reply = (await HomeChooser.lunaCall(EXEC_URI, { command })) as ExecReply;
  if (reply.returnValue !== true) throw new Error(reply.errorText ?? 'Homebrew Channel refused');
  return reply;
}

/** One word for the shell, whatever is in it. */
const quote = (word: string): string => `'${word.replace(/'/g, `'\\''`)}'`;
