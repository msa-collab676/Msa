/**
 * My Story Abroad (MSA) — Public Website Drop-In Sync Loader (Supabase + JSON fallback)
 * Connects public HTML pages to Supabase Free Tier (when configured) or local data/*.json.
 */
import { loadCollection, loadSiteContent, submitPublicEnquiry } from "./supabase-service.js";

function getBasePrefix() {
  const script = document.querySelector('script[src*="public-sync.js"]');
  return (script && script.dataset.basePrefix) || "";
}

function escapeText(value) {
  return String(value ?? "");
}

function resolveRelativeUrl(url, basePrefix) {
  if (!url) return "#";
  if (/^(https?:|mailto:|tel:|#|\/)/i.test(url)) return url;
  return `${basePrefix}${url}`;
}

async function hydrateBanner(basePrefix) {
  const host = document.getElementById("msa-announcement-banner");
  if (!host) return;
  try {
    const { data } = await loadSiteContent(basePrefix);
    const banner = data && data.banner;
    if (!banner || !banner.enabled || !banner.message) {
      host.hidden = true;
      return;
    }
    host.innerHTML = "";
    const inner = document.createElement("div");
    inner.className = "msa-dyn-banner__inner";

    if (banner.badge) {
      const badge = document.createElement("span");
      badge.className = "msa-dyn-banner__badge";
      badge.textContent = escapeText(banner.badge);
      inner.appendChild(badge);
    }

    const msg = document.createElement("span");
    msg.className = "msa-dyn-banner__msg";
    msg.textContent = escapeText(banner.message);
    inner.appendChild(msg);

    if (banner.ctaText && banner.ctaUrl) {
      const a = document.createElement("a");
      a.className = "msa-dyn-banner__cta";
      a.href = resolveRelativeUrl(banner.ctaUrl, basePrefix);
      a.textContent = escapeText(banner.ctaText);
      inner.appendChild(a);
    }

    host.appendChild(inner);
    host.hidden = false;
  } catch (err) {
    console.error("[MSA Public Sync] Failed to hydrate banner:", err);
  }
}

async function hydrateServices(basePrefix) {
  const host = document.getElementById("msa-dynamic-services");
  if (!host) return;
  const category = host.dataset.category || "institutional";
  try {
    const { data } = await loadCollection("services", "services-team.json", {
      basePrefix,
      extractKey: "services",
      onlyField: "visible",
      onlyValue: true
    });
    const filtered = data.filter((item) => !category || category === "all" || item.category === category);
    if (!filtered.length) return;

    const grid = document.createElement("div");
    grid.className = "msa-dyn-grid";
    filtered.forEach((svc) => {
      const card = document.createElement("article");
      card.className = "msa-dyn-card";
      const h3 = document.createElement("h3");
      h3.textContent = escapeText(svc.title);
      const p = document.createElement("p");
      p.textContent = escapeText(svc.summary);
      card.append(h3, p);
      if (Array.isArray(svc.features) && svc.features.length) {
        const ul = document.createElement("ul");
        svc.features.forEach((f) => {
          const li = document.createElement("li");
          li.textContent = escapeText(f);
          ul.appendChild(li);
        });
        card.appendChild(ul);
      }
      grid.appendChild(card);
    });
    host.replaceChildren(grid);
  } catch (err) {
    console.error("[MSA Public Sync] Failed to hydrate services:", err);
  }
}

async function hydrateTeam(basePrefix) {
  const host = document.getElementById("msa-dynamic-team");
  if (!host) return;
  try {
    const { data } = await loadCollection("team", "services-team.json", {
      basePrefix,
      extractKey: "team",
      onlyField: "visible",
      onlyValue: true
    });
    if (!data.length) return;

    const grid = document.createElement("div");
    grid.className = "msa-dyn-grid";
    data.forEach((member) => {
      const card = document.createElement("article");
      card.className = "msa-dyn-card msa-dyn-card--team";
      if (member.photoUrl) {
        const img = document.createElement("img");
        img.src = resolveRelativeUrl(member.photoUrl, basePrefix);
        img.alt = escapeText(member.name);
        img.loading = "lazy";
        card.appendChild(img);
      }
      const h3 = document.createElement("h3");
      h3.textContent = escapeText(member.name);
      const role = document.createElement("p");
      role.className = "msa-dyn-role";
      role.textContent = escapeText(member.role);
      const bio = document.createElement("p");
      bio.textContent = escapeText(member.bio);
      card.append(h3, role, bio);
      grid.appendChild(card);
    });
    host.replaceChildren(grid);
  } catch (err) {
    console.error("[MSA Public Sync] Failed to hydrate team:", err);
  }
}

async function hydrateDataHooks(basePrefix) {
  const hooks = [
    { id: "msa-dynamic-events", col: "events", file: "events.json", field: "status", val: "published", globalKey: "MSA_EVENTS_DATA", event: "msa:events-loaded" },
    { id: "msa-dynamic-destinations", col: "destinations", file: "destinations.json", field: "visible", val: true, globalKey: "MSA_DESTINATIONS_DATA", event: "msa:destinations-loaded" },
    { id: "msa-dynamic-testimonials", col: "testimonials", file: "testimonials.json", field: "visible", val: true, globalKey: "MSA_TESTIMONIALS_DATA", event: "msa:testimonials-loaded" },
    { id: "msa-dynamic-resources", col: "guides", file: "resources.json", extractKey: "guides", field: "visible", val: true, globalKey: "MSA_GUIDES_DATA", event: "msa:guides-loaded" },
    { id: "msa-dynamic-faqs", col: "faqs", file: "resources.json", extractKey: "faqs", field: "visible", val: true, globalKey: "MSA_FAQS_DATA", event: "msa:faqs-loaded" }
  ];

  for (const h of hooks) {
    if (!document.getElementById(h.id)) continue;
    try {
      const { data } = await loadCollection(h.col, h.file, {
        basePrefix,
        extractKey: h.extractKey || null,
        onlyField: h.field,
        onlyValue: h.val
      });
      if (!data.length) continue;
      window[h.globalKey] = data;
      window.dispatchEvent(new CustomEvent(h.event, { detail: data }));
    } catch (err) {
      console.error(`[MSA Public Sync] Failed to hydrate ${h.col}:`, err);
    }
  }
}

function wireEnquiryForms() {
  document.querySelectorAll("form[data-msa-enquiry]").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = form.querySelector('button[type="submit"], input[type="submit"]');
      const statusEl = form.querySelector(".msa-enquiry-status") || (() => {
        const p = document.createElement("p");
        p.className = "msa-enquiry-status";
        p.setAttribute("role", "status");
        form.appendChild(p);
        return p;
      })();

      const fd = new FormData(form);
      const payload = {
        name: fd.get("name") || fd.get("fullName") || "",
        email: fd.get("email") || "",
        phone: fd.get("phone") || fd.get("mobile") || "",
        country: fd.get("country") || fd.get("destination") || "",
        message: fd.get("message") || fd.get("notes") || "",
        sourcePage: form.dataset.msaEnquiry || window.location.pathname
      };

      if (btn) btn.disabled = true;
      statusEl.textContent = "Submitting your enquiry...";
      try {
        const res = await submitPublicEnquiry(payload);
        statusEl.textContent = res.saved
          ? "Thank you! Your enquiry has been received. Our team will contact you shortly."
          : "Demo mode: Supabase is not yet connected. Please call +91 7600 330 170 directly.";
        if (res.saved) form.reset();
      } catch (err) {
        console.error("[MSA Enquiry] Submit failed:", err);
        statusEl.textContent = err.message || "Could not submit your enquiry. Please try again.";
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  });
}

const basePrefix = getBasePrefix();
hydrateBanner(basePrefix);
hydrateServices(basePrefix);
hydrateTeam(basePrefix);
hydrateDataHooks(basePrefix);
wireEnquiryForms();
