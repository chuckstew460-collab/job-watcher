// Shared by all three pages: the nav bar, theme, data loading, CSV parsing,
// date helpers, number formatting, the shortlist, and the service worker.

export const DATA = { history: "data/history.csv", status: "data/status.json" };

const PAGES = [
  ["index.html", "Today"],
  ["browse.html", "Browse"],
  ["tracker.html", "Tracker"],
  ["market.html", "Market"],
];

// ------------------------------------------------------------------ DOM helper
// Builds elements with textContent only, so posting titles from the job boards
// can never inject markup.
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k === "style") el.style.cssText = v;
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

const ICONS = {
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" fill="currentColor"/>',
  starOutline: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  check: '<circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M7.5 12.3l3 3 6-6.3" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  cross: '<circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M8.5 8.5l7 7m0-7l-7 7" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>',
  moon: '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  sun: '<circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  bookmark: '<path d="M6.5 3.5h11a1 1 0 011 1v16l-6.5-4.2-6.5 4.2v-16a1 1 0 011-1z" fill="currentColor"/>',
  bookmarkOutline: '<path d="M6.5 3.5h11a1 1 0 011 1v16l-6.5-4.2-6.5 4.2v-16a1 1 0 011-1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  home: '<path d="M4 11.5L12 5l8 6.5V20a1 1 0 01-1 1h-4.5v-5.5h-5V21H5a1 1 0 01-1-1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  download: '<path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19.5h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  arrow: '<path d="M5 12h13m0 0l-5-5m5 5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" fill="currentColor"/>',
  warn: '<path d="M12 3.5l9.5 16.5h-19z" fill="currentColor"/><path d="M12 9.5v5M12 17.2v.3" stroke="#0b0b0b" stroke-width="2" stroke-linecap="round"/>',
};

export function icon(name, cls = "") {
  const wrap = document.createElement("span");
  wrap.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" class="${cls}">${ICONS[name]}</svg>`;
  return wrap.firstChild;
}

// ------------------------------------------------------------------ storage (never required)
export function store(key, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem(key) ?? "null");
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch { /* private window or blocked storage: carry on without it */ }
  return null;
}

// ------------------------------------------------------------------ theme
function effectiveTheme() {
  const set = document.documentElement.dataset.theme;
  if (set) return set;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function applyTheme(theme) {
  if (theme) document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = effectiveTheme() === "dark" ? "#1a1a19" : "#fcfcfb";
}
applyTheme(store("jw-theme"));

// ------------------------------------------------------------------ nav bar, footer, PWA
export function initChrome(current) {
  const nav = document.getElementById("site-nav");
  nav.className = "nav";
  nav.replaceChildren(
    h("div", { class: "nav-inner" },
      h("a", { class: "brand", href: "index.html" },
        h("img", { src: "assets/icons/favicon.svg", alt: "", width: 28, height: 28 }),
        h("span", { text: "Job Watcher" }),
        h("small", { text: "Entry-level finance roles" })),
      h("nav", { class: "nav-links", "aria-label": "Pages" },
        PAGES.map(([href, label]) =>
          h("a", { href, "aria-current": href === current ? "page" : null, text: label }))),
      h("div", { class: "nav-tools" },
        h("button", { class: "install-btn", id: "install-btn", hidden: true, text: "Install app" }),
        h("button", { class: "icon-btn", id: "theme-btn", type: "button" }))),
    h("div", { class: "offline-banner", id: "offline-banner", hidden: true,
               text: "You're offline. Showing the last data this device loaded." }));

  const themeBtn = document.getElementById("theme-btn");
  const paintThemeBtn = () => {
    const dark = effectiveTheme() === "dark";
    themeBtn.replaceChildren(icon(dark ? "sun" : "moon"));
    themeBtn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    themeBtn.title = themeBtn.getAttribute("aria-label");
  };
  themeBtn.addEventListener("click", () => {
    const next = effectiveTheme() === "dark" ? "light" : "dark";
    applyTheme(next);
    store("jw-theme", next);
    paintThemeBtn();
    window.dispatchEvent(new Event("themechange"));
  });
  paintThemeBtn();

  const foot = document.getElementById("site-foot");
  if (foot) {
    foot.replaceChildren(h("div", { class: "inner" },
      h("span", {}, "Pulled every day from employer job boards. Your tracker and notes stay in this browser."),
      h("span", {},
        h("a", { href: "https://github.com/chuckstew460-collab/job-watcher", text: "Source & data" }),
        " · ",
        h("a", { href: "https://github.com/chuckstew460-collab/job-watcher/issues", text: "Daily issues" }))));
  }

  // Offline banner
  const banner = document.getElementById("offline-banner");
  const paintOnline = () => { banner.hidden = navigator.onLine; };
  addEventListener("online", paintOnline);
  addEventListener("offline", paintOnline);
  paintOnline();

  // Install button (Chromium fires beforeinstallprompt when the site is installable)
  const installBtn = document.getElementById("install-btn");
  let deferred = null;
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e;
    installBtn.hidden = false;
  });
  installBtn.addEventListener("click", async () => {
    if (!deferred) return;
    deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    installBtn.hidden = true;
  });
  addEventListener("appinstalled", () => { installBtn.hidden = true; });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch((err) => console.warn("service worker", err));
  }
}

