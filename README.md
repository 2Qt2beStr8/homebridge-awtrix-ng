# AWTRIX NG for Homebridge

### 🇩🇪 [Deutsche Anleitung: hier klicken](docs/README.de.md)

<br>

<p align="center">
  <strong>Bring your Ulanzi pixel clock into Apple Home.</strong><br>
  Switch the display, set the brightness, and let your automations show messages on the clock.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@2qt2bestr8/homebridge-awtrix-ng"><img alt="npm version" src="https://img.shields.io/npm/v/@2qt2bestr8/homebridge-awtrix-ng?label=npm"></a>
  <a href="https://github.com/2Qt2beStr8/homebridge-awtrix-ng/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/2Qt2beStr8/homebridge-awtrix-ng/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Node.js 22, 24 and 26" src="https://img.shields.io/badge/Node.js-22%20%7C%2024%20%7C%2026-339933">
  <img alt="Homebridge 1.8 and 2.x" src="https://img.shields.io/badge/Homebridge-1.8%20%7C%202.x-0E94D2">
  <a href="./LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-lightgrey"></a>
</p>

> [!IMPORTANT]
> The clock needs the firmware [AWTRIX NG](https://github.com/Blueforcer/awtrix-ng). The original Ulanzi firmware and AWTRIX 3 are not supported.

> [!NOTE]
> This is a beta. See [Testing status](#testing-status).

## What you get

| In the Home app | TC001 | TC002 |
| --- | :---: | :---: |
| Display on and off, as a light | Yes | Yes |
| Brightness (optional) | Yes | Yes |
| Messages, one switch each | Yes | Yes |
| Temperature and humidity (optional) | Yes | No sensor |
| Light level (optional) | Yes | No sensor |

The plugin talks to the clock directly in your network. It needs no cloud and no MQTT.

By itself the plugin only reads. It changes something on the clock only when you or an automation use it in the Home app. Your apps and scripts on the clock stay as they are.

## Requirements

| Component | Requirement |
| --- | --- |
| Clock | Ulanzi TC001 or TC002 with AWTRIX NG |
| Homebridge | 1.8.x or 2.x |
| Node.js | 22, 24 or 26 |

Other clocks with AWTRIX NG should work as well, but have not been tested.

## Setup

1. Give the clock a fixed IP address in your router.
2. Search for `@2qt2bestr8/homebridge-awtrix-ng` in the Homebridge UI and install it.
3. Open the plugin settings, add your clock with a name and its IP address, and save.
4. Restart Homebridge. The log says `connected` with the model and the firmware version, and the clock appears in the Home app.

## Messages

Every message is a switch in the Home app. When it is turned on, the clock shows the text, and the switch turns itself off again. Use it in an automation, for example: *When the front door opens, turn on "Front door"*.

| Setting | Meaning |
| --- | --- |
| Name | Name of the switch. A new name creates a new switch. |
| Text | What the clock shows. A long text runs through once. |
| Text color | A color from the list or your own, such as `#FF8800`. |
| Icon | Name or number of an icon that is [stored on the clock](https://github.com/Blueforcer/awtrix-ng/blob/main/docs/guides/icons.md). |
| Sound | Name of a sound that is stored on the clock. |
| Duration | Seconds. Empty: until the text has run through once. |
| Important | See below. |
| Only on these clocks | Names of the clocks, separated by commas. Empty: all. |

**At night:** a message is not shown while the display is off or during the quiet hours. It is not shown later either. An **important** message is always shown: it lights up a dark display and replaces the message that is being shown.

The quiet hours use the time of the Homebridge computer. In Docker, check that the time zone (`TZ`) is set.

## Good to know

- **Auto-brightness of the TC001:** if you change the brightness in the Home app, the plugin has to turn auto-brightness off, because the clock would ignore the value. To keep auto-brightness, turn off "Brightness slider" in the plugin settings.
- **"Turn off all lights"** also turns off the display, because it is a light in the Home app.
- **Temperature:** the sensor sits next to the LEDs. If the value is wrong, set the temperature offset in the web interface of the clock (System > Brightness & sensors).
- **Light level:** the clock measures percent, HomeKit only knows lux. 45 percent appear as 45 lux.
- **Updates:** the plugin reads the state every 30 seconds. A change on the clock itself can take that long to appear.

## Configuration

The settings page writes this for you. Example for `config.json`:

```json
{
  "platform": "AwtrixNG",
  "name": "AWTRIX NG",
  "clocks": [
    { "name": "Kitchen clock", "host": "192.168.1.20" },
    { "name": "Desk clock", "host": "192.168.1.21", "brightness": false }
  ],
  "messages": [
    { "name": "Front door", "text": "Someone is at the door", "color": "#FF8800", "icon": "bell" },
    { "name": "Water leak", "text": "Water!", "color": "#FF0000", "important": true, "clocks": "Desk clock" }
  ],
  "quietHours": { "start": "22:00", "end": "07:00" }
}
```

| Clock setting | Default | Meaning |
| --- | --- | --- |
| `name` | | Name in the Home app |
| `host` | | IP address, with a port if it is not 80 |
| `brightness` | `true` | Brightness slider in the Home app |
| `sensors` | `true` | Temperature and humidity |
| `lightLevel` | `false` | Light level |
| `username`, `password` | | Only if a login is set on the clock |

## Troubleshooting

| Log | What to do |
| --- | --- |
| `no answer` | Check the IP address, and that Homebridge and the clock are in the same network. |
| `this clock runs AWTRIX 3` | Install AWTRIX NG on the clock. |
| `it asks for a user name and password` | Enter the login of the clock in the plugin settings. |
| `the display is off` | The message was left out on purpose. Turn on "Important" if it should be shown anyway. |

"No Response" in the Home app means that the clock did not answer twice in a row. It recovers by itself.

## Testing status

| | Status |
| --- | --- |
| Automatic tests with simulated clocks | Yes, on Node.js 22, 24 and 26 |
| Real TC001 (AWTRIX NG 1.3.0) | Connection, display and messages |
| Real TC002 (AWTRIX NG 1.3.0) | Connection, display and messages |

Not yet confirmed on a real clock: icons, sounds, quiet hours, important messages, the login and the light level.

## Disclaimer and license

This is an independent project. It is not affiliated with or endorsed by Ulanzi, AWTRIX, Homebridge or Apple. Released under the [MIT license](./LICENSE).
