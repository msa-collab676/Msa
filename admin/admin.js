/**
 * My Story Abroad (MSA) — Complete Owner-Friendly Admin Panel Controller
 * Zero-build Vanilla JS (ES Module). English-only.
 * Covers all 9 live MSA pages + Student Enquiries Inbox + Full Backup & Restore.
 */
import {
  isSupabaseConfigured,
  isCloudinaryConfigured,
  observeAuth,
  checkIsAdmin,
  signOutAdmin,
  loadCollection,
  loadSiteContent,
  saveCollectionDoc,
  deleteCollectionDoc,
  saveSiteContentDoc,
  persistCollectionOrder,
  uploadImageToCloudinary,
  isEventPast,
  loadLocalDrafts,
  saveLocalDrafts,
  clearLocalDrafts,
  downloadJsonFile,
  downloadCsvFile,
  validateBackupObject
} from "../js/supabase-service.js?v=7";

const BASE_PREFIX = "../";

const state = {
  mode: "local", // "firebase" | "local"
  user: null,
  activeTab: "dashboard",
  resTab: "guides",
  svcTab: "services-student",
  events: [],
  destinations: [],
  testimonials: [],
  guides: [],
  faqs: [],
  services: [],
  team: [],
  media: [],
  enquiries: [],
  siteContent: null,
  lastDraftSavedAt: null
};

const TAB_META = {
  dashboard: { title: "Dashboard", sub: "Overview of your entire My Story Abroad website and readiness checks." },
  events: { title: "Events & Webinars", sub: "Add, edit, hide, reorder, and export upcoming seminars and fairs." },
  destinations: { title: "Study Destinations", sub: "Manage all country pages, course areas, descriptions, and cover photos." },
  testimonials: { title: "Student Video Stories", sub: "Manage student video testimonials, university highlights, and thumbnails." },
  resources: { title: "Guides & FAQs", sub: "Edit study abroad guides and frequently asked questions." },
  services: { title: "Services & Team", sub: "Manage Student Services, Institutional Services, and Leadership profiles." },
  media: { title: "Hero & Media Gallery", sub: "Manage hero backdrops, local MP4 paths, YouTube links, and desktop image uploads (max 10 MB)." },
  site: { title: "Banner & Site Info", sub: "Control your top banner, homepage hero text, About story, contact info, and social links." },
  enquiries: { title: "Student Enquiries Inbox", sub: "Track website form leads, update follow-up status, call/WhatsApp, and export to Excel." },
  backup: { title: "Backup & Settings", sub: "Download full backups, restore saved copies, export individual files, and check connection status." }
};

const SVG = {
  up: '<svg class="ico ico-sm" viewBox="0 0 24 24" aria-hidden="true"><polyline points="18 15 12 9 6 15"></polyline></svg>',
  down: '<svg class="ico ico-sm" viewBox="0 0 24 24" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>',
  edit: '<svg class="ico ico-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>',
  copy: '<svg class="ico ico-sm" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>',
  trash: '<svg class="ico ico-sm" viewBox="0 0 24 24" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>',
  eye: '<svg class="ico ico-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>',
  eyeOff: '<svg class="ico ico-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"></path><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>',
  upload: '<svg class="ico ico-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>',
  video: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2"></rect></svg>',
  image: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>'
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function esc(v) {
  return String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function slugId(prefix, label) {
  const base = String(label || "item")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return `${prefix}-${base || "entry"}-${Math.random().toString(36).slice(2, 6)}`;
}

function resolveSrc(src) {
  if (!src) return "";
  if (/^(https?:|data:|blob:|\/)/i.test(src)) return src;
  return `${BASE_PREFIX}${src}`;
}

function cleanPhone(p) {
  return String(p || "").replace(/[^\d+]/g, "");
}

function toast(msg, type = "info") {
  const stack = document.getElementById("toast-stack");
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

function nextOrder(list) {
  if (!list.length) return 1;
  return Math.max(...list.map((i) => Number(i.order) || 0)) + 1;
}

function reindex(list) {
  return list.map((item, idx) => ({ ...item, order: idx + 1 }));
}

function snapshotData() {
  return {
    version: "2.0",
    exportedAt: new Date().toISOString(),
    events: state.events,
    destinations: state.destinations,
    testimonials: state.testimonials,
    guides: state.guides,
    faqs: state.faqs,
    services: state.services,
    team: state.team,
    media: state.media,
    enquiries: state.enquiries,
    siteContent: state.siteContent
  };
}

function persistDraftIfLocal() {
  if (state.mode !== "local") return;
  saveLocalDrafts(snapshotData());
  state.lastDraftSavedAt = new Date().toLocaleTimeString();
  updateDraftStatusText();
}

function updateDraftStatusText() {
  const el = document.getElementById("draft-status-text");
  if (!el) return;
  if (state.mode === "supabase") {
    el.textContent = "All changes save directly to your live Supabase PostgreSQL database.";
  } else if (state.lastDraftSavedAt) {
    el.textContent = `Local drafts auto-saved in this browser at ${state.lastDraftSavedAt}. Download a Full Backup to keep a permanent file copy.`;
  } else {
    el.textContent = "Local drafts are auto-saved in this browser while working offline.";
  }
}

function setCounts() {
  document.getElementById("count-events").textContent = String(state.events.length);
  document.getElementById("count-destinations").textContent = String(state.destinations.length);
  document.getElementById("count-testimonials").textContent = String(state.testimonials.length);
  document.getElementById("count-resources").textContent = String(state.guides.length + state.faqs.length);
  document.getElementById("count-services").textContent = String(state.services.length + state.team.length);
  document.getElementById("count-media").textContent = String(state.media.length);
  const newEnq = state.enquiries.filter((e) => (e.status || "new") === "new").length;
  document.getElementById("count-enquiries").textContent = String(newEnq || state.enquiries.length);
}

function showGlobalError(msg) {
  document.getElementById("global-error-text").textContent = msg;
  document.getElementById("global-error-notice").hidden = false;
}

function clearGlobalError() {
  document.getElementById("global-error-notice").hidden = true;
}

function renderAll() {
  setCounts();
  renderDashboard();
  renderEvents();
  renderDestinations();
  renderTestimonials();
  renderResources();
  renderServicesAndTeam();
  renderMedia();
  populateSiteForm();
  renderEnquiries();
  renderSettingsStatus();
  updateDraftStatusText();
}

/* -------------------------------------------------------------------------- */
/* Modals & Cloudinary Upload                                                 */
/* -------------------------------------------------------------------------- */

function askConfirm(title, message, okLabel = "Delete") {
  return new Promise((resolve) => {
    const bd = document.getElementById("confirm-backdrop");
    document.getElementById("confirm-title").textContent = title;
    document.getElementById("confirm-message").textContent = message;
    const okBtn = document.getElementById("confirm-ok");
    okBtn.textContent = okLabel;
    bd.hidden = false;
    const done = (r) => {
      bd.hidden = true;
      okBtn.onclick = null;
      document.getElementById("confirm-cancel").onclick = null;
      document.getElementById("confirm-close").onclick = null;
      resolve(r);
    };
    okBtn.onclick = () => done(true);
    document.getElementById("confirm-cancel").onclick = () => done(false);
    document.getElementById("confirm-close").onclick = () => done(false);
  });
}

let _editorSubmit = null;
let _lastEditorFocus = null;
function openEditor(title, html, onSubmit, saveLabel = "Save") {
  _lastEditorFocus = document.activeElement;
  document.getElementById("editor-title").textContent = title;
  document.getElementById("editor-body").innerHTML = html;
  document.getElementById("editor-save").textContent = saveLabel;
  _editorSubmit = onSubmit;
  document.getElementById("editor-backdrop").hidden = false;
  const firstInput = document.getElementById("editor-body").querySelector("input, select, textarea, button");
  if (firstInput) setTimeout(() => firstInput.focus(), 0);
}
function closeEditor() {
  document.getElementById("editor-backdrop").hidden = true;
  document.getElementById("editor-body").innerHTML = "";
  _editorSubmit = null;
  if (_lastEditorFocus && typeof _lastEditorFocus.focus === "function") {
    _lastEditorFocus.focus();
  }
  _lastEditorFocus = null;
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !document.getElementById("editor-backdrop").hidden) {
    closeEditor();
  }
});
document.getElementById("editor-close").addEventListener("click", closeEditor);
document.getElementById("editor-cancel").addEventListener("click", closeEditor);
document.getElementById("editor-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!_editorSubmit) return;
  const btn = document.getElementById("editor-save");
  btn.disabled = true;
  try {
    await _editorSubmit();
    persistDraftIfLocal();
    setCounts();
    renderDashboard();
    closeEditor();
  } catch (err) {
    console.error("[MSA Admin] Save failed:", err);
    toast(err.message || "Could not save changes.", "error");
  } finally {
    btn.disabled = false;
  }
});

function wireCloudinary(fileId, urlId, previewId) {
  const fileEl = document.getElementById(fileId);
  const urlEl = document.getElementById(urlId);
  const prevEl = previewId ? document.getElementById(previewId) : null;
  if (!fileEl || !urlEl) return;

  const refresh = () => {
    if (!prevEl) return;
    const v = urlEl.value.trim();
    if (v) { prevEl.src = resolveSrc(v); prevEl.parentElement.hidden = false; }
    else { prevEl.parentElement.hidden = true; }
  };
  urlEl.addEventListener("input", refresh);
  refresh();

  fileEl.addEventListener("change", async () => {
    const file = fileEl.files && fileEl.files[0];
    if (!file) return;
    try {
      toast("Uploading image...", "info");
      const res = await uploadImageToCloudinary(file);
      urlEl.value = res.url;
      refresh();
      toast("Image uploaded!", "success");
    } catch (err) {
      console.error("[MSA Admin] Upload error:", err);
      toast(err.message || "Upload failed.", "error");
    } finally {
      fileEl.value = "";
    }
  });
}

/* -------------------------------------------------------------------------- */
/* Navigation                                                                 */
/* -------------------------------------------------------------------------- */

function switchTab(tab) {
  if (!TAB_META[tab]) return;
  state.activeTab = tab;
  document.getElementById("page-title").textContent = TAB_META[tab].title;
  document.getElementById("page-subtitle").textContent = TAB_META[tab].sub;
  document.querySelectorAll(".tab-panel").forEach((p) => { p.hidden = p.id !== `tab-${tab}`; });
  document.querySelectorAll(".nav-item[data-tab]").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  window.scrollTo({ top: 0, behavior: "smooth" });
}
document.querySelectorAll(".nav-item[data-tab]").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));

/* -------------------------------------------------------------------------- */
/* Data Loading                                                               */
/* -------------------------------------------------------------------------- */

async function loadAllData(ignoreDrafts = false) {
  clearGlobalError();
  try {
    if (state.mode === "local" && !ignoreDrafts) {
      const draft = loadLocalDrafts();
      if (draft && Array.isArray(draft.events) && Array.isArray(draft.destinations)) {
        state.events = draft.events;
        state.destinations = draft.destinations;
        state.testimonials = draft.testimonials || [];
        state.guides = draft.guides || [];
        state.faqs = draft.faqs || [];
        state.services = draft.services || [];
        state.team = draft.team || [];
        state.media = draft.media || [];
        state.enquiries = draft.enquiries || [];
        state.siteContent = draft.siteContent || null;
        state.lastDraftSavedAt = draft.savedAt ? new Date(draft.savedAt).toLocaleTimeString() : null;
        renderAll();
        return;
      }
    }

    const [ev, dest, test, guides, faqs, svc, team, media, enq, site] = await Promise.all([
      loadCollection("events", "events.json", { basePrefix: BASE_PREFIX }),
      loadCollection("destinations", "destinations.json", { basePrefix: BASE_PREFIX }),
      loadCollection("testimonials", "testimonials.json", { basePrefix: BASE_PREFIX }),
      loadCollection("guides", "resources.json", { basePrefix: BASE_PREFIX, extractKey: "guides" }),
      loadCollection("faqs", "resources.json", { basePrefix: BASE_PREFIX, extractKey: "faqs" }),
      loadCollection("services", "services-team.json", { basePrefix: BASE_PREFIX, extractKey: "services" }),
      loadCollection("team", "services-team.json", { basePrefix: BASE_PREFIX, extractKey: "team" }),
      loadCollection("hero_media", "hero-media.json", { basePrefix: BASE_PREFIX }),
      loadCollection("enquiries", "enquiries.json", { basePrefix: BASE_PREFIX, sortMode: "newest", noFallback: state.mode === "supabase" }),
      loadSiteContent(BASE_PREFIX)
    ]);

    state.events = ev.data;
    state.destinations = dest.data;
    state.testimonials = test.data;
    state.guides = guides.data;
    state.faqs = faqs.data;
    state.services = svc.data;
    state.team = team.data;
    state.media = media.data;
    state.enquiries = enq.data;
    state.siteContent = site.data;

    const fbErr = ev.error || dest.error || test.error || guides.error || faqs.error || svc.error || team.error || media.error || enq.error || site.error;
    if (fbErr) showGlobalError(`Some live Firestore reads fell back to local JSON (${fbErr.message}).`);
    renderAll();
  } catch (err) {
    console.error("[MSA Admin] Load error:", err);
    showGlobalError(`Failed to load website data: ${err.message}. Serve this folder via HTTP (e.g. python -m http.server 8080).`);
  }
}

