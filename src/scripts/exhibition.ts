import { animate, createTimeline } from 'animejs';
import { MICRO, TRANSITION, HERO, EXIT, outExpo, outQuart, outQuad, inQuad, inCubic, inOutQuint, handoff, cappedStagger } from '../lib/motion';

interface LightboxPlate {
  id: string;
  plateNumber: string;
  title: string;
  studyLabel: string;
  aspectFamily: string;
  tone: string;
  alt: string;
  curatorialNote: string;
  src: string;
  width: number;
  height: number;
  capped: boolean;
}

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const modalOpen = () => document.documentElement.classList.contains('has-modal-open');

const DIAG_ENABLED = import.meta.env.DEV || import.meta.env.PUBLIC_LOCAL_DIAG === '1';
if (DIAG_ENABLED) void import('../styles/exhibition-diagnostics.css');

const diagParams = DIAG_ENABLED ? new URLSearchParams(window.location.search) : null;
const diagOff = new Set(
  DIAG_ENABLED && diagParams
    ? (diagParams.get('off') ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : []
);
const diagThreadMode = DIAG_ENABLED ? (diagParams?.get('thread') ?? (diagOff.has('thread') ? 'off' : '')) : '';
const isStaticMobileThread = (_vw: number) =>
  !DIAG_ENABLED || diagThreadMode !== 'orig';
const isChunkedRevealThread = (_vw: number) =>
  !DIAG_ENABLED || !diagThreadMode || diagThreadMode === 'enh-reveal' || diagThreadMode === 'enhplus-reveal';

function initAdaptiveHeader() {
  const hero = document.querySelector<HTMLElement>('.shutter-hero');
  if (!hero) return;

  let heroTop = 0;
  let heroHeight = 0;
  let vh = window.innerHeight || 900;
  let runway = 1;
  const reduced = prefersReducedMotion();
  let isLightZone = false;

  const updateZone = () => {
    const rectTop = heroTop - window.scrollY;
    const rectBottom = rectTop + heroHeight;
    const heroProgress = Math.max(0, Math.min(1, -rectTop / runway));
    const stoneDominates = !reduced && heroHeight > vh + 40 && heroProgress >= 0.04;
    const nextLight = stoneDominates || rectBottom <= 56;
    if (nextLight !== isLightZone) {
      isLightZone = nextLight;
      document.documentElement.classList.toggle('is-light-zone', isLightZone);
    }
  };

  const syncHeaderMetrics = () => {
    vh = window.innerHeight || 900;
    const rect = hero.getBoundingClientRect();
    heroTop = rect.top + window.scrollY;
    heroHeight = hero.offsetHeight;
    runway = Math.max(1, heroHeight - vh);
    updateZone();
  };

  window.addEventListener('scroll', updateZone, { passive: true });
  window.addEventListener('resize', syncHeaderMetrics, { passive: true });
  document.fonts?.ready?.then(syncHeaderMetrics);
  syncHeaderMetrics();
}

function initOpeningCurtain(onSettledOrInterrupted: () => void) {
  const root = document.documentElement;
  const stage = document.querySelector<HTMLElement>('[data-shutter-frame]');
  const shutterMedia = document.querySelector<HTMLElement>('[data-shutter-media]');
  const morphBox = document.querySelector<HTMLElement>('[data-curtain-morph]');
  const morphVeil = morphBox?.querySelector<HTMLElement>('[data-curtain-veil]');
  const morphType = document.querySelector<HTMLElement>('[data-curtain-type]');
  const morphLockup = morphType?.querySelector<HTMLElement>('[data-curtain-lockup]');
  const morphSlash = morphType?.querySelector<SVGSVGElement>('[data-curtain-morph-slash]');
  const slashPath = morphSlash?.querySelector<SVGPathElement>('[data-morph-slash-path]');
  const subwords = morphType?.querySelectorAll<HTMLElement>('[data-curtain-subword]');
  const wordmark = document.querySelector<HTMLElement>('[data-curtain-wordmark]');
  const chrome = document.querySelectorAll<HTMLElement>('.site-header, [data-hero-chrome]');
  const chromeAndWordmark = wordmark ? [...Array.from(chrome), wordmark] : Array.from(chrome);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (
    reducedMotion.matches ||
    !stage ||
    !morphBox ||
    !morphVeil ||
    !morphType ||
    !morphLockup ||
    !subwords?.length ||
    !wordmark ||
    window.scrollY > 12 ||
    window.location.hash
  ) {
    root.classList.remove('is-curtain-pending');
    return { isRunning: () => false };
  }

  let running = true;
  let accelerating = false;
  let fastAnim: ReturnType<typeof animate> | null = null;
  const stageBounds = stage.getBoundingClientRect();
  const cubeSize = Math.round(morphBox.offsetWidth) || (window.innerWidth <= 768 ? 40 : 44);
  const stillEl = subwords[0];
  const motionEl = subwords[1];
  const slashCenter = stillEl && motionEl
    ? (stillEl.offsetLeft + stillEl.offsetWidth - 3 + motionEl.offsetLeft) / 2
    : morphLockup.offsetWidth / 2;
  const cubeShiftX = Math.round(morphLockup.offsetWidth / 2 - slashCenter);
  const nameplateW = Math.min(stageBounds.width - 24, Math.ceil(morphLockup.scrollWidth));
  const boxState = { w: cubeSize, h: cubeSize, r: 10 };

  const syncBox = (revealStage: boolean) => {
    morphBox.style.width = boxState.w.toFixed(2) + 'px';
    morphBox.style.height = boxState.h.toFixed(2) + 'px';
    morphBox.style.borderRadius = boxState.r.toFixed(2) + 'px';
    const x = Math.max(0, (stageBounds.width - boxState.w) / 2);
    const y = Math.max(0, (stageBounds.height - boxState.h) / 2);
    const r = Math.max(0, boxState.r);
    // Move the clip around the lettering without moving its layout or raster origin.
    morphType.style.clipPath = `inset(${(y + 1).toFixed(2)}px ${(x + 1).toFixed(2)}px round ${Math.max(0, r - 1).toFixed(2)}px)`;
    if (revealStage) stage.style.clipPath = `inset(${y.toFixed(2)}px ${x.toFixed(2)}px round ${r.toFixed(2)}px)`;
  };

  const morphLayers = [morphBox, morphType];
  for (const layer of morphLayers) {
    layer.style.opacity = '0';
    layer.style.transform = 'scale(0)';
  }
  if (morphSlash && cubeShiftX !== 0) {
    morphSlash.style.transform = 'translateX(' + cubeShiftX + 'px)';
  }
  if (slashPath) {
    slashPath.style.strokeDasharray = '1';
    slashPath.style.strokeDashoffset = '1';
    slashPath.style.opacity = '0';
  }
  syncBox(false);

  const motion = createTimeline({ autoplay: false, onComplete: finish });

  // Beat 0 (0 -> 100ms): Quiet #09090B Obsidian canvas
  // Beat 1A (100ms -> 600ms): Cube emerges from nothing (scale 0 -> 1)
  motion.add(morphLayers, {
    scale: [0, 1],
    duration: 500,
    ease: outExpo,
  }, 100);
  motion.add(morphLayers, { opacity: [0, 1], duration: 220, ease: outQuad }, 100);

  // Beat 1B: Draw the golden slash and hold it steadily until elongation.
  if (slashPath) {
    motion.call(() => { slashPath.style.opacity = '1'; }, 450);
    motion.add(slashPath, {
      strokeDashoffset: [1, 0],
      duration: 450,
      ease: outExpo,
    }, 450);
  }

  // Beat 2 (1350ms -> 2500ms): 650ms symmetrical horizontal elongation + slash glides to optical center
  const elongDur = 650;
  const wordStart = 1350 + handoff(elongDur, 0.35);
  const wordDur = elongDur - handoff(elongDur, 0.35);
  motion.add(boxState, {
    w: [cubeSize, nameplateW],
    duration: elongDur,
    ease: outExpo,
    onUpdate: () => syncBox(false),
  }, 1350);
  if (morphSlash && cubeShiftX !== 0) {
    motion.add(morphSlash, {
      translateX: [cubeShiftX, 0],
      duration: elongDur,
      ease: outExpo,
    }, 1350);
  }
  subwords.forEach((word) => {
    motion.call(() => { word.style.visibility = 'visible'; }, wordStart);
    motion.add(word, {
      opacity: [0, 1],
      duration: wordDur,
      ease: outExpo,
    }, wordStart);
  });

  // Beat 3 (2500ms -> 3900ms): 1400ms rounded-box expansion unveiling the full-clarity Motion Hero.
  motion.add(morphLockup, { opacity: [1, 0], duration: 450, ease: outQuad }, 2750);
  motion.add(morphVeil, { opacity: [1, 0], duration: 180, ease: outQuad }, 2500);
  if (shutterMedia) {
    motion.add(shutterMedia, { scale: [1.12, 1], duration: 1400, ease: outExpo }, 2500);
  }
  motion.add(boxState, {
    w: [nameplateW, stageBounds.width],
    h: [cubeSize, stageBounds.height],
    duration: 1400,
    ease: inOutQuint,
    onUpdate: () => syncBox(true),
  }, 2500);
  motion.add(boxState, {
    r: [10, 0],
    duration: 220,
    ease: outQuad,
    onUpdate: () => syncBox(true),
  }, 3680);
  motion.add(chromeAndWordmark, { opacity: [0, 1], duration: 450, ease: outQuad }, 3450);
  motion.add(morphLayers, { opacity: [1, 0], duration: MICRO, ease: outQuad }, 3640);

  function cleanupListeners() {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', finish);
    window.removeEventListener('keydown', onKey);
    reducedMotion.removeEventListener('change', finish);
  }

  function finish() {
    if (!running) return;
    running = false;
    motion.cancel();
    fastAnim?.pause();
    cleanupListeners();
    root.classList.remove('is-curtain-pending');
    if (stage) stage.style.clipPath = '';
    shutterMedia?.removeAttribute('style');
    if (morphBox) {
      morphBox.removeAttribute('style');
      morphBox.style.display = 'none';
    }
    morphVeil?.removeAttribute('style');
    morphType?.removeAttribute('style');
    morphLockup?.removeAttribute('style');
    morphSlash?.removeAttribute('style');
    slashPath?.removeAttribute('style');
    subwords?.forEach((w) => w.removeAttribute('style'));
    chromeAndWordmark.forEach((element) => {
      element.style.opacity = '';
      element.style.pointerEvents = '';
    });
    onSettledOrInterrupted();
  }

  function accelerateFinish() {
    if (!running || accelerating) return;
    accelerating = true;
    motion.cancel();
    cleanupListeners();
    if (morphLockup) animate(morphLockup, { opacity: 0, duration: 160, ease: outQuad });
    if (morphVeil) animate(morphVeil, { opacity: 0, duration: 180, ease: outQuad });
    animate(morphLayers, { opacity: 0, duration: 360, ease: outQuad });
    if (shutterMedia) animate(shutterMedia, { scale: 1, duration: 400, ease: outExpo });
    animate(chromeAndWordmark, { opacity: 1, duration: 320, ease: outQuad });
    fastAnim = animate(boxState, {
      w: stageBounds.width,
      h: stageBounds.height,
      r: 0,
      duration: 400,
      ease: outExpo,
      onUpdate: () => syncBox(true),
      onComplete: finish,
    });
  }

  const onScroll = () => { if (window.scrollY > 12) accelerateFinish(); };
  const onKey = (event: KeyboardEvent) => { if (event.key === 'Tab' || event.key === 'Escape') accelerateFinish(); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', finish);
  window.addEventListener('keydown', onKey);
  reducedMotion.addEventListener('change', finish);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (running && !accelerating) {
        motion.play();
      }
    });
  });

  return { isRunning: () => running };
}

