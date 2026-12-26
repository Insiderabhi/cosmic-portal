import {
  COSMIC_WALLPAPERS,
  getWallpaperById,
  getNextWallpaper,
  getPrevWallpaper,
} from './data.js';

const MEDIA_CACHE_NAME = 'cosmic-portal-media-v1';
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const state = {
  currentId: 'mars',
  activeSector: 'All',
  gridFilter: 'All',
  activeLayer: 'a',
  isTransitioning: false,
  isPreview: false,
  isGridOpen: false,
  isWpSheetOpen: false,
  isPreloaderDone: false,
  gyroRequested: false,
  gyroActive: false,
  gyroBaseBeta: null,
  gyroBaseGamma: null,
  portalDragging: false,
  portalTiltX: 0,
  portalTiltY: 0,
  targetTiltX: 0,
  targetTiltY: 0,
  cachedUrls: new Set(),
  toastTimer: null,
  previewHintTimer: null,
  longPressTimer: null,
  longPressActive: false,
};

const dom = {
  app: document.getElementById('app'),
  starfield: document.getElementById('starfield'),
  bgStage: document.getElementById('bg-stage'),
  bgLayerA: document.getElementById('bg-layer-a'),
  bgLayerB: document.getElementById('bg-layer-b'),
  bgVideoA: document.getElementById('bg-video-a'),
  bgVideoB: document.getElementById('bg-video-b'),
  bgImgA: document.getElementById('bg-img-a'),
  bgImgB: document.getElementById('bg-img-b'),
  transitionStage: document.getElementById('transition-stage'),
  transitionVideo: document.getElementById('transition-video'),
  transitionImg: document.getElementById('transition-img'),
  orbitLoader: document.getElementById('orbit-loader'),
  hud: document.getElementById('hud'),
  brandHomeBtn: document.getElementById('brand-home-btn'),
  headerLogo: document.getElementById('header-logo'),
  sectorBtns: Array.from(document.querySelectorAll('.sector-btn')),
  gridToggleBtn: document.getElementById('grid-toggle-btn'),
  portalStage: document.getElementById('portal-stage'),
  portalWindow: document.getElementById('portal-window'),
  portalMask: document.getElementById('portal-mask'),
  portalParallaxPlane: document.getElementById('portal-parallax-plane'),
  portalVideo: document.getElementById('portal-video'),
  portalImg: document.getElementById('portal-img'),
  portalTypeBadge: document.getElementById('portal-type-badge'),
  nextIndex: document.getElementById('next-index'),
  nextTitle: document.getElementById('next-title'),
  regionTitle: document.getElementById('region-title'),
  regionIndex: document.getElementById('region-index'),
  regionBadge: document.getElementById('region-badge'),
  specLabels: [
    document.getElementById('spec-label-0'),
    document.getElementById('spec-label-1'),
    document.getElementById('spec-label-2'),
  ],
  specValues: [
    document.getElementById('spec-value-0'),
    document.getElementById('spec-value-1'),
    document.getElementById('spec-value-2'),
  ],
  specsList: document.getElementById('specs-list'),
  setWallpaperBtn: document.getElementById('set-wallpaper-btn'),
  previewToggleBtn: document.getElementById('preview-toggle-btn'),
  previewExitPill: document.getElementById('preview-exit-pill'),
  gridBackdrop: document.getElementById('grid-backdrop'),
  gridSheet: document.getElementById('grid-sheet'),
  gridDragHandle: document.getElementById('grid-drag-handle'),
  gridCloseBtn: document.getElementById('grid-close-btn'),
  gridFilters: Array.from(document.querySelectorAll('.filter-chip')),
  gridCount: document.getElementById('grid-count'),
  gridScroll: document.getElementById('grid-scroll'),
  wallpaperGrid: document.getElementById('wallpaper-grid'),
  wallpaperBackdrop: document.getElementById('wallpaper-backdrop'),
  wallpaperSheet: document.getElementById('wallpaper-sheet'),
  wpCloseBtn: document.getElementById('wp-close-btn'),
  wpSheetThumb: document.getElementById('wp-sheet-thumb'),
  wpSheetKicker: document.getElementById('wp-sheet-kicker'),
  wpSheetTitle: document.getElementById('wp-sheet-title'),
  wpSheetSub: document.getElementById('wp-sheet-sub'),
  wpLockSub: document.getElementById('wp-lock-sub'),
  wpSaveLabel: document.getElementById('wp-save-label'),
  wpSaveSub: document.getElementById('wp-save-sub'),
  wpSheetNote: document.getElementById('wp-sheet-note'),
  wpOptionBtns: Array.from(document.querySelectorAll('.wp-option-btn')),
  preloader: document.getElementById('preloader'),
  preloaderVideo: document.getElementById('preloader-video'),
  preloaderLogoWrap: document.getElementById('preloader-logo-wrap'),
  preloaderLogo: document.getElementById('preloader-logo'),
  preloaderCounterWrap: document.getElementById('preloader-counter-wrap'),
  preloaderCounter: document.getElementById('preloader-counter'),
  toast: document.getElementById('toast'),
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/* ==========================================================================
   AMBIENT STARFIELD CANVAS (Zero-dependency obsidian backdrop)
   ========================================================================== */

let starfieldAccent = '#8d3f22';
let starfieldTargetAccent = '#8d3f22';
let starfieldWarp = 1;
let stars = [];

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const int = parseInt(clean, 16);
  return { r: (int >> 16) & 255, g: (int >> 8) & 255, b: int & 255 };
}

let accentRgb = hexToRgb(starfieldAccent);

