<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg" />
  <img src="docs/images/logo-light.svg" width="300" alt="Aura" />
</picture>

A launcher in the style of Apple TV for rooted LG webOS TVs

[![Check](https://github.com/lowfie/aura/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/lowfie/aura/actions/workflows/check.yml)
[![Release](https://img.shields.io/github/v/release/lowfie/aura)](https://github.com/lowfie/aura/releases/latest)

[Русский](README.md) · **English**

<img src="docs/images/demo.gif" width="800" alt="Demo: the main screen, the weather, the apps and a change of wallpaper" />

</div>

## Features

- **Main screen** with favorites, a clock, the weather and HDMI devices. Tiles can be moved, hidden and dragged.
- **Weather:** OK on the widget opens the hourly and 10-day forecast, wind, pressure, UV index and more.
- **Looks:** light and dark theme, transparency, photos and live wallpapers, clock styles and fonts, with a preview.
- **Holidays:** snow, a garland and drawn figures appear by date; they can be turned off.
- **Buttons and the pointer** of the Magic Remote work equally well.
- English and Russian.

![The main screen with the New Year decorations](docs/images/main.jpg)

| Weather                                   | Settings                              |
| ----------------------------------------- | ------------------------------------- |
| ![Weather](docs/images/weather.jpg)       | ![Settings](docs/images/settings.jpg) |
| **Wallpapers**                            | **Light theme**                       |
| ![Wallpapers](docs/images/wallpapers.jpg) | ![Light theme](docs/images/light.jpg) |

## Installation

You need a rooted LG TV with [Homebrew Channel](https://github.com/webosbrew/webos-homebrew-channel).
[Home Chooser](https://github.com/webosbrew/home-chooser) is only needed for the Home button of the remote: without
it, Aura opens like any other app. Tested on an LG G5 with webOS 25. Made for
webOS 5 and later (TVs from 2020 on), but not tested on other models. On webOS 5 and 6 falling snow,
live wallpapers and some animations are off at first: to turn them on choose All in Settings → Appearance →
Animations.

1. Add this repository in the settings of Homebrew Channel:

   ```
   https://raw.githubusercontent.com/lowfie/aura/homebrew/apps.json
   ```

2. Install Aura from the list of apps. New versions appear there too.
3. To open Aura with the Home button, install Home Chooser from Homebrew Channel and choose Aura in it.

## Development

TypeScript and Vite, no frameworks. Needs Node.js 18 or 20, and Chrome for the tests.

```sh
npm install
npm run dev      # demo in the browser, http://localhost:5173
npm run check    # formatting, ESLint, build and tests in Chrome
npm run package  # .ipk package in release/
```

The other documents are in Russian: [architecture](ARCHITECTURE.md), [contributing](CONTRIBUTING.md),
[changelog](CHANGELOG.md).

## Credits

- [Home Chooser](https://github.com/webosbrew/home-chooser): the Home button, the lists of apps and inputs (without it Homebrew Channel gives the lists). Its client is
  in `src/platform/vendor` (Apache-2.0).
- [Open-Meteo](https://open-meteo.com/): weather.
- [Wikimedia Commons](WALLPAPERS.md): wallpaper photos (CC0).
- [Fontsource](https://fontsource.org/): fonts (OFL).

## License

[PolyForm Noncommercial 1.0.0](LICENSE): you may use, change and share Aura for noncommercial purposes, but not sell it
or use it in a business. The Home Chooser client, the fonts and the photos have their own licenses, named above.

Not affiliated with LG or Apple. Names of apps belong to their owners.
