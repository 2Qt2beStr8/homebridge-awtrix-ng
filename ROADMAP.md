# Roadmap

🇩🇪 [Deutsche Version](docs/de/Roadmap.md) · [Back to the README](README.md)

This roadmap describes the direction of AWTRIX NG for Homebridge. Priorities may change as feedback comes in.

## Current focus

- [x] **Clock in the Home app:** display, brightness, messages and the sensors of the TC001.
- [x] **Values of all Homebridge plugins:** choose them from a list, without technical knowledge.
- [x] **Icons included:** the plugin chooses a fitting icon and sends it along.
- [ ] **Tests on real clocks:** values, icons, sounds, quiet hours and important messages on a TC001 and a TC002.
- [ ] **Stable version 1.0.0**, once the beta feedback has been assessed.

## Ideas for later

- [ ] **Matter values:** values that a plugin only offers over Matter, for example the power of an outlet. Homebridge only hands them out through its web interface, so this needs a login there.
- [ ] **Pages only when they matter:** show a value only if a condition is met.
- [ ] **Messages that stay** as long as their switch is on.

Do you miss something? [Tell us your wish](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/issues/new?template=feature-request.yml).

## Release policy

- Beta releases are for gathering feedback and for tests on real clocks.
- A beta becomes a stable version only after its changes have been tested.
- The [testing status](README.md#testing-status) in the README says what has really been tested. Automatic tests alone do not count as a test on a real clock.
