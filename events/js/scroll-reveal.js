/**
 * @fileoverview IntersectionObserver scroll reveals and subtle GPU parallax.
 */

import { prefersReducedMotion } from './utils.js';

/**
 * Initializes progressive scroll-reveal animations across page sections.
 */
export function initScrollReveal() {
  document.documentElement.classList.add('msa-js-ready');
  const targets = Array.from(document.querySelectorAll('.msa-reveal'));

  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const revealIfReached = (el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight) {
      el.classList.add('is-visible');
      return true;
    }
    return false;
  };

  const pending = targets.filter((el) => !revealIfReached(el));
  if (pending.length === 0) return;

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.01, rootMargin: '0px 0px 0px 0px' }
  );

  pending.forEach((el) => observer.observe(el));

  window.addEventListener(
    'hashchange',
    () => {
      pending.forEach((el) => {
        if (!el.classList.contains('is-visible') && revealIfReached(el)) {
          observer.unobserve(el);
        }
      });
    },
    { passive: true }
  );
}
