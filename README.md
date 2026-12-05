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
- Visit counting (GoatCounter) is loaded from an external script; blocking it has no effect on the app.

## Deployment
Serve the files from the root directory of a web server.
The .htaccess and assetlinks.json files are not included
as they are specific to the hosting environment.

### This fork: Cloudflare Pages
This fork is the Cloudflare Pages project **`aibgtutor`**, served at <https://aibgtutor.pages.dev>.

Deploys are automatic. On every push to GitHub (`s-avni/mbt`), the workflow
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) copies the site files into `_site/`
(leaving out `.git`, `.github`, `README.md` and `LICENSE`) and uploads them with Cloudflare's `wrangler` CLI:

- **Push to `main`:** updates the live site within a minute or two.
- **Push to any other branch:** makes a preview deployment at `https://<branch>.aibgtutor.pages.dev`.

See a deploy's progress, or re-run one, in the repo's **Actions** tab (**Run workflow** deploys without pushing).
Remember to push to the `github` remote; `origin` is the upstream Codeberg repo.

The workflow reads two repository secrets (**Settings → Secrets and variables → Actions**):

| Secret                  | What it is                                                                 |
| ----------------------- | -------------------------------------------------------------------------- |
| `CLOUDFLARE_API_TOKEN`  | A Cloudflare API token with **Account → Cloudflare Pages → Edit** permission |
| `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare Account ID, shown on the Cloudflare dashboard's overview page |

To deploy by hand from your machine (token saved in `~/.cloudflare-token`):

```sh
mkdir -p /tmp/mbt-site && rsync -a --delete --exclude .git --exclude .github --exclude README.md --exclude LICENSE ./ /tmp/mbt-site/
CLOUDFLARE_API_TOKEN="$(cat ~/.cloudflare-token)" CLOUDFLARE_ACCOUNT_ID=<your-account-id> \
npx wrangler pages deploy /tmp/mbt-site --project-name aibgtutor --branch main
```

Because the service worker caches files cache-first, returning visitors only get new versions after
`CACHE_NAME` in `service-worker.js` is bumped.
