'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ARC_SLOTS,
  BH,
  BITS,
  HS,
  INSIDE_STEPS,
  RECIPES,
  SHEET_URL,
  START_INDEX,
} from '@/data/recipes';
import {
  clamp,
  easeEntrance,
  easeGlide,
  easeInOutSmooth,
  lerp,
  sineEaseInOut,
} from '@/lib/easing';
import { PackState, WoofleScene } from '@/lib/three/scene';
import { buildAllRecipeTextures } from '@/lib/three/textures';
import BuilderSection from './BuilderSection';
import HeroSection from './HeroSection';
import InsideSection, { STORM_SPECS } from './InsideSection';
import IntroOverlay from './IntroOverlay';
import Navbar, { NavSectionId, NavTheme } from './Navbar';
import ShopSection from './ShopSection';

function lerpPackState(a: PackState, b: PackState, t: number): PackState {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    h: lerp(a.h, b.h, t),
    rz: lerp(a.rz, b.rz, t),
    ry: lerp(a.ry, b.ry, t),
    rx: lerp(a.rx, b.rx, t),
    z: lerp(a.z, b.z, t),
    op: lerp(a.op, b.op, t),
    sx: lerp(a.sx, b.sx, t),
    sy: lerp(a.sy, b.sy, t),
    shadow: lerp(a.shadow, b.shadow, t),
  };
}

function evalArcSlot(
  k: number,
  cx: number,
  cy: number,
  u: number,
  xSpread: number,
  floatOn: boolean,
  now: number,
  packIndex: number
): PackState {
  const absK = Math.min(4, Math.abs(k));
  const sign = k < 0 ? -1 : 1;
  const lo = Math.min(3, Math.floor(absK));
  const hi = Math.min(4, lo + 1);
  const f = absK - lo;

  const s0 = ARC_SLOTS[lo];
  const s1 = ARC_SLOTS[hi];

  const dx = lerp(s0.dx, s1.dx, f) * sign * xSpread;
  const dy = lerp(s0.dy, s1.dy, f);
  const slotH = lerp(s0.h, s1.h, f);
  let rz = lerp(s0.rz, s1.rz, f) * sign;
  const ry = lerp(s0.ry, s1.ry, f) * sign;

  const x = cx + dx * u;
  let y = cy + dy * u;
  const h = slotH * u * HS;
  const z = -absK * 34 * u;
  const op = absK <= 3.3 ? 1 : absK >= 3.9 ? 0 : 1 - (absK - 3.3) / 0.6;

  if (floatOn) {
    const b = Math.sin((now / 4600) * Math.PI * 2 + 1.37 * packIndex);
    y -= (0.5 * b + 0.5) * 9 * u;
    rz += 0.4 * b;
  }

  return { x, y, h, rz, ry, rx: 0, z, op, sx: 1, sy: 1, shadow: 1 };
}

