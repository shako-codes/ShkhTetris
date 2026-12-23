# ShkhTetris

A focused, browser-based Tetris game inspired by the dark surfaces, fine separators, and vivid green accent on [shako.ge](https://shako.ge). Built with HTML, CSS, vanilla JavaScript, and Canvas; no framework, build step, backend, or external assets are required.

## Run locally

Open this folder in VS Code and start **Live Server** from `index.html`. You can also serve the folder with Python:

```sh
python3 -m http.server 8000
```

Then visit [http://localhost:8000](http://localhost:8000). ES modules require a local web server; opening `index.html` directly as a `file://` URL is not supported by every browser.

## Controls

| Key | Action |
| --- | --- |
| ← / → | Move (hold for continuous movement) |
| ↓ | Soft drop |
| ↑ / Z | Rotate clockwise / counterclockwise |
| Space | Hard drop |
| C | Hold piece |
| P / Esc | Pause or resume |
| R | Restart |

Touch controls are also available on mobile. Sound is off until enabled with the sound button; it is generated locally with the Web Audio API, so no external or VS Code sound files are needed.

## Scoring

Single, double, triple, and four-line clears score 100, 300, 500, and 800 points respectively, multiplied by the current level. Soft drops score one point per cell and hard drops score two. The level increases every ten lines. Best score is saved in browser local storage.

## Project structure

- `js/board.js` — board, collision checks, locking, and line clears
- `js/pieces.js` — tetromino definitions, rotation, and seven-bag randomizer
- `js/game.js` — game state, SRS wall kicks, gravity, hold, and scoring
- `js/controls.js` — keyboard and touch control handling
- `js/audio.js` — optional Web Audio effects
- `js/storage.js` — high-score persistence
- `js/main.js` — canvas drawing and interface wiring
