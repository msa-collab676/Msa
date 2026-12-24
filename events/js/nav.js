/**
 * @fileoverview Sticky header scroll compaction, mobile navigation drawer,
 * smooth anchor scrolling, and prototype modal previews.
 */

import { prefersReducedMotion } from './utils.js';

/**
 * Initializes navigation behaviors, sticky header, mobile drawer, and demo modals.
 */
export function initNav() {
  const header = document.getElementById('msa-sticky-header');
  const openBtn = document.getElementById('msa-menu-open');
  const closeBtn = document.getElementById('msa-menu-close');
  const drawer = document.getElementById('msa-mobile-drawer');
  const backdrop = document.getElementById('msa-drawer-backdrop');

  // Sticky header compaction on scroll
  if (header) {
    let ticking = false;
    const syncScroll = () => {
      ticking = false;
      header.classList.toggle('is-scrolled', window.scrollY > 24);
    };
    syncScroll();
    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(syncScroll);
        }
      },
      { passive: true }
    );
  }

  // Mobile drawer open / close with focus management
  let lastFocusedEl = null;

  const setDrawerState = (open) => {
    if (!drawer || !backdrop || !openBtn) return;

    if (open) {
      lastFocusedEl = document.activeElement;
      drawer.hidden = false;
      backdrop.hidden = false;
      // Allow display before animating transform
      window.requestAnimationFrame(() => {
        drawer.classList.add('is-open');
        backdrop.classList.add('is-open');
      });
      openBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      closeBtn?.focus();
    } else {
      drawer.classList.remove('is-open');
      backdrop.classList.remove('is-open');
      openBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      window.setTimeout(() => {
        if (!drawer.classList.contains('is-open')) {
          drawer.hidden = true;
          backdrop.hidden = true;
        }
      }, 320);
      if (lastFocusedEl instanceof HTMLElement) {
        lastFocusedEl.focus();
      }
    }
  };

  openBtn?.addEventListener('click', () => setDrawerState(true));
  closeBtn?.addEventListener('click', () => setDrawerState(false));
  backdrop?.addEventListener('click', () => setDrawerState(false));

  drawer?.addEventListener('click', (e) => {
    if (e.target.closest('a')) {
      setDrawerState(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer?.classList.contains('is-open')) {
      setDrawerState(false);
    }
  });

  // Smooth anchor scrolling
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;

    // Handle prototype preview modal triggers cleanly
    if (link.hasAttribute('data-demo-modal')) {
      e.preventDefault();
      openPrototypeModal(link.dataset.demoModal, link.dataset.eventTitle);
      return;
    }

    const href = link.getAttribute('href');
    if (href === '#top') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      return;
    }

    if (href && href.length > 1) {
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      }
    }
  });

  // Prototype modal close bindings
  const protoDialog = document.getElementById('msa-proto-dialog');
  const protoClose = document.getElementById('msa-proto-close');
  protoClose?.addEventListener('click', () => protoDialog?.close());
  protoDialog?.addEventListener('click', (e) => {
    if (e.target === protoDialog) protoDialog.close();
  });
}

/**
 * Opens the lightweight prototype modal for placeholder registration/partnership CTAs.
 * @param {string} kind
 * @param {string} [eventTitle]
 */
function openPrototypeModal(kind, eventTitle) {
  const dialog = document.getElementById('msa-proto-dialog');
  const titleEl = document.getElementById('msa-proto-title');
  const bodyEl = document.getElementById('msa-proto-body');
  if (!dialog || !titleEl || !bodyEl) return;

  if (kind === 'event' && eventTitle) {
    titleEl.textContent = `Register: ${eventTitle}`;
    bodyEl.textContent =
      'This is a standalone frontend prototype. In production (event.php), this button opens the MSA event registration form for this session.';
  } else if (kind === 'institution') {
    titleEl.textContent = 'Institutional Event Partnerships';
    bodyEl.textContent =
      'Prototype preview. In production, this links to MSA’s institutional partnership inquiry form for schools and international universities.';
  } else if (kind === 'legal') {
    titleEl.textContent = 'Legal & Policy Notice';
    bodyEl.textContent =
      'Prototype placeholder link. In the live site, this points to My Story Abroad’s Privacy Policy, Terms & Conditions, or Disclaimer page.';
  } else {
    titleEl.textContent = 'Book an Appointment With MSA';
    bodyEl.textContent =
      'Prototype preview. Connect directly with our Vadodara counselling centre via phone or email, or wire this CTA to your PHP booking route.';
  }

  if (typeof dialog.showModal === 'function') {
    dialog.showModal();
  }
}
