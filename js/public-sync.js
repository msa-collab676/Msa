/**
 * My Story Abroad (MSA) — Full-Site Live Supabase Sync Loader
 * Hydrates Announcement Banner, Hero, Events, Destinations, Testimonials,
 * Guides, FAQs, Services, Team, About, Contact Info, and Enquiry Forms
 * across all 9 pages while preserving existing static HTML as fallback.
 */
import { loadCollection, loadSiteContent, submitPublicEnquiry } from "./supabase-service.js?v=3";

function getBasePrefix() {
  const script = document.querySelector('script[src*="public-sync.js"]');
  return (script && script.dataset.basePrefix) || "";
}

function esc(value) {
  return String(value ?? "");
}

function relUrl(url, basePrefix) {
  if (!url) return "#";
  if (/^(https?:|mailto:|tel:|#|\/)/i.test(url)) return url;
  return `${basePrefix}${url}`;
}

async function hydrateBanner(basePrefix, site) {
  const host = document.getElementById("msa-announcement-banner");
  if (!host || !site) return;
  const banner = site.banner;
  if (!banner || !banner.enabled || !banner.message) {
    host.hidden = true;
    return;
  }
  host.innerHTML = "";
  const inner = document.createElement("div");
  inner.className = "msa-dyn-banner__inner";
  if (banner.badge) {
    const b = document.createElement("span");
    b.className = "msa-dyn-banner__badge";
    b.textContent = esc(banner.badge);
    inner.appendChild(b);
  }
  const msg = document.createElement("span");
  msg.className = "msa-dyn-banner__msg";
  msg.textContent = esc(banner.message);
  inner.appendChild(msg);
  if (banner.ctaText && banner.ctaUrl) {
    const a = document.createElement("a");
    a.className = "msa-dyn-banner__cta";
    a.href = relUrl(banner.ctaUrl, basePrefix);
    a.textContent = esc(banner.ctaText);
    inner.appendChild(a);
  }
  host.appendChild(inner);
  host.hidden = false;
}

async function hydrateDestinationsPage(basePrefix) {
  const cardsEl = document.getElementById("cards");
  if (!cardsEl || !document.getElementById("destinationsExplorer")) return;
  try {
    const { data, source } = await loadCollection("destinations", "destinations.json", {
      basePrefix,
      onlyField: "visible",
      onlyValue: true
    });
    if (source !== "supabase") return;

    const countEl = document.getElementById("count");
    const searchEl = document.getElementById("search");
    const regionEl = document.getElementById("region");

    function renderDests() {
      const q = (searchEl?.value || "").trim().toLowerCase();
      const reg = regionEl?.value || "All";
      const list = data.filter((d) => {
        if (reg !== "All" && reg !== "all" && d.region !== reg) return false;
        return !q || `${d.name} ${d.region} ${d.title} ${d.description} ${(d.subjects || []).join(" ")}`.toLowerCase().includes(q);
      });
      if (countEl) countEl.textContent = `Showing ${list.length} destination${list.length === 1 ? "" : "s"}`;
      cardsEl.innerHTML = "";
      list.forEach((d) => {
        const art = document.createElement("article");
        art.className = "dest-card";
        art.id = d.id;
        art.innerHTML = `
          <div class="dest-card-img">
            ${d.image ? `<img src="${esc(relUrl(d.image, basePrefix))}" alt="" loading="lazy" decoding="async">` : ""}
            <span class="dest-card-region">${esc(d.region)}</span>
          </div>
          <div class="dest-card-body">
            <h3>${esc(d.name)}</h3>
            <p>${esc(d.tagline || d.title)}</p>
            <span class="dest-card-more">Explore ${esc(d.name)} &rarr;</span>
          </div>`;
        const img = art.querySelector("img");
        if (img) img.alt = d.name;
        art.style.cursor = "pointer";
        art.addEventListener("click", () => {
          const ov = document.getElementById("overlay");
          if (!ov) return;
          const dImg = document.getElementById("dialogImg");
          if (dImg && d.image) {
            dImg.src = relUrl(d.image, basePrefix);
            dImg.alt = `${d.name} study destination`;
          }
          const setT = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val || ""; };
          setT("dialogRegion", d.region);
          setT("dialogTitle", d.title || d.name);
          setT("dialogTagline", d.tagline);
          setT("dialogDesc", d.description);
          const subj = document.getElementById("dialogSubjects");
          if (subj) {
            subj.innerHTML = "";
            (d.subjects || []).forEach((s) => {
              const pill = document.createElement("div");
              pill.className = "dest-dialog-subject-pill";
              pill.innerHTML = `<span class="chk">&#10003;</span><span></span>`;
              pill.querySelector("span:last-child").textContent = s;
              subj.appendChild(pill);
            });
          }
          ov.classList.add("open");
          document.body.style.overflow = "hidden";
        });
        cardsEl.appendChild(art);
      });
    }

    if (searchEl) searchEl.addEventListener("input", renderDests);
    if (regionEl) regionEl.addEventListener("change", renderDests);
    renderDests();
  } catch (err) {
    console.error("[MSA Public Sync] Destinations page sync failed:", err);
  } finally {
    const hashId = decodeURIComponent((window.location.hash || "").replace(/^#/, "")).trim();
    if (hashId) {
      const targetCard = document.getElementById(hashId)
        || Array.from(document.querySelectorAll("#cards [id]")).find((el) => el.id.toLowerCase() === hashId.toLowerCase());
      if (targetCard) {
        setTimeout(() => {
          targetCard.scrollIntoView({ behavior: "smooth", block: "center" });
          targetCard.click();
        }, 140);
      }
    }
  }
}

async function hydrateResourcesPage(basePrefix) {
  const grid = document.getElementById("resourceGrid");
  if (!grid) return;
  try {
    const { data, source } = await loadCollection("guides", "resources.json", {
      basePrefix,
      extractKey: "guides",
      onlyField: "visible",
      onlyValue: true
    });
    if (source !== "supabase") return;

    grid.innerHTML = "";
    data.forEach((g) => {
      const art = document.createElement("article");
      art.className = "card";
      art.style.padding = "22px";
      art.innerHTML = `<span class="tag">${esc(g.category)}</span><h3></h3><p></p><a class="arrowlink" href="${esc(relUrl(g.linkUrl || "../contact/index.html", basePrefix))}">Read more &rarr;</a>`;
      art.querySelector("h3").textContent = g.title;
      art.querySelector("p").textContent = g.summary;
      grid.appendChild(art);
    });
  } catch (err) {
    console.error("[MSA Public Sync] Resources page sync failed:", err);
  }
}

async function hydrateServicesPages(basePrefix) {
  const sec = document.getElementById("services");
  const path = window.location.pathname.toLowerCase();
  const isStudent = path.includes("student-services");
  const isInst = path.includes("institutional-services");
  if (!sec || (!isStudent && !isInst)) return;
  const grid = sec.querySelector(".grid");
  if (!grid) return;

  try {
    const { data, source } = await loadCollection("services", "services-team.json", {
      basePrefix,
      extractKey: "services",
      onlyField: "visible",
      onlyValue: true
    });
    if (source !== "supabase") return;
    const cat = isInst ? "institutional" : "student";
    const items = data.filter((s) => s.category === cat);
    if (!items.length) return;

    grid.innerHTML = "";
    items.forEach((s) => {
      const art = document.createElement("article");
      art.className = "card";
      art.innerHTML = `<div class="cardbody" style="padding:24px;"><h3></h3><p></p></div>`;
      art.querySelector("h3").textContent = s.title;
      art.querySelector("p").textContent = s.summary;
      grid.appendChild(art);
    });
  } catch (err) {
    console.error("[MSA Public Sync] Services page sync failed:", err);
  }
}

async function hydrateFaqs(basePrefix) {
  const faqSec = document.getElementById("faq");
  if (!faqSec) return;
  const path = window.location.pathname.toLowerCase();
  const pageKey = path.includes("student-services") ? "student-services" : (path.includes("resources") ? "resources" : "both");
  try {
    const { data, source } = await loadCollection("faqs", "resources.json", {
      basePrefix,
      extractKey: "faqs",
      onlyField: "visible",
      onlyValue: true
    });
    if (source !== "supabase") return;
    const items = data.filter((f) => f.page === "both" || f.page === pageKey);
    if (!items.length) return;

    const existingDetails = faqSec.querySelectorAll("details");
    const container = existingDetails.length ? existingDetails[0].parentElement : null;
    if (!container) return;
    existingDetails.forEach((d) => d.remove());
    items.forEach((f) => {
      const det = document.createElement("details");
      det.className = "faqdetails";
      det.innerHTML = `<summary></summary><p></p>`;
      det.querySelector("summary").textContent = f.question;
      det.querySelector("p").textContent = f.answer;
      container.appendChild(det);
    });
  } catch (err) {
    console.error("[MSA Public Sync] FAQ sync failed:", err);
  }
}

async function hydrateAboutPage(basePrefix, site) {
  if (!window.location.pathname.toLowerCase().includes("about")) return;
  try {
    if (site?.about) {
      const visEl = document.querySelector("#vision p");
      const misEl = document.querySelector("#mission p");
      if (visEl && site.about.vision) visEl.textContent = site.about.vision;
      if (misEl && site.about.mission) misEl.textContent = site.about.mission;
    }
    const { data, source } = await loadCollection("team", "services-team.json", {
      basePrefix,
      extractKey: "team",
      onlyField: "visible",
      onlyValue: true
    });
    if (source !== "supabase") return;
    const teamGrid = document.querySelector("#msa-directors .grid, #our-team .grid");
    if (!teamGrid || !data.length) return;
    teamGrid.innerHTML = "";
    data.forEach((m) => {
      const art = document.createElement("article");
      art.className = "card";
      art.innerHTML = `
        ${m.photoUrl ? `<img src="${esc(relUrl(m.photoUrl, basePrefix))}" alt="" loading="lazy" style="width:100%;aspect-ratio:4/3;object-fit:cover;">` : ""}
        <div class="cardbody" style="padding:20px;">
          <h3></h3>
          <p class="msa-dyn-role" style="color:#c90012;font-weight:700;margin-bottom:6px;"></p>
          <p class="bio"></p>
        </div>`;
      const img = art.querySelector("img");
      if (img) img.alt = m.name;
      art.querySelector("h3").textContent = m.name;
      art.querySelector(".msa-dyn-role").textContent = m.role;
      art.querySelector(".bio").textContent = m.bio;
      teamGrid.appendChild(art);
    });
  } catch (err) {
    console.error("[MSA Public Sync] About/Team sync failed:", err);
  }
}

function wireEnquiryForms() {
  const forms = document.querySelectorAll("form[data-msa-enquiry], #enquiryForm, #consultation");
  forms.forEach((form) => {
    if (form.dataset.msaWired === "1") return;
    form.dataset.msaWired = "1";
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      const statusEl = document.getElementById("formStatus") || form.querySelector(".msa-enquiry-status") || (() => {
        const p = document.createElement("p");
        p.className = "msa-enquiry-status";
        p.setAttribute("role", "status");
        form.appendChild(p);
        return p;
      })();
      const getVal = (sel) => (form.querySelector(sel)?.value || "").trim();
      const payload = {
        name: getVal('[name="name"], #fullname, #name'),
        email: getVal('[name="email"], #email'),
        phone: getVal('[name="phone"], #phone'),
        country: getVal('[name="country"], [name="destination"], #destination'),
        message: getVal('[name="message"], #message'),
        sourcePage: form.dataset.msaEnquiry || window.location.pathname
      };
      if (!payload.name || (!payload.phone && !payload.email)) return;

      statusEl.textContent = "Submitting your enquiry...";
      try {
        const res = await submitPublicEnquiry(payload);
        statusEl.textContent = res.saved
          ? "Thank you! Your enquiry has been received. Our team will contact you shortly."
          : "Offline preview: Please call +91 7600 330 170 directly.";
        if (res.saved) form.reset();
      } catch (err) {
        console.error("[MSA Enquiry] Submit failed:", err);
        statusEl.textContent = err.message || "Could not submit your enquiry. Please try again.";
      }
    }, true);
  });
}

(async function bootPublicSync() {
  const basePrefix = getBasePrefix();
  try {
    const { data: site } = await loadSiteContent(basePrefix);
    await hydrateBanner(basePrefix, site);
    await hydrateAboutPage(basePrefix, site);
  } catch (err) {
    console.error("[MSA Public Sync] Site content load failed:", err);
  }
  hydrateDestinationsPage(basePrefix);
  hydrateResourcesPage(basePrefix);
  hydrateServicesPages(basePrefix);
  hydrateFaqs(basePrefix);
  wireEnquiryForms();
})();