function initStarfield() {
  const canvas = dom.starfield;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(180, Math.floor((window.innerWidth * window.innerHeight) / 4800));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.45 + 0.35,
      a: Math.random() * 0.65 + 0.18,
      twinkle: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.015 + 0.004,
      driftY: Math.random() * 0.06 + 0.015,
    }));
  }

  resize();
  window.addEventListener('resize', resize);

  function frame() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const target = hexToRgb(starfieldTargetAccent);
    accentRgb.r += (target.r - accentRgb.r) * 0.03;
    accentRgb.g += (target.g - accentRgb.g) * 0.03;
    accentRgb.b += (target.b - accentRgb.b) * 0.03;

    ctx.fillStyle = '#090807';
    ctx.fillRect(0, 0, w, h);

    // Subtle cosmic horizon glow matching active region
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.44, 18, w * 0.5, h * 0.44, Math.max(w, h) * 0.72);
    grad.addColorStop(0, `rgba(${Math.round(accentRgb.r)}, ${Math.round(accentRgb.g)}, ${Math.round(accentRgb.b)}, 0.24)`);
    grad.addColorStop(0.55, `rgba(${Math.round(accentRgb.r * 0.4)}, ${Math.round(accentRgb.g * 0.4)}, ${Math.round(accentRgb.b * 0.4)}, 0.08)`);
    grad.addColorStop(1, 'rgba(9, 8, 7, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (!prefersReducedMotion) {
      for (const s of stars) {
        s.twinkle += s.speed;
        s.y -= s.driftY * starfieldWarp;
        if (s.y < -4) {
          s.y = h + 4;
          s.x = Math.random() * w;
        }
        const alpha = s.a * (0.68 + 0.32 * Math.sin(s.twinkle));
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      starfieldWarp += (1 - starfieldWarp) * 0.04;
    } else {
      for (const s of stars) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(s.a * 0.7).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

/* ==========================================================================
   HELPERS: LOGO FALLBACK, TOAST, BUFFERING, CACHE
   ========================================================================== */

function setupLogoFallbacks() {
  const bindFallback = (imgEl, wrapEl) => {
    if (!imgEl || !wrapEl) return;
    imgEl.addEventListener('error', () => {
      wrapEl.classList.add('use-fallback');
    });
    if (imgEl.complete && imgEl.naturalWidth === 0) {
      wrapEl.classList.add('use-fallback');
    }
  };
  bindFallback(dom.headerLogo, dom.brandHomeBtn);
  bindFallback(dom.preloaderLogo, dom.preloaderLogoWrap);
}

function showToast(message, duration = 2400) {
  dom.toast.textContent = message;
  dom.toast.classList.add('is-visible');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    dom.toast.classList.remove('is-visible');
  }, duration);
}

let orbitLoaderTimer = null;
function setOrbitLoading(active) {
  clearTimeout(orbitLoaderTimer);
  if (active) {
    orbitLoaderTimer = setTimeout(() => {
      dom.orbitLoader.classList.add('is-visible');
    }, 280);
  } else {
    dom.orbitLoader.classList.remove('is-visible');
  }
}

