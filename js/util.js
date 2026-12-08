/* Small math + formatting helpers shared across the app. */

function mean(arr) {
  if (!arr.length) return 0;
  let s = 0;
  for (const v of arr) s += v;
  return s / arr.length;
}

// Sample standard deviation (n-1). Returns 0 for <2 points.
function std(arr) {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  let s = 0;
  for (const v of arr) s += (v - m) * (v - m);
  return Math.sqrt(s / (arr.length - 1));
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/*
 * Cross-sectional z-scores, winsorised to +/-3 sigma. Input may contain
 * null/NaN; those positions return null. Output aligns to the input array.
 */
function zScores(vals) {
  const present = vals.filter((v) => v != null && isFinite(v));
  if (present.length < 3) return vals.map(() => null);
  const m = mean(present);
  const s = std(present);
  if (s === 0) return vals.map(() => null);
  return vals.map((v) =>
    v == null || !isFinite(v) ? null : clamp((v - m) / s, -3, 3)
  );
}

/* ---- formatting ---- */

// Escape text for safe use inside HTML content or a double-quoted attribute.
function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function fmtValue(v, type) {
  if (v == null || !isFinite(v)) return "–";
  switch (type) {
    case "pct": return (v * 100).toFixed(1) + "%";
    case "usd": return "$" + v.toFixed(2);
    case "usdB": return "$" + (v / 1e9).toFixed(1) + "B";
    case "x": return v.toFixed(1);
    default: return v.toFixed(2);
  }
}
