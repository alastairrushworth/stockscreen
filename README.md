# S&P 500 Stock Screener

A **fully static** stock screener for the S&P 500. A GitHub Actions job
refreshes prices, fundamentals and company descriptions every weekday;
everything is committed as compact JSON and the browser does all ranking
client-side, with no server or database.

![screener](https://img.shields.io/badge/hosting-GitHub%20Pages-blue) ![data](https://img.shields.io/badge/data-Yahoo%20Finance-orange)

## Features

- **Screener**: rank the S&P 500 by a composite z-score across valuation,
  quality, momentum, risk and growth metrics. Presets (Value, Quality,
  Momentum, Low-Vol, Dividend, Multi-Factor) or toggle individual metrics.
  Sort any column, filter by sector / market cap, export to CSV.
- **Definitions on hover**: every column header has a tooltip explaining the
  metric and whether higher or lower is better. Hovering a company name shows
  what the company does.
- **Auto-update**: `update-data.yml` runs every weekday after the US close and
  commits fresh data back to the repo, which redeploys the site.

## How it works

```
GitHub Actions (weekdays)                      GitHub Pages (static)
┌──────────────────────────────────┐           ┌──────────────────────────┐
│ fetch_data.py                     │  commits  │ index.html + js/ + css/   │
│   • S&P 500 list (Wikipedia)      │ ────────► │  • fetch() data/*.json    │
│   • 2y daily prices, fundamentals │ data/     │  • scoring and ranking    │
│     and descriptions (yfinance)   │  *.json   │    entirely in the browser │
└──────────────────────────────────┘           └──────────────────────────┘
```

### Data files (`data/`)

| File | Contents |
|------|----------|
| `meta.json` | Run timestamp, universe size, latest price date, source flag |
| `screen.json` | One record per ticker with all current metrics (Yahoo) |
| `descriptions.json` | Short "what the company does" text per ticker, from Yahoo's business summary cut to a sentence or two. Loaded after the table, since it's only needed on hover. |

## Setup

### 1. Run it locally

Serve over HTTP (browsers block `fetch` from `file://`):

```bash
python -m http.server 8000
# open http://localhost:8000
```

To generate synthetic sample data instead of real data:
`python scripts/make_sample.py`.

### 2. Get real data

```bash
pip install -r scripts/requirements.txt
python scripts/fetch_data.py   # ~5–15 min for 500 tickers
```

`fetch_data.py` writes `screen.json`, `descriptions.json` and `meta.json`, and
refreshes `sitemap.xml`.

### 3. Deploy on GitHub Pages

1. Push to GitHub.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
   `deploy.yml` publishes the repo root on every push to `main`.
3. **Settings → Actions → General → Workflow permissions → Read and write** so
   the data job can commit.
4. Trigger the first run from **Actions → Update data**.

## Important limitations

- **Current data only.** Fundamentals are Yahoo's latest figures, not a point-in-time history.
- **Unofficial price data.** Yahoo prices can have gaps or errors; missing
  values are excluded from ranking.
- **Relative scores.** The composite score compares stocks within the current
  filters, so it changes when you filter by sector or size.

> Not investment advice. For research and education only.

## Customising

- **Universe**: edit `get_universe()` in `scripts/universe.py` (e.g. read a
  `tickers.txt`, or switch to the S&P 400/600 Wikipedia tables).
- **Price history / description length**: `PRICE_PERIOD` and
  `DESCRIPTION_MIN_CHARS` / `DESCRIPTION_MAX_CHARS` in `scripts/config.py`.
- **Metrics, definitions, presets**: `js/metrics.js`.

## Project layout

```
index.html                  # UI shell
css/style.css
js/util.js                  # stats + formatting helpers
js/metrics.js               # metric registry, column definitions, presets
js/tooltip.js               # hover/focus tooltips
js/screener.js              # composite scoring + ranking table
js/app.js                   # data loading
scripts/universe.py         # S&P 500 list loader
scripts/fetch_data.py       # prices, fundamentals, descriptions (yfinance)
scripts/make_sample.py      # synthetic sample-data generator
scripts/config.py
.github/workflows/update-data.yml  # weekdays after the US close
.github/workflows/deploy.yml       # publish to GitHub Pages on push to main
data/                       # generated JSON (committed by the job)
```
