/*
 * Central registry of metrics and screener presets.
 * Loaded as a plain script — everything hangs off the global scope.
 *
 * Each metric: { key, label, group, fmt, betterLow, rankable, desc }
 *   betterLow = true  -> a LOWER value is "better" (cheap, low-risk, low-debt)
 *   rankable  = false -> display-only, excluded from composite scoring
 *   desc      = plain-English definition shown in the column-header tooltip
 *
 * Fundamentals come from Yahoo Finance and are trailing twelve months (TTM)
 * unless a definition says otherwise. Returns use dividend-adjusted prices.
 */
const METRICS = [
  // Size / price (display only)
  { key: "marketCap", label: "Mkt Cap", group: "Size", fmt: "usdB", betterLow: false, rankable: false,
    desc: "Market capitalisation: share price × shares outstanding, in billions of US dollars." },
  { key: "price", label: "Price", group: "Size", fmt: "usd", betterLow: false, rankable: false,
    desc: "Latest closing share price, in US dollars." },

  // Valuation
  { key: "pe", label: "P/E", group: "Valuation", fmt: "x", betterLow: true,
    desc: "Price to earnings: share price ÷ earnings per share over the last 12 months. Blank when earnings are negative." },
  { key: "forwardPe", label: "Fwd P/E", group: "Valuation", fmt: "x", betterLow: true,
    desc: "Forward P/E: share price ÷ analysts' consensus forecast of earnings per share for the next fiscal year." },
  { key: "pb", label: "P/B", group: "Valuation", fmt: "x", betterLow: true,
    desc: "Price to book: share price ÷ book value (shareholders' equity) per share." },
  { key: "ps", label: "P/S", group: "Valuation", fmt: "x", betterLow: true,
    desc: "Price to sales: market cap ÷ revenue over the last 12 months." },
  { key: "evEbitda", label: "EV/EBITDA", group: "Valuation", fmt: "x", betterLow: true,
    desc: "Enterprise value (market cap + debt − cash) ÷ EBITDA (earnings before interest, tax, depreciation and amortisation) over the last 12 months. Compares companies regardless of how they're financed." },
  { key: "earningsYield", label: "Earn Yield", group: "Valuation", fmt: "pct", betterLow: false,
    desc: "Earnings yield: earnings per share ÷ share price, the inverse of P/E. Higher means cheaper." },
  { key: "fcfYield", label: "FCF Yield", group: "Valuation", fmt: "pct", betterLow: false,
    desc: "Free cash flow yield: free cash flow (operating cash flow − capital spending) over the last 12 months ÷ market cap." },

  // Quality / profitability
  { key: "roe", label: "ROE", group: "Quality", fmt: "pct", betterLow: false,
    desc: "Return on equity: net income over the last 12 months ÷ shareholders' equity. Flattered by heavy debt or buybacks that shrink equity." },
  { key: "roa", label: "ROA", group: "Quality", fmt: "pct", betterLow: false,
    desc: "Return on assets: net income over the last 12 months ÷ total assets." },
  { key: "grossMargin", label: "Gross Mgn", group: "Quality", fmt: "pct", betterLow: false,
    desc: "Gross margin: (revenue − cost of goods sold) ÷ revenue, over the last 12 months." },
  { key: "operMargin", label: "Oper Mgn", group: "Quality", fmt: "pct", betterLow: false,
    desc: "Operating margin: operating income (after running costs, before interest and tax) ÷ revenue, over the last 12 months." },
  { key: "netMargin", label: "Net Mgn", group: "Quality", fmt: "pct", betterLow: false,
    desc: "Net margin: net income ÷ revenue, over the last 12 months." },
  { key: "debtToEquity", label: "Debt/Eq", group: "Quality", fmt: "x", betterLow: true,
    desc: "Total debt as a percentage of shareholders' equity, from the latest balance sheet. 100 means debt equals equity." },
  { key: "currentRatio", label: "Curr Ratio", group: "Quality", fmt: "x", betterLow: false,
    desc: "Current ratio: current assets ÷ current liabilities. Below 1 means short-term bills exceed short-term assets." },

  // Momentum
  { key: "mom1", label: "1M Ret", group: "Momentum", fmt: "pct", betterLow: false,
    desc: "Total return over the last month (21 trading days), including dividends." },
  { key: "mom3", label: "3M Ret", group: "Momentum", fmt: "pct", betterLow: false,
    desc: "Total return over the last 3 months (63 trading days), including dividends." },
  { key: "mom6", label: "6M Ret", group: "Momentum", fmt: "pct", betterLow: false,
    desc: "Total return over the last 6 months (126 trading days), including dividends." },
  { key: "mom12_1", label: "12-1M Ret", group: "Momentum", fmt: "pct", betterLow: false,
    desc: "Total return from 12 months ago to 1 month ago, skipping the latest month. The standard momentum measure, since very recent winners tend to dip back." },
  { key: "retYtd", label: "YTD Ret", group: "Momentum", fmt: "pct", betterLow: false,
    desc: "Total return since the last close of the previous calendar year, including dividends." },

  // Risk & income
  { key: "vol3m", label: "Vol 3M", group: "Risk & Income", fmt: "pct", betterLow: true,
    desc: "Volatility: annualised standard deviation of daily returns over the last 3 months." },
  { key: "vol12m", label: "Vol 12M", group: "Risk & Income", fmt: "pct", betterLow: true,
    desc: "Volatility: annualised standard deviation of daily returns over the last 12 months." },
  { key: "beta", label: "Beta", group: "Risk & Income", fmt: "x", betterLow: true,
    desc: "Beta: how much the stock tends to move with the market, from 5 years of monthly returns. 1 moves with the S&P 500; above 1 swings more." },
  { key: "divYield", label: "Div Yld", group: "Risk & Income", fmt: "pct", betterLow: false,
    desc: "Dividend yield: dividends per share over the next 12 months, at the current rate, ÷ share price." },
  { key: "payout", label: "Payout", group: "Risk & Income", fmt: "pct", betterLow: true,
    desc: "Payout ratio: dividends ÷ net income, over the last 12 months. Above 100% means paying out more than it earns." },

  // Growth
  { key: "revGrowth", label: "Rev Growth", group: "Growth", fmt: "pct", betterLow: false,
    desc: "Revenue growth: latest quarter's revenue vs the same quarter a year earlier." },
  { key: "earnGrowth", label: "Earn Growth", group: "Growth", fmt: "pct", betterLow: false,
    desc: "Earnings growth: latest quarter's earnings vs the same quarter a year earlier." },
];