// ------------------------------------------------------------------ data
async function get(url) {
  // no-cache: always ask the network (the service worker answers from its
  // cache only when the network is unreachable).
  const res = await fetch(url, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res;
}

export async function loadStatus() {
  return (await get(DATA.status)).json();
}

export async function loadHistory() {
  const text = await (await get(DATA.history)).text();
  const [header, ...lines] = parseCSV(text);
  return lines
    .filter((cells) => cells.length === header.length)
    .map((cells) => {
      const row = {};
      header.forEach((col, i) => { row[col] = cells[i]; });
      row.in_role = row.in_role === "true";
      row.in_search = row.in_search === "true";
      row.first_run = row.first_run === "true";
      return row;
    });
}

// What the search watches. status.json carries the live list; this is the
// fallback for a status file written before the search existed.
export const ROLE_LABELS = { ib: "Investment banking", wealth: "Wealth management",
                             finance: "Financial analyst", data: "Data analytics" };
export const METROS = ["Dallas", "Austin", "Houston", "Kansas City", "St. Louis", "Chicago"];
export function searchText(status) {
  const roles = Object.values(status?.search?.roles || ROLE_LABELS).map((r) => r.toLowerCase());
  const metros = status?.search?.metros || METROS;
  return `entry-level ${roles.slice(0, -1).join(", ")} and ${roles.at(-1)} roles in `
    + `${metros.slice(0, -1).join(", ")} and ${metros.at(-1)}`;
}

// Adzuna's terms: every Adzuna ad shown links to Adzuna.
export function viaAdzuna(r) {
  return r.source === "adzuna"
    ? [h("span", { class: "sep", text: "·" }), "via ", h("a", { href: "https://www.adzuna.com", text: "Adzuna" })]
    : null;
}

// RFC 4180 CSV: quoted fields may hold commas, doubled quotes and newlines.
export function parseCSV(text) {
  const rows = [];
  let row = [], field = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows;
}

// ------------------------------------------------------------------ dates (all UTC 'YYYY-MM-DD')
const DAY_MS = 86400000;
export const dayNumber = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / DAY_MS;
export const daysBetween = (a, b) => dayNumber(b) - dayNumber(a);
export const addDays = (d, n) => new Date((dayNumber(d) + n) * DAY_MS).toISOString().slice(0, 10);
export function dateRange(from, to) {
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

// The last run in the history: the latest date any posting was listed or removed.
export function lastRunDate(rows) {
  let last = "";
  for (const r of rows) {
    if (r.last_seen > last) last = r.last_seen;
    if (r.removed_date > last) last = r.removed_date;
  }
  return last;
}
export function firstRunDate(rows) {
  let first = "9999";
  for (const r of rows) if (r.first_seen < first) first = r.first_seen;
  return first;
}

const dayFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const dayFmtY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const dayFmtW = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const asDate = (d) => new Date(dayNumber(d) * DAY_MS);
export const fmtDay = (d) => (d ? dayFmt.format(asDate(d)) : "");
export const fmtDayYear = (d) => (d ? dayFmtY.format(asDate(d)) : "");
export const fmtWeekday = (d) => (d ? dayFmtW.format(asDate(d)) : "");

export function fmtRunTime(iso) {
  const t = new Date(iso);
  const local = t.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric",
                                            year: "numeric", hour: "numeric", minute: "2-digit",
                                            timeZoneName: "short" });
  const utc = t.toLocaleString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" });
  return { local, utc: `${utc} UTC` };
}

