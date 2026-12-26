# AWTRIX NG für Homebridge

[English version](../README.md)

Bringt deine Ulanzi-Pixeluhr in Apple Home: Display schalten, Helligkeit einstellen und Meldungen per Automation auf der Uhr anzeigen.

> [!IMPORTANT]
> Auf der Uhr muss [AWTRIX NG](https://github.com/Blueforcer/awtrix-ng) laufen. Die originale Ulanzi-Firmware und AWTRIX 3 werden nicht unterstützt.

> [!NOTE]
> Das ist eine Beta. Siehe [Teststand](#teststand).

## Was du bekommst

| In der Home-App | TC001 | TC002 |
| --- | :---: | :---: |
| Display ein und aus, als Lampe | Ja | Ja |
| Helligkeit (abschaltbar) | Ja | Ja |
| Meldungen, je ein Schalter | Ja | Ja |
| Temperatur und Luftfeuchtigkeit (abschaltbar) | Ja | Kein Sensor |
| Umgebungslicht (auf Wunsch) | Ja | Kein Sensor |

Das Plugin spricht direkt in deinem Netzwerk mit der Uhr. Es braucht keine Cloud und kein MQTT.

Von sich aus liest das Plugin nur. Auf der Uhr ändert sich nur etwas, wenn du oder eine Automation in der Home-App etwas schaltet. Deine Apps und Scripts auf der Uhr bleiben, wie sie sind.

## Einrichtung

1. Gib der Uhr im Router eine feste IP-Adresse.
2. Suche in der Homebridge-Oberfläche nach `@2qt2bestr8/homebridge-awtrix-ng` und installiere das Plugin.
3. Öffne die Plugin-Einstellungen, füge deine Uhr mit Name und IP-Adresse hinzu und speichere.
4. Starte Homebridge neu. Im Log steht `connected` mit Modell und Firmware-Version, und die Uhr erscheint in der Home-App.

Voraussetzungen: Homebridge 1.8 oder 2.x, Node.js 22, 24 oder 26.

## Meldungen

Jede Meldung ist ein Schalter in der Home-App. Schaltest du ihn ein, zeigt die Uhr den Text, und der Schalter geht von selbst wieder aus. So benutzt du ihn in einer Automation: *Wenn die Haustür geöffnet wird, „Haustür“ einschalten*.

| Einstellung | Bedeutung |
| --- | --- |
| Name | Name des Schalters. Ein neuer Name ergibt einen neuen Schalter. |
| Text | Was die Uhr zeigt. Ein langer Text läuft einmal ganz durch. |
| Text color | Farbe aus der Liste oder eine eigene, zum Beispiel `#FF8800`. |
| Icon | Name oder Nummer eines Icons, das auf der Uhr gespeichert ist. |
| Sound | Name eines Tons, der auf der Uhr gespeichert ist. |
| Duration | Sekunden. Leer: bis der Text einmal durchgelaufen ist. |
| Important | Siehe unten. |
| Only on these clocks | Namen der Uhren, mit Komma getrennt. Leer: alle. |

**Nachts:** Ist das Display aus oder gilt gerade die Nachtruhe (Quiet hours), wird eine Meldung nicht gezeigt, auch nicht später. Eine **wichtige** Meldung (Important) kommt immer: Sie schaltet ein dunkles Display für die Dauer der Meldung ein und ersetzt die Meldung, die gerade läuft.

Für die Nachtruhe gilt die Uhrzeit des Homebridge-Rechners. In Docker muss dafür die Zeitzone (`TZ`) stimmen.

## Gut zu wissen

- **Automatische Helligkeit der TC001:** Änderst du die Helligkeit in der Home-App, muss das Plugin die automatische Helligkeit abschalten, sonst würde die Uhr den Wert ignorieren. Soll sie an bleiben, schalte in den Plugin-Einstellungen „Brightness slider“ aus.
- **„Alle Lichter aus“** schaltet auch das Display aus, weil es in der Home-App eine Lampe ist.
- **Temperatur:** Der Sensor sitzt neben den LEDs. Stimmt der Wert nicht, stelle auf der Weboberfläche der Uhr den Temperatur-Offset ein (System > Brightness & sensors).
- **Umgebungslicht:** Die Uhr misst Prozent, HomeKit kennt nur Lux. Aus 45 Prozent werden also 45 Lux.
- **Aktualisierung:** Das Plugin liest den Zustand alle 30 Sekunden. So lange kann es dauern, bis eine Änderung an der Uhr selbst in der Home-App erscheint.

## Hilfe bei Problemen

| Log | Was tun |
| --- | --- |
| `no answer` | IP-Adresse prüfen, und ob Homebridge und Uhr im selben Netzwerk sind. |
| `this clock runs AWTRIX 3` | AWTRIX NG auf der Uhr installieren. |
| `it asks for a user name and password` | Login der Uhr in den Plugin-Einstellungen eintragen. |
| `the display is off` | Die Meldung wurde absichtlich ausgelassen. Soll sie trotzdem kommen, „Important“ einschalten. |

„Keine Antwort“ in der Home-App heißt, dass die Uhr zweimal nacheinander nicht geantwortet hat. Das gibt sich von selbst, sobald sie wieder erreichbar ist.

## Teststand

| | Stand |
| --- | --- |
| Automatische Tests mit simulierten Uhren | Ja, mit Node.js 22, 24 und 26 |
| Echte TC001 (AWTRIX NG 1.3.0) | Verbindung, Display und Meldungen |
| Echte TC002 (AWTRIX NG 1.3.0) | Verbindung, Display und Meldungen |

Noch nicht an einer echten Uhr bestätigt: Icons, Töne, Nachtruhe, wichtige Meldungen, Login und Umgebungslicht.

## Hinweis und Lizenz

Unabhängiges Projekt, nicht verbunden mit Ulanzi, AWTRIX, Homebridge oder Apple. [MIT-Lizenz](../LICENSE).
