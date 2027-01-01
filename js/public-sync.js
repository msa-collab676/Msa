/**
 * My Story Abroad (MSA) — Full-Site Live Supabase Sync Loader (v4)
 * Syncs EVERY manageable Admin Panel section across all live pages:
 * Banner, Hero, Events, Destinations, Testimonials, Guides, FAQs,
 * Student Services, Institutional Services, Team, About, Contact, Enquiries.
 * Always preserves static HTML as safe offline fallback.
 */
import { loadCollection, loadSiteContent, submitPublicEnquiry } from "./supabase-service.js?v=4";

function getBasePrefix() {
  const script = document.querySelector('script[src*="public-sync.js"]');
  return (script && script.dataset.basePrefix) || "";
}

function esc(value) {
  return String(value ?? "");
}

function relUrl(url, basePrefix) {
  if (!url) return "#";
  if (/^(https?:|mailto:|tel:|#|\/|data:)/i.test(url)) return url;
  return `${basePrefix}${url}`;
}

function youtubeEmbedUrl(url) {
  if (!url) return "";
  const m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : "";
}

function resolveTestimonialMedia(src, basePrefix) {
  if (!src) return "";
  if (/^(https?:|data:|\/)/i.test(src)) return src;
  // Inside /testimonials/, paths like "testimonials/videos/foo.mp4" should be "videos/foo.mp4"
  if (window.location.pathname.toLowerCase().includes("/testimonials/") && src.startsWith("testimonials/")) {
    return src.slice("testimonials/".length);
  }
  return relUrl(src, basePrefix);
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

function hydrateContactText(site) {
  const c = site && site.contact;
  if (!c) return;
  if (c.primaryPhone) {
    document.querySelectorAll('a[href^="tel:"]').forEach((a) => {
      if (a.textContent.includes("98765") || a.textContent.includes("7600")) {
        a.href = `tel:${c.primaryPhone.replace(/[^\d+]/g, "")}`;
        a.textContent = c.primaryPhone;
      }
    });
  }
  if (c.primaryEmail) {
    document.querySelectorAll('a[href^="mailto:"]').forEach((a) => {
      if (a.textContent.includes("mystoryabroad")) {
        a.href = `mailto:${c.primaryEmail}`;
        a.textContent = c.primaryEmail;
      }
    });
  }
}

function cloneToStripListeners(el) {
  if (!el || !el.parentNode) return el;
  const fresh = el.cloneNode(true);
  el.parentNode.replaceChild(fresh, el);
  return fresh;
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
    if (source === "supabase") {
      // Strip old inline-script listeners so searches/filters always use live Supabase data
      const searchEl = cloneToStripListeners(document.getElementById("search"));
      const regionEl = cloneToStripListeners(document.getElementById("region"));
      const resetEl = cloneToStripListeners(document.getElementById("reset"));
      const countEl = document.getElementById("count");

      function renderDests() {
        const q = (searchEl?.value || "").trim().toLowerCase();
        const reg = (regionEl?.value || "").trim();
        const list = data.filter((d) => {
          const matchesRegion = !reg || reg === "All" || reg === "all" || d.region === reg;
          const haystack = [d.name, d.title, d.tagline, d.region, d.description, ...(Array.isArray(d.subjects) ? d.subjects : [])].join(" ").toLowerCase();
          return matchesRegion && (!q || haystack.includes(q));
        });
        if (countEl) countEl.textContent = `Showing ${list.length} of ${data.length} destinations`;
        cardsEl.innerHTML = "";
        if (!list.length) {
          cardsEl.innerHTML = `<div class="dest-empty-state" style="grid-column:1 / -1;">No destinations match your search. Try searching for another country, subject or clearing your filters.</div>`;
          return;
        }
        list.forEach((d) => {
          const art = document.createElement("article");
          art.className = "country-card-v2";
          art.dataset.id = d.id;
          art.id = d.id;
          const imgSrc = d.image ? relUrl(d.image, basePrefix) : "";
          art.innerHTML = `
            <div class="country-card-pic">
              ${imgSrc ? `<img src="${esc(imgSrc)}" alt="" loading="lazy" decoding="async" onerror="this.style.opacity='0.5'">` : ""}
            </div>
            <div class="country-card-body">
              <h3></h3>
              <p></p>
              <div class="country-card-learn">
                <span class="country-card-explore-btn"></span>
                <button type="button" class="country-card-view-btn" data-id="${esc(d.id)}" aria-label="View guide for ${esc(d.name)}">View guide &rarr;</button>
              </div>
            </div>`;
          const img = art.querySelector("img");
          if (img) img.alt = `Study in ${d.name}`;
          art.querySelector("h3").textContent = `Study in ${d.name}`;
          art.querySelector("p").textContent = d.tagline || d.title || "";
          art.querySelector(".country-card-explore-btn").textContent = `Explore ${d.name}`;

          const openModal = () => {
            const ov = document.getElementById("overlay");
            if (!ov) return;
            const dImg = document.getElementById("dialogImg");
            if (dImg && imgSrc) {
              dImg.src = imgSrc;
              dImg.alt = `${d.name} study destination`;
            }
            const setT = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val || ""; };
            setT("dialogRegion", d.region);
            setT("dialogTitle", d.title || `Study in ${d.name}`);
            setT("dialogTagline", d.tagline);
            setT("dialogDesc", d.description);
            const subj = document.getElementById("dialogSubjects");
            if (subj) {
              subj.innerHTML = "";
              (Array.isArray(d.subjects) ? d.subjects : []).forEach((s) => {
                const pill = document.createElement("div");
                pill.className = "dest-dialog-subject-pill";
                pill.innerHTML = `<span class="chk">&#10003;</span><span></span>`;
                pill.querySelector("span:last-child").textContent = s;
                subj.appendChild(pill);
              });
            }
            ov.classList.add("open");
            document.body.style.overflow = "hidden";
          };

          art.addEventListener("click", openModal);
          const btn = art.querySelector(".country-card-view-btn");
          if (btn) btn.addEventListener("click", (e) => { e.stopPropagation(); openModal(); });
          cardsEl.appendChild(art);
        });
      }

      if (searchEl) searchEl.addEventListener("input", renderDests);
      if (regionEl) regionEl.addEventListener("change", renderDests);
      if (resetEl) {
        resetEl.addEventListener("click", () => {
          if (searchEl) searchEl.value = "";
          if (regionEl) regionEl.value = "";
          renderDests();
        });
      }
      renderDests();
    }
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
        }, 160);
      }
    }
  }
}

