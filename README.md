# MBT — v1.9.8
A PWA backgammon app based on gnubg.

## Tutor (fork addition)
After you submit a checker play, tap **Why?** (or open **Hints**). A tutor panel explains:
- **The big picture**: game plan (race, holding, priming, blitz, bear-in…), race standing in pips.
- **What the best play does**: points made, hits, slots (and the rolls that cover them next turn), shots left.
- **Why it beats your move**: exact shot counts ("11/36 rolls: any 4, 3-1, 2-2"), structure, primes, anchors,
  builders, stacking, bear-off efficiency, and whether the difference is about winning or gammons.
- **Concepts to remember**: short principle cards (golden point, priming, duplication, timing…).

Tap any move in the hint list to see why it ranks where it does. All logic is in `tutor.js`
(no dependencies, runs offline). It uses GNUbg's ranking and adds its own exact roll counting.

## Disclaimer
Please be aware, as I am, that this is a personal, functional project maintained in my spare time, where the current architecture is the result of successive iterations rather than an initial design.
Several parts of mbt.js could use some refactoring.
Feedback and contributions are welcome.

## License
This project is distributed under the GNU GPL v3 license.

## Dependencies
- gnubg WASM port: https://github.com/hwatheod/gnubg-web
- html2canvas: https://github.com/niklasvh/html2canvas

## Running locally
MBT is a static site with no build step, but it must be served over HTTP: opening `index.html`
straight from disk (`file://`) will not work, because the browser blocks loading `gnubg.wasm` /
`gnubg.data` and registering the service worker from `file://` URLs.

From the project root, start any static web server, for example:

```sh
python3 -m http.server 8000
# or
npx serve -l 8000 .
```

Then open http://localhost:8000/ (or `fr.html`, `es.html`, `de.html`, `tr.html` for the other languages).
`localhost` counts as a secure context, so the service worker and PWA features work without HTTPS.

**Seeing your edits:** the service worker caches every file cache-first, so after changing a file
a normal reload may still show the old version. While developing, either:
- open DevTools → Application → Service Workers and tick **Update on reload** (or **Bypass for network**), or
- bump `CACHE_NAME` in `service-worker.js` (and the `?203` query strings if you changed a cached script/CSS).

Notes:
- The "report a position" feature posts to `api/report.php`, which is not part of this repo, so it fails locally.
- Visit counting (GoatCounter) is loaded from an external script; blocking it has no effect on the app.

## Deployment
Serve the files from the root directory of a web server.
The .htaccess and assetlinks.json files are not included
as they are specific to the hosting environment.
