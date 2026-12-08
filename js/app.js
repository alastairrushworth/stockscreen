/* App bootstrap: load data and init the screener. */

async function loadJson(path) {
  const res = await fetch(path, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

function showMeta(meta) {
  const bar = document.getElementById("meta-bar");
  const parts = [
    `<strong>${escapeHtml(meta.universe)}</strong>`,
    `${meta.priced ?? meta.count} stocks`,
    meta.priceDate ? `prices as of ${escapeHtml(meta.priceDate)}` : null,
    `updated ${escapeHtml(meta.updated)}`,
    `source: ${escapeHtml(meta.source)}`,
  ].filter(Boolean);
  bar.innerHTML = parts.join(" &nbsp;·&nbsp; ");
  if (meta.sample) {
    const note = document.getElementById("sample-note");
    note.style.display = "block";
    note.innerHTML =
      "⚠ Showing <strong>synthetic sample data</strong>. Numbers are random and " +
      "for demo only. Enable the GitHub Actions job (or run " +
      "<code>python scripts/fetch_data.py</code>) to populate real S&P 500 data.";
  }
}

async function main() {
  Tooltip.init();
  try {
    const [meta, screen] = await Promise.all([
      loadJson("data/meta.json"),
      loadJson("data/screen.json"),
    ]);
    showMeta(meta);
    Screener.init({ meta, screen });
  } catch (err) {
    document.getElementById("meta-bar").innerHTML =
      `<span class="error">Failed to load data: ${escapeHtml(err.message)}. ` +
      `If running locally, serve over HTTP (e.g. <code>python -m http.server</code>) ` +
      `rather than opening the file directly.</span>`;
    console.error(err);
    return;
  }

  // Company descriptions are only needed on hover, so they load after the
  // table is on screen. If the file is missing, names still show in full.
  loadJson("data/descriptions.json")
    .then((d) => Screener.setDescriptions(d.descriptions || d))
    .catch((err) => console.warn("No company descriptions:", err.message));
}

main();
