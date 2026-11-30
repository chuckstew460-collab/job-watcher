// Tracker page: every posting you saved, on a board by stage (Saved, Applied,
// Interviewing, Offer, Closed). Drag a card to another column or use its menu;
// open it for notes. Kept in this browser; Export downloads a CSV copy.
import { initChrome, h, icon, loadHistory, fmt, fmtDay, lastRunDate, errorBox, ROLE_LABELS, STAGES,
         STAGE_LABEL, tracker, openPosting, ageText } from "./common.js";

initChrome("tracker.html");
const app = document.getElementById("app");

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function render(rows) {
  const last = lastRunDate(rows);
  const byId = new Map(rows.map((r) => [r.posting_id, r]));
  const rowFor = (id, snap) => byId.get(id) || {
    posting_id: id, title: snap.title, employer: snap.employer, url: snap.url, location: snap.location || "",
    department: "", first_seen: snap.added?.slice(0, 10) || last, status: "removed", removed_date: "",
    first_run: false, in_role: Boolean(snap.role), in_search: Boolean(snap.role && snap.metro),
    role: snap.role || "", metro: snap.metro || "", posted_date: "", source: "", gone: true,
  };
  const ctx = { rows, lastDay: last };
  const summary = h("div", { class: "track-summary" });
  const board = h("div", { class: "kanban" });

  const exportBtn = h("button", { type: "button", class: "btn" }, icon("download", "state-icon"), "Export CSV");
  exportBtn.addEventListener("click", () => {
    const cols = ["title", "employer", "location", "role", "city", "stage", "applied", "added", "updated",
                  "posting", "notes", "url"];
    const lines = [cols.join(",")];
    for (const [id, t] of Object.entries(tracker.all())) {
      const r = rowFor(id, t);
      lines.push([t.title, t.employer, t.location, ROLE_LABELS[t.role] || "", t.metro, STAGE_LABEL[t.stage],
                  t.applied || "", (t.added || "").slice(0, 10), (t.updated || "").slice(0, 10),
                  r.gone ? "no longer listed" : r.status, t.notes || "", t.url].map(csvCell).join(","));
    }
    const blob = new Blob([lines.join("\n") + "\n"], { type: "text/csv" });
    const a = h("a", { href: URL.createObjectURL(blob), download: `job-tracker-${new Date().toISOString().slice(0, 10)}.csv` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  function card(id, t) {
    const r = rowFor(id, t);
    const el = h("article", { class: "kcard", draggable: "true", "data-id": id },
      h("button", { type: "button", class: "title-btn k-title", text: t.title, onclick: () => openPosting(r, ctx) }),
      h("div", { class: "k-meta", text: [t.employer, t.metro || t.location].filter(Boolean).join(" · ") }),
      h("div", { class: "k-meta", text: r.gone ? "No longer listed"
        : r.status === "removed" ? `Posting closed ${fmtDay(r.removed_date)}` : ageText(r, last) }),
      t.applied ? h("div", { class: "k-meta", text: `Applied ${fmtDay(t.applied)}` }) : null,
      t.notes ? h("div", { class: "k-note", text: t.notes }) : null);
    const sel = h("select", { "aria-label": `Stage for ${t.title}` },
      STAGES.map(([k, label]) => h("option", { value: k, text: label, selected: t.stage === k })));
    sel.addEventListener("change", () => tracker.set(r, { stage: sel.value }));
    const remove = h("button", { type: "button", class: "link-btn", text: "Remove" });
    remove.addEventListener("click", () => tracker.remove(id));
    el.append(h("div", { class: "k-actions" }, sel,
      h("a", { class: "link-btn", href: t.url, target: "_blank", rel: "noopener", text: "Posting" }), remove));
    el.addEventListener("dragstart", (e) => { e.dataTransfer.setData("text/plain", id); el.classList.add("dragging"); });
    el.addEventListener("dragend", () => el.classList.remove("dragging"));
    return el;
  }

  function paint() {
    const all = tracker.all();
    const entries = Object.entries(all).sort((a, b) => (b[1].updated || "").localeCompare(a[1].updated || ""));
    const c = tracker.counts();
    if (!entries.length) {
      summary.replaceChildren();
      board.replaceChildren(h("div", { class: "card empty-state", style: "grid-column:1/-1" },
        icon("bookmarkOutline"),
        h("p", { text: "Nothing tracked yet. Click the bookmark on any posting in Browse or Today to save it here, "
          + "then move it along as you apply and interview." }),
        h("a", { class: "btn primary", href: "browse.html" }, "Browse your search ", icon("arrow", "state-icon"))));
      return;
    }
    const funnel = h("div", { class: "funnel" });
    STAGES.slice(0, 4).forEach(([k, label], i) => {
      if (i) funnel.append(icon("arrow", "arrow"));
      funnel.append(h("span", {}, h("b", { text: fmt(c[k]) }), ` ${label.toLowerCase()}`));
    });
    funnel.append(h("span", { class: "muted", text: ` · ${fmt(c.closed)} closed` }));
    summary.replaceChildren(funnel, exportBtn);
    board.replaceChildren(...STAGES.map(([k, label]) => {
      const items = entries.filter(([, t]) => t.stage === k);
      const col = h("section", { class: "col", "aria-label": label, "data-stage": k },
        h("div", { class: "col-head" }, h("span", { text: label }), h("span", { class: "n", text: fmt(items.length) })),
        items.length ? items.map(([id, t]) => card(id, t))
          : h("div", { class: "col-empty", text: k === "saved" ? "Saved postings land here." : "Drag a card here." }));
      col.addEventListener("dragover", (e) => { e.preventDefault(); col.classList.add("drop"); });
      col.addEventListener("dragleave", () => col.classList.remove("drop"));
      col.addEventListener("drop", (e) => {
        e.preventDefault();
        col.classList.remove("drop");
        const id = e.dataTransfer.getData("text/plain");
        const t = tracker.get(id);
        if (t && t.stage !== k) tracker.set(rowFor(id, t), { stage: k });
      });
      return col;
    }));
  }

  app.replaceChildren(
    h("div", { class: "page-head" },
      h("p", { class: "eyebrow", text: "Tracker" }),
      h("h1", { text: "Your applications" }),
      h("p", { class: "lede", text: "Every posting you saved, by stage. Drag a card to another column or use its menu; "
        + "click a title for details and notes. The tracker is kept in this browser, so export a copy now and then." })),
    summary, board);
  window.addEventListener("trackerchange", paint);
  paint();
}

try {
  render(await loadHistory());
} catch (err) {
  app.replaceChildren(errorBox(err));
}
