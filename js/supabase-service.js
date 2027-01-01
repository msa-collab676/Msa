/**
 * My Story Abroad (MSA) — Zero-Build Supabase Free Tier + JSON Fallback Layer
 * Dynamically imports @supabase/supabase-js v2 from jsDelivr ESM CDN ONLY when
 * js/config.js has supabase.url & supabase.anonKey configured.
 * Falls back gracefully to local data/*.json via fetch() when unconfigured or offline.
 */
import { MSA_CONFIG } from "./config.js?v=2";

const DRAFT_STORAGE_KEY = "msa_admin_local_drafts_v2";
const SUPABASE_CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

let _client = null;
let _initPromise = null;

export function isSupabaseConfigured() {
  if (!MSA_CONFIG.useSupabase) return false;
  const sb = MSA_CONFIG.supabase || {};
  return Boolean(sb.url && sb.anonKey);
}

export function isCloudinaryConfigured() {
  const cl = MSA_CONFIG.cloudinary || {};
  return Boolean(cl.cloudName && cl.uploadPreset);
}

export async function ensureSupabase() {
  if (!isSupabaseConfigured()) return null;
  if (_client) return _client;
  if (_initPromise) return _initPromise;

  _initPromise = (async () => {
    try {
      const { createClient } = await import(SUPABASE_CDN);
      _client = createClient(MSA_CONFIG.supabase.url, MSA_CONFIG.supabase.anonKey, {
        auth: { persistSession: true, autoRefreshToken: true }
      });
      return _client;
    } catch (err) {
      console.error("[MSA Supabase] Failed to load Supabase SDK from CDN:", err);
      _initPromise = null;
      throw err;
    }
  })();

  return _initPromise;
}

export function resolveDataUrl(filename, basePrefix = "") {
  const folder = MSA_CONFIG.dataBasePath || "data";
  return `${basePrefix}${folder}/${filename}`;
}

