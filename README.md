<p align="center">
  <img src="custom_components/crosshatch/brand/icon.png" width="96" alt="Crosshatch logo: a tile, half black, half crosshatched">
</p>

<h1 align="center">Crosshatch</h1>

<p align="center"><b>No greys. Just ink.</b><br>A pure black and white theme for Home Assistant, made for e-ink. Light and dark.</p>

![A dashboard in Crosshatch, half light, half dark](images/split.png)

Graphite smudges. Ink doesn't. Most themes for e-ink turn colours into greys, and greys look muddy on e-paper. Crosshatch has only black and white. Where others use grey, it uses lines and dots, the way engravers have drawn shade for centuries.

## What you get

- **You see what's on.** Something that's on is a black tile. Off is white with an outline. No answer from the device: a dashed outline.
- **Hatching instead of grey**, on sliders, dials, charts and maps.
- **Every page, not only the dashboard:** popups, menus, Settings, search, history, calendar, map and the editor.
- **Charts you can read without colour.** Each line has its own dash, each state its own pattern.
- **Maps like an architect's plan:** solid houses, white streets, a hatched sea.
- **Lamp colours in words:** "2700 K" and "Orange" instead of swatches that all look the same on e-ink.
- **A legend for every chart**, showing the line or pattern to look for.
- **Dark mode** that swaps ink and paper everywhere.
- **Sharp on any screen.** The patterns are drawn to fit whole pixels of your display.

| Light | Dark |
|---|---|
| ![The dashboard, white with black ink](images/hero-light.png) | ![The same dashboard, black with white ink](images/hero-dark.png) |

![Tiles, a dial, a menu, the weather and the colour wheel, in pure black and white](images/details.png)

![A town map with black houses, white streets and a hatched lake, half light, half dark](images/map.png)

*Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.*

| Popup | Charts |
|---|---|
| ![The popup of a lamp: a hatched slider, and colours as words](images/popup.png) | ![Charts with solid, dashed and dotted lines](images/charts.png) |

![Three phones, light and dark](images/phone.png)

## Install

One download. No card-mod or other add-ons needed.

1. **Download it**, then restart Home Assistant when it asks you to.

   [![Open Crosshatch in your Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=kacho&repository=crosshatch&category=integration)

2. **Add it** and leave "Use Crosshatch now" on.

   [![Add Crosshatch to Home Assistant](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=crosshatch)

3. **Reload the page.** In the Home Assistant app, quit it completely and open it again. If tiles that are on don't turn black, the old page is still in use: clear it with **Reset frontend cache** in the app's settings, under **Debugging**.

Light or dark follows your device. To choose yourself, or to use Crosshatch on one screen only, open your profile and look under **Theme**.

Why an integration and not a plain theme? A theme file can only hold colours and sizes. The hatching, the charts and the maps need a small script, and this way both arrive together.

## On an e-ink screen

![The dashboard on a tablet and on a pocket-size e-reader, side by side](images/eink.png)

*The screens are real screenshots, the devices are drawings.*

- **Give the screen its own Home Assistant user.** The theme belongs to the user, so your phone can keep another one.
- **Use light mode.** It leaves fewer ghosts behind than large black areas.
- **Turn on the fast refresh mode** of your tablet for scrolling, and a full refresh every few pages.
- **Turn off animations** in the tablet's accessibility settings. Crosshatch stops most of Home Assistant's own.

## What stays grey

- Camera pictures and photos of people. Album covers become black and white photos.
- Custom cards that bring fixed colours of their own.

## Good to know

- Tested with Home Assistant 2026.12 in Chromium, Firefox and WebKit, the engine of Safari and the Apple apps.
- Crosshatch draws nothing while another theme is chosen.
- It restyles parts inside Home Assistant that can change with an update. If something looks wrong after one, please [open an issue](https://github.com/kacho/crosshatch/issues) with a screenshot and your version.

## Remove

Choose another theme, delete **Crosshatch** in **Settings → Devices & services**, then remove it in the Marketplace. If Crosshatch had replaced another default theme, that one comes back.

## Licence

[MIT](LICENSE). Not affiliated with Home Assistant.
