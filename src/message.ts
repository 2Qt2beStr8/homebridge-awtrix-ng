import type { API, PlatformAccessory } from 'homebridge';
import type { Notification } from './client.js';
import type { MessageSettings } from './config.js';
import { iconImage } from './icons.js';

/** How long the switch stays on after a message was sent. */
const RESET_MS = 1_000;

export function toNotification(message: MessageSettings): Notification {
  return {
    text: message.text,
    // Without a duration, a long text runs through once. It is not cut off in the middle.
    repeat: 1,
    ...(message.color && { textColor: message.color }),
    ...(message.icon?.kind === 'builtin' && { icon: iconImage(message.icon.name) }),
    ...(message.icon?.kind === 'stored' && { icon: message.icon.name }),
    ...(message.sound && { sound: message.sound }),
    ...(message.durationMs && { durationMs: message.durationMs }),
    // An important message lights up a dark display and does not wait behind other messages.
    ...(message.important && { wakeup: true, stack: false }),
  };
}

/** A message in the Home app: a switch that sends the message and turns itself off again. */
export class MessageSwitch {
  private timer: NodeJS.Timeout | undefined;

  constructor(api: API, accessory: PlatformAccessory, message: MessageSettings, send: (message: MessageSettings) => Promise<void>) {
    const { Service, Characteristic } = api.hap;
    accessory.getService(Service.AccessoryInformation)
      ?.setCharacteristic(Characteristic.Manufacturer, 'AWTRIX NG')
      .setCharacteristic(Characteristic.Model, 'Message')
      .setCharacteristic(Characteristic.SerialNumber, accessory.UUID);
    const service = accessory.getService(Service.Switch) ?? accessory.addService(Service.Switch, message.name);
    service.setCharacteristic(Characteristic.Name, message.name);
    service.updateCharacteristic(Characteristic.On, false);
    service.getCharacteristic(Characteristic.On).onSet(value => {
      if (value !== true && value !== 1) {
        return;
      }
      // HomeKit gets its answer at once. A slow clock must not hold up an automation.
      void send(message);
      clearTimeout(this.timer);
      this.timer = setTimeout(() => service.updateCharacteristic(Characteristic.On, false), RESET_MS);
    });
  }

  stop(): void {
    clearTimeout(this.timer);
  }
}