function initShutterPoleComparator(isCurtainRunning: () => boolean) {
  const stage = document.getElementById('shutter-stage');
  const heroSection = document.querySelector<HTMLElement>('.shutter-hero');
  const stillLayer = document.querySelector<HTMLElement>('[data-shutter-still]');
  const loupe = document.querySelector<HTMLElement>('[data-focus-loupe]');
  const readout = document.querySelector<HTMLElement>('[data-comparator-label]');
  const poleButtons = document.querySelectorAll<HTMLButtonElement>('[data-comparator-pole]');
  const inspectBtn = document.querySelector<HTMLButtonElement>('[data-comparator-inspect]');

  if (!stage || !stillLayer || !readout) return { startAutoPan: () => {} };

  let mode: 'motion' | 'still' = 'motion';
  let hovering = false;
  let autoStarted = false;
  let rafId = 0;
  let lockAnim: ReturnType<typeof animate> | null = null;
  let autoT = 0;
  let lastNow = performance.now();
  let targetX = 0;
  let targetY = 0;
  let curX = 0;
  let curY = 0;
  const clipState = { top: 0, right: 0, bottom: 0, left: 0 };

  const getLoupeDims = () => {
    const vw = window.innerWidth || 1440;
    if (loupe && loupe.offsetWidth > 0 && loupe.offsetHeight > 0) {
      return { w: Math.round(loupe.offsetWidth), h: Math.round(loupe.offsetHeight) };
    }
    const w =
      vw <= 768
        ? Math.round(Math.max(136, Math.min(188, vw * 0.42)))
        : Math.round(Math.max(460, Math.min(660, vw * 0.46)));
    return { w, h: Math.round((w * 2) / 3) };
  };

  let heroVisible = true;
  if (heroSection && 'IntersectionObserver' in window) {
    const heroObs = new IntersectionObserver(
      (entries) => {
        heroVisible = entries[0]?.isIntersecting ?? true;
        if (heroVisible) kickLoupe();
      },
      { threshold: 0 }
    );
    heroObs.observe(heroSection);
  }
  const heroInView = () => heroVisible;

  const applyClip = (top: number, right: number, bottom: number, left: number) => {
    clipState.top = top;
    clipState.right = right;
    clipState.bottom = bottom;
    clipState.left = left;
    stillLayer.style.clipPath = `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px)`;
  };

  const getLoupeBox = (cx: number, cy: number) => {
    const w = stage.clientWidth || window.innerWidth || 1440;
    const h = stage.clientHeight || window.innerHeight || 900;
    const { w: lw, h: lh } = getLoupeDims();
    const left = Math.max(0, Math.min(w - lw, cx - lw / 2));
    const top = Math.max(0, Math.min(h - lh, cy - lh / 2));
    return { top, right: Math.max(0, w - (left + lw)), bottom: Math.max(0, h - (top + lh)), left };
  };

  const tickLoupe = (now: number) => {
    rafId = 0;
    if (document.hidden || modalOpen() || mode === 'still' || prefersReducedMotion() || !heroInView()) return;
    const dt = Math.min(50, Math.max(0, now - lastNow));
    lastNow = now;

    if (!hovering) {
      autoT += dt * 0.001;
      const w = stage.clientWidth || window.innerWidth || 1440;
      const h = stage.clientHeight || window.innerHeight || 900;
      const { w: lw, h: lh } = getLoupeDims();
      const cx = w * 0.5;
      const cy = w <= 768 ? h * 0.5 : h * 0.48;
      const rx = Math.max(16, (w - lw) * 0.38);
      const ry = w <= 768 ? Math.max(8, (h - lh) * 0.36) : Math.max(14, (h - lh) * 0.36);
      targetX = cx + rx * Math.sin(autoT * 0.42);
      targetY = cy + ry * Math.cos(autoT * 0.29);
    }

    curX += (targetX - curX) * 0.14;
    curY += (targetY - curY) * 0.14;
    const box = getLoupeBox(curX, curY);
    applyClip(box.top, box.right, box.bottom, box.left);
    if (loupe) {
      loupe.style.transform = `translate3d(${box.left.toFixed(1)}px, ${box.top.toFixed(1)}px, 0)`;
    }
    rafId = requestAnimationFrame(tickLoupe);
  };

  const kickLoupe = () => {
    if (!autoStarted || rafId || document.hidden || modalOpen() || mode !== 'motion' || prefersReducedMotion() || !heroInView()) return;
    lastNow = performance.now();
    rafId = requestAnimationFrame(tickLoupe);
  };

  const updateReadout = (nextMode: 'motion' | 'still') => {
    mode = nextMode;
    readout.textContent = nextMode === 'still' ? '02 / 14: STILL' : '01 / 14: MOTION';
    stage.setAttribute('aria-pressed', nextMode === 'still' ? 'true' : 'false');
    poleButtons.forEach((btn) => {
      const active = btn.dataset.comparatorPole === nextMode;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  };

  const setLockedPole = (pole: 'motion' | 'still', instant = false) => {
    lockAnim?.pause();
    updateReadout(pole);
    const w = stage.clientWidth || window.innerWidth || 1440;
    const h = stage.clientHeight || window.innerHeight || 900;
    const targetBox =
      pole === 'still'
        ? { top: 0, right: 0, bottom: 0, left: 0 }
        : autoStarted
          ? getLoupeBox(curX, curY)
          : { top: h * 0.5, right: w * 0.5, bottom: h * 0.5, left: w * 0.5 };

    if (loupe) {
      loupe.style.opacity = pole === 'motion' && autoStarted ? '1' : '0';
    }

    if (instant || prefersReducedMotion()) {
      applyClip(targetBox.top, targetBox.right, targetBox.bottom, targetBox.left);
      if (pole === 'motion') kickLoupe();
      return;
    }

    lockAnim = animate(clipState, {
      top: targetBox.top,
      right: targetBox.right,
      bottom: targetBox.bottom,
      left: targetBox.left,
      duration: 500,
      ease: outExpo,
      onUpdate: () => {
        stillLayer.style.clipPath = `inset(${clipState.top.toFixed(1)}px ${clipState.right.toFixed(1)}px ${clipState.bottom.toFixed(1)}px ${clipState.left.toFixed(1)}px)`;
      },
      onComplete: () => {
        if (pole === 'motion') kickLoupe();
      },
    });
  };

  const startAutoPan = () => {
    if (autoStarted) return;
    autoStarted = true;
    const w = stage.clientWidth || window.innerWidth || 1440;
    const h = stage.clientHeight || window.innerHeight || 900;
    curX = w * 0.48;
    curY = w <= 768 ? h * 0.51 : h * 0.46;
    targetX = curX;
    targetY = curY;

    if (prefersReducedMotion()) return;
    const box = getLoupeBox(curX, curY);
    applyClip(box.top, box.right, box.bottom, box.left);
    if (loupe) {
      loupe.style.transform = `translate3d(${box.left.toFixed(1)}px, ${box.top.toFixed(1)}px, 0)`;
      animate(loupe, { opacity: [0, 1], duration: 450, ease: outQuad });
    }
    kickLoupe();
  };

  stage.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || isCurtainRunning() || mode === 'still' || prefersReducedMotion()) return;
    const rect = stage.getBoundingClientRect();
    targetX = event.clientX - rect.left;
    targetY = event.clientY - rect.top;
    if (!hovering) {
      hovering = true;
      if (loupe) loupe.style.opacity = '1';
    }
    kickLoupe();
  });

  stage.addEventListener('pointerleave', () => {
    if (!hovering) return;
    hovering = false;
    kickLoupe();
  });

  const toggleLock = () => {
    if (isCurtainRunning()) return;
    setLockedPole(mode === 'still' ? 'motion' : 'still');
  };

  stage.addEventListener('click', toggleLock);
  stage.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleLock();
    }
  });

  poleButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const pole = btn.dataset.comparatorPole === 'still' ? 'still' : 'motion';
      setLockedPole(pole);
    });
  });

  const inspect = () => {
    const activePlateIdx = mode === 'still' ? 1 : 0;
    window.dispatchEvent(
      new CustomEvent('exhibition:open-darkroom', {
        detail: { index: activePlateIdx, trigger: inspectBtn },
      })
    );
  };
  inspectBtn?.addEventListener('click', inspect);
  window.addEventListener('scroll', kickLoupe, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kickLoupe(); });

  setLockedPole('motion', true);
  return { startAutoPan, kickLoupe };
}