document.getElementById("btn-global-retry").addEventListener("click", () => loadAllData(false));

/* -------------------------------------------------------------------------- */
/* TAB 0: DASHBOARD                                                           */
/* -------------------------------------------------------------------------- */

function renderDashboard() {
  const newEnq = state.enquiries.filter((e) => (e.status || "new") === "new").length;
  const pubEvents = state.events.filter((e) => (e.status || "published") === "published").length;
  const visDest = state.destinations.filter((d) => d.visible !== false).length;
  const visStories = state.testimonials.filter((t) => t.visible !== false).length;

  const cards = [
    { tab: "enquiries", label: "New Student Enquiries", val: newEnq, hint: `${state.enquiries.length} total in inbox` },
    { tab: "events", label: "Published Events", val: pubEvents, hint: `${state.events.length} total events` },
    { tab: "destinations", label: "Study Destinations", val: visDest, hint: "Visible country pages" },
    { tab: "testimonials", label: "Video Stories", val: visStories, hint: "Student testimonials" },
    { tab: "resources", label: "Guides & FAQs", val: state.guides.length + state.faqs.length, hint: `${state.guides.length} guides · ${state.faqs.length} FAQs` },
    { tab: "services", label: "Services & Team", val: state.services.length + state.team.length, hint: `${state.services.length} services · ${state.team.length} team` }
  ];

  const statsEl = document.getElementById("dash-stats");
  statsEl.innerHTML = cards.map((c) => `
    <button type="button" class="stat-card" data-jump="${c.tab}">
      <span class="stat-label">${esc(c.label)}</span>
      <span class="stat-value">${c.val}</span>
      <span class="stat-hint">${esc(c.hint)}</span>
    </button>
  `).join("");
  statsEl.querySelectorAll("[data-jump]").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.jump)));

  const checks = [];
  const draftCount = state.events.filter((e) => e.status === "draft").length;
  const c = state.siteContent?.contact || {};
  checks.push({
    dot: state.mode === "supabase" ? "ok" : "warn",
    text: state.mode === "supabase"
      ? "<strong>Live Database Connected:</strong> Edits save directly to Supabase PostgreSQL."
      : "<strong>Offline Preview Mode:</strong> Changes save in this browser. Export a Full Backup anytime or connect Supabase in <code>js/config.js</code>."
  });
  checks.push({
    dot: isSupabaseConfigured() || isCloudinaryConfigured() ? "ok" : "info",
    text: isSupabaseConfigured()
      ? "<strong>Image Uploads Ready:</strong> Desktop image uploads save directly to Supabase Storage (<code>msa-images</code>, max 10 MB)."
      : (isCloudinaryConfigured()
          ? "<strong>Image Uploads Ready:</strong> Cloudinary is connected (images only, max 10 MB)."
          : "<strong>Offline Image URLs:</strong> Paste image URLs while offline, or connect Supabase in <code>js/config.js</code>.")
  });
  if (c.secondaryEmailVerified === false || c.officeHoursVerified === false) {
    checks.push({
      dot: "warn",
      text: "<strong>Action Needed:</strong> Verify your secondary email, office hours, and legacy phone placeholders in <strong>Banner &amp; Site Info</strong>."
    });
  } else {
    checks.push({ dot: "ok", text: "<strong>Contact Info Verified:</strong> Primary phone, email, and office hours look ready." });
  }
  if (draftCount > 0) {
    checks.push({ dot: "info", text: `<strong>${draftCount} Draft Event(s):</strong> Hidden from visitors until switched to Published.` });
  }
  if (newEnq > 0) {
    checks.push({ dot: "warn", text: `<strong>${newEnq} New Enquiry(s):</strong> Waiting for follow-up in your Student Enquiries inbox.` });
  }

  document.getElementById("dash-checklist").innerHTML = checks.map((x) => `<li><span class="chk-dot ${x.dot}"></span><div>${x.text}</div></li>`).join("");
}

document.querySelectorAll("[data-quick]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const q = btn.dataset.quick;
    if (q === "add-event") { switchTab("events"); openEventEditor(null); }
    else if (q === "add-destination") { switchTab("destinations"); openDestEditor(null); }
    else if (q === "add-testimonial") { switchTab("testimonials"); openTestEditor(null); }
    else if (q === "edit-banner") { switchTab("site"); }
    else if (q === "view-enquiries") { switchTab("enquiries"); }
    else if (q === "download-backup") { downloadFullBackup(); }
  });
});

/* -------------------------------------------------------------------------- */
/* TAB 1: EVENTS                                                              */
/* -------------------------------------------------------------------------- */

function renderEvents() {
  const listEl = document.getElementById("events-list");
  const q = document.getElementById("events-search").value.trim().toLowerCase();
  const statusF = document.getElementById("events-status-filter").value;
  const rows = state.events.filter((ev) => {
    if (statusF !== "all" && (ev.status || "published") !== statusF) return false;
    return !q || `${ev.name} ${ev.tag} ${ev.desc} ${JSON.stringify(ev.meta || [])}`.toLowerCase().includes(q);
  });
  if (!rows.length) {
    listEl.innerHTML = `<div class="state-box"><h3>No matching events</h3><p>Add an event or clear your search filter.</p></div>`;
    return;
  }
  listEl.innerHTML = rows.map((ev) => {
    const idx = state.events.findIndex((x) => x.id === ev.id);
    const pub = (ev.status || "published") === "published";
    const past = isEventPast(ev);
    const metaSummary = Array.isArray(ev.meta) ? ev.meta.map((m) => esc(m[1])).filter(Boolean).join(" &middot; ") : "";
    return `
      <article class="item-card">
        <div class="item-thumb">${ev.image ? `<img src="${esc(resolveSrc(ev.image))}" alt="${esc(ev.name)}" loading="lazy" onerror="this.remove()" />` : SVG.image}</div>
        <div class="item-body">
          <div class="item-title-row">
            <span class="item-title">${esc(ev.name)}</span>
            <span class="pill ${pub ? "pill-live" : "pill-draft"}">${pub ? "Published" : "Draft"}</span>
            <span class="pill ${past ? "pill-warn" : "pill-teal"}">${past ? "Past → View Event" : "Upcoming → Register Now"}</span>
          </div>
          <p class="item-desc">${esc(ev.desc)}</p>
          <div class="item-meta">
            <span><strong>Date:</strong> ${esc(ev.date || "TBD")}</span>
            ${metaSummary ? `<span>${metaSummary}</span>` : ""}
          </div>
        </div>
        <div class="item-actions">
          <a class="btn-icon" title="Preview Event Details" href="../events/index.html?event=${encodeURIComponent(ev.id)}" target="_blank" rel="noopener noreferrer">${SVG.eye}</a>
          <button class="btn-icon" title="Move Up" data-ev="up" data-id="${esc(ev.id)}" ${idx === 0 ? "disabled" : ""}>${SVG.up}</button>
          <button class="btn-icon" title="Move Down" data-ev="down" data-id="${esc(ev.id)}" ${idx === state.events.length - 1 ? "disabled" : ""}>${SVG.down}</button>
          <button class="btn-icon" title="${pub ? "Hide (Draft)" : "Publish"}" data-ev="toggle" data-id="${esc(ev.id)}">${pub ? SVG.eyeOff : SVG.eye}</button>
          <button class="btn-icon" title="Duplicate" data-ev="dup" data-id="${esc(ev.id)}">${SVG.copy}</button>
          <button class="btn-icon" title="Edit" data-ev="edit" data-id="${esc(ev.id)}">${SVG.edit}</button>
          <button class="btn-icon danger" title="Delete" data-ev="del" data-id="${esc(ev.id)}">${SVG.trash}</button>
        </div>
      </article>`;
  }).join("");
  listEl.querySelectorAll("[data-ev]").forEach((b) => b.addEventListener("click", () => handleEventAct(b.dataset.ev, b.dataset.id)));
}

async function handleEventAct(act, id) {
  const idx = state.events.findIndex((x) => x.id === id);
  if (idx === -1) return;
  const ev = state.events[idx];
  try {
    if (act === "edit") return openEventEditor(ev);
    if (act === "up" || act === "down") {
      const swap = act === "up" ? idx - 1 : idx + 1;
      if (swap < 0 || swap >= state.events.length) return;
      [state.events[idx], state.events[swap]] = [state.events[swap], state.events[idx]];
      state.events = reindex(state.events);
      if (state.mode === "supabase") await persistCollectionOrder("events", state.events);
    } else if (act === "toggle") {
      const upd = { ...ev, status: (ev.status || "published") === "published" ? "draft" : "published" };
      if (state.mode === "supabase") await saveCollectionDoc("events", id, upd);
      state.events[idx] = upd;
    } else if (act === "dup") {
      const cp = { ...ev, id: slugId("event", ev.name), name: `${ev.name} (Copy)`, status: "draft", order: nextOrder(state.events) };
      if (state.mode === "supabase") await saveCollectionDoc("events", cp.id, cp);
      state.events.push(cp);
    } else if (act === "del") {
      if (!(await askConfirm("Delete Event", `Delete "${ev.name}"?`))) return;
      if (state.mode === "supabase") await deleteCollectionDoc("events", id);
      state.events = reindex(state.events.filter((x) => x.id !== id));
    }
    persistDraftIfLocal(); setCounts(); renderEvents(); renderDashboard();
    toast("Events updated.", "success");
  } catch (err) { console.error(err); toast(err.message, "error"); }
}

function metaRowHtml(icon = "pin", text = "") {
  const opts = [["pin", "Location"], ["clock", "Time"], ["globe", "Online"], ["people", "Audience"]];
  return `<div class="meta-row"><select class="meta-icon">${opts.map(([v, l]) => `<option value="${v}" ${v === icon ? "selected" : ""}>${l}</option>`).join("")}</select><input type="text" class="meta-text" value="${esc(text)}" placeholder="Details..." /><button type="button" class="btn-icon danger meta-remove">${SVG.trash}</button></div>`;
}