export async function fetchLocalJson(filename, basePrefix = "") {
  const url = resolveDataUrl(filename, basePrefix);
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Failed to fetch ${url} (HTTP ${res.status})`);
  return res.json();
}

/* -------------------------------------------------------------------------- */
/* Supabase Auth helpers                                                      */
/* -------------------------------------------------------------------------- */

export async function signInAdmin(email, password) {
  const sb = await ensureSupabase();
  if (!sb) throw new Error("Supabase is not configured yet. Add your URL and anon key in js/config.js.");
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}

export async function signOutAdmin() {
  const sb = await ensureSupabase();
  if (!sb) return;
  const { error } = await sb.auth.signOut();
  if (error) console.error("[MSA Auth] Sign-out error:", error);
}

export async function observeAuth(callback) {
  if (!isSupabaseConfigured()) {
    callback(null, { mode: "local" });
    return () => {};
  }
  try {
    const sb = await ensureSupabase();
    const { data: sessionRes } = await sb.auth.getSession();
    callback(sessionRes?.session?.user || null, { mode: "supabase" });
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      callback(session?.user || null, { mode: "supabase" });
    });
    return () => sub?.subscription?.unsubscribe();
  } catch (err) {
    console.error("[MSA Auth] Auth listener failed:", err);
    callback(null, { mode: "error", error: err });
    return () => {};
  }
}

export async function checkIsAdmin(userId) {
  const sb = await ensureSupabase();
  if (!sb || !userId) return false;
  try {
    const { data, error } = await sb
      .from("admins")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) {
      console.error("[MSA Auth] Failed to verify admin role:", error);
      return false;
    }
    return Boolean(data && data.user_id);
  } catch (err) {
    console.error("[MSA Auth] Admin check exception:", err);
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/* Table loaders with local JSON fallback                                     */
/* -------------------------------------------------------------------------- */

function sortItems(items, sortMode = "order") {
  if (sortMode === "newest") {
    return [...items].sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  }
  return [...items].sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999));
}

export async function loadCollection(tableName, fallbackFile, options = {}) {
  const {
    basePrefix = "",
    extractKey = null,
    onlyField = null,
    onlyValue = null,
    sortMode = "order",
    noFallback = false
  } = options;

  let dbError = null;
  if (isSupabaseConfigured()) {
    try {
      const sb = await ensureSupabase();
      let q = sb.from(tableName).select("*");
      if (onlyField !== null) q = q.eq(onlyField, onlyValue);
      const { data, error } = await q;
      if (error) throw error;
      if (Array.isArray(data)) {
        return { data: sortItems(data, sortMode), source: "supabase", error: null };
      }
    } catch (err) {
      dbError = err;
      console.error(`[MSA Data] Error reading Supabase "${tableName}"${noFallback ? "" : `, falling back to ${fallbackFile}`}:`, err);
    }
    if (noFallback) {
      return { data: [], source: "supabase", error: dbError };
    }
  }

  const raw = await fetchLocalJson(fallbackFile, basePrefix);
  let list = extractKey ? raw[extractKey] : raw;
  if (!Array.isArray(list)) list = [];
  if (onlyField !== null) list = list.filter((item) => item[onlyField] === onlyValue);
  return { data: sortItems(list, sortMode), source: "json", error: dbError };
}

export async function loadSiteContent(basePrefix = "") {
  let dbError = null;
  if (isSupabaseConfigured()) {
    try {
      const sb = await ensureSupabase();
      const { data, error } = await sb
        .from("site_content")
        .select("data")
        .eq("id", "main")
        .maybeSingle();
      if (error) throw error;
      if (data && data.data && Object.keys(data.data).length) {
        return { data: data.data, source: "supabase", error: null };
      }
      console.warn("[MSA Data] Supabase site_content/main not found — falling back to site-content.json.");
    } catch (err) {
      dbError = err;
      console.error("[MSA Data] Error reading Supabase site_content, falling back to site-content.json:", err);
    }
  }

  const data = await fetchLocalJson("site-content.json", basePrefix);
  return { data, source: "json", error: dbError };
}

/* -------------------------------------------------------------------------- */
/* Write helpers (admin only via RLS)                                         */
/* -------------------------------------------------------------------------- */

export async function saveCollectionDoc(tableName, rowId, payload) {
  const sb = await ensureSupabase();
  if (!sb) throw new Error("Supabase is not configured.");
  const row = { ...payload, id: rowId };
  const { error } = await sb.from(tableName).upsert(row, { onConflict: "id" });
  if (error) throw error;
  return row;
}

export async function deleteCollectionDoc(tableName, rowId) {
  const sb = await ensureSupabase();
  if (!sb) throw new Error("Supabase is not configured.");
  const { error } = await sb.from(tableName).delete().eq("id", rowId);
  if (error) throw error;
}

export async function saveSiteContentDoc(payload) {
  const sb = await ensureSupabase();
  if (!sb) throw new Error("Supabase is not configured.");
  const { error } = await sb
    .from("site_content")
    .upsert({ id: "main", data: payload, updated_at: new Date().toISOString() }, { onConflict: "id" });
  if (error) throw error;
  return payload;
}

export async function persistCollectionOrder(tableName, items) {
  const sb = await ensureSupabase();
  if (!sb) throw new Error("Supabase is not configured.");
  const updates = items.map((item, idx) =>
    sb.from(tableName).update({ order: idx + 1 }).eq("id", item.id)
  );
  const results = await Promise.all(updates);
  const failed = results.find((r) => r.error);
  if (failed) throw failed.error;
}

export async function submitPublicEnquiry(payload) {
  const clean = {
    id: `enq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: String(payload.name || "").trim(),
    email: String(payload.email || "").trim(),
    phone: String(payload.phone || "").trim(),
    country: String(payload.country || "").trim(),
    sourcePage: String(payload.sourcePage || window.location.pathname || "website").trim(),
    message: String(payload.message || "").trim(),
    status: "new",
    notes: "",
    createdAt: new Date().toISOString()
  };

  if (!clean.name) throw new Error("Please enter your name.");
  if (!clean.phone && !clean.email) throw new Error("Please enter a phone number or email address.");

  if (!isSupabaseConfigured()) {
    return { saved: false, mode: "demo", enquiry: clean };
  }

  const sb = await ensureSupabase();
  const { error } = await sb.from("enquiries").insert(clean);
  if (error) throw error;
  return { saved: true, mode: "supabase", id: clean.id, enquiry: clean };
}

/* -------------------------------------------------------------------------- */
/* Local Draft Safety                                                         */
/* -------------------------------------------------------------------------- */

export function loadLocalDrafts() {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (err) {
    console.error("[MSA Drafts] Read failed:", err);
    return null;
  }
}

export function saveLocalDrafts(snapshot) {
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({
      ...snapshot,
      savedAt: new Date().toISOString()
    }));
  } catch (err) {
    console.error("[MSA Drafts] Save failed:", err);
  }
}

export function clearLocalDrafts() {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch (err) {
    console.error("[MSA Drafts] Clear failed:", err);
  }
}

