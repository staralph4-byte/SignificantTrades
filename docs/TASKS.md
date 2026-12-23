# Tasks

One task per item. Each task states the goal and when it is done.
Do new work on branch `next`. Do only small fixes on `master`.

## Open

### 1. New-version link from `next`
Goal: show the `next` branch at its own URL, separate from the lite live link.
Done when: Netlify or Vercel (or a second repo) serves the `next` build and the URL is written in `STATUS.md`.

### 2. Protect `master`
Goal: stop accidental pushes to the live lite branch.
Done when: a GitHub ruleset blocks deletions and force pushes on `master`, and `STATUS.md` says so.

### 3. Add the fallback zip to the release
Goal: keep a ready copy of the live app.
Done when: `dist.zip` is attached to the `v2.6.0-lite` release on GitHub.

### 4. Check tiny prices
Goal: confirm chart precision for pairs below 1e-6 (10-decimal cap).
Done when: one such pair is tested live and the y-axis, price label and tooltip are readable, or the cap is changed.

### 5. Auto-load a new version after deploy
Goal: remove the "old version until reload" problem from the service worker.
Done when: after a new deploy, one reload loads the new files, with no stale cache.

### 6. Test on a phone
Goal: confirm the live link works on a phone on mobile data.
Done when: trades, chart, and Settings connections work, and any console error is written in `STATUS.md`.

### 7. Exchange connector notes
Goal: one short page per exchange in `docs/exchanges/`.
Done when: each page gives socket URL, subscription, REST fallback, and known limits for that exchange.

### 8. Batching and reconnect notes
Goal: a short `docs/streaming.md` for the 75 ms trade batch, the 30 s reconnect cap with jitter, and how to test them.
Done when: the page states the code locations and the outage test steps.

### 9. Chart burst safety
Goal: cap the chart trade queue or batch DOM row writes if traffic grows.
Done when: a measured burst on BTCUSD shows bounded queue size with no lost trades, or a decision not to change it is recorded.

## Done

- Tag `v2.6.0-lite` on commit `5807cb3`.
- Docs files `docs/STATUS.md`, `docs/TASKS.md`, `docs/PROMPTING.md` on `next`.
