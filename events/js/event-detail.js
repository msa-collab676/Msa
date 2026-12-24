/**
 * @fileoverview Generic, data-driven Event Details page controller with Photo Lightbox & Video Gallery.
 */

import { loadEvents } from './data-store.js';
import { initNav } from './nav.js';
import { escapeHtml, formatFullDate } from './utils.js';
import { MSA_CONFIG } from './config.js';

/**
 * Extracts the event slug from ?slug=... or /events/<slug>/ pathname.
 * @returns {string}
 */
function resolveSlug() {
  const params = new URLSearchParams(window.location.search);
  const querySlug = params.get('slug');
  if (querySlug) return querySlug.trim();

  const match = window.location.pathname.match(/\/events\/([^/?#]+)\/?$/i);
  if (match && match[1]) {
    return decodeURIComponent(match[1]);
  }
  return '';
}

/**
 * Builds the back-to-events href, preserving Past Highlights filter when applicable.
 * @param {object | null} event
 * @returns {string}
 */
function buildBackHref(event) {
  const params = new URLSearchParams(window.location.search);
  const from = params.get('from');
  if (from === 'past' || event?.isPast) {
    return 'index.html?category=past#events';
  }
  return 'index.html#events';
}

/**
 * Renders the 404 / Not Found state when a slug does not match any event.
 * @param {HTMLElement} container
 */
function renderNotFound(container) {
  document.title = 'Event Not Found | My Story Abroad (MSA)';
  container.innerHTML = `
    <section class="msa-detail-main">
      <div class="msa-container">
        <div class="msa-empty-state msa-not-found" role="status">
          <h1 class="msa-empty-state__title">Event not found</h1>
          <p class="msa-empty-state__desc">
            The event you are looking for does not exist or may have been moved.
          </p>
          <div class="msa-empty-state__actions">
            <a class="msa-btn msa-btn--primary" href="index.html#events">
              Back to All Events
            </a>
          </div>
        </div>
      </div>
    </section>
  `;
}

/**
 * Initializes accessible Lightbox interactions (click, keyboard, swipe, focus restore).
 * @param {string[]} photos
 * @param {string} eventTitle
 */
export function initLightbox(photos, eventTitle) {
  const dialog = document.getElementById('msa-lightbox');
  const imgEl = document.getElementById('msa-lightbox-img');
  const counterEl = document.getElementById('msa-lightbox-counter');
  const prevBtn = document.getElementById('msa-lightbox-prev');
  const nextBtn = document.getElementById('msa-lightbox-next');
  const closeBtn = document.getElementById('msa-lightbox-close');
  const triggers = document.querySelectorAll('[data-lightbox-index]');

  if (!dialog || !imgEl || !counterEl || triggers.length === 0) return;

  let currentIndex = 0;
  let lastTrigger = null;
  let touchStartX = 0;

  const showAt = (idx) => {
    currentIndex = (idx + photos.length) % photos.length;
    imgEl.src = photos[currentIndex];
    imgEl.alt = `${eventTitle} photo ${currentIndex + 1}`;
    counterEl.textContent = `${currentIndex + 1} / ${photos.length}`;
  };

  const openAt = (idx, triggerEl) => {
    lastTrigger = triggerEl || document.activeElement;
    showAt(idx);
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    closeBtn?.focus();
  };

  const closeBox = () => {
    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  };

  triggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-lightbox-index') || 0);
      openAt(idx, btn);
    });
  });

  prevBtn?.addEventListener('click', () => showAt(currentIndex - 1));
  nextBtn?.addEventListener('click', () => showAt(currentIndex + 1));
  closeBtn?.addEventListener('click', closeBox);

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) closeBox();
  });

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      showAt(currentIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      showAt(currentIndex + 1);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeBox();
    }
  });

  dialog.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = e.changedTouches[0]?.clientX ?? 0;
    },
    { passive: true }
  );

  dialog.addEventListener(
    'touchend',
    (e) => {
      const endX = e.changedTouches[0]?.clientX ?? 0;
      const diff = endX - touchStartX;
      if (Math.abs(diff) > 45) {
        showAt(diff > 0 ? currentIndex - 1 : currentIndex + 1);
      }
    },
    { passive: true }
  );
}

