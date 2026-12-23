# Status

Short facts about this project. Read this file first in each new chat.
Update it at the end of each task.

## Links

- Live app (lite fallback): https://staralph4-byte.github.io/SignificantTrades/
- Repo (fork): https://github.com/staralph4-byte/SignificantTrades
- Original repo (archived, read-only): https://github.com/Tucsky/SignificantTrades
- Local app: http://127.0.0.1:8787/ (run `start.cmd`, or `py -m http.server 8787 --bind 127.0.0.1 --directory dist`)

## Branches and releases

- `master` is the lite branch. Each push to `master` builds and deploys the live link with `.github/workflows/deploy.yml` (GitHub Pages, source = GitHub Actions). Keep it small and reliable.
- `next` is for new work and experiments. It is not deployed.
- Tag `v2.6.0-lite` marks the frozen fallback release (commit `5807cb3`).
- Put `dist.zip` on the GitHub release as a backup copy of the live app.
- Small lite fixes go on `master` and get a patch tag, for example `v2.6.1-lite`. Features stay on `next`.
- Branch protection on `master`: not checked from here. Add a ruleset to block deletions and force pushes (Settings > Rules).

## Last change

- `5807cb3` Cap reconnect delay at 30 s with jitter and batch socket trades every 75 ms.
- `ce0e91f` Repair the legacy app: drop the dead `cors.aggr.trade` proxy, update retired exchange endpoints (Coinbase, Bitfinex, Bybit, OKX, Deribit, Binance Futures), price precision from price size.

## What works (checked live on BTCUSD, local build)

- Binance spot, Binance Futures, Coinbase, Kraken, Bitstamp, Gdax, OKX, Deribit, Huobi, Bybit.
- Binance Futures uses `wss://fstream.binance.com/ws` with `SUBSCRIBE` to `@trade` and `@forceOrder`. REST fallback: `fapi.binance.com/fapi/v1/trades` every 2 s after 8 s of socket silence.
- Reconnect delay doubles per retry, caps at 30 s, with 10% jitter.
- Socket trades are batched once per 75 ms per exchange before emit.
- Chart price precision: `decimalsForPrice(price) = min(10, max(2, 3 - floor(log10(price))))`, set with `minMove`.
- REST calls go direct (no proxy). Assets use relative paths, so `dist/` works from any folder or host.
- Outage test: 9 feeds cut and refused for 70 s. Max scheduled wait 32368 ms. Trades returned 18.4 s after network allowed again.
- Batch test (10 s window): no trades lost; min emit gap 76 ms.

## Known limits

- Exchange endpoints can block a network or country. Some feeds depend on the network path.
- Bitfinex REST has no CORS, so the app uses a built-in fallback pair list.
- FTX, Poloniex and BitMEX connectors were removed. HitBTC is off by default.
- Huobi REST `api.hbdm.com` has no CORS.
- Price precision is capped at 10 decimals. Pairs cheaper than 1e-6 are not checked live.
- The app installs a service worker. After a deploy, a user may see the old version until one reload.
- No history server. Historical data needs `API_URL` (optional).
- Old exchange `connect()` rejections during an outage log "Uncaught (in promise)". They do not block recovery.

## Build and check

- Node 20 or newer. Webpack 4 needs `NODE_OPTIONS=--openssl-legacy-provider` on Node 17+.
- `npm install`, then `npm run build`. On GitHub Actions (Ubuntu) this works as written.
- On this Windows PC `npm run build` failed because the portable npm lacked `node-gyp`. Working command:
  `node node_modules/@vue/cli-service/bin/vue-cli-service.js build`
  with `NODE_OPTIONS=--openssl-legacy-provider` set.
- If build fails with `EPERM ... rmdir dist`, stop the local server, delete `dist`, build again.
- `dist/` and `dist.zip` are not in git. `dist/` is 3.7 MB. `dist.zip` is 1.1 MB.

## Not checked

- Live trades on the public GitHub Pages link (only the served files were checked).
- Phone on mobile data.
- Pairs cheaper than 1e-6.
- Branch ruleset on `master`.

## Next

1. Create the new-version link from `next` (Netlify or Vercel, or a second repo).
2. Add the `master` branch ruleset.
3. See `docs/TASKS.md`.
