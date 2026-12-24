/**
 * @fileoverview Entry point for My Story Abroad (MSA) Events & Webinars prototype.
 * Coordinates state ({ category, query }), URL sync, data loading, rendering, and effects.
 */

import { MSA_CONFIG } from './config.js';
import { loadEvents, reclassifyEvents } from './data-store.js';
import { VALID_CATEGORIES, computeCategoryCounts, filterByCategory } from './filters.js';
import { matchesSearch } from './search.js';
import { positionFilterIndicator, renderEventsView, updateFilterUI } from './render.js';
import { initLightbox, renderEventDetail } from './event-detail.js';
import { escapeHtml } from './utils.js';
/* 3D pointer tilt removed: card hover effects (Lift+Shadow, Image Zoom, Gradient Border) are CSS-only. */
import { initVideoBackground } from './video-bg.js';
import { initHeroTimeline } from './hero-timeline.js';
import { initScrollReveal } from './scroll-reveal.js';
import { initNav } from './nav.js';
import { debounce, getReferenceNow } from './utils.js';

/**
 * Reads initial filter & search state from URL query parameters.
 * @returns {{ category: string, query: string }}
 */
function readStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const rawCategory = params.get('category') || 'all';
  const category = VALID_CATEGORIES.includes(rawCategory) ? rawCategory : 'all';
  const query = params.get('q') || '';
  const eventSlug = params.get('event') || '';
  return { category, query, eventSlug };
}

/**
 * Syncs { category, query, eventSlug } to the URL query string without reloading.
 * Preserves QA params like ?demo=past or ?now=... when present.
 * @param {{ category: string, query: string, eventSlug?: string }} state
 */
function writeStateToUrl(state) {
  const url = new URL(window.location.href);
  if (state.category && state.category !== 'all') {
    url.searchParams.set('category', state.category);
  } else {
    url.searchParams.delete('category');
  }

  if (state.query.trim()) {
    url.searchParams.set('q', state.query.trim());
  } else {
    url.searchParams.delete('q');
  }

  if (state.eventSlug) {
    url.searchParams.set('event', state.eventSlug);
  } else {
    url.searchParams.delete('event');
  }

  try {
    window.history.pushState({ ...state }, '', url.toString());
  } catch {
    // Ignore history restrictions on file:// origins
  }
}

/**
 * Bootstraps the application once DOM is ready.
 */
