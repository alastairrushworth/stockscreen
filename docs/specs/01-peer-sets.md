# Stockscreen — Peer Sets Spec

Nov 1, 2026 · @Alastair

This spec defines the peer map: a low-dimensional embedding of each company built mainly from descriptions of what it does. Price co-movement dimensions are added only if they help. It is an independent step in the [Stockscreen Rebuild overview](00-overview.md), and its outputs feed the [fundamental quality](03-fundamental-quality.md) work and the screen.

## What this step produces

For each company and year, this step produces map coordinates and a peer list. It's built and tested on its own, before the anomaly work and without using anything from it.

| Output | What it is | Used by |
| --- | --- | --- |
| Map coordinates | 2–3 description dimensions, plus 1–2 price dimensions if they pass the test | The fundamental quality anomaly score |
| Peer list | The company's nearest neighbours on the map | The screen's peer-relative percentiles |

- **Independent:** chosen on its own known-peer test (see Evaluation), never on how well the anomaly score flags accounting cases.
- **Universe-agnostic:** built over whichever equity universe the project is set to.

## Description dimensions

The description dimensions are 2–3 abstract axes compressed from a text embedding of what each company does. No axis has a name; only position and distance matter.

1. **Text:** the business section of that year's filing, such as Item 1 of a US 10-K or the strategic report in a UK annual report.
2. **Standardise:** an LLM rewrites the section as a fixed-format profile of about 300 words, covering products and services, customers, geography and business model.
   - It uses only the filing text, so lengths and focus are comparable and writing style doesn't drive the map.
   - **Hindsight guard:** the company name and tickers are removed before the rewrite, and the prompt forbids outside knowledge. A sample of profiles is checked against their source for facts that aren't in it.
3. **Embed:** one vector per company-year from a text embedding model. The model name and version are stored so vectors can be regenerated.
4. **Compress:** reduce the embedding to 2–3 dimensions. Candidates include PCA and UMAP, chosen by the known-peer test.
   - The method must keep nearby companies nearby, because the anomaly work relies on local neighbourhoods.
   - It must also support year-to-year alignment (see Over time).

The number of dimensions is fixed at 2–3. We still report how the full embedding scores on the known-peer test, so the accuracy lost by compressing is visible.

## Price dimensions

Price dimensions are an optional 1–2 extra axes built from how stock returns move together after removing market moves. They're kept only if the combined map matches known peers better than the description-only map.

1. **Input:** daily total returns over a trailing window, proposed as 2 years up to the map date.
2. **Strip the market:** regress each stock on the market, and optionally on size and value factors, then correlate what's left over.
3. **Make it robust:** shrink the correlation matrix (Ledoit–Wolf) and require a minimum overlap of trading days.
4. **Embed:** turn the leftover correlations into distances and compress them to 1–2 dimensions, for example with classical multidimensional scaling.
5. **Combine:** scale the price block against the description block with a weight, tested as part of the evaluation, so neither swamps the other.

Prices may catch links that descriptions miss, such as shared commodity or interest-rate exposure. They're still judged on the known-peer test, which may undervalue that.

## Over time

A new map is built each year from the filings and prices available at that date, then aligned with the previous year's map. That keeps hindsight out of past anomaly scores, and coordinates stay comparable from year to year.

- **Point in time:** a filing counts only from its publication date, and prices only up to the map date.
- **Alignment:** each year's map is rotated, and flipped where needed, onto the previous year's map, using the companies present in both (Procrustes alignment).
- **Movement:** a company that changes business moves across the map, and that movement is stored as a by-product.
- **History:** the maps must go back far enough to cover the oldest case in the fundamental quality case bank, plus its 6–24 month lead window.

## Peer lists

Each company's peer list is its nearest neighbours on the map, so the map is the single source of what "peer" means.

- **Size:** the nearest k companies, proposed as k = 10, with a minimum-closeness floor so niche companies get fewer, better peers.
- **Thin sets:** if fewer than 5 peers pass the floor, the list widens to the nearest 20 and is flagged as low confidence.
- **Explainability:** each peer's distance is stored, along with the profile themes the two companies share, so the site can show why a peer is there.
- **Churn:** we report how much each company's peer list changes from year to year.

## Evaluation

A candidate map is judged by how well a company's map neighbours match its known peers. The proposed headline measure is the share of a company's named competitors that are among its 10 nearest neighbours, averaged over companies. It is to be confirmed and then fixed before any testing.

**Known peers**

| Source | What it is | Notes |
| --- | --- | --- |
| Competitors named in filings | Rivals named in the competition section of a 10-K or annual report | Only named rivals inside the universe count; many companies name none, or only private rivals |
| Hand-curated groups | Groups we label ourselves, such as housebuilders, miners and big pharma | Small but fully trusted; reported as the share of each member's 10 nearest neighbours in the same group |

Named competitors are taken from the same point-in-time filings as the descriptions.

**What gets compared**

| Candidate | Role |
| --- | --- |
| Description map, 2–3 dimensions | Main candidate, across text models and compression methods |
| Description map plus 1–2 price dimensions | Kept only if it beats the description-only map |
| Standard sector codes | Baseline the map must beat |
| Full text embedding, uncompressed | Ceiling, showing what compression costs |

**Guards against overfitting**

1. **Hold out test companies.** Split companies into development and test sets. The test set is used once, on the final choice.
2. **Keep a log of every configuration tried**, including failures.
3. **Tune only on development companies**, including the text model, compression method, dimension count and price weight.
4. **Report uncertainty**, such as bootstrap intervals on the headline measure.

The filings' named competitors could partly reflect the same wording the map is built from. Hand-curated groups are an independent check on this.

## Data

The sources depend on the configured universe. Whatever the source, it must provide:

- Each year's filing as full text, with its business and competition sections, and its publication date.
- Daily total returns for every company, with enough history for a 2-year window before the first map date.
- Standard sector codes for the baseline.
- Coverage back to the oldest case in the fundamental quality case bank.

For reference, full-text 10-Ks on SEC EDGAR meet these for US companies. UK annual reports are less standardised, so finding the right sections is harder.

## Open questions

- [ ] Is the headline measure right: the share of named competitors among the 10 nearest neighbours?
- [ ] Embedding model and standardising LLM: hosted APIs or local open models?
- [ ] Should financials be on the map, even though the anomaly score excludes them for now?
- [ ] How should thinly traded stocks be placed when their return correlations are unreliable?
- [ ] Which date each year should the map be built on?
- [ ] Should 2 or 3 description dimensions be used, or should the known-peer test choose between them?