async function warmCacheForWallpaper(wp) {
  if (!wp || state.cachedUrls.has(wp.fullResMedia)) return;
  state.cachedUrls.add(wp.fullResMedia);

  if (!('caches' in window)) return;
  try {
    const cache = await caches.open(MEDIA_CACHE_NAME);
    const existing = await cache.match(wp.fullResMedia);
    if (!existing) {
      const response = await fetch(wp.fullResMedia, { mode: 'cors' });
      if (response && response.ok) {
        await cache.put(wp.fullResMedia, response.clone());
      }
    }
  } catch {
    // Cross-origin opaque or offline; silently ignore
  }
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

/* ==========================================================================
   MEDIA LAYER MANAGEMENT (Dual-buffered Bg + Screen-Locked Portal)
   ========================================================================== */

function getLayerRefs(key) {
  return key === 'a'
    ? { layer: dom.bgLayerA, video: dom.bgVideoA, img: dom.bgImgA }
    : { layer: dom.bgLayerB, video: dom.bgVideoB, img: dom.bgImgB };
}

function loadMediaIntoSlot(wp, videoEl, imgEl, { loop = true, playbackRate = 1, onReady } = {}) {
  let finished = false;
  const finish = (ok = true) => {
    if (finished) return;
    finished = true;
    onReady?.(ok);
  };

  if (wp.type === 'live') {
    imgEl.classList.remove('is-visible');
    imgEl.removeAttribute('src');

    videoEl.loop = loop;
    videoEl.muted = true;
    videoEl.playsInline = true;
    videoEl.playbackRate = playbackRate;

    const currentSrc = videoEl.getAttribute('src');
    if (currentSrc !== wp.fullResMedia) {
      videoEl.classList.remove('is-visible');
      videoEl.setAttribute('src', wp.fullResMedia);
      videoEl.load();
    }

    const reveal = () => {
      videoEl.playbackRate = playbackRate;
      videoEl.classList.add('is-visible');
      videoEl.play().catch(() => {});
      finish(true);
    };

    const fail = () => {
      finish(false);
    };

    if (videoEl.readyState >= 2) {
      reveal();
    } else {
      videoEl.addEventListener('loadeddata', reveal, { once: true });
      videoEl.addEventListener('canplay', reveal, { once: true });
      videoEl.addEventListener('error', fail, { once: true });
      setTimeout(() => {
        if (!finished) {
          videoEl.play().catch(() => {});
          finish(false);
        }
      }, 4500);
    }
  } else {
    videoEl.pause();
    videoEl.classList.remove('is-visible');
    videoEl.removeAttribute('src');

    const revealImg = () => {
      imgEl.classList.add('is-visible');
      finish(true);
    };

    const failImg = () => {
      imgEl.classList.remove('is-visible');
      finish(false);
    };

    if (imgEl.getAttribute('src') === wp.fullResMedia && imgEl.complete && imgEl.naturalWidth > 0) {
      revealImg();
    } else {
      imgEl.classList.remove('is-visible');
      imgEl.addEventListener('load', revealImg, { once: true });
      imgEl.addEventListener('error', failImg, { once: true });
      imgEl.setAttribute('src', wp.fullResMedia);
    }
  }
}

function setBackgroundImmediate(wp) {
  const refs = getLayerRefs(state.activeLayer);
  const otherRefs = getLayerRefs(state.activeLayer === 'a' ? 'b' : 'a');
  starfieldTargetAccent = wp.fallbackAccent || '#3c3a37';

  setOrbitLoading(true);
  loadMediaIntoSlot(wp, refs.video, refs.img, {
    loop: true,
    playbackRate: 1,
    onReady: () => {
      setOrbitLoading(false);
    },
  });

  refs.layer.classList.add('is-active');
  otherRefs.layer.classList.remove('is-active');
  otherRefs.video.pause();
}

function crossfadeBackground(wp) {
  const nextKey = state.activeLayer === 'a' ? 'b' : 'a';
  const nextRefs = getLayerRefs(nextKey);
  const prevRefs = getLayerRefs(state.activeLayer);
  starfieldTargetAccent = wp.fallbackAccent || '#3c3a37';

  setOrbitLoading(true);
  loadMediaIntoSlot(wp, nextRefs.video, nextRefs.img, {
    loop: true,
    playbackRate: 1,
    onReady: () => {
      setOrbitLoading(false);
      nextRefs.layer.classList.add('is-active');
      prevRefs.layer.classList.remove('is-active');
      setTimeout(() => {
        prevRefs.video.pause();
      }, 650);
      state.activeLayer = nextKey;
    },
  });
}

function updatePortalPreview(nextWp) {
  dom.nextIndex.textContent = nextWp.indexNumber;
  dom.nextTitle.textContent = nextWp.label;
  dom.portalWindow.setAttribute('aria-label', `Jump to ${nextWp.label} wallpaper`);
  dom.portalTypeBadge.classList.toggle('is-live', nextWp.type === 'live');

  loadMediaIntoSlot(nextWp, dom.portalVideo, dom.portalImg, {
    loop: true,
    playbackRate: 1,
  });

  warmCacheForWallpaper(nextWp);
}

function updateMetadata(wp, { animate = false } = {}) {
  dom.regionTitle.textContent = wp.title;
  dom.regionIndex.textContent = wp.indexNumber;
  dom.regionBadge.textContent = wp.type === 'live' ? 'LIVE' : 'STILL';

  wp.shortSpecs.forEach((spec, idx) => {
    if (dom.specLabels[idx]) dom.specLabels[idx].textContent = spec.label;
    if (dom.specValues[idx]) dom.specValues[idx].textContent = spec.value;
  });

  // Update active sector highlight subtly when browsing in All
  if (animate && !prefersReducedMotion) {
    dom.regionTitle.classList.remove('rise-in');
    dom.specsList.classList.remove('rise-in', 'rise-delay-1');
    dom.setWallpaperBtn.parentElement.classList.remove('rise-in', 'rise-delay-2');

    void dom.regionTitle.offsetWidth;
    dom.regionTitle.classList.add('rise-in');
    dom.specsList.classList.add('rise-in', 'rise-delay-1');
    dom.setWallpaperBtn.parentElement.classList.add('rise-in', 'rise-delay-2');
  }

  // Keep grid current indicator synced
  dom.wallpaperGrid.querySelectorAll('.grid-card').forEach((card) => {
    card.classList.toggle('is-current', card.dataset.id === wp.id);
  });
}

function measurePortalOffset() {
  const stageRect = dom.portalStage.getBoundingClientRect();
  if (!stageRect.width || !stageRect.height) return;
  const w = dom.portalWindow.offsetWidth || stageRect.width;
  const h = dom.portalWindow.offsetHeight || stageRect.height;
  const left = stageRect.left + (stageRect.width - w) / 2;
  const top = stageRect.top + (stageRect.height - h) / 2;

  document.documentElement.style.setProperty('--portal-left', `${left.toFixed(1)}px`);
  document.documentElement.style.setProperty('--portal-top', `${top.toFixed(1)}px`);
}

function getUnrotatedPortalRect() {
  const stageRect = dom.portalStage.getBoundingClientRect();
  const w = dom.portalWindow.offsetWidth || stageRect.width;
  const h = dom.portalWindow.offsetHeight || stageRect.height;
  const left = stageRect.left + (stageRect.width - w) / 2;
  const top = stageRect.top + (stageRect.height - h) / 2;
  return { left, top, width: w, height: h, right: left + w, bottom: top + h };
}

/* ==========================================================================
   PORTAL TILT ENGINE (Gyroscope ±15° + Pointer/Touch Drag)
   ========================================================================== */

let tiltRaf = null;

function applyTiltStyles() {
  const tx = state.portalTiltX;
  const ty = state.portalTiltY;
  const shiftX = -ty * 0.55;
  const shiftY = tx * 0.55;
  const sheenX = clamp(50 - ty * 2.5, 8, 92);
  const sheenY = clamp(42 + tx * 2.5, 8, 92);

  dom.portalWindow.style.setProperty('--portal-tilt-x', `${tx.toFixed(2)}deg`);
  dom.portalWindow.style.setProperty('--portal-tilt-y', `${ty.toFixed(2)}deg`);
  dom.portalWindow.style.setProperty('--portal-shift-x', `${shiftX.toFixed(2)}px`);
  dom.portalWindow.style.setProperty('--portal-shift-y', `${shiftY.toFixed(2)}px`);
  dom.portalWindow.style.setProperty('--sheen-x', `${sheenX.toFixed(1)}%`);
  dom.portalWindow.style.setProperty('--sheen-y', `${sheenY.toFixed(1)}%`);
}

function startTiltLoop() {
  if (prefersReducedMotion || tiltRaf) return;
  const tick = () => {
    const ease = state.portalDragging ? 0.24 : 0.11;
    state.portalTiltX += (state.targetTiltX - state.portalTiltX) * ease;
    state.portalTiltY += (state.targetTiltY - state.portalTiltY) * ease;

    if (!state.isTransitioning && !state.isPreview && state.isPreloaderDone) {
      applyTiltStyles();
    }
    tiltRaf = requestAnimationFrame(tick);
  };
  tiltRaf = requestAnimationFrame(tick);
}

function resetPortalTiltImmediate() {
  state.targetTiltX = 0;
  state.targetTiltY = 0;
  state.portalTiltX = 0;
  state.portalTiltY = 0;
  dom.portalWindow.classList.add('is-resetting');
  applyTiltStyles();
  setTimeout(() => dom.portalWindow.classList.remove('is-resetting'), 620);
}

function requestGyroPermission() {
  if (prefersReducedMotion || state.gyroRequested) return;
  state.gyroRequested = true;

  if (typeof DeviceOrientationEvent === 'undefined') return;
  const attach = () => {
    window.addEventListener(
      'deviceorientation',
      (e) => {
        if (state.portalDragging || state.isTransitioning || state.isGridOpen || state.isWpSheetOpen) return;
        if (e.beta === null || e.gamma === null) return;
        if (state.gyroBaseBeta === null) {
          state.gyroBaseBeta = e.beta;
          state.gyroBaseGamma = e.gamma;
        }
        state.gyroActive = true;
        const dBeta = e.beta - state.gyroBaseBeta;
        const dGamma = e.gamma - state.gyroBaseGamma;
        state.targetTiltX = clamp(-dBeta * 0.45, -15, 15);
        state.targetTiltY = clamp(dGamma * 0.45, -15, 15);
      },
      { passive: true }
    );
  };

  if (typeof DeviceOrientationEvent.requestPermission === 'function') {
    DeviceOrientationEvent.requestPermission()
      .then((res) => {
        if (res === 'granted') attach();
      })
      .catch(() => {});
  } else {
    attach();
  }
}

/* ==========================================================================
   SIGNATURE PORTAL JUMP TRANSITION
   ========================================================================== */

async function jumpToWallpaper(targetId, { sourceRect = null, fromPortal = false } = {}) {
  if (state.isTransitioning || targetId === state.currentId) return;
  const targetWp = getWallpaperById(targetId);
  if (!targetWp) return;

  state.isTransitioning = true;
  if (state.isPreview) setPreviewMode(false);
  starfieldWarp = 7;

  // Reduced motion: crisp crossfade
  if (prefersReducedMotion) {
    state.currentId = targetWp.id;
    crossfadeBackground(targetWp);
    updateMetadata(targetWp, { animate: false });
    updatePortalPreview(getNextWallpaper(targetWp.id, state.activeSector));
    await wait(320);
    state.isTransitioning = false;
    return;
  }

  // Step 1: Blur out HUD chrome (0.45s ease)
  dom.app.dataset.phase = 'exiting';
  resetPortalTiltImmediate();

  // Compute start clip-path from exact portal bounds (or clicked grid card bounds)
  const rect = sourceRect || getUnrotatedPortalRect();
  const radius = sourceRect
    ? 22
    : parseFloat(getComputedStyle(dom.portalWindow).borderRadius) || 76;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const insetTop = Math.max(0, rect.top);
  const insetRight = Math.max(0, vw - rect.right);
  const insetBottom = Math.max(0, vh - rect.bottom);
  const insetLeft = Math.max(0, rect.left);

  // Prepare transition stage media (prefer transitionVideo at 1.3x if available)
  const stage = dom.transitionStage;
  const tv = dom.transitionVideo;
  const ti = dom.transitionImg;

  const useTransitionVideo = Boolean(targetWp.transitionVideo || targetWp.type === 'live');
  const transitionSrc = targetWp.transitionVideo || targetWp.fullResMedia;

  tv.classList.remove('is-visible');
  ti.classList.remove('is-visible');
  stage.style.transition = 'none';
  stage.style.opacity = '1';
  stage.style.clipPath = `inset(${insetTop}px ${insetRight}px ${insetBottom}px ${insetLeft}px round ${radius}px)`;
  stage.style.webkitClipPath = stage.style.clipPath;
  stage.classList.add('is-active');

  let videoStarted = false;
  if (useTransitionVideo) {
    ti.removeAttribute('src');
    tv.loop = false;
    tv.muted = true;
    tv.playsInline = true;
    tv.playbackRate = 1.3;
    if (tv.getAttribute('src') !== transitionSrc) {
      tv.setAttribute('src', transitionSrc);
      tv.load();
    } else {
      try {
        tv.currentTime = 0;
      } catch {}
    }

    await new Promise((resolve) => {
      let done = false;
      const go = () => {
        if (done) return;
        done = true;
        tv.classList.add('is-visible');
        tv.play().catch(() => {});
        videoStarted = true;
        resolve();
      };
      if (tv.readyState >= 2) go();
      else {
        tv.addEventListener('canplay', go, { once: true });
        tv.addEventListener('loadeddata', go, { once: true });
        tv.addEventListener('error', () => {
          if (!done) {
            done = true;
            resolve();
          }
        }, { once: true });
        setTimeout(() => {
          if (!done) {
            done = true;
            resolve();
          }
        }, 700);
      }
    });
  } else {
    tv.pause();
    tv.removeAttribute('src');
    if (ti.getAttribute('src') !== targetWp.fullResMedia) {
      await new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          resolve();
        };
        ti.addEventListener('load', finish, { once: true });
        ti.addEventListener('error', finish, { once: true });
        ti.setAttribute('src', targetWp.fullResMedia);
        if (ti.complete && ti.naturalWidth > 0) finish();
        setTimeout(finish, 420);
      });
    }
    ti.classList.add('is-visible');
  }

  // Brief beat so HUD blur starts cleanly before expansion
  if (fromPortal) {
    await wait(140);
  }

  // Step 2: Expand portal window smoothly to full screen (easeInOutCubic ~1.05s)
  void stage.offsetWidth;
  stage.style.transition =
    'clip-path 1.05s cubic-bezier(0.65, 0, 0.35, 1), -webkit-clip-path 1.05s cubic-bezier(0.65, 0, 0.35, 1), opacity 0.45s ease';
  stage.style.clipPath = 'inset(0px 0px 0px 0px round 0px)';
  stage.style.webkitClipPath = 'inset(0px 0px 0px 0px round 0px)';

  // Pre-commit target wallpaper onto hidden background buffer during expansion
  const nextKey = state.activeLayer === 'a' ? 'b' : 'a';
  const nextRefs = getLayerRefs(nextKey);
  const prevRefs = getLayerRefs(state.activeLayer);
  starfieldTargetAccent = targetWp.fallbackAccent || '#3c3a37';

  loadMediaIntoSlot(targetWp, nextRefs.video, nextRefs.img, {
    loop: true,
    playbackRate: 1,
  });

  // Step 3: Let transition video play forward smoothly (capped so jumps always feel snappy)
  if (videoStarted && targetWp.transitionVideo) {
    await wait(1150);
  } else {
    await wait(1060);
  }

  // Step 4: Hold final frame seamlessly while committing new wallpaper state underneath
  nextRefs.layer.classList.add('is-active');
  prevRefs.layer.classList.remove('is-active');
  prevRefs.video.pause();
  state.activeLayer = nextKey;
  state.currentId = targetWp.id;

  const upcomingNext = getNextWallpaper(targetWp.id, state.activeSector);
  updateMetadata(targetWp, { animate: false });
  updatePortalPreview(upcomingNext);
  warmCacheForWallpaper(targetWp);

  // Prep portal window mask at scale 0 before fading off transition overlay
  dom.portalWindow.classList.add('is-mask-hidden');
  dom.portalWindow.classList.remove('is-mask-opening');

  await wait(80);
  stage.style.opacity = '0';
  dom.app.dataset.phase = 'revealing';

  await wait(380);
  stage.classList.remove('is-active');
  tv.pause();

  // Step 5: Open new portal mask from scale 0 -> 1 (~1.05s) + staggered rise
  dom.app.dataset.phase = 'home';
  measurePortalOffset();
  dom.portalWindow.classList.remove('is-mask-hidden');
  void dom.portalWindow.offsetWidth;
  dom.portalWindow.classList.add('is-mask-opening');
  updateMetadata(targetWp, { animate: true });

  setTimeout(() => {
    dom.portalWindow.classList.remove('is-mask-opening');
    measurePortalOffset();
  }, 1080);

  state.isTransitioning = false;
}

