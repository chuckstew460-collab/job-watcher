// Today page: your search at a glance. The headline count, what is new since
// your last visit, the health of the job boards, four tiles with trends, the
// role x city matrix (click a cell to browse it), this week's new and closed
// postings, and everything that changed in the last run.
import { initChrome, h, icon, loadStatus, loadHistory, fmt, fmtRunTime, relTime, fmtWeekday, fmtDay,
         fmtDayYear, daysBetween, plural, errorBox, searchText, viaAdzuna, lastRunDate, addDays, dateRange, ROLE_LABELS, METROS,
         visitInfo, isNewSince, browseLink, openPosting, saveButton, sparkline, openPerDay, tracker,
         ageText } from "./common.js";

initChrome("index.html");
const app = document.getElementById("app");

try {
  const [status, rows] = await Promise.all([loadStatus(), loadHistory()]);
  render(status, rows);
} catch (err) {
  app.replaceChildren(errorBox(err));
}

function item(r, ctx, { closed = false } = {}) {
  const fresh = isNewSince(r, ctx.since) || (!r.first_run && r.first_seen === ctx.last);
  const open = () => openPosting(r, ctx);
  const li = h("li", { class: `posting clickable${r.in_search ? " in-role" : ""}`, onclick: open },
    h("div", { class: "title" }, h("button", { type: "button", class: "title-btn", text: r.title,
      onclick: (e) => { e.stopPropagation(); open(); } })),
    h("div", { class: "meta" },
      r.employer,
      r.location ? [h("span", { class: "sep", text: "·" }), r.location] : null,
      ROLE_LABELS[r.role] ? [h("span", { class: "sep", text: "·" }), ROLE_LABELS[r.role]] : null,
      viaAdzuna(r)),
    h("div", { class: "side" },
      closed ? h("span", { class: "badge closed", text: `Closed ${fmtDay(r.removed_date)}` })
        : fresh ? h("span", { class: "badge new" }, icon("sparkle"), isNewSince(r, ctx.since) ? "New since last visit" : "New")
        : h("span", { class: "age", text: ageText(r, ctx.last) }),
      closed ? null : saveButton(r)));
  return li;
}

function list(rows, ctx, empty, opts = {}, cap = 12) {
  if (!rows.length) return h("p", { class: "empty", text: empty });
  const ul = h("ul", { class: "postings" }, rows.slice(0, cap).map((r) => item(r, ctx, opts)));
  return rows.length > cap
    ? [ul, h("a", { class: "more-btn", style: "display:inline-block;text-decoration:none;color:var(--ink)",
                    href: browseLink({}) }, `See all ${fmt(rows.length)} in Browse`)]
    : ul;
}

function health(status) {
  const n = status.sources.length;
  const failed = status.sources.filter((s) => !s.ok);
  const fromHome = status.sources.filter((s) => s.note);
  const names = status.sources.map((s) => s.employer);
  const dup = new Set(names.filter((e, i) => names.indexOf(e) !== i));
  const label = (s) => (dup.has(s.employer) ? `${s.employer} (${s.name.split("-").pop()})` : s.employer);
  const text = failed.length
    ? `${failed.length} of ${n} job boards failed in the last run: ${failed.map(label).join(", ")}. `
      + "Their postings stay as they were until the boards answer again."
    : `All ${n} job boards answered in the last run.`
      + (fromHome.length ? ` ${fromHome.length} of them were read by your PC, because Workday blocks GitHub.` : "");
  const chips = h("div", { class: "board-chips" }, status.sources.map((s) =>
    h("span", { class: `board-chip${s.ok ? "" : " fail"}`, title: s.error || s.note || `${fmt(s.count)} postings listed` },
      icon(s.ok ? "check" : "cross", `state-icon ${s.ok ? "ok" : "fail"}`),
      h("b", { text: label(s) }), s.ok ? fmt(s.count) : "failed",
      s.note ? icon("home", "home") : null)));
  return h("section", { class: `health${failed.length ? " bad" : ""}`, "aria-label": "Job boards" },
    failed.length ? icon("warn", "warn-icon") : icon("check", "state-icon ok"),
    h("span", { text }),
    h("details", {}, h("summary", { text: `Show all ${n} boards` }), chips));
}

function tile(label, value, sub, extra, href) {
  return h(href ? "a" : "div", { class: "card tile", href },
    h("div", { class: "label", text: label }),
    h("div", { class: "spark-row" }, h("div", { class: "value", text: value }), extra),
    h("div", { class: "sub" }, sub));
}

