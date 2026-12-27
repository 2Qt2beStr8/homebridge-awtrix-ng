# Roadmap

🇬🇧 [English version](../../ROADMAP.md) · [Zurück zur deutschen Anleitung](../README.de.md)

Hier steht, wohin sich AWTRIX NG für Homebridge entwickeln soll. Die Reihenfolge kann sich ändern, je nachdem, welche Rückmeldungen kommen.

## Woran gearbeitet wird

| Thema | Stand | Worum es geht |
| --- | --- | --- |
| **Uhr in der Home-App** | Fertig | Display, Helligkeit, Meldungen und die Sensoren der TC001. |
| **Werte aller Homebridge-Plugins** | Fertig | Aus einer Liste auswählen, ohne technisches Wissen. |
| **Icons inklusive** | Fertig | Das Plugin wählt ein passendes Icon und schickt es mit. |
| **Tests an echten Uhren** | Fertig | Werte, Icons, Töne, Nachtruhe und wichtige Meldungen auf TC001 und TC002. |
| **Stabile Version 1.0.0** | Fertig | Mit Auswahl der Uhren für jeden Wert und jede Meldung. |
| **Von Homebridge verifiziert** | Fertig | Das Homebridge-Team hat das Plugin geprüft. |
| **Seiten nur bei Bedarf** | Fertig | Einen Wert nur zeigen, wenn eine Bedingung erfüllt ist. |
| **Meldungen, die bleiben** | Fertig | So lange, wie ihr Schalter eingeschaltet ist. |
| **Uhren von selbst finden** | Fertig | Die IP-Adresse muss nicht mehr eingetippt werden. |
| **Matter-Werte** | Fertig | Werte, die ein Plugin nur über Matter anbietet, zum Beispiel die Leistung einer Steckdose. |

## Ideen für später

| Thema | Worum es geht |
| --- | --- |
| **Neue IP-Adresse** | Eine Uhr, die eine neue IP-Adresse bekommen hat, wird von selbst wiedergefunden. |

Fehlt dir etwas? [Schreib uns deinen Wunsch](https://github.com/2Qt2beStr8/homebridge-awtrix-ng/issues/new?template=feature-request.yml), gerne auf Deutsch.

## Wie Versionen erscheinen

- **Betas** sind zum Ausprobieren da und sammeln Rückmeldungen.
- Jede Version muss die **automatischen Tests** mit Node.js 22, 24 und 26 bestehen.
- Der [Teststand](../README.de.md#teststand) zeigt, was wirklich getestet ist. Automatische Tests allein zählen nicht als Test an einer echten Uhr.
