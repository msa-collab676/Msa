/**
 * @fileoverview Runtime configuration for My Story Abroad (MSA) Events & Webinars.
 * Edit DATA_URL when integrating with the PHP/MySQL backend in event.php.
 */

export const MSA_CONFIG = Object.freeze({
  /** Path or API endpoint returning the events JSON payload */
  DATA_URL: './data/events.json',

  /** Path to hero destination video/poster manifest */
  HERO_MEDIA_URL: './data/hero-media.json',

  /** Show unobtrusive "Demo data" badge on records marked isDemo: true */
  SHOW_DEMO_BADGE: false,

  /**
   * Developer-only flag to allow ?demo=past URL parameter for layout testing.
   * Keep false in production or leave enabled only during QA.
   */
  ENABLE_PAST_DEMO: true,

  /** Timezone used for automatic Upcoming / Past date classification */
  TIMEZONE: 'Asia/Kolkata',

  /** Interval (ms) to re-evaluate event dates automatically */
  DATE_RECHECK_INTERVAL_MS: 60_000,

  /** Debounce delay (ms) for live search input */
  SEARCH_DEBOUNCE_MS: 200,

  /** Hero destination video crossfade interval (ms) */
  HERO_CLIP_DURATION_MS: 5800,

  /** Max time (ms) to wait for airplane intro video canplaythrough before skipping */
  INTRO_READY_TIMEOUT_MS: 2500,

  /** Duration (ms) for airplane intro dip out to dark navy overlay */
  INTRO_DIP_OUT_MS: 360,

  /** Duration (ms) for first country video fade-in from navy overlay */
  COUNTRY_FADE_IN_MS: 600,
});