async function hydrateTestimonialsPage(basePrefix) {
  const grid = document.getElementById("grid");
  if (!grid || !window.location.pathname.toLowerCase().includes("testimonials")) return;
  try {
    const { data, source } = await loadCollection("testimonials", "testimonials.json", {
      basePrefix,
      onlyField: "visible",
      onlyValue: true
    });
    if (source !== "supabase") return;

    const searchEl = cloneToStripListeners(document.getElementById("search"));
    const filtersEl = document.getElementById("filters");
    const summaryEl = document.getElementById("storySummary");
    const pagerEl = document.getElementById("pager");
    if (pagerEl) pagerEl.classList.add("hidden");
    let activeGroup = "All";

    if (filtersEl) {
      const groups = ["All", ...Array.from(new Set(data.map((s) => s.group).filter(Boolean)))];
      filtersEl.innerHTML = "";
      groups.forEach((g) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = g === "All" ? "pill active" : "pill";
        btn.textContent = g;
        btn.addEventListener("click", () => {
          activeGroup = g;
          filtersEl.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
          renderStories();
        });
        filtersEl.appendChild(btn);
      });
    }

    function renderStories() {
      const q = (searchEl?.value || "").trim().toLowerCase();
      const list = data.filter((s) => {
        if (activeGroup !== "All" && s.group !== activeGroup) return false;
        return !q || `${s.name} ${s.group} ${s.headline} ${JSON.stringify(s.facts || [])}`.toLowerCase().includes(q);
      });
      if (summaryEl) summaryEl.textContent = `Showing ${list.length} student ${list.length === 1 ? "story" : "stories"}`;
      grid.innerHTML = "";
      if (!list.length) {
        const empty = document.createElement("div");
        empty.className = "empty";
        empty.textContent = "No matching student stories found.";
        grid.appendChild(empty);
        return;
      }
      list.forEach((s) => {
        const art = document.createElement("article");
        art.className = "story-card";
        const yt = youtubeEmbedUrl(s.youtubeUrl || s.src);
        const videoSrc = resolveTestimonialMedia(s.src, basePrefix);
        const posterSrc = resolveTestimonialMedia(s.poster, basePrefix);
        const mediaHtml = yt
          ? `<iframe src="${esc(yt)}" title="${esc(s.name)}" style="width:100%;aspect-ratio:16/9;border:0;" allowfullscreen loading="lazy"></iframe>`
          : (videoSrc
              ? `<video controls playsinline preload="metadata" aria-label="${esc(s.name)} testimonial" ${posterSrc ? `poster="${esc(posterSrc)}"` : ""} src="${esc(videoSrc)}" style="width:100%;aspect-ratio:16/9;background:#09285b;"></video>`
              : (posterSrc ? `<img src="${esc(posterSrc)}" alt="${esc(s.name)}" style="width:100%;aspect-ratio:16/9;object-fit:cover;">` : ""));

        const factsHtml = Array.isArray(s.facts) && s.facts.length
          ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;">${s.facts.map((f) => `<span style="font-size:12px;background:#fff5df;color:#09285b;padding:4px 9px;border-radius:6px;font-weight:700;">${esc(f[0])}: ${esc(f[1])}</span>`).join("")}</div>`
          : "";

        art.innerHTML = `
          ${mediaHtml}
          <div style="padding:18px 20px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <h3 style="margin:0;color:#09285b;font-size:18px;"></h3>
              <span style="font-size:11px;font-weight:800;background:#fff3d5;color:#09285b;padding:3px 9px;border-radius:999px;">${esc(s.group || "Global")}</span>
            </div>
            <p style="margin:0;font-size:13.5px;line-height:1.6;color:#475569;"></p>
            ${factsHtml}
          </div>`;
        art.querySelector("h3").textContent = s.name;
        art.querySelector("p").textContent = s.headline || "";
        grid.appendChild(art);
      });
    }

    if (searchEl) searchEl.addEventListener("input", renderStories);
    renderStories();
  } catch (err) {
    console.error("[MSA Public Sync] Testimonials page sync failed:", err);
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

    const searchEl = cloneToStripListeners(document.getElementById("resourceSearch"));
    const filtersEl = document.getElementById("filters");
    const noResEl = document.getElementById("noResults");
    let activeCat = "All";

    function renderGuides() {
      const q = (searchEl?.value || "").trim().toLowerCase();
      const filtered = data.filter((g) => {
        const cat = (g.category || "Planning").toLowerCase();
        const fOk = activeCat === "All" || cat.includes(activeCat.toLowerCase());
        const qOk = !q || `${g.title} ${g.summary} ${g.category}`.toLowerCase().includes(q);
        return fOk && qOk;
      });
      grid.innerHTML = "";
      if (noResEl) noResEl.style.display = filtered.length ? "none" : "block";
      filtered.forEach((g) => {
        const art = document.createElement("article");
        art.className = "service resource";
        art.dataset.category = g.category || "Planning";
        art.dataset.search = `${g.title} ${g.summary}`.toLowerCase();
        art.innerHTML = `
          <div class="symbol">📘</div>
          <div class="mini">${esc((g.category || "Guide").toUpperCase())}</div>
          <h3></h3>
          <p></p>
          <a href="${esc(relUrl(g.linkUrl || "../contact/index.html#enquiry", basePrefix))}">Ask an MSA advisor &rarr;</a>`;
        art.querySelector("h3").textContent = g.title;
        art.querySelector("p").textContent = g.summary;
        grid.appendChild(art);
      });
    }

    if (searchEl) searchEl.addEventListener("input", renderGuides);
    if (filtersEl) {
      filtersEl.querySelectorAll("button").forEach((btn) => {
        const fresh = cloneToStripListeners(btn);
        fresh.addEventListener("click", () => {
          activeCat = fresh.dataset.filter || fresh.textContent.trim() || "All";
          filtersEl.querySelectorAll("button").forEach((b) => b.classList.toggle("selected", b === fresh));
          renderGuides();
        });
      });
    }
    renderGuides();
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
    grid.innerHTML = "";
    items.forEach((s) => {
      const art = document.createElement("article");
      art.className = "service";
      const link = isInst ? "../contact/index.html#enquiry" : "#contact";
      const label = isInst ? "Discuss this service →" : "Talk to a counsellor →";
      art.innerHTML = `<div class="symbol">✦</div><h3></h3><p></p><a href="${link}">${label}</a>`;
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
    const teamGrid = document.querySelector("#msa-directors .grid4, #msa-directors .grid, #our-team .grid4, #our-team .grid");
    if (!teamGrid) return;
    teamGrid.innerHTML = "";
    data.forEach((m) => {
      const art = document.createElement("article");
      art.className = "card diagonal-profile";
      art.innerHTML = `
        <div class="photo">${m.photoUrl ? `<img src="${esc(relUrl(m.photoUrl, basePrefix))}" alt="" loading="lazy">` : ""}</div>
        <div class="body">
          <h3></h3>
          <p class="role"></p>
          ${m.qualification ? `<p class="cred"></p>` : ""}
          <p class="bio"></p>
        </div>`;
      const img = art.querySelector("img");
      if (img) img.alt = m.name;
      art.querySelector("h3").textContent = m.name;
      art.querySelector(".role").textContent = m.role;
      const cred = art.querySelector(".cred");
      if (cred) cred.textContent = m.qualification;
      art.querySelector(".bio").textContent = m.bio;
      teamGrid.appendChild(art);
    });
  } catch (err) {
    console.error("[MSA Public Sync] About/Team sync failed:", err);
  }
}

function isLikelySpamEnquiry(payload) {
  const name = String(payload.name || "").trim();
  const email = String(payload.email || "").trim().toLowerCase();
  const msg = String(payload.message || "").trim();
  if (/@(vtext\.com|txt\.att\.net|tmomail\.net|messaging\.sprintpcs\.com|sms\.myboostmobile\.com)$/.test(email)) return true;
  if (email.endsWith("@gmail.com") && (email.split("@")[0].split(".").length - 1) >= 4) return true;
  if (/^\d{7,}$/.test(msg)) return true;
  if (name && !/\s/.test(name) && name.length >= 12 && (name.slice(1).match(/[A-Z]/g) || []).length >= 3) return true;
  if (msg && !/\s/.test(msg) && msg.length >= 12 && (msg.slice(1).match(/[A-Z]/g) || []).length >= 3) return true;
  const words = name.toLowerCase().split(/\s+/).map((w) => w.replace(/[^a-z]/g, "")).filter(Boolean);
  for (const w of words) {
    if (w.length >= 5 && !/[aeiou]/.test(w)) return true;
    if (/[bcdfghjklmnpqrstvwxyz]{5,}/.test(w)) return true;
  }
  return false;
}

function wireEnquiryForms() {
  const forms = document.querySelectorAll("form[data-msa-enquiry], #enquiryForm, #consultation");
  forms.forEach((form) => {
    if (form.dataset.msaWired === "1") return;
    form.dataset.msaWired = "1";
    const loadedAt = Date.now();

    // Inject invisible honeypot field to trap automated form bots
    if (!form.querySelector('input[name="msa_hp_website"]')) {
      const hp = document.createElement("input");
      hp.type = "text";
      hp.name = "msa_hp_website";
      hp.tabIndex = -1;
      hp.autocomplete = "off";
      hp.setAttribute("aria-hidden", "true");
      hp.style.cssText = "position:absolute;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;";
      form.appendChild(hp);
    }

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
      const honeypot = getVal('input[name="msa_hp_website"]');
      const payload = {
        name: getVal('[name="name"], #fullname, #name'),
        email: getVal('[name="email"], #email'),
        phone: getVal('[name="phone"], #phone'),
        country: getVal('[name="country"], [name="destination"], #destination'),
        message: getVal('[name="message"], #message'),
        sourcePage: form.dataset.msaEnquiry || window.location.pathname
      };
      const interest = getVal('[name="interest"], #interest, #type');

      const buildBookUrl = () => {
        const bp = getBasePrefix();
        const params = new URLSearchParams();
        if (payload.name) params.set("name", payload.name);
        if (payload.email) params.set("email", payload.email);
        if (payload.phone) params.set("phone", payload.phone);
        if (interest) params.set("interest", interest);
        const noteParts = [];
        if (payload.country && payload.country !== "Not decided") noteParts.push(`Destination: ${payload.country}`);
        if (payload.message) noteParts.push(payload.message);
        if (noteParts.length) params.set("notes", noteParts.join(" | "));
        const qs = params.toString();
        return `${bp}book-appointment.html${qs ? `?${qs}` : ""}`;
      };

      const targetUrl = buildBookUrl();
      statusEl.textContent = "Redirecting to appointment booking...";

      const isBot = Boolean(honeypot) || (Date.now() - loadedAt < 2000) || isLikelySpamEnquiry(payload);
      if (!isBot && payload.name && (payload.phone || payload.email)) {
        try {
          await Promise.race([
            submitPublicEnquiry(payload).catch((err) => console.error("[MSA Enquiry] Submit failed:", err)),
            new Promise((resolve) => setTimeout(resolve, 250))
          ]);
        } catch (err) {
          console.error("[MSA Enquiry] Submit failed:", err);
        }
      }
      window.location.href = targetUrl;
    }, true);
  });
}

(async function bootPublicSync() {
  const basePrefix = getBasePrefix();
  try {
    const { data: site } = await loadSiteContent(basePrefix);
    await hydrateBanner(basePrefix, site);
    hydrateContactText(site);
    await hydrateAboutPage(basePrefix, site);
  } catch (err) {
    console.error("[MSA Public Sync] Site content load failed:", err);
  }
  hydrateDestinationsPage(basePrefix);
  hydrateTestimonialsPage(basePrefix);
  hydrateResourcesPage(basePrefix);
  hydrateServicesPages(basePrefix);
  hydrateFaqs(basePrefix);
  wireEnquiryForms();
})();