/* ==========================================================================
   LAUNCH PRELOADER (~2.8s)
   ========================================================================== */

async function runPreloader() {
  const initialWp = getWallpaperById('mars');
  const nextWp = getNextWallpaper(initialWp.id, state.activeSector);

  // Warm background Mars & next Earth while preloader runs
  setBackgroundImmediate(initialWp);
  updateMetadata(initialWp, { animate: false });
  updatePortalPreview(nextWp);
  warmCacheForWallpaper(initialWp);

  // Reveal preloader approach video as soon as ready
  dom.preloaderVideo.addEventListener(
    'loadeddata',
    () => dom.preloaderVideo.classList.add('is-ready'),
    { once: true }
  );
  dom.preloaderVideo.addEventListener(
    'canplay',
    () => dom.preloaderVideo.classList.add('is-ready'),
    { once: true }
  );
  if (dom.preloaderVideo.readyState >= 2) {
    dom.preloaderVideo.classList.add('is-ready');
  }
  dom.preloaderVideo.play().catch(() => {});

  const duration = prefersReducedMotion ? 900 : 2750;
  const start = performance.now();

  await new Promise((resolve) => {
    function step(now) {
      const t = clamp((now - start) / duration, 0, 1);
      // Smooth easeOutQuart curve for authentic orbital approach deceleration
      const eased = 1 - Math.pow(1 - t, 3.2);
      const pct = Math.round(eased * 100);
      dom.preloaderCounter.textContent = String(pct);
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        resolve();
      }
    }
    requestAnimationFrame(step);
  });

  // Counter blurs and drifts upward
  dom.preloaderCounterWrap.classList.add('is-exit');

  // Measure target header logo slot & glide preloader logo into it
  const fromRect = dom.preloaderLogoWrap.getBoundingClientRect();
  const toRect = dom.brandHomeBtn.getBoundingClientRect();
  const dx = toRect.left + toRect.width / 2 - (fromRect.left + fromRect.width / 2);
  const dy = toRect.top + toRect.height / 2 - (fromRect.top + fromRect.height / 2);
  const scale = Math.max(0.4, (toRect.width * 0.88) / fromRect.width);

  dom.brandHomeBtn.style.opacity = '0';
  dom.preloaderLogoWrap.style.transition = prefersReducedMotion
    ? 'opacity 0.25s ease'
    : 'transform 0.9s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease';
  dom.preloaderLogoWrap.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${scale})`;

  // Fade out preloader and reveal first cosmic region with cinematic mask
  dom.portalWindow.classList.add('is-mask-hidden');
  dom.app.dataset.phase = 'home';
  dom.preloader.classList.add('is-fading');
  dom.preloaderVideo.pause();

  await wait(prefersReducedMotion ? 220 : 520);

  measurePortalOffset();
  dom.portalWindow.classList.remove('is-mask-hidden');
  if (!prefersReducedMotion) {
    dom.portalWindow.classList.add('is-mask-opening');
  }
  updateMetadata(initialWp, { animate: true });

  await wait(prefersReducedMotion ? 160 : 420);

  dom.brandHomeBtn.style.opacity = '1';
  dom.preloaderLogoWrap.style.opacity = '0';
  dom.preloader.classList.add('is-done');
  dom.preloaderLogoWrap.style.display = 'none';
  dom.preloaderCounterWrap.style.display = 'none';
  state.isPreloaderDone = true;

  setTimeout(() => {
    dom.portalWindow.classList.remove('is-mask-opening');
    measurePortalOffset();
  }, 1100);
}

/* ==========================================================================
   PREVIEW MODE (Hide All UI Chrome)
   ========================================================================== */

function setPreviewMode(enabled) {
  state.isPreview = enabled;
  dom.app.dataset.preview = enabled ? 'true' : 'false';
  dom.previewToggleBtn.setAttribute('aria-pressed', enabled ? 'true' : 'false');

  clearTimeout(state.previewHintTimer);
  if (enabled) {
    dom.previewExitPill.classList.add('is-visible');
    state.previewHintTimer = setTimeout(() => {
      dom.previewExitPill.classList.remove('is-visible');
    }, 2400);
  } else {
    dom.previewExitPill.classList.remove('is-visible');
  }
}

/* ==========================================================================
   SECTOR FILTERING (Top Pill)
   ========================================================================== */

function setSectorFilter(sector) {
  state.activeSector = sector;
  dom.sectorBtns.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.sector === sector);
  });

  const currentWp = getWallpaperById(state.currentId);
  if (sector !== 'All' && currentWp.sector !== sector) {
    const firstMatch = COSMIC_WALLPAPERS.find((wp) => wp.sector === sector);
    if (firstMatch) {
      jumpToWallpaper(firstMatch.id, { fromPortal: false });
      return;
    }
  }
  updatePortalPreview(getNextWallpaper(state.currentId, sector));
}

/* ==========================================================================
   EXPLORE GRID SHEET
   ========================================================================== */

function matchesGridFilter(wp, filter) {
  if (filter === 'All') return true;
  if (filter === 'Live') return wp.type === 'live';
  if (filter === 'Still') return wp.type === 'still';
  return wp.sector === filter;
}

function renderGrid() {
  const items = COSMIC_WALLPAPERS.filter((wp) => matchesGridFilter(wp, state.gridFilter));
  dom.gridCount.textContent = `${items.length} ${items.length === 1 ? 'Region' : 'Regions'}`;

  dom.wallpaperGrid.innerHTML = '';
  const frag = document.createDocumentFragment();

  for (const wp of items) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `grid-card${wp.id === state.currentId ? ' is-current' : ''}`;
    btn.dataset.id = wp.id;
    btn.setAttribute('aria-label', `Open ${wp.label} wallpaper`);

    if (wp.type === 'live') {
      const glow = document.createElement('div');
      glow.className = 'grid-card-glow';
      glow.style.background = `radial-gradient(circle at 50% 38%, ${wp.fallbackAccent} 0%, #141210 72%, #090807 100%)`;
      btn.appendChild(glow);

      const vid = document.createElement('video');
      vid.className = 'grid-card-media';
      vid.muted = true;
      vid.playsInline = true;
      vid.loop = true;
      vid.preload = 'metadata';
      vid.src = `${wp.previewMedia}#t=0.4`;
      btn.appendChild(vid);
    } else {
      const img = document.createElement('img');
      img.className = 'grid-card-media';
      img.src = wp.previewMedia;
      img.alt = wp.label;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.style.backgroundColor = wp.fallbackAccent;
      btn.appendChild(img);
    }

    const scrim = document.createElement('div');
    scrim.className = 'grid-card-scrim';
    btn.appendChild(scrim);

    const top = document.createElement('div');
    top.className = 'grid-card-top';
    top.innerHTML = `
      <span class="grid-card-index">${wp.indexNumber}</span>
      ${wp.type === 'live' ? '<span class="grid-card-live"><span class="live-dot"></span>LIVE</span>' : ''}
    `;
    btn.appendChild(top);

    const bottom = document.createElement('div');
    bottom.className = 'grid-card-bottom';
    bottom.innerHTML = `
      <span class="grid-card-title">${wp.title}</span>
      <span class="grid-card-sector">${wp.sector}</span>
    `;
    btn.appendChild(bottom);

    btn.addEventListener('click', () => {
      const cardRect = btn.getBoundingClientRect();
      closeGridSheet();
      setTimeout(() => {
        jumpToWallpaper(wp.id, { sourceRect: cardRect, fromPortal: false });
      }, 120);
    });

    frag.appendChild(btn);
  }

  dom.wallpaperGrid.appendChild(frag);
}