function openEventEditor(existing) {
  const ev = existing || {
    name: "",
    date: "",
    tag: "In-Person Seminar",
    type: "other",
    image: "",
    videoUrl: "",
    desc: "",
    meta: [
      ["pin", "MSA Centre, Bhayli, Vadodara"],
      ["clock", "11:00 AM – 1:00 PM IST"],
      ["phone", "+91 7600 330 170"],
      ["mail", "vadodara.msa@gmail.com"],
      ["org", "My Story Abroad (MSA)"]
    ],
    cta: "Register Now",
    url: "",
    status: "published"
  };

  const existingMeta = Array.isArray(ev.meta) ? ev.meta : [];
  const getMetaVal = (keys, fallback = "") => {
    const hit = existingMeta.find((m) => Array.isArray(m) && keys.includes(m[0]));
    return hit ? String(hit[1] || "") : fallback;
  };
  const venueVal = getMetaVal(["pin"], "");
  const timeVal = getMetaVal(["clock"], "");
  const phoneVal = getMetaVal(["phone"], "+91 7600 330 170");
  const emailVal = getMetaVal(["mail"], "vadodara.msa@gmail.com");
  const orgVal = getMetaVal(["org"], "My Story Abroad (MSA)");
  const supVal = getMetaVal(["support"], "");
  const reservedKeys = new Set(["pin", "clock", "phone", "mail", "org", "support", "photo"]);
  const extraMeta = existingMeta.filter((m) => Array.isArray(m) && !reservedKeys.has(m[0]));
  const galleryPhotos = existingMeta
    .filter((m) => Array.isArray(m) && m[0] === "photo" && String(m[1] || "").trim())
    .map((m) => String(m[1]).trim());

  const sectionHead = (num, title) => `
    <div class="field full" style="margin-top:${num === 1 ? "0" : "10px"};padding-bottom:6px;border-bottom:1px solid var(--line,#e8e7e5);">
      <span class="kicker" style="margin:0;">${num}. ${title}</span>
    </div>`;

  openEditor(existing ? "Edit Event" : "Add Event", `
    <div class="form-grid">
      ${sectionHead(1, "Basic Info")}
      <div class="field full"><label for="ev-name">Event Name *</label><input id="ev-name" type="text" required value="${esc(ev.name)}" placeholder="e.g. World Education Maha Fair 2027" /></div>
      <div class="field"><label for="ev-date">Date *</label><input id="ev-date" type="date" required value="${esc(ev.date)}" /></div>
      <div class="field"><label for="ev-status">Visibility</label><select id="ev-status"><option value="published" ${(ev.status || "published") === "published" ? "selected" : ""}>Published (Show on Site)</option><option value="draft" ${ev.status === "draft" ? "selected" : ""}>Draft (Hidden)</option></select></div>
      <div class="field full"><div id="ev-auto-behavior" class="alert alert-info" style="margin:0;padding:9px 12px;font-size:12.5px;"></div></div>
      <div class="field"><label for="ev-tag">Tag Badge</label><input id="ev-tag" type="text" value="${esc(ev.tag)}" placeholder="e.g. Education Fair" /></div>
      <div class="field"><label for="ev-type">Category</label><select id="ev-type"><option value="fair" ${ev.type === "fair" ? "selected" : ""}>Education Fair</option><option value="webinar" ${ev.type === "webinar" ? "selected" : ""}>Webinar</option><option value="ielts" ${ev.type === "ielts" ? "selected" : ""}>IELTS / Test Prep</option><option value="other" ${ev.type === "other" ? "selected" : ""}>Seminar / Other</option></select></div>

      ${sectionHead(2, "Description")}
      <div class="field full">
        <label for="ev-desc" style="justify-content:space-between;">
          <span>Event Summary</span>
          <span id="ev-desc-count" class="field-hint" style="font-weight:600;">${String(ev.desc || "").length} chars</span>
        </label>
        <textarea id="ev-desc" rows="4" placeholder="Write a concise 1–2 sentence summary highlighting who should attend and what they will learn.">${esc(ev.desc)}</textarea>
        <span class="field-hint">Tip: Keep the summary clear and concise (120–240 characters reads best on cards).</span>
      </div>

      ${sectionHead(3, "Venue &amp; Contact Info")}
      <div class="field full"><label for="ev-venue">Venue / Address</label><input id="ev-venue" type="text" value="${esc(venueVal)}" placeholder="e.g. Swami Vivekanand Auditorium, Vadodara" /></div>
      <div class="field"><label for="ev-time">Time</label><input id="ev-time" type="text" value="${esc(timeVal)}" placeholder="e.g. 10:00 AM – 1:00 PM IST" /></div>
      <div class="field"><label for="ev-phone">Contact Phone</label><input id="ev-phone" type="text" value="${esc(phoneVal)}" placeholder="+91 7600 330 170" /></div>
      <div class="field"><label for="ev-email">Contact Email</label><input id="ev-email" type="email" value="${esc(emailVal)}" placeholder="vadodara.msa@gmail.com" /></div>
      <div class="field"><label for="ev-org">Organized By</label><input id="ev-org" type="text" value="${esc(orgVal)}" placeholder="My Story Abroad (MSA)" /></div>
      <div class="field full"><label for="ev-support">Supported By (Optional)</label><input id="ev-support" type="text" value="${esc(supVal)}" placeholder="e.g. E Plus Foundation" /></div>

      ${sectionHead(4, "Media &amp; Registration")}
      <div class="field full"><label for="ev-image">Cover Image (URL or Upload Image, max 10 MB)</label><div class="upload-row"><input id="ev-image" type="text" style="flex:1;" value="${esc(ev.image)}" /><label class="btn btn-secondary btn-sm upload-btn">${SVG.upload}<span>Upload</span><input id="ev-image-file" type="file" accept="image/*" /></label></div><div class="img-preview-box" hidden><img id="ev-image-preview" alt="Preview" /></div></div>
      <div class="field full">
        <label style="justify-content:space-between;">
          <span>Event Gallery Photos (Multiple Images, max 10 MB each)</span>
          <label class="btn btn-secondary btn-sm upload-btn">${SVG.upload}<span>Upload Photos</span><input id="ev-gallery-file" type="file" accept="image/*" multiple /></label>
        </label>
        <div class="upload-row" style="margin-top:6px;">
          <input id="ev-gallery-url" type="text" style="flex:1;" placeholder="Or paste an image URL and click Add" />
          <button type="button" class="btn btn-secondary btn-sm" id="ev-gallery-add-url">+ Add URL</button>
        </div>
        <div id="ev-gallery-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:10px;margin-top:10px;"></div>
        <span class="field-hint">Select multiple images at once from your device. All uploaded photos appear in the event gallery.</span>
      </div>
      <div class="field full"><label for="ev-video">Optional Highlight Video Path / URL</label><input id="ev-video" type="text" value="${esc(ev.videoUrl || "")}" placeholder="events/assets/events/...mp4 or YouTube URL" /></div>
      <div class="field"><label for="ev-cta">Button Text</label><input id="ev-cta" type="text" value="${esc(ev.cta)}" /></div>
      <div class="field"><label for="ev-url">Registration / Event Link</label><input id="ev-url" type="text" value="${esc(ev.url)}" placeholder="https://forms.gle/... or leave blank for Contact page" /></div>
      <div class="field full"><label style="justify-content:space-between;"><span>Extra Details (Optional)</span><button type="button" class="btn btn-secondary btn-sm" id="add-meta-btn">+ Add Line</button></label><div id="ev-meta-rows" class="meta-rows">${extraMeta.map((m) => metaRowHtml(m[0], m[1])).join("")}</div></div>
    </div>`, async () => {
    const name = document.getElementById("ev-name").value.trim();
    const date = document.getElementById("ev-date").value;
    if (!name || !date) throw new Error("Event name and date are required.");

    const meta = [];
    const pushMeta = (k, id) => {
      const val = document.getElementById(id).value.trim();
      if (val) meta.push([k, val]);
    };
    pushMeta("pin", "ev-venue");
    pushMeta("clock", "ev-time");
    pushMeta("phone", "ev-phone");
    pushMeta("mail", "ev-email");
    pushMeta("org", "ev-org");
    pushMeta("support", "ev-support");
    galleryPhotos.forEach((p) => {
      const val = String(p || "").trim();
      if (val) meta.push(["photo", val]);
    });
    document.querySelectorAll("#ev-meta-rows .meta-row").forEach((r) => {
      const t = r.querySelector(".meta-text").value.trim();
      if (t) meta.push([r.querySelector(".meta-icon").value, t]);
    });

    const id = existing ? existing.id : slugId("event", name);
    const payload = { id, name, date, tag: document.getElementById("ev-tag").value.trim() || "Event", type: document.getElementById("ev-type").value, image: document.getElementById("ev-image").value.trim(), videoUrl: document.getElementById("ev-video").value.trim(), desc: document.getElementById("ev-desc").value.trim(), meta, cta: document.getElementById("ev-cta").value.trim() || "Register Now", url: document.getElementById("ev-url").value.trim(), status: document.getElementById("ev-status").value, order: existing ? existing.order : nextOrder(state.events) };
    if (state.mode === "supabase") await saveCollectionDoc("events", id, payload);
    if (existing) state.events[state.events.findIndex((x) => x.id === id)] = payload;
    else state.events.push(payload);
    renderEvents();
    toast(existing ? "Event updated." : "Event added.", "success");
  });

  wireCloudinary("ev-image-file", "ev-image", "ev-image-preview");

  const galleryGrid = document.getElementById("ev-gallery-grid");
  const galleryFile = document.getElementById("ev-gallery-file");
  const galleryUrlInput = document.getElementById("ev-gallery-url");
  const galleryAddBtn = document.getElementById("ev-gallery-add-url");
  const renderGalleryGrid = () => {
    if (!galleryGrid) return;
    if (!galleryPhotos.length) {
      galleryGrid.innerHTML = `<span class="field-hint" style="grid-column:1/-1;">No extra gallery photos added yet.</span>`;
      return;
    }
    galleryGrid.innerHTML = galleryPhotos.map((src, idx) => `
      <div style="position:relative;border:1px solid var(--line,#e8e7e5);border-radius:8px;overflow:hidden;background:#f7f7f6;aspect-ratio:1/1;">
        <img src="${esc(resolveSrc(src))}" alt="Event photo ${idx + 1}" style="width:100%;height:100%;object-fit:cover;display:block;" />
        <button type="button" data-gremove="${idx}" aria-label="Remove photo ${idx + 1}" title="Remove photo" style="position:absolute;top:4px;right:4px;width:22px;height:22px;border-radius:999px;border:0;background:rgba(6,27,60,0.85);color:#fff;font-size:14px;line-height:1;cursor:pointer;display:grid;place-items:center;">&times;</button>
      </div>`).join("");
    galleryGrid.querySelectorAll("[data-gremove]").forEach((btn) => {
      btn.onclick = () => {
        galleryPhotos.splice(Number(btn.dataset.gremove), 1);
        renderGalleryGrid();
      };
    });
  };
  renderGalleryGrid();

  if (galleryAddBtn && galleryUrlInput) {
    galleryAddBtn.onclick = () => {
      const url = galleryUrlInput.value.trim();
      if (!url) return;
      if (!galleryPhotos.includes(url)) galleryPhotos.push(url);
      galleryUrlInput.value = "";
      renderGalleryGrid();
    };
  }
  if (galleryFile) {
    galleryFile.addEventListener("change", async () => {
      const files = Array.from(galleryFile.files || []);
      if (!files.length) return;
      let uploaded = 0;
      for (let i = 0; i < files.length; i += 1) {
        try {
          toast(`Uploading photo ${i + 1} of ${files.length}...`, "info");
          const res = await uploadImageToCloudinary(files[i]);
          if (res && res.url && !galleryPhotos.includes(res.url)) {
            galleryPhotos.push(res.url);
            uploaded += 1;
            const coverInput = document.getElementById("ev-image");
            if (coverInput && !coverInput.value.trim()) {
              coverInput.value = res.url;
              coverInput.dispatchEvent(new Event("input"));
            }
            renderGalleryGrid();
          }
        } catch (err) {
          console.error("[MSA Admin] Gallery upload error:", err);
          toast(err.message || `Failed to upload ${files[i].name}.`, "error");
        }
      }
      galleryFile.value = "";
      if (uploaded) toast(`Uploaded ${uploaded} photo${uploaded === 1 ? "" : "s"}! Click Save to publish.`, "success");
    });
  }

  const descEl = document.getElementById("ev-desc");
  const descCount = document.getElementById("ev-desc-count");
  if (descEl && descCount) {
    descEl.addEventListener("input", () => {
      descCount.textContent = `${descEl.value.length} chars`;
    });
  }

  const dateInput = document.getElementById("ev-date");
  const behaviorEl = document.getElementById("ev-auto-behavior");
  const ctaInput = document.getElementById("ev-cta");
  const updateBehavior = () => {
    if (!behaviorEl) return;
    const dVal = dateInput.value;
    if (!dVal) {
      behaviorEl.innerHTML = "Pick a date to see whether visitors get <strong>View Event</strong> or <strong>Register Now</strong>.";
      return;
    }
    const past = isEventPast({ date: dVal });
    if (past) {
      behaviorEl.innerHTML = "<strong>Past Event detected:</strong> Website will automatically show <strong>View Event &nearr;</strong> and open this event's full details view.";
      if (ctaInput) ctaInput.placeholder = "View Event (auto for past events)";
    } else {
      behaviorEl.innerHTML = "<strong>Upcoming Event detected:</strong> Website will automatically show <strong>Register Now &nearr;</strong> and redirect visitors to the Registration Link below (or Contact page if blank).";
      if (ctaInput) ctaInput.placeholder = "Register Now";
    }
  };
  dateInput.addEventListener("input", updateBehavior);
  dateInput.addEventListener("change", updateBehavior);
  updateBehavior();
  const mw = document.getElementById("ev-meta-rows");
  const bind = () => mw.querySelectorAll(".meta-remove").forEach((b) => (b.onclick = () => b.closest(".meta-row").remove()));
  bind();
  document.getElementById("add-meta-btn").onclick = () => { mw.insertAdjacentHTML("beforeend", metaRowHtml("people", "")); bind(); };
}

