/** Network state from webOS's connection manager. */
import { createSignal } from '../core/signal';
import { isDemo } from './demo';

export interface Network {
  kind: 'wifi' | 'wired' | 'none';
  online: boolean;
  /** Name of the Wi-Fi network. */
  name?: string;
  ip?: string;
}

interface Connection {
  state?: string;
  ssid?: string;
  ipAddress?: string;
}
interface ConnectionStatus {
  returnValue?: boolean;
  isInternetConnectionAvailable?: boolean;
  wired?: Connection;
  wifi?: Connection;
}

const STATUS_URI = 'luna://com.webos.service.connectionmanager/getStatus';
const DEMO_NETWORK: Network = { kind: 'wifi', online: true, name: 'Demo Wi-Fi', ip: '192.168.1.10' };

/** What the browser itself knows, when the TV does not answer. */
const fromBrowser = (): Network => ({ kind: navigator.onLine ? 'wired' : 'none', online: navigator.onLine });

let current = fromBrowser();
export const network = (): Readonly<Network> => current;
export const networkChanged = createSignal();

export async function refreshNetwork(): Promise<void> {
  const before = JSON.stringify(current);
  current = await readNetwork();
  if (JSON.stringify(current) !== before) networkChanged.emit();
}

async function readNetwork(): Promise<Network> {
  if (isDemo) return navigator.onLine ? DEMO_NETWORK : fromBrowser();
  try {
    const status = (await HomeChooser.lunaCall(STATUS_URI)) as ConnectionStatus;
    return status.returnValue ? fromStatus(status) : fromBrowser();
  } catch {
    return fromBrowser();
  }
}

function fromStatus({ isInternetConnectionAvailable, wired, wifi }: ConnectionStatus): Network {
  const online = isInternetConnectionAvailable === true;
  if (wired?.state === 'connected') return { kind: 'wired', online, ip: wired.ipAddress };
  if (wifi?.state === 'connected') return { kind: 'wifi', online, name: wifi.ssid, ip: wifi.ipAddress };
  return { kind: 'none', online: false };
}
