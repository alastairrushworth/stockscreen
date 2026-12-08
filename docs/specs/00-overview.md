# Stockscreen Rebuild — Overview

Oct 31, 2026 · @Alastair

The rebuilt stockscreen places each company on two axes, management esteem and fundamental anomaly, and compares it with its own peer set. Three specs define the parts, and this one describes how they work together.

## The three parts

| Part | Question it answers | Output | Status |
| --- | --- | --- | --- |
| [Peer sets](01-peer-sets.md) | Who does this company really compete with? Also provides the peer map the anomaly score uses. | A yearly peer map and a peer list for each company | Reviewed; map chosen by testing |
| [Management esteem](02-management-esteem.md) | How well regarded is this team in the talent network? | An esteem score for each company | Reviewed, with a few items open |
| [Fundamental quality](03-fundamental-quality.md) | How unusual are its fundamentals for a business like it? | An unsigned anomaly score for each company | Reviewed; method to be chosen by testing |

## How they work together

Esteem and the fundamental anomaly score are calculated independently of each other. Peer sets do two jobs: their peer map is an input to the anomaly score, and at the end they frame the comparison of each company's two scores with those of its real competitors.

> _Diagram not included in this copy: pipeline · three parts, one comparison, then the site. See the original Claude Doc._

This keeps the two axes distinct: esteem uses no financial data, and the anomaly score uses no people data. It also lets each part be built and tested on its own.

Each part updates at its own pace: esteem monthly, the peer map yearly, and the anomaly score with each new set of accounts. The screen uses the latest of each available at its date.

## The screen

Each company gets two percentiles, one for esteem and one for fundamental anomaly, both measured within its own peer set. The anomaly score alone isn't expected to predict performance; the hypothesis is that the combination does.

> _Diagram not included in this copy: the screen · 2 peer-relative axes, 4 quadrants. See the original Claude Doc._

The quadrant labels are descriptions, not recommendations, because we won't know whether high esteem is good until the signal is tested.

- **Whole-universe scores are kept too.** A top-quartile company in a structurally poor industry is still in a poor industry, and the site should say so.
- **Thin peer sets are flagged** as low confidence.
- **Banks and insurers have no anomaly score** in the first version, because the fundamental quality spec excludes them for now.

**Views**

- **Screen:** the scatter of all companies, with dot size showing market cap and colour showing peer cluster, plus filters for sector, size and confidence.
- **Company page:** its position on the screen, its peers and why each is a peer, and its team-level esteem, and the ratios behind its anomaly score against the peer median.
- **Peer map:** a 2D view of the peer map, for browsing neighbourhoods.

## Shared decisions

| Topic | Decision |
| --- | --- |
| Geography | The equity universe is a project setting, decided later. Specs are written to work with any universe. |
| Scored companies | Earlier working choice was the FTSE All-Share plus AIM; now set by the universe setting |
| Main objective | Company scores that give a testable signal; a trading signal isn't assumed until it's tested |
| Public site | Company scores only; person-level data and scores stay internal |

The site's `data/` folder is published as it stands, so person-level data can't be stored there. The full register and career data will also need storage outside the site.

## Data

The three parts need eleven datasets, and every one must be point in time: each row records when it became public, and nothing is used before that date. Sources depend on the universe, so both live options are shown. All sources are candidates still to be checked.

