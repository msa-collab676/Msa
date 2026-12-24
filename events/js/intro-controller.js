/**
 * @fileoverview Sequential Airplane Video Intro Controller.
 * Enforces strict non-overlapping stage sequencing:
 *   idle -> loading -> playing-intro -> handover -> country-sequence
 */

import { MSA_CONFIG } from './config.js';
import { isConstrainedConnection, prefersReducedMotion } from './utils.js';

export const INTRO_STATES = Object.freeze({
  IDLE: 'idle',
  LOADING: 'loading',
  PLAYING: 'playing-intro',
  HANDOVER: 'handover',
  COUNTRY: 'country-sequence',
});

/**
 * Waits for a media element to reach canplaythrough (readyState >= 4) or timeout/error.
 * @param {HTMLVideoElement} video
 * @param {number} timeoutMs
 * @returns {Promise<boolean>}
 */
function waitForReady(video, timeoutMs) {
  if (video.readyState >= 3) {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeEventListener('canplaythrough', onReady);
      video.removeEventListener('canplay', onReady);
      video.removeEventListener('error', onError);
      resolve(ok);
    };

    const onReady = () => finish(true);
    const onError = () => finish(false);
    const timer = window.setTimeout(() => finish(video.readyState >= 2), timeoutMs);

    video.addEventListener('canplaythrough', onReady, { once: true });
    video.addEventListener('canplay', onReady, { once: true });
    video.addEventListener('error', onError, { once: true });
  });
}

/**
 * Creates the hero airplane intro controller.
 * @param {{
 *   hero: HTMLElement,
 *   introVideo: HTMLVideoElement,
 *   introConfig: object | null,
 *   onBeforeIntro: () => void,
 *   onPreloadFirstCountry: () => void,
 *   onHandoverToCountry: (fadeInMs: number) => Promise<void> | void,
 *   onSequenceActive: (options: { immediate?: boolean, wasPaused?: boolean }) => void
 * }} deps
 */
