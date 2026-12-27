# Kassie Kangaroo's Hoppin' Party

Four toddler games starring Kassie Kangaroo, gathered in one hub that installs to a phone or tablet Home Screen and works offline:

| Game | Folder in the site | Source |
|---|---|---|
| Kassie Collects (tap-to-collect, 15 worlds) | `/collect/` | `src/collect.html` |
| Kassie at the Market (shopping and cooking, 29 recipes) | `/market/` | `src/market.html` |
| Color with Kassie! (jigsaw puzzles and coloring, 15 pictures) | `/colors/` | `src/colors.html` |
| Kassie in the Garden (plant, water, pick, 17 crops) | `/garden/` | `src/garden.html` |

Each game is a single self-contained HTML file: art, sound and Kassie's voice clips are built in.

The site works on recent iPhones and iPads, in portrait and landscape, in Safari and from the Home Screen. Older iPads on iOS 12 are sent automatically to a compatible copy under `/legacy/`.

## Build

Needs Python 3, Node.js and Playwright, which renders the app icons.

```bash
./build.sh
```

This writes the Netlify site to `party/netlify/`:
- the hub and the four games
- the manifest, the offline service worker and the headers
- the icons
- the iOS 12 copy in `/legacy/`

The first run installs the packages that the iOS 12 build needs (`legacy/`, `npm ci`).

To make a zip for a Netlify drag-and-drop deploy:

```bash
./package-zip.sh hoppin-party-netlify.zip
```

## Layout

| Path | What it holds |
|---|---|
| `src/` | The four games, edited directly. |
| `party/build.py` | Builds the site: the hub (`party/hub.template.html`), the back-to-party balloon added to each game, and the offline service worker. |
| `assets/` | The hub's splash art and Kassie's "Hi!" clip. |
| `k/` | Kassie's shared drawing and the icon renderer. |
| `legacy/` | The iOS 12 build: Babel and PostCSS transforms plus a small runtime layer in `legacy/src/`. |
| `tests/` | Playwright checks (see below). |
| `tools/mkscript.py` | Writes `docs/kassie-elevenlabs-voice-script.txt`, the ElevenLabs recording script. |

The checks in `tests/`:
- `phone.js`: every page at iPhone sizes, with notch and home-bar insets.
- `mk.js` and `mk2.js`: Market play-throughs.
- `cw.js`: the new Collect worlds.
- `lg*.js` with `sim.js`: the iOS 12 copy.

They expect the built site to be served locally, e.g. `python3 -m http.server 8765` in `party/netlify`, plus port 8766 for the `lg*` tests.

## Voice

The Market speaks with the device voice until its ElevenLabs clips are added. The Garden says each crop's name once a `crop_<id>` clip exists, and otherwise says the colour. The recording script is in `docs/`.
