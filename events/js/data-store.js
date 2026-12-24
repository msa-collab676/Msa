/**
 * @fileoverview Data store for loading, validating, and date-classifying MSA events.
 */

import { MSA_CONFIG } from './config.js';
import { getReferenceNow } from './utils.js';

/**
 * Developer-only sample past records injected ONLY when ?demo=past is present
 * and MSA_CONFIG.ENABLE_PAST_DEMO is true. Never displayed by default.
 */
const DEV_PAST_SAMPLES = [
  {
    id: 'sample-past-1',
    slug: 'sample-past-uk-fair',
    title: 'SAMPLE – NOT A REAL EVENT (UK Admissions Recap Layout)',
    type: 'In-Person Seminar',
    format: 'in-person',
    category: 'seminar',
    startDateTime: '2026-10-18T11:00:00+05:30',
    endDateTime: '2026-10-18T13:30:00+05:30',
    timezone: 'Asia/Kolkata',
    description:
      'Developer layout test card only (?demo=past). Demonstrates how completed real events will appear once published in events.json.',
    location: {
      name: 'Sample Venue — Test Layout Only',
      mapUrl: null,
      onlineLink: null,
    },
    capacityNote: 'Sample Past Record (Demo Toggle)',
    countries: ['UK'],
    speakers: [],
    tags: ['sample', 'layout test'],
    image: {
      src: 'assets/img/events/uk-ireland-admissions.jpg',
      alt: 'Sample layout card for past event testing',
    },
    cta: {
      label: 'Sample Recap Link',
      url: '#book-appointment',
      external: false,
    },
    isDemo: false,
    __isPastDemoSample: true,
  },
];

/**
 * Classifies an event as upcoming or past purely from its endDateTime vs reference "now".
 * @param {object} rawEvent
 * @param {Date} now
 * @returns {object}
 */
export function classifyEvent(rawEvent, now = getReferenceNow()) {
  const endMs = new Date(rawEvent.endDateTime).getTime();
  const startMs = new Date(rawEvent.startDateTime).getTime();
  const nowMs = now.getTime();
  const isPast = rawEvent.status === 'past' || (!Number.isNaN(endMs) && endMs < nowMs);
  const isUpcoming = !isPast;

  return {
    ...rawEvent,
    startMs: Number.isNaN(startMs) ? 0 : startMs,
    endMs: Number.isNaN(endMs) ? 0 : endMs,
    isPast,
    isUpcoming,
  };
}

/**
 * Re-evaluates all events against a fresh timestamp.
 * @param {Array<object>} events
 * @param {Date} [now]
 * @returns {Array<object>}
 */
export function reclassifyEvents(events, now = getReferenceNow()) {
  return events.map((evt) => classifyEvent(evt, now));
}

/**
 * Fetches and validates the events dataset from MSA_CONFIG.DATA_URL.
 * @returns {Promise<{ events: Array<object>, pastDemoActive: boolean }>}
 */
export async function loadEvents(dataUrl = MSA_CONFIG.DATA_URL) {
  let payload;
  if (Array.isArray(window.__MSA_EVENTS_DATA__)) {
    payload = window.__MSA_EVENTS_DATA__;
  } else {
    const response = await fetch(dataUrl, { cache: 'no-cache' });
    if (!response.ok) {
      throw new Error(`Failed to fetch events (${response.status})`);
    }
    payload = await response.json();
  }
  if (!Array.isArray(payload)) {
    throw new Error('Events payload must be a JSON array.');
  }

  const now = getReferenceNow();
  const validEvents = payload
    .filter((item) => item && item.id && item.title && item.startDateTime && item.endDateTime)
    .map((item) => classifyEvent(item, now));

  const params = new URLSearchParams(window.location.search);
  const pastDemoActive = MSA_CONFIG.ENABLE_PAST_DEMO && params.get('demo') === 'past';

  if (pastDemoActive) {
    DEV_PAST_SAMPLES.forEach((sample) => {
      validEvents.push(classifyEvent(sample, now));
    });
  }

  return { events: validEvents, pastDemoActive };
}
