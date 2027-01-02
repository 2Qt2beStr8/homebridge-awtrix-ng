<p align="center">
  <img src="../logo.png" alt="Logo: eine Pixeluhr mit einer Sprechblase darüber" width="160">
</p>

# AWTRIX NG für Homebridge

<p align="center">
  <a href="https://github.com/homebridge/plugins/wiki/Certified-by-Homebridge"><img alt="Certified by Homebridge" src="https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/homebridge/plugins/latest/assets/badges/@2qt2bestr8/homebridge-awtrix-ng.json&amp;style=for-the-badge&amp;logo=homebridge&amp;logoColor=white"></a>
</p>

🇬🇧 [English version](../README.md)

<p align="center">
    <a href="https://www.npmjs.com/package/@2qt2bestr8/homebridge-awtrix-ng"><img src="https://img.shields.io/npm/v/@2qt2bestr8/homebridge-awtrix-ng.svg?style=flat-square" alt="npm"></a>
    <a href="https://www.npmjs.com/package/@2qt2bestr8/homebridge-awtrix-ng"><img src="https://img.shields.io/npm/dt/@2qt2bestr8/homebridge-awtrix-ng.svg?style=flat-square" alt="npm downloads"></a>
    <a href="https://github.com/2Qt2beStr8/homebridge-awtrix-ng/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/2Qt2beStr8/homebridge-awtrix-ng/ci.yml?branch=main&amp;style=flat-square&amp;label=CI" alt="CI"></a>
    <a href="https://github.com/2Qt2beStr8/homebridge-awtrix-ng"><img src="https://img.shields.io/github/last-commit/2Qt2beStr8/homebridge-awtrix-ng.svg?style=flat-square" alt="GitHub last commit"></a>
    <a href="https://www.npmjs.com/package/@2qt2bestr8/homebridge-awtrix-ng"><img src="https://img.shields.io/node/v/@2qt2bestr8/homebridge-awtrix-ng.svg?style=flat-square" alt="node"></a>
    <a href="https://github.com/homebridge/homebridge"><img src="https://img.shields.io/badge/homebridge-1.8%20%7C%202.x-0E94D2?style=flat-square" alt="Homebridge 1.8 and 2.x"></a>
    <a href="https://github.com/2Qt2beStr8/homebridge-awtrix-ng/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@2qt2bestr8/homebridge-awtrix-ng.svg?style=flat-square" alt="license"></a>
</p>