function openGridSheet() {
  if (state.isGridOpen) return;
  closeWallpaperSheet();
  if (state.isPreview) setPreviewMode(false);
  state.isGridOpen = true;
  dom.gridToggleBtn.setAttribute('aria-expanded', 'true');
  renderGrid();
  dom.gridScroll.scrollTop = 0;

  dom.gridBackdrop.hidden = false;
  dom.gridSheet.hidden = false;
  requestAnimationFrame(() => {
    dom.gridBackdrop.classList.add('is-open');
    dom.gridSheet.classList.add('is-open');
  });

  // Gently play visible live video previews inside grid
  dom.wallpaperGrid.querySelectorAll('video').forEach((v) => {
    v.play().catch(() => {});
  });
}

function closeGridSheet() {
  if (!state.isGridOpen) return;
  state.isGridOpen = false;
  dom.gridToggleBtn.setAttribute('aria-expanded', 'false');
  dom.gridBackdrop.classList.remove('is-open');
  dom.gridSheet.classList.remove('is-open');

  dom.wallpaperGrid.querySelectorAll('video').forEach((v) => v.pause());

  setTimeout(() => {
    if (!state.isGridOpen) {
      dom.gridBackdrop.hidden = true;
      dom.gridSheet.hidden = true;
    }
  }, 380);
}