export default function WoofleApp() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [entered, setEntered] = useState(false);
  const [activeRecipeIndex, setActiveRecipeIndex] = useState(START_INDEX);
  const [swapToken, setSwapToken] = useState(0);
  const [swapDirection, setSwapDirection] = useState<1 | -1>(1);
  const [autoplay, setAutoplay] = useState(true);
  const [cartCount, setCartCount] = useState(0);
  const [activeSection, setActiveSection] = useState<NavSectionId>('flavors');
  const [navTheme, setNavTheme] = useState<NavTheme>('default');
  const [arcCursor, setArcCursor] = useState('grab');

  // Section 2 step states
  const [currentStep, setCurrentStep] = useState(0);
  const [displayStep, setDisplayStep] = useState(0);
  const [displayInsideRecipe, setDisplayInsideRecipe] = useState(START_INDEX);

  // Refs for DOM elements
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const revealRef = useRef<HTMLDivElement | null>(null);
  const insideRef = useRef<HTMLElement | null>(null);
  const inBarRef = useRef<HTMLDivElement | null>(null);
  const inFrontRef = useRef<HTMLDivElement | null>(null);
  const inDarkRef = useRef<HTMLDivElement | null>(null);
  const inNumRef = useRef<HTMLDivElement | null>(null);
  const inFrontFrameRef = useRef<HTMLDivElement | null>(null);
  const inHeadRef = useRef<HTMLHeadingElement | null>(null);
  const inCapRef = useRef<HTMLParagraphElement | null>(null);
  const stormRefs = useRef<Array<HTMLDivElement | null>>([]);
  const shopRef = useRef<HTMLElement | null>(null);
  const cardGridRef = useRef<HTMLDivElement | null>(null);
  const livePkRef = useRef<HTMLDivElement | null>(null);
  const rangeRef = useRef<HTMLElement | null>(null);
  const basketRef = useRef<HTMLButtonElement | null>(null);

  // Mutable simulation refs for rAF loop
  const sceneRef = useRef<WoofleScene | null>(null);
  const reducedRef = useRef(false);
  const enteredRef = useRef(false);
  const autoplayRef = useRef(true);
  const posRef = useRef<number>(-2.6);
  const targetRef = useRef<number>(START_INDEX);
  const committedRecipeRef = useRef<number>(START_INDEX);
  const lastInteractionRef = useRef<number>(0);

  const slideTweenRef = useRef<{
    from: number;
    to: number;
    start: number;
    duration: number;
    ease: (t: number) => number;
    swapped: boolean;
    dir: 1 | -1;
    recipeIdx: number;
  } | null>(null);

  const revealTweenRef = useRef<{
    color: string;
    start: number;
    duration: number;
  } | null>(null);

  const currentStepRef = useRef(0);
  const flipAngleRef = useRef(0);
  const flipTweenRef = useRef<{
    from: number;
    to: number;
    start: number;
    duration: number;
    swapAt: number;
    swapped: boolean;
    targetStep: number;
  } | null>(null);

  const pokeScaleRef = useRef({ sx: 1, sy: 1 });
  const liveCardTiltRef = useRef({ tx: 0, ty: 0 });
  const phoneCardScrolledRef = useRef(false);

  // Drag state
  const dragRef = useRef({
    pressed: false,
    dragging: false,
    pointerId: -1,
    startX: 0,
    startPos: 0,
    lastX: 0,
    lastT: 0,
    vel: 0,
  });

  // Smooth wheel scroll state
  const wheelRef = useRef({
    active: false,
    current: 0,
    target: 0,
    isTouch: false,
  });

  // Reduced motion check on mount
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = (matches: boolean) => {
      setReducedMotion(matches);
      reducedRef.current = matches;
      if (matches) {
        setAutoplay(false);
        autoplayRef.current = false;
      }
    };
    apply(mq.matches);
    const onChange = (e: MediaQueryListEvent) => apply(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    autoplayRef.current = autoplay;
  }, [autoplay]);

  // Helper to commit any active colour reveal immediately
  const finishRevealNow = useCallback((color?: string) => {
    const rev = revealTweenRef.current;
    const finalColor = color ?? rev?.color;
    if (finalColor) {
      document.documentElement.style.setProperty('--flav', finalColor);
    }
    const el = revealRef.current;
    if (el) {
      el.style.setProperty('--rv', 'transparent');
      el.style.clipPath = 'circle(0 at 50% 50%)';
      el.style.maskImage = 'none';
      el.style.webkitMaskImage = 'none';
    }
    revealTweenRef.current = null;
  }, []);

  const crossfadeInsideElements = useCallback(
    (els: Array<HTMLElement | null>, onSwap: () => void) => {
      if (reducedRef.current) {
        onSwap();
        return;
      }
      els.forEach((el) => {
        if (!el) return;
        el.getAnimations().forEach((a) => a.cancel());
        el.animate(
          [
            { translate: '0 0', opacity: 1 },
            { translate: '0 -10px', opacity: 0 },
          ],
          { duration: 240, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }
        );
      });

      window.setTimeout(() => {
        onSwap();
        requestAnimationFrame(() => {
          els.forEach((el) => {
            if (!el) return;
            el.getAnimations().forEach((a) => a.cancel());
            const inAnim = el.animate(
              [
                { translate: '0 14px', opacity: 0 },
                { translate: '0 0', opacity: 1 },
              ],
              { duration: 460, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }
            );
            inAnim.onfinish = () => {
              inAnim.cancel();
            };
          });
        });
      }, 40);
    },
    []
  );

  const commitRecipeChange = useCallback(
    (nextIdx: number, dir: 1 | -1) => {
      if (committedRecipeRef.current === nextIdx) return;
      committedRecipeRef.current = nextIdx;
      const newColor = RECIPES[nextIdx].color;

      setActiveRecipeIndex(nextIdx);
      setSwapDirection(dir);
      setSwapToken((t) => t + 1);

      if (reducedRef.current) {
        finishRevealNow(newColor);
        if (currentStepRef.current === 3) {
          setDisplayInsideRecipe(nextIdx);
        }
        return;
      }

      // Finish any currently running reveal at once
      if (revealTweenRef.current) {
        finishRevealNow();
      }
      revealTweenRef.current = {
        color: newColor,
        start: performance.now(),
        duration: 420,
      };
      if (revealRef.current) {
        revealRef.current.style.setProperty('--rv', newColor);
        revealRef.current.style.clipPath = 'none';
      }

      // If section 2 is on step 04, fade headline to new recipe name
      if (currentStepRef.current === 3) {
        crossfadeInsideElements([inHeadRef.current], () => {
          setDisplayInsideRecipe(nextIdx);
        });
      }
    },
    [crossfadeInsideElements, finishRevealNow]
  );

  const goTo = useCallback(
    (nextTarget: number, durationOverride?: number) => {
      const oldTarget = targetRef.current;
      const rounded = Math.round(nextTarget);
      const dir: 1 | -1 = rounded >= oldTarget ? 1 : -1;
      targetRef.current = rounded;
      lastInteractionRef.current = performance.now();

      const nextIdx = ((rounded % 5) + 5) % 5;

      if (reducedRef.current) {
        posRef.current = rounded;
        slideTweenRef.current = null;
        commitRecipeChange(nextIdx, dir);
        return;
      }

      const dist = Math.abs(rounded - posRef.current);
      const dur = durationOverride ?? 650 + Math.max(0, dist - 1) * 160;
      slideTweenRef.current = {
        from: posRef.current,
        to: rounded,
        start: performance.now(),
        duration: dur,
        ease: easeGlide,
        swapped: false,
        dir,
        recipeIdx: nextIdx,
      };
    },
    [commitRecipeChange]
  );

  const handleNext = useCallback(() => {
    goTo(targetRef.current + 1);
  }, [goTo]);

  const handlePrev = useCallback(() => {
    goTo(targetRef.current - 1);
  }, [goTo]);

  const handleEnterHero = useCallback(() => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    document.body.classList.remove('locked');
    setEntered(true);
    lastInteractionRef.current = performance.now();

    if (reducedRef.current) {
      posRef.current = START_INDEX;
      targetRef.current = START_INDEX;
      slideTweenRef.current = null;
    } else {
      posRef.current = -2.6;
      targetRef.current = START_INDEX;
      slideTweenRef.current = {
        from: -2.6,
        to: START_INDEX,
        start: performance.now(),
        duration: 1700,
        ease: easeEntrance,
        swapped: true,
        dir: 1,
        recipeIdx: START_INDEX,
      };
    }
  }, []);

  // Initialize Three.js scene + load sheet & fonts
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const woofleScene = new WoofleScene(canvas);
    sceneRef.current = woofleScene;

    const syncCanvasSize = () => {
      canvas.style.height = `${window.innerHeight}px`;
      woofleScene.resize(window.innerWidth, window.innerHeight);
    };
    syncCanvasSize();
    window.addEventListener('resize', syncCanvasSize);

    let disposed = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = SHEET_URL;

    const imgReady = new Promise<void>((resolve, reject) => {
      if (img.complete && img.naturalWidth > 0) resolve();
      else {
        img.onload = () => resolve();
        img.onerror = (e) => reject(e);
      }
    });

    const fontsReady = Promise.all([
      document.fonts.load('400 40px "Archivo Black"'),
      document.fonts.load('400 20px "DM Mono"'),
      document.fonts.load('500 20px "DM Mono"'),
      document.fonts.load('700 20px "Inter"'),
    ]).catch(() => undefined);

    Promise.all([imgReady, fontsReady])
      .then(() => {
        if (disposed) return;
        const textures = buildAllRecipeTextures(img);
        woofleScene.setTextures(textures);
        document.documentElement.classList.add('gl');
      })
      .catch(() => {
        // Fallback sprites remain visible if WebGL textures fail
      });

    return () => {
      disposed = true;
      window.removeEventListener('resize', syncCanvasSize);
      document.documentElement.classList.remove('gl');
      woofleScene.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Desktop smooth wheel scrolling
  useEffect(() => {
    wheelRef.current.isTouch =
      'ontouchstart' in window || navigator.maxTouchPoints > 0;
    wheelRef.current.current = window.scrollY;
    wheelRef.current.target = window.scrollY;

    const onWheel = (e: WheelEvent) => {
      if (
        e.ctrlKey ||
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ||
        wheelRef.current.isTouch ||
        reducedRef.current ||
        document.body.classList.contains('locked')
      ) {
        return;
      }
      e.preventDefault();
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      if (!wheelRef.current.active) {
        wheelRef.current.current = window.scrollY;
        wheelRef.current.target = window.scrollY;
      }
      wheelRef.current.target = clamp(
        wheelRef.current.target + e.deltaY,
        0,
        maxScroll
      );
      wheelRef.current.active = true;
    };

    const stopWheel = () => {
      wheelRef.current.active = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(
          e.key
        )
      ) {
        stopWheel();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointerdown', stopWheel, { passive: true });
    window.addEventListener('touchstart', stopWheel, { passive: true });
    window.addEventListener('keydown', onKeyDown, { passive: true });

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointerdown', stopWheel);
      window.removeEventListener('touchstart', stopWheel);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Main frame loop: wheel glide, hero tweens, colour reveal, autoplay, inside flip & storm, 3D traveller, nav state
  useEffect(() => {
    let rafId = 0;
    let lastNow = performance.now();
    let prevNavSection: NavSectionId = 'flavors';
    let prevNavTheme: NavTheme = 'default';

    const frame = (now: number) => {
      const dt = Math.min(64, Math.max(0, now - lastNow));
      lastNow = now;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isPhone = vw < 820;

      // 1. Smooth wheel scroll
      if (wheelRef.current.active) {
        const w = wheelRef.current;
        w.current += (w.target - w.current) * (1 - Math.exp(-dt / 120));
        window.scrollTo(0, w.current);
        if (Math.abs(w.target - w.current) < 0.5) {
          window.scrollTo(0, w.target);
          w.active = false;
        }
      }

      // 2. Hero slide tween
      const slide = slideTweenRef.current;
      if (slide) {
        const t = clamp((now - slide.start) / slide.duration);
        const e = slide.ease(t);
        posRef.current = lerp(slide.from, slide.to, e);
        if (!slide.swapped && t >= 0.12) {
          slide.swapped = true;
          commitRecipeChange(slide.recipeIdx, slide.dir);
        }
        if (t >= 1) {
          posRef.current = slide.to;
          slideTweenRef.current = null;
        }
      }

      // 3. Autoplay
      const heroEl = heroRef.current;
      const heroRect = heroEl?.getBoundingClientRect();
      const heroH = heroRect?.height || vh;
      const cx = vw * 0.5;
      const cy = isPhone
        ? heroH * 0.4
        : heroH * 0.5 - 78 * Math.min(vw / 1440, vh / 900);
      const u = isPhone
        ? Math.min(vw / 560, heroH / 980)
        : Math.min(vw / 1440, vh / 900);
      const xSpread = isPhone ? 1.02 : 1;

      if (
        enteredRef.current &&
        autoplayRef.current &&
        !reducedRef.current &&
        !dragRef.current.pressed &&
        !dragRef.current.dragging &&
        !slideTweenRef.current &&
        document.visibilityState === 'visible' &&
        heroRect
      ) {
        const visH = Math.min(heroRect.bottom, vh) - Math.max(heroRect.top, 0);
        if (visH >= heroRect.height * 0.6 && now - lastInteractionRef.current >= 3200) {
          lastInteractionRef.current = now;
          goTo(targetRef.current + 1);
        }
      }

      // 4. Feathered circle colour reveal
      const rev = revealTweenRef.current;
      if (rev && revealRef.current) {
        const t = clamp((now - rev.start) / rev.duration);
        const corners = [
          Math.hypot(0 - cx, 0 - cy),
          Math.hypot(vw - cx, 0 - cy),
          Math.hypot(0 - cx, heroH - cy),
          Math.hypot(vw - cx, heroH - cy),
        ];
        const R = 1.45 * Math.max(...corners);
        const r = R * easeGlide(t);
        const f = Math.max(60, 0.35 * r);
        const inner = Math.max(0, r - f).toFixed(1);
        const outer = r.toFixed(1);
        const mask = `radial-gradient(circle at ${cx.toFixed(1)}px ${cy.toFixed(1)}px, #000 ${inner}px, transparent ${outer}px)`;
        revealRef.current.style.maskImage = mask;
        revealRef.current.style.webkitMaskImage = mask;
        if (t >= 1) {
          finishRevealNow(rev.color);
        }
      }

      // 5. Section 2 ("Inside") scroll progress, pin, flip & storm
      const insideEl = insideRef.current;
      const inFrontEl = inFrontRef.current;
      const shopEl = shopRef.current;
      const rangeEl = rangeRef.current;

      let p1 = 0;
      let p3 = 0;
      let q = 0;

      if (insideEl && inFrontEl) {
        const sec2Rect = insideEl.getBoundingClientRect();
        const kScale = isPhone
          ? Math.min(vw / 390, vh / 780)
          : Math.min(vw / 1440, vh / 900);
        insideEl.style.setProperty('--in-k', String(kScale));
        inFrontEl.style.setProperty('--in-k', String(kScale));

        const intersects = sec2Rect.bottom > 0 && sec2Rect.top < vh;
        const pinY =
          sec2Rect.top > 0
            ? sec2Rect.top
            : sec2Rect.bottom < vh
              ? sec2Rect.bottom - vh
              : 0;

        inFrontEl.style.visibility = intersects ? 'visible' : 'hidden';
        inFrontEl.style.transform = `translate3d(0, ${pinY}px, 0)`;

        const maxScroll2 = Math.max(1, sec2Rect.height - vh);
        const p = clamp(-sec2Rect.top / maxScroll2);
        const step = Math.floor(Math.min(p, 0.759) / 0.19);
        q = clamp((p - 0.76) / 0.24);
        p1 = clamp(1 - sec2Rect.top / vh);

        // Step change -> time-based flip tween
        if (step !== currentStepRef.current) {
          currentStepRef.current = step;
          setCurrentStep(step);
          const targetAngle = INSIDE_STEPS[step].angle;

          if (reducedRef.current) {
            flipAngleRef.current = targetAngle;
            flipTweenRef.current = null;
            setDisplayStep(step);
            setDisplayInsideRecipe(committedRecipeRef.current);
          } else {
            const halfTurns = clamp(
              Math.abs(targetAngle - flipAngleRef.current) / 180,
              0.4,
              2
            );
            const dur = halfTurns * 720;
            flipTweenRef.current = {
              from: flipAngleRef.current,
              to: targetAngle,
              start: now,
              duration: dur,
              swapAt: 0.38 * Math.min(dur, 720),
              swapped: false,
              targetStep: step,
            };
          }
        }

        // Advance flip tween
        const ft = flipTweenRef.current;
        if (ft) {
          const elapsed = now - ft.start;
          const t = clamp(elapsed / ft.duration);
          flipAngleRef.current = lerp(ft.from, ft.to, sineEaseInOut(t));
          if (!ft.swapped && elapsed >= ft.swapAt) {
            ft.swapped = true;
            const nextStep = ft.targetStep;
            const nextRec = committedRecipeRef.current;
            crossfadeInsideElements(
              [inHeadRef.current, inNumRef.current, inCapRef.current],
              () => {
                setDisplayStep(nextStep);
                setDisplayInsideRecipe(nextRec);
              }
            );
          }
          if (t >= 1) {
            flipAngleRef.current = ft.to;
            flipTweenRef.current = null;
          }
        }

        // Storm fade & dark backdrop
        const frontFade = 1 - clamp(4 * q);
        if (inFrontFrameRef.current) {
          inFrontFrameRef.current.style.opacity = String(frontFade);
        }
        if (inNumRef.current) {
          inNumRef.current.style.opacity = String(frontFade);
        }
        if (inDarkRef.current) {
          inDarkRef.current.style.opacity = String(clamp(3.5 * q) * 0.42);
        }

        // Storm 20 pieces
        const activeBit = RECIPES[committedRecipeRef.current].bitIndex;
        if (q <= 0 || q >= 1 || reducedRef.current) {
          for (let i = 0; i < stormRefs.current.length; i++) {
            const el = stormRefs.current[i];
            if (el) el.style.opacity = '0';
          }
        } else {
          const R = 0.55 * Math.hypot(vw, vh);
          const baseSize = 0.085 * Math.min(vw, vh);
          for (let i = 0; i < STORM_SPECS.length; i++) {
            const el = stormRefs.current[i];
            if (!el) continue;
            const sp = STORM_SPECS[i];
            const s = clamp((q - 0.45 * sp.phase) / 0.55);
            if (s <= 0 || s >= 1) {
              el.style.opacity = '0';
              continue;
            }
            const rad = (0.06 + Math.pow(s, 1.5) * 0.95) * R;
            const px = vw * 0.5 + Math.cos(sp.angle) * rad;
            const py = vh * 0.5 + Math.sin(sp.angle) * rad * 0.8;
            const sc = (0.2 + 1.7 * s) * sp.sizeFactor;
            const wPx = baseSize * sc;
            const box = BITS[sp.useRecipeBit ? activeBit : sp.fallbackBit];
            const hPx = wPx * (box.h / box.w);
            const rot = sp.spin * s;
            const op = Math.sin(Math.PI * s) * clamp(5 * q) * clamp(6 * (1 - q));

            el.style.width = `${wPx.toFixed(1)}px`;
            el.style.height = `${hPx.toFixed(1)}px`;
            el.style.transform = `translate3d(${(px - wPx * 0.5).toFixed(1)}px, ${(py - hPx * 0.5).toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`;
            el.style.opacity = op.toFixed(3);
          }
        }
      }

      if (shopEl) {
        const shopRect = shopEl.getBoundingClientRect();
        p3 = clamp((vh - shopRect.top) / (0.7 * vh));

        // On phones, first time p3 > 0 smoothly scroll shop cards to centre selected card
        if (p3 > 0 && isPhone && !phoneCardScrolledRef.current && cardGridRef.current) {
          phoneCardScrolledRef.current = true;
          const grid = cardGridRef.current;
          const cardEl = grid.children[committedRecipeRef.current] as HTMLElement | undefined;
          if (cardEl) {
            const targetLeft =
              cardEl.offsetLeft - (grid.clientWidth - cardEl.clientWidth) * 0.5;
            grid.scrollTo({
              left: Math.max(0, targetLeft),
              behavior: reducedRef.current ? 'auto' : 'smooth',
            });
          }
        }
      }

      // 6. Active nav section & theme
      const sections: Array<{ id: NavSectionId; el: HTMLElement | null }> = [
        { id: 'flavors', el: heroRef.current },
        { id: 'inside', el: insideRef.current },
        { id: 'shop', el: shopRef.current },
        { id: 'range', el: rangeRef.current },
      ];
      let nextNavSec: NavSectionId = 'flavors';
      for (const s of sections) {
        if (s.el && s.el.getBoundingClientRect().top <= vh * 0.35) {
          nextNavSec = s.id;
        }
      }
      if (nextNavSec !== prevNavSection) {
        prevNavSection = nextNavSec;
        setActiveSection(nextNavSec);
      }

      let nextTheme: NavTheme = 'default';
      if (rangeEl && rangeEl.getBoundingClientRect().top <= 47) {
        nextTheme = 'dark';
      } else if (shopEl && shopEl.getBoundingClientRect().top <= 47) {
        nextTheme = 'light';
      }
      if (nextTheme !== prevNavTheme) {
        prevNavTheme = nextTheme;
        setNavTheme(nextTheme);
      }

      // 7. Render 3D scene (pool + traveller)
      const woofleScene = sceneRef.current;
      if (woofleScene && woofleScene.textures.length) {
        const pos = posRef.current;
        const jT = Math.round(targetRef.current);
        const baseFloor = Math.floor(pos);
        const fadeOthers = 1 - clamp(1.6 * p1);
        const floatOn = !reducedRef.current;

        let poolIdx = 0;
        for (let j = baseFloor - 5; j <= baseFloor + 5; j++) {
          if (j === jT) continue;
          const slotInst = woofleScene.pool[poolIdx++];
          if (!slotInst) break;
          const k = j - pos;
          const st = evalArcSlot(k, cx, cy, u, xSpread, floatOn, now, j);
          st.op *= fadeOthers;
          const rIdx = ((j % 5) + 5) % 5;
          woofleScene.applyState(slotInst, rIdx, st, k);
        }
        while (poolIdx < woofleScene.pool.length) {
          const unused = woofleScene.pool[poolIdx++];
          unused.group.visible = false;
          unused.shadowMesh.visible = false;
        }

        // Traveller state A -> B -> C
        const stateA = evalArcSlot(jT - pos, cx, cy, u, xSpread, floatOn, now, jT);
        let travellerState = stateA;

        let stateB = stateA;
        if (inBarRef.current) {
          const barRect = inBarRef.current.getBoundingClientRect();
          const bobY = reducedRef.current ? 0 : Math.sin((now / 2600) * Math.PI * 2) * 6;
          const stormSpin = reducedRef.current ? 0 : 720 * q;
          stateB = {
            x: barRect.left + barRect.width * 0.5,
            y: barRect.top + barRect.height * 0.5 + bobY,
            h: barRect.height,
            rz: 14,
            ry: flipAngleRef.current + stormSpin,
            rx: 0,
            z: 0,
            op: 1,
            sx: 1,
            sy: 1,
            shadow: 1,
          };
        }

        if (p1 > 0) {
          travellerState = lerpPackState(travellerState, stateB, easeInOutSmooth(p1));
        }

        if (p3 > 0 && livePkRef.current) {
          const pkRect = livePkRef.current.getBoundingClientRect();
          const cardPackH = isPhone
            ? Math.min(pkRect.height, pkRect.width * BH)
            : pkRect.height;
          const wholeTurnRy = Math.round(stateB.ry / 360) * 360;
          const stateC: PackState = {
            x: pkRect.left + pkRect.width * 0.5,
            y: pkRect.top + pkRect.height * 0.5,
            h: cardPackH,
            rz: 0,
            ry: wholeTurnRy + liveCardTiltRef.current.tx * 14,
            rx: -liveCardTiltRef.current.ty * 14,
            z: 30,
            op: 1,
            sx: pokeScaleRef.current.sx,
            sy: pokeScaleRef.current.sy,
            shadow: 0.7,
          };
          travellerState = lerpPackState(travellerState, stateC, easeInOutSmooth(p3));
        }

        const travellerRecipe = ((jT % 5) + 5) % 5;
        woofleScene.applyState(
          woofleScene.traveller,
          travellerRecipe,
          travellerState,
          jT - pos
        );

        woofleScene.render();
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [commitRecipeChange, crossfadeInsideElements, finishRevealNow, goTo]);

  // Arc pointer drag & tap handlers
  const getHeroSlotPx = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const heroH = heroRef.current?.clientHeight || vh;
    const isPhone = vw < 820;
    const u = isPhone ? Math.min(vw / 560, heroH / 980) : Math.min(vw / 1440, vh / 900);
    return 245 * u * (isPhone ? 1.02 : 1);
  };

  const handlePointerDownArc = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const d = dragRef.current;
    d.pressed = true;
    d.dragging = false;
    d.pointerId = e.pointerId;
    d.startX = e.clientX;
    d.startPos = posRef.current;
    d.lastX = e.clientX;
    d.lastT = performance.now();
    d.vel = 0;
    lastInteractionRef.current = d.lastT;
  };

  const handlePointerMoveArc = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.pressed || e.pointerId !== d.pointerId) return;

    const dx = e.clientX - d.startX;
    const now = performance.now();

    if (!d.dragging && Math.abs(dx) > 6) {
      d.dragging = true;
      slideTweenRef.current = null;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      document.body.classList.add('dragging');
      setArcCursor('grabbing');
    }

    if (d.dragging) {
      const slotPx = Math.max(40, getHeroSlotPx());
      posRef.current = d.startPos - dx / slotPx;
      const dt = Math.max(1, now - d.lastT);
      const sampleV = -(e.clientX - d.lastX) / slotPx / dt;
      d.vel = lerp(d.vel, sampleV, 0.4);
      d.lastX = e.clientX;
      d.lastT = now;
      lastInteractionRef.current = now;
    }
  };

  const finishArcPointer = (e: React.PointerEvent<HTMLDivElement>, isCancel: boolean) => {
    const d = dragRef.current;
    if (!d.pressed || e.pointerId !== d.pointerId) return;
    d.pressed = false;
    document.body.classList.remove('dragging');
    setArcCursor('grab');

    if (d.dragging) {
      d.dragging = false;
      const pos = posRef.current;
      if (isCancel && Math.abs(pos - Math.round(pos)) < 0.02) {
        posRef.current = Math.round(pos);
        return;
      }
      const to = Math.round(pos + clamp(d.vel * 220, -2, 2));
      const dur = Math.max(380, 650 * Math.min(1, Math.abs(to - pos) + 0.35));
      goTo(to, dur);
      return;
    }

    if (!isCancel && sceneRef.current) {
      const hitOffset = sceneRef.current.hitTestHero(e.clientX, e.clientY);
      if (hitOffset !== null) {
        const slotDelta = Math.round(hitOffset);
        if (slotDelta !== 0) {
          goTo(targetRef.current + slotDelta);
        } else {
          lastInteractionRef.current = performance.now();
        }
      }
    }
  };

  const handleMouseMoveArc = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragRef.current.dragging) return;
    if (!sceneRef.current) return;
    const hit = sceneRef.current.hitTestHero(e.clientX, e.clientY);
    setArcCursor(hit !== null ? 'pointer' : 'grab');
  };

  // Navigate from Nav or Inside Step Icons
  const handleNavigate = (id: NavSectionId) => {
    wheelRef.current.active = false;
    const map: Record<NavSectionId, HTMLElement | null> = {
      flavors: heroRef.current,
      inside: insideRef.current,
      shop: shopRef.current,
      range: rangeRef.current,
    };
    const el = map[id];
    if (!el) return;
    el.scrollIntoView({ behavior: reducedRef.current ? 'auto' : 'smooth' });
  };

  const handleSelectInsideStep = (stepIndex: number) => {
    const el = insideRef.current;
    if (!el) return;
    wheelRef.current.active = false;
    const rect = el.getBoundingClientRect();
    const topAbs = window.scrollY + rect.top;
    const maxScroll = Math.max(1, rect.height - window.innerHeight);
    const pMid = stepIndex * 0.19 + 0.095;
    window.scrollTo({
      top: topAbs + pMid * maxScroll,
      behavior: reducedRef.current ? 'auto' : 'smooth',
    });
  };

  return (
    <>
      <canvas id="gl" ref={canvasRef} />

      <IntroOverlay
        reducedMotion={reducedMotion}
        onEnterHero={handleEnterHero}
      />

      <Navbar
        entered={entered}
        activeSection={activeSection}
        theme={navTheme}
        cartCount={cartCount}
        basketRef={basketRef}
        onNavigate={handleNavigate}
      />

      <main>
        <HeroSection
          entered={entered}
          activeRecipeIndex={activeRecipeIndex}
          swapToken={swapToken}
          swapDirection={swapDirection}
          autoplay={autoplay}
          reducedMotion={reducedMotion}
          onToggleAutoplay={() => {
            lastInteractionRef.current = performance.now();
            setAutoplay((a) => !a);
          }}
          onNext={handleNext}
          onPrev={handlePrev}
          onPointerDownArc={handlePointerDownArc}
          onPointerMoveArc={handlePointerMoveArc}
          onPointerUpArc={(e) => finishArcPointer(e, false)}
          onPointerCancelArc={(e) => finishArcPointer(e, true)}
          onMouseMoveArc={handleMouseMoveArc}
          arcCursor={arcCursor}
          sectionRef={heroRef}
          revealRef={revealRef}
        />

        <InsideSection
          activeRecipeIndex={activeRecipeIndex}
          currentStep={currentStep}
          sectionRef={insideRef}
          inBarRef={inBarRef}
          inFrontRef={inFrontRef}
          darkRef={inDarkRef}
          numRef={inNumRef}
          frontFrameRef={inFrontFrameRef}
          headRef={inHeadRef}
          capRef={inCapRef}
          stormRefs={stormRefs}
          displayStep={displayStep}
          displayRecipeIndex={displayInsideRecipe}
          onSelectStep={handleSelectInsideStep}
        />

        <ShopSection
          activeRecipeIndex={activeRecipeIndex}
          reducedMotion={reducedMotion}
          basketRef={basketRef}
          sectionRef={shopRef}
          cardGridRef={cardGridRef}
          livePkRef={livePkRef}
          onPokeLiveCard={(sx, sy) => {
            pokeScaleRef.current = { sx, sy };
          }}
          onLiveCardTilt={(tx, ty) => {
            liveCardTiltRef.current = { tx, ty };
          }}
          onAddToCart={(n) => setCartCount((c) => c + n)}
        />

        <BuilderSection
          activeRecipeIndex={activeRecipeIndex}
          reducedMotion={reducedMotion}
          basketRef={basketRef}
          sectionRef={rangeRef}
          onAddToCart={(n) => setCartCount((c) => c + n)}
        />
      </main>
    </>
  );
}
