# Working on Crosshatch

A pure black and white theme for Home Assistant, made for e-ink. These are the rules for anyone, person or AI, who changes it.

## Design rules

- Only pure black and pure white. Never grey, always hatching. Only photos are an exception; album covers are black and white photos. Lamp colours are words ("2700 K", "Orange"): swatches all look alike on e-ink.
- On = black tile, off = white with an outline, unavailable = dashed, can't be pressed = dashed with solid text.
- Keep the white line above the shadow of black tiles, the solid menu shadows and the checker behind popups.
- No noise. What covers a window is solid, the glass is white.
- A black tile swaps ink and paper, but its sliders and selectors keep their own paper: ink always means "this much" and "this one".
- Dark is the inverse, checked by eye.

## How it works

| File | Does |
|---|---|
| `custom_components/crosshatch/theme.yaml` | colours and sizes. Chart colours are near black on purpose: the number N is pattern N |
| `custom_components/crosshatch/crosshatch.js` | patterns, styles for each part, charts, map (drawn layer by layer in `drawMap`), logos. Draws nothing with another theme |
| `custom_components/crosshatch/__init__.py` | adds both to Home Assistant, puts the theme back after "reload themes" |

- `--ch-ink` and `--ch-paper` swap inside a black tile. Use these in new rules, not `--crosshatch-ink`.
- Fixed colours and faded text inside Home Assistant's parts are found and replaced by `fixesFor`. Add a rule only where that isn't enough.
- Safari and the Apple apps can't repeat a pattern in a filter: see `SAFARI`.

## Before a release

`demo/` holds a made-up house on `http://127.0.0.1:8124` (needs Docker):

1. First time: `demo/start.sh`, `python3 demo/setup.py`, then `demo/rebuild.sh full`.
2. `demo/final.sh` checks the install, all screens in both modes and three browser engines, and lists every grey or coloured spot.
3. Look at the contact sheets in `demo/shots` (`S-*`, `F-*`). Numbers don't see ugliness.
4. Raise `version` in `manifest.json`, or browsers keep the old script.

`.github/workflows/validate.yml` checks every push. Its actions are fixed to exact commits; Dependabot proposes newer ones.
