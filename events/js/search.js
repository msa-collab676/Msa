/**
 * @fileoverview Multi-word, diacritic-insensitive live search and safe text highlighting.
 */

import { escapeHtml, normalizeText } from './utils.js';

/**
 * Builds a single searchable string from an event's key fields.
 * @param {object} event
 * @returns {string}
 */
function buildSearchCorpus(event) {
  const parts = [
    event.title,
    event.description,
    event.type,
    event.category,
    event.eventType,
    event.format,
    event.venue,
    event.location?.name,
    event.organizedBy,
    event.supportedBy,
    event.capacityNote,
    ...(Array.isArray(event.countries) ? event.countries : []),
    ...(Array.isArray(event.speakers) ? event.speakers : []),
    ...(Array.isArray(event.tags) ? event.tags : []),
  ];
  return normalizeText(parts.filter(Boolean).join(' '));
}

/**
 * Checks whether every whitespace-separated search term matches the event corpus (AND logic).
 * @param {object} event
 * @param {string} query
 * @returns {boolean}
 */
export function matchesSearch(event, query) {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return true;

  const terms = normalizedQuery.split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;

  const corpus = buildSearchCorpus(event);
  return terms.every((term) => corpus.includes(term));
}

/**
 * Safely escapes text and highlights matching query words using <mark class="msa-highlight">.
 * Never interprets raw HTML from either the event text or the search query.
 * @param {string} text
 * @param {string} query
 * @returns {string} Safe HTML string
 */
export function highlightMatch(text, query) {
  const raw = String(text ?? '');
  const trimmed = String(query ?? '').trim();
  if (!trimmed) return escapeHtml(raw);

  const terms = Array.from(
    new Set(
      trimmed
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2)
    )
  );

  if (terms.length === 0) return escapeHtml(raw);

  // Escape regex metacharacters in user search terms
  const escapedPatterns = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escapedPatterns.join('|')})`, 'gi');

  let result = '';
  let lastIndex = 0;
  for (const match of raw.matchAll(regex)) {
    const start = match.index ?? 0;
    result += escapeHtml(raw.slice(lastIndex, start));
    result += `<mark class="msa-highlight">${escapeHtml(match[0])}</mark>`;
    lastIndex = start + match[0].length;
  }
  result += escapeHtml(raw.slice(lastIndex));
  return result;
}
