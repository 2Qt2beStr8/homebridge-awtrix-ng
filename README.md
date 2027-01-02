# AWTRIX NG for Homebridge

### 🇩🇪 [Deutsche Anleitung: hier klicken](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/blob/main/docs/README.de.md)

<br>

<p align="center">
  <img src="https://raw.githubusercontent.com/2Qt2beStr8/homebridge-awtrix-ng/main/logo.png" alt="Logo: a pixel clock with a speech bubble above it" width="160">
</p>

<p align="center">
  <strong>Bring your Ulanzi pixel clock into Apple Home, and your home onto the clock.</strong><br>
  Switch the display, show messages from your automations, and see values of all your Homebridge plugins on the clock.
</p>

<p align="center">
  <a href="https://github.com/homebridge/plugins/wiki/Certified-by-Homebridge"><img alt="Certified by Homebridge" src="https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/homebridge/plugins/latest/assets/badges/@2qt2bestr8/homebridge-awtrix-ng.json&amp;style=for-the-badge&amp;logo=homebridge&amp;logoColor=white"></a>
</p>

<p align="center">
    <a href="https://www.npmjs.com/package/@2qt2bestr8/homebridge-awtrix-ng"><img src="https://img.shields.io/npm/v/@2qt2bestr8/homebridge-awtrix-ng.svg?style=flat-square" alt="npm"></a>
    <a href="https://www.npmjs.com/package/@2qt2bestr8/homebridge-awtrix-ng"><img src="https://img.shields.io/npm/dt/@2qt2bestr8/homebridge-awtrix-ng.svg?style=flat-square" alt="npm downloads"></a>
    <a href="https://github.com/2Qt2beStr8/homebridge-awtrix-ng/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/2Qt2beStr8/homebridge-awtrix-ng/ci.yml?branch=main&amp;style=flat-square&amp;label=CI" alt="CI"></a>
    <a href="https://github.com/2Qt2beStr8/homebridge-awtrix-ng"><img src="https://img.shields.io/github/last-commit/2Qt2beStr8/homebridge-awtrix-ng.svg?style=flat-square" alt="GitHub last commit"></a>
    <a href="https://www.npmjs.com/package/@2qt2bestr8/homebridge-awtrix-ng"><img src="https://img.shields.io/node/v/@2qt2bestr8/homebridge-awtrix-ng.svg?style=flat-square" alt="node"></a>
    <a href="https://github.com/homebridge/homebridge"><img src="https://img.shields.io/badge/homebridge-1.8%20%7C%202.x-0E94D2?style=flat-square" alt="Homebridge 1.8 and 2.x"></a>
    <a href="https://github.com/2Qt2beStr8/homebridge-awtrix-ng/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@2qt2bestr8/homebridge-awtrix-ng.svg?style=flat-square" alt="license"></a>
</p>