const METRIC_BY_KEY = Object.fromEntries(METRICS.map((m) => [m.key, m]));

// Ordered list of metric groups for building UI sections.
const METRIC_GROUPS = ["Valuation", "Quality", "Momentum", "Risk & Income", "Growth", "Size"];

// Definitions for the table's non-metric columns.
const COLUMN_DESCS = {
  _rank: "Position in the table's current sort order.",
  ticker: "Stock ticker symbol.",
  name: "Company name. Hover over a name to see what the company does.",
  sector: "GICS sector, as listed in the S&P 500 constituents table on Wikipedia.",
  _score: "Composite score: the average z-score of the selected metrics, each flipped so higher is better and capped at ±3. Scores are relative to the stocks currently shown by the sector, size and search filters. Metrics a company is missing are skipped.",
};

// Screener presets: metric keys blended with equal weight. Direction is taken
// from each metric's betterLow flag, so we only list which metrics to include.
const PRESETS = {
  "Value":          ["earningsYield", "fcfYield", "pb", "ps", "evEbitda"],
  "Quality":        ["roe", "roa", "grossMargin", "netMargin", "debtToEquity"],
  "Momentum":       ["mom12_1", "mom6", "mom3"],
  "Low Volatility": ["vol12m", "vol3m", "beta"],
  "Dividend":       ["divYield", "fcfYield", "payout"],
  "Multi-Factor":   ["earningsYield", "fcfYield", "roe", "grossMargin", "mom12_1", "vol12m", "debtToEquity"],
};
