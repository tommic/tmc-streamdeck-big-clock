# Große Uhr (Big Clock) – Stream-Deck-Plugin

[English](README.md) | **Deutsch**

Eine Uhr über mehrere Tasten: zum Beispiel die Stunden auf einer Taste, die Minuten auf der nächsten. Mit zehn Designs, einige davon animiert.

![Alle Designs](docs/designs.de.png)

## Funktionen

- **Anzeige pro Taste:** Stunden, Minuten, Sekunden, AM/PM, Tag, Monat, Jahr (2026) oder das Jahr geteilt auf zwei Tasten (20 und 26)
- **Stundenformat:** 24 Stunden, 12 Stunden oder 12 Stunden mit kleinem AM/PM
- **Designs:** Klappuhr, LED klassisch, LED-Kacheln, Flip-Dot, Retro-LCD, Nixie-Röhren, Bahnhofstafel, VFD, Oszilloskop, Schlicht
- **Animationen:** Klappen blättern um, Nixies rattern durch und flackern zufällig, der Oszilloskop-Strahl leuchtet nach. Pro Taste abschaltbar.
- **Farben:** Ziffern und Hintergrund frei wählbar
- **Tastendruck:** macht nichts oder schaltet auf Wunsch das Design aller Uhr-Tasten weiter
- **Sprachen:** Deutsch und Englisch, je nach Sprache der Stream-Deck-App

## Installation

1. [`de.local.grosseuhr.streamDeckPlugin`](de.local.grosseuhr.streamDeckPlugin) herunterladen und doppelklicken.
2. Die Abfrage in der Stream-Deck-App bestätigen.
3. „Uhr-Feld“ auf eine Taste ziehen und unter „Anzeige“ und „Design“ einstellen.

Voraussetzung ist Windows mit einer Stream-Deck-App, die Plugins mit Node.js 24 unterstützt. Entwickelt und benutzt mit Version 8.0 auf einem Stream Deck XL.

## Entwicklung

Das Plugin hat keine Abhängigkeiten und keinen Build-Schritt. Zum Testen wird Node.js 24 gebraucht:

```
node test/mock.js      # spielt die Stream-Deck-App nach und prüft das Plugin
node test/flicker.js   # prüft das zufällige Nixie-Flackern
node test/ui.js        # prüft die Einstellungsseite auf Deutsch und Englisch (mit Edge)
node test/preview.js   # schreibt eine Vorschau nach test/v.html
```

Paket bauen (PowerShell, danach `uhr.zip` in `de.local.grosseuhr.streamDeckPlugin` umbenennen):

```
C:\Windows\System32\tar.exe -a -cf uhr.zip de.local.grosseuhr.sdPlugin
```

| Datei | Inhalt |
| --- | --- |
| `de.local.grosseuhr.sdPlugin/bin/plugin.js` | Zeichnen, Animationen, Verbindung zur App |
| `de.local.grosseuhr.sdPlugin/ui/designs.js` | Namen und Standardfarben der Designs |
| `de.local.grosseuhr.sdPlugin/ui/feld.html` | Einstellungen einer Taste, auf Englisch und Deutsch |
| `de.local.grosseuhr.sdPlugin/de.json` | Deutscher Name und Beschreibung des Plugins |

Für die Klapp-Animationen liest das Plugin die Umrisse der installierten Schrift Arial Bold. Fehlt sie, wechseln die Klappen ohne Animation.

Lizenz: [MIT](LICENSE).

Entstanden mit [Claude Code](https://claude.com/claude-code).
