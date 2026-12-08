"""Configuration for the data-fetch job."""

# Where the S&P 500 constituent list comes from (free, no key).
UNIVERSE_URL = "https://en.wikipedia.org/wiki/List_of_S%26P_500_companies"

# How much daily price history to download. The longest metric (12-1M momentum)
# needs ~13 months of trading days, so 2y leaves comfortable headroom.
PRICE_PERIOD = "2y"

# Throttle / retry for the per-ticker fundamentals fetch (Yahoo rate-limits).
REQUEST_SLEEP = 0.3      # seconds between fundamental requests
MAX_RETRIES = 3

# Output location (served as-is by GitHub Pages).
DATA_DIR = "data"

# Public base URL where the site is served (used to generate sitemap.xml).
SITE_URL = "https://alastairrushworth.com/stockscreen/"

# Company descriptions are cut to whole sentences for the hover tooltip: stop
# once at least MIN characters are collected, never exceeding MAX.
DESCRIPTION_MIN_CHARS = 200
DESCRIPTION_MAX_CHARS = 420

# Round synthetic sample prices (make_sample.py) to keep the files small.
PRICE_DECIMALS = 3