/* -------------------------------------------------------------------------- */
/* Image Upload: Supabase Storage ("msa-images", default) or Cloudinary       */
/* IMAGES ONLY, max 10 MB                                                     */
/* -------------------------------------------------------------------------- */

export async function uploadImageToCloudinary(file) {
  if (!file) throw new Error("No file selected.");
  if (!file.type || !file.type.startsWith("image/")) {
    throw new Error("Only image files (JPG, PNG, WebP, GIF, SVG) are allowed. Keep videos as local MP4 paths, Mixkit/CDN URLs, or YouTube URLs.");
  }
  const maxBytes = (MSA_CONFIG.cloudinary && MSA_CONFIG.cloudinary.maxImageBytes) || (10 * 1024 * 1024);
  if (file.size > maxBytes) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`Image is ${mb} MB. Maximum allowed size is 10 MB.`);
  }

  // Primary: Supabase Storage public bucket "msa-images" (zero extra account needed!)
  if (isSupabaseConfigured()) {
    const sb = await ensureSupabase();
    const safeName = String(file.name || "image.jpg")
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "image.jpg";
    const filePath = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${safeName}`;
    const { error: uploadErr } = await sb.storage
      .from("msa-images")
      .upload(filePath, file, {
        cacheControl: "31536000",
        contentType: file.type,
        upsert: false
      });
    if (uploadErr) {
      console.error("[MSA Storage] Supabase upload error:", uploadErr);
      throw new Error(uploadErr.message || "Supabase Storage upload failed. Make sure you are signed in as an admin.");
    }
    const { data: pubData } = sb.storage.from("msa-images").getPublicUrl(filePath);
    if (!pubData || !pubData.publicUrl) {
      throw new Error("Uploaded, but could not generate public image URL.");
    }
    return { url: pubData.publicUrl, path: filePath, provider: "supabase" };
  }

  // Fallback: Cloudinary unsigned upload if configured in js/config.js
  if (isCloudinaryConfigured()) {
    const { cloudName, uploadPreset, folder } = MSA_CONFIG.cloudinary;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", uploadPreset);
    if (folder) formData.append("folder", folder);

    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`;
    const res = await fetch(endpoint, { method: "POST", body: formData });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = (body && body.error && body.error.message) || `Upload failed (HTTP ${res.status})`;
      console.error("[MSA Cloudinary] Upload error:", body);
      throw new Error(msg);
    }
    return { url: body.secure_url, publicId: body.public_id, width: body.width, height: body.height, provider: "cloudinary" };
  }

  throw new Error("Image upload requires Supabase (or Cloudinary) configured in js/config.js. You can paste an image URL instead.");
}

/* -------------------------------------------------------------------------- */
/* Export, Backup & CSV helpers                                               */
/* -------------------------------------------------------------------------- */

