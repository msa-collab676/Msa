/**
 * @fileoverview Shared utility helpers for MSA Events & Webinars.
 */

/**
 * Escapes HTML special characters to prevent injection when rendering user input.
 * @param {string} str
 * @returns {string}
 */
export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Normalizes text for case-insensitive, diacritic-insensitive search matching.
 * @param {string} str
 * @returns {string}
 */
export function normalizeText(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Creates a debounced version of a callback.
 * @template {(...args: any[]) => void} T
 * @param {T} fn
 * @param {number} wait
 * @returns {T}
 */
export function debounce(fn, wait = 200) {
  let timerId = null;
  return /** @type {T} */ ((...args) => {
    window.clearTimeout(timerId);
    timerId = window.setTimeout(() => fn(...args), wait);
  });
}

/**
 * Checks whether the user prefers reduced motion.
 * @returns {boolean}
 */
export function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/**
 * Checks whether the browser reports Save-Data or a slow 2G connection.
 * @returns {boolean}
 */
export function isConstrainedConnection() {
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!conn) return false;
  if (conn.saveData) return true;
  return conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g';
}

/**
 * Returns the reference "now" Date, respecting an optional ?now=YYYY-MM-DD QA param.
 * @returns {Date}
 */
export function getReferenceNow() {
  try {
    const params = new URLSearchParams(window.location.search);
    const override = params.get('now');
    if (override) {
      const parsed = new Date(override.includes('T') ? override : `${override}T12:00:00+05:30`);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed;
      }
    }
  } catch {
    // Ignore malformed URL parameters
  }
  return new Date();
}

/**
 * Extracts day and short uppercase month in Asia/Kolkata for the card date badge.
 * @param {string} isoString
 * @param {string} timezone
 * @returns {{ day: string, month: string }}
 */
export function formatDateBadge(isoString, timezone = 'Asia/Kolkata') {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return { day: '--', month: 'TBD' };
  }
  const day = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    timeZone: timezone,
  }).format(date);

  const month = new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    timeZone: timezone,
  })
    .format(date)
    .toUpperCase();

  return { day, month };
}

/**
 * Formats an ISO date/datetime string as "01 December 2026".
 * @param {string} isoString
 * @param {string} timezone
 * @returns {string}
 */
export function formatFullDate(isoString, timezone = 'Asia/Kolkata') {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: timezone,
  }).format(date);
}

/**
 * Formats an event's start–end time range in IST.
 * @param {string} startIso
 * @param {string} endIso
 * @param {string} timezone
 * @returns {string}
 */
export function formatTimeRange(startIso, endIso, timezone = 'Asia/Kolkata') {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime())) return 'Time TBA';

  const fmt = new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: timezone,
  });

  const startStr = fmt.format(start).replace('am', 'AM').replace('pm', 'PM');
  if (Number.isNaN(end.getTime())) return `${startStr} IST`;

  const endStr = fmt.format(end).replace('am', 'AM').replace('pm', 'PM');
  return `${startStr} – ${endStr} IST`;
}
