# Stockscreen rebuild specs

Design specs for rebuilding the screener around three parts: peer sets,
management esteem and fundamental quality (an anomaly score). Nothing here is
implemented yet; the live site is still the S&P 500 screener described in the
top-level README.

| File | What it covers |
| --- | --- |
| [00-overview.md](00-overview.md) | How the three parts fit together, the screen, data, build order and cross-cutting open questions |
| [01-peer-sets.md](01-peer-sets.md) | The yearly peer map and each company's peer list |
| [02-management-esteem.md](02-management-esteem.md) | A company score from the talent-flow network of officers and staff |
| [03-fundamental-quality.md](03-fundamental-quality.md) | An unsigned anomaly score for each company's fundamentals against its peers |

These are markdown exports of the Claude Docs written on 31 Oct and
1 Nov 2026. The three diagrams in those docs (the pipeline, the screen's
quadrants and the esteem prestige flow) aren't included in these copies.
