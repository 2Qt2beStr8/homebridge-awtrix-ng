import { Bonjour } from 'bonjour-service';
import { ClockClient, ClockError } from './client.js';
import type { Address } from './config.js';

/** A clock that was found in the network. */
export interface FoundClock {
  /** The network name of the clock, for example awtrixng-ab12cd or a name that was given in its settings. */
  hostname: string;
  /** As it is entered in the settings, with a port if it is not 80. */
  host: string;
  model: string;
  needsLogin: boolean;
}

/** The part of an announcement that is used here. */
export interface Announcement {
  name: string;
  port: number;
  addresses?: string[] | undefined;
  txt?: unknown;
  referer?: { address: string } | undefined;
}

export type Browse = (found: (announcement: Announcement) => void) => () => void;

/** Every clock with AWTRIX NG announces itself under this type. */
const SERVICE_TYPE = 'awtrixng';
const SEARCH_MS = 5_000;
const ASK_AGAIN_MS = 1_500;

const browseNetwork: Browse = found => {
  // Without a network, the socket reports an error. Then nothing is found.
  const bonjour = new Bonjour({}, () => undefined);
  const browser = bonjour.find({ type: SERVICE_TYPE }, found);
  // A question can get lost in a Wi-Fi network.
  const timer = setInterval(() => browser.update(), ASK_AGAIN_MS);
  return () => {
    clearInterval(timer);
    browser.stop();
    bonjour.destroy();
  };
};

function addressOf({ addresses = [], referer, port }: Announcement): Address | undefined {
  const host = [...addresses, referer?.address ?? ''].find(item => /^\d+(\.\d+){3}$/.test(item));
  return host ? { host, port } : undefined;
}

async function identify(announcement: Announcement, address: Address): Promise<FoundClock | undefined> {
  const name = (announcement.txt as { name?: unknown } | undefined)?.name;
  const found = {
    hostname: typeof name === 'string' && name ? name : announcement.name,
    host: address.port === 80 ? address.host : `${address.host}:${address.port}`,
  };
  try {
    const { model } = await new ClockClient(address).device();
    return { ...found, model, needsLogin: false };
  } catch (error) {
    // A clock that has just been turned off can still be in the memory of other devices.
    return error instanceof ClockError && error.kind === 'login' ? { ...found, model: 'AWTRIX NG', needsLogin: true } : undefined;
  }
}

/** Searches the network for clocks, for the settings page. */
export async function searchClocks(browse: Browse = browseNetwork, waitMs = SEARCH_MS): Promise<FoundClock[]> {
  const announcements = new Map<string, { announcement: Announcement; address: Address }>();
  const stop = browse(announcement => {
    const address = addressOf(announcement);
    if (address) {
      announcements.set(`${address.host}:${address.port}`, { announcement, address });
    }
  });
  await new Promise(resolve => setTimeout(resolve, waitMs));
  stop();
  const clocks = await Promise.all([...announcements.values()].map(({ announcement, address }) => identify(announcement, address)));
  return clocks.filter(clock => clock !== undefined).sort((a, b) => a.hostname.localeCompare(b.hostname));
}