document.getElementById("events-search").addEventListener("input", renderEvents);
document.getElementById("events-status-filter").addEventListener("change", renderEvents);
document.getElementById("btn-add-event").addEventListener("click", () => openEventEditor(null));
document.getElementById("btn-export-events").addEventListener("click", () => { downloadJsonFile("events.json", state.events); toast("Exported events.json", "success"); });

/* -------------------------------------------------------------------------- */
/* TAB 2: STUDY DESTINATIONS                                                  */
/* -------------------------------------------------------------------------- */

function renderDestinations() {
  const el = document.getElementById("destinations-list");
  const q = document.getElementById("dest-search").value.trim().toLowerCase();
  const reg = document.getElementById("dest-region-filter").value;
  const rows = state.destinations.filter((d) => {
    if (reg !== "all" && d.region !== reg) return false;
    return !q || `${d.name} ${d.region} ${d.title} ${(d.subjects || []).join(" ")}`.toLowerCase().includes(q);
  });
  if (!rows.length) {
    el.innerHTML = `<div class="state-box"><h3>No matching destinations</h3><p>Try another region or click + Add Country.</p></div>`;
    return;
  }
  el.innerHTML = rows.map((d) => {
    const idx = state.destinations.findIndex((x) => x.id === d.id);
    const vis = d.visible !== false;
    return `
      <article class="item-card">
        <div class="item-thumb">${d.image ? `<img src="${esc(resolveSrc(d.image))}" alt="${esc(d.name)}" loading="lazy" onerror="this.remove()" />` : SVG.image}</div>
        <div class="item-body">
          <div class="item-title-row">
            <span class="item-title">${esc(d.name)}</span>
            <span class="pill pill-teal">${esc(d.region)}</span>
            <span class="pill ${vis ? "pill-live" : "pill-draft"}">${vis ? "Visible" : "Hidden"}</span>
          </div>
          <p class="item-desc">${esc(d.tagline || d.title)}</p>
          <div class="item-meta"><span>${(d.subjects || []).length} popular course areas</span></div>
        </div>
        <div class="item-actions">
          <button class="btn-icon" title="Move Up" data-ds="up" data-id="${esc(d.id)}" ${idx === 0 ? "disabled" : ""}>${SVG.up}</button>
          <button class="btn-icon" title="Move Down" data-ds="down" data-id="${esc(d.id)}" ${idx === state.destinations.length - 1 ? "disabled" : ""}>${SVG.down}</button>
          <button class="btn-icon" title="${vis ? "Hide" : "Show"}" data-ds="toggle" data-id="${esc(d.id)}">${vis ? SVG.eye : SVG.eyeOff}</button>
          <button class="btn-icon" title="Edit" data-ds="edit" data-id="${esc(d.id)}">${SVG.edit}</button>
          <button class="btn-icon danger" title="Delete" data-ds="del" data-id="${esc(d.id)}">${SVG.trash}</button>
        </div>
      </article>`;
  }).join("");
  el.querySelectorAll("[data-ds]").forEach((b) => b.addEventListener("click", () => handleDestAct(b.dataset.ds, b.dataset.id)));
}

async function handleDestAct(act, id) {
  const idx = state.destinations.findIndex((x) => x.id === id);
  if (idx === -1) return;
  const d = state.destinations[idx];
  try {
    if (act === "edit") return openDestEditor(d);
    if (act === "up" || act === "down") {
      const swap = act === "up" ? idx - 1 : idx + 1;
      if (swap < 0 || swap >= state.destinations.length) return;
      [state.destinations[idx], state.destinations[swap]] = [state.destinations[swap], state.destinations[idx]];
      state.destinations = reindex(state.destinations);
      if (state.mode === "supabase") await persistCollectionOrder("destinations", state.destinations);
    } else if (act === "toggle") {
      const upd = { ...d, visible: d.visible === false };
      if (state.mode === "supabase") await saveCollectionDoc("destinations", id, upd);
      state.destinations[idx] = upd;
    } else if (act === "del") {
      if (!(await askConfirm("Delete Destination", `Remove "${d.name}"?`))) return;
      if (state.mode === "supabase") await deleteCollectionDoc("destinations", id);
      state.destinations = reindex(state.destinations.filter((x) => x.id !== id));
    }
    persistDraftIfLocal(); setCounts(); renderDestinations(); renderDashboard();
    toast("Destinations updated.", "success");
  } catch (err) { console.error(err); toast(err.message, "error"); }
}

function openDestEditor(existing) {
  const d = existing || { name: "", region: "Europe", title: "", tagline: "", description: "", subjects: [], image: "", visible: true };
  openEditor(existing ? `Edit ${d.name}` : "Add Study Destination", `
    <div class="form-grid">
      <div class="field"><label for="ds-name">Country Name *</label><input id="ds-name" type="text" required value="${esc(d.name)}" placeholder="e.g. United Kingdom" /></div>
      <div class="field"><label for="ds-region">Region</label><select id="ds-region">${["Europe", "North America", "Oceania", "Asia", "Middle East"].map((r) => `<option ${d.region === r ? "selected" : ""}>${r}</option>`).join("")}</select></div>
      <div class="field full"><label for="ds-title">Page Headline</label><input id="ds-title" type="text" value="${esc(d.title)}" placeholder="e.g. Think Globally. Study in the UK." /></div>
      <div class="field full"><label for="ds-tagline">Short Tagline</label><input id="ds-tagline" type="text" value="${esc(d.tagline)}" /></div>
      <div class="field full"><label for="ds-desc">Overview Description</label><textarea id="ds-desc" rows="4">${esc(d.description)}</textarea></div>
      <div class="field full"><label for="ds-subjects">Popular Course Areas (one per line)</label><textarea id="ds-subjects" rows="4">${esc((d.subjects || []).join("\n"))}</textarea></div>
      <div class="field full"><label for="ds-image">Cover Image (URL or Upload, max 10 MB)</label><div class="upload-row"><input id="ds-image" type="text" style="flex:1;" value="${esc(d.image)}" /><label class="btn btn-secondary btn-sm upload-btn">${SVG.upload}<span>Upload</span><input id="ds-image-file" type="file" accept="image/*" /></label></div><div class="img-preview-box" hidden><img id="ds-image-preview" alt="Preview" /></div></div>
      <div class="field full"><label class="switch-row"><input id="ds-visible" class="switch" type="checkbox" ${d.visible !== false ? "checked" : ""} /><span>Show on Website</span></label></div>
    </div>`, async () => {
    const name = document.getElementById("ds-name").value.trim();
    if (!name) throw new Error("Country name is required.");
    const id = existing ? existing.id : slugId("dest", name);
    const payload = { id, name, region: document.getElementById("ds-region").value, title: document.getElementById("ds-title").value.trim(), tagline: document.getElementById("ds-tagline").value.trim(), description: document.getElementById("ds-desc").value.trim(), subjects: document.getElementById("ds-subjects").value.split("\n").map((s) => s.trim()).filter(Boolean), image: document.getElementById("ds-image").value.trim(), visible: document.getElementById("ds-visible").checked, order: existing ? existing.order : nextOrder(state.destinations) };
    if (state.mode === "supabase") await saveCollectionDoc("destinations", id, payload);
    if (existing) state.destinations[state.destinations.findIndex((x) => x.id === id)] = payload;
    else state.destinations.push(payload);
    renderDestinations();
    toast("Destination saved.", "success");
  });
  wireCloudinary("ds-image-file", "ds-image", "ds-image-preview");
}

document.getElementById("dest-search").addEventListener("input", renderDestinations);
document.getElementById("dest-region-filter").addEventListener("change", renderDestinations);
document.getElementById("btn-add-destination").addEventListener("click", () => openDestEditor(null));
document.getElementById("btn-export-destinations").addEventListener("click", () => { downloadJsonFile("destinations.json", state.destinations); toast("Exported destinations.json", "success"); });

/* -------------------------------------------------------------------------- */
/* TAB 3: TESTIMONIALS / VIDEO STORIES                                        */
/* -------------------------------------------------------------------------- */

function renderTestimonials() {
  const el = document.getElementById("testimonials-list");
  const q = document.getElementById("test-search").value.trim().toLowerCase();
  const rows = state.testimonials.filter((t) => !q || `${t.name} ${t.group} ${t.headline} ${JSON.stringify(t.facts || [])}`.toLowerCase().includes(q));
  if (!rows.length) {
    el.innerHTML = `<div class="state-box"><h3>No matching video stories</h3><p>Add a student success story to inspire future applicants.</p></div>`;
    return;
  }
  el.innerHTML = rows.map((t) => {
    const idx = state.testimonials.findIndex((x) => x.id === t.id);
    const vis = t.visible !== false;
    return `
      <article class="item-card">
        <div class="item-thumb">${t.poster ? `<img src="${esc(resolveSrc(t.poster))}" alt="${esc(t.name)}" loading="lazy" onerror="this.remove()" />` : SVG.video}</div>
        <div class="item-body">
          <div class="item-title-row">
            <span class="item-title">${esc(t.name)}</span>
            <span class="pill pill-teal">${esc(t.group || "Global")}</span>
            ${t.dur ? `<span class="pill pill-draft">${esc(t.dur)}</span>` : ""}
            <span class="pill ${vis ? "pill-live" : "pill-draft"}">${vis ? "Visible" : "Hidden"}</span>
          </div>
          <p class="item-desc">${esc(t.headline)}</p>
          <div class="item-meta"><span>${(t.facts || []).map((f) => `${esc(f[0])}: ${esc(f[1])}`).join(" · ")}</span></div>
        </div>
        <div class="item-actions">
          <button class="btn-icon" title="Move Up" data-ts="up" data-id="${esc(t.id)}" ${idx === 0 ? "disabled" : ""}>${SVG.up}</button>
          <button class="btn-icon" title="Move Down" data-ts="down" data-id="${esc(t.id)}" ${idx === state.testimonials.length - 1 ? "disabled" : ""}>${SVG.down}</button>
          <button class="btn-icon" title="${vis ? "Hide" : "Show"}" data-ts="toggle" data-id="${esc(t.id)}">${vis ? SVG.eye : SVG.eyeOff}</button>
          <button class="btn-icon" title="Edit" data-ts="edit" data-id="${esc(t.id)}">${SVG.edit}</button>
          <button class="btn-icon danger" title="Delete" data-ts="del" data-id="${esc(t.id)}">${SVG.trash}</button>
        </div>
      </article>`;
  }).join("");
  el.querySelectorAll("[data-ts]").forEach((b) => b.addEventListener("click", () => handleTestAct(b.dataset.ts, b.dataset.id)));
}

async function handleTestAct(act, id) {
  const idx = state.testimonials.findIndex((x) => x.id === id);
  if (idx === -1) return;
  const t = state.testimonials[idx];
  try {
    if (act === "edit") return openTestEditor(t);
    if (act === "up" || act === "down") {
      const swap = act === "up" ? idx - 1 : idx + 1;
      if (swap < 0 || swap >= state.testimonials.length) return;
      [state.testimonials[idx], state.testimonials[swap]] = [state.testimonials[swap], state.testimonials[idx]];
      state.testimonials = reindex(state.testimonials);
      if (state.mode === "supabase") await persistCollectionOrder("testimonials", state.testimonials);
    } else if (act === "toggle") {
      const upd = { ...t, visible: t.visible === false };
      if (state.mode === "supabase") await saveCollectionDoc("testimonials", id, upd);
      state.testimonials[idx] = upd;
    } else if (act === "del") {
      if (!(await askConfirm("Delete Story", `Delete "${t.name}"'s testimonial?`))) return;
      if (state.mode === "supabase") await deleteCollectionDoc("testimonials", id);
      state.testimonials = reindex(state.testimonials.filter((x) => x.id !== id));
    }
    persistDraftIfLocal(); setCounts(); renderTestimonials(); renderDashboard();
    toast("Video stories updated.", "success");
  } catch (err) { console.error(err); toast(err.message, "error"); }
}