Mit diesem Plugin für [Homebridge](https://homebridge.io) kommt deine Ulanzi-Pixeluhr in **Apple Home**, und dein Zuhause auf die Uhr: Display schalten, Meldungen aus deinen Automationen anzeigen und Werte aller deiner Homebridge-Plugins auf der Uhr sehen. Es ist kostenlos und Open Source.

> [!IMPORTANT]
> Auf der Uhr muss [AWTRIX NG](https://github.com/Blueforcer/awtrix-ng) laufen. Die originale Ulanzi-Firmware und AWTRIX 3 werden nicht unterstützt.

> [!NOTE]
> Unter [Teststand](#teststand) steht, was bisher an echten Uhren getestet ist.

<p align="center">
  <img src="how-it-works.de.svg" alt="Das Plugin läuft in Homebridge, spricht in deinem Netzwerk mit der Uhr und zeigt sie in der Home-App. Auf Wunsch liest es Werte deiner anderen Plugins." width="640">
</p>

**Inhalt:** [Wozu?](#wozu) · [Funktionen](#das-kann-das-plugin) · [Bald verfügbar](#bald-verfügbar) · [Voraussetzungen](#das-brauchst-du) · [Installation](#installation-schritt-für-schritt) · [Meldungen](#meldungen) · [Werte auf der Uhr](#werte-auf-der-uhr) · [Icons](#icons) · [Gut zu wissen](#gut-zu-wissen) · [Einstellungen](#einstellungen) · [Sicherheit](#sicherheit) · [Hilfe](#hilfe-bei-problemen) · [Teststand](#teststand) · [Roadmap](de/Roadmap.md)

## Wozu?

Die Uhr hast du immer im Blick, dein Handy nicht. Dieses Plugin verbindet sie mit Apple Home: Geht die Haustür auf, steht es auf der Uhr. Ein Wert aus deinem Zuhause, zum Beispiel die Temperatur draußen, ist dort immer zu sehen. Und nachts schaltet die Home-App das Display zusammen mit allem anderen aus.

## Das kann das Plugin

| Funktion | TC001 | TC002 |
| --- | :---: | :---: |
| Display ein und aus, als Lampe in der Home-App | Ja | Ja |
| Helligkeit (abschaltbar) | Ja | Ja |
| Meldungen aus deinen Automationen, mit Icon und Ton | Ja | Ja |
| Meldungen, die stehen bleiben, bis du sie ausschaltest (auf Wunsch) | Ja | Ja |
| Werte aller Homebridge-Plugins auf der Uhr, auch von Matter-Geräten (auf Wunsch) | Ja | Ja |
| Seiten nur bei Bedarf, zum Beispiel bei offener Tür (auf Wunsch) | Ja | Ja |
| Temperatur und Luftfeuchtigkeit in der Home-App (abschaltbar) | Ja | Kein Sensor |
| Umgebungslicht in der Home-App (auf Wunsch) | Ja | Kein Sensor |

- **Keine Cloud, kein MQTT, kein Konto:** Das Plugin spricht direkt in deinem Netzwerk mit der Uhr.
- **Passende Icons sind dabei:** Thermometer, Tür offen oder zu, Akku. Auf der Uhr muss dafür nichts installiert sein.
- **Rücksichtsvoll:** Deine Apps, Scripts und Einstellungen auf der Uhr rührt das Plugin nicht an. Es fügt nur die Seiten hinzu, die du auswählst.
- **Nachts dunkel:** Meldungen schalten ein dunkles Display nicht ein, außer du markierst sie als wichtig.

## Bald verfügbar

Diese Ideen sind geplant. Einen Termin gibt es nicht, und Pläne können sich ändern.

| Idee | Was du davon hast |
| --- | --- |
| **Neue IP-Adresse? Kein Problem** | Eine Uhr, die eine neue IP-Adresse bekommen hat, wird von selbst wiedergefunden. |

**Was fehlt dir?** [Schreib uns deinen Wunsch](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/issues/new?template=feature-request.yml), gerne auf Deutsch. Das Formular dauert eine Minute. Gibt es deinen Wunsch [schon](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/issues?q=is%3Aissue+label%3Aenhancement)? Dann gib ihm einen 👍, damit wir sehen, was am wichtigsten ist.

## Das brauchst du

- eine **Ulanzi TC001 oder TC002** mit AWTRIX NG
- ein laufendes **Homebridge**, Version 1.8 oder 2
- **Node.js** 22 (ab 22.12), 24 oder 26

Andere Uhren mit AWTRIX NG sollten auch funktionieren, sind aber nicht getestet.

## Installation Schritt für Schritt

Die Einstellungen des Plugins sind auf Englisch. Die englischen Begriffe stehen deshalb hier immer dabei.

1. Gib der Uhr im Router eine **feste IP-Adresse**.
2. Öffne die Homebridge-Oberfläche, gehe zu **Plugins**, suche nach `@2qt2bestr8/homebridge-awtrix-ng` und installiere das Plugin.
3. Öffne die Einstellungen des Plugins, tippe auf **Find clocks** und bei deiner Uhr auf **Add**. Wird sie nicht gefunden, trage unter **Clocks** einen Namen (*Name*) und die *IP address* ein. Speichere.
4. Stelle weiter unten bei *Language on the clock* **Deutsch** ein, wenn du Werte auf der Uhr anzeigen willst.
5. Starte Homebridge neu. Im Log steht `connected` mit Modell und Firmware-Version, und die Uhr erscheint in der Home-App.

Empfohlen ist, das Plugin in einer eigenen [Child Bridge](https://github.com/homebridge/homebridge/wiki/Child-Bridges) laufen zu lassen, also in einem getrennten Prozess. Dann betrifft ein Neustart nur dieses Plugin.

## Meldungen

Jede Meldung ist ein Schalter in der Home-App. Schaltest du ihn ein, zeigt die Uhr den Text, und der Schalter geht von selbst wieder aus. So benutzt du ihn in einer Automation: *Wenn die Haustür geöffnet wird, „Haustür“ einschalten*.

| Einstellung (unter *Messages*) | Bedeutung |
| --- | --- |
| Name | Name des Schalters. Ein neuer Name ergibt einen neuen Schalter. |
| Text | Was die Uhr zeigt. Ein langer Text läuft einmal ganz durch. |
| Text color | Farbe aus der Liste oder eine eigene, zum Beispiel `#FF8800`. |
| Icon | Ein Icon aus der Liste oder ein eigenes, siehe [Icons](#icons). |
| Sound | Eine Melodie oder ein MP3, das auf der Uhr gespeichert ist. Tippe oben in den Einstellungen auf **Load sounds** und wähle es aus der Liste. |
| Duration in seconds | Sekunden. Leer: bis der Text einmal durchgelaufen ist. |
| Important | Wichtig, siehe unten. |
| Stay until the switch is turned off | Die Meldung erscheint einmal wie gewohnt und bleibt dann als Seite auf der Uhr, bis du ihren Schalter ausschaltest. Gut für „Die Wäsche ist fertig“. |
| Only on these clocks | Bei mehreren Uhren oben in den Einstellungen unter **Choose the clocks** antippen. Leer: alle. |

**Nachts:** Ist das Display aus oder gilt gerade die Nachtruhe (*Quiet hours*), wird eine Meldung nicht gezeigt, auch nicht später. Eine **wichtige** Meldung (*Important*) kommt immer: Sie schaltet ein dunkles Display für die Dauer der Meldung ein und ersetzt die Meldung, die gerade läuft.

Für die Nachtruhe gilt die Uhrzeit des Homebridge-Rechners. In Docker muss dafür die Zeitzone (`TZ`) stimmen.

## Werte auf der Uhr

Die Uhr kann Werte **aller** deiner Homebridge-Plugins als Seiten zwischen ihren eigenen Apps zeigen: die Temperatur eines Raums, ob eine Tür offen ist, wie voll ein Akku ist. Du musst dafür nichts über die anderen Plugins wissen.

1. Das Plugin liest die Werte auf demselben Weg wie die Seite **Geräte** der Homebridge-Oberfläche. Siehst du dort deine Geräte, ist alles bereit. Wenn nicht, schalte in den Homebridge-Einstellungen unter **Start & Umgebung** die **Gerätesteuerung über UI** ein und starte Homebridge neu. Lies bitte vorher den Abschnitt [Sicherheit](#sicherheit). Alles andere im Plugin funktioniert auch ohne diese Einstellung.
2. Öffne die Einstellungen des Plugins und tippe ganz oben auf **Find devices**.
3. Tippe neben dem gewünschten Wert auf **Add**. Weiter unten, unter **Values on the clock**, kannst du den Namen davor, die Farbe und das Icon ändern. Schaltest du **Show the name in front of the value** aus, zeigt die Uhr nur Icon und Wert. Mit **Own text (optional)** zeigt die Uhr deine Worte statt Name und Wert, zum Beispiel bei einem Sensor, der meldet, dass der Kühlschrank zu warm ist. Mit **Display time in seconds (optional)** bleibt eine wichtige Seite länger auf der Uhr. Hast du mehrere Uhren, tippe unter **Choose the clocks** die gewünschten an. Mit **Delete** löschst du dort auch einen Wert.
4. Speichere und starte Homebridge neu. Die Seite erscheint normalerweise innerhalb einer Minute.

Ein geänderter Wert ist nach etwa fünf Sekunden auf der Uhr. Ist ein Wert nicht mehr bekannt, zum Beispiel weil seine Bridge gestoppt wurde, verschwindet die Seite nach fünf Minuten, statt einen alten Wert zu zeigen. Entfernst du einen Wert aus den Einstellungen, verschwindet seine Seite wenige Sekunden nach dem Neustart.

### Matter-Geräte

Manche Plugins bieten ihre Geräte über Matter statt über HomeKit an, zum Beispiel Steckdosen mit Leistungsmessung. Homebridge gibt deren Werte nur über seine Weboberfläche heraus. Deshalb braucht das Plugin dort einen Login:

1. Öffne in der Homebridge-Oberfläche die Seite **Benutzerkonten** und lege einen eigenen Benutzer für das Plugin an, **ohne** Administratorrechte und ohne Zwei-Faktor-Anmeldung.
2. Öffne in den Einstellungen des Plugins **Matter devices** und trage Benutzername und Passwort ein.
3. Tippe auf **Find devices**. Jetzt stehen auch die Matter-Geräte in der Liste.

Hat deine Homebridge-Oberfläche gar keinen Login, musst du nichts eintragen. Ohne Matter-Geräte lässt du die Felder leer. Benutzt die Homebridge-Oberfläche HTTPS, sind Matter-Werte noch nicht möglich.

### Seiten nur bei Bedarf

Mit **When to show it** erscheint eine Seite nur, wenn du sie brauchst. Sie kommt und geht von selbst, innerhalb von etwa fünf Sekunden.

| Auswahl | Wird gezeigt, zum Beispiel |
| --- | --- |
| Always | Immer |
| Only when active | Tür oder Fenster offen, Schloss nicht verriegelt, Licht an, Bewegung, Rauch, Wasser, Batterie schwach |
| Only when not active | Tür zu, Licht aus |
| Only above a limit | Raum wärmer als 25 °C, Leistung über 100 W |
| Only below a limit | Batterie unter 20 %, Gefrierfach unter -20 °C |

Den Grenzwert (*Limit*) gibst du in der Einheit an, die die Uhr zeigt. Ist der Wert wieder normal, bleibt die Seite noch 30 Sekunden stehen, damit sie nicht flackert.

## Icons

<p align="center">
  <img src="icons.png" alt="Übersicht der Icons, die das Plugin mitbringt" width="640">
</p>

- **Automatic:** Bei Werten wählt das Plugin das Icon selbst. Es ändert sich auch mit dem Wert, zum Beispiel wenn eine Tür aufgeht oder ein Akku leer wird.
- **Aus der Liste:** Wähle für eine Meldung oder einen Wert eines der Icons oben. Sie werden mit dem Text mitgeschickt, auf der Uhr muss nichts installiert sein.
- **Own icon:** Trage den Namen oder die Nummer eines Icons ein, das [auf der Uhr gespeichert](https://github.com/Blueforcer/awtrix-ng/blob/main/docs/guides/icons.md) ist.
- **No icon:** Kein Icon, dafür mehr Platz für den Text.

**Fehlt dir ein Icon?** [Wünsch dir eins](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/issues/new?template=icon-request.yml). Bitte keine Markenlogos.

## Gut zu wissen

- **Automatische Helligkeit der TC001:** Änderst du die Helligkeit in der Home-App, muss das Plugin die automatische Helligkeit abschalten, sonst würde die Uhr den Wert ignorieren. Soll sie an bleiben, schalte in den Plugin-Einstellungen *Brightness slider* aus.
- **„Alle Lichter aus“** schaltet auch das Display aus, weil es in der Home-App eine Lampe ist.
- **Temperatur:** Der Sensor sitzt neben den LEDs. Stimmt der Wert nicht, stelle auf der Weboberfläche der Uhr den Temperatur-Offset ein (*System > Brightness & sensors*).
- **Umgebungslicht:** Die Uhr misst Prozent, HomeKit kennt nur Lux. Aus 45 Prozent werden also 45 Lux.
- **Änderungen an der Uhr selbst** erscheinen nach spätestens etwa 30 Sekunden in der Home-App.
- **Neue IP-Adresse:** Räume und Automationen einer Uhr bleiben erhalten. Trage einfach die neue Adresse ein.
- **Geräte, die direkt in Apple Home sind**, also nicht über Homebridge laufen, kann das Plugin nicht lesen. In Automationen, die eine Meldung auslösen, kannst du sie trotzdem benutzen.
- **Eigene Werttypen:** Einzelne Plugins benutzen Werte, die nicht allgemein bekannt sind. Sie erscheinen nicht in der Liste.

## Einstellungen

Die Einstellungsseite schreibt das für dich. Beispiel für die `config.json`:

```json
{
  "platform": "AwtrixNG",
  "name": "AWTRIX NG",
  "clocks": [
    { "name": "Küchenuhr", "host": "192.168.1.20" },
    { "name": "Schreibtischuhr", "host": "192.168.1.21", "brightness": false }
  ],
  "messages": [
    { "name": "Haustür", "text": "Jemand ist an der Tür", "color": "#FF8800", "icon": "bell" },
    { "name": "Wasser", "text": "Wasser!", "color": "#FF0000", "icon": "warning", "important": true, "clocks": "Schreibtischuhr" }
  ],
  "language": "de",
  "quietHours": { "start": "22:00", "end": "07:00" }
}
```

| Einstellung einer Uhr | Voreinstellung | Bedeutung |
| --- | --- | --- |
| `name` | | Name in der Home-App |
| `host` | | IP-Adresse, mit Port, wenn er nicht 80 ist |
| `brightness` | `true` | Helligkeitsregler in der Home-App |
| `sensors` | `true` | Temperatur und Luftfeuchtigkeit |
| `lightLevel` | `false` | Umgebungslicht |
| `username`, `password` | | Nur wenn auf der Uhr ein Login eingestellt ist |

| Allgemeine Einstellung | Voreinstellung | Bedeutung |
| --- | --- | --- |
| `language` | `en` | Wörter und Dezimalzeichen auf der Uhr: `en` oder `de` |
| `temperatureUnit` | `celsius` | `celsius` oder `fahrenheit`, für Werte auf der Uhr |
| `quietHours` | | In dieser Zeit erscheinen nur wichtige Meldungen |
| `debug` | `false` | Mehr ins Log schreiben, zum Beispiel warum eine Seite nicht erscheint |
| `homebridgeLogin` | | `username` und `password` eines Homebridge-Benutzers, nur für Werte von Matter-Geräten |

Werte fügst du mit **Find devices** hinzu, weil jeder einen technischen Namen hat.

## Sicherheit

- Das Plugin spricht nur mit deinen Uhren und mit deinem eigenen Homebridge. Es schickt nichts ins Internet und sammelt keine Daten.
- **Werte auf der Uhr** brauchen die Einstellung **Gerätesteuerung über UI aktivieren**, auch „Insecure Mode“ genannt. Damit kann jeder in deinem Netzwerk, der die PIN deiner Homebridge kennt, ihre Geräte steuern. In den meisten Heimnetzen ist das in Ordnung. Benutze es aber nicht, wenn Fremde in deinem Netzwerk sind. Alle anderen Funktionen laufen ohne diese Einstellung.
- **Matter-Geräte** brauchen den Login eines Homebridge-Benutzers. Lege dafür einen eigenen ohne Administratorrechte an. Das Plugin benutzt ihn nur bei deinem eigenen Homebridge und nur zum Lesen von Werten.
- Der Login einer Uhr und der des Homebridge-Benutzers stehen in der `config.json` von Homebridge. Gib deine Sicherungen deshalb nicht weiter.

## Hilfe bei Problemen

| Log | Was tun |
| --- | --- |
| `no answer` | IP-Adresse prüfen, und ob Homebridge und Uhr im selben Netzwerk sind. |
| `this clock runs AWTRIX 3` | AWTRIX NG auf der Uhr installieren. |
| `it asks for a user name and password` | Login der Uhr in den Plugin-Einstellungen eintragen. |
| `the display is off` | Die Meldung wurde absichtlich ausgelassen. Soll sie trotzdem kommen, *Important* einschalten. |
| `No values can be read from Homebridge` | **Gerätesteuerung über UI** einschalten, siehe [Werte auf der Uhr](#werte-auf-der-uhr). In Docker den Netzwerkmodus `host` benutzen. |
| `The values of Matter devices cannot be read` | Der Rest der Zeile nennt den Grund. Siehe [Matter-Geräte](#matter-geräte). |
| `was not found in Homebridge` | Das Gerät ist weg oder wurde neu eingerichtet. Den Wert entfernen und neu hinzufügen. |

„Keine Antwort“ in der Home-App heißt, dass die Uhr nicht antwortet, zum Beispiel weil sie keinen Strom hat. Das Plugin versucht es alle 30 Sekunden erneut und verbindet sich von selbst. Homebridge muss dafür nicht neu gestartet werden.

Fehlt ein Wert auf der Uhr? Schalte unter **Advanced** die Einstellung **Debug logging** ein und starte Homebridge neu. Im Log steht dann, was gefunden wurde und warum eine Seite nicht erscheint.

**Fehler melden, Rückmeldung geben oder einen Wunsch äußern**

- [Fehler melden](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/issues/new?template=bug-report.yml)
- [Ein Wert fehlt oder ist falsch](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/issues/new?template=value-problem.yml)
- [Uhr funktioniert](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/issues/new?template=clock-works.yml)
- [Wunsch äußern](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/issues/new?template=feature-request.yml)

Die Formulare sind auf Englisch, du kannst sie aber **gerne auf Deutsch ausfüllen**. Das Plugin ist ein Hobbyprojekt, deshalb gibt es keine feste Antwortzeit.

## Teststand

| | Stand |
| --- | --- |
| Automatische Tests mit simulierten Uhren, mit Node.js 22, 24 und 26 | Ja |
| Werte eines anderen Plugins, mit Homebridge 2.6.0 und simulierter Uhr | Ja |
| Echte TC001 (AWTRIX NG 1.3.0) | Verbindung, Display und Meldungen, auch bei ausgeschaltetem Display |
| Echte TC002 (AWTRIX NG 1.3.0) | Verbindung, Display und Meldungen, auch bei ausgeschaltetem Display |
| Werte eines anderen Plugins an einer echten Uhr | Text mit passendem Icon, Auswahl der Uhren, mit und ohne Namen. Getestet mit einem FRITZ!DECT 440 |
| Töne, wichtige Meldungen und Nachtruhe an TC001 und TC002 | Ja |
| Umgebungslicht und Login einer TC001 | Ja |
| Seiten nur bei Bedarf (alle Arten), Meldungen, die bleiben, und Auswahl eines Tons, an einer echten Uhr | Ja |
| Werte von Matter-Geräten an einer echten Uhr, mit Tuya-Geräten | Ja |
| Echte TC001 und TC002 im Netzwerk finden und das Plugin ganz neu einrichten | Ja |
| Uhr ohne Strom | Verbindet sich nach dem Einstecken von selbst |

Läuft das Plugin auch mit deiner Uhr? [Schreib uns, was bei dir funktioniert](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/issues/new?template=clock-works.yml).

## Projekt unterstützen

Das Plugin ist kostenlos und bleibt es auch. Wenn es dir gefällt, kannst du mir [über PayPal einen Kaffee ausgeben](https://www.paypal.me/2Qt2beStr8). Das ist freiwillig und schaltet nichts frei.

## Hinweise und Lizenz

- Dieses Plugin ist ein unabhängiges Hobbyprojekt. Es ist **kein offizielles Produkt von Ulanzi, AWTRIX, Apple oder Homebridge**. Keiner von ihnen ist daran beteiligt oder dafür verantwortlich. „Certified by Homebridge“ heißt, dass das Plugin die automatischen Prüfungen des Homebridge-Teams bestanden hat und von ihm geprüft wurde, siehe die [Anforderungen](https://github.com/homebridge/plugins/wiki/Certified-by-Homebridge).
- Ulanzi, AWTRIX, AWTRIX NG, Apple, Apple Home, HomeKit, Matter, Homebridge und alle anderen Produkt- und Firmennamen gehören ihren jeweiligen Inhabern. Sie werden nur genannt, um zu beschreiben, womit das Plugin funktioniert.
- Das Plugin enthält keinen Code, keine Schriften, Icons oder Logos von Ulanzi oder AWTRIX NG. Logo und Icons wurden für dieses Projekt gezeichnet.
- Die Firmware AWTRIX NG gehört nicht zu diesem Plugin. Sie hat eine eigene [Lizenz](https://github.com/Blueforcer/awtrix-ng/blob/main/LICENSE.md), und du installierst sie auf eigene Gefahr.
- Die Software wird ohne jede Gewährleistung bereitgestellt, die Nutzung erfolgt auf eigene Gefahr.

Lizenz: [MIT](../LICENSE). Änderungen: [CHANGELOG](../CHANGELOG.md).