export function relTime(iso) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} days ago`;
}

// ------------------------------------------------------------------ numbers
const nf = new Intl.NumberFormat("en-US");
export const fmt = (n) => nf.format(n);
export const pct = (x, digits = 0) => `${(x * 100).toFixed(digits)}%`;
export const plural = (n, one, many = `${one}s`) => `${fmt(n)} ${n === 1 ? one : many}`;
export function median(values) {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

// ------------------------------------------------------------------ tracker (this browser only)
// Every posting you save, with the stage you are at, your notes and dates.
// It replaces the old star shortlist (jw-shortlist), which is moved in once.
export const STAGES = [
  ["saved", "Saved"], ["applied", "Applied"], ["interviewing", "Interviewing"],
  ["offer", "Offer"], ["closed", "Closed"],
];
export const STAGE_LABEL = Object.fromEntries(STAGES);
const TRACKER_KEY = "jw-tracker";

function snapshot(row) {
  return { title: row.title, employer: row.employer, url: row.url, location: row.location || "",
           role: row.role || "", metro: row.metro || "" };
}

export const tracker = {
  all() {
    let list = store(TRACKER_KEY);
    if (!list) {
      list = {};
      for (const [id, s] of Object.entries(store("jw-shortlist") || {})) {
        list[id] = { ...s, role: "", metro: "", stage: "saved", notes: "", added: s.starred || new Date().toISOString(),
                     updated: s.starred || new Date().toISOString() };
      }
      store(TRACKER_KEY, list);
    }
    return list;
  },
  get(id) { return this.all()[id] || null; },
  set(row, patch) {
    const list = this.all();
    const now = new Date().toISOString();
    const item = list[row.posting_id] || { ...snapshot(row), stage: "saved", notes: "", added: now };
    Object.assign(item, patch, { updated: now });
    if (patch.stage === "applied" && !item.applied) item.applied = now.slice(0, 10);
    list[row.posting_id] = item;
    store(TRACKER_KEY, list);
    notifyTracker();
    return item;
  },
  remove(id) {
    const list = this.all();
    delete list[id];
    store(TRACKER_KEY, list);
    notifyTracker();
  },
  counts() {
    const c = Object.fromEntries(STAGES.map(([k]) => [k, 0]));
    for (const item of Object.values(this.all())) c[item.stage] = (c[item.stage] || 0) + 1;
    return c;
  },
};
function notifyTracker() { window.dispatchEvent(new Event("trackerchange")); }

// The bookmark button: one tap saves a posting to the tracker, another removes it.
export function saveButton(row, { onChange } = {}) {
  const btn = h("button", { type: "button", class: "save-btn" });
  const paint = () => {
    const item = tracker.get(row.posting_id);
    btn.setAttribute("aria-pressed", String(Boolean(item)));
    btn.replaceChildren(icon(item ? "bookmark" : "bookmarkOutline"));
    const label = item ? `In your tracker (${STAGE_LABEL[item.stage]}); click to remove` : "Save to your tracker";
    btn.setAttribute("aria-label", `${label}: ${row.title}`);
    btn.title = label;
  };
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (tracker.get(row.posting_id)) tracker.remove(row.posting_id);
    else tracker.set(row, { stage: "saved" });
    paint();
    onChange?.();
  });
  window.addEventListener("trackerchange", paint);
  paint();
  return btn;
}

// ------------------------------------------------------------------ "new since your last visit"
// Remembers the data date of your previous visit, so postings first seen after
// it can be marked. It moves on only when newer data arrives, so a reload keeps
// the marks.
export function visitInfo(dataDay) {
  let v = store("jw-visit");
  if (!v) v = { last: dataDay, current: dataDay };
  else if (dataDay > v.current) v = { last: v.current, current: dataDay };
  store("jw-visit", v);
  return { since: v.last < v.current ? v.last : null };
}
export const isNewSince = (r, since) => Boolean(since) && !r.first_run && r.first_seen > since;

// ------------------------------------------------------------------ filters in the address
export function readParams(defaults) {
  const p = new URLSearchParams(location.search);
  const out = { ...defaults };
  for (const k of Object.keys(defaults)) if (p.has(k)) out[k] = p.get(k);
  return out;
}
export function writeParams(state, defaults) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(state)) if (k in defaults && v !== defaults[k] && v !== "") p.set(k, v);
  const qs = p.toString();
  history.replaceState(null, "", qs ? `?${qs}` : location.pathname);
}
export const browseLink = (params) => `browse.html?${new URLSearchParams(params).toString()}`;

// ------------------------------------------------------------------ posting age
export function ageText(r, lastDay) {
  if (r.status === "removed") return `Closed ${fmtDay(r.removed_date)}`;
  if (r.posted_date) {
    const d = daysBetween(r.posted_date, lastDay);
    return d <= 0 ? "Posted today" : `Posted ${plural(d, "day")} ago`;
  }
  if (r.first_run) return `Listed since ${fmtDay(r.first_seen)}`;
  const d = daysBetween(r.first_seen, lastDay);
  return d === 0 ? "First seen today" : `First seen ${plural(d, "day")} ago`;
}

// ------------------------------------------------------------------ the posting panel
// A side panel with everything known about one posting, your tracker stage and
// notes, and up to five similar openings in your search.
let panelReturnFocus = null;
export function openPosting(r, { rows = [], lastDay = "", onOpen } = {}) {
  closePosting();
  panelReturnFocus = document.activeElement;
  const item = tracker.get(r.posting_id);
  const stageSel = h("select", { id: "panel-stage", "aria-label": "Tracker stage" },
    h("option", { value: "", text: "Not tracked" }),
    STAGES.map(([k, label]) => h("option", { value: k, text: label, selected: item?.stage === k })));
  const notes = h("textarea", { id: "panel-notes", rows: 4, placeholder: "Recruiter, referral, follow-up date…",
                                disabled: !item });
  notes.value = item?.notes || "";
  const saved = h("span", { class: "muted small", "aria-live": "polite" });
  stageSel.addEventListener("change", () => {
    if (!stageSel.value) { tracker.remove(r.posting_id); notes.disabled = true; saved.textContent = "Removed from your tracker"; return; }
    tracker.set(r, { stage: stageSel.value });
    notes.disabled = false;
    saved.textContent = `Moved to ${STAGE_LABEL[stageSel.value]}`;
  });
  let timer;
  notes.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => { tracker.set(r, { notes: notes.value }); saved.textContent = "Notes saved"; }, 400);
  });

  const similar = rows.filter((x) => x.posting_id !== r.posting_id && x.status === "open" && x.in_search
    && x.role === r.role && x.metro === r.metro).slice(0, 5);
  const fact = (label, value) => (value ? h("div", { class: "fact" }, h("dt", { text: label }), h("dd", { text: value })) : null);
  const closeBtn = h("button", { type: "button", class: "icon-btn", "aria-label": "Close", onclick: closePosting }, icon("close"));

  const panel = h("aside", { class: "panel", role: "dialog", "aria-modal": "true", "aria-labelledby": "panel-title" },
    h("div", { class: "panel-head" },
      h("div", { class: "panel-tags" },
        r.in_search ? h("span", { class: "tag accent" }, h("span", { class: "dot role" }), "Your search") : null,
        ROLE_LABELS[r.role] ? h("span", { class: "tag", text: ROLE_LABELS[r.role] }) : null,
        r.metro ? h("span", { class: "tag", text: r.metro }) : null,
        r.status === "removed" ? h("span", { class: "tag muted-tag", text: "Closed" }) : null),
      closeBtn),
    h("h2", { id: "panel-title", text: r.title }),
    h("p", { class: "panel-employer" }, h("strong", { text: r.employer }), r.location ? ` · ${r.location}` : "",
      viaAdzuna(r)),
    h("a", { class: "btn primary", href: r.url, target: "_blank", rel: "noopener" },
      r.status === "removed" ? "View the posting" : "Open the posting to apply", icon("external", "state-icon")),
    h("dl", { class: "facts" },
      fact("Status", r.status === "removed" ? `Closed ${fmtDay(r.removed_date)}` : "Open"),
      fact("Posted", r.posted_date ? fmtDayYear(r.posted_date) : ""),
      fact("First seen", r.first_run ? `${fmtDayYear(r.first_seen)} (already open when watching began)` : fmtDayYear(r.first_seen)),
      fact("Age", lastDay ? ageText(r, lastDay) : ""),
      fact("Department", r.department)),
    h("div", { class: "panel-track" },
      h("label", { for: "panel-stage", text: "Your tracker" }), stageSel,
      h("label", { for: "panel-notes", text: "Notes" }), notes, saved),
    similar.length ? h("div", { class: "panel-similar" },
      h("h3", { text: `More ${ROLE_LABELS[r.role]?.toLowerCase() || ""} openings in ${r.metro}` }),
      h("ul", {}, similar.map((s) => h("li", {},
        h("button", { type: "button", class: "link-btn", onclick: () => openPosting(s, { rows, lastDay, onOpen }) }, s.title),
        h("span", { class: "muted small", text: ` ${s.employer}` }))))) : null);
  const backdrop = h("div", { class: "panel-backdrop", onclick: closePosting });
  document.body.append(backdrop, panel);
  document.body.classList.add("panel-open");
  requestAnimationFrame(() => { panel.classList.add("in"); backdrop.classList.add("in"); });
  closeBtn.focus();
  onOpen?.(r);
}
export function closePosting() {
  document.querySelectorAll(".panel, .panel-backdrop").forEach((el) => el.remove());
  if (document.body.classList.contains("panel-open")) {
    document.body.classList.remove("panel-open");
    panelReturnFocus?.focus?.();
  }
}
addEventListener("keydown", (e) => { if (e.key === "Escape") closePosting(); });

// ------------------------------------------------------------------ sparkline (de-emphasis line, accent end)
export function sparkline(values, { width = 120, height = 32, label = "" } = {}) {
  const wrap = document.createElement("span");
  if (values.length < 2) return wrap;
  const max = Math.max(...values, 1), min = Math.min(...values, 0);
  const x = (i) => 2 + (i * (width - 6)) / (values.length - 1);
  const y = (v) => height - 3 - ((v - min) * (height - 6)) / (max - min || 1);
  const d = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const last = values.length - 1;
  wrap.innerHTML = `<svg class="spark" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img">`
    + `<path d="${d}" fill="none" stroke="var(--spark)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`
    + `<circle cx="${x(last).toFixed(1)}" cy="${y(values[last]).toFixed(1)}" r="4" fill="var(--role)" stroke="var(--surface)" stroke-width="2"/></svg>`;
  wrap.firstChild.setAttribute("aria-label", label);
  return wrap.firstChild;
}

// Open postings on each day: first seen by then, not yet removed. By default
// only the postings in your search; pass keep = () => true for every posting.
export function openPerDay(rows, days, keep = (r) => r.in_search) {
  const pool = rows.filter(keep);
  return days.map((d) => pool.filter((r) => r.first_seen <= d
    && (!r.removed_date || r.removed_date > d)).length);
}

export function errorBox(err) {
  return h("div", { class: "error-box", role: "alert" },
    h("strong", { text: "The data could not be loaded. " }),
    h("span", { text: navigator.onLine
      ? `(${err.message}) Try reloading the page.`
      : "You're offline and this device has not loaded the data before." }));
}