export function createIntroController(deps) {
  const {
    hero,
    introVideo,
    introConfig,
    onBeforeIntro,
    onPreloadFirstCountry,
    onHandoverToCountry,
    onSequenceActive,
  } = deps;

  let state = INTRO_STATES.IDLE;
  let hasPlayedOnce = false;
  let paused = false;
  let isInView = true;
  let resumeAfterReplayPaused = false;
  let activeCleanup = [];
  let handoverTimer = null;

  const setState = (next) => {
    state = next;
    hero.dataset.introState = next;
  };

  const clearListeners = () => {
    activeCleanup.forEach((fn) => fn());
    activeCleanup = [];
    window.clearTimeout(handoverTimer);
    handoverTimer = null;
  };

  const getIntroSources = () => {
    if (!introConfig || introConfig.enabled === false) return [];
    const isSmall = window.innerWidth < 768;
    const mp4 = isSmall
      ? introConfig.video?.mobileMp4 || introConfig.video?.desktopMp4
      : introConfig.video?.desktopMp4 || introConfig.video?.mobileMp4;
    const sources = [];
    if (introConfig.video?.webm) {
      sources.push({ src: introConfig.video.webm, type: 'video/webm' });
    }
    if (mp4) {
      sources.push({ src: mp4, type: 'video/mp4' });
    }
    return sources;
  };

  const releaseIntroMedia = () => {
    introVideo.pause();
    introVideo.classList.remove('is-visible');
    introVideo.style.visibility = 'hidden';
    introVideo.innerHTML = '';
    introVideo.removeAttribute('src');
    introVideo.load();
  };

  const attachIntroSources = (sources) => {
    introVideo.innerHTML = sources
      .map((s) => `<source src="${s.src}" type="${s.type}" />`)
      .join('');
    if (introConfig?.poster) {
      introVideo.poster = introConfig.poster;
    }
    introVideo.preload = 'auto';
    introVideo.muted = true;
    introVideo.playsInline = true;
    introVideo.loop = false;
    introVideo.style.visibility = 'visible';
    introVideo.style.opacity = '1';
    introVideo.load();
  };

  /**
   * Skips straight to the country sequence without playing the intro.
   * @param {{ immediate?: boolean }} [opts]
   */
  const skipToCountrySequence = async (opts = {}) => {
    clearListeners();
    releaseIntroMedia();
    hero.classList.remove('is-intro-pending', 'is-intro-playing');
    setState(INTRO_STATES.COUNTRY);
    await onHandoverToCountry(opts.immediate ? 0 : (introConfig?.countryFadeInMs ?? MSA_CONFIG.COUNTRY_FADE_IN_MS));
    onSequenceActive({ immediate: Boolean(opts.immediate), wasPaused: resumeAfterReplayPaused });
    resumeAfterReplayPaused = false;
  };

  /**
   * Runs the strict sequential handover:
   * 1) Fade intro to navy overlay (dipOutMs)
   * 2) Hide & release intro video
   * 3) Start & fade in first/current country video (countryFadeInMs)
   * 4) Enter country-sequence and trigger staggered hero text
   */
  const runHandover = async () => {
    if (state === INTRO_STATES.HANDOVER || state === INTRO_STATES.COUNTRY) return;
    clearListeners();
    setState(INTRO_STATES.HANDOVER);

    const dipOutMs = introConfig?.dipOutMs ?? MSA_CONFIG.INTRO_DIP_OUT_MS;
    const countryFadeInMs = introConfig?.countryFadeInMs ?? MSA_CONFIG.COUNTRY_FADE_IN_MS;

    introVideo.style.transition = `opacity ${dipOutMs}ms ease`;
    introVideo.classList.remove('is-visible');
    introVideo.style.opacity = '0';

    await new Promise((resolve) => {
      handoverTimer = window.setTimeout(resolve, dipOutMs);
    });

    releaseIntroMedia();
    hero.classList.remove('is-intro-pending', 'is-intro-playing');

    await onHandoverToCountry(countryFadeInMs);

    await new Promise((resolve) => {
      handoverTimer = window.setTimeout(resolve, countryFadeInMs);
    });

    setState(INTRO_STATES.COUNTRY);
    onSequenceActive({ immediate: false, wasPaused: resumeAfterReplayPaused });
    resumeAfterReplayPaused = false;
  };

  /**
   * Plays the intro sequence once on initial load or when triggered via Replay Intro.
   * @param {{ isReplay?: boolean, returnToPaused?: boolean }} [options]
   */
  const startIntro = async (options = {}) => {
    const isReplay = Boolean(options.isReplay);

    // Guard against rapid repeated Replay clicks while intro is active/handing over
    if (
      state === INTRO_STATES.LOADING ||
      state === INTRO_STATES.PLAYING ||
      state === INTRO_STATES.HANDOVER
    ) {
      return false;
    }

    if (!isReplay && introConfig?.playsOncePerLoad !== false && hasPlayedOnce) {
      return false;
    }

    const sources = getIntroSources();
    const shouldSkipInitial =
      !isReplay && (prefersReducedMotion() || isConstrainedConnection());

    if (sources.length === 0 || shouldSkipInitial) {
      hasPlayedOnce = true;
      await skipToCountrySequence({ immediate: prefersReducedMotion() });
      return false;
    }

    resumeAfterReplayPaused = Boolean(options.returnToPaused);
    paused = false;
    hasPlayedOnce = true;
    clearListeners();
    setState(INTRO_STATES.LOADING);

    hero.classList.add('is-intro-pending');
    hero.classList.remove('is-intro-playing');

    // Exclusive phase: pause & hide country videos and hero text
    onBeforeIntro();
    // Silently preload first country video while intro buffers/plays
    onPreloadFirstCountry();

    attachIntroSources(sources);

    const timeoutMs = introConfig?.readyTimeoutMs ?? MSA_CONFIG.INTRO_READY_TIMEOUT_MS;
    const ready = await waitForReady(introVideo, timeoutMs);
    if (!ready) {
      await skipToCountrySequence({ immediate: false });
      return false;
    }

    try {
      introVideo.currentTime = 0;
      if (isInView && !paused) {
        await introVideo.play();
      }
    } catch {
      await skipToCountrySequence({ immediate: false });
      return false;
    }

    setState(INTRO_STATES.PLAYING);
    hero.classList.remove('is-intro-pending');
    hero.classList.add('is-intro-playing');
    introVideo.style.transition = '';
    introVideo.classList.add('is-visible');

    let triggeredHandover = false;
    const onEnded = () => {
      if (triggeredHandover) return;
      triggeredHandover = true;
      runHandover();
    };
    const onTimeUpdate = () => {
      if (
        !triggeredHandover &&
        Number.isFinite(introVideo.duration) &&
        introVideo.duration > 0.6 &&
        introVideo.duration - introVideo.currentTime <= 0.12
      ) {
        triggeredHandover = true;
        runHandover();
      }
    };
    const onError = () => {
      if (!triggeredHandover) {
        triggeredHandover = true;
        skipToCountrySequence({ immediate: false });
      }
    };

    introVideo.addEventListener('ended', onEnded);
    introVideo.addEventListener('timeupdate', onTimeUpdate);
    introVideo.addEventListener('error', onError);

    activeCleanup.push(() => {
      introVideo.removeEventListener('ended', onEnded);
      introVideo.removeEventListener('timeupdate', onTimeUpdate);
      introVideo.removeEventListener('error', onError);
    });

    return true;
  };

  return {
    getState: () => state,
    isIntroBusy: () =>
      state === INTRO_STATES.LOADING ||
      state === INTRO_STATES.PLAYING ||
      state === INTRO_STATES.HANDOVER,
    startIntro,
    pause: () => {
      paused = true;
      if (state === INTRO_STATES.PLAYING) {
        introVideo.pause();
      }
    },
    resume: () => {
      paused = false;
      if (state === INTRO_STATES.PLAYING && isInView) {
        introVideo.play().catch(() => runHandover());
      }
    },
    setInView: (visible) => {
      isInView = visible;
      if (state === INTRO_STATES.PLAYING) {
        if (!visible) {
          introVideo.pause();
        } else if (!paused) {
          introVideo.play().catch(() => {});
        }
      }
    },
  };
}
