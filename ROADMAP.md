# Roadmap

🇩🇪 [Deutsche Version](docs/de/Roadmap.md) · [Back to the README](README.md)

This roadmap describes the direction of AWTRIX NG for Homebridge. Priorities may change as feedback comes in.

## Current focus

- [x] **Clock in the Home app:** display, brightness, messages and the sensors of the TC001.
- [x] **Values of all Homebridge plugins:** choose them from a list, without technical knowledge.
- [x] **Icons included:** the plugin chooses a fitting icon and sends it along.
- [x] **Tests on real clocks:** values, icons, sounds, quiet hours and important messages on a TC001 and a TC002.
- [x] **Stable version 1.0.0**.
- [ ] **Pages only when they matter:** show a value only if a condition is met. Being tested for 1.1.0.
- [ ] **Clocks found by themselves:** no need to type the IP address. Being tested for 1.1.0.
- [ ] **Messages that stay** as long as their switch is on. Being tested for 1.1.0.
- [ ] **Matter values:** values that a plugin only offers over Matter, for example the power of an outlet. Being tested for 1.1.0.

## Ideas for later

- [ ] **New IP address:** a clock that got a new IP address is found again by itself.

Do you miss something? [Tell us your wish](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/issues/new?template=feature-request.yml).

## Release policy

- Beta releases are for gathering feedback and for tests on real clocks.
- Every version has to pass the automatic tests on Node.js 22, 24 and 26.
- The [testing status](README.md#testing-status) in the README says what has really been tested. Automatic tests alone do not count as a test on a real clock.