// Days running: how many days have a successful run, whether that is every day
// since the first one, and one square per day for the last five weeks.
function runningTile(status) {
  const n = status.days_with_success;
  const first = status.first_run_date, lastRun = status.run_date;
  if (!first) return tile("Days running", fmt(n), "No successful run yet");
  const span = daysBetween(first, lastRun) + 1;
  const every = n >= span;
  const ran = new Set(status.run_dates || []);
  const from = span > 35 ? addDays(lastRun, -34) : first;
  const days = dateRange(from, lastRun);
  const strip = status.run_dates
    ? h("div", { class: "streak", role: "img",
                 "aria-label": `${fmt(days.filter((d) => ran.has(d)).length)} of the last ${plural(days.length, "day")} had a successful run` },
        days.map((d) => h("i", { class: ran.has(d) ? "on" : "", title: `${fmtDay(d)}: ${ran.has(d) ? "ran" : "no successful run"}` })))
    : null;
  return h("div", { class: "card tile" },
    h("div", { class: "label", text: "Days running" }),
    h("div", { class: "value", text: fmt(n) }),
    h("div", { class: "sub", text: every ? `Every day since ${fmtDayYear(first)}`
      : `${fmt(n)} of the ${fmt(span)} days since ${fmtDay(first)}` }),
    strip);
}

function matrix(open) {
  const roles = Object.entries(ROLE_LABELS);
  const count = (role, metro) => open.filter((r) => r.role === role && r.metro === metro).length;
  const grid = roles.map(([k]) => METROS.map((m) => count(k, m)));
  const max = Math.max(1, ...grid.flat());
  const level = (v) => (v ? Math.max(1, Math.ceil((v / max) * 7)) : 0);
  const cell = (role, label, metro, v) => {
    const what = `${plural(v, "opening")} in ${label.toLowerCase()}, ${metro}`;
    return h("td", {}, v
      ? h("button", { type: "button", class: `cell l${level(v)}`, "aria-label": `${what}: browse them`, title: `${what} — click to browse`,
                      onclick: () => { location.href = browseLink({ role, metro }); } }, fmt(v))
      : h("span", { class: "cell zero", "aria-label": `No openings in ${label.toLowerCase()}, ${metro}` }, "–"));
  };
  const colTotal = (j) => grid.reduce((a, row) => a + row[j], 0);
  return h("section", { class: "card section-gap", "aria-label": "Openings by role and city" },
    h("div", { class: "list-head" },
      h("h2", { text: "Where your openings are" }),
      h("span", { class: "muted small", text: "Click a square to see those postings" })),
    h("div", { class: "matrix-wrap" },
      h("table", { class: "matrix" },
        h("thead", {}, h("tr", {}, h("th", { scope: "col" }, h("span", { class: "visually-hidden", text: "Role" })),
          METROS.map((m) => h("th", { scope: "col" },
            h("a", { href: browseLink({ metro: m }), style: "color:inherit;text-decoration:none", text: m }))),
          h("th", { scope: "col", text: "All" }))),
        h("tbody", {}, roles.map(([k, label], i) => h("tr", {},
          h("th", { scope: "row" }, h("a", { href: browseLink({ role: k }), style: "color:inherit;text-decoration:none", text: label })),
          METROS.map((m, j) => cell(k, label, m, grid[i][j])),
          h("td", { class: "total", text: fmt(grid[i].reduce((a, b) => a + b, 0)) })))),
        h("tfoot", {}, h("tr", {}, h("th", { scope: "row", style: "text-align:left", text: "All" }),
          METROS.map((m, j) => h("th", { text: fmt(colTotal(j)) })),
          h("th", { text: fmt(open.length) }))))),
    h("div", { class: "scale", "aria-hidden": "true" }, "Fewer",
      h("span", { class: "steps" }, [1, 2, 3, 4, 5, 6, 7].map((l) => h("i", { style: `background:var(--heat-${l})` }))), "More"));
}

function postingList(title, list, emptyText, ctx, removed) {
  const mine = list.filter((r) => r.in_search);
  let scope = mine.length ? "mine" : "all";
  let limit = 30;
  const body = h("div");
  const mineBtn = h("button", { type: "button" }, h("span", { class: "dot role" }), `Your search ${fmt(mine.length)}`);
  const allBtn = h("button", { type: "button" }, `All ${fmt(list.length)}`);
  const paint = () => {
    mineBtn.setAttribute("aria-pressed", String(scope === "mine"));
    allBtn.setAttribute("aria-pressed", String(scope === "all"));
    const shown = scope === "all" ? list : mine;
    if (!shown.length) { body.replaceChildren(h("p", { class: "empty", text: scope === "all" ? emptyText : "None in your search in this run." })); return; }
    body.replaceChildren(h("ul", { class: "postings" }, shown.slice(0, limit).map((r) => item(r, ctx, { closed: removed }))),
      shown.length > limit ? h("button", { class: "more-btn", type: "button", onclick: () => { limit = Infinity; paint(); } },
        `Show all ${fmt(shown.length)}`) : null);
  };
  mineBtn.addEventListener("click", () => { scope = "mine"; limit = 30; paint(); });
  allBtn.addEventListener("click", () => { scope = "all"; limit = 30; paint(); });
  paint();
  return h("section", { class: "card", "aria-label": title },
    h("div", { class: "list-head" }, h("h2", { text: `${title} (${fmt(list.length)})` }),
      h("div", { class: "segmented", role: "group", "aria-label": `${title}: which postings` }, mineBtn, allBtn)),
    body);
}

