# Changelog

All notable changes to this project are documented in this file.

## 1.2.0-beta.3

- New for values: **Display time in seconds**. It keeps an important page on the clock for longer than the other apps.

Your settings are kept.

## 1.2.0-beta.2

- New for values: **Own text**. The clock shows it instead of the name and the value, for example "Fridge too warm!" instead of "Water!".

Your settings are kept.

## 1.2.0-beta.1

- The settings page is tidier: clocks, values, messages and the helpers above them are sections that you can open and close. The headings of the values and of the choice of clocks show how many there are.
- Until a clock is set up, "Find your clocks" is open.

Your settings are kept.

## 1.1.1

- The complete settings page is now in German if Homebridge is shown in German, also if the language is "Auto" and the browser is German. All other languages get the English page.
- Fixed: the clock could keep showing the value of a Matter device that had been removed or set up again.
- Fixed: after an unexpected error, a clock got no pages any more until the restart of Homebridge.
- Fixed: a page that the clock refuses (for example because of a wrong icon name) was sent again every five seconds. It is now tried again after two minutes.
- Fixed: a clock with a name longer than 64 characters could not be chosen for values and messages.
- The description of the plugin in the Homebridge UI no longer ends with a cut-off "Issues:".

Your settings are kept.

## 1.1.1-beta.4

- The complete settings page is also in German if the language of the Homebridge UI is "Auto" and the browser is German.

## 1.1.1-beta.3

- The settings page is in German if the language of the Homebridge UI is set to German, and in English for every other language.

## 1.1.1-beta.2

- Fixed: after an unexpected error, a clock got no pages any more until the restart of Homebridge.
- Fixed: a page that the clock refuses (for example because of a wrong icon name) was sent again every five seconds. It is now tried again after two minutes.
- Fixed: a clock with a name longer than 64 characters could not be chosen for values and messages.

## 1.1.1-beta.1

- Fixed: the clock could keep showing the value of a Matter device that had been removed or set up again. The plugin now drops such values and reads the Matter devices again every five minutes.
- The description of the plugin in the Homebridge UI no longer ends with a cut-off "Issues:".

## 1.1.0

The plugin is now verified by Homebridge. All new features have been tested on a real clock.

- New: **Find clocks**. Clocks with AWTRIX NG in the same network are found by themselves and added with one tap.
- New: pages only when they matter. Show a value only when it is active (open, on, motion, low battery), not active, or above or below a limit.
- New: messages that stay on the clock as a page until you turn off their switch.
- New: values of devices that a plugin only offers over Matter, for example the power of an outlet. This needs the login of a Homebridge user without administrator rights.
- New: choose the sound of a message from a list of the melodies and MP3s on your clocks.
- New: delete values and messages at the top of the settings, next to the clocks.
- New: **Debug logging** under **Advanced**.
- New: a **Donate** button in the Homebridge UI, for everyone who wants to support the plugin.
- The duration of a message is now a number field instead of a slider.
- Fixed: a value that was deleted from the settings stayed on the clock for up to five minutes.

Settings from 1.0 are kept.

## 1.1.0-beta.6

- **Find clocks** now suggests the model as the name, for example TC001, if the clock is only called "AwtrixNG" in the network.

## 1.1.0-beta.5

- New: **Find clocks** at the top of the settings. Clocks with AWTRIX NG in the same network are found by themselves and added with one tap, without typing the IP address.

## 1.1.0-beta.4

- New: values and messages can be deleted at the top of the settings, next to the clocks. No need to scroll down.
- New: **Debug logging** under **Advanced**. The log then shows which values were found, what is sent to the clocks, and why a page is not shown.

## 1.1.0-beta.3

- Fixed: a value or a message that stays was still shown for up to five minutes after it had been deleted from the settings. It now disappears within seconds after the restart.

## 1.1.0-beta.2

Beta. Values of Matter devices have been tested with a real Homebridge and a simulated clock, but not yet on a real clock. The other new features of 1.1.0 have been tested on a real clock.

- New: values of devices that a plugin only offers over Matter, for example the power of an outlet. This needs the login of a Homebridge user, under "Matter devices" in the plugin settings. A user without administrator rights is enough.
- "Find devices" now says so if Matter devices are missing from the list, and why.

## 1.1.0-beta.1

Beta. The new features have been tested automatically with simulated clocks, but not yet on a real clock.

- New: pages only when they matter. Show a value only when it is active (open, on, motion, low battery), not active, or above or below a limit.
- New: choose the sound of a message from a list of the melodies and MP3s on your clocks.
- New: messages that stay. The message is shown once as usual and then stays as a page on the clock until you turn off its switch.
- The duration of a message is now a number field instead of a slider.

## 1.0.3

- Fixed: in the settings, the first clock only showed its login, without name and IP address, and the login of the other clocks was missing. The first value was affected, too. If you have entered a login with an earlier version, check that it is at the right clock.
- The times of the quiet hours are now chosen with a time picker, so that a wrong time can no longer be entered.
- A failed command is in the log only once until the clock answers again.

## 1.0.2

- Fixed: switching a clock that has no power no longer slows down Homebridge. The Home app gets its answer after 2.5 seconds at the latest.
- A clock that is plugged in later connects by itself within about 30 seconds. The log now says so. If you switch it in the Home app, it connects at once.

## 1.0.1

Fixes the settings page. Tested in the real Homebridge UI.

- Fixed: the list "Choose the clocks" disappeared after a tap, and the choice was not saved.
- Fixed: "Add" could create a second entry of the plugin in the Homebridge settings. If there is one, open the plugin settings and tap Save. Its values are then moved to the first entry.

## 1.0.0

First stable version. Display and messages have been tested on a real TC001 and TC002, and a value of another plugin has been shown on a real clock. The README lists what has not been confirmed on a real clock yet.

- New: with several clocks, tap the ones on which a value or a message is shown. The names no longer have to be typed.
- New: for every value, choose whether the clock shows the name in front of it or only the icon and the value.
- Settings from the beta versions are kept.

## 1.0.0-beta.2

Beta. Display and messages have been tested on a real TC001 and TC002. Values and icons have been tested with a real Homebridge, but not yet on a real clock.

- New: values of all your Homebridge plugins on the clock, for example temperatures, doors, batteries. Tap "Find devices" in the plugin settings and choose them from a list. A changed value arrives within about five seconds.
- This needs the Homebridge setting "Enable UI Accessory Control". Everything else works without it.
- New: 34 icons come with the plugin and are sent along with the text. For values, the plugin chooses a fitting one, for example an open or a closed door. Icons that are stored on the clock can still be used.
- New: language on the clock (English or German) and Celsius or Fahrenheit.
- Pages come back by themselves after a restart of the clock, and disappear when their value is no longer known.
- New logo, German guide, roadmap and forms for reports and wishes.
- Node.js 22 needs version 22.12 or later.

## 1.0.0-beta.1

First beta. It has only been tested with simulated clocks so far, not on a real TC001 or TC002.

- The display of a Ulanzi TC001 or TC002 with AWTRIX NG as a light in the Home app: on, off and brightness. The brightness slider can be turned off.
- Messages: every message is a switch that shows a text on the clock, with color, icon, sound and duration. It can be limited to certain clocks.
- Messages are left out while the display is off and during the quiet hours. Important messages are always shown.
- Temperature and humidity of the TC001, and its light level if you want it.
- A clock keeps its rooms and automations when its IP address changes.
- The log explains a missing answer, a missing login and a clock with AWTRIX 3.
