// Browse page: open postings. Switch between postings in your role (the title
// rule, in_role: the default) and all postings, or narrow to your search (role
// and city) or the ones in your tracker; filter by role and city with one click (each pill shows
// how many it holds), search titles, and open any posting in the side panel.
// Filters live in the address, so a filtered view can be bookmarked or shared,
// and the Today page's matrix links straight into one.
import { initChrome, h, icon, loadHistory, fmt, fmtDay, daysBetween, lastRunDate, plural, errorBox,
         ROLE_LABELS, METROS, viaAdzuna, tracker, saveButton, openPosting, visitInfo, isNewSince,
         readParams, writeParams, ageText, STAGE_LABEL } from "./common.js";

initChrome("browse.html");
const app = document.getElementById("app");
const PAGE = 60;
const DEFAULTS = { scope: "role", q: "", role: "", metro: "", employer: "", loc: "", days: "any",
                   sort: "newest", fresh: "" };
const state = { ...readParams(DEFAULTS), limit: PAGE };

function daysOpen(r, last) {
  return daysBetween(r.first_seen, r.status === "removed" ? r.removed_date : last);
}
const DAY_FILTERS = {
  any: () => true,
  "0": (d) => d === 0,
  "7": (d) => d <= 7,
  "30": (d) => d <= 30,
  over30: (d) => d > 30,
};