/**
 * Renders the full event detail page for a matched event object.
 * @param {HTMLElement} container
 * @param {object} event
 * @param {{ onBack?: () => void }} [options]
 */
export function renderEventDetail(container, event, options = {}) {
  const tz = event.timezone || MSA_CONFIG.TIMEZONE;
  const formattedDate = formatFullDate(event.date || event.startDateTime, tz);
  const venue = event.venue || event.location?.name || '';
  const coverSrc = event.coverImage || event.image?.src || '';
  const photos = Array.isArray(event.photos) ? event.photos.filter(Boolean) : [];
  const videos = Array.isArray(event.videos) ? event.videos.filter((v) => v && (v.src || typeof v === 'string')) : [];
  const backHref = buildBackHref(event);

  document.title = `${event.title} | My Story Abroad (MSA)`;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && event.description) {
    metaDesc.setAttribute('content', event.description);
  }

  const coverMarkup = coverSrc
    ? `<img
        src="${escapeHtml(coverSrc)}"
        alt="${escapeHtml(event.title)}"
        onerror="this.style.display='none';this.nextElementSibling.hidden=false;"
      />
      <div class="msa-card__placeholder" hidden>
        <span>Event cover photo coming soon</span>
      </div>`
    : `<div class="msa-card__placeholder">
        <span>Event cover photo coming soon</span>
      </div>`;

  const photoGalleryMarkup =
    photos.length > 0
      ? `
        <section class="msa-gallery-section" aria-labelledby="msa-photos-heading">
          <div class="msa-gallery-section__head">
            <h2 class="msa-gallery-section__title" id="msa-photos-heading">Photo Gallery</h2>
            <span class="msa-gallery-section__count">${photos.length} ${photos.length === 1 ? 'photo' : 'photos'}</span>
          </div>
          <div class="msa-photo-grid">
            ${photos
              .map(
                (src, idx) => `
                  <button
                    type="button"
                    class="msa-photo-item"
                    data-lightbox-index="${idx}"
                    aria-label="Open ${escapeHtml(event.title)} photo ${idx + 1}"
                  >
                    <img
                      src="${escapeHtml(src)}"
                      alt="${escapeHtml(event.title)} photo ${idx + 1}"
                      loading="lazy"
                      decoding="async"
                      onerror="this.closest('.msa-photo-item').style.display='none'"
                    />
                  </button>
                `
              )
              .join('')}
          </div>
        </section>
      `
      : '';

  const videoGalleryMarkup =
    videos.length > 0
      ? `
        <section class="msa-gallery-section" aria-labelledby="msa-videos-heading">
          <div class="msa-gallery-section__head">
            <h2 class="msa-gallery-section__title" id="msa-videos-heading">Video Gallery</h2>
            <span class="msa-gallery-section__count">${videos.length} ${videos.length === 1 ? 'video' : 'videos'}</span>
          </div>
          <div class="msa-video-grid">
            ${videos
              .map((vid, idx) => {
                const src = typeof vid === 'string' ? vid : vid.src;
                const webmSrc = typeof vid === 'object' ? vid.webm : '';
                const poster = typeof vid === 'object' && vid.poster ? ` poster="${escapeHtml(vid.poster)}"` : '';
                return `
                  <div class="msa-video-card">
                    <div class="msa-video-frame">
                      <video controls preload="metadata" playsinline${poster} aria-label="${escapeHtml(event.title)} video ${idx + 1}">
                        <source src="${escapeHtml(src)}" type="video/mp4" />
                        ${webmSrc ? `<source src="${escapeHtml(webmSrc)}" type="video/webm" />` : ''}
                        Your browser does not support HTML5 video playback.
                      </video>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>
      `
      : '';

  const rawPhone = event.phone || '';
  const telHref = rawPhone ? `tel:${rawPhone.replace(/[^+\d]/g, '')}` : '';

  container.innerHTML = `
    <section class="msa-detail-hero">
      <div class="msa-container">
        <a class="msa-detail-back" href="${escapeHtml(backHref)}" data-detail-back>
          <span aria-hidden="true">←</span>
          <span>Back to Events</span>
        </a>

        <div class="msa-detail-header">
          <div>
            ${event.isPast ? `<span class="msa-detail-badge">Past Event</span>` : ''}
            <h1 class="msa-detail-title">${escapeHtml(event.title)}</h1>
            <ul class="msa-detail-meta">
              ${
                formattedDate
                  ? `<li class="msa-detail-meta__item">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                      <span>${escapeHtml(formattedDate)}</span>
                    </li>`
                  : ''
              }
              ${
                venue
                  ? `<li class="msa-detail-meta__item">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                      <span>${escapeHtml(venue)}</span>
                    </li>`
                  : ''
              }
            </ul>
          </div>

          <div class="msa-detail-cover">
            ${coverMarkup}
          </div>
        </div>
      </div>
    </section>

    <div class="msa-detail-main">
      <div class="msa-container">
        <div class="msa-detail-grid">
          <section class="msa-detail-card" aria-labelledby="msa-info-heading">
            <h2 class="msa-detail-card__heading" id="msa-info-heading">Event Information</h2>
            <p class="msa-detail-desc">${escapeHtml(event.description)}</p>
            <dl class="msa-detail-facts">
              ${
                event.organizedBy
                  ? `<div class="msa-detail-facts__row">
                      <dt>Organized by</dt>
                      <dd>${escapeHtml(event.organizedBy)}</dd>
                    </div>`
                  : ''
              }
              ${
                event.supportedBy
                  ? `<div class="msa-detail-facts__row">
                      <dt>Supported by</dt>
                      <dd>${escapeHtml(event.supportedBy)}</dd>
                    </div>`
                  : ''
              }
            </dl>
          </section>

          <section class="msa-detail-card" aria-labelledby="msa-contact-heading">
            <h2 class="msa-detail-card__heading" id="msa-contact-heading">Contact Information</h2>
            <ul class="msa-detail-contact-list">
              ${
                event.email
                  ? `<li>
                      <a class="msa-detail-contact-link" href="mailto:${escapeHtml(event.email)}">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                          <polyline points="22,6 12,13 2,6" />
                        </svg>
                        <span>${escapeHtml(event.email)}</span>
                      </a>
                    </li>`
                  : ''
              }
              ${
                rawPhone
                  ? `<li>
                      <a class="msa-detail-contact-link" href="${escapeHtml(telHref)}">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
                        </svg>
                        <span>${escapeHtml(rawPhone)}</span>
                      </a>
                    </li>`
                  : ''
              }
            </ul>
          </section>
        </div>

        ${photoGalleryMarkup}
        ${videoGalleryMarkup}
      </div>
    </div>

    ${
      photos.length > 0
        ? `<dialog class="msa-lightbox" id="msa-lightbox" aria-label="Photo gallery lightbox">
            <div class="msa-lightbox__shell">
              <div class="msa-lightbox__toolbar">
                <span id="msa-lightbox-counter">1 / ${photos.length}</span>
                <button type="button" class="msa-lightbox__btn" id="msa-lightbox-close" aria-label="Close lightbox">×</button>
              </div>
              <div class="msa-lightbox__stage">
                <button type="button" class="msa-lightbox__btn msa-lightbox__nav msa-lightbox__nav--prev" id="msa-lightbox-prev" aria-label="Previous photo">‹</button>
                <img class="msa-lightbox__img" id="msa-lightbox-img" src="" alt="" />
                <button type="button" class="msa-lightbox__btn msa-lightbox__nav msa-lightbox__nav--next" id="msa-lightbox-next" aria-label="Next photo">›</button>
              </div>
            </div>
          </dialog>`
        : ''
    }
  `;

  if (photos.length > 0) {
    initLightbox(photos, event.title);
  }

  if (typeof options.onBack === 'function') {
    const backLink = container.querySelector('[data-detail-back]');
    backLink?.addEventListener('click', (e) => {
      e.preventDefault();
      options.onBack();
    });
  }
}

async function bootstrapDetail() {
  initNav();
  const root = document.getElementById('msa-event-detail-root');
  if (!root) return;

  const slug = resolveSlug();
  if (!slug) {
    renderNotFound(root);
    return;
  }

  try {
    const { events } = await loadEvents('data/events.json');
    const matched = events.find((e) => e.slug === slug || e.id === slug);
    if (!matched) {
      renderNotFound(root);
      return;
    }
    renderEventDetail(root, matched);
  } catch (err) {
    console.error('[MSA Event Detail] Failed to load event:', err);
    renderNotFound(root);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapDetail);
} else {
  bootstrapDetail();
}