function openTestEditor(existing) {
  const t = existing || { name: "", group: "UK", flag: "", headline: "", dur: "", orient: "landscape", src: "", poster: "", youtubeUrl: "", facts: [["Destination", ""], ["University", ""], ["Program", ""]], visible: true };
  openEditor(existing ? "Edit Video Story" : "Add Video Story", `
    <div class="form-grid">
      <div class="field"><label for="ts-name">Student Name *</label><input id="ts-name" type="text" required value="${esc(t.name)}" /></div>
      <div class="field"><label for="ts-group">Country Group</label><input id="ts-group" type="text" value="${esc(t.group)}" placeholder="e.g. UK, Australia, Canada" /></div>
      <div class="field"><label for="ts-dur">Video Duration</label><input id="ts-dur" type="text" value="${esc(t.dur)}" placeholder="e.g. 1:15" /></div>
      <div class="field"><label for="ts-orient">Video Shape</label><select id="ts-orient"><option value="landscape" ${t.orient === "landscape" ? "selected" : ""}>Landscape (16:9)</option><option value="portrait" ${t.orient === "portrait" ? "selected" : ""}>Portrait (9:16)</option></select></div>
      <div class="field full"><label for="ts-headline">Student Story Summary</label><textarea id="ts-headline" rows="3">${esc(t.headline)}</textarea></div>
      <div class="field full"><label for="ts-src">Video File Path or MP4 URL (do NOT upload video to Cloudinary)</label><input id="ts-src" type="text" value="${esc(t.src)}" placeholder="testimonials/videos/name.mp4" /></div>
      <div class="field full"><label for="ts-yt">YouTube Link (Optional)</label><input id="ts-yt" type="text" value="${esc(t.youtubeUrl || "")}" placeholder="https://youtube.com/watch?v=..." /></div>
      <div class="field full"><label for="ts-poster">Thumbnail Image (URL or Upload Image, max 10 MB)</label><div class="upload-row"><input id="ts-poster" type="text" style="flex:1;" value="${esc(t.poster || "")}" /><label class="btn btn-secondary btn-sm upload-btn">${SVG.upload}<span>Upload</span><input id="ts-poster-file" type="file" accept="image/*" /></label></div><div class="img-preview-box" hidden><img id="ts-poster-preview" alt="Thumbnail preview" /></div></div>
      <div class="field full"><label for="ts-facts">Key Facts (one per line, format: Label: Value)</label><textarea id="ts-facts" rows="3">${esc((t.facts || []).map((f) => `${f[0]}: ${f[1]}`).join("\n"))}</textarea></div>
      <div class="field full"><label class="switch-row"><input id="ts-visible" class="switch" type="checkbox" ${t.visible !== false ? "checked" : ""} /><span>Show on Website</span></label></div>
    </div>`, async () => {
    const name = document.getElementById("ts-name").value.trim();
    if (!name) throw new Error("Student name is required.");
    const facts = document.getElementById("ts-facts").value.split("\n").map((line) => {
      const idx = line.indexOf(":");
      if (idx === -1) return null;
      return [line.slice(0, idx).trim(), line.slice(idx + 1).trim()];
    }).filter((x) => x && x[0] && x[1]);
    const id = existing ? existing.id : slugId("story", name);
    const payload = { id, name, group: document.getElementById("ts-group").value.trim() || "Global", flag: t.flag || "", headline: document.getElementById("ts-headline").value.trim(), dur: document.getElementById("ts-dur").value.trim(), orient: document.getElementById("ts-orient").value, src: document.getElementById("ts-src").value.trim(), poster: document.getElementById("ts-poster").value.trim(), youtubeUrl: document.getElementById("ts-yt").value.trim(), facts, visible: document.getElementById("ts-visible").checked, order: existing ? existing.order : nextOrder(state.testimonials) };
    if (state.mode === "supabase") await saveCollectionDoc("testimonials", id, payload);
    if (existing) state.testimonials[state.testimonials.findIndex((x) => x.id === id)] = payload;
    else state.testimonials.push(payload);
    renderTestimonials();
    toast("Video story saved.", "success");
  });
  wireCloudinary("ts-poster-file", "ts-poster", "ts-poster-preview");
}

document.getElementById("test-search").addEventListener("input", renderTestimonials);
document.getElementById("btn-add-testimonial").addEventListener("click", () => openTestEditor(null));
document.getElementById("btn-export-testimonials").addEventListener("click", () => { downloadJsonFile("testimonials.json", state.testimonials); toast("Exported testimonials.json", "success"); });

/* -------------------------------------------------------------------------- */
/* TAB 4: RESOURCES (GUIDES & FAQS)                                           */
/* -------------------------------------------------------------------------- */

document.querySelectorAll("[data-restab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.resTab = btn.dataset.restab;
    document.querySelectorAll("[data-restab]").forEach((b) => b.classList.toggle("active", b.dataset.restab === state.resTab));
    document.getElementById("guides-subpanel").hidden = state.resTab !== "guides";
    document.getElementById("faqs-subpanel").hidden = state.resTab !== "faqs";
    document.getElementById("btn-add-guide-or-faq").textContent = state.resTab === "guides" ? "+ Add Guide" : "+ Add FAQ";
  });
});

function renderResources() {
  const gEl = document.getElementById("guides-list");
  gEl.innerHTML = state.guides.map((g) => {
    const vis = g.visible !== false;
    return `
      <article class="item-card no-thumb">
        <div class="item-body">
          <div class="item-title-row"><span class="item-title">${esc(g.title)}</span><span class="pill pill-teal">${esc(g.category)}</span><span class="pill ${vis ? "pill-live" : "pill-draft"}">${vis ? "Visible" : "Hidden"}</span></div>
          <p class="item-desc">${esc(g.summary)}</p>
        </div>
        <div class="item-actions">
          <button class="btn-icon" data-gact="toggle" data-id="${esc(g.id)}">${vis ? SVG.eye : SVG.eyeOff}</button>
          <button class="btn-icon" data-gact="edit" data-id="${esc(g.id)}">${SVG.edit}</button>
          <button class="btn-icon danger" data-gact="del" data-id="${esc(g.id)}">${SVG.trash}</button>
        </div>
      </article>`;
  }).join("") || `<div class="state-box"><h3>No guides yet</h3></div>`;

  gEl.querySelectorAll("[data-gact]").forEach((b) => b.addEventListener("click", async () => {
    const idx = state.guides.findIndex((x) => x.id === b.dataset.id);
    if (idx === -1) return;
    if (b.dataset.gact === "edit") return openGuideEditor(state.guides[idx]);
    if (b.dataset.gact === "toggle") {
      const upd = { ...state.guides[idx], visible: state.guides[idx].visible === false };
      if (state.mode === "supabase") await saveCollectionDoc("guides", upd.id, upd);
      state.guides[idx] = upd;
    } else if (b.dataset.gact === "del") {
      if (!(await askConfirm("Delete Guide", `Delete "${state.guides[idx].title}"?`))) return;
      if (state.mode === "supabase") await deleteCollectionDoc("guides", b.dataset.id);
      state.guides = reindex(state.guides.filter((x) => x.id !== b.dataset.id));
    }
    persistDraftIfLocal(); setCounts(); renderResources(); renderDashboard();
  }));

  const fEl = document.getElementById("faqs-list");
  fEl.innerHTML = state.faqs.map((f) => {
    const vis = f.visible !== false;
    return `
      <article class="item-card no-thumb">
        <div class="item-body">
          <div class="item-title-row"><span class="item-title">${esc(f.question)}</span><span class="pill pill-teal">${esc(f.page)}</span><span class="pill ${vis ? "pill-live" : "pill-draft"}">${vis ? "Visible" : "Hidden"}</span></div>
          <p class="item-desc">${esc(f.answer)}</p>
        </div>
        <div class="item-actions">
          <button class="btn-icon" data-fact="toggle" data-id="${esc(f.id)}">${vis ? SVG.eye : SVG.eyeOff}</button>
          <button class="btn-icon" data-fact="edit" data-id="${esc(f.id)}">${SVG.edit}</button>
          <button class="btn-icon danger" data-fact="del" data-id="${esc(f.id)}">${SVG.trash}</button>
        </div>
      </article>`;
  }).join("") || `<div class="state-box"><h3>No FAQs yet</h3></div>`;

  fEl.querySelectorAll("[data-fact]").forEach((b) => b.addEventListener("click", async () => {
    const idx = state.faqs.findIndex((x) => x.id === b.dataset.id);
    if (idx === -1) return;
    if (b.dataset.fact === "edit") return openFaqEditor(state.faqs[idx]);
    if (b.dataset.fact === "toggle") {
      const upd = { ...state.faqs[idx], visible: state.faqs[idx].visible === false };
      if (state.mode === "supabase") await saveCollectionDoc("faqs", upd.id, upd);
      state.faqs[idx] = upd;
    } else if (b.dataset.fact === "del") {
      if (!(await askConfirm("Delete FAQ", "Delete this question?"))) return;
      if (state.mode === "supabase") await deleteCollectionDoc("faqs", b.dataset.id);
      state.faqs = reindex(state.faqs.filter((x) => x.id !== b.dataset.id));
    }
    persistDraftIfLocal(); setCounts(); renderResources(); renderDashboard();
  }));
}

function openGuideEditor(existing) {
  const g = existing || { title: "", category: "Planning", summary: "", linkUrl: "contact/index.html", readTime: "5 min read", visible: true };
  openEditor(existing ? "Edit Study Guide" : "Add Study Guide", `
    <div class="form-grid">
      <div class="field full"><label for="gd-title">Title *</label><input id="gd-title" type="text" required value="${esc(g.title)}" /></div>
      <div class="field"><label for="gd-cat">Category</label><input id="gd-cat" type="text" value="${esc(g.category)}" /></div>
      <div class="field"><label for="gd-time">Read Time</label><input id="gd-time" type="text" value="${esc(g.readTime)}" /></div>
      <div class="field full"><label for="gd-sum">Summary</label><textarea id="gd-sum" rows="3">${esc(g.summary)}</textarea></div>
      <div class="field full"><label for="gd-url">Link URL</label><input id="gd-url" type="text" value="${esc(g.linkUrl)}" /></div>
      <div class="field full"><label class="switch-row"><input id="gd-vis" class="switch" type="checkbox" ${g.visible !== false ? "checked" : ""} /><span>Show on Website</span></label></div>
    </div>`, async () => {
    const title = document.getElementById("gd-title").value.trim();
    if (!title) throw new Error("Title is required.");
    const id = existing ? existing.id : slugId("guide", title);
    const payload = { id, title, category: document.getElementById("gd-cat").value.trim(), readTime: document.getElementById("gd-time").value.trim(), summary: document.getElementById("gd-sum").value.trim(), linkUrl: document.getElementById("gd-url").value.trim(), visible: document.getElementById("gd-vis").checked, order: existing ? existing.order : nextOrder(state.guides) };
    if (state.mode === "supabase") await saveCollectionDoc("guides", id, payload);
    if (existing) state.guides[state.guides.findIndex((x) => x.id === id)] = payload;
    else state.guides.push(payload);
    renderResources(); toast("Guide saved.", "success");
  });
}

function openFaqEditor(existing) {
  const f = existing || { page: "both", question: "", answer: "", visible: true };
  openEditor(existing ? "Edit FAQ" : "Add FAQ", `
    <div class="form-grid">
      <div class="field full"><label for="fq-q">Question *</label><input id="fq-q" type="text" required value="${esc(f.question)}" /></div>
      <div class="field full"><label for="fq-a">Answer *</label><textarea id="fq-a" rows="4" required>${esc(f.answer)}</textarea></div>
      <div class="field"><label for="fq-page">Show On Page</label><select id="fq-page"><option value="both" ${f.page === "both" ? "selected" : ""}>Resources &amp; Student Services</option><option value="resources" ${f.page === "resources" ? "selected" : ""}>Resources Only</option><option value="student-services" ${f.page === "student-services" ? "selected" : ""}>Student Services Only</option></select></div>
      <div class="field" style="justify-content:center;"><label class="switch-row" style="margin-top:18px;"><input id="fq-vis" class="switch" type="checkbox" ${f.visible !== false ? "checked" : ""} /><span>Show on Website</span></label></div>
    </div>`, async () => {
    const question = document.getElementById("fq-q").value.trim();
    const answer = document.getElementById("fq-a").value.trim();
    if (!question || !answer) throw new Error("Question and answer are required.");
    const id = existing ? existing.id : slugId("faq", question);
    const payload = { id, page: document.getElementById("fq-page").value, question, answer, visible: document.getElementById("fq-vis").checked, order: existing ? existing.order : nextOrder(state.faqs) };
    if (state.mode === "supabase") await saveCollectionDoc("faqs", id, payload);
    if (existing) state.faqs[state.faqs.findIndex((x) => x.id === id)] = payload;
    else state.faqs.push(payload);
    renderResources(); toast("FAQ saved.", "success");
  });
}