/* ==========================================================================
   SET WALLPAPER SHEET & NATIVE SAVE / SHARE FLOW
   ========================================================================== */

function openWallpaperSheet() {
  if (state.isWpSheetOpen) return;
  closeGridSheet();
  const wp = getWallpaperById(state.currentId);
  state.isWpSheetOpen = true;

  dom.wpSheetKicker.textContent = `${wp.indexNumber} · ${wp.sector} · ${wp.type === 'live' ? 'Live' : 'Still'}`;
  dom.wpSheetTitle.textContent = wp.title;
  dom.wpSheetSub.textContent =
    wp.type === 'live'
      ? 'Full-resolution looping video wallpaper'
      : 'Ultra-high-resolution vertical still wallpaper';
  if (getNativeWallpaperBridge()) {
    dom.wpSheetNote.textContent =
      wp.type === 'live'
        ? 'Downloads the looping MP4 and opens Android’s native Live Wallpaper preview.'
        : 'Applies instantly in one tap using Android WallpaperManager.';
  } else {
    dom.wpSheetNote.textContent =
      'On mobile, this opens your native Save / Share sheet or downloads directly in full resolution.';
  }
  dom.wpLockSub.textContent =
    wp.type === 'live' ? 'Supports live motion lock screen' : 'Crisp edge-to-edge lock framing';
  dom.wpSaveLabel.textContent =
    wp.type === 'live' ? 'Download Live Wallpaper' : 'Save to Photos';
  dom.wpSaveSub.textContent =
    wp.type === 'live' ? 'Native MP4 loop in full resolution' : 'Native full-resolution image file';

  if (wp.type === 'still') {
    dom.wpSheetThumb.src = wp.previewMedia;
    dom.wpSheetThumb.style.visibility = 'visible';
  } else {
    dom.wpSheetThumb.style.visibility = 'hidden';
    dom.wpSheetThumb.removeAttribute('src');
    dom.wpSheetThumb.parentElement.style.background = `radial-gradient(circle at 40% 35%, ${wp.fallbackAccent}, #090807)`;
  }

  dom.wallpaperBackdrop.hidden = false;
  dom.wallpaperSheet.hidden = false;
  requestAnimationFrame(() => {
    dom.wallpaperBackdrop.classList.add('is-open');
    dom.wallpaperSheet.classList.add('is-open');
  });
}

function closeWallpaperSheet() {
  if (!state.isWpSheetOpen) return;
  state.isWpSheetOpen = false;
  dom.wallpaperBackdrop.classList.remove('is-open');
  dom.wallpaperSheet.classList.remove('is-open');

  setTimeout(() => {
    if (!state.isWpSheetOpen) {
      dom.wallpaperBackdrop.hidden = true;
      dom.wallpaperSheet.hidden = true;
    }
  }, 360);
}

function getNativeWallpaperBridge() {
  try {
    if (window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.WallpaperBridge) {
      return window.Capacitor.Plugins.WallpaperBridge;
    }
  } catch {}
  return null;
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not encode file'));
    reader.readAsDataURL(blob);
  });
}