async function bootstrap() {
  initNav();
  initScrollReveal();
  const heroTextController = initHeroTimeline();
  initVideoBackground(heroTextController);

  const searchInput = document.getElementById('msa-event-search');
  const searchClearBtn = document.getElementById('msa-search-clear');
  const clearAllBtn = document.getElementById('msa-clear-all');
  const filterBar = document.getElementById('msa-filter-pills');
  const filterBarWrap = document.querySelector('.msa-filter-bar');
  const eventsMetaWrap = document.querySelector('.msa-events-meta');
  const eventsListView = document.getElementById('msa-events-list-view');
  const pastMediaShowcaseEl = document.getElementById('msa-past-media-showcase');
  const inlineDetailEl = document.getElementById('msa-inline-event-detail');
  const grid = document.getElementById('msa-events-grid');

  let allEvents = [];
  const state = readStateFromUrl();

  const closeInlineDetail = (updateUrl = true) => {
    if (!inlineDetailEl) return;
    inlineDetailEl.hidden = true;
    inlineDetailEl.innerHTML = '';
    if (filterBarWrap) filterBarWrap.hidden = false;
    if (eventsMetaWrap) eventsMetaWrap.hidden = false;
    if (eventsListView) eventsListView.hidden = false;
    state.eventSlug = '';
    if (updateUrl) writeStateToUrl(state);
    document.title = 'Events & Webinars | My Story Abroad (MSA) — Vadodara';
  };

  const openInlineDetail = (slug, updateUrl = true) => {
    if (!inlineDetailEl) return false;
    const matched = allEvents.find((e) => e.slug === slug || e.id === slug);
    if (!matched) return false;

    if (filterBarWrap) filterBarWrap.hidden = true;
    if (eventsMetaWrap) eventsMetaWrap.hidden = true;
    if (eventsListView) eventsListView.hidden = true;
    inlineDetailEl.hidden = false;
    state.eventSlug = matched.slug;
    if (updateUrl) writeStateToUrl(state);

    renderEventDetail(inlineDetailEl, matched, {
      onBack: () => {
        closeInlineDetail(true);
        document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' });
      },
    });
    inlineDetailEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return true;
  };

  if (searchInput) {
    searchInput.value = state.query;
  }
  if (searchClearBtn) {
    searchClearBtn.hidden = state.query.trim().length === 0;
  }

  const renderPastMediaShowcase = (visibleEvents) => {
    if (!pastMediaShowcaseEl) return;
    if (state.category !== 'past' || visibleEvents.length === 0) {
      pastMediaShowcaseEl.hidden = true;
      pastMediaShowcaseEl.innerHTML = '';
      return;
    }

    const withMedia = visibleEvents.filter(
      (evt) => (Array.isArray(evt.photos) && evt.photos.length > 0) || (Array.isArray(evt.videos) && evt.videos.length > 0)
    );
    if (withMedia.length === 0) {
      pastMediaShowcaseEl.hidden = true;
      pastMediaShowcaseEl.innerHTML = '';
      return;
    }

    const evt = withMedia[0];
    const photos = Array.isArray(evt.photos) ? evt.photos.filter(Boolean) : [];
    const videos = Array.isArray(evt.videos) ? evt.videos.filter((v) => v && (v.src || typeof v === 'string')) : [];

    pastMediaShowcaseEl.hidden = false;
    pastMediaShowcaseEl.innerHTML = `
      ${
        photos.length > 0
          ? `<section class="msa-gallery-section" aria-labelledby="msa-past-photos-heading">
              <div class="msa-gallery-section__head">
                <h3 class="msa-gallery-section__title" id="msa-past-photos-heading">${escapeHtml(evt.title)} — Photo Gallery</h3>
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
                        aria-label="Open ${escapeHtml(evt.title)} photo ${idx + 1}"
                      >
                        <img
                          src="${escapeHtml(src)}"
                          alt="${escapeHtml(evt.title)} photo ${idx + 1}"
                          loading="lazy"
                          decoding="async"
                          onerror="this.closest('.msa-photo-item').style.display='none'"
                        />
                      </button>
                    `
                  )
                  .join('')}
              </div>
            </section>`
          : ''
      }
      ${
        videos.length > 0
          ? `<section class="msa-gallery-section" aria-labelledby="msa-past-videos-heading">
              <div class="msa-gallery-section__head">
                <h3 class="msa-gallery-section__title" id="msa-past-videos-heading">${escapeHtml(evt.title)} — Video Highlights</h3>
                <span class="msa-gallery-section__count">${videos.length} ${videos.length === 1 ? 'video' : 'videos'}</span>
              </div>
              <div class="msa-video-grid">
                ${videos
                  .map((vid, idx) => {
                    const src = typeof vid === 'string' ? vid : vid.src;
                    return `
                      <div class="msa-video-card">
                        <div class="msa-video-frame">
                          <video controls preload="metadata" playsinline aria-label="${escapeHtml(evt.title)} video ${idx + 1}">
                            <source src="${escapeHtml(src)}" type="video/mp4" />
                            Your browser does not support HTML5 video playback.
                          </video>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </section>`
          : ''
      }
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
      initLightbox(photos, evt.title);
    }
  };

  const applyAndRender = () => {
    const counts = computeCategoryCounts(allEvents);
    updateFilterUI(state.category, counts);

    const categoryEvents = filterByCategory(allEvents, state.category);
    const visibleEvents = categoryEvents.filter((evt) => matchesSearch(evt, state.query));

    renderEventsView(visibleEvents, state);
    renderPastMediaShowcase(visibleEvents);
  };

  try {
    const result = await loadEvents();
    allEvents = result.events;
    applyAndRender();
    if (state.eventSlug) {
      openInlineDetail(state.eventSlug, false);
    }
  } catch (err) {
    console.error('[MSA Events] Failed to load events:', err);
    const metaEl = document.getElementById('msa-results-meta');
    if (metaEl) {
      metaEl.textContent = 'Unable to load events';
    }
    if (grid) {
      grid.innerHTML = `
        <div class="msa-empty-state" role="alert">
          <h3 class="msa-empty-state__title">Unable to load event schedule</h3>
          <p class="msa-empty-state__desc">
            Please ensure the prototype is served over HTTP (e.g. <code>npx serve</code> or <code>python -m http.server</code>) so <code>events.json</code> can load.
          </p>
        </div>
      `;
    }
  }

  // Category tab selection (single active pill enforced)
  filterBar?.addEventListener('click', (e) => {
    const pill = e.target.closest('.msa-filter-pill');
    if (!pill) return;
    const nextCategory = pill.dataset.category || 'all';
    if (nextCategory === state.category) return;

    state.category = nextCategory;
    writeStateToUrl(state);
    applyAndRender();
  });

  // Keyboard arrow navigation for role="tablist"
  filterBar?.addEventListener('keydown', (e) => {
    const pills = Array.from(filterBar.querySelectorAll('.msa-filter-pill'));
    const currentIdx = pills.indexOf(document.activeElement);
    if (currentIdx === -1) return;

    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      const nextIdx = (currentIdx + dir + pills.length) % pills.length;
      pills[nextIdx].focus();
      pills[nextIdx].click();
    }
  });

  // Debounced live search
  const handleSearchUpdate = debounce((value) => {
    state.query = value;
    writeStateToUrl(state);
    applyAndRender();
  }, MSA_CONFIG.SEARCH_DEBOUNCE_MS);

  searchInput?.addEventListener('input', (e) => {
    const val = e.target.value;
    if (searchClearBtn) searchClearBtn.hidden = val.length === 0;
    handleSearchUpdate(val);
  });

  // Clear search with Esc or Clear (x) button
  const clearSearch = () => {
    if (!searchInput) return;
    searchInput.value = '';
    if (searchClearBtn) searchClearBtn.hidden = true;
    state.query = '';
    writeStateToUrl(state);
    applyAndRender();
    searchInput.focus();
  };

  searchClearBtn?.addEventListener('click', clearSearch);
  searchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && searchInput.value) {
      e.preventDefault();
      clearSearch();
    }
  });

  // Clear all filters button & empty-state actions
  const resetFilters = () => {
    state.category = 'all';
    state.query = '';
    if (searchInput) searchInput.value = '';
    if (searchClearBtn) searchClearBtn.hidden = true;
    writeStateToUrl(state);
    applyAndRender();
  };

  clearAllBtn?.addEventListener('click', resetFilters);

  grid?.addEventListener('click', (e) => {
    const slugEl = e.target.closest('[data-event-slug]');
    if (slugEl) {
      e.preventDefault();
      const slug = slugEl.getAttribute('data-event-slug');
      if (slug) openInlineDetail(slug, true);
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;

    if (action === 'reset-filters') {
      resetFilters();
    } else if (action === 'show-upcoming') {
      state.category = 'upcoming';
      state.query = '';
      if (searchInput) searchInput.value = '';
      if (searchClearBtn) searchClearBtn.hidden = true;
      writeStateToUrl(state);
      applyAndRender();
    }
  });

  grid?.addEventListener('submit', (e) => {
    if (e.target.id === 'msa-notify-demo-form') {
      e.preventDefault();
      const note = document.getElementById('msa-notify-note');
      if (note) {
        note.textContent =
          'Prototype demo only — no email was submitted. Contact connect@mystoryabroad.com for live updates.';
        note.style.color = '#0A1F4D';
        note.style.fontWeight = '600';
      }
    }
  });

  // Restore state on browser back/forward
  window.addEventListener('popstate', () => {
    const next = readStateFromUrl();
    state.category = next.category;
    state.query = next.query;
    state.eventSlug = next.eventSlug;
    if (searchInput) searchInput.value = state.query;
    if (searchClearBtn) searchClearBtn.hidden = state.query.length === 0;
    applyAndRender();
    if (state.eventSlug) {
      openInlineDetail(state.eventSlug, false);
    } else {
      closeInlineDetail(false);
    }
  });

  // Re-position sliding indicator on resize
  window.addEventListener(
    'resize',
    debounce(() => {
      const activePill = filterBar?.querySelector('.msa-filter-pill.is-active');
      positionFilterIndicator(activePill);
    }, 100),
    { passive: true }
  );

  // Periodically re-evaluate event dates in Asia/Kolkata
  window.setInterval(() => {
    allEvents = reclassifyEvents(allEvents, getReferenceNow());
    applyAndRender();
  }, MSA_CONFIG.DATE_RECHECK_INTERVAL_MS);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