| Data | Used by | Must provide | US candidate | UK candidate |
| --- | --- | --- | --- | --- |
| Universe history | All | Members at each past date, including delisted companies | Paid, or rebuilt from EDGAR and exchange lists | Paid, or rebuilt from London Stock Exchange lists |
| Company master | All | One ID per company, linking tickers, registry numbers and name changes | Built around EDGAR company IDs (CIK) | Built around Companies House numbers and ISINs |
| Prices and total returns | Peer price dimensions, screen market cap, signal test | Daily, adjusted for splits and dividends, including delisted companies | Yahoo today, but it drops delisted tickers | Yahoo today, same gap; pence quotes need converting |
| Factor returns | Peer price dimensions | Market, size and value returns | Kenneth French data library | University of Exeter UK factor data |
| Filing text | Peer descriptions and named competitors; esteem bios | Business and competition sections, with publication dates | EDGAR 10-K full text | Annual reports from the FCA National Storage Mechanism |
| Structured fundamentals | Anomaly score | All three statements as line items, with publication dates | SEC XBRL, the current pipeline | Companies House iXBRL accounts; thin before about 2021 |
| Sector codes | Peer baseline, screen filters | A standard classification at each date | SIC codes in EDGAR | ICB (licensed), or Companies House SIC codes |
| Officers and tenures | Esteem | People, roles, start and end dates | No registry: proxy statements, insider filings (Forms 3–5), 8-K appointment notices | Companies House officer data; bulk access still to check |
| Career and education | Esteem | Past employers and degrees, with a source for each fact | Filing bios, press, web | Annual report bios, regulatory announcements, web |
| Accounting-problem cases | Anomaly evaluation | Confirmed cases with disclosure dates | SEC enforcement releases (AAERs) | FRC enforcement outcomes, FCA notices |
| Known peers | Peer evaluation | Named competitors and hand-curated groups | 10-K competition sections, plus our labels | Annual reports, plus our labels |

- **Delisted companies are needed.** Many accounting cases end in delisting, so a universe of today's survivors would hide them and flatter every test.
- **One company ID across the parts.** The proposal is that esteem's organisations table becomes the company master that all three parts use.
- **A common history window.** The signal test can only cover years where all three parts have reliable data, so the part with the shortest coverage sets the window.
- **Free sources first.** The likely gaps are delisted prices, UK fundamentals before about 2021 and licensed sector codes. These are where paid data would help most.

## What carries over from today's code

| Piece today | In the rebuild |
| --- | --- |
| Yahoo price download | Keep, adapted to the configured universe |
| S&P 500 list from Wikipedia | Replace with the configured universe's constituent list |
| SEC fundamentals pipeline | Kept if the universe is US; otherwise replaced by local sources |
| Composite z-score screener | Replace with peer-relative comparison |
| Backtester | Undecided (see below) |
| GitHub Pages and Cloudflare | Keep for the public site |

## Plan and open questions

This order is proposed. Esteem comes first because it doesn't depend on the other two parts. The anomaly score needs the peer map, so it comes after peer sets.

1. **Esteem data:** collect from free sources and measure coverage by year.
2. **Esteem score:** build the network and calculate company scores.
3. **Peer sets:** build the known-peer test set and filing text, then compare candidate maps.
4. **Fundamental quality:** build the case bank and data, then compare candidate methods.
5. **The screen:** combine all three on the site.
6. **Signal test:** check against outcomes, with the method still to be decided.

**Open across all three**

- [ ] Is this build order right?
- [ ] Should the universe be chosen before esteem data collection starts? Esteem comes first but depends most on the universe, since Companies House exists only in the UK.
- [ ] Should esteem's organisations table be the shared company master?
- [ ] Is paid data acceptable where free sources have gaps, such as delisted prices?
- [ ] The anomaly score is already judged against map neighbours. Should the screen still show it as a percentile within the peer list?
- [ ] The screen colours dots by peer cluster, but the peer map has no clusters. Add clustering, or colour by something else?
- [ ] How should banks and insurers appear on the screen without an anomaly score?
- [ ] How often should the screen refresh, given the parts update monthly, yearly and with each set of accounts?
- [ ] Does the signal test need its own spec?
- [ ] Should the screen also offer a single combined ranking?
- [ ] Does the backtester survive for the signal test, or is it dropped?
- [ ] Should the site stay in plain JavaScript, or move to a framework?
- [ ] Where should the full register and career data be stored?
- [ ] If people's data is compiled at this scale, what data protection steps are needed, even with company-only publishing?
