/**
 * @fileoverview Pure category filtering, sorting, and count computation functions.
 */

export const VALID_CATEGORIES = Object.freeze([
  'all',
  'upcoming',
  'online',
  'in-person',
  'past',
]);

/**
 * Determines whether a past event is eligible for Past Highlights.
 * Demo upcoming items are never shown in Past Highlights unless explicitly tagged as ?demo=past QA sample.
 * @param {object} event
 * @returns {boolean}
 */
export function isEligiblePastEvent(event) {
  return Boolean(event.isPast && (event.isDemo !== true || event.__isPastDemoSample));
}

/**
 * Filters and sorts events for a given category tab.
 * @param {Array<object>} events
 * @param {string} category
 * @returns {Array<object>}
 */
export function filterByCategory(events, category) {
  const safeCat = VALID_CATEGORIES.includes(category) ? category : 'all';

  if (safeCat === 'upcoming') {
    return events
      .filter((e) => e.isUpcoming)
      .sort((a, b) => a.startMs - b.startMs);
  }

  if (safeCat === 'online') {
    return events
      .filter((e) => e.isUpcoming && e.format === 'online')
      .sort((a, b) => a.startMs - b.startMs);
  }

  if (safeCat === 'in-person') {
    return events
      .filter((e) => e.isUpcoming && e.format === 'in-person')
      .sort((a, b) => a.startMs - b.startMs);
  }

  if (safeCat === 'past') {
    return events
      .filter(isEligiblePastEvent)
      .sort((a, b) => b.startMs - a.startMs);
  }

  // 'all': upcoming first (soonest -> latest), then eligible past (most recent first)
  const upcoming = events
    .filter((e) => e.isUpcoming)
    .sort((a, b) => a.startMs - b.startMs);
  const past = events
    .filter(isEligiblePastEvent)
    .sort((a, b) => b.startMs - a.startMs);

  return [...upcoming, ...past];
}

/**
 * Computes item counts for each of the five category pills.
 * @param {Array<object>} events
 * @returns {{ all: number, upcoming: number, online: number, 'in-person': number, past: number }}
 */
export function computeCategoryCounts(events) {
  const upcoming = events.filter((e) => e.isUpcoming);
  const past = events.filter(isEligiblePastEvent);
  const online = upcoming.filter((e) => e.format === 'online');
  const inPerson = upcoming.filter((e) => e.format === 'in-person');

  return {
    all: upcoming.length + past.length,
    upcoming: upcoming.length,
    online: online.length,
    'in-person': inPerson.length,
    past: past.length,
  };
}