async function downloadOrShareWallpaper(targetMode) {
  const wp = getWallpaperById(state.currentId);
  const modeLabels = {
    home: 'Home Screen',
    lock: 'Lock Screen',
    both: 'Home & Lock Screen',
    save: wp.type === 'live' ? 'Live Wallpaper' : 'Photos',
  };

  const nativeBridge = getNativeWallpaperBridge();

  // Native Android APK path (true one-tap WallpaperManager + Live WallpaperService + MediaStore)
  if (nativeBridge) {
    try {
      if (targetMode !== 'save' && wp.type === 'live') {
        showToast(`Preparing live ${wp.label} wallpaper…`, 3200);
        await nativeBridge.setLiveWallpaper({ url: wp.fullResMedia, title: wp.label });
        showToast(`Tap "Set wallpaper" to apply ${wp.label}`, 3000);
        closeWallpaperSheet();
        return;
      }

      showToast(
        targetMode === 'save'
          ? `Saving ${wp.label} to Gallery…`
          : `Applying ${wp.label} to ${modeLabels[targetMode]}…`,
        2600
      );

      const response = await fetch(wp.fullResMedia, { mode: 'cors' });
      if (!response.ok) throw new Error('Fetch failed');
      const blob = await response.blob();
      const mime = blob.type || (wp.type === 'live' ? 'video/mp4' : 'image/jpeg');
      const base64 = await blobToBase64(blob);

      if (targetMode === 'save') {
        await nativeBridge.saveMedia({ base64, fileName: wp.fileName, mimeType: mime });
        showToast(`Saved ${wp.label} to Gallery → Cosmic Portal`, 3000);
      } else {
        await nativeBridge.setStillWallpaper({ base64, target: targetMode });
        showToast(`Applied ${wp.label} to ${modeLabels[targetMode]}`, 3000);
      }
      closeWallpaperSheet();
      return;
    } catch (err) {
      showToast(`Could not apply natively: ${err?.message || 'try Save to Photos'}`, 3400);
      closeWallpaperSheet();
      return;
    }
  }

  // Web browser path
  showToast(`Preparing ${wp.label} for ${modeLabels[targetMode] || 'save'}…`, 2200);

  try {
    const response = await fetch(wp.fullResMedia, { mode: 'cors' });
    if (!response.ok) throw new Error('Fetch failed');
    const blob = await response.blob();
    const mime = blob.type || (wp.type === 'live' ? 'video/mp4' : 'image/jpeg');
    const file = new File([blob], wp.fileName, { type: mime });

    // Prefer native Web Share sheet on mobile when applying to Home/Lock/Both
    if (
      targetMode !== 'save' &&
      navigator.canShare &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        title: `${wp.label} — Cosmic Portal`,
        files: [file],
      });
      showToast(`Shared ${wp.label} — select "Use as Wallpaper"`);
      closeWallpaperSheet();
      return;
    }

    // Trigger direct native file download
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = wp.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);

    showToast(
      targetMode === 'save'
        ? `Saved ${wp.label} in full resolution`
        : `${wp.label} saved — apply via ${modeLabels[targetMode]} settings`,
      3400
    );
    closeWallpaperSheet();
  } catch {
    // Graceful fallback when CORS blocks blob fetch on remote hosts
    window.open(wp.fullResMedia, '_blank', 'noopener,noreferrer');
    showToast(`Opened full-res ${wp.label} — long-press or save to device`, 3400);
    closeWallpaperSheet();
  }
}

/* ==========================================================================
   TOUCH, POINTER & KEYBOARD GESTURE BINDINGS
   ========================================================================== */

