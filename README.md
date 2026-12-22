# Big Clock (Große Uhr) – Stream Deck plugin

**English** | [Deutsch](README.de.md)

A clock that spans several keys: for example, hours on one key and minutes on the next. It comes with ten designs, some of them animated.

![All designs](docs/designs.png)

## Features

- **Display per key:** hours, minutes, seconds, AM/PM, day, month, year (2026), or the year split across two keys (20 and 26)
- **Hour format:** 24-hour, 12-hour, or 12-hour with a small AM/PM label
- **Designs:** flip clock, classic LED, LED tiles, flip-dot, retro LCD, Nixie tubes, split-flap board, VFD, oscilloscope, plain
- **Animations:** flaps turn over, Nixie tubes cycle through digits and flicker at random, the oscilloscope beam leaves an afterglow. Can be turned off per key.
- **Colors:** choose the digit and background colors
- **Key press:** does nothing, or switches the design of all clock keys if you want it to
- **Languages:** English and German, following the language of the Stream Deck app

## Installation

1. Download [`de.local.grosseuhr.streamDeckPlugin`](de.local.grosseuhr.streamDeckPlugin) and double-click it.
2. Confirm the prompt in the Stream Deck app.
3. Drag "Clock Tile" onto a key, then set "Display" and "Design".

Requires Windows and a Stream Deck app version that supports Node.js 24 plugins. Developed and used with version 8.0 on a Stream Deck XL.

## Development

The plugin has no dependencies and no build step. You need Node.js 24 to run the tests:

```
node test/mock.js      # simulates the Stream Deck app and checks the plugin
node test/flicker.js   # checks the random Nixie flicker
node test/ui.js        # checks the settings page in English and German (uses Edge)
node test/preview.js   # writes a preview to test/v.html
```

To build the package, run this in PowerShell, then rename `uhr.zip` to `de.local.grosseuhr.streamDeckPlugin`:

```
C:\Windows\System32\tar.exe -a -cf uhr.zip de.local.grosseuhr.sdPlugin
```

| File | Contents |
| --- | --- |
| `de.local.grosseuhr.sdPlugin/bin/plugin.js` | Drawing, animations, connection to the app |
| `de.local.grosseuhr.sdPlugin/ui/designs.js` | Names and default colors of the designs |
| `de.local.grosseuhr.sdPlugin/ui/feld.html` | Settings for a key, in English and German |
| `de.local.grosseuhr.sdPlugin/de.json` | German plugin name and description |

For the flap animations, the plugin reads the outlines of the installed Arial Bold font. If the font is missing, the flaps change without animation.

Licensed under the [MIT License](LICENSE).

Made with [Claude Code](https://claude.com/claude-code).
