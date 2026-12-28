import { readFile } from 'node:fs/promises';
import { HomebridgePluginUiServer, RequestError } from '@homebridge/plugin-ui-utils';
import { ClockClient } from '../dist/client.js';
import { readLogin, readSettings } from '../dist/config.js';
import { searchClocks } from '../dist/discovery.js';
import { valueText } from '../dist/format.js';
import { iconFor, iconImage } from '../dist/icons.js';
import { LOGIN_HELP, readUiAccess, searchMatter } from '../dist/homebridge-ui.js';
import { matterValues } from '../dist/matter.js';
import { INSECURE_MODE_HELP, createClient, listValues, readBridgeAccess, searchServices } from '../dist/values.js';

const quietLog = { debug() {}, info() {}, warn() {} };

class AwtrixUiServer extends HomebridgePluginUiServer {
  constructor() {
    super();
    this.onRequest('/values', this.values.bind(this));
    this.onRequest('/clocks', () => searchClocks());
    this.onRequest('/sounds', this.sounds.bind(this));
    this.onRequest('/german-form', async () => JSON.parse(await readFile(new URL('../i18n/config.schema.de.json', import.meta.url), 'utf8')));
    this.ready();
  }

  /** The sounds of every clock in the settings, also of settings that are not saved yet. */
  async sounds(payload) {
    const { clocks } = readSettings({ platform: 'AwtrixNG', clocks: payload?.clocks });
    return Promise.all(clocks.map(async ({ name, address, login }) => {
      try {
        return { clock: name, sounds: await new ClockClient(address, login).sounds() };
      } catch (error) {
        return { clock: name, error: error instanceof Error ? error.message : String(error) };
      }
    }));
  }

  /** All values of all plugins, with the text as the clock would show it. */
  async values(payload) {
    const access = readBridgeAccess(this.homebridgeConfigPath);
    if (!access) {
      throw new RequestError('The settings of the Homebridge bridge were not found.', { status: 500 });
    }
    const [{ found, services }, matter] = await Promise.all([
      searchServices(createClient(access, quietLog), access.usernames.length),
      this.matter(readLogin(payload?.homebridgeLogin)),
    ]);
    if (found === 0) {
      throw new RequestError(`Homebridge did not allow the plugin to read the devices. ${INSECURE_MODE_HELP}`, { status: 502 });
    }
    const format = { language: payload?.language === 'de' ? 'de' : 'en', fahrenheit: payload?.temperatureUnit === 'fahrenheit' };
    const values = [...listValues(services), ...matter.values]
      .sort((a, b) => a.device.localeCompare(b.device) || a.value.localeCompare(b.value));
    return { note: matter.note, values: values.map(({ source, device, value, reading }) => ({
      source,
      device,
      value,
      text: valueText(reading, format) ?? 'no value',
      icon: iconImage(iconFor(reading)),
    })) };
  }

  /** The values of devices that are only available over Matter, or a note why they are missing. */
  async matter(login) {
    const access = readUiAccess(this.homebridgeConfigPath);
    if (!access?.matter) {
      return { values: [] };
    }
    if (!access.open && !login) {
      return { values: [], note: `Devices that a plugin offers over Matter are not in the list. ${LOGIN_HELP}` };
    }
    try {
      return { values: (await searchMatter(access, login)).flatMap(matterValues) };
    } catch (error) {
      return { values: [], note: `The Matter devices could not be read. ${error instanceof Error ? error.message : String(error)}` };
    }
  }
}

new AwtrixUiServer();
