# تمريني · Tamreeni
Arabic and English workout app for the phone. Source in `src`, the published site in `docs` (served by Vercel at https://my-workout-cyan.vercel.app on every push to `main`; settings in `vercel.json`).

To change it: edit `src`, then `npm ci && npx tsc && npx vitest run && npm run site`, commit and push. Open apps update themselves.
`npm run site` keeps `docs/data`, the packed 3D files (made with `tools/pack.py` from cihataykas/talktofit-3d-exercises). Never rename the localStorage key `tamreeni.v1`: people's data is in it. `worker/` is the optional free Cloudflare server for notifications and WHOOP.