document.getElementById("btn-add-guide-or-faq").addEventListener("click", () => state.resTab === "guides" ? openGuideEditor(null) : openFaqEditor(null));
document.getElementById("btn-export-resources").addEventListener("click", () => { downloadJsonFile("resources.json", { guides: state.guides, faqs: state.faqs }); toast("Exported resources.json", "success"); });

/* -------------------------------------------------------------------------- */
/* TAB 5: SERVICES & TEAM                                                     */
/* -------------------------------------------------------------------------- */

document.querySelectorAll("[data-subtab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.svcTab = btn.dataset.subtab;
    document.querySelectorAll("[data-subtab]").forEach((b) => b.classList.toggle("active", b.dataset.subtab === state.svcTab));
    document.getElementById("services-subpanel").hidden = state.svcTab === "team";
    document.getElementById("team-subpanel").hidden = state.svcTab !== "team";
    document.getElementById("btn-add-service-or-team").textContent = state.svcTab === "team" ? "+ Add Team Member" : "+ Add Service";
    renderServicesAndTeam();
  });
});

function renderServicesAndTeam() {
  const cat = state.svcTab === "services-institutional" ? "institutional" : "student";
  const sEl = document.getElementById("services-list");
  const filtered = state.services.filter((s) => s.category === cat);
  sEl.innerHTML = filtered.map((s) => {
    const vis = s.visible !== false;
    return `
      <article class="item-card no-thumb">
        <div class="item-body">
          <div class="item-title-row"><span class="item-title">${esc(s.title)}</span><span class="pill ${vis ? "pill-live" : "pill-draft"}">${vis ? "Visible" : "Hidden"}</span></div>
          <p class="item-desc">${esc(s.summary)}</p>
        </div>
        <div class="item-actions">
          <button class="btn-icon" data-sv="toggle" data-id="${esc(s.id)}">${vis ? SVG.eye : SVG.eyeOff}</button>
          <button class="btn-icon" data-sv="edit" data-id="${esc(s.id)}">${SVG.edit}</button>
          <button class="btn-icon danger" data-sv="del" data-id="${esc(s.id)}">${SVG.trash}</button>
        </div>
      </article>`;
  }).join("") || `<div class="state-box"><h3>No services in this category</h3></div>`;

  sEl.querySelectorAll("[data-sv]").forEach((b) => b.addEventListener("click", async () => {
    const idx = state.services.findIndex((x) => x.id === b.dataset.id);
    if (idx === -1) return;
    if (b.dataset.sv === "edit") return openServiceEditor(state.services[idx]);
    if (b.dataset.sv === "toggle") {
      const upd = { ...state.services[idx], visible: state.services[idx].visible === false };
      if (state.mode === "supabase") await saveCollectionDoc("services", upd.id, upd);
      state.services[idx] = upd;
    } else if (b.dataset.sv === "del") {
      if (!(await askConfirm("Delete Service", `Delete "${state.services[idx].title}"?`))) return;
      if (state.mode === "supabase") await deleteCollectionDoc("services", b.dataset.id);
      state.services = state.services.filter((x) => x.id !== b.dataset.id);
    }
    persistDraftIfLocal(); setCounts(); renderServicesAndTeam(); renderDashboard();
  }));

  const tEl = document.getElementById("team-list");
  tEl.innerHTML = state.team.map((m) => {
    const vis = m.visible !== false;
    return `
      <article class="item-card">
        <div class="item-thumb">${m.photoUrl ? `<img src="${esc(resolveSrc(m.photoUrl))}" alt="${esc(m.name)}" loading="lazy" onerror="this.remove()" />` : SVG.image}</div>
        <div class="item-body">
          <div class="item-title-row"><span class="item-title">${esc(m.name)}</span><span class="pill pill-teal">${esc(m.role)}</span><span class="pill ${vis ? "pill-live" : "pill-draft"}">${vis ? "Visible" : "Hidden"}</span></div>
          <p class="item-desc">${esc(m.bio)}</p>
        </div>
        <div class="item-actions">
          <button class="btn-icon" data-tm="toggle" data-id="${esc(m.id)}">${vis ? SVG.eye : SVG.eyeOff}</button>
          <button class="btn-icon" data-tm="edit" data-id="${esc(m.id)}">${SVG.edit}</button>
          <button class="btn-icon danger" data-tm="del" data-id="${esc(m.id)}">${SVG.trash}</button>
        </div>
      </article>`;
  }).join("") || `<div class="state-box"><h3>No team members yet</h3></div>`;

  tEl.querySelectorAll("[data-tm]").forEach((b) => b.addEventListener("click", async () => {
    const idx = state.team.findIndex((x) => x.id === b.dataset.id);
    if (idx === -1) return;
    if (b.dataset.tm === "edit") return openTeamEditor(state.team[idx]);
    if (b.dataset.tm === "toggle") {
      const upd = { ...state.team[idx], visible: state.team[idx].visible === false };
      if (state.mode === "supabase") await saveCollectionDoc("team", upd.id, upd);
      state.team[idx] = upd;
    } else if (b.dataset.tm === "del") {
      if (!(await askConfirm("Delete Team Member", `Delete "${state.team[idx].name}"?`))) return;
      if (state.mode === "supabase") await deleteCollectionDoc("team", b.dataset.id);
      state.team = state.team.filter((x) => x.id !== b.dataset.id);
    }
    persistDraftIfLocal(); setCounts(); renderServicesAndTeam(); renderDashboard();
  }));
}

function openServiceEditor(existing) {
  const defaultCat = state.svcTab === "services-institutional" ? "institutional" : "student";
  const s = existing || { category: defaultCat, title: "", summary: "", features: [], icon: "globe", visible: true };
  openEditor(existing ? "Edit Service" : "Add Service", `
    <div class="form-grid">
      <div class="field full"><label for="sv-title">Title *</label><input id="sv-title" type="text" required value="${esc(s.title)}" /></div>
      <div class="field"><label for="sv-cat">Category</label><select id="sv-cat"><option value="student" ${s.category === "student" ? "selected" : ""}>Student Service</option><option value="institutional" ${s.category === "institutional" ? "selected" : ""}>Institutional Service</option></select></div>
      <div class="field" style="justify-content:center;"><label class="switch-row" style="margin-top:18px;"><input id="sv-vis" class="switch" type="checkbox" ${s.visible !== false ? "checked" : ""} /><span>Show on Website</span></label></div>
      <div class="field full"><label for="sv-sum">Summary</label><textarea id="sv-sum" rows="3">${esc(s.summary)}</textarea></div>
      <div class="field full"><label for="sv-feat">Highlights (one per line)</label><textarea id="sv-feat" rows="3">${esc((s.features || []).join("\n"))}</textarea></div>
    </div>`, async () => {
    const title = document.getElementById("sv-title").value.trim();
    if (!title) throw new Error("Title is required.");
    const id = existing ? existing.id : slugId("svc", title);
    const payload = { id, category: document.getElementById("sv-cat").value, title, summary: document.getElementById("sv-sum").value.trim(), features: document.getElementById("sv-feat").value.split("\n").map((f) => f.trim()).filter(Boolean), icon: s.icon || "globe", visible: document.getElementById("sv-vis").checked, order: existing ? existing.order : nextOrder(state.services) };
    if (state.mode === "supabase") await saveCollectionDoc("services", id, payload);
    if (existing) state.services[state.services.findIndex((x) => x.id === id)] = payload;
    else state.services.push(payload);
    renderServicesAndTeam(); toast("Service saved.", "success");
  });
}

function openTeamEditor(existing) {
  const m = existing || { name: "", role: "", qualification: "", bio: "", photoUrl: "", visible: true };
  openEditor(existing ? "Edit Team Member" : "Add Team Member", `
    <div class="form-grid">
      <div class="field"><label for="tm-name">Full Name *</label><input id="tm-name" type="text" required value="${esc(m.name)}" /></div>
      <div class="field"><label for="tm-role">Role *</label><input id="tm-role" type="text" required value="${esc(m.role)}" /></div>
      <div class="field full"><label for="tm-qual">Qualification</label><input id="tm-qual" type="text" value="${esc(m.qualification || "")}" /></div>
      <div class="field full"><label for="tm-bio">Bio</label><textarea id="tm-bio" rows="3">${esc(m.bio || "")}</textarea></div>
      <div class="field full"><label for="tm-photo">Photo (URL or Upload Image, max 10 MB)</label><div class="upload-row"><input id="tm-photo" type="text" style="flex:1;" value="${esc(m.photoUrl || "")}" /><label class="btn btn-secondary btn-sm upload-btn">${SVG.upload}<span>Upload</span><input id="tm-photo-file" type="file" accept="image/*" /></label></div><div class="img-preview-box" hidden><img id="tm-photo-preview" alt="Preview" /></div></div>
      <div class="field full"><label class="switch-row"><input id="tm-vis" class="switch" type="checkbox" ${m.visible !== false ? "checked" : ""} /><span>Show on Website</span></label></div>
    </div>`, async () => {
    const name = document.getElementById("tm-name").value.trim();
    const role = document.getElementById("tm-role").value.trim();
    if (!name || !role) throw new Error("Name and role are required.");
    const id = existing ? existing.id : slugId("team", name);
    const payload = { id, name, role, qualification: document.getElementById("tm-qual").value.trim(), bio: document.getElementById("tm-bio").value.trim(), photoUrl: document.getElementById("tm-photo").value.trim(), visible: document.getElementById("tm-vis").checked, order: existing ? existing.order : nextOrder(state.team) };
    if (state.mode === "supabase") await saveCollectionDoc("team", id, payload);
    if (existing) state.team[state.team.findIndex((x) => x.id === id)] = payload;
    else state.team.push(payload);
    renderServicesAndTeam(); toast("Team member saved.", "success");
  });
  wireCloudinary("tm-photo-file", "tm-photo", "tm-photo-preview");
}

document.getElementById("btn-add-service-or-team").addEventListener("click", () => state.svcTab === "team" ? openTeamEditor(null) : openServiceEditor(null));
document.getElementById("btn-export-services").addEventListener("click", () => { downloadJsonFile("services-team.json", { services: state.services, team: state.team }); toast("Exported services-team.json", "success"); });

/* -------------------------------------------------------------------------- */
/* TAB 6: HERO & MEDIA                                                        */
/* -------------------------------------------------------------------------- */

