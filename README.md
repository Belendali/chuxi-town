# 除夕小镇 · Chaoshan New Year's Eve

A 3D experiment: a small Chaoshan-style town on New Year's Eve. Pick one of the twelve shichen (时辰)
to see what the town is doing — sweeping before dawn, pasting couplets, the flower street, carrying
mandarin trees home, offerings at the ancestral hall, the lion and dragon dance, the mandarin-leaf bath
and new clothes, cooking, the reunion dinner, the night stroll, midnight firecrackers and fireworks,
and the red paper left on the ground.

Everything is procedural Three.js (no model files). Open `index.html` through any static server:

    python3 -m http.server 8840

- `src/town.js` — houses with curled roofs, ancestral hall, flower street stalls, courtyard, tub, ground
- `src/people.js` — townsfolk figures and their walking/wandering/sitting behaviour
- `src/shichen.js` — the twelve shichen: captions, camera spots, and what everyone does
- `src/parade.js` — lion dance, dragon dance, drummers
- `src/fx.js` — fireworks, firecracker sparks, smoke, red paper scraps
- `src/landscape.js` — round terrace, lake, layered peaks with mist, sky, clouds
- `src/paint.js` — the painterly post-process (palette grade, ink lines, paper)
- `src/main.js` — renderer, opening shot, lighting through the day, time controls, UI

URL options: `?t=0..11` starts at a shichen (0 = 寅 … 11 = 丑) and skips the opening shot, `&still` starts paused, `?nointro` skips the opening shot.
Keys: ← → switch shichen, space play/pause.

Bump `window.__V` in `index.html` on each deploy so browsers fetch fresh scripts.
