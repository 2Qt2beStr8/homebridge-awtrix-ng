import { HomebridgePluginUiServer, RequestError } from '@homebridge/plugin-ui-utils';
import { valueText } from '../dist/format.js';
import { iconFor, iconImage } from '../dist/icons.js';
import { INSECURE_MODE_HELP, createClient, listValues, readBridgeAccess, searchServices } from '../dist/values.js';

const quietLog = { debug() {}, info() {}, warn() {} };

class AwtrixUiServer extends HomebridgePluginUiServer {
  constructor() {
    super();
    this.onRequest('/values', this.values.bind(this));
    this.ready();
  }

  /** All values of all plugins, with the text as the clock would show it. */
  async values(payload) {
    const access = readBridgeAccess(this.homebridgeConfigPath);
    if (!access) {
      throw new RequestError('The settings of the Homebridge bridge were not found.', { status: 500 });
    }
    const { found, services } = await searchServices(createClient(access, quietLog), access.usernames.length);
    if (found === 0) {
      throw new RequestError(`Homebridge did not allow the plugin to read the devices. ${INSECURE_MODE_HELP}`, { status: 502 });
    }
    const format = { language: payload?.language === 'de' ? 'de' : 'en', fahrenheit: payload?.temperatureUnit === 'fahrenheit' };
    return listValues(services).map(({ source, device, value, reading }) => ({
      source,
      device,
      value,
      text: valueText(reading, format) ?? 'no value',
      icon: iconImage(iconFor(reading)),
    }));
  }
}

new AwtrixUiServer();
