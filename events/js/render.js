/**
 * @fileoverview DOM rendering for event cards, filter counts, sliding indicator, and empty states.
 */

import { MSA_CONFIG } from './config.js';
import { escapeHtml, formatDateBadge, formatFullDate, formatTimeRange } from './utils.js';
import { highlightMatch } from './search.js';

/**
 * Renders the HTML markup for a single event card.
 * @param {object} event
 * @param {string} query
 * @param {number} index
 * @returns {string}
 */
function renderCardMarkup(event, query, index, activeCategory = 'all') {
  const tz = event.timezone || MSA_CONFIG.TIMEZONE;
  const { day, month } = formatDateBadge(event.startDateTime, tz);
  const isPastEvent = Boolean(event.isPast && !event.__isPastDemoSample);
  const timeOrDateDisplay = isPastEvent
    ? formatFullDate(event.date || event.startDateTime, tz)
    : (event.timeLabel || formatTimeRange(event.startDateTime, event.endDateTime, tz));
  const isLiveWebinar = event.format === 'online';
  const ctaLabel = isPastEvent
    ? 'View Event'
    : (event.cta?.label && event.cta.label.toLowerCase() !== 'view event' ? event.cta.label : 'Register Now');
  const rawCtaUrl = isPastEvent
    ? `index.html?event=${encodeURIComponent(event.slug || event.id)}`
    : (event.cta?.url && event.cta.url !== '#book-appointment' ? event.cta.url : '../contact/index.html');
  const ctaUrl =
    isPastEvent && activeCategory === 'past' && !rawCtaUrl.startsWith('#') && !rawCtaUrl.startsWith('http')
      ? `${rawCtaUrl}${rawCtaUrl.includes('?') ? '&' : '?'}from=past`
      : rawCtaUrl;
  const isExternal = Boolean(!isPastEvent && /^https?:/i.test(ctaUrl));
  const isDetailNavigation = isPastEvent && !ctaUrl.startsWith('#');

  const titleHtml = highlightMatch(event.title, query);
  const descHtml = highlightMatch(event.description, query);
  const locationHtml = highlightMatch(event.venue || event.location?.name || 'MSA Vadodara Centre', query);
  const capacityHtml = event.capacityNote ? highlightMatch(event.capacityNote, query) : '';

  const rawCoverSrc = event.coverImage || event.image?.src || '';
  const coverSrc = /^https?:|^data:/i.test(rawCoverSrc)
    ? rawCoverSrc
    : rawCoverSrc.replace(/^events\//, '');
  const coverAlt = event.image?.alt || event.title;
  const mediaMarkup = coverSrc
    ? `<img
        class="msa-card__img"
        src="${escapeHtml(coverSrc)}"
        alt="${escapeHtml(coverAlt)}"
        width="640"
        height="400"
        loading="eager"
        decoding="async"
        onerror="this.style.display='none';this.nextElementSibling.hidden=false;"
      />
      <div class="msa-card__placeholder" hidden>
        <span>Event cover photo coming soon</span>
      </div>`
    : `<div class="msa-card__placeholder">
        <span>Event cover photo coming soon</span>
      </div>`;

  const badgeLabel = isPastEvent ? 'Past Event' : event.type;
  const badgeClass = isPastEvent
    ? 'msa-card__badge msa-card__badge--past'
    : `msa-card__badge ${isLiveWebinar ? 'msa-card__badge--live' : ''}`;

  const sampleBanner = event.__isPastDemoSample
    ? `<div class="msa-card__sample-banner">SAMPLE – NOT A REAL EVENT</div>`
    : '';

  const demoTag =
    MSA_CONFIG.SHOW_DEMO_BADGE && event.isDemo
      ? `<span class="msa-card__demo-tag" title="Demonstration event record">Demo data</span>`
      : '';

  return `
    <div class="msa-card-slot is-entering" style="--stagger:${Math.min(index, 8)}">
      <article class="msa-card${isPastEvent ? ' msa-card--past' : ''}">
        ${sampleBanner}
        <div class="msa-card__media">
          ${mediaMarkup}
          <time class="msa-card__date" datetime="${escapeHtml(event.startDateTime)}">
            <span class="msa-card__day">${escapeHtml(day)}</span>
            <span class="msa-card__month">${escapeHtml(month)}</span>
          </time>
          <span class="${badgeClass}">
            ${escapeHtml(badgeLabel)}
          </span>
          ${demoTag}
        </div>

        <div class="msa-card__body">
          <h3 class="msa-card__title">${titleHtml}</h3>
          <p class="msa-card__desc">${descHtml}</p>

          <div class="msa-card__divider" aria-hidden="true"></div>

          <ul class="msa-card__meta-list">
            <li class="msa-card__meta-item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>${locationHtml}</span>
            </li>
            <li class="msa-card__meta-item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <span>${escapeHtml(timeOrDateDisplay)}</span>
            </li>
            ${
              capacityHtml
                ? `<li class="msa-card__meta-item">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                    <span>${capacityHtml}</span>
                  </li>`
                : ''
            }
          </ul>

          <div class="msa-card__divider" aria-hidden="true"></div>

          <div class="msa-card__footer">
            <a
              class="msa-btn msa-btn--primary msa-btn--block"
              href="${escapeHtml(ctaUrl)}"
              aria-label="${escapeHtml(ctaLabel)} for ${escapeHtml(event.title)}"
              ${
                isExternal
                  ? 'target="_blank" rel="noopener noreferrer"'
                  : isDetailNavigation
                  ? `data-event-slug="${escapeHtml(event.slug)}"`
                  : ''
              }
              data-event-title="${escapeHtml(event.title)}"
            >
              <span>${escapeHtml(ctaLabel)}</span>
              <span class="msa-btn__arrow msa-btn__arrow--ne" aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </article>
    </div>
  `;
}

/**
 * Renders an empty state tailored to the active category or search query.
 * @param {{ category: string, query: string }} state
 * @returns {string}
 */
function renderEmptyState({ category, query }) {
  const trimmedQuery = query.trim();

  if (trimmedQuery) {
    return `
      <div class="msa-empty-state" role="status">
        <div class="msa-empty-state__icon" aria-hidden="true">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </div>
        <h3 class="msa-empty-state__title">No events match "${escapeHtml(trimmedQuery)}"</h3>
        <p class="msa-empty-state__desc">
          Try a broader keyword (such as "IELTS", "UK", "Vadodara", or "Webinar") or reset the active category filter.
        </p>
        <div class="msa-empty-state__actions">
          <button type="button" class="msa-btn msa-btn--primary" data-action="reset-filters">
            Reset filters
          </button>
        </div>
      </div>
    `;
  }

  if (category === 'past') {
    return `
      <div class="msa-empty-state" role="status">
        <div class="msa-empty-state__icon" aria-hidden="true">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
        </div>
        <h3 class="msa-empty-state__title">Past highlights are coming soon</h3>
        <p class="msa-empty-state__desc">
          We're preparing recaps from our sessions. Check back soon, or explore our upcoming events.
        </p>
        <div class="msa-empty-state__actions">
          <button type="button" class="msa-btn msa-btn--primary" data-action="show-upcoming">
            View Upcoming Events
          </button>
          <a class="msa-btn msa-btn--ghost-navy" href="mailto:connect@mystoryabroad.com?subject=MSA%20Session%20Updates">
            Get Notified
          </a>
        </div>
        <form class="msa-notify-demo" id="msa-notify-demo-form">
          <label class="msa-notify-demo__label" for="msa-notify-email">
            Get notified when recaps are published (Prototype Demo)
          </label>
          <div class="msa-notify-demo__row">
            <input
              id="msa-notify-email"
              class="msa-notify-demo__input"
              type="email"
              placeholder="you@example.com"
              aria-describedby="msa-notify-note"
            />
            <button type="submit" class="msa-btn msa-btn--ghost-navy msa-btn--sm">Notify Me</button>
          </div>
          <p class="msa-notify-demo__note" id="msa-notify-note">
            Prototype demo field — no email is stored or sent without a live backend.
          </p>
        </form>
      </div>
    `;
  }

  return `
    <div class="msa-empty-state" role="status">
      <div class="msa-empty-state__icon" aria-hidden="true">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </div>
      <h3 class="msa-empty-state__title">No sessions currently listed in this category</h3>
      <p class="msa-empty-state__desc">
        New webinars and in-person workshops are scheduled regularly. Book a 1-on-1 counselling session anytime.
      </p>
      <div class="msa-empty-state__actions">
        <button type="button" class="msa-btn msa-btn--ghost-navy" data-action="reset-filters">
          View All Events
        </button>
        <a class="msa-btn msa-btn--primary" href="#book-appointment" data-demo-modal="appointment">
          Book an Appointment <span class="msa-btn__arrow msa-btn__arrow--ne" aria-hidden="true">↗</span>
        </a>
      </div>
    </div>
  `;
}

/**
 * Updates the category pill active states, badge counts, and sliding indicator.
 * Guarantees exactly one pill is active at a time.
 * @param {string} activeCategory
 * @param {Record<string, number>} counts
 */
export function updateFilterUI(activeCategory, counts) {
  const pills = document.querySelectorAll('.msa-filter-pill');
  let activePill = null;

  pills.forEach((pill) => {
    const cat = pill.dataset.category;
    const isActive = cat === activeCategory;
    pill.classList.toggle('is-active', isActive);
    pill.setAttribute('aria-selected', String(isActive));
    if (isActive) activePill = pill;

    const countEl = pill.querySelector('[data-count-for]');
    if (countEl && typeof counts[cat] === 'number') {
      countEl.textContent = String(counts[cat]);
    }
  });

  positionFilterIndicator(activePill);
}

/**
 * Positions the sliding active pill background indicator smoothly.
 * @param {HTMLElement | null} activePill
 */
export function positionFilterIndicator(activePill) {
  const indicator = document.getElementById('msa-filter-indicator');
  if (!indicator || !activePill) return;

  indicator.style.width = `${activePill.offsetWidth}px`;
  indicator.style.transform = `translateX(${activePill.offsetLeft}px)`;
}

/**
 * Renders the filtered event cards into #msa-events-grid and updates live results meta.
 * @param {Array<object>} filteredEvents
 * @param {{ category: string, query: string }} state
 * @param {() => void} [onAfterRender]
 */
export function renderEventsView(filteredEvents, state, onAfterRender) {
  const grid = document.getElementById('msa-events-grid');
  const metaEl = document.getElementById('msa-results-meta');
  const clearAllBtn = document.getElementById('msa-clear-all');
  if (!grid || !metaEl) return;

  const count = filteredEvents.length;
  const noun = count === 1 ? 'event' : 'events';
  const hasActiveFilter = state.category !== 'all' || state.query.trim().length > 0;

  metaEl.innerHTML = `Showing <strong>${count}</strong> ${noun}${
    state.query.trim() ? ` matching "${escapeHtml(state.query.trim())}"` : ''
  }`;

  if (clearAllBtn) {
    clearAllBtn.hidden = !hasActiveFilter;
  }

  const updateDOM = () => {
    if (count === 0) {
      grid.innerHTML = renderEmptyState(state);
    } else {
      grid.innerHTML = filteredEvents
        .map((evt, idx) => renderCardMarkup(evt, state.query, idx, state.category))
        .join('');
    }
    onAfterRender?.();
  };

  // Use native View Transitions API when available and motion is allowed
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (typeof document.startViewTransition === 'function' && !reduced && grid.childElementCount > 0) {
    document.startViewTransition(updateDOM);
  } else {
    updateDOM();
  }
}
