⚠️ The project moved to https://github.com/Tucsky/aggr !

Demo app at http://tucsky.github.io/aggr 🚀


# SignificantTrades [![Build Status](https://travis-ci.org/Tucsky/SignificantTrades.svg?branch=master)](https://travis-ci.org/Tucsky/SignificantTrades)

Live cryptocurrency trades visualizer.<br>
Currently supporting BitMEX, Bitfinex, Binance & Binance Futures, Gdax, Bitstamp, Deribit, Huobi, Okex, Hitbtc, Poloniex, Bybit and FTX ([see src/exchanges/](src/exchanges) for detail)

![screenshot](https://i.imgur.com/nHJxsdL.gif)

## What it do

This tool shows **markets orders filling limit orders** LIVE on the crypto markets.

- Show LIVE trades from exchanges on a specific pair (default BTCUSD)
- Filter noise by aggregating trades with the same timestamp (timeout based aggregation)
- Chart averaged price, buy & sell volume, price sma, volume ema ([lightweight-chart](https://github.com/tradingview/lightweight-charts) was used)
- Play audio when trade show up based on volume
- Scroll through historical data (when available)

Checkout [CHANGELOG.md](CHANGELOG.md) for details about the recent updates.

## How it works

The app is written in Vue.js, use the javascript WebSocket interface to connect to the exchanges API and listen to the trades events.
The raw trades are then dispatched to the chart component, while it aggregate trades for the list component.
Periodically a summary of market activity (volume, counts and liquidations) is sent to the stats & counters components.

## How to install & run locally

1. Clone the repo

```bash
git clone https://github.com/Tucsky/SignificantTrades
```

2. Install dependencies

```bash
npm install
```

3. Run dev mode

Dev mode is

```bash
npm run serve
```

This will automatically open a browser window at localhost:8080

Otherwise can build the application

```bash
npm run build
```

and access the dist/index.html directly in the browser later without having to run a command

...

5. Profit !

## Repaired build (this copy)

The legacy `legacy.aggr.trade` build stopped showing trades for two reasons, both fixed here:

- every REST call went through `https://cors.aggr.trade/`, a proxy that is now dead. `PROXY_URL` is empty, so the app talks to the exchanges directly (they all send CORS headers).
- several exchange connectors pointed at retired endpoints. Updated: Coinbase, Bitfinex, Bybit (v5), OKX (v5), Deribit (v2), Binance Futures. Removed: FTX (closed) and Poloniex (API blocked). HitBTC stays disabled by default.
- Binance Futures: the combined `/stream?streams=` endpoint and `@aggTrade` now answer but send no events. The app subscribes with the `SUBSCRIBE` method to `@trade` (works) and `@forceOrder` (liquidations). If the socket stays silent for 8 seconds, it polls `fapi/v1/trades` instead, so the feed keeps running on networks that block the futures socket.

The build uses relative asset paths, so the same `dist/` folder works from any folder, port or static host.

### Run on Windows

1. `npm install`
2. `npm run build`
3. double-click `start.cmd` -> opens http://127.0.0.1:8787/

`start.cmd` uses Python's built-in web server. Any static server works, for example `npx serve dist`.

### Host it online

`dist/` is the whole app and `dist.zip` is the same folder, zipped. No server code is needed: all exchange traffic comes from the browser. Config files are included.

- **Netlify** — `netlify.toml` sets the build and the publish folder. Connect the repo, or drag `dist.zip` onto https://app.netlify.com/drop for a quick deploy.
- **Cloudflare Pages** — connect the repo, build command `npm run build`, output directory `dist`, and add the environment variable `NODE_OPTIONS=--openssl-legacy-provider`.
- **Vercel** — `vercel.json` is ready, import the repo.
- **GitHub Pages** — push the repo, then Settings > Pages > Source: GitHub Actions. The workflow in `.github/workflows/deploy.yml` builds and deploys `dist`. It also works from the `/<repo>/` subfolder because the assets use relative paths.
- **Any other web server** — copy the content of `dist/` to the web root. `python -m http.server` is enough for a local test.

> Node 20 or newer is needed to build. `sass` replaces `node-sass` (which does not build on modern Node). On Node 17+ webpack 4 needs `NODE_OPTIONS=--openssl-legacy-provider`.

## Configuration

SignificantTrades is now using Vue Cli which allows you to configure the client using .env file.
Create a _.env.local_ or _.env.development_ or _.env.production_ file inside <code>/</code> folder.

| key                 | description                                                                          | example value                                                      |
| ------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| PROXY_URL           | what proxy url to use when fetching data from exchange's REST APIs                   | http://localhost:8080/                                             |
| API_URL             | define main historical endpoint                                                      | http://192.168.0.50:3000/{pair}/historical/{from}/{to}/{timeframe} |
| API_SUPPORTED_PAIRS | define when app should be trying to fetch historical data depending on selected pair | BTCUSD, ETHUSD                                                     |

## Implement historical data

You can use this project without historical data just by opening the app in your browser, as getting trades from exchanges is made directly in the browser using websocket api.

However, in order to show historical data you will need to setup your own server that will collect and distribute data on demand.

The current code for the server part is located in the [feature/server](https://github.com/Tucsky/SignificantTrades/tree/feature/server) branch.
Let's say you have a server instance running on port 3000, start the client with an environment variable `API_URL=http://localhost:3000/{pair}/historical/{from}/{to}/{timeframe} npm run serve`.

## Donate

BTC [3PK1bBK8sG3zAjPBPD7g3PL14Ndux3zWEz](bitcoin:3PK1bBK8sG3zAjPBPD7g3PL14Ndux3zWEz)
XMR 48NJj3RJDo33zMLaudQDdM8G6MfPrQbpeZU2YnRN2Ep6hbKyYRrS2ZSdiAKpkUXBcjD2pKiPqXtQmSZjZM7fC6YT6CMmoX6
