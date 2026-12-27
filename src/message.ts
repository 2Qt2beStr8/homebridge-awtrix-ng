import type { API, PlatformAccessory } from 'homebridge';
import type { Notification, Page } from './client.js';
import type { MessageSettings } from './config.js';
import { iconImage } from './icons.js';

/** How long the switch stays on after a message was sent. */
const RESET_MS = 1_000;

function look(message: MessageSettings): Pick<Page, 'text' | 'repeat' | 'textColor' | 'icon'> {
  return {
    text: message.text,
    // Without a duration, a long text runs through once. It is not cut off in the middle.
    repeat: 1,
    ...(message.color && { textColor: message.color }),
    ...(message.icon?.kind === 'builtin' && { icon: iconImage(message.icon.name) }),
    ...(message.icon?.kind === 'stored' && { icon: message.icon.name }),
  };
}

/** The page of a message that stays. */
export function toMessagePage(message: MessageSettings, lifetimeMs: number): Page {
  return { ...look(message), lifetimeMs };
}

export function toNotification(message: MessageSettings): Notification {
  return {
    ...look(message),
    ...(message.sound && { sound: message.sound }),
    ...(message.durationMs && { durationMs: message.durationMs }),
    // An important message lights up a dark display and does not wait behind other messages.
    ...(message.important && { wakeup: true, stack: false }),
  };
}

/** A message in the Home app: a switch that sends the message and turns itself off again, unless the message stays. */
export class MessageSwitch {
  private timer: NodeJS.Timeout | undefined;

  constructor(
    api: API,
    private readonly accessory: PlatformAccessory,
    public readonly message: MessageSettings,
    send: (message: MessageSettings) => Promise<void>,
    changed: () => void,
  ) {
    const { Service, Characteristic } = api.hap;
    accessory.getService(Service.AccessoryInformation)
      ?.setCharacteristic(Characteristic.Manufacturer, 'AWTRIX NG')
      .setCharacteristic(Characteristic.Model, 'Message')
      .setCharacteristic(Characteristic.SerialNumber, accessory.UUID);
    const service = accessory.getService(Service.Switch) ?? accessory.addService(Service.Switch, message.name);
    service.setCharacteristic(Characteristic.Name, message.name);
    if (!message.stay) {
      delete accessory.context['on'];
    }
    service.updateCharacteristic(Characteristic.On, this.isOn);
    service.getCharacteristic(Characteristic.On).onSet(value => {
      const on = value === true || value === 1;
      if (message.stay) {
        // Saved with the accessory, so that the message is still there after a restart of Homebridge.
        accessory.context['on'] = on;
        api.updatePlatformAccessories([accessory]);
        changed();
      }
      if (!on) {
        return;
      }
      // HomeKit gets its answer at once. A slow clock must not hold up an automation.
      void send(message);
      if (!message.stay) {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => service.updateCharacteristic(Characteristic.On, false), RESET_MS);
      }
    });
  }

  /** Whether a message that stays is on the clock right now. */
  get isOn(): boolean {
    return this.message.stay && this.accessory.context['on'] === true;
  }

  stop(): void {
    clearTimeout(this.timer);
  }
}
