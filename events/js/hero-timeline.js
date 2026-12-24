/**
 * @fileoverview One-time staggered hero text & CTA entrance controller.
 * Triggered strictly after the airplane intro hands over to the country sequence
 * (or immediately if the intro is skipped or prefers-reduced-motion is enabled).
 * Uses transform and opacity only, then clears animation state to remain static.
 */

import { prefersReducedMotion } from './utils.js';

const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * Initializes the hero text entrance controller.
 * @returns {{
 *   hideText: () => void,
 *   playEntrance: (options?: { immediate?: boolean }) => void
 * }}
 */
export function initHeroTimeline() {
  const hero = document.getElementById('hero');
  const eyebrow = document.getElementById('msa-hero-eyebrow');
  const word1 = document.getElementById('msa-hero-word-1');
  const word2 = document.getElementById('msa-hero-word-2');
  const word3 = document.getElementById('msa-hero-word-3');
  const desc = document.getElementById('msa-hero-desc');
  const actionsWrap = document.getElementById('msa-hero-actions');
  const ctaButtons = actionsWrap ? Array.from(actionsWrap.querySelectorAll('.msa-btn')) : [];

  const animatedItems = [eyebrow, word1, word2, word3, desc, ...ctaButtons].filter(Boolean);
  let timers = [];

  const clearTimers = () => {
    timers.forEach((id) => window.clearTimeout(id));
    timers = [];
  };

  /**
   * Hides hero text visually while keeping all nodes in the DOM for screen readers.
   */
  const hideText = () => {
    if (!hero) return;
    clearTimers();
    hero.classList.remove('is-text-visible', 'is-text-static');
    hero.classList.add('is-text-hidden');

    if (eyebrow) {
      eyebrow.style.transition = 'none';
      eyebrow.style.opacity = '0';
      eyebrow.style.transform = 'none';
    }
    [word1, word2, word3].forEach((el) => {
      if (!el) return;
      el.style.transition = 'none';
      el.style.opacity = '0';
      el.style.transform = 'translate3d(0, 24px, 0)';
    });
    if (desc) {
      desc.style.transition = 'none';
      desc.style.opacity = '0';
      desc.style.transform = 'none';
      desc.style.setProperty('--border-scale', '0');
    }
    ctaButtons.forEach((btn) => {
      btn.style.transition = 'none';
      btn.style.opacity = '0';
      btn.style.transform = 'translate3d(0, 18px, 0)';
    });
  };

  /**
   * Shows all hero text instantly in its final static state.
   */
  const showInstant = () => {
    if (!hero) return;
    clearTimers();
    hero.classList.remove('is-text-hidden');
    hero.classList.add('is-text-visible', 'is-text-static');

    animatedItems.forEach((el) => {
      el.style.transition = '';
      el.style.opacity = '';
      el.style.transform = '';
      el.style.willChange = 'auto';
    });
    if (desc) {
      desc.style.setProperty('--border-scale', '1');
    }
  };

  /**
   * Runs the staggered entrance sequence (140ms offsets, ~650ms durations):
   * 1. Yellow eyebrow fades in
   * 2. "Upcoming Global" slides up 24px + fades in
   * 3. "Education" slides up 24px + fades in
   * 4. "Events." slides up 24px + fades in
   * 5. Supporting description fades in + yellow border grows downward
   * 6. CTA buttons fade and rise in, staggered
   * @param {{ immediate?: boolean }} [options]
   */
  const playEntrance = (options = {}) => {
    if (!hero) return;

    if (options.immediate || prefersReducedMotion()) {
      showInstant();
      return;
    }

    hideText();

    // Force initial hidden style flush before scheduling transitions
    void hero.offsetWidth;

    hero.classList.remove('is-text-hidden');
    hero.classList.add('is-text-visible');

    const scheduleStep = (el, delayMs, durationMs, extraFn) => {
      if (!el) return;
      timers.push(
        window.setTimeout(() => {
          el.style.transition = `opacity ${durationMs}ms ${EASE_OUT}, transform ${durationMs}ms ${EASE_OUT}`;
          el.style.opacity = '1';
          el.style.transform = 'translate3d(0, 0, 0)';
          extraFn?.();
        }, delayMs)
      );
    };

    // 1. Yellow label fades in
    scheduleStep(eyebrow, 0, 600);
    // 2. "Upcoming Global" slides up 24px and fades in
    scheduleStep(word1, 140, 680);
    // 3. "Education" follows
    scheduleStep(word2, 280, 680);
    // 4. "Events." appears last
    scheduleStep(word3, 420, 680);
    // 5. Description fades in + yellow left border grows downward
    scheduleStep(desc, 560, 650, () => {
      desc?.style.setProperty('--border-scale', '1');
    });
    // 6. CTA buttons fade and rise in, staggered
    ctaButtons.forEach((btn, idx) => {
      scheduleStep(btn, 700 + idx * 140, 620);
    });

    // Clear animation state after sequence finishes so text remains fully static
    const totalMs = 700 + Math.max(ctaButtons.length - 1, 0) * 140 + 660;
    timers.push(
      window.setTimeout(() => {
        showInstant();
      }, totalMs)
    );
  };

  return {
    hideText,
    playEntrance,
  };
}