function initZDepthCorridor(isCurtainRunning: () => boolean) {
  if (prefersReducedMotion()) return () => {};

  const heroSection = document.querySelector<HTMLElement>('.shutter-hero');
  const stageFrame = document.querySelector<HTMLElement>('[data-shutter-frame]');
  const stoneBackdrop = document.querySelector<HTMLElement>('[data-stone-backdrop]');
  const wordmark = document.querySelector<HTMLElement>('[data-curtain-wordmark]');
  const heroChrome = Array.from(document.querySelectorAll<HTMLElement>('[data-hero-chrome]'));
  let heroP = 0;

  const plates = Array.from(document.querySelectorAll<HTMLElement>('[data-velocity-plate]')).map((el) => {
    const fig = el.closest<HTMLElement>('.plate-figure') ?? el;
    const btn = el.querySelector<HTMLElement>('.plate-frame-btn');
    const img = el.querySelector<HTMLElement>('[data-dhk-img]');
    return {
      el,
      fig,
      btn,
      img,
      docTop: 0,
      height: 0,
      z: 0,
      rx: 0,
      s: 1,
      clip: 0,
      imgY: 0,
      imgScale: 1,
    };
  });

  const chapters = Array.from(document.querySelectorAll<HTMLElement>('[data-chapter-drift]')).map((el) => ({
    el,
    header: el.closest<HTMLElement>('.study-header') ?? el,
    docTop: 0,
    height: 0,
    z: 0,
    y: 0,
  }));

  const regTracks = Array.from(document.querySelectorAll<HTMLElement>('[data-reg-track]'));
  const rulerEl = document.querySelector<HTMLElement>('[data-exposure-ruler]');
  const needleEl = document.querySelector<HTMLElement>('[data-exposure-needle]');
  const readoutEl = document.querySelector<HTMLElement>('[data-exposure-readout]');
  const threadLayer = document.querySelector<HTMLElement>('[data-exposure-thread]');
  const threadSvg = document.querySelector<SVGSVGElement>('[data-thread-svg]');
  const threadGroup = threadSvg?.querySelector<SVGGElement>('g[mask]') ?? null;
  if (threadGroup) threadGroup.setAttribute('data-thread-group', '1');
  const fadeGrad = document.querySelector<SVGLinearGradientElement>('[data-thread-fade]');
  const primaryThread = document.querySelector<SVGPathElement>('[data-thread-primary]');
  const ghostThreads = Array.from(document.querySelectorAll<SVGPathElement>('[data-thread-ghost]'));
  let needleP = 0;
  let threadP = 0;
  let threadVel = 0;
  let ambientPhase = 0;
  let lastTickNow = performance.now();
  const ambientSpeed = (Math.PI * 2) / 7000;
  let prevScrollY = window.scrollY;
  let threadW = 1440;
  let threadH = 3200;
  let spinePts: { x: number; y: number; nx: number; ny: number }[] = [];

  const cubicPt = (
    p0: [number, number],
    p1: [number, number],
    p2: [number, number],
    p3: [number, number],
    t: number
  ): [number, number] => {
    const u = 1 - t;
    const tt = t * t;
    const uu = u * u;
    const uuu = uu * u;
    const ttt = tt * t;
    return [
      uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0],
      uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1],
    ];
  };

  const cubicTan = (
    p0: [number, number],
    p1: [number, number],
    p2: [number, number],
    p3: [number, number],
    t: number
  ): [number, number] => {
    const u = 1 - t;
    return [
      3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]),
      3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]),
    ];
  };

  const ptsToSmoothD = (pts: [number, number][]) => {
    const d = [`M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`];
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[Math.max(0, i - 2)];
      const p1 = pts[i - 1];
      const p2 = pts[i];
      const p3 = pts[Math.min(pts.length - 1, i + 1)];
      const c1x = p1[0] + (p2[0] - p0[0]) / 6;
      const c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6;
      const c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d.push(`C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`);
    }
    return d.join(' ');
  };

  let spineLen = 0;
  let lastBraidNow = 0;
  interface ThreadChunk {
    svg: SVGSVGElement;
    paths: SVGPathElement[];
    len: number;
    yStart: number;
    yEnd: number;
    lastP: number;
  }
  let threadChunks: ThreadChunk[] = [];
  let cachedRunway = 1;
  let cachedHeroTop = 0;
  let cachedMaxScroll = 1;
  let cachedRulerH = 360;
  let cachedNeedleH = 10;
  let cachedThreadTop = 0;

  const syncLayoutMetrics = () => {
    const vh = window.innerHeight || 900;
    const scrollY = window.scrollY;
    if (heroSection) {
      cachedHeroTop = heroSection.getBoundingClientRect().top + scrollY;
      cachedRunway = Math.max(1, heroSection.offsetHeight - vh);
    }
    cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    if (rulerEl) cachedRulerH = rulerEl.clientHeight || vh * 0.4;
    if (needleEl) cachedNeedleH = needleEl.offsetHeight || 10;
    if (threadLayer) cachedThreadTop = threadLayer.offsetTop;
    for (let i = 0; i < plates.length; i++) {
      const r = plates[i].fig.getBoundingClientRect();
      plates[i].docTop = r.top + scrollY;
      plates[i].height = r.height;
    }
    for (let i = 0; i < chapters.length; i++) {
      const r = chapters[i].header.getBoundingClientRect();
      chapters[i].docTop = r.top + scrollY;
      chapters[i].height = r.height;
    }
  };
  syncLayoutMetrics();
  document.fonts?.ready?.then(syncLayoutMetrics);

  const updateChunkReveal = (scrollY: number, vh: number) => {
    if (!threadLayer || !threadChunks.length) return;
    const maxScroll = cachedMaxScroll;
    const tailZone = Math.min(maxScroll, vh);
    const tailRaw = Math.max(0, Math.min(1, (scrollY - (maxScroll - tailZone)) / Math.max(1, tailZone)));
    const tailEased = 0.5 - 0.5 * Math.cos(Math.PI * tailRaw);
    const anchorRatio = 0.62 + 0.38 * tailEased;
    const drawY = scrollY + vh * anchorRatio - cachedThreadTop;
    for (let i = 0; i < threadChunks.length; i++) {
      const c = threadChunks[i];
      const p = drawY >= c.yEnd ? 1 : drawY <= c.yStart ? 0 : (drawY - c.yStart) / Math.max(1, c.yEnd - c.yStart);
      if (Math.abs(p - c.lastP) < 0.001 && !(p === 0 && c.lastP !== 0) && !(p === 1 && c.lastP !== 1)) {
        continue;
      }
      c.lastP = p;
      const offset = (c.len * (1 - p)).toFixed(1);
      for (let j = 0; j < c.paths.length; j++) {
        c.paths[j].style.strokeDashoffset = offset;
      }
    }
  };

  const updateBraidPaths = (phase: number, amp: number, progress: number, staticFull = false) => {
    if (!spinePts.length || !primaryThread) return;
    const strands = [primaryThread, ...ghostThreads];
    const n = spinePts.length;
    const len = spineLen;
    strands.forEach((strand, k) => {
      const phaseOffset = k * ((Math.PI * 2) / 3);
      const pts: [number, number][] = [];
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        const theta = phase + u * Math.PI * 8 + phaseOffset;
        const off = Math.sin(theta) * amp;
        pts.push([spinePts[i].x + spinePts[i].nx * off, spinePts[i].y + spinePts[i].ny * off]);
      }
      strand.setAttribute('d', ptsToSmoothD(pts));
      if (staticFull) {
        strand.style.strokeDasharray = 'none';
        strand.style.strokeDashoffset = '0';
        strand.style.opacity = k === 0 ? '0.72' : '0.42';
      } else {
        if (len > 0) {
          strand.style.strokeDasharray = `${len.toFixed(1)}`;
          strand.style.strokeDashoffset = `${(len * (1 - progress)).toFixed(1)}`;
        }
        const depth = Math.cos(phase + phaseOffset);
        strand.style.opacity = (0.3 + 0.55 * (depth * 0.5 + 0.5)).toFixed(2);
      }
    });
  };

  const syncThreadGeometry = () => {
    if (!threadLayer || !threadSvg || !primaryThread) return;
    threadW = Math.max(320, threadLayer.offsetWidth || window.innerWidth || 1440);
    threadH = Math.max(1200, threadLayer.offsetHeight);
    threadSvg.setAttribute('viewBox', `0 0 ${threadW} ${threadH}`);

    const cx = threadW * 0.5;
    const amp = Math.min(threadW * 0.32, 320);
    const s = threadH / 4;
    const segs: [[number, number], [number, number], [number, number], [number, number]][] = [
      [[cx, 0], [cx + amp, s * 0.38], [cx - amp, s * 0.68], [cx + amp * 0.04, s]],
      [[cx + amp * 0.04, s], [cx + amp, s * 1.36], [cx - amp, s * 1.68], [cx, s * 2]],
      [[cx, s * 2], [cx + amp, s * 2.36], [cx - amp, s * 2.68], [cx, s * 3]],
      [[cx, s * 3], [cx + amp * 0.92, s * 3.38], [cx - amp * 0.84, s * 3.74], [cx, threadH]],
    ];

    spinePts = [];
    const steps = threadW <= 768 ? 7 : 16;
    segs.forEach(([p0, p1, p2, p3], segIdx) => {
      const start = segIdx === 0 ? 0 : 1;
      for (let i = start; i <= steps; i++) {
        const t = i / steps;
        const [x, y] = cubicPt(p0, p1, p2, p3, t);
        const [tx, ty] = cubicTan(p0, p1, p2, p3, t);
        const len = Math.hypot(tx, ty) || 1;
        spinePts.push({ x, y, nx: -ty / len, ny: tx / len });
      }
    });

    spineLen = 0;
    for (let i = 1; i < spinePts.length; i++) {
      spineLen += Math.hypot(spinePts[i].x - spinePts[i - 1].x, spinePts[i].y - spinePts[i - 1].y);
    }

    const staticMobile = isStaticMobileThread(threadW);
    const chunkedReveal = isChunkedRevealThread(threadW);

    syncLayoutMetrics();
    threadChunks.forEach((c) => c.svg.remove());
    threadChunks = [];

    if (chunkedReveal && threadLayer && threadSvg) {
      threadSvg.style.display = 'none';
      const ns = 'http://www.w3.org/2000/svg';
      const numChunks = 8;
      const nSpine = spinePts.length;
      for (let cIdx = 0; cIdx < numChunks; cIdx++) {
        const sIdx = Math.floor((cIdx * (nSpine - 1)) / numChunks);
        const eIdx = Math.floor(((cIdx + 1) * (nSpine - 1)) / numChunks);
        if (eIdx <= sIdx) continue;
        const slice = spinePts.slice(sIdx, eIdx + 1);
        const yStart = slice[0].y;
        const yEnd = slice[slice.length - 1].y;
        const pad = 28;
        const boxTop = Math.max(0, yStart - pad);
        const boxH = Math.max(20, yEnd - yStart + pad * 2);

        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('class', 'thread-chunk-svg');
        svg.setAttribute('viewBox', `0 ${boxTop.toFixed(1)} ${threadW} ${boxH.toFixed(1)}`);
        svg.style.top = `${boxTop.toFixed(1)}px`;
        svg.style.height = `${boxH.toFixed(1)}px`;

        let cLen = 0;
        for (let i = 1; i < slice.length; i++) {
          cLen += Math.hypot(slice[i].x - slice[i - 1].x, slice[i].y - slice[i - 1].y);
        }

        const chunkPaths: SVGPathElement[] = [];
        const specs: { cls: string; k: number; amp: number; op: string }[] = [
          { cls: 'thread-path thread-path--ghost', k: 1, amp: 7.5, op: '0.42' },
          { cls: 'thread-path thread-path--ghost', k: 2, amp: 7.5, op: '0.42' },
          { cls: 'thread-path thread-path--primary', k: 0, amp: 7.5, op: '0.76' },
        ];
        specs.forEach(({ cls, k, amp, op }) => {
          const pts: [number, number][] = slice.map((sp, j) => {
            const globalU = (sIdx + j) / Math.max(1, nSpine - 1);
            const theta = globalU * Math.PI * 8 + k * ((Math.PI * 2) / 3);
            const off = amp ? Math.sin(theta) * amp : 0;
            return [sp.x + sp.nx * off, sp.y + sp.ny * off];
          });
          const p = document.createElementNS(ns, 'path');
          p.setAttribute('class', cls);
          p.setAttribute('fill', 'none');
          p.setAttribute('stroke-linecap', 'butt');
          p.setAttribute('vector-effect', 'non-scaling-stroke');
          p.setAttribute('d', ptsToSmoothD(pts));
          p.style.strokeDasharray = `${cLen.toFixed(1)}`;
          p.style.strokeDashoffset = `${cLen.toFixed(1)}`;
          p.style.opacity = op;
          svg.appendChild(p);
          chunkPaths.push(p);
        });
        threadLayer.appendChild(svg);
        threadChunks.push({
          svg,
          paths: chunkPaths,
          len: cLen,
          yStart,
          yEnd,
          lastP: -1,
        });
      }
      updateChunkReveal(window.scrollY, window.innerHeight || 900);
      return;
    }

    if (threadSvg) threadSvg.style.display = '';
    if (threadGroup) {
      if (staticMobile) threadGroup.removeAttribute('mask');
      else threadGroup.setAttribute('mask', 'url(#thread-tip-mask)');
    }
    if (staticMobile) {
      updateBraidPaths(0, 7.5, 1, true);
    } else {
      updateBraidPaths(ambientPhase + threadP * Math.PI * 10, 7.5 + threadVel * 11.5, threadP);
    }
  };

  syncThreadGeometry();

  if (!heroSection && !plates.length && !chapters.length && !regTracks.length && !needleEl && !primaryThread) return () => {};

  let rafId = 0;
  let lastScrollTime = 0;

  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

  const tick = (now: number) => {
    rafId = 0;
    if (document.hidden || modalOpen()) return;

    const vh = window.innerHeight || 900;
    const vw = window.innerWidth || 1440;
    const scrollY = window.scrollY;
    const halfVh = vh * 0.5;
    let settled = now - lastScrollTime > MICRO;
    const isMobile = vw <= 768;
    const runDepth = !DIAG_ENABLED || !diagOff.has('depth');

    // Derive element positions from cached layout metrics + scrollY (zero DOM reads inside rAF)
    const heroRectTop =
      !isCurtainRunning() && heroSection && stageFrame && stoneBackdrop
        ? cachedHeroTop - scrollY
        : null;

    if (heroRectTop !== null && stageFrame && stoneBackdrop) {
      const targetP = clamp(-heroRectTop / cachedRunway, 0, 1);
      heroP += (targetP - heroP) * 0.24;
      if (Math.abs(targetP - heroP) < 0.002) {
        heroP = targetP;
      } else {
        settled = false;
      }

      const minScale = isMobile ? 0.74 : 0.64;
      const frameScale = 1 - heroP * (1 - minScale);
      stageFrame.style.transform =
        heroP <= 0.001
          ? 'translate3d(0, 0, 0) scale3d(1, 1, 1)'
          : `translate3d(0, 0, 0) scale3d(${frameScale.toFixed(4)}, ${frameScale.toFixed(4)}, 1)`;

      const stoneOp = clamp(heroP / 0.34, 0, 1);
      stoneBackdrop.style.opacity = stoneOp.toFixed(3);

      const chromeOp = clamp(1 - heroP / 0.28, 0, 1);
      if (wordmark) {
        wordmark.style.opacity = chromeOp.toFixed(3);
      }
      heroChrome.forEach((el) => {
        el.style.opacity = chromeOp.toFixed(3);
        el.style.visibility = chromeOp < 0.04 ? 'hidden' : 'visible';
      });
    }

    if (runDepth) {
      for (let i = 0; i < plates.length; i++) {
        const p = plates[i];
        const rectTop = p.docTop - scrollY;
        const rectBottom = rectTop + p.height;
        if (rectBottom < -120 || rectTop > vh + 120) continue;

        const centerY = rectTop + p.height * 0.5;
      const norm = (centerY - halfVh) / Math.max(1, halfVh);

      let tz = 0;
      let trx = 0;
      let ts = 1;

      // Dead-flat center zone (|norm| <= 0.24)
      if (norm > 0.24) {
        const u = clamp((norm - 0.24) / 0.88, 0, 1);
        const eased = u * u;
        tz = -90 * eased;
        trx = 5 * eased;
        ts = 1 - 0.03 * eased;
      } else if (norm < -0.24) {
        const u = clamp((-norm - 0.24) / 0.88, 0, 1);
        const eased = u * u;
        tz = -60 * eased;
        trx = -3 * eased;
        ts = 1 - 0.02 * eased;
      }

      p.z += (tz - p.z) * 0.18;
      p.rx += (trx - p.rx) * 0.18;
      p.s += (ts - p.s) * 0.18;

      if (Math.abs(tz - p.z) > 0.15 || Math.abs(trx - p.rx) > 0.05) {
        settled = false;
      }

      if (Math.abs(p.z) < 0.25 && Math.abs(p.rx) < 0.08 && tz === 0) {
        p.el.style.transform = 'translate3d(0, 0, 0) rotateX(0deg) scale3d(1, 1, 1)';
      } else {
        p.el.style.transform = `translate3d(0, 0, ${p.z.toFixed(2)}px) rotateX(${p.rx.toFixed(2)}deg) scale3d(${p.s.toFixed(4)}, ${p.s.toFixed(4)}, 1)`;
      }

      if (p.img && p.btn) {
        const absBeyond = clamp((Math.abs(norm) - 0.16) / 0.84, 0, 1);
        const targetImgY = Math.sign(norm) * 3.5 * absBeyond;
        const targetImgScale = 1 + 0.08 * absBeyond;

        p.imgY += (targetImgY - p.imgY) * 0.18;
        p.imgScale += (targetImgScale - p.imgScale) * 0.18;

        if (!isMobile) {
          const targetClip = 18 * (1 - outQuart(1 - clamp((norm - 0.22) / 0.85, 0, 1)));
          p.clip += (targetClip - p.clip) * 0.18;
          if (Math.abs(targetClip - p.clip) > 0.08) settled = false;
          if (p.clip < 0.08 && targetClip === 0) {
            p.btn.style.clipPath = '';
          } else {
            p.btn.style.clipPath = `inset(${p.clip.toFixed(2)}% 0% ${p.clip.toFixed(2)}% 0%)`;
          }
        }

        if (Math.abs(targetImgY - p.imgY) > 0.05 || Math.abs(targetImgScale - p.imgScale) > 0.002) {
          settled = false;
        }

        if (Math.abs(p.imgY) < 0.06 && Math.abs(p.imgScale - 1) < 0.002 && targetImgY === 0) {
          p.img.style.transform = 'translate3d(0, 0, 0) scale(1)';
        } else {
          p.img.style.transform = `translate3d(0, ${p.imgY.toFixed(2)}%, 0) scale(${p.imgScale.toFixed(4)})`;
        }
      }
    }
    }

    if (runDepth) {
      for (let i = 0; i < chapters.length; i++) {
        const c = chapters[i];
        const rectTop = c.docTop - scrollY;
        const rectBottom = rectTop + c.height;
        if (rectBottom < -120 || rectTop > vh + 120) continue;

        const centerY = rectTop + c.height * 0.5;
      const norm = (centerY - halfVh) / Math.max(1, halfVh);
      const absNorm = clamp(Math.abs(norm), 0, 1.2);
      const tz = Math.abs(norm) <= 0.22 ? 0 : -110 * Math.pow(clamp((absNorm - 0.22) / 0.85, 0, 1), 1.6);
      const ty = clamp(norm * -18, -22, 22);

      c.z += (tz - c.z) * 0.16;
      c.y += (ty - c.y) * 0.16;

      if (Math.abs(tz - c.z) > 0.2 || Math.abs(ty - c.y) > 0.2) {
        settled = false;
      }

      c.el.style.transform = `translate3d(0, ${c.y.toFixed(2)}px, ${c.z.toFixed(2)}px)`;
    }
    }

    if (regTracks.length && vw >= 1024) {
      const regOffset = -((scrollY * 0.15) % 320);
      regTracks.forEach((t) => {
        t.style.transform = `translate3d(0, ${regOffset.toFixed(2)}px, 0)`;
      });
    }

    const maxScroll = cachedMaxScroll;
    const scrollRatio = clamp(scrollY / maxScroll, 0, 1);

    if (rulerEl && needleEl && vw >= 1024) {
      needleP += (scrollRatio - needleP) * 0.12;
      if (Math.abs(scrollRatio - needleP) < 0.001) {
        needleP = scrollRatio;
      } else {
        settled = false;
      }
      const yPos = needleP * Math.max(0, cachedRulerH - cachedNeedleH);
      needleEl.style.transform = `translate3d(0, ${yPos.toFixed(2)}px, 0)`;
      if (readoutEl) {
        readoutEl.textContent = String(Math.round(needleP * 100)).padStart(2, '0') + '%';
      }
    }

    if (isChunkedRevealThread(vw) && threadChunks.length && (!DIAG_ENABLED || (!diagOff.has('thread') && diagThreadMode !== 'off'))) {
      updateChunkReveal(scrollY, vh);
    } else if (
      (!DIAG_ENABLED || (!diagOff.has('thread') && diagThreadMode !== 'off')) &&
      !isStaticMobileThread(vw) &&
      primaryThread &&
      spinePts.length
    ) {
      const dt = Math.min(50, Math.max(0, now - lastTickNow));
      lastTickNow = now;
      ambientPhase = (ambientPhase + dt * ambientSpeed) % (Math.PI * 200);
      const targetThreadP = clamp((scrollY - vh * 0.08) / Math.max(1, maxScroll - vh * 0.08), 0, 1);
      const rawVel = clamp(Math.abs(scrollY - prevScrollY) / 90, 0, 1);
      prevScrollY = scrollY;
      threadP += (targetThreadP - threadP) * 0.1;
      threadVel += (rawVel - threadVel) * 0.12;
      if (Math.abs(targetThreadP - threadP) < 0.001) {
        threadP = targetThreadP;
      }
      if (threadVel <= 0.01) {
        threadVel = 0;
      }
      settled = false;
      const shouldUpdateBraid = !isMobile || threadVel > 0 || Math.abs(targetThreadP - threadP) >= 0.001 || now - lastBraidNow >= 50;
      if (shouldUpdateBraid) {
        lastBraidNow = now;
        updateBraidPaths(ambientPhase + threadP * Math.PI * 10, 7.5 + threadVel * 11.5, threadP);
        if (fadeGrad) {
          const tipIdx = Math.min(spinePts.length - 1, Math.max(0, Math.round(threadP * (spinePts.length - 1))));
          const pt = spinePts[tipIdx];
          fadeGrad.setAttribute('y1', (pt.y - 110).toFixed(1));
          fadeGrad.setAttribute('y2', (pt.y + 8).toFixed(1));
        }
      }
    }

    if (!settled) {
      rafId = requestAnimationFrame(tick);
    }
  };

  const kick = () => {
    lastScrollTime = performance.now();
    lastTickNow = lastScrollTime;
    if (!rafId && !document.hidden && !modalOpen()) {
      rafId = requestAnimationFrame(tick);
    }
  };

  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick, { passive: true });
  if ('ResizeObserver' in window && threadLayer) {
    let lastObsW = threadLayer.offsetWidth;
    let lastObsH = threadLayer.offsetHeight;
    let roTimer = 0;
    const ro = new ResizeObserver(() => {
      if (roTimer) window.clearTimeout(roTimer);
      roTimer = window.setTimeout(() => {
        roTimer = 0;
        const w = threadLayer.offsetWidth;
        const h = threadLayer.offsetHeight;
        if (Math.abs(w - lastObsW) > 1 || Math.abs(h - lastObsH) > 1) {
          lastObsW = w;
          lastObsH = h;
          syncThreadGeometry();
        } else {
          syncLayoutMetrics();
        }
        kick();
      }, 120);
    });
    ro.observe(document.body);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!document.hidden) {
      kick();
    }
  });

  kick();
  return kick;
}