function bindEvents() {
  // Window measurements
  window.addEventListener('resize', measurePortalOffset);
  window.addEventListener('orientationchange', () => setTimeout(measurePortalOffset, 200));

  // Brand Home button resets to Mars in All
  dom.brandHomeBtn.addEventListener('click', () => {
    requestGyroPermission();
    setSectorFilter('All');
    if (state.currentId !== 'mars') {
      jumpToWallpaper('mars', { fromPortal: false });
    }
  });

  // Top bar sector filters
  dom.sectorBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      requestGyroPermission();
      setSectorFilter(btn.dataset.sector);
    });
  });

  // Grid sheet open/close/filters
  dom.gridToggleBtn.addEventListener('click', () => {
    requestGyroPermission();
    openGridSheet();
  });
  dom.gridCloseBtn.addEventListener('click', closeGridSheet);
  dom.gridBackdrop.addEventListener('click', closeGridSheet);

  dom.gridFilters.forEach((chip) => {
    chip.addEventListener('click', () => {
      state.gridFilter = chip.dataset.filter;
      dom.gridFilters.forEach((c) => {
        const active = c === chip;
        c.classList.toggle('is-active', active);
        c.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      renderGrid();
      dom.gridScroll.scrollTop = 0;
      dom.wallpaperGrid.querySelectorAll('video').forEach((v) => v.play().catch(() => {}));
    });
  });

  // Drag handle swipe down to dismiss Grid sheet (touch + mouse)
  let sheetStartY = 0;
  let sheetDragging = false;
  dom.gridDragHandle.addEventListener('pointerdown', (e) => {
    sheetDragging = true;
    sheetStartY = e.clientY;
    dom.gridDragHandle.setPointerCapture?.(e.pointerId);
  });
  dom.gridDragHandle.addEventListener('pointermove', (e) => {
    if (!sheetDragging) return;
    const dy = e.clientY - sheetStartY;
    if (dy > 0) {
      dom.gridSheet.style.transition = 'none';
      dom.gridSheet.style.transform = `translateY(${dy}px)`;
    }
  });
  const endSheetDrag = (e) => {
    if (!sheetDragging) return;
    sheetDragging = false;
    dom.gridDragHandle.releasePointerCapture?.(e.pointerId);
    const dy = e.clientY - sheetStartY;
    dom.gridSheet.style.transition = '';
    dom.gridSheet.style.transform = '';
    if (dy > 80) closeGridSheet();
  };
  dom.gridDragHandle.addEventListener('pointerup', endSheetDrag);
  dom.gridDragHandle.addEventListener('pointercancel', endSheetDrag);

  // Set Wallpaper sheet
  dom.setWallpaperBtn.addEventListener('click', () => {
    requestGyroPermission();
    openWallpaperSheet();
  });
  dom.wpCloseBtn.addEventListener('click', closeWallpaperSheet);
  dom.wallpaperBackdrop.addEventListener('click', closeWallpaperSheet);
  dom.wpOptionBtns.forEach((btn) => {
    btn.addEventListener('click', () => downloadOrShareWallpaper(btn.dataset.target));
  });

  // Preview mode toggle
  dom.previewToggleBtn.addEventListener('click', () => {
    requestGyroPermission();
    setPreviewMode(!state.isPreview);
  });

  // Tap anywhere to exit Preview mode
  dom.app.addEventListener('click', (e) => {
    if (state.isPreview && !e.target.closest('#preview-toggle-btn')) {
      setPreviewMode(false);
    }
  });

  // Unified swipe action helper (works for touch, mouse drag, portal swipe, and trackpad wheel)
  const SWIPE_X_MIN = 52;
  const SWIPE_Y_MIN = 58;
  let lastSwipeAt = 0;

  function handleSwipeDelta(dx, dy) {
    const now = performance.now();
    if (now - lastSwipeAt < 350 || state.isTransitioning || state.isGridOpen || state.isWpSheetOpen) {
      return false;
    }
    if (Math.abs(dx) >= SWIPE_X_MIN && Math.abs(dx) > Math.abs(dy) * 1.2) {
      lastSwipeAt = now;
      if (dx < 0) {
        jumpToWallpaper(getNextWallpaper(state.currentId, state.activeSector).id, { fromPortal: false });
      } else {
        jumpToWallpaper(getPrevWallpaper(state.currentId, state.activeSector).id, { fromPortal: false });
      }
      return true;
    }
    if (dy <= -SWIPE_Y_MIN && Math.abs(dy) > Math.abs(dx) * 1.2) {
      lastSwipeAt = now;
      openGridSheet();
      return true;
    }
    return false;
  }

  // Portal Window: drag to tilt (±15°), swipe left/right/up, or tap to jump
  let pDown = false;
  let pStartX = 0;
  let pStartY = 0;
  let pMoved = 0;

  dom.portalWindow.addEventListener('pointerdown', (e) => {
    if (state.isTransitioning || state.isPreview || !state.isPreloaderDone) return;
    requestGyroPermission();
    pDown = true;
    state.portalDragging = true;
    pStartX = e.clientX;
    pStartY = e.clientY;
    pMoved = 0;
    dom.portalWindow.setPointerCapture?.(e.pointerId);
  });

  dom.portalWindow.addEventListener('pointermove', (e) => {
    if (!pDown || prefersReducedMotion) return;
    const dx = e.clientX - pStartX;
    const dy = e.clientY - pStartY;
    pMoved = Math.max(pMoved, Math.hypot(dx, dy));
    state.targetTiltY = clamp(dx * 0.14, -15, 15);
    state.targetTiltX = clamp(-dy * 0.14, -15, 15);
  });

  const endPortalPointer = (e, cancelled = false) => {
    if (!pDown) return;
    pDown = false;
    state.portalDragging = false;
    dom.portalWindow.releasePointerCapture?.(e.pointerId);

    const dx = e.clientX - pStartX;
    const dy = e.clientY - pStartY;

    if (!cancelled && handleSwipeDelta(dx, dy)) {
      if (!state.gyroActive) {
        state.targetTiltX = 0;
        state.targetTiltY = 0;
      }
      return;
    }

    if (!cancelled && pMoved < 12) {
      const nextWp = getNextWallpaper(state.currentId, state.activeSector);
      jumpToWallpaper(nextWp.id, { fromPortal: true });
    } else if (!state.gyroActive) {
      state.targetTiltX = 0;
      state.targetTiltY = 0;
    }
  };

  dom.portalWindow.addEventListener('pointerup', (e) => endPortalPointer(e, false));
  dom.portalWindow.addEventListener('pointercancel', (e) => endPortalPointer(e, true));
  dom.portalWindow.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!state.isTransitioning && state.isPreloaderDone) {
        jumpToWallpaper(getNextWallpaper(state.currentId, state.activeSector).id, { fromPortal: true });
      }
    }
  });

  // Subtle ambient mouse tilt on desktop devices (when not dragging)
  window.addEventListener(
    'pointermove',
    (e) => {
      if (
        e.pointerType !== 'mouse' ||
        prefersReducedMotion ||
        state.portalDragging ||
        state.isTransitioning ||
        state.isGridOpen ||
        state.isWpSheetOpen
      ) {
        return;
      }
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      state.targetTiltY = clamp(nx * 10, -15, 15);
      state.targetTiltX = clamp(-ny * 10, -15, 15);
    },
    { passive: true }
  );

  // Unified Home Screen Gestures (Touch + Mouse Drag): Swipe Left/Right, Swipe Up, Long-Press Preview
  let swipeStartX = 0;
  let swipeStartY = 0;
  let swipeActive = false;
  let swipePointerId = null;

  dom.app.addEventListener('pointerdown', (e) => {
    if (
      !state.isPreloaderDone ||
      state.isTransitioning ||
      state.isGridOpen ||
      state.isWpSheetOpen ||
      e.button > 0
    ) {
      return;
    }
    const target = e.target;
    if (
      target.closest('.sector-pill') ||
      target.closest('.portal-window') ||
      target.closest('.grid-sheet') ||
      target.closest('.wallpaper-sheet')
    ) {
      return;
    }

    swipeActive = true;
    swipePointerId = e.pointerId;
    swipeStartX = e.clientX;
    swipeStartY = e.clientY;

    // Long-press background (not buttons) temporarily hides UI
    if (!target.closest('button') && !state.isPreview) {
      clearTimeout(state.longPressTimer);
      state.longPressTimer = setTimeout(() => {
        state.longPressActive = true;
        setPreviewMode(true);
      }, 460);
    }
  });

  dom.app.addEventListener('pointermove', (e) => {
    if (!swipeActive || e.pointerId !== swipePointerId) return;
    const dx = e.clientX - swipeStartX;
    const dy = e.clientY - swipeStartY;
    if (Math.hypot(dx, dy) > 14) {
      clearTimeout(state.longPressTimer);
    }
  });

  const endAppSwipe = (e) => {
    if (e.pointerId !== swipePointerId) return;
    clearTimeout(state.longPressTimer);
    if (state.longPressActive) {
      state.longPressActive = false;
      setPreviewMode(false);
      swipeActive = false;
      swipePointerId = null;
      return;
    }
    if (!swipeActive) return;

    const dx = e.clientX - swipeStartX;
    const dy = e.clientY - swipeStartY;
    swipeActive = false;
    swipePointerId = null;
    handleSwipeDelta(dx, dy);
  };

  dom.app.addEventListener('pointerup', endAppSwipe);
  dom.app.addEventListener('pointercancel', endAppSwipe);

  // Trackpad two-finger horizontal swipe & vertical swipe-up to open Grid
  dom.app.addEventListener(
    'wheel',
    (e) => {
      if (
        !state.isPreloaderDone ||
        state.isTransitioning ||
        state.isGridOpen ||
        state.isWpSheetOpen ||
        e.target.closest('.sector-pill')
      ) {
        return;
      }
      if (Math.abs(e.deltaX) > 40 && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        e.preventDefault();
        handleSwipeDelta(-e.deltaX * 2, 0);
      } else if (e.deltaY > 65 && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        handleSwipeDelta(0, -e.deltaY * 2);
      }
    },
    { passive: false }
  );

  // Keyboard shortcuts for desktop accessibility
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (state.isWpSheetOpen) closeWallpaperSheet();
      else if (state.isGridOpen) closeGridSheet();
      else if (state.isPreview) setPreviewMode(false);
      return;
    }
    if (state.isGridOpen || state.isWpSheetOpen || !state.isPreloaderDone) return;
    if (e.key === 'ArrowRight') {
      jumpToWallpaper(getNextWallpaper(state.currentId, state.activeSector).id, { fromPortal: false });
    } else if (e.key === 'ArrowLeft') {
      jumpToWallpaper(getPrevWallpaper(state.currentId, state.activeSector).id, { fromPortal: false });
    } else if (e.key === 'ArrowUp' || e.key === 'g') {
      openGridSheet();
    } else if (e.key === 'p') {
      setPreviewMode(!state.isPreview);
    }
  });
}

/* ==========================================================================
   BOOT
   ========================================================================== */

function boot() {
  setupLogoFallbacks();
  initStarfield();
  bindEvents();
  startTiltLoop();
  registerServiceWorker();
  runPreloader();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