const KIND_LABELS = { "image": "Image", "video-local": "Local MP4", "video-cdn": "Mixkit / CDN", "video-youtube": "YouTube" };
function renderMedia() {
  const grid = document.getElementById("media-grid");
  const sec = document.getElementById("media-section-filter").value;
  const rows = state.media.filter((m) => sec === "all" || m.section === sec);
  grid.innerHTML = rows.map((m) => {
    const vis = m.visible !== false;
    const prev = m.kind === "image" ? resolveSrc(m.src) : resolveSrc(m.poster);
    return `
      <article class="media-card">
        <div class="media-preview">${prev ? `<img src="${esc(prev)}" alt="${esc(m.alt || m.title)}" loading="lazy" onerror="this.remove()" />` : (m.kind === "image" ? SVG.image : SVG.video)}<span class="media-kind-badge">${esc(KIND_LABELS[m.kind] || m.kind)}</span></div>
        <div class="media-card-body">
          <div class="item-title-row"><span class="media-card-title">${esc(m.title)}</span><span class="pill ${vis ? "pill-live" : "pill-draft"}">${vis ? "Visible" : "Hidden"}</span></div>
          <p class="item-desc" style="margin:0;">${esc(m.caption || "")}</p>
          <div class="media-card-src">${esc(m.src || m.youtubeUrl || m.fallbackUrl || "")}</div>
        </div>
        <div class="media-card-foot">
          <span class="field-hint">${esc(m.section)}</span>
          <div style="display:flex;gap:5px;">
            <button class="btn-icon" data-md="toggle" data-id="${esc(m.id)}">${vis ? SVG.eye : SVG.eyeOff}</button>
            <button class="btn-icon" data-md="edit" data-id="${esc(m.id)}">${SVG.edit}</button>
            <button class="btn-icon danger" data-md="del" data-id="${esc(m.id)}">${SVG.trash}</button>
          </div>
        </div>
      </article>`;
  }).join("") || `<div class="state-box" style="grid-column:1/-1;"><h3>No media items</h3></div>`;
  grid.querySelectorAll("[data-md]").forEach((b) => b.addEventListener("click", async () => {
    const idx = state.media.findIndex((x) => x.id === b.dataset.id);
    if (idx === -1) return;
    if (b.dataset.md === "edit") return openMediaEditor(state.media[idx]);
    if (b.dataset.md === "toggle") {
      const upd = { ...state.media[idx], visible: state.media[idx].visible === false };
      if (state.mode === "supabase") await saveCollectionDoc("hero_media", upd.id, upd);
      state.media[idx] = upd;
    } else if (b.dataset.md === "del") {
      if (!(await askConfirm("Delete Media", `Delete "${state.media[idx].title}"?`))) return;
      if (state.mode === "supabase") await deleteCollectionDoc("hero_media", b.dataset.id);
      state.media = reindex(state.media.filter((x) => x.id !== b.dataset.id));
    }
    persistDraftIfLocal(); setCounts(); renderMedia();
  }));
}

function openMediaEditor(existing) {
  const m = existing || { section: "gallery", kind: "image", title: "", caption: "", alt: "", src: "", poster: "", fallbackUrl: "", youtubeUrl: "", visible: true };
  openEditor(existing ? "Edit Media Item" : "Add Media Item", `
    <div class="form-grid">
      <div class="field full"><label for="md-title">Title *</label><input id="md-title" type="text" required value="${esc(m.title)}" /></div>
      <div class="field"><label for="md-sec">Section</label><select id="md-sec"><option value="hero" ${m.section === "hero" ? "selected" : ""}>Hero Backdrop</option><option value="gallery" ${m.section === "gallery" ? "selected" : ""}>Gallery &amp; Stories</option></select></div>
      <div class="field"><label for="md-kind">Type</label><select id="md-kind"><option value="image" ${m.kind === "image" ? "selected" : ""}>Image (Upload / Local / URL)</option><option value="video-local" ${m.kind === "video-local" ? "selected" : ""}>Local MP4</option><option value="video-cdn" ${m.kind === "video-cdn" ? "selected" : ""}>Mixkit / CDN MP4</option><option value="video-youtube" ${m.kind === "video-youtube" ? "selected" : ""}>YouTube Link</option></select></div>
      <div class="field full"><label for="md-src">Source URL or Path (Upload IMAGES only, max 10 MB)</label><div class="upload-row"><input id="md-src" type="text" style="flex:1;" value="${esc(m.src)}" /><label class="btn btn-secondary btn-sm upload-btn">${SVG.upload}<span>Upload</span><input id="md-src-file" type="file" accept="image/*" /></label></div><div class="img-preview-box" hidden><img id="md-src-preview" alt="Preview" /></div></div>
      <div class="field"><label for="md-poster">Poster Image URL</label><input id="md-poster" type="text" value="${esc(m.poster || "")}" /></div>
      <div class="field"><label for="md-yt">YouTube URL</label><input id="md-yt" type="text" value="${esc(m.youtubeUrl || "")}" /></div>
      <div class="field full"><label for="md-cap">Caption</label><input id="md-cap" type="text" value="${esc(m.caption || "")}" /></div>
      <div class="field full"><label for="md-alt">Alt Text</label><input id="md-alt" type="text" value="${esc(m.alt || "")}" /></div>
      <div class="field full"><label class="switch-row"><input id="md-vis" class="switch" type="checkbox" ${m.visible !== false ? "checked" : ""} /><span>Show on Website</span></label></div>
    </div>`, async () => {
    const title = document.getElementById("md-title").value.trim();
    if (!title) throw new Error("Title is required.");
    const id = existing ? existing.id : slugId("media", title);
    const payload = { id, section: document.getElementById("md-sec").value, kind: document.getElementById("md-kind").value, title, caption: document.getElementById("md-cap").value.trim(), alt: document.getElementById("md-alt").value.trim(), src: document.getElementById("md-src").value.trim(), poster: document.getElementById("md-poster").value.trim(), fallbackUrl: m.fallbackUrl || "", youtubeUrl: document.getElementById("md-yt").value.trim(), visible: document.getElementById("md-vis").checked, order: existing ? existing.order : nextOrder(state.media) };
    if (state.mode === "supabase") await saveCollectionDoc("hero_media", id, payload);
    if (existing) state.media[state.media.findIndex((x) => x.id === id)] = payload;
    else state.media.push(payload);
    renderMedia(); toast("Media item saved.", "success");
  });
  wireCloudinary("md-src-file", "md-src", "md-src-preview");
}

document.getElementById("media-section-filter").addEventListener("change", renderMedia);
document.getElementById("btn-add-media").addEventListener("click", () => openMediaEditor(null));
document.getElementById("btn-export-media").addEventListener("click", () => { downloadJsonFile("hero-media.json", state.media); toast("Exported hero-media.json", "success"); });

/* -------------------------------------------------------------------------- */
/* TAB 7: BANNER & SITE INFO                                                  */
/* -------------------------------------------------------------------------- */

function updateBannerPreview() {
  const p = document.getElementById("banner-preview");
  const on = document.getElementById("banner-enabled").checked;
  const badge = document.getElementById("banner-badge").value.trim();
  const msg = document.getElementById("banner-message").value.trim();
  const cta = document.getElementById("banner-cta-text").value.trim();
  p.classList.toggle("off", !on);
  p.innerHTML = on
    ? `${badge ? `<span class="bp-badge">${esc(badge)}</span>` : ""}<span>${esc(msg || "Enter your banner message")}</span>${cta ? `<span class="bp-cta">${esc(cta)}</span>` : ""}`
    : "Announcement banner is turned OFF.";
}

function populateSiteForm() {
  const s = state.siteContent || {};
  const b = s.banner || {}, h = s.hero || {}, a = s.about || {}, c = s.contact || {}, soc = s.socialLinks || {};
  document.getElementById("banner-enabled").checked = Boolean(b.enabled);
  document.getElementById("banner-badge").value = b.badge || "";
  document.getElementById("banner-message").value = b.message || "";
  document.getElementById("banner-cta-text").value = b.ctaText || "";
  document.getElementById("banner-cta-url").value = b.ctaUrl || "";
  document.getElementById("hero-headline").value = h.headline || "";
  document.getElementById("hero-subtitle").value = h.subtitle || "";
  document.getElementById("hero-cta-text").value = h.primaryCtaText || "";
  document.getElementById("hero-cta-url").value = h.primaryCtaUrl || "";
  document.getElementById("about-headline").value = a.headline || "";
  document.getElementById("about-tagline").value = a.tagline || "";
  document.getElementById("about-paragraphs").value = Array.isArray(a.paragraphs) ? a.paragraphs.join("\n\n") : "";
  document.getElementById("about-vision").value = a.vision || "";
  document.getElementById("about-mission").value = a.mission || "";
  document.getElementById("contact-phone").value = c.primaryPhone || "";
  document.getElementById("contact-whatsapp").value = c.whatsappNumber || "";
  document.getElementById("contact-email").value = c.primaryEmail || "";
  document.getElementById("contact-email-2").value = c.secondaryEmail || "";
  document.getElementById("contact-address").value = c.officeAddress || "";
  document.getElementById("contact-hours").value = c.officeHours || "";
  document.getElementById("contact-notes").value = c.placeholderNotes || "";
  document.getElementById("soc-instagram").value = soc.instagram || "";
  document.getElementById("soc-linkedin").value = soc.linkedin || "";
  document.getElementById("soc-facebook").value = soc.facebook || "";
  document.getElementById("soc-youtube").value = soc.youtube || "";
  document.getElementById("flag-secondary-email").hidden = c.secondaryEmailVerified === true;
  document.getElementById("flag-office-hours").hidden = c.officeHoursVerified === true;
  updateBannerPreview();
}

function collectSiteForm() {
  return {
    banner: {
      enabled: document.getElementById("banner-enabled").checked,
      badge: document.getElementById("banner-badge").value.trim(),
      message: document.getElementById("banner-message").value.trim(),
      ctaText: document.getElementById("banner-cta-text").value.trim(),
      ctaUrl: document.getElementById("banner-cta-url").value.trim()
    },
    hero: {
      headline: document.getElementById("hero-headline").value.trim(),
      subtitle: document.getElementById("hero-subtitle").value.trim(),
      primaryCtaText: document.getElementById("hero-cta-text").value.trim(),
      primaryCtaUrl: document.getElementById("hero-cta-url").value.trim()
    },
    about: {
      headline: document.getElementById("about-headline").value.trim(),
      tagline: document.getElementById("about-tagline").value.trim(),
      paragraphs: document.getElementById("about-paragraphs").value.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
      vision: document.getElementById("about-vision").value.trim(),
      mission: document.getElementById("about-mission").value.trim()
    },
    contact: {
      primaryPhone: document.getElementById("contact-phone").value.trim(),
      whatsappNumber: document.getElementById("contact-whatsapp").value.trim(),
      primaryEmail: document.getElementById("contact-email").value.trim(),
      secondaryEmail: document.getElementById("contact-email-2").value.trim(),
      secondaryEmailVerified: state.siteContent?.contact?.secondaryEmailVerified ?? false,
      officeAddress: document.getElementById("contact-address").value.trim(),
      officeHours: document.getElementById("contact-hours").value.trim(),
      officeHoursVerified: state.siteContent?.contact?.officeHoursVerified ?? false,
      placeholderNotes: document.getElementById("contact-notes").value.trim()
    },
    socialLinks: {
      instagram: document.getElementById("soc-instagram").value.trim(),
      linkedin: document.getElementById("soc-linkedin").value.trim(),
      facebook: document.getElementById("soc-facebook").value.trim(),
      youtube: document.getElementById("soc-youtube").value.trim()
    }
  };
}

["banner-enabled", "banner-badge", "banner-message", "banner-cta-text"].forEach((id) => {
  document.getElementById(id).addEventListener("input", updateBannerPreview);
  document.getElementById(id).addEventListener("change", updateBannerPreview);
});
document.getElementById("btn-save-site").addEventListener("click", async () => {
  try {
    const payload = collectSiteForm();
    if (state.mode === "supabase") await saveSiteContentDoc(payload);
    state.siteContent = payload;
    persistDraftIfLocal();
    renderDashboard();
    toast(state.mode === "supabase" ? "Site info saved live!" : "Site info saved to local draft.", "success");
  } catch (err) { console.error(err); toast(err.message, "error"); }
});
document.getElementById("btn-export-site").addEventListener("click", () => {
  state.siteContent = collectSiteForm();
  downloadJsonFile("site-content.json", state.siteContent);
  toast("Exported site-content.json", "success");
});

/* -------------------------------------------------------------------------- */
/* TAB 8: STUDENT ENQUIRIES INBOX                                             */
/* -------------------------------------------------------------------------- */