function render(status, rows) {
  const day = status.run_date;
  const last = lastRunDate(rows) || day;
  const { since } = visitInfo(last);
  const ctx = { rows, lastDay: last, last, since };
  const byNewest = (a, b) => b.first_seen.localeCompare(a.first_seen) || a.employer.localeCompare(b.employer)
    || a.title.localeCompare(b.title);
  const mine = rows.filter((r) => r.in_search);
  const openMine = mine.filter((r) => r.status === "open");
  const weekStart = addDays(last, -6);
  const newWeek = mine.filter((r) => r.status === "open" && !r.first_run && r.first_seen >= weekStart).sort(byNewest);
  const closedWeek = mine.filter((r) => r.removed_date && r.removed_date >= weekStart)
    .sort((a, b) => b.removed_date.localeCompare(a.removed_date) || a.employer.localeCompare(b.employer));
  const newSince = since ? openMine.filter((r) => isNewSince(r, since)) : [];
  const newToday = newWeek.filter((r) => r.first_seen === last).length;
  const when = fmtRunTime(status.run_time);
  const ok = status.sources.filter((s) => s.ok).length;

  const head = h("div", { class: "dash-head" },
    h("div", {},
      h("p", { class: "eyebrow", text: `Today · ${fmtWeekday(day)}` }),
      h("div", { class: "hero-line" },
        h("span", { class: "hero-figure", text: fmt(openMine.length) }),
        h("span", { class: "hero-text", text: `open ${openMine.length === 1 ? "role matches" : "roles match"} your search` })),
      h("p", { class: "lede", text: `Your search: ${searchText(status)}.` }),
      newSince.length
        ? h("a", { class: "since-pill", href: "#new-week" }, icon("sparkle"),
            `${plural(newSince.length, "new posting")} since your last visit (${fmtDay(since)})`)
        : null),
    h("div", { class: "run-meta" },
      h("div", {}, "Last run ", h("strong", { text: when.local })),
      h("div", { text: `${relTime(status.run_time)} · ${ok} of ${status.sources.length} boards answered` })));

  const days14 = dateRange(addDays(last, -13), last);
  const trend = openPerDay(rows, days14);
  const tc = tracker.counts();
  const tracked = Object.values(tc).reduce((a, b) => a + b, 0);
  const diff = openMine.length - (trend[0] || 0);
  const tiles = h("div", { class: "tiles five" },
    runningTile(status),
    tile("Open in your search", fmt(openMine.length),
      diff === 0 ? `Same as on ${fmtDay(days14[0])}`
        : `${fmt(Math.abs(diff))} ${diff > 0 ? "more" : "fewer"} than on ${fmtDay(days14[0])}`,
      sparkline(trend, { label: `Open postings in your search, last 14 days: from ${trend[0]} to ${trend.at(-1)}` })),
    tile("New this week", fmt(newWeek.length), [h("span", { class: "dot role" }), `${fmt(newToday)} today`]),
    tile("Closed this week", fmt(closedWeek.length), ["postings in your search taken down"]),
    tile("Your tracker", fmt(tracked),
      tracked ? `${fmt(tc.applied)} applied · ${fmt(tc.interviewing)} interviewing · ${plural(tc.offer, "offer")}`
        : "Save postings to track your applications", null, "tracker.html"));

  const weekLists = h("div", { class: "two-col section-gap" },
    h("section", { class: "card", id: "new-week", "aria-label": "New in your search this week" },
      h("div", { class: "list-head" }, h("h2", { text: `New in your search this week (${fmt(newWeek.length)})` })),
      list(newWeek, ctx, "No new postings in your search in the last seven days.")),
    h("section", { class: "card", "aria-label": "Closed in your search this week" },
      h("div", { class: "list-head" }, h("h2", { text: `Closed this week (${fmt(closedWeek.length)})` })),
      list(closedWeek, ctx, "None of your search's postings closed in the last seven days.", { closed: true })));

  const added = rows.filter((r) => r.first_seen === day && !r.first_run).sort(byNewest);
  const removed = rows.filter((r) => r.removed_date === day).sort(byNewest);
  const everything = h("details", { class: "section-gap" },
    h("summary", { class: "muted", style: "cursor:pointer;font-weight:500",
                   text: `Everything that changed in the last run: ${fmt(added.length)} new, ${fmt(removed.length)} removed` }),
    h("div", { class: "two-col", style: "margin-top:14px" },
      postingList("New postings", added, "No postings were first seen in this run.", ctx, false),
      postingList("Removed postings", removed, "No postings were removed in this run.", ctx, true)));

  app.replaceChildren(head, health(status), tiles, matrix(openMine), weekLists, everything);
}