export function downloadJsonFile(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCsvFile(filename, headers, rows) {
  const escCsv = (val) => {
    const s = String(val ?? "");
    return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  const lines = [headers.map(escCsv).join(","), ...rows.map((r) => r.map(escCsv).join(","))];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function isEventPast(row) {
  if (!row) return false;
  const endIso = row.endDateTime || (row.date ? `${row.date}T23:59:59+05:30` : "");
  if (!endIso) return false;
  const endMs = new Date(endIso).getTime();
  return !Number.isNaN(endMs) && endMs < Date.now();
}

export function normalizeEventForHome(row) {
  const rawMeta = Array.isArray(row.meta) ? row.meta : [];
  const homeMetaKeys = new Set(["pin", "clock", "globe", "people"]);
  const meta = rawMeta
    .filter((m) => {
      if (!Array.isArray(m) || !homeMetaKeys.has(m[0])) return false;
      const val = String(m[1] || "").trim();
      return Boolean(val && !/^(https?:|data:|events\/assets\/)/i.test(val));
    })
    .slice(0, 3);

  const firstGalleryPhoto = rawMeta.find((m) => Array.isArray(m) && m[0] === "photo" && String(m[1] || "").trim());
  let image = row.image || (firstGalleryPhoto ? String(firstGalleryPhoto[1]).trim() : "");
  if (image && !/^(https?:|data:|\/|events\/)/i.test(image)) {
    image = `events/${image}`;
  }
  const slug = row.slug || row.id;
  const isPast = isEventPast(row);
  const rawUrl = String(row.url || "").trim();
  const isCustomRegUrl = Boolean(rawUrl && /^https?:/i.test(rawUrl));
  const cta = isPast
    ? "View Event"
    : (row.cta && row.cta.trim() && row.cta.trim().toLowerCase() !== "view event" ? row.cta.trim() : "Register Now");
  const url = isPast
    ? `events/index.html?event=${encodeURIComponent(slug)}`
    : (rawUrl || "contact/index.html");

  return {
    id: row.id,
    slug,
    name: row.name || row.title || "Event",
    date: row.date || "",
    tag: isPast ? "Past Event" : (row.tag || row.category || "Event"),
    type: (row.type || row.format || "other").toLowerCase(),
    image,
    desc: row.desc || row.description || "",
    meta,
    isPast,
    cta,
    url,
    external: !isPast && isCustomRegUrl
  };
}

export function normalizeEventForEventsPage(row) {
  const dateStr = row.date || "2026-12-31";
  const startIso = row.startDateTime || `${dateStr}T10:00:00+05:30`;
  const endIso = row.endDateTime || `${dateStr}T23:59:59+05:30`;
  const meta = Array.isArray(row.meta) ? row.meta : [];
  const getMeta = (key) => {
    const hit = meta.find((m) => Array.isArray(m) && m[0] === key);
    return hit ? String(hit[1] || "") : "";
  };
  const pinVal = getMeta("pin");
  const peopleVal = getMeta("people");
  const clockVal = getMeta("clock");
  const phoneVal = row.phone || getMeta("phone");
  const emailVal = row.email || getMeta("mail");
  const organizedByVal = row.organizedBy || getMeta("org");
  const supportedByVal = row.supportedBy || getMeta("support");
  const venue = row.venue || pinVal || "MSA Centre, Vadodara";
  const slug = row.slug || row.id;

  let imgSrc = row.image || "";
  if (imgSrc.startsWith("events/")) imgSrc = imgSrc.slice("events/".length);

  const isPast = isEventPast(row);
  const rawUrl = String(row.url || "").trim();
  const regUrl = rawUrl ? (rawUrl.startsWith("events/") ? rawUrl.slice("events/".length) : rawUrl) : "../contact/index.html";
  const ctaUrl = isPast
    ? `index.html?event=${encodeURIComponent(slug)}`
    : regUrl;
  const isExternal = !isPast && /^https?:/i.test(ctaUrl);
  const ctaLabel = isPast
    ? "View Event"
    : (row.cta && row.cta.trim() && row.cta.trim().toLowerCase() !== "view event" ? row.cta.trim() : "Register Now");

  return {
    id: row.id,
    slug,
    title: row.name || row.title || "Event",
    date: dateStr,
    type: row.tag || row.type || "Event",
    format: (row.type || "in-person").toLowerCase(),
    category: isPast ? "Past Highlights" : (row.tag || "Upcoming"),
    status: isPast ? "past" : "upcoming",
    isPast,
    startDateTime: startIso,
    endDateTime: endIso,
    timezone: "Asia/Kolkata",
    timeLabel: clockVal,
    venue,
    phone: phoneVal,
    email: emailVal,
    organizedBy: organizedByVal,
    supportedBy: supportedByVal,
    location: {
      name: venue,
      mapUrl: null,
      onlineLink: null
    },
    capacityNote: peopleVal,
    description: row.desc || row.description || "",
    coverImage: imgSrc,
    image: {
      src: imgSrc || "assets/img/events/discovery.jpg",
      alt: row.name || "My Story Abroad Event"
    },
    photos: (() => {
      const fromMeta = meta
        .filter((m) => Array.isArray(m) && m[0] === "photo" && String(m[1] || "").trim())
        .map((m) => String(m[1]).trim().replace(/^events\//, ""));
      const fromField = Array.isArray(row.photos)
        ? row.photos.map((p) => (typeof p === "string" ? p : (p && p.src) || "")).filter(Boolean).map((s) => s.replace(/^events\//, ""))
        : [];
      return [...new Set([...fromField, ...fromMeta])];
    })(),
    videos: row.videoUrl
      ? [{ src: row.videoUrl.replace(/^events\//, ""), title: row.name || "Event Highlight" }]
      : [],
    cta: {
      label: ctaLabel,
      url: ctaUrl,
      external: isExternal
    },
    isDemo: false
  };
}

export function validateBackupObject(obj) {
  if (!obj || typeof obj !== "object") throw new Error("Backup file is not a valid JSON object.");
  const req = ["events", "destinations", "testimonials", "guides", "faqs", "media", "services", "team"];
  const missing = req.filter((k) => !Array.isArray(obj[k]));
  if (missing.length && !obj.siteContent) {
    throw new Error(`Invalid backup format. Missing sections: ${missing.join(", ")}`);
  }
  return true;
}
