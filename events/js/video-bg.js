/**
 * @fileoverview Hero multi-destination video background with sequential intro handover,
 * dual A/B crossfade, preloading of next clip, Ken-Burns slideshow fallback,
 * IntersectionObserver pause, Pause Background & Replay Intro controls.
 */

import { MSA_CONFIG } from './config.js';
import { createIntroController } from './intro-controller.js';
import { isConstrainedConnection, prefersReducedMotion } from './utils.js';

/**
 * Initializes the hero background media system and intro handover.
 * @param {{ hideText: () => void, playEntrance: (opts?: { immediate?: boolean }) => void }} heroTextController
 */
export async function initVideoBackground(heroTextController) {
  const hero = document.getElementById('hero');
  const introVideo = document.getElementById('msa-hero-intro-video');
  const videoA = document.getElementById('msa-hero-video-a');
  const videoB = document.getElementById('msa-hero-video-b');
  const slideshowEl = document.getElementById('msa-hero-slideshow');
  const destLabelEl = document.getElementById('msa-hero-dest-label');
  const dotsWrap = document.getElementById('msa-hero-dest-dots');
  const toggleBtn = document.getElementById('msa-bg-toggle');
  const toggleText = document.getElementById('msa-bg-toggle-text');
  const toggleIcon = document.getElementById('msa-bg-toggle-icon');
  const replayBtn = document.getElementById('msa-replay-intro');

  if (!hero || !videoA || !videoB || !slideshowEl) {
    heroTextController?.playEntrance?.({ immediate: true });
    return;
  }

  let introConfig = null;
  let destinations = [];
  try {
    let json = null;
    if (window.__MSA_HERO_MEDIA__) {
      json = window.__MSA_HERO_MEDIA__;
    } else {
      const res = await fetch(MSA_CONFIG.HERO_MEDIA_URL);
      if (res.ok) {
        json = await res.json();
      }
    }
    if (json) {
      introConfig = json.intro || null;
      destinations = Array.isArray(json.destinations) ? json.destinations : [];
    }
  } catch {
    destinations = [];
  }

  if (destinations.length === 0) return;

  let currentIndex = 0;
  let activeSlot = 'A';
  let isPaused = false;
  let isInView = true;
  let useSlideshowFallback = prefersReducedMotion() || isConstrainedConnection();
  let rotationTimer = null;
  let rotationDeadline = 0;
  let remainingRotationMs = MSA_CONFIG.HERO_CLIP_DURATION_MS;
  let hasAnimatedTextOnce = false;

  // Build Ken-Burns slideshow layers & dot indicators (exact order preserved)
  slideshowEl.innerHTML = destinations
    .map(
      (d, idx) =>
        `<img class="msa-hero__slide ${idx === 0 ? 'is-active' : ''}" src="${d.fallbackImage}" alt="" loading="${idx === 0 ? 'eager' : 'lazy'}" decoding="async" />`
    )
    .join('');

  if (dotsWrap) {
    dotsWrap.innerHTML = destinations
      .map(
        (d, idx) =>
          `<button type="button" class="msa-hero-dest__dot ${idx === 0 ? 'is-active' : ''}" data-dest-idx="${idx}" aria-label="Show ${d.label}"></button>`
      )
      .join('');
  }

  const slideEls = Array.from(slideshowEl.querySelectorAll('.msa-hero__slide'));
  const dotEls = dotsWrap ? Array.from(dotsWrap.querySelectorAll('.msa-hero-dest__dot')) : [];

  const updateHud = (idx) => {
    const dest = destinations[idx];
    if (destLabelEl && dest) {
      destLabelEl.textContent = dest.shortLabel || dest.label;
    }
    dotEls.forEach((dot, i) => dot.classList.toggle('is-active', i === idx));
  };

  const getClipCandidates = (dest) => {
    const isSmallScreen = window.innerWidth < 768;
    const candidates = isSmallScreen
      ? [dest.video?.localMp4, dest.video?.mobileMp4]
      : [dest.video?.localMp4, dest.video?.desktopMp4, dest.video?.mobileMp4];
    return Array.from(new Set(candidates.filter(Boolean)));
  };

  const hideCountryLayers = () => {
    window.clearTimeout(rotationTimer);
    rotationTimer = null;
    hero.classList.remove('is-slideshow-active');
    [videoA, videoB].forEach((vid) => {
      vid.pause();
      vid.classList.remove('is-visible');
      vid.style.transition = '';
      vid.style.opacity = '0';
      vid.style.visibility = 'hidden';
    });
  };

  const showSlide = (idx) => {
    hero.classList.add('is-slideshow-active');
    slideEls.forEach((img, i) => img.classList.toggle('is-active', i === idx));
    updateHud(idx);
  };

  const activateSlideshowFallback = () => {
    useSlideshowFallback = true;
    [videoA, videoB].forEach((vid) => {
      vid.classList.remove('is-visible');
      vid.style.visibility = 'hidden';
      vid.pause();
    });
    showSlide(currentIndex);
  };

  /**
   * Silently preloads a destination video into the specified slot without showing or playing it.
   */
  const preloadDestinationIntoSlot = (idx, slotEl) => {
    if (useSlideshowFallback) return;
    const dest = destinations[idx];
    const candidates = getClipCandidates(dest);
    const url = candidates[0];
    if (!url || !slotEl) return;

    if (slotEl.dataset.src !== url) {
      slotEl.preload = idx === 0 ? 'auto' : 'metadata';
      slotEl.src = url;
      slotEl.dataset.src = url;
      slotEl.load();
    }
  };

  const preloadNextCountry = (fromIdx) => {
    const nextIdx = (fromIdx + 1) % destinations.length;
    const inactiveEl = activeSlot === 'A' ? videoB : videoA;
    preloadDestinationIntoSlot(nextIdx, inactiveEl);
  };

  const playVideoAtIndex = async (idx, fadeInMs = 950) => {
    const dest = destinations[idx];
    const candidates = getClipCandidates(dest);
    if (candidates.length === 0 || useSlideshowFallback) {
      showSlide(idx);
      return;
    }

    const incoming = activeSlot === 'A' ? videoB : videoA;
    const outgoing = activeSlot === 'A' ? videoA : videoB;

    for (const url of candidates) {
      if (!url) continue;
      try {
        if (incoming.dataset.src !== url) {
          incoming.preload = idx === 0 ? 'auto' : 'metadata';
          incoming.src = url;
          incoming.dataset.src = url;
        }
        incoming.style.visibility = 'visible';
        incoming.style.transition = fadeInMs > 0 ? `opacity ${fadeInMs}ms ease-in-out` : 'none';
        incoming.currentTime = 0;

        if (!isPaused) {
          await incoming.play();
        }

        hero.classList.remove('is-slideshow-active');
        incoming.classList.add('is-visible');
        incoming.style.opacity = '1';

        outgoing.classList.remove('is-visible');
        outgoing.style.opacity = '0';
        window.setTimeout(() => {
          if (!outgoing.classList.contains('is-visible')) {
            outgoing.pause();
            outgoing.style.visibility = 'hidden';
          }
        }, Math.max(fadeInMs, 650) + 60);

        activeSlot = activeSlot === 'A' ? 'B' : 'A';
        updateHud(idx);
        preloadNextCountry(idx);
        return;
      } catch {
        // Try next candidate before falling back to Ken-Burns slideshow
      }
    }

    // If no video clip played for this destination, display its Ken-Burns slide cleanly
    videoA.classList.remove('is-visible');
    videoB.classList.remove('is-visible');
    showSlide(idx);
  };

  videoA.addEventListener('error', () => {
    if (!videoA.dataset.src?.startsWith('assets/')) {
      activateSlideshowFallback();
    }
  });
  videoB.addEventListener('error', () => {
    if (!videoB.dataset.src?.startsWith('assets/')) {
      activateSlideshowFallback();
    }
  });

  const scheduleNext = (delayMs = MSA_CONFIG.HERO_CLIP_DURATION_MS) => {
    window.clearTimeout(rotationTimer);
    rotationTimer = null;
    if (isPaused || !isInView || prefersReducedMotion() || introCtrl?.isIntroBusy()) {
      return;
    }

    const waitMs = Math.max(400, delayMs);
    rotationDeadline = Date.now() + waitMs;
    remainingRotationMs = waitMs;

    // Preload next clip slightly before transition fires
    preloadNextCountry(currentIndex);

    rotationTimer = window.setTimeout(async () => {
      currentIndex = (currentIndex + 1) % destinations.length;
      if (useSlideshowFallback) {
        showSlide(currentIndex);
      } else {
        await playVideoAtIndex(currentIndex, 1000);
      }
      scheduleNext(MSA_CONFIG.HERO_CLIP_DURATION_MS);
    }, waitMs);
  };

  const updateToggleButton = () => {
    if (!toggleBtn || !toggleText || !toggleIcon) return;
    toggleBtn.setAttribute('aria-pressed', String(isPaused));
    toggleBtn.setAttribute('aria-label', isPaused ? 'Play background video' : 'Pause background video');
    toggleText.textContent = isPaused ? 'Play background' : 'Pause background';
    toggleIcon.innerHTML = isPaused
      ? '<polygon points="6 4 20 12 6 20 6 4" />'
      : '<rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" />';
  };

  const introCtrl = introVideo
    ? createIntroController({
        hero,
        introVideo,
        introConfig,
        onBeforeIntro: () => {
          hideCountryLayers();
          heroTextController?.hideText();
        },
        onPreloadFirstCountry: () => {
          const targetSlot = activeSlot === 'A' ? videoB : videoA;
          preloadDestinationIntoSlot(currentIndex, targetSlot);
        },
        onHandoverToCountry: async (fadeInMs) => {
          if (useSlideshowFallback) {
            showSlide(currentIndex);
          } else {
            await playVideoAtIndex(currentIndex, fadeInMs);
          }
        },
        onSequenceActive: ({ immediate, wasPaused }) => {
          if (!hasAnimatedTextOnce || immediate) {
            hasAnimatedTextOnce = true;
            heroTextController?.playEntrance({ immediate });
          } else {
            // On Replay Intro, replay staggered entrance once country video is visible
            heroTextController?.playEntrance({ immediate: false });
          }

          if (wasPaused) {
            isPaused = true;
            updateToggleButton();
            const currentVideo = activeSlot === 'A' ? videoA : videoB;
            currentVideo.pause();
            window.clearTimeout(rotationTimer);
            rotationTimer = null;
          } else {
            remainingRotationMs = MSA_CONFIG.HERO_CLIP_DURATION_MS;
            scheduleNext(MSA_CONFIG.HERO_CLIP_DURATION_MS);
          }
        },
      })
    : null;

  // Manual dot selection (never triggers intro replay)
  dotsWrap?.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-dest-idx]');
    if (!btn) return;
    if (introCtrl?.isIntroBusy()) return;

    const idx = Number(btn.dataset.destIdx);
    if (Number.isNaN(idx) || idx < 0 || idx >= destinations.length) return;
    currentIndex = idx;
    remainingRotationMs = MSA_CONFIG.HERO_CLIP_DURATION_MS;

    if (useSlideshowFallback) {
      showSlide(currentIndex);
    } else {
      await playVideoAtIndex(currentIndex, 900);
    }
    if (!isPaused) {
      scheduleNext(MSA_CONFIG.HERO_CLIP_DURATION_MS);
    }
  });

  // Pause / Play Background control (works during intro AND country sequence)
  toggleBtn?.addEventListener('click', () => {
    isPaused = !isPaused;
    updateToggleButton();

    if (introCtrl && (introCtrl.getState() === 'loading' || introCtrl.getState() === 'playing-intro')) {
      if (isPaused) {
        introCtrl.pause();
      } else {
        introCtrl.resume();
      }
      return;
    }

    if (isPaused) {
      if (rotationTimer) {
        remainingRotationMs = Math.max(500, rotationDeadline - Date.now());
      }
      window.clearTimeout(rotationTimer);
      rotationTimer = null;
      videoA.pause();
      videoB.pause();
    } else {
      if (useSlideshowFallback) {
        showSlide(currentIndex);
      } else {
        const currentVideo = activeSlot === 'A' ? videoA : videoB;
        currentVideo.play().catch(activateSlideshowFallback);
      }
      scheduleNext(remainingRotationMs);
    }
  });

  // Replay Intro control (guarded against rapid clicks; preserves pause & country config)
  replayBtn?.addEventListener('click', () => {
    if (!introCtrl || introCtrl.isIntroBusy()) return;

    const wasPausedBeforeReplay = isPaused;
    if (isPaused) {
      isPaused = false;
      updateToggleButton();
    }
    introCtrl.startIntro({ isReplay: true, returnToPaused: wasPausedBeforeReplay });
  });

  // IntersectionObserver pauses both intro and country videos off-screen
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isInView = entry.isIntersecting;
          introCtrl?.setInView(isInView);

          if (!isInView) {
            if (rotationTimer) {
              remainingRotationMs = Math.max(500, rotationDeadline - Date.now());
            }
            window.clearTimeout(rotationTimer);
            rotationTimer = null;
            videoA.pause();
            videoB.pause();
          } else if (!isPaused && !introCtrl?.isIntroBusy()) {
            if (!useSlideshowFallback) {
              const currentVideo = activeSlot === 'A' ? videoA : videoB;
              currentVideo.play().catch(() => {});
            }
            scheduleNext(remainingRotationMs);
          }
        });
      },
      { threshold: 0.1 }
    );
    observer.observe(hero);
  }

  // Initial startup
  updateHud(0);
  if (prefersReducedMotion() || isConstrainedConnection()) {
    isPaused = true;
    showSlide(0);
    updateToggleButton();
    heroTextController?.playEntrance({ immediate: true });
    return;
  }

  if (introCtrl && introConfig?.enabled !== false) {
    window.requestAnimationFrame(() => {
      introCtrl.startIntro({ isReplay: false });
    });
  } else {
    heroTextController?.playEntrance({ immediate: false });
    window.requestAnimationFrame(() => {
      playVideoAtIndex(0, 600);
      scheduleNext(MSA_CONFIG.HERO_CLIP_DURATION_MS);
    });
  }
}