function initHorizonSplits() {
  const containers = Array.from(document.querySelectorAll<HTMLElement>('[data-horizon-split]'));
  if (!containers.length) return;

  if (prefersReducedMotion()) {
    containers.forEach((el) => el.classList.add('is-ready'));
    return;
  }

  type SplitState = 'hidden' | 'entering' | 'visible' | 'exiting';
  interface WordPos {
    x: number;
    y: number;
  }
  interface SplitItem {
    container: HTMLElement;
    line: HTMLElement;
    topWord: HTMLElement;
    bottomWord: HTMLElement;
    docTop: number;
    docBottom: number;
    topOffsetY: number;
    bottomOffsetY: number;
    state: SplitState;
    tl: ReturnType<typeof createTimeline> | null;
    topPos: WordPos;
    bottomPos: WordPos;
  }

  const lineDur = 550;
  const wordDur = 650;
  const holdDur = 180;
  const glideDur = 850;
  const splitStart = handoff(lineDur, 0.45);

  const applyPos = (el: HTMLElement, pos: WordPos) => {
    el.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`;
  };

  let vh = window.innerHeight || 900;
  let vw = window.innerWidth || 1440;
  let desktop = vw > 768;
  let shiftPx = Math.round(vw * (desktop ? 0.13 : 0.06));

  const items: SplitItem[] = [];
  for (const container of containers) {
    const line = container.querySelector<HTMLElement>('[data-horizon-line]');
    const topWord = container.querySelector<HTMLElement>('[data-horizon-top]');
    const bottomWord = container.querySelector<HTMLElement>('[data-horizon-bottom]');
    if (!line || !topWord || !bottomWord) continue;
    line.style.transform = 'scaleX(0)';
    line.style.opacity = '1';
    const item: SplitItem = {
      container,
      line,
      topWord,
      bottomWord,
      docTop: 0,
      docBottom: 0,
      topOffsetY: 80,
      bottomOffsetY: -80,
      state: 'hidden',
      tl: null,
      topPos: { x: 0, y: 80 },
      bottomPos: { x: 0, y: -80 },
    };
    items.push(item);
    container.classList.add('is-ready');
  }
  if (!items.length) return;

  const syncMetrics = () => {
    vh = window.innerHeight || 900;
    vw = window.innerWidth || 1440;
    desktop = vw > 768;
    shiftPx = Math.round(vw * (desktop ? 0.13 : 0.06));
    const scrollY = window.scrollY;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const rect = item.container.getBoundingClientRect();
      item.docTop = rect.top + scrollY;
      item.docBottom = rect.bottom + scrollY;
      item.topOffsetY = Math.max(24, Math.ceil(item.topWord.offsetHeight * 1.08));
      item.bottomOffsetY = -Math.max(24, Math.ceil(item.bottomWord.offsetHeight * 1.08));

      if (item.state === 'hidden') {
        item.topPos.x = 0;
        item.topPos.y = item.topOffsetY;
        item.bottomPos.x = 0;
        item.bottomPos.y = item.bottomOffsetY;
        applyPos(item.topWord, item.topPos);
        applyPos(item.bottomWord, item.bottomPos);
      } else if (item.state === 'visible') {
        item.topPos.x = -shiftPx;
        item.topPos.y = 0;
        item.bottomPos.x = shiftPx;
        item.bottomPos.y = 0;
        applyPos(item.topWord, item.topPos);
        applyPos(item.bottomWord, item.bottomPos);
      }
    }
  };

  let rafId = 0;
  const evaluateSplits = () => {
    rafId = 0;
    if (document.hidden || prefersReducedMotion()) return;

    const scrollY = window.scrollY;
    const activeTop = scrollY + vh * 0.1;
    const activeBottom = scrollY + vh * 0.9;
    const cullTop = scrollY - 120;
    const cullBottom = scrollY + vh + 120;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const inCullBand = item.docBottom >= cullTop && item.docTop <= cullBottom;
      if (!inCullBand && (item.state === 'hidden' || item.state === 'exiting')) {
        continue;
      }

      const inActiveBand = item.docBottom >= activeTop && item.docTop <= activeBottom;
      if (inActiveBand) {
        if (item.state === 'entering' || item.state === 'visible') continue;
        const prevState = item.state;
        item.tl?.cancel();
        item.state = 'entering';

        if (prevState === 'hidden') {
          item.line.style.transform = 'scaleX(0)';
          item.line.style.opacity = '1';
          item.topPos.x = 0;
          item.topPos.y = item.topOffsetY;
          item.bottomPos.x = 0;
          item.bottomPos.y = item.bottomOffsetY;
          applyPos(item.topWord, item.topPos);
          applyPos(item.bottomWord, item.bottomPos);
        }

        const glideStart = splitStart + wordDur + (desktop ? holdDur / 2 : holdDur);
        const curGlideDur = desktop ? 1050 : glideDur;
        const glideEase = desktop ? inOutQuint : outExpo;
        const syncTop = () => applyPos(item.topWord, item.topPos);
        const syncBottom = () => applyPos(item.bottomWord, item.bottomPos);

        const tl = createTimeline({
          autoplay: false,
          onComplete: () => {
            item.state = 'visible';
          },
        });
        tl.add(item.line, { scaleX: 1, duration: lineDur, ease: outExpo }, 0);
        tl.add(item.topPos, { y: 0, x: 0, duration: wordDur, ease: outExpo, onUpdate: syncTop }, splitStart);
        tl.add(item.bottomPos, { y: 0, x: 0, duration: wordDur, ease: outExpo, onUpdate: syncBottom }, splitStart);
        tl.add(item.topPos, { x: -shiftPx, duration: curGlideDur, ease: glideEase, onUpdate: syncTop }, glideStart);
        tl.add(item.bottomPos, { x: shiftPx, duration: curGlideDur, ease: glideEase, onUpdate: syncBottom }, glideStart);
        tl.add(item.line, { opacity: 0.3, duration: EXIT, ease: outQuad }, glideStart);
        item.tl = tl;
        tl.play();
      } else {
        if (item.state === 'hidden' || item.state === 'exiting') continue;
        item.tl?.cancel();
        item.state = 'exiting';
        const syncTop = () => applyPos(item.topWord, item.topPos);
        const syncBottom = () => applyPos(item.bottomWord, item.bottomPos);

        const tl = createTimeline({
          autoplay: false,
          onComplete: () => {
            item.state = 'hidden';
          },
        });
        tl.add(item.topPos, { x: 0, duration: 400, ease: outQuart, onUpdate: syncTop }, 0);
        tl.add(item.bottomPos, { x: 0, duration: 400, ease: outQuart, onUpdate: syncBottom }, 0);
        tl.add(item.topPos, { y: item.topOffsetY, duration: 400, ease: inCubic, onUpdate: syncTop }, 200);
        tl.add(item.bottomPos, { y: item.bottomOffsetY, duration: 400, ease: inCubic, onUpdate: syncBottom }, 200);
        tl.add(item.line, { scaleX: 0, opacity: 1, duration: 300, ease: inCubic }, 400);
        item.tl = tl;
        tl.play();
      }
    }
  };

  const scheduleUpdate = () => {
    if (!rafId && !document.hidden) {
      rafId = requestAnimationFrame(evaluateSplits);
    }
  };

  let resizeTimer = 0;
  const scheduleMetricsSync = () => {
    if (resizeTimer) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      resizeTimer = 0;
      syncMetrics();
      scheduleUpdate();
    }, 120);
  };

  syncMetrics();
  evaluateSplits();
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleMetricsSync, { passive: true });
  window.addEventListener('load', () => {
    syncMetrics();
    scheduleUpdate();
  });
  document.fonts?.ready?.then(() => {
    syncMetrics();
    scheduleUpdate();
  });
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(scheduleMetricsSync);
    const gallery = document.querySelector<HTMLElement>('.stone-gallery');
    if (gallery) ro.observe(gallery);
    else items.forEach((item) => ro.observe(item.container));
  }
}

function initDustMotes() {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-dust-canvas]');
  if (!canvas || prefersReducedMotion()) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const isMobile = (window.innerWidth || 1440) <= 768;
  const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  let w = window.innerWidth || 1440;
  let h = window.innerHeight || 900;
  const resize = () => {
    w = window.innerWidth || 1440;
    h = window.innerHeight || 900;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const motes = Array.from({ length: isMobile ? 8 : 18 }, (_, i) => ({
    x: ((i * 73 + 19) % 100) * 0.01 * w,
    y: ((i * 47 + 31) % 100) * 0.01 * h,
    r: 1 + (i % 3) * 0.65,
    vx: ((i % 2 === 0 ? 1 : -1) * (4 + (i % 4) * 2)),
    vy: -6 - (i % 5) * 2.2,
    phase: i * 0.85,
    kind: i % 3,
  }));

  let rafId = 0;
  let lastTime = 0;
  let prevY = window.scrollY;
  let scrollVel = 0;

  const tick = (now: number) => {
    rafId = 0;
    if (document.hidden || modalOpen() || prefersReducedMotion()) return;

    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;

    const curY = window.scrollY;
    const dy = curY - prevY;
    prevY = curY;
    scrollVel += (Math.max(-30, Math.min(30, dy)) - scrollVel) * 0.1;

    ctx.clearRect(0, 0, w, h);
    const isLight = document.documentElement.classList.contains('is-light-zone');

    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt - scrollVel * 0.08;
      if (m.y < -8) m.y = h + 8;
      else if (m.y > h + 8) m.y = -8;
      if (m.x < -8) m.x = w + 8;
      else if (m.x > w + 8) m.x = -8;

      const shimmer = 0.5 + 0.5 * Math.sin(now * 0.0012 + m.phase);
      const skylightBoost = m.y < h * 0.45 ? 0.08 : 0;
      const alpha = Math.min(0.32, 0.1 + shimmer * 0.14 + skylightBoost);

      if (m.kind === 0) ctx.fillStyle = `rgba(197, 160, 89, ${alpha.toFixed(3)})`;
      else if (m.kind === 1) ctx.fillStyle = isLight ? `rgba(62, 60, 55, ${(alpha * 0.7).toFixed(3)})` : `rgba(244, 241, 234, ${alpha.toFixed(3)})`;
      else ctx.fillStyle = `rgba(244, 241, 234, ${(alpha * 0.85).toFixed(3)})`;

      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    rafId = requestAnimationFrame(tick);
  };

  const kick = () => {
    if (!rafId && !document.hidden && !modalOpen() && !prefersReducedMotion()) {
      lastTime = performance.now();
      prevY = window.scrollY;
      rafId = requestAnimationFrame(tick);
    }
  };

  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!document.hidden) {
      kick();
    }
  });

  kick();
  return kick;
}

function initRepeatableReveals() {
  const revealButtons = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
  if (!revealButtons.length) return;

  if (!('IntersectionObserver' in window)) return;

  const items = new Map<
    Element,
    {
      timeline: ReturnType<typeof createTimeline> | null;
      picture: HTMLElement;
      revealed: boolean;
      play: () => void;
      reset: () => void;
    }
  >();

  // Only reset plates once they are safely >= 120px outside the viewport (prevents partial-visibility / bounce flashes)
  const resetObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          items.get(entry.target)?.reset();
        }
      }
    },
    { rootMargin: '120px 0px 120px 0px', threshold: 0 }
  );

  const playObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.14 && !modalOpen()) {
          items.get(entry.target)?.play();
        }
      }
    },
    { threshold: [0.14] }
  );

  for (const button of revealButtons) {
    const picture = button.querySelector('picture');
    const figure = button.closest('.plate-figure');
    if (!picture || !figure) continue;
    const brackets = Array.from(figure.querySelectorAll<HTMLElement>('[data-vf-bracket], [data-vf-tick], [data-vf-pip]'));
    const telemetry = figure.querySelector<HTMLElement>('.plate-id-line');
    const slit = button.dataset.reveal === 'horizontal-slit' ? 'inset(48% 0% 48% 0%)' : 'inset(0% 48% 0% 48%)';

    const applyInitialSlit = () => {
      picture.style.clipPath = slit;
      picture.style.opacity = '0.25';
      picture.classList.add('is-awaiting-reveal');
    };

    if (!prefersReducedMotion()) {
      applyInitialSlit();
    }

    const item: NonNullable<ReturnType<typeof items.get>> = {
      timeline: null,
      picture,
      revealed: false,
      reset() {
        if (!item.revealed && !item.timeline) return;
        item.timeline?.revert();
        item.timeline = null;
        item.revealed = false;
        if (!prefersReducedMotion()) {
          applyInitialSlit();
        }
      },
      play() {
        if (item.revealed || item.timeline) return;
        item.revealed = true;
        if (prefersReducedMotion()) {
          picture.classList.remove('is-awaiting-reveal');
          picture.style.clipPath = '';
          picture.style.opacity = '';
          return;
        }
        // Keep inline slit state synchronously until Anime.js writes frame 0 (eliminates 1-frame full-size flash)
        if (!button.matches(':focus-visible')) {
          picture.style.clipPath = slit;
          picture.style.opacity = '0.25';
        }
        picture.classList.remove('is-awaiting-reveal');
        const guideStart = handoff(HERO, 0.5);
        const timeline = createTimeline({ autoplay: false });
        if (!button.matches(':focus-visible')) {
          timeline.add(picture, { clipPath: [slit, 'inset(0% 0% 0% 0%)'], duration: HERO, ease: outExpo }, 0);
          timeline.add(picture, { opacity: [0.25, 1], duration: HERO * 0.38, ease: outQuad }, 0);
        }
        const delays = cappedStagger(brackets.length, 32, TRANSITION);
        brackets.forEach((mark, i) => {
          const corner = mark.dataset.vfBracket;
          const x = corner?.endsWith('l') ? -16 : 16;
          const y = corner?.startsWith('t') ? -16 : 16;
          timeline.add(mark, {
            opacity: [0, corner ? 0.85 : 0.55],
            translateX: [corner ? x : 0, 0],
            translateY: [corner ? y : 0, 0],
            duration: MICRO,
            ease: outQuart,
          }, guideStart + delays[i]);
        });
        if (telemetry) timeline.add(telemetry, { opacity: [0, 1], translateY: [5, 0], duration: MICRO, ease: outQuart }, guideStart + 60);
        item.timeline = timeline;
        timeline.seek(0);
        timeline.play();
      },
    };
    items.set(figure, item);
    resetObserver.observe(figure);
    playObserver.observe(figure);
    button.addEventListener('focus', () => {
      picture.classList.remove('is-awaiting-reveal');
      picture.style.clipPath = '';
      picture.style.opacity = '';
      item.revealed = true;
      item.timeline?.seek(item.timeline.duration);
    });
  }
}

function findMostVisiblePlateIndex(): number {
  const figures = Array.from(document.querySelectorAll<HTMLElement>('[data-plate-figure]'));
  const hero = document.querySelector<HTMLElement>('.shutter-hero');
  if (hero && hero.getBoundingClientRect().bottom > window.innerHeight * 0.45) {
    return 0;
  }
  const vhCenter = (window.innerHeight || 900) * 0.5;
  let bestIdx = 0;
  let bestDist = Infinity;
  figures.forEach((fig) => {
    const rect = fig.getBoundingClientRect();
    const center = rect.top + rect.height * 0.5;
    const dist = Math.abs(center - vhCenter);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = Number(fig.dataset.plateFigure ?? 0);
    }
  });
  return bestIdx;
}

function initKaleidaAndDarkroom(onModalClose: () => void) {
  const indexDialog = document.getElementById('index-dialog') as HTMLDialogElement | null;
  const lightboxDialog = document.getElementById('lightbox-dialog') as HTMLDialogElement | null;

  let lastTrigger: HTMLElement | null = null;
  let overlayMotion: ReturnType<typeof createTimeline> | null = null;
  let closing = false;

  const lockBodyScroll = () => {
    const sbw = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    document.documentElement.style.setProperty('--modal-scrollbar-comp', `${sbw}px`);
    document.documentElement.classList.add('has-modal-open');
  };

  const unlockBodyScrollIfIdle = () => {
    const anyOpen = [indexDialog, lightboxDialog].some((d) => d?.open);
    if (!anyOpen) {
      document.documentElement.classList.remove('has-modal-open');
      document.documentElement.style.removeProperty('--modal-scrollbar-comp');
      onModalClose();
    }
  };

  const playOverlay = (dialog: HTMLDialogElement, image?: HTMLImageElement, from?: DOMRect) => {
    if (prefersReducedMotion()) return;
    const rows = Array.from(dialog.querySelectorAll<HTMLElement>('[data-kaleida-row]'));
    const chrome = dialog.querySelectorAll('.kaleida-top, .kaleida-preview-stage, .lightbox-top, .lightbox-bottom');
    const start = handoff(TRANSITION, 0.5);
    const timeline = createTimeline({ autoplay: false });
    timeline.add(dialog, { opacity: [0, 1], duration: TRANSITION, ease: outQuart }, 0);
    if (chrome.length) {
      timeline.add(chrome, { translateY: [8, 0], duration: TRANSITION, ease: outExpo }, start);
      timeline.add(chrome, { opacity: [0, 1], duration: TRANSITION * 0.38, ease: outQuad }, start);
    }
    const delays = cappedStagger(rows.length, 35, TRANSITION, 0.75);
    rows.forEach((row, i) => {
      timeline.add(row, { translateY: [10, 0], duration: TRANSITION, ease: outExpo }, start + delays[i]);
      timeline.add(row, { opacity: [0, 1], duration: TRANSITION * 0.38, ease: outQuad }, start + delays[i]);
    });
    if (image) {
      const to = image.getBoundingClientRect();
      const scale = from && to.width && to.height ? Math.min(from.width / to.width, from.height / to.height) : 0.94;
      const x = from ? from.x + from.width / 2 - to.x - to.width / 2 : 0;
      const y = from ? from.y + from.height / 2 - to.y - to.height / 2 : 0;
      timeline.add(image, { translateX: [x, 0], translateY: [y, 0], scale: [scale, 1], duration: TRANSITION, ease: outExpo }, start);
      timeline.add(image, { opacity: [0.65, 1], duration: TRANSITION * 0.38, ease: outQuad }, start);
    }
    overlayMotion = timeline;
    timeline.play();
  };

  const closeWithReturn = (dialog: HTMLDialogElement, onClosed?: () => void) => {
    if (closing || !dialog.open) return;
    closing = true;
    overlayMotion?.seek(overlayMotion.duration);
    const finish = () => {
      dialog.close();
      overlayMotion?.revert();
      overlayMotion = null;
      closing = false;
      unlockBodyScrollIfIdle();
      const trigger = lastTrigger;
      lastTrigger = null;
      if (onClosed) onClosed();
      else trigger?.focus({ preventScroll: true });
    };
    if (prefersReducedMotion()) {
      if (dialog === indexDialog) {
        animate(dialog, { opacity: [1, 0], duration: 150, ease: outQuad, onComplete: finish });
      } else {
        finish();
      }
      return;
    }
    if (dialog === indexDialog) {
      const targetBtn = lastTrigger ?? document.querySelector<HTMLElement>('[data-open-index-nav]');
      const btnRect = targetBtn?.getBoundingClientRect();
      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      const toInset = btnRect
        ? { top: btnRect.top, right: Math.max(0, vw - btnRect.right), bottom: Math.max(0, vh - btnRect.bottom), left: btnRect.left }
        : { top: 16, right: 16, bottom: vh - 56, left: vw - 120 };
      const insetState = { top: 0, right: 0, bottom: 0, left: 0 };
      const shell = dialog.querySelector<HTMLElement>('.kaleida-shell');
      const returnLabel = dialog.querySelector<HTMLElement>('[data-kaleida-return-label]');
      if (returnLabel && btnRect && targetBtn) {
        const cs = getComputedStyle(targetBtn);
        returnLabel.style.left = `${btnRect.left.toFixed(1)}px`;
        returnLabel.style.top = `${btnRect.top.toFixed(1)}px`;
        returnLabel.style.width = `${btnRect.width.toFixed(1)}px`;
        returnLabel.style.height = `${btnRect.height.toFixed(1)}px`;
        returnLabel.style.color = cs.color;
        returnLabel.style.backgroundColor = cs.backgroundColor;
        returnLabel.style.opacity = '0';
      }
      const closeDur = 480;
      const timeline = createTimeline({
        autoplay: false,
        onComplete: () => {
          dialog.style.clipPath = '';
          if (shell) {
            shell.style.opacity = '';
            shell.style.transform = '';
          }
          if (returnLabel) {
            returnLabel.style.opacity = '';
            returnLabel.style.transform = '';
            returnLabel.style.backgroundColor = '';
            returnLabel.style.color = '';
          }
          finish();
        },
      });
      timeline.add(insetState, {
        top: toInset.top,
        right: toInset.right,
        bottom: toInset.bottom,
        left: toInset.left,
        duration: closeDur,
        ease: outExpo,
        onUpdate: () => {
          dialog.style.clipPath = `inset(${insetState.top.toFixed(1)}px ${insetState.right.toFixed(1)}px ${insetState.bottom.toFixed(1)}px ${insetState.left.toFixed(1)}px)`;
        },
      }, 0);
      if (shell) {
        timeline.add(shell, {
          scale: [1, 0.985],
          opacity: [1, 0],
          duration: 180,
          ease: outQuad,
        }, 0);
      }
      if (returnLabel) {
        timeline.add(returnLabel, {
          opacity: [0, 1],
          scale: [0.94, 1],
          duration: 210,
          ease: outQuart,
        }, 260);
      }
      timeline.play();
      return;
    }
    const timeline = createTimeline({ autoplay: false, onComplete: () => {
      timeline.revert();
      finish();
    } });
    const rows = Array.from(dialog.querySelectorAll<HTMLElement>('[data-kaleida-row]')).reverse();
    const delays = cappedStagger(rows.length, 35 * 0.65, EXIT, 0.75);
    rows.forEach((row, i) => {
      timeline.add(row, { translateY: [0, -10], duration: EXIT, ease: inCubic }, delays[i]);
      timeline.add(row, { opacity: [1, 0], duration: EXIT / 2, ease: inQuad }, delays[i] + EXIT / 2);
    });
    const panel = dialog.firstElementChild;
    const exitStart = handoff(delays.at(-1) ?? 0, 0.65);
    if (panel) timeline.add(panel, { scale: [1, 0.975], duration: EXIT, ease: inCubic }, exitStart);
    timeline.add(dialog, { opacity: [1, 0], duration: EXIT / 2, ease: inQuad }, exitStart + EXIT / 2);
    timeline.play();
  };

  // --- Seamless #09090B Darkroom Expansion + Directional Shutter Wipe ---
  const rawJson = lightboxDialog?.dataset.platesJson;
  const plates: LightboxPlate[] = rawJson ? JSON.parse(rawJson) : [];
  const darkroomStage = lightboxDialog?.querySelector<HTMLElement>('[data-darkroom-stage]') ?? null;
  const backSlot = lightboxDialog?.querySelector<HTMLElement>('[data-darkroom-back]') ?? null;
  const frontSlot = lightboxDialog?.querySelector<HTMLElement>('[data-darkroom-front]') ?? null;
  const backImg = document.getElementById('lightbox-image') as HTMLImageElement | null;
  const frontImg = document.getElementById('lightbox-image-front') as HTMLImageElement | null;
  const counterEl = document.getElementById('darkroom-counter');
  const studyEl = document.getElementById('darkroom-study');
  const captionEl = document.getElementById('lightbox-caption');
  const altNoteEl = document.getElementById('lightbox-alt-note');
  const noteBtn = document.getElementById('darkroom-note-btn') as HTMLButtonElement | null;
  const notePanel = document.getElementById('darkroom-note-panel');
  const noteCopy = document.getElementById('darkroom-note-copy');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');
  const edgePrevBtn = document.getElementById('lightbox-edge-prev');
  const edgeNextBtn = document.getElementById('lightbox-edge-next');

  let darkroomIndex = 0;
  let wipeAnim: ReturnType<typeof createTimeline> | null = null;
  let navigationVersion = 0;
  let stepping = false;
  let queuedDirection: -1 | 0 | 1 = 0;
  let noteMotion: ReturnType<typeof createTimeline> | null = null;

  const setImgFromPlate = (img: HTMLImageElement, plate: LightboxPlate, withAlt: boolean) => {
    img.src = plate.src;
    img.width = plate.width;
    img.height = plate.height;
    img.alt = withAlt ? plate.alt : '';
    img.classList.toggle('is-capped-1536', plate.capped);
  };

  const updateDarkroomChrome = (plate: LightboxPlate) => {
    if (counterEl) counterEl.textContent = plate.plateNumber;
    if (studyEl) studyEl.textContent = plate.studyLabel;
    if (captionEl) captionEl.textContent = plate.title;
    if (altNoteEl) {
      altNoteEl.textContent = `${plate.width}×${plate.height} · ${plate.aspectFamily} ${plate.tone}`;
    }
    if (noteCopy) noteCopy.textContent = plate.curatorialNote;
  };

  const resetDarkroomSlots = () => {
    if (frontSlot) {
      frontSlot.style.opacity = '0';
      frontSlot.style.clipPath = '';
    }
    if (frontImg) frontImg.style.transform = '';
    if (backSlot) backSlot.style.opacity = '1';
    if (backImg) backImg.style.transform = '';
  };

  const showDarkroomInstant = (index: number) => {
    if (!plates.length || !backImg) return;
    wipeAnim?.pause();
    darkroomIndex = (index + plates.length) % plates.length;
    const plate = plates[darkroomIndex];
    setImgFromPlate(backImg, plate, true);
    resetDarkroomSlots();
    updateDarkroomChrome(plate);
  };

  const stepDarkroom = async (dir: -1 | 1) => {
    if (closing || !lightboxDialog?.open || !plates.length || !backImg || !frontImg || !frontSlot || !backSlot) return;
    if (stepping) {
      queuedDirection = dir;
      return;
    }
    const nextIdx = (darkroomIndex + dir + plates.length) % plates.length;
    if (prefersReducedMotion()) {
      showDarkroomInstant(nextIdx);
      return;
    }
    stepping = true;
    const version = ++navigationVersion;
    const nextPlate = plates[nextIdx];
    setImgFromPlate(frontImg, nextPlate, false);
    const ready = await frontImg.decode().then(() => true, () => false);
    if (version !== navigationVersion) return;
    if (!ready || closing || !lightboxDialog.open) {
      stepping = false;
      queuedDirection = 0;
      return;
    }

    const entrance = handoff(EXIT, 0.65);
    const shutter = dir > 0 ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)";
    frontSlot.style.clipPath = shutter;
    frontSlot.style.opacity = '1';
    overlayMotion?.seek(overlayMotion.duration);
    const timeline = createTimeline({ autoplay: false, onComplete: () => {
      darkroomIndex = nextIdx;
      setImgFromPlate(backImg, nextPlate, true);
      resetDarkroomSlots();
      stepping = false;
      const queued = queuedDirection;
      queuedDirection = 0;
      if (queued) void stepDarkroom(queued);
    } });
    timeline.add(backImg, { translateX: ["0%", -3 * dir + "%"], duration: EXIT, ease: inCubic }, 0);
    timeline.add(backSlot, { opacity: [1, 0], duration: EXIT / 2, ease: inQuad }, EXIT / 2);
    timeline.add(frontSlot, { clipPath: [shutter, "inset(0% 0% 0% 0%)"], duration: TRANSITION, ease: outExpo }, entrance);
    timeline.add(frontImg, { translateX: [4 * dir + "%", "0%"], duration: TRANSITION, ease: inOutQuint }, entrance);
    timeline.call(() => updateDarkroomChrome(nextPlate), entrance + 60);
    wipeAnim = timeline;
    timeline.play();
  };

  const openDarkroom = (index: number, trigger?: HTMLElement | null) => {
    if (!lightboxDialog || modalOpen()) return;
    lastTrigger = trigger ?? null;
    const source = trigger?.querySelector("img") ?? document.getElementById(plates[index]?.id)?.querySelector("img");
    const from = source?.getBoundingClientRect();
    noteMotion?.revert();
    if (notePanel && noteBtn) {
      notePanel.hidden = true;
      noteBtn.setAttribute('aria-expanded', 'false');
    }
    showDarkroomInstant(index);
    lightboxDialog.showModal();
    lockBodyScroll();
    playOverlay(lightboxDialog, backImg ?? undefined, from);
  };

  noteBtn?.addEventListener('click', () => {
    if (!notePanel || !noteCopy) return;
    const willOpen = noteBtn.getAttribute('aria-expanded') !== 'true';
    noteBtn.setAttribute('aria-expanded', String(willOpen));
    noteMotion?.revert();
    if (prefersReducedMotion()) {
      notePanel.hidden = !willOpen;
      return;
    }
    notePanel.hidden = false;
    const timeline = createTimeline({ autoplay: false, onComplete: () => {
      notePanel.hidden = !willOpen;
    } });
    const duration = willOpen ? MICRO : handoff(MICRO, 0.65);
    const ease = willOpen ? outQuart : inCubic;
    timeline.add(notePanel, { translateY: willOpen ? [8, 0] : [0, 8], duration, ease }, 0);
    timeline.add(notePanel, { opacity: willOpen ? [0, 1] : [1, 0], duration: duration / 2, ease: willOpen ? outQuad : inQuad }, willOpen ? 0 : duration / 2);
    if (willOpen) timeline.add(noteCopy, { opacity: [0, 1], translateY: [4, 0], duration: MICRO, ease: outQuart }, 40);
    noteMotion = timeline;
    timeline.play();
  });

  prevBtn?.addEventListener('click', () => stepDarkroom(-1));
  nextBtn?.addEventListener('click', () => stepDarkroom(1));
  edgePrevBtn?.addEventListener('click', () => stepDarkroom(-1));
  edgeNextBtn?.addEventListener('click', () => stepDarkroom(1));

  lightboxDialog?.addEventListener('close', () => {
    navigationVersion++;
    wipeAnim?.cancel();
    stepping = false;
    queuedDirection = 0;
  });

  lightboxDialog?.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepDarkroom(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepDarkroom(1);
    }
  });

  if (darkroomStage) {
    let swipeStartX = 0;
    let swiping = false;
    darkroomStage.addEventListener('pointerdown', (event) => {
      if ((event.target as HTMLElement).closest('button, aside')) return;
      swiping = true;
      swipeStartX = event.clientX;
    });
    darkroomStage.addEventListener('pointerup', (event) => {
      if (!swiping) return;
      swiping = false;
      const dx = event.clientX - swipeStartX;
      if (Math.abs(dx) >= 48) {
        stepDarkroom(dx < 0 ? 1 : -1);
      }
    });
    darkroomStage.addEventListener('pointercancel', () => {
      swiping = false;
    });
  }

  // --- Kaleida-Style Split Hover Index ---
  let setKaleidaActive: (idx: number, focusRow?: boolean, animateWipe?: boolean) => void = () => {};

  if (indexDialog) {
    const rows = Array.from(indexDialog.querySelectorAll<HTMLElement>('[data-kaleida-row]'));
    const previewImg = document.getElementById('kaleida-preview-img') as HTMLImageElement | null;
    const previewWipe = document.getElementById('kaleida-preview-wipe') as HTMLImageElement | null;
    const previewTitle = document.getElementById('kaleida-preview-title');
    const previewMeta = document.getElementById('kaleida-preview-meta');

    let activeIdx = 0;
    let previewAnim: ReturnType<typeof createTimeline> | null = null;
    let previewVersion = 0;

    const applyPreviewMeta = (row: HTMLElement) => {
      if (previewTitle) previewTitle.textContent = row.dataset.previewTitle ?? '';
      if (previewMeta) previewMeta.textContent = row.dataset.previewMeta ?? '';
    };

    const setImageFromRow = (img: HTMLImageElement, row: HTMLElement, withAlt: boolean) => {
      img.src = row.dataset.previewSrc ?? '';
      img.width = Number(row.dataset.previewWidth ?? 1440);
      img.height = Number(row.dataset.previewHeight ?? 960);
      img.alt = withAlt ? (row.dataset.previewAlt ?? '') : '';
      img.classList.toggle('is-capped-1536', row.dataset.previewCapped === 'true');
    };

    setKaleidaActive = async (idx: number, focusRow = false, animateWipe = true) => {
      if (!rows.length) return;
      const next = ((idx % rows.length) + rows.length) % rows.length;
      const changed = next !== activeIdx;
      activeIdx = next;

      rows.forEach((r, i) => r.classList.toggle('is-active', i === activeIdx));
      const activeRow = rows[activeIdx];

      if (focusRow) {
        activeRow.querySelector<HTMLButtonElement>('[data-kaleida-plate]')?.focus();
      }

      if (!previewImg || !previewWipe || (!changed && animateWipe)) return;
      const version = ++previewVersion;
      applyPreviewMeta(activeRow);
      previewAnim?.revert();
      if (!animateWipe || prefersReducedMotion()) {
        previewAnim?.pause();
        setImageFromRow(previewImg, activeRow, true);
        previewWipe.style.opacity = '0';
        previewWipe.style.clipPath = '';
        return;
      }

      setImageFromRow(previewWipe, activeRow, false);
      const ready = await previewWipe.decode().then(() => true, () => false);
      if (!ready || version !== previewVersion || closing || !indexDialog.open) return;
      const timeline = createTimeline({ autoplay: false, onComplete: () => {
        setImageFromRow(previewImg, activeRow, true);
        previewImg.style.opacity = '';
        previewWipe.style.opacity = '0';
        previewWipe.style.clipPath = '';
      } });
      timeline.add(previewWipe, { clipPath: ['inset(100% 0% 0% 0%)', 'inset(0% 0% 0% 0%)'], duration: TRANSITION, ease: outExpo }, 0);
      timeline.add(previewWipe, { opacity: [0, 1], duration: TRANSITION * 0.38, ease: outQuad }, 0);
      timeline.add(previewImg, { opacity: [1, 0], duration: TRANSITION * 0.38, ease: inQuad }, handoff(TRANSITION, 0.6));
      previewAnim = timeline;
      timeline.play();
    };

    indexDialog.addEventListener('close', () => {
      previewVersion++;
      previewAnim?.revert();
    });

    const jumpToRow = (row: HTMLElement) => {
      if (!indexDialog.open) return;
      const targetId = row.dataset.jumpTarget;
      if (!targetId) return;
      closeWithReturn(indexDialog, () => {
        if (targetId === '#plate-01' || targetId === '#plate-02') {
          const pole = targetId === '#plate-01' ? 'motion' : 'still';
          const button = document.querySelector<HTMLButtonElement>('[data-comparator-pole="' + pole + '"]');
          button?.click();
          button?.focus({ preventScroll: true });
          window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
          return;
        }
        const targetEl = document.querySelector<HTMLElement>(targetId);
        if (targetEl) {
          requestAnimationFrame(() => {
            targetEl.querySelector('button')?.focus({ preventScroll: true });
            targetEl.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
          });
        }
      });
    };

    rows.forEach((row, i) => {
      row.addEventListener('pointerenter', () => setKaleidaActive(i, false, true));
      row.addEventListener('focusin', () => setKaleidaActive(i, false, true));
      row.addEventListener('click', () => jumpToRow(row));
    });

    indexDialog.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setKaleidaActive(activeIdx + 1, true, true);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setKaleidaActive(activeIdx - 1, true, true);
      }
    });
  }

  const openIndexAt = (index: number, trigger?: HTMLElement | null) => {
    if (!indexDialog || modalOpen()) return;
    window.dispatchEvent(new CustomEvent('exhibition:close-notes'));
    const anchorBtn = trigger ?? document.querySelector<HTMLElement>('[data-open-index-nav]');
    if (anchorBtn) lastTrigger = anchorBtn;
    const btnRect = anchorBtn?.getBoundingClientRect();
    const vw = window.innerWidth || 1440;
    const vh = window.innerHeight || 900;

    lockBodyScroll();
    indexDialog.showModal();
    setKaleidaActive(index, true, false);

    if (prefersReducedMotion()) {
      indexDialog.style.clipPath = '';
      animate(indexDialog, { opacity: [0, 1], duration: 150, ease: outQuad });
      return;
    }

    const shell = indexDialog.querySelector<HTMLElement>('.kaleida-shell');
    const rows = Array.from(indexDialog.querySelectorAll<HTMLElement>('[data-kaleida-row]'));
    const insetState = btnRect
      ? { top: btnRect.top, right: Math.max(0, vw - btnRect.right), bottom: Math.max(0, vh - btnRect.bottom), left: btnRect.left }
      : { top: 16, right: 16, bottom: vh - 56, left: vw - 120 };

    indexDialog.style.opacity = '1';
    indexDialog.style.clipPath = `inset(${insetState.top.toFixed(1)}px ${insetState.right.toFixed(1)}px ${insetState.bottom.toFixed(1)}px ${insetState.left.toFixed(1)}px)`;
    if (shell) {
      shell.style.opacity = '0.4';
      shell.style.transform = 'scale(1.035)';
    }
    rows.forEach((el) => {
      el.style.opacity = '0.5';
      el.style.transform = 'translateY(10px)';
    });

    const expandDur = 560;
    const delays = cappedStagger(rows.length, 25, 380);
    const tl = createTimeline({
      autoplay: false,
      onComplete: () => {
        indexDialog.style.clipPath = '';
        if (shell) {
          shell.style.opacity = '';
          shell.style.transform = '';
        }
        rows.forEach((el) => { el.style.opacity = ''; el.style.transform = ''; });
      },
    });
    tl.add(insetState, {
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      duration: expandDur,
      ease: outExpo,
      onUpdate: () => {
        indexDialog.style.clipPath = `inset(${insetState.top.toFixed(1)}px ${insetState.right.toFixed(1)}px ${insetState.bottom.toFixed(1)}px ${insetState.left.toFixed(1)}px)`;
      },
    }, 0);
    if (shell) {
      tl.add(shell, { scale: [1.035, 1], duration: expandDur, ease: outExpo }, 0);
      tl.add(shell, { opacity: [0.4, 1], duration: 420, ease: outQuad }, 0);
    }
    rows.forEach((row, i) => {
      tl.add(row, { translateY: [10, 0], opacity: [0.5, 1], duration: 380, ease: outExpo }, 60 + delays[i]);
    });
    overlayMotion = tl;
    tl.play();
  };

  document.querySelectorAll<HTMLButtonElement>('[data-darkroom-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.darkroomOpen ?? 0);
      openDarkroom(idx, btn);
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-open-index-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openIndexAt(findMostVisiblePlateIndex(), btn);
    });
  });

  window.addEventListener('exhibition:open-darkroom', (event) => {
    const customEvent = event as CustomEvent<{ index: number; trigger?: HTMLElement }>;
    openDarkroom(customEvent.detail?.index ?? 0, customEvent.detail?.trigger ?? null);
  });

  [indexDialog, lightboxDialog].forEach((dialog) => {
    if (!dialog) return;
    dialog.querySelectorAll<HTMLButtonElement>('[data-dialog-close]').forEach((closeBtn) => {
      closeBtn.addEventListener('click', () => closeWithReturn(dialog));
    });
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closeWithReturn(dialog);
    });
    dialog.addEventListener('close', () => {
      unlockBodyScrollIfIdle();
    });
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      closeWithReturn(dialog);
    });
  });
}

function initNotesColumn() {
  const trigger = document.querySelector<HTMLButtonElement>('[data-notes-trigger]');
  const panel = document.querySelector<HTMLElement>('[data-notes-panel]');
  const closeBtn = panel?.querySelector<HTMLButtonElement>('[data-notes-close]');
  const chrome = panel?.querySelectorAll<HTMLElement>('[data-notes-chrome]');
  const items = panel ? Array.from(panel.querySelectorAll<HTMLElement>('[data-notes-item]')) : [];
  if (!trigger || !panel) return;

  let open = false;
  let animating = false;
  let activeTl: ReturnType<typeof createTimeline> | null = null;

  const setClip = (c: { top: number; right: number; bottom: number; left: number }) => {
    panel.style.clipPath = `inset(${c.top.toFixed(1)}px ${c.right.toFixed(1)}px ${c.bottom.toFixed(1)}px ${c.left.toFixed(1)}px)`;
  };

  const openNotes = () => {
    if (open || animating || modalOpen()) return;
    open = true;
    trigger.setAttribute('aria-expanded', 'true');

    if (prefersReducedMotion()) {
      panel.hidden = false;
      closeBtn?.focus({ preventScroll: true });
      return;
    }

    animating = true;
    activeTl?.cancel();
    const btnRect = trigger.getBoundingClientRect();
    const vw = window.innerWidth || 1440;
    const vh = window.innerHeight || 900;
    const targetW = vw <= 768 ? vw - 24 : Math.min(420, Math.max(320, Math.round(vw * 0.3)));
    const targetRight = vw <= 768 ? 12 : Math.max(12, Math.round(vw - btnRect.right));
    const targetLeft = Math.max(12, vw - targetRight - targetW);
    const targetTop = Math.max(12, Math.round(btnRect.top));
    const targetH = Math.max(280, vh - targetTop - 16);

    panel.style.left = `${targetLeft}px`;
    panel.style.top = `${targetTop}px`;
    panel.style.width = `${targetW}px`;
    panel.style.height = `${targetH}px`;
    panel.style.right = 'auto';

    const startLeft = Math.max(0, btnRect.left - targetLeft);
    const startBottom = Math.max(0, targetH - btnRect.height);
    const clip = { top: 0, right: 0, bottom: startBottom, left: startLeft };
    setClip(clip);
    panel.hidden = false;
    trigger.style.opacity = '0';
    chrome?.forEach((el) => { el.style.opacity = '0.45'; });
    items.forEach((el) => {
      el.style.opacity = '0.45';
      el.style.transform = 'translateY(8px)';
    });

    const glideDur = 300;
    const expandDur = 440;
    const expandStart = handoff(glideDur, 0.45);
    const delays = cappedStagger(items.length, 22, 340);

    const tl = createTimeline({
      autoplay: false,
      onComplete: () => {
        animating = false;
        panel.style.clipPath = '';
        panel.style.left = 'auto';
        panel.style.right = `${targetRight}px`;
        panel.style.top = `${targetTop}px`;
        panel.style.width = '';
        panel.style.height = `calc(100dvh - ${targetTop + 16}px)`;
        chrome?.forEach((el) => { el.style.opacity = ''; });
        items.forEach((el) => {
          el.style.opacity = '';
          el.style.transform = '';
        });
        closeBtn?.focus({ preventScroll: true });
      },
    });
    tl.add(clip, {
      left: [startLeft, 0],
      duration: glideDur,
      ease: outExpo,
      onUpdate: () => setClip(clip),
    }, 0);
    tl.add(clip, {
      bottom: [startBottom, 0],
      duration: expandDur,
      ease: outExpo,
      onUpdate: () => setClip(clip),
    }, expandStart);
    if (chrome?.length) {
      tl.add(chrome, { opacity: [0.45, 1], duration: 240, ease: outQuad }, 50);
    }
    items.forEach((item, i) => {
      tl.add(item, { translateY: [8, 0], opacity: [0.45, 1], duration: 340, ease: outExpo }, 50 + delays[i]);
    });
    activeTl = tl;
    tl.play();
  };

  const closeNotes = (jumpPlateId?: string) => {
    if (!open || animating) return;
    open = false;
    trigger.setAttribute('aria-expanded', 'false');

    const finishClose = () => {
      animating = false;
      panel.hidden = true;
      panel.removeAttribute('style');
      trigger.style.opacity = '';
      chrome?.forEach((el) => { el.style.opacity = ''; });
      items.forEach((el) => {
        el.style.opacity = '';
        el.style.transform = '';
      });
      if (jumpPlateId) {
        document.getElementById(jumpPlateId)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
      } else {
        trigger.focus({ preventScroll: true });
      }
    };

    if (prefersReducedMotion()) {
      finishClose();
      return;
    }

    animating = true;
    activeTl?.cancel();
    const curRect = panel.getBoundingClientRect();
    const btnRect = trigger.getBoundingClientRect();
    const toLeft = Math.max(0, btnRect.left - curRect.left);
    const toBottom = Math.max(0, curRect.height - btnRect.height);
    const clip = { top: 0, right: 0, bottom: 0, left: 0 };
    setClip(clip);

    const compressDur = 340;
    const glideStart = handoff(compressDur, 0.45);
    const tl = createTimeline({ autoplay: false, onComplete: finishClose });
    if (chrome?.length) {
      tl.add(chrome, { opacity: [1, 0.25], duration: 380, ease: outQuad }, 0);
    }
    tl.add(items, { opacity: [1, 0.25], duration: 380, ease: outQuad }, 0);
    tl.add(clip, {
      bottom: [0, toBottom],
      duration: compressDur,
      ease: inCubic,
      onUpdate: () => setClip(clip),
    }, 0);
    tl.add(clip, {
      left: [0, toLeft],
      duration: 280,
      ease: outExpo,
      onUpdate: () => setClip(clip),
    }, glideStart);
    activeTl = tl;
    tl.play();
  };

  trigger.addEventListener('click', () => {
    if (open) closeNotes();
    else openNotes();
  });
  closeBtn?.addEventListener('click', () => closeNotes());
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && open && !modalOpen()) {
      closeNotes();
    }
  });
  window.addEventListener('exhibition:close-notes', () => {
    if (open) closeNotes();
  });
  panel.querySelectorAll<HTMLButtonElement>('[data-notes-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.notesJump;
      closeNotes(targetId);
    });
  });
}

let kickCorridor = () => {};
let kickDust = () => {};
let kickLoupe = () => {};
let onCurtainSettled = () => {};
let curtainRunning = document.documentElement.classList.contains('is-curtain-pending');
const isCurtainRunning = () => curtainRunning;

let predecodeStarted = false;
function initAheadOfViewportPredecode() {
  if (predecodeStarted) return;
  predecodeStarted = true;
  const imgs = Array.from(document.querySelectorAll<HTMLImageElement>('[data-plate-figure] img'));
  if (!imgs.length) return;

  const warmOne = (img: HTMLImageElement) => {
    if (img.dataset.warmed) return;
    img.dataset.warmed = '1';
    if (img.loading === 'lazy') img.loading = 'eager';
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  };

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            warmOne(entry.target as HTMLImageElement);
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '1600px 0px 1600px 0px' }
    );
    imgs.forEach((img) => io.observe(img));
  }

  let idx = 0;
  const step = () => {
    while (idx < imgs.length && imgs[idx].dataset.warmed) idx++;
    if (idx >= imgs.length) return;
    const img = imgs[idx++];
    warmOne(img);
    const scheduleNext =
      'requestIdleCallback' in window
        ? (cb: () => void) => (window as Window & { requestIdleCallback: (fn: () => void, o?: { timeout: number }) => number }).requestIdleCallback(cb, { timeout: 600 })
        : (cb: () => void) => window.setTimeout(cb, 80);
    scheduleNext(step);
  };
  window.setTimeout(step, 120);
}

async function boot() {
  if (document.fonts?.ready) {
    await Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 150))]);
  }
  const curtain = initOpeningCurtain(() => {
    curtainRunning = false;
    kickCorridor();
    kickDust();
    onCurtainSettled();
    initAheadOfViewportPredecode();
  });
  curtainRunning = curtain.isRunning();
  if (!curtainRunning) {
    onCurtainSettled();
    initAheadOfViewportPredecode();
  }
}

let animatedThreadClass = 'is-thread-enhplus';
if (DIAG_ENABLED && diagThreadMode) {
  animatedThreadClass = diagThreadMode === 'lite'
    ? 'is-thread-lite'
    : diagThreadMode === 'enhanced' || diagThreadMode === 'enh-reveal'
      ? 'is-thread-enhanced'
      : diagThreadMode === 'enhplus' || diagThreadMode === 'enhplus-reveal'
        ? 'is-thread-enhplus'
        : diagThreadMode === 'exp' ? 'is-thread-exp' : '';
}
if (animatedThreadClass && !prefersReducedMotion()) {
  document.documentElement.classList.add(animatedThreadClass);
  let threadPauseTimer = 0;
  window.addEventListener(
    'scroll',
    () => {
      document.documentElement.classList.add('is-thread-paused');
      window.clearTimeout(threadPauseTimer);
      threadPauseTimer = window.setTimeout(() => {
        document.documentElement.classList.remove('is-thread-paused');
      }, 180);
    },
    { passive: true }
  );
}

if (DIAG_ENABLED) {
  if (diagOff.has('atmosphere')) {
    const shafts = document.querySelector<HTMLElement>('.light-shafts');
    if (shafts) shafts.style.display = 'none';
  }
  if (diagOff.has('thread') || diagThreadMode === 'off') {
    const thread = document.querySelector<HTMLElement>('.exposure-thread-layer');
    if (thread) thread.style.display = 'none';
  }
}

boot();
initAdaptiveHeader();
const scrollCue = document.querySelector<HTMLAnchorElement>('[data-hero-scroll-cue]');
if (scrollCue) {
  scrollCue.addEventListener('click', (e) => {
    const target = document.getElementById('exhibition-stone');
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  });
}
const loupeCtrl = initShutterPoleComparator(isCurtainRunning);
kickLoupe = !DIAG_ENABLED || !diagOff.has('loupe') ? (loupeCtrl.kickLoupe ?? (() => {})) : () => {};
onCurtainSettled = !DIAG_ENABLED || !diagOff.has('loupe') ? loupeCtrl.startAutoPan : () => {};
if (!curtainRunning && (!DIAG_ENABLED || !diagOff.has('loupe'))) {
  loupeCtrl.startAutoPan();
}
kickCorridor = initZDepthCorridor(isCurtainRunning);
if (!DIAG_ENABLED || !diagOff.has('splits')) {
  initHorizonSplits();
} else {
  document.querySelectorAll<HTMLElement>('[data-horizon-split]').forEach((el) => el.classList.add('is-ready'));
}
kickDust = !DIAG_ENABLED || !diagOff.has('dust') ? initDustMotes() : () => {};
if (!DIAG_ENABLED || !diagOff.has('reveals')) {
  initRepeatableReveals();
}

if (DIAG_ENABLED && diagParams?.get('diag') === '1') {
  const bar = document.createElement('div');
  bar.setAttribute('aria-label', 'Local performance diagnostic bar');
  bar.style.cssText =
    'position:fixed;left:8px;right:8px;bottom:max(8px,env(safe-area-inset-bottom));z-index:9999;background:rgba(9,9,11,0.92);color:#f4f1ea;border:1px solid rgba(197,160,89,0.55);border-radius:8px;padding:8px 10px;font:11px/1.3 "IBM Plex Mono",monospace;display:flex;flex-direction:column;gap:6px;';
  const stats = document.createElement('div');
  stats.textContent = 'DIAG: measuring…';

  const threadRow = document.createElement('div');
  threadRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;';
  const threadPresets: [string, string][] = [
    ['Static', 'opt'],
    ['Lite', 'lite'],
    ['Enhanced', 'enhanced'],
    ['Enh+Rev', 'enh-reveal'],
    ['EnhPlus', 'enhplus'],
    ['EnhPlus+Rev', 'enhplus-reveal'],
    ['Orig', 'orig'],
    ['Off', 'off'],
  ];
  const activeThread = diagThreadMode || 'enhplus-reveal';
  threadPresets.forEach(([label, val]) => {
    const a = document.createElement('a');
    a.textContent = label;
    a.href = `?diag=1&thread=${val}`;
    const active = activeThread === val && !(diagParams.get('off') ?? '');
    a.style.cssText = `padding:4px 8px;border-radius:4px;border:1px solid ${active ? '#c5a059' : 'rgba(244,241,234,0.22)'};background:${active ? '#c5a059' : 'transparent'};color:${active ? '#09090b' : '#f4f1ea'};font-weight:${active ? '600' : '400'};text-decoration:none;white-space:nowrap;`;
    threadRow.appendChild(a);
  });

  const row = document.createElement('div');
  row.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;';
  const presets: [string, string][] = [
    ['No Atmo', 'atmosphere'],
    ['No Dust', 'dust'],
    ['No Depth', 'depth'],
    ['No Reveals', 'reveals'],
    ['No Splits', 'splits'],
    ['No Loupe', 'loupe'],
    ['All Off', 'atmosphere,dust,thread,depth,reveals,splits,loupe'],
  ];
  const curOff = diagParams.get('off') ?? '';
  presets.forEach(([label, val]) => {
    const a = document.createElement('a');
    a.textContent = label;
    a.href = `?diag=1&off=${val}`;
    const active = curOff === val;
    a.style.cssText = `padding:4px 7px;border-radius:4px;border:1px solid ${active ? '#ec5b13' : 'rgba(244,241,234,0.22)'};background:${active ? '#ec5b13' : 'transparent'};color:#f4f1ea;text-decoration:none;white-space:nowrap;`;
    row.appendChild(a);
  });
  bar.appendChild(stats);
  bar.appendChild(threadRow);
  bar.appendChild(row);
  document.body.appendChild(bar);

  let frames = 0;
  let maxDt = 0;
  let winStart = performance.now();
  let lastF = winStart;
  const probe = (now: number) => {
    const dt = now - lastF;
    lastF = now;
    frames++;
    if (dt > maxDt && dt < 500) maxDt = dt;
    if (now - winStart >= 500) {
      const fps = Math.round((frames * 1000) / (now - winStart));
      const avg = ((now - winStart) / Math.max(1, frames)).toFixed(1);
      const label = curOff ? `off:${curOff}` : `thread:${activeThread}`;
      stats.textContent = `DIAG [${label}] ${fps} fps | avg ${avg}ms | worst ${maxDt.toFixed(1)}ms`;
      frames = 0;
      maxDt = 0;
      winStart = now;
    }
    requestAnimationFrame(probe);
  };
  requestAnimationFrame(probe);
}
document.querySelectorAll<HTMLDetailsElement>('.plate-details').forEach((details) => {
  const copy = details.querySelector('.plate-note-body');
  details.addEventListener('toggle', () => {
    if (!details.open || !copy || prefersReducedMotion()) return;
    animate(copy, { opacity: [0, 1], translateY: [5, 0], duration: MICRO, ease: outQuart });
  });
});
initNotesColumn();
initKaleidaAndDarkroom(() => {
  kickCorridor();
  kickDust();
  kickLoupe();
});
