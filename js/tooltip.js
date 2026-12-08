/*
 * Lightweight hover/focus tooltip. Any element with a `data-tip` attribute
 * gets one; optional `data-tip-title` adds a heading and `data-tip-note` a
 * muted footer line. A single floating box lives on <body> so it isn't
 * clipped by the table's scroll container. Content is set as text, never HTML.
 */
const Tooltip = (() => {
  const SHOW_DELAY = 250;   // ms before showing, so sweeping the mouse doesn't flicker
  const GAP = 8;            // px between target and tooltip
  const EDGE = 8;           // px kept clear of the viewport edge

  let box, titleEl, bodyEl, noteEl;
  let current = null;
  let timer = null;

  function build() {
    box = document.createElement("div");
    box.className = "tooltip";
    box.setAttribute("role", "tooltip");
    box.id = "tooltip";
    titleEl = document.createElement("div");
    titleEl.className = "tooltip-title";
    bodyEl = document.createElement("div");
    bodyEl.className = "tooltip-body";
    noteEl = document.createElement("div");
    noteEl.className = "tooltip-note";
    box.append(titleEl, bodyEl, noteEl);
    document.body.appendChild(box);
  }

  function fill(target) {
    const title = target.dataset.tipTitle || "";
    const note = target.dataset.tipNote || "";
    titleEl.textContent = title;
    titleEl.hidden = !title;
    bodyEl.textContent = target.dataset.tip || "";
    noteEl.textContent = note;
    noteEl.hidden = !note;
  }

  // Prefer below the target; flip above if it would run off the bottom.
  // `data-tip-side="right"` places it beside the target instead (used in the
  // metric dropdowns, where a tooltip below would cover the next options).
  function place(target) {
    const r = target.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    if (target.dataset.tipSide === "right") {
      let left = r.right + GAP;
      if (left + b.width > vw - EDGE) left = r.left - GAP - b.width;  // no room: go left
      const top = Math.max(EDGE, Math.min(r.top, vh - b.height - EDGE));
      box.style.top = `${Math.round(top)}px`;
      box.style.left = `${Math.round(Math.max(EDGE, left))}px`;
      return;
    }
    let top = r.bottom + GAP;
    if (top + b.height > vh - EDGE && r.top - GAP - b.height >= EDGE) {
      top = r.top - GAP - b.height;
    }
    let left = r.left;
    left = Math.max(EDGE, Math.min(left, vw - b.width - EDGE));
    box.style.top = `${Math.round(top)}px`;
    box.style.left = `${Math.round(left)}px`;
  }

  function show(target) {
    current = target;
    fill(target);
    box.classList.add("on");
    place(target);
    target.setAttribute("aria-describedby", "tooltip");
  }

  function hide() {
    clearTimeout(timer);
    if (current) current.removeAttribute("aria-describedby");
    current = null;
    box.classList.remove("on");
  }

  function schedule(target, delay) {
    clearTimeout(timer);
    timer = setTimeout(() => show(target), delay);
  }

  function init() {
    build();
    document.addEventListener("mouseover", (e) => {
      const t = e.target.closest("[data-tip]");
      if (t === current) return;
      if (!t) { hide(); return; }
      if (current) show(t);            // already open: move straight to the new target
      else schedule(t, SHOW_DELAY);
    });
    document.documentElement.addEventListener("mouseleave", hide);
    // A click (e.g. sorting a column) re-renders the table under the tooltip.
    document.addEventListener("click", hide);
    document.addEventListener("focusin", (e) => {
      const t = e.target.closest("[data-tip]");
      if (t) show(t); else hide();
    });
    document.addEventListener("focusout", hide);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); });
    // The target moves under a fixed-position box when anything scrolls.
    document.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
  }

  return { init, hide };
})();