function renderEnquiries() {
  const el = document.getElementById("enquiries-list");
  const q = document.getElementById("enq-search").value.trim().toLowerCase();
  const st = document.getElementById("enq-status-filter").value;
  const rows = state.enquiries.filter((e) => {
    if (st !== "all" && (e.status || "new") !== st) return false;
    return !q || `${e.name} ${e.email} ${e.phone} ${e.country} ${e.message}`.toLowerCase().includes(q);
  });
  if (!rows.length) {
    const emptyTitle = state.enquiries.length ? "No matching enquiries" : "No enquiries yet";
    const emptyBody = state.enquiries.length
      ? "Try clearing your search or status filter."
      : "New submissions from your website contact forms appear here automatically from live Supabase.";
    el.innerHTML = `<div class="state-box"><h3>${emptyTitle}</h3><p>${emptyBody}</p></div>`;
    return;
  }
  el.innerHTML = rows.map((e) => {
    const status = e.status || "new";
    const ph = cleanPhone(e.phone);
    const wa = ph ? `https://wa.me/${ph.replace(/^\+/, "")}` : "";
    const dateStr = e.createdAt ? new Date(e.createdAt).toLocaleString() : "";
    return `
      <article class="enq-card">
        <div class="enq-top">
          <div>
            <div class="item-title-row">
              <span class="item-title">${esc(e.name)}</span>
              <span class="pill pill-${esc(status)}">${esc(status.charAt(0).toUpperCase() + status.slice(1))}</span>
              ${e.country ? `<span class="pill pill-teal">${esc(e.country)}</span>` : ""}
            </div>
            <div class="item-meta">
              ${e.phone ? `<span>${esc(e.phone)}</span>` : ""}
              ${e.email ? `<span>${esc(e.email)}</span>` : ""}
              ${e.sourcePage ? `<span>From: ${esc(e.sourcePage)}</span>` : ""}
              ${dateStr ? `<span>${esc(dateStr)}</span>` : ""}
            </div>
          </div>
          <div class="enq-actions">
            ${ph ? `<a class="btn btn-secondary btn-sm" href="tel:${esc(ph)}">Call</a>` : ""}
            ${wa ? `<a class="btn btn-secondary btn-sm" href="${esc(wa)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>` : ""}
            <button class="btn btn-primary btn-sm" data-enq="edit" data-id="${esc(e.id)}" type="button">Update</button>
            <button class="btn-icon danger" data-enq="del" data-id="${esc(e.id)}" title="Delete">${SVG.trash}</button>
          </div>
        </div>
        ${e.message ? `<p class="enq-msg">${esc(e.message)}</p>` : ""}
        ${e.notes ? `<div class="field-hint"><strong>Counsellor Note:</strong> ${esc(e.notes)}</div>` : ""}
      </article>`;
  }).join("");

  el.querySelectorAll("[data-enq]").forEach((b) => b.addEventListener("click", async () => {
    const idx = state.enquiries.findIndex((x) => x.id === b.dataset.id);
    if (idx === -1) return;
    if (b.dataset.enq === "edit") return openEnquiryEditor(state.enquiries[idx]);
    if (b.dataset.enq === "del") {
      if (!(await askConfirm("Delete Enquiry", `Delete enquiry from "${state.enquiries[idx].name}"?`))) return;
      if (state.mode === "supabase") await deleteCollectionDoc("enquiries", b.dataset.id);
      state.enquiries = state.enquiries.filter((x) => x.id !== b.dataset.id);
      persistDraftIfLocal(); setCounts(); renderEnquiries(); renderDashboard();
      toast("Enquiry deleted.", "success");
    }
  }));
}

function openEnquiryEditor(existing) {
  const e = existing || { name: "", email: "", phone: "", country: "", sourcePage: "manual", message: "", status: "new", notes: "" };
  openEditor(existing ? "Update Enquiry" : "Add Walk-In / Phone Enquiry", `
    <div class="form-grid">
      <div class="field"><label for="eq-name">Student Name *</label><input id="eq-name" type="text" required value="${esc(e.name)}" /></div>
      <div class="field"><label for="eq-status">Status</label><select id="eq-status">${["new", "contacted", "enrolled", "closed"].map((s) => `<option value="${s}" ${(e.status || "new") === s ? "selected" : ""}>${s.charAt(0).toUpperCase() + s.slice(1)}</option>`).join("")}</select></div>
      <div class="field"><label for="eq-phone">Phone / WhatsApp</label><input id="eq-phone" type="text" value="${esc(e.phone)}" /></div>
      <div class="field"><label for="eq-email">Email</label><input id="eq-email" type="email" value="${esc(e.email)}" /></div>
      <div class="field"><label for="eq-country">Preferred Country</label><input id="eq-country" type="text" value="${esc(e.country)}" /></div>
      <div class="field"><label for="eq-src">Source Page / Walk-in</label><input id="eq-src" type="text" value="${esc(e.sourcePage || "manual")}" /></div>
      <div class="field full"><label for="eq-msg">Student Message</label><textarea id="eq-msg" rows="2">${esc(e.message)}</textarea></div>
      <div class="field full"><label for="eq-notes">Internal Counsellor Notes</label><textarea id="eq-notes" rows="2">${esc(e.notes)}</textarea></div>
    </div>`, async () => {
    const name = document.getElementById("eq-name").value.trim();
    if (!name) throw new Error("Student name is required.");
    const id = existing ? existing.id : slugId("enq", name);
    const payload = { id, name, email: document.getElementById("eq-email").value.trim(), phone: document.getElementById("eq-phone").value.trim(), country: document.getElementById("eq-country").value.trim(), sourcePage: document.getElementById("eq-src").value.trim(), message: document.getElementById("eq-msg").value.trim(), status: document.getElementById("eq-status").value, notes: document.getElementById("eq-notes").value.trim(), createdAt: existing?.createdAt || new Date().toISOString() };
    if (state.mode === "supabase") await saveCollectionDoc("enquiries", id, payload);
    if (existing) state.enquiries[state.enquiries.findIndex((x) => x.id === id)] = payload;
    else state.enquiries.unshift(payload);
    renderEnquiries(); toast("Enquiry saved.", "success");
  });
}

function exportEnquiriesCsv() {
  const headers = ["Name", "Status", "Phone", "Email", "Country", "Source", "Message", "Notes", "Date"];
  const rows = state.enquiries.map((e) => [e.name, e.status, e.phone, e.email, e.country, e.sourcePage, e.message, e.notes, e.createdAt]);
  downloadCsvFile(`msa-enquiries-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  toast("Exported Enquiries CSV for Excel!", "success");
}

document.getElementById("enq-search").addEventListener("input", renderEnquiries);
document.getElementById("enq-status-filter").addEventListener("change", renderEnquiries);
document.getElementById("btn-add-enquiry").addEventListener("click", () => openEnquiryEditor(null));
document.getElementById("btn-export-enq-csv").addEventListener("click", exportEnquiriesCsv);

/* -------------------------------------------------------------------------- */
/* TAB 9: BACKUP & SETTINGS                                                   */
/* -------------------------------------------------------------------------- */

function downloadFullBackup() {
  const fname = `msa-full-backup-${new Date().toISOString().slice(0, 10)}.json`;
  downloadJsonFile(fname, snapshotData());
  toast("Full website backup downloaded!", "success");
}

function renderSettingsStatus() {
  const list = document.getElementById("settings-status-list");
  list.innerHTML = [
    { ok: isSupabaseConfigured(), label: "Supabase Live Database & Auth", detail: isSupabaseConfigured() ? "Connected via js/config.js" : "Not configured yet — running in safe Offline Preview Mode" },
    { ok: isSupabaseConfigured() || isCloudinaryConfigured(), label: "Desktop Image Uploads (max 10 MB)", detail: isSupabaseConfigured() ? "Ready via Supabase Storage (msa-images bucket)" : (isCloudinaryConfigured() ? "Ready via Cloudinary" : "Not configured yet — paste image URLs") },
    { ok: true, label: "English-Only Mode", detail: "Active across all 10 Admin Panel tabs" },
    { ok: true, label: "Automatic Local Draft Safety", detail: "Protects offline edits in your browser until you export" }
  ].map((s) => `<li><span class="chk-dot ${s.ok ? "ok" : "warn"}"></span><div><strong>${esc(s.label)}:</strong> ${esc(s.detail)}</div></li>`).join("");
}

document.getElementById("btn-full-backup").addEventListener("click", downloadFullBackup);
document.getElementById("input-restore-backup").addEventListener("change", async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    validateBackupObject(parsed);
    if (!(await askConfirm("Restore Backup", "Replace current Admin Panel data with this backup file?", "Restore"))) return;
    if (Array.isArray(parsed.events)) state.events = parsed.events;
    if (Array.isArray(parsed.destinations)) state.destinations = parsed.destinations;
    if (Array.isArray(parsed.testimonials)) state.testimonials = parsed.testimonials;
    if (Array.isArray(parsed.guides)) state.guides = parsed.guides;
    if (Array.isArray(parsed.faqs)) state.faqs = parsed.faqs;
    if (Array.isArray(parsed.services)) state.services = parsed.services;
    if (Array.isArray(parsed.team)) state.team = parsed.team;
    if (Array.isArray(parsed.media)) state.media = parsed.media;
    if (Array.isArray(parsed.enquiries)) state.enquiries = parsed.enquiries;
    if (parsed.siteContent) state.siteContent = parsed.siteContent;
    persistDraftIfLocal();
    renderAll();
    toast("Backup restored successfully!", "success");
  } catch (err) {
    console.error("[MSA Backup] Restore failed:", err);
    toast(err.message || "Invalid backup file.", "error");
  } finally {
    e.target.value = "";
  }
});

document.getElementById("btn-reset-drafts").addEventListener("click", async () => {
  if (!(await askConfirm("Reset Local Drafts", "Clear unsaved browser drafts and reload original data/*.json seed files?", "Reset"))) return;
  clearLocalDrafts();
  state.lastDraftSavedAt = null;
  await loadAllData(true);
  toast("Reloaded original seed data.", "success");
});

document.querySelectorAll("[data-exp]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const k = btn.dataset.exp;
    if (k === "events") downloadJsonFile("events.json", state.events);
    else if (k === "destinations") downloadJsonFile("destinations.json", state.destinations);
    else if (k === "testimonials") downloadJsonFile("testimonials.json", state.testimonials);
    else if (k === "resources") downloadJsonFile("resources.json", { guides: state.guides, faqs: state.faqs });
    else if (k === "services") downloadJsonFile("services-team.json", { services: state.services, team: state.team });
    else if (k === "media") downloadJsonFile("hero-media.json", state.media);
    else if (k === "site") downloadJsonFile("site-content.json", state.siteContent);
    else if (k === "enquiries-csv") exportEnquiriesCsv();
    toast("Export ready!", "success");
  });
});

/* -------------------------------------------------------------------------- */
/* Auth Boot                                                                  */
/* -------------------------------------------------------------------------- */

function showAppShell(mode, userEmail) {
  state.mode = mode;
  document.getElementById("auth-loading").hidden = true;
  document.getElementById("app-shell").hidden = false;

  const pill = document.getElementById("mode-pill");
  const pillText = document.getElementById("mode-pill-text");
  const userEl = document.getElementById("side-user-email");
  const notice = document.getElementById("global-mode-notice");
  const signOutLabel = document.getElementById("sign-out-label");

  if (mode === "supabase") {
    clearLocalDrafts();
    pill.className = "pill pill-live";
    pillText.textContent = "Live Supabase";
    userEl.textContent = userEmail || "Admin";
    signOutLabel.textContent = "Sign Out";
  } else {
    pill.className = "pill pill-local";
    pillText.textContent = "Offline Preview";
    userEl.textContent = "Offline Owner Mode";
    signOutLabel.textContent = "Back to Login";
    notice.innerHTML = "<strong>Offline Preview Mode:</strong> Supabase keys in <code>js/config.js</code> are blank. Your edits auto-save safely in this browser — use <strong>Backup &amp; Settings</strong> to download a full backup or individual JSON files.";
    notice.hidden = false;
  }
}

document.getElementById("btn-sign-out").addEventListener("click", async () => {
  if (state.mode === "supabase") {
    try { await signOutAdmin(); } catch (err) { console.error(err); }
  }
  window.location.href = "login.html";
});

if (!isSupabaseConfigured()) {
  showAppShell("local", null);
  loadAllData();
} else {
  observeAuth(async (user, info) => {
    if (info && info.error) {
      document.getElementById("auth-loading").innerHTML = `<div class="state-box" style="max-width:440px;"><h3>Could not connect to Supabase</h3><p>${esc(info.error.message)}</p><a class="btn btn-primary btn-sm" href="login.html">Back to Login</a></div>`;
      return;
    }
    if (!user) { window.location.href = "login.html"; return; }
    if (!(await checkIsAdmin(user.id))) { await signOutAdmin(); window.location.href = "login.html"; return; }
    state.user = user;
    showAppShell("supabase", user.email);
    loadAllData();
  });
}