> [!IMPORTANT]
> The clock needs the firmware [AWTRIX NG](https://github.com/Blueforcer/awtrix-ng). The original Ulanzi firmware and AWTRIX 3 are not supported.

> [!NOTE]
> See [Testing status](#testing-status) for what has been tested on real clocks so far.

## Why

The clock is always in view, your phone is not. This plugin connects the clock with Apple Home: the front door opens and the clock says so. A value of your home, for example the temperature outside, stands there all the time. And at night, the Home app turns the display off, together with everything else.

## At a glance

| | TC001 | TC002 |
| --- | :---: | :---: |
| Display on and off, as a light in the Home app | Yes | Yes |
| Brightness (optional) | Yes | Yes |
| Messages from your automations, with icon and sound | Yes | Yes |
| Messages that stay until you turn them off (optional) | Yes | Yes |
| Values of all your Homebridge plugins on the clock, also of Matter devices (optional) | Yes | Yes |
| Pages only when they matter, for example an open door (optional) | Yes | Yes |
| Temperature and humidity in the Home app (optional) | Yes | No sensor |
| Light level in the Home app (optional) | Yes | No sensor |

- **No cloud, no MQTT, no account:** the plugin talks to the clock directly in your network.
- **Fitting icons included:** a thermometer, an open or closed door, a battery. Nothing has to be installed on the clock.
- **Careful:** the plugin does not touch your apps, scripts and settings on the clock. It only adds the pages that you choose.
- **Dark at night:** messages do not light up a display that is off, unless you mark them as important.

## Coming soon

These ideas are planned. There is no date, and plans can change.

| Idea | What you get |
| --- | --- |
| **New IP address? No problem** | A clock that got a new IP address is found again by itself. |

**What do you miss?** [Tell us your wish](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/issues/new?template=feature-request.yml). The form takes a minute, and you are welcome to write in English or German. If your wish is [already there](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/issues?q=is%3Aissue+label%3Aenhancement), give it a 👍 so we can see what matters most.

## In 3 steps

| Step | What you do |
| :---: | --- |
| **1** | Give the clock a fixed IP address in your router. |
| **2** | Install `@2qt2bestr8/homebridge-awtrix-ng` in Homebridge. |
| **3** | Tap **Find clocks** in the plugin settings, add your clock, save and restart Homebridge. |

## How it works

<p align="center">
  <img src="https://raw.githubusercontent.com/2Qt2beStr8/homebridge-awtrix-ng/main/docs/how-it-works.svg" alt="The plugin runs in Homebridge, talks to the clock in your network and shows it in the Home app. Optionally it reads values of your other plugins." width="640">
</p>

## Contents

- [Requirements](#requirements)
- [Setup](#setup)
- [Messages](#messages)
- [Values on the clock](#values-on-the-clock)
- [Icons](#icons)
- [Good to know](#good-to-know)
- [Configuration](#configuration)
- [Security](#security)
- [Troubleshooting](#troubleshooting)
- [Known limitations](#known-limitations)
- [Testing status](#testing-status)
- [Project roadmap](ROADMAP.md)
- [Support the project](#support-the-project)
- [Disclaimer and license](#disclaimer-and-license)

## Requirements

| Component | Requirement |
| --- | --- |
| Clock | Ulanzi TC001 or TC002 with AWTRIX NG |
| Homebridge | 1.8.x or 2.x |
| Node.js | 22 (22.12 or later), 24 or 26 |

Other clocks with AWTRIX NG should work as well, but have not been tested.

## Setup

1. Give the clock a fixed IP address in your router.
2. In the Homebridge UI, go to **Plugins**, search for `@2qt2bestr8/homebridge-awtrix-ng` and install it.
3. Open the plugin settings, tap **Find clocks** and then **Add** next to your clock. If it is not found, enter a name and the IP address under **Clocks**. Save.
4. Restart Homebridge. The log says `connected` with the model and the firmware version, and the clock appears in the Home app.

It is a good idea to run the plugin as a [child bridge](https://github.com/homebridge/homebridge/wiki/Child-Bridges). A restart then only affects this plugin.

## Messages

Every message is a switch in the Home app. When it is turned on, the clock shows the text, and the switch turns itself off again. Use it in an automation, for example: *When the front door opens, turn on "Front door"*.

| Setting | Meaning |
| --- | --- |
| Name | Name of the switch. A new name creates a new switch. |
| Text | What the clock shows. A long text runs through once. |
| Text color | A color from the list or your own, such as `#FF8800`. |
| Icon | An icon from the list or your own, see [Icons](#icons). |
| Sound | A melody or an MP3 that is stored on the clock. Tap **Load sounds** at the top of the settings and choose it from the list. |
| Duration | Seconds. Empty: until the text has run through once. |
| Important | See below. |
| Stay until the switch is turned off | The message is shown once as usual and then stays as a page on the clock until you turn off its switch. Good for "The laundry is done". |
| Only on these clocks | With several clocks, tap them under **Choose the clocks** at the top of the settings. Empty: all. |

**At night:** a message is not shown while the display is off or during the quiet hours. It is not shown later either. An **important** message is always shown: it lights up a dark display and replaces the message that is being shown.

The quiet hours use the time of the Homebridge computer. In Docker, check that the time zone (`TZ`) is set.

## Values on the clock

The clock can show values of **all** your Homebridge plugins as pages between its own apps: the temperature of a room, whether a door is open, how full a battery is. You do not have to know anything about the other plugins.

1. This feature reads the values the same way as the **Accessories** page of the Homebridge UI. If that page shows your devices, you are ready. If not, turn on **Enable UI Accessory Control** under **Settings > Startup & Environment** and restart Homebridge. Please read [Security](#security) first. Everything else in this plugin works without it.
2. Open the plugin settings and tap **Find devices** at the top.
3. Tap **Add** next to the value. Below, under **Values on the clock**, you can change the name in front of it, the color and the icon. Turn off **Show the name in front of the value** to show only the icon and the value. With **Own text (optional)**, the clock shows your words instead of the name and the value, for example for a sensor that tells you the fridge is too warm. **Display time in seconds (optional)** keeps an important page on the clock for longer. With several clocks, tap the ones you want under **Choose the clocks**. You can also delete a value there.
4. Save and restart Homebridge. The page usually appears within a minute.

A changed value arrives within about five seconds. If a value is no longer known, for example because its bridge has stopped, the page disappears after five minutes instead of showing an old value. If you remove a value from the settings, its page disappears within seconds after the restart.

### Matter devices

Some plugins offer their devices over Matter instead of HomeKit, for example outlets with a power meter. Homebridge only hands out their values through its web interface, so the plugin needs a login there:

1. In the Homebridge UI, open **User Accounts** and add a user just for this plugin, **without** administrator rights and without two-factor authentication.
2. In the plugin settings, open **Matter devices** and enter this user name and password.
3. Tap **Find devices**. The Matter devices are now in the list, too.

If your Homebridge UI has no login at all, you do not have to enter anything. Without Matter devices, leave the fields empty.

### Pages only when they matter

With **When to show it**, a page only appears when it is needed. It comes and goes by itself, within about five seconds.

| Choice | Shown, for example |
| --- | --- |
| Always | At any time |
| Only when active | Door or window open, lock not locked, light on, motion, smoke, water, low battery |
| Only when not active | Door closed, light off |
| Only above a limit | Room warmer than 25 °C, power above 100 W |
| Only below a limit | Battery below 20 %, freezer below -20 °C |

The limit uses the unit that the clock shows. After the value is back, the page stays for 30 more seconds, so that it does not flicker.

## Icons

<p align="center">
  <img src="https://raw.githubusercontent.com/2Qt2beStr8/homebridge-awtrix-ng/main/docs/icons.png" alt="Overview of the icons that come with the plugin" width="640">
</p>

- **Automatic:** for values, the plugin chooses the icon itself. It also changes with the value, for example when a door opens or a battery runs low.
- **From the list:** choose one of the icons above for a message or a value. They are sent along with the text, so nothing has to be installed on the clock.
- **Own icon:** enter the name or number of an icon that is [stored on the clock](https://github.com/Blueforcer/awtrix-ng/blob/main/docs/guides/icons.md).
- **No icon:** more room for the text.

**Is an icon missing?** [Request an icon](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/issues/new?template=icon-request.yml). Please no logos of brands.

## Good to know

- **Auto-brightness of the TC001:** if you change the brightness in the Home app, the plugin has to turn auto-brightness off, because the clock would ignore the value. To keep auto-brightness, turn off **Brightness slider** in the plugin settings.
- **"Turn off all lights"** also turns off the display, because it is a light in the Home app.
- **Temperature:** the sensor sits next to the LEDs. If the value is wrong, set the temperature offset in the web interface of the clock (System > Brightness & sensors).
- **Light level:** the clock measures percent, HomeKit only knows lux. 45 percent appear as 45 lux.
- **Changes on the clock itself** can take 30 seconds to appear in the Home app.
- **New IP address:** a clock keeps its rooms and automations. Just enter the new address.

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
    { "name": "Water leak", "text": "Water!", "color": "#FF0000", "icon": "warning", "important": true, "clocks": "Desk clock" }
  ],
  "language": "en",
  "quietHours": { "start": "22:00", "end": "07:00" }
}
```

| Setting of a clock | Default | Meaning |
| --- | --- | --- |
| `name` | | Name in the Home app |
| `host` | | IP address, with a port if it is not 80 |
| `brightness` | `true` | Brightness slider in the Home app |
| `sensors` | `true` | Temperature and humidity |
| `lightLevel` | `false` | Light level |
| `username`, `password` | | Only if a login is set on the clock |

| General setting | Default | Meaning |
| --- | --- | --- |
| `language` | `en` | Words and decimal separator on the clock: `en` or `de` |
| `temperatureUnit` | `celsius` | `celsius` or `fahrenheit`, for values on the clock |
| `quietHours` | | Only important messages are shown in this time |
| `debug` | `false` | Write more to the log, for example why a page is not shown |
| `homebridgeLogin` | | `username` and `password` of a Homebridge user, only for values of Matter devices |

Values are added with **Find devices**, because each one has a technical name.

## Security

- The plugin only talks to your clocks and to your own Homebridge. It sends nothing to the internet and collects no data.
- **Values on the clock** need the setting **Enable UI Accessory Control**, also called insecure mode. With it, anyone in your network who knows the PIN of your Homebridge can control its devices. In most home networks this is fine, but do not use it if strangers are in your network. All other features work without it.
- **Matter devices** need the login of a Homebridge user. Create one without administrator rights just for this plugin. The plugin only uses it on your own Homebridge and only to read values.
- The login of a clock and of the Homebridge user are stored in the `config.json` of Homebridge. Do not share your backups.

## Troubleshooting

| Log | What to do |
| --- | --- |
| `no answer` | Check the IP address, and that Homebridge and the clock are in the same network. |
| `this clock runs AWTRIX 3` | Install AWTRIX NG on the clock. |
| `it asks for a user name and password` | Enter the login of the clock in the plugin settings. |
| `the display is off` | The message was left out on purpose. Turn on **Important** if it should be shown anyway. |
| `No values can be read from Homebridge` | Turn on **Enable UI Accessory Control**, see [Values on the clock](#values-on-the-clock). In Docker, use the `host` network mode. |
| `The values of Matter devices cannot be read` | The rest of the line says why. See [Matter devices](#matter-devices). |
| `was not found in Homebridge` | The device is gone or was set up again. Remove the value and add it again. |

"No Response" in the Home app means that the clock does not answer, for example because it has no power. The plugin tries again every 30 seconds and connects by itself. Homebridge does not have to be restarted.

Is a value missing on the clock? Turn on **Debug logging** under **Advanced** and restart Homebridge. The log then says what was found and why a page is not shown.

Still stuck? [Report a bug](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/issues/new?template=bug-report.yml) or tell us about a [value that is missing or wrong](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/issues/new?template=value-problem.yml).

## Known limitations

- Devices that are connected to Apple Home directly, not through Homebridge, cannot be read. You can still use them in automations that send a message.
- Values of Matter devices are not available while the web interface of Homebridge uses HTTPS.
- A few plugins use value types of their own that are not generally known. They do not appear in the list.
- Own icons and sounds must be stored on the clock. The plugin does not upload them.

## Testing status

| | Status |
| --- | --- |
| Automatic tests with simulated clocks, on Node.js 22, 24 and 26 | Yes |
| Values of another plugin, with Homebridge 2.6.0 and a simulated clock | Yes |
| Real TC001 (AWTRIX NG 1.3.0) | Connection, display and messages, also with the display off |
| Real TC002 (AWTRIX NG 1.3.0) | Connection, display and messages, also with the display off |
| Values of another plugin on a real clock | Text with a fitting icon, choice of the clocks, with and without the name. Tested with a FRITZ!DECT 440 |
| Sounds, important messages and quiet hours on a TC001 and a TC002 | Yes |
| Light level and login of a TC001 | Yes |
| Pages only when they matter (all choices), messages that stay, choice of a sound, on a real clock | Yes |
| Values of Matter devices on a real clock, with Tuya devices | Yes |
| Finding a real TC001 and TC002 in the network, and setting up the plugin from scratch | Yes |
| Clock without power | Connects by itself when it is plugged in again |

Does it work with your clock, too? [Tell us what works for you](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/issues/new?template=clock-works.yml).

## Support the project

The plugin is free and stays free. If you like it, you can [buy me a coffee with PayPal](https://www.paypal.me/2Qt2beStr8). It is voluntary, and it does not unlock anything.

## Disclaimer and license

- This is an independent hobby project. It is **not an official product of Ulanzi, AWTRIX, Apple or Homebridge**. None of them is involved in it or is responsible for it. "Certified by Homebridge" means that the plugin passed the automatic checks of the Homebridge team and that they have looked at it, see their [requirements](https://github.com/homebridge/plugins/wiki/Certified-by-Homebridge).
- Ulanzi, AWTRIX, AWTRIX NG, Apple, Apple Home, HomeKit, Matter, Homebridge and all other product and company names belong to their respective owners. They are only used to describe what the plugin works with.
- The plugin contains no code, fonts, icons or logos of Ulanzi or AWTRIX NG. Its logo and icons were drawn for this project.
- The firmware AWTRIX NG is not part of this plugin. It has its own [license](https://github.com/Blueforcer/awtrix-ng/blob/main/LICENSE.md), and you install it at your own risk.
- The software is provided "as is", without warranty of any kind, and you use it at your own risk. See the [license](./LICENSE).

**License:** [MIT](./LICENSE). Release history: [CHANGELOG](./CHANGELOG.md).