function render(rows) {
  const last = lastRunDate(rows);
  const { since } = visitInfo(last);
  const open = rows.filter((r) => r.status === "open");
  const byId = new Map(rows.map((r) => [r.posting_id, r]));
  const employers = [...new Set(open.map((r) => r.employer))].sort();
  const ctx = { rows, lastDay: last };

  // ------------------------------------------------------------ controls
  const scopeBtns = {
    role: h("button", { type: "button" }, h("span", { class: "dot role" }), h("span", { class: "lbl" })),
    all: h("button", { type: "button" }, h("span", { class: "dot all" }), h("span", { class: "lbl" })),
    search: h("button", { type: "button" }, h("span", { class: "dot search" }), h("span", { class: "lbl" })),
    tracked: h("button", { type: "button" }, icon("bookmark", "state-icon"), h("span", { class: "lbl" })),
  };
  for (const [key, btn] of Object.entries(scopeBtns)) {
    btn.addEventListener("click", () => { state.scope = key; state.limit = PAGE; paint(); });
  }
  const search = h("input", { type: "search", id: "q", placeholder: "Search titles: FP&A, SQL, intern…", autocomplete: "off" });
  search.value = state.q;
  search.addEventListener("input", () => { state.q = search.value.trim(); state.limit = PAGE; paint(); });
  addEventListener("keydown", (e) => {
    if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) { e.preventDefault(); search.focus(); }
  });

  const rolePills = h("div", { class: "pill-row", role: "group", "aria-label": "Role" });
  const metroPills = h("div", { class: "pill-row", role: "group", "aria-label": "City" });
  const freshBtn = since ? h("button", { type: "button", class: "pill" }, icon("sparkle", "state-icon"), h("span", { class: "lbl" })) : null;
  freshBtn?.addEventListener("click", () => { state.fresh = state.fresh ? "" : "1"; state.limit = PAGE; paint(); });

  const empSel = h("select", { id: "emp" }, h("option", { value: "", text: "All employers" }),
    employers.map((e) => h("option", { value: e, text: e })));
  empSel.value = state.employer;
  empSel.addEventListener("change", () => { state.employer = empSel.value; state.limit = PAGE; paint(); });
  const locInput = h("input", { type: "search", id: "loc", placeholder: "Any location", autocomplete: "off" });
  locInput.value = state.loc;
  locInput.addEventListener("input", () => { state.loc = locInput.value.trim(); state.limit = PAGE; paint(); });
  const daysSel = h("select", { id: "days" },
    h("option", { value: "any", text: "Any" }),
    h("option", { value: "0", text: "New today (0 days)" }),
    h("option", { value: "7", text: "Up to 7 days" }),
    h("option", { value: "30", text: "Up to 30 days" }),
    h("option", { value: "over30", text: "More than 30 days" }));
  daysSel.value = state.days;
  daysSel.addEventListener("change", () => { state.days = daysSel.value; state.limit = PAGE; paint(); });
  const sortSel = h("select", { id: "sort" },
    h("option", { value: "newest", text: "Newest first" }),
    h("option", { value: "oldest", text: "Oldest first" }),
    h("option", { value: "employer", text: "Employer A–Z" }));
  sortSel.value = state.sort;
  sortSel.addEventListener("change", () => { state.sort = sortSel.value; paint(); });
  const clear = h("button", { type: "button", class: "btn" }, "Clear filters");
  clear.addEventListener("click", () => {
    Object.assign(state, { q: "", role: "", metro: "", employer: "", loc: "", days: "any", fresh: "", limit: PAGE });
    search.value = ""; empSel.value = ""; locInput.value = ""; daysSel.value = "any";
    paint();
  });
  const field = (label, id, control, cls) => h("div", { class: `field ${cls}` }, h("label", { for: id, text: label }), control);
  const moreOpen = Boolean(state.employer || state.loc || state.days !== "any" || state.sort !== "newest");

  const count = h("p", { class: "result-count", role: "status" });
  const list = h("ul", { class: "postings" });
  const more = h("div");

  app.replaceChildren(
    h("div", { class: "page-head" },
      h("p", { class: "eyebrow", text: `Browse · as of ${fmtDay(last)}` }),
      h("h1", { text: "Open postings" }),
      h("p", { class: "lede" }, `${fmt(open.length)} postings are open at ${employers.length} employers. `
        + "Click a posting for its details and notes; the bookmark saves it to your tracker. Press ",
        h("span", { class: "kbd", text: "/" }), " to search.")),
    h("div", { class: "card filters" },
      h("div", { class: "segmented", role: "group", "aria-label": "Which postings" }, Object.values(scopeBtns)),
      field("Search titles", "q", search, "grow"),
      h("div", { class: "pill-row" }, h("span", { class: "pill-label", text: "Role" }), rolePills),
      h("div", { class: "pill-row" }, h("span", { class: "pill-label", text: "City" }), metroPills),
      h("details", { open: moreOpen },
        h("summary", { text: "More filters" }),
        h("div", { class: "controls" },
          field("Employer", "emp", empSel, "w-emp"),
          field("Location contains", "loc", locInput, "w-loc"),
          field("Days open", "days", daysSel, "w-days"),
          field("Sort", "sort", sortSel, "w-sort")))),
    h("div", { class: "toolbar" }, count, h("div", { style: "display:flex;gap:8px;flex-wrap:wrap" }, freshBtn, clear)),
    h("section", { class: "card browse", "aria-label": "Postings" }, list, more));

  // ------------------------------------------------------------ filtering
  function base() {
    if (state.scope === "tracked") {
      return Object.entries(tracker.all()).map(([id, snap]) => byId.get(id) || {
        posting_id: id, title: snap.title, employer: snap.employer, url: snap.url, location: snap.location || "",
        department: "", first_seen: last, status: "removed", removed_date: last, first_run: false,
        in_role: Boolean(snap.role), in_search: Boolean(snap.role && snap.metro), role: snap.role || "",
        metro: snap.metro || "", posted_date: "", source: "", gone: true,
      });
    }
    if (state.scope === "role") return open.filter((r) => r.in_role);
    return state.scope === "search" ? open.filter((r) => r.in_search) : open;
  }
  const keepOthers = (r, except) => {
    const q = state.q.toLowerCase(), loc = state.loc.toLowerCase();
    return (!q || r.title.toLowerCase().includes(q))
      && (except === "role" || !state.role || r.role === state.role)
      && (except === "metro" || !state.metro || r.metro === state.metro)
      && (!state.employer || r.employer === state.employer)
      && (!loc || r.location.toLowerCase().includes(loc))
      && (!state.fresh || isNewSince(r, since))
      && DAY_FILTERS[state.days](daysOpen(r, last));
  };

  function pills(container, key, options, pool) {
    container.replaceChildren(
      ...[["", key === "role" ? "All roles" : "Any city"], ...options].map(([value, label]) => {
        const n = value ? pool.filter((r) => r[key] === value).length : pool.length;
        const btn = h("button", { type: "button", class: "pill", "aria-pressed": String(state[key] === value) },
          label, h("span", { class: "n", text: fmt(n) }));
        btn.addEventListener("click", () => { state[key] = state[key] === value ? "" : value; state.limit = PAGE; paint(); });
        return btn;
      }));
  }

  function paint() {
    writeParams(state, DEFAULTS);
    const counts = { role: open.filter((r) => r.in_role).length, all: open.length,
                     search: open.filter((r) => r.in_search).length, tracked: Object.keys(tracker.all()).length };
    const names = { role: "Your role", all: "All postings", search: "Your search", tracked: "Tracked" };
    for (const [key, btn] of Object.entries(scopeBtns)) {
      btn.setAttribute("aria-pressed", String(state.scope === key));
      btn.querySelector(".lbl").textContent = `${names[key]} ${fmt(counts[key])}`;
    }
    const pool = base();
    pills(rolePills, "role", Object.entries(ROLE_LABELS), pool.filter((r) => keepOthers(r, "role")));
    pills(metroPills, "metro", METROS.map((m) => [m, m]), pool.filter((r) => keepOthers(r, "metro")));
    if (freshBtn) {
      const nFresh = pool.filter((r) => isNewSince(r, since)).length;
      freshBtn.setAttribute("aria-pressed", String(Boolean(state.fresh)));
      freshBtn.querySelector(".lbl").textContent = `New since your last visit (${fmt(nFresh)})`;
    }
    const matches = pool.filter((r) => keepOthers(r));
    const dir = state.sort === "oldest" ? 1 : -1;
    matches.sort(state.sort === "employer"
      ? (a, b) => a.employer.localeCompare(b.employer) || a.title.localeCompare(b.title)
      : (a, b) => dir * a.first_seen.localeCompare(b.first_seen) || a.employer.localeCompare(b.employer)
        || a.title.localeCompare(b.title));

    const what = { tracked: "in your tracker", role: "open in your role", search: "open in your search" }[state.scope]
      || "open";
    count.textContent = `${plural(matches.length, "posting")} ${what}`;
    list.replaceChildren(...matches.slice(0, state.limit).map((r) => item(r)));
    if (!matches.length) {
      list.replaceChildren(h("li", { class: "empty", text: state.scope === "tracked"
        ? "Nothing tracked matches. Click the bookmark on any posting to save it to your tracker."
        : "No open postings match these filters. Try another city or role, or clear the filters." }));
    }
    more.replaceChildren(matches.length > state.limit
      ? h("button", { type: "button", class: "more-btn", onclick: () => { state.limit += PAGE * 4; paint(); } },
          `Show more (${fmt(matches.length - state.limit)} left)`)
      : "");
  }

  function item(r) {
    const open = () => openPosting(r, ctx);
    const tracked = tracker.get(r.posting_id);
    const fresh = isNewSince(r, since) || (!r.first_run && r.first_seen === last && r.status === "open");
    return h("li", { class: `posting clickable${r.in_search ? " in-role" : ""}`, onclick: open },
      h("div", { class: "star-cell" }, saveButton(r, { onChange: () => state.scope === "tracked" && paint() })),
      h("div", { class: "title" }, h("button", { type: "button", class: "title-btn", text: r.title,
        onclick: (e) => { e.stopPropagation(); open(); } })),
      h("div", { class: "meta" },
        h("strong", { style: "font-weight:500;color:var(--ink)", text: r.employer }),
        r.location ? [h("span", { class: "sep", text: "·" }), r.location] : null,
        ROLE_LABELS[r.role] ? [h("span", { class: "sep", text: "·" }), ROLE_LABELS[r.role]] : null,
        tracked ? [h("span", { class: "sep", text: "·" }), h("span", { class: "tag", text: STAGE_LABEL[tracked.stage] })] : null,
        viaAdzuna(r)),
      h("div", { class: "side" },
        r.gone ? h("span", { class: "badge closed", text: "No longer listed" })
          : r.status === "removed" ? h("span", { class: "badge closed", text: `Closed ${fmtDay(r.removed_date)}` })
          : fresh ? h("span", { class: "badge new" }, icon("sparkle"), isNewSince(r, since) ? "New since last visit" : "New today")
          : h("span", { class: "age", text: ageText(r, last) }),
        h("a", { class: "apply", href: r.url, target: "_blank", rel: "noopener", onclick: (e) => e.stopPropagation() },
          "Apply ", icon("external", "state-icon"))));
  }

  window.addEventListener("trackerchange", () => {
    for (const [key, btn] of Object.entries(scopeBtns)) {
      if (key === "tracked") btn.querySelector(".lbl").textContent = `Tracked ${fmt(Object.keys(tracker.all()).length)}`;
    }
  });
  paint();
}

// Load last, after every constant above is initialised.
try {
  render(await loadHistory());
} catch (err) {
  app.replaceChildren(errorBox(err));
}
