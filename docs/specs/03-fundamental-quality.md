# Stockscreen — Fundamental Quality Spec

Nov 1, 2026 · @Alastair

This spec defines an anomaly score for each company's fundamentals: how unusual its financial ratios are for a business in its position on the peer map. It is part of the [Stockscreen Rebuild overview](00-overview.md). The method isn't fixed. Candidates are compared on how well they flag a bank of known accounting-problem cases.

## What the score is

The score is a single unsigned number: how anomalous a company's fundamentals are, taken together, for a business in its position on the peer map. It doesn't say whether the anomaly is a strength or a weakness.

- **Not a signal on its own.** The anomaly score isn't expected to predict stock performance alone. The hypothesis is that it does in combination with management esteem and peer position.
- **Peers are central.** Each company is judged against businesses near it on the 2–3 dimensional peer map produced by the [peer sets](01-peer-sets.md) work, assumed here to be high quality.
- **Multivariate.** Anomaly is judged on all the ratios jointly, not ratio by ratio.
- **Universe-agnostic.** The equity universe is a project setting, and nothing here depends on which universe is chosen.
- **Financials excluded for now.** Banks and insurers aren't scored in the first version, because most standard ratios don't apply to them.

## Features

The first version includes every candidate ratio, and filtering comes later. Each ratio divides by a size measure such as revenue, assets or equity, so companies of different sizes are comparable.

| Family | Example ratios | Statements |
| --- | --- | --- |
| Profitability | Gross, operating and net margin; ROA; ROIC | Income, balance sheet |
| Cash conversion | Operating cash flow / net income; FCF / revenue; capex / depreciation | Cash flow, income |
| Leverage and liquidity | Net debt / EBITDA; interest cover; current ratio; debt / assets | Balance sheet, income |
| Working capital | Receivables / revenue; inventory / revenue; payables / cost of sales | Balance sheet, income |
| Accruals | Total accruals / assets; difference between earnings and operating cash flow | All three |
| Manipulation indicators | The eight Beneish M-score parts: receivables, gross margin, asset quality, sales growth, depreciation, SG&A, leverage and accruals indices | All three |
| Growth and dilution | Revenue growth; share count change | Income, equity |

- **Levels and changes:** every ratio enters both as its current level and as its change from the prior year, because sudden shifts often signal problems.
- **Scaling:** at each date, every feature is rank-transformed across the universe and mapped to a normal shape. This handles extreme skew and meaningless edge values, such as debt / equity when equity is negative.
- **Filtering later:** any narrowing of the feature list happens inside the development data only (see Evaluation), so it can't leak information from the test cases.

## Missing data

How to handle missing ratios is an important part of the exploration. Two kinds of gap are treated differently.

| Kind of gap | Example | Treatment |
| --- | --- | --- |
| Structural | A software company has no inventory; a new listing has no prior year for changes | The algorithm handles it directly, with no filling in or assumed values |
| Data gap | The figure exists in the accounts, but our source didn't capture it | Fix at source by getting better data, not by modelling around it |

- Preferred direction: an adapted algorithm that scores a company using only the ratios that apply to it, for example trees that never split on a missing feature.
- We'll track coverage of data gaps by source and year. If coverage is poor, that points to the dataset, not the model.
- Companies with too few applicable ratios get no score, and the minimum is set during exploration.

## Candidate methods

The leading candidate is an isolation forest adapted in two ways: it favours the peer-map coordinates when splitting, and it works on a compressed version of the ratios. Every candidate must beat simple baselines to be kept.

**Leading candidate: peer-prioritised isolation forest**

1. **Compress the ratios** into a few components, so the 2–3 map coordinates aren't swamped by dozens of ratio features. Options to test: PCA, robust PCA and a small autoencoder.
2. **Favour the map when splitting.** Trees choose map coordinates with higher probability, or for their first few splits. Early splits then carve out local neighbourhoods on the map, and later splits isolate unusual companies within them.
3. **Skip features that don't apply.** Trees don't split on a feature the company structurally lacks (see Missing data).
4. **Score** as the usual isolation forest anomaly score, averaged over trees.

**Alternatives and baselines**

| Candidate | How it uses the peer map | Role |
| --- | --- | --- |
| Peer-prioritised isolation forest | Map coordinates favoured in splits | Leading candidate |
| Expected versus actual, then isolation forest | Predict each ratio from map neighbours, then score the gaps | Alternative |
| Peer-weighted local outlier factor | Neighbours weighted by map distance, on the compressed ratios | Alternative |
| Plain isolation forest, ratios only | None | Baseline |
| Plain isolation forest, ratios plus coordinates | Coordinates as ordinary features | Baseline |
| Beneish M-score alone | None | Baseline: a known manipulation detector |

Settings to explore include the number of components, the strength of the map preference, tree depth and the number of trees. Each setting tried counts towards the overfitting budget below.

## Evaluation

A method is judged by the share of known accounting-problem cases it ranks in the top 10% most anomalous, using accounts published 6–24 months before each problem became public. That headline measure is fixed now, before any testing.

**The case bank**

Cases are confirmed accounting problems: fraud, material restatements, regulator sanctions on the accounts, and auditor resignations citing concerns. Collapses and insolvencies without an accounting problem don't count.

| Field | Notes |
| --- | --- |
| Company | Linked to the company table |
| Case type | Fraud, restatement, regulator sanction or auditor resignation |
| Disclosure date | When the problem first became public; the 6–24 month window is measured back from here |
| Affected periods | Which accounts were misstated, where known |
| Sources | Links to the enforcement notice, restatement or announcement |

The bank covers the configured universe. Whether to add cases from other markets if there are too few is an open question.

**Guards against overfitting**

This is a small-data problem, so the protocol matters as much as the method.

1. **Hold out test cases.** Split cases by date: older cases for development, the most recent for a final test. The test set is used once, on the final choice.
2. **Keep a log of every configuration tried**, including failures, and report how many were tried.
3. **Tune only inside development**, including feature filtering, compression settings and the strength of the map preference.
4. **Beat the baselines**, especially the Beneish M-score alone. A complex method that can't is dropped.
5. **Report uncertainty**, such as bootstrap intervals on the headline measure, since a few cases can swing it.
6. **Report secondary views** for context only: other cut-offs and lead times, and how many flagged companies had no known problem.

## Data

The fundamentals source depends on the configured universe. Whatever the source, it must provide:

- All three statements, at least annually, with enough line items for the ratio families above.
- The publication date of each set of accounts, so past scores use only what was public at the time.
- At least two consecutive years per company, for the change features.
- Enough history to cover the case bank's disclosure dates plus the 6–24 month lead window.

For reference, the existing SEC pipeline meets these for US companies. UK coverage looked thin when checked earlier: tagged filings seem to start around 2021 and may not cover AIM.

## Open questions

- [ ] Should the doc be renamed, for example to Fundamental Anomaly, now that the score is unsigned?
- [ ] Should cases from other markets be added if the configured universe has too few?
- [ ] Should scores use annual accounts only, or interim results too?
- [ ] What is the minimum number of applicable ratios needed to score a company?
- [ ] When should financials be added, and with what ratio set?
