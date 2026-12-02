'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BITS, HERO_BITS, RECIPES } from '@/data/recipes';
import { getSpriteStyle } from '@/lib/sprite';

interface HeroSectionProps {
  entered: boolean;
  activeRecipeIndex: number;
  swapToken: number;
  swapDirection: 1 | -1;
  autoplay: boolean;
  reducedMotion: boolean;
  onToggleAutoplay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onPointerDownArc: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMoveArc: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUpArc: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerCancelArc: (e: React.PointerEvent<HTMLDivElement>) => void;
  onMouseMoveArc: (e: React.MouseEvent<HTMLDivElement>) => void;
  arcCursor: string;
  sectionRef: React.RefObject<HTMLElement | null>;
  revealRef: React.RefObject<HTMLDivElement | null>;
}

function measureTitleSize(name: string, vw: number, vh: number): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.font = '400 100px "Archivo Black", sans-serif';
  const upper = name.toUpperCase();

  if (vw < 820) {
    const words = upper.split(/\s+/);
    let maxW = 1;
    for (const w of words) {
      maxW = Math.max(maxW, ctx.measureText(w).width);
    }
    const basePx = Math.min(64, Math.max(40, vw * 0.125));
    const fitPx = ((vw - 36) * 100) / maxW;
    return `${Math.min(basePx, fitPx).toFixed(2)}px`;
  }

  const u = Math.min(vw / 1440, vh / 900);
  const fullW = Math.max(1, ctx.measureText(upper).width);
  const px = Math.min(96 * u, (760 * u * 100) / fullW);
  return `${px.toFixed(2)}px`;
}

export default function HeroSection({
  entered,
  activeRecipeIndex,
  swapToken,
  swapDirection,
  autoplay,
  reducedMotion,
  onToggleAutoplay,
  onNext,
  onPrev,
  onPointerDownArc,
  onPointerMoveArc,
  onPointerUpArc,
  onPointerCancelArc,
  onMouseMoveArc,
  arcCursor,
  sectionRef,
  revealRef,
}: HeroSectionProps) {
  const [displayIndex, setDisplayIndex] = useState(activeRecipeIndex);
  const [counterText, setCounterText] = useState(`0${activeRecipeIndex + 1}`);
  const [titleFontSize, setTitleFontSize] = useState<string>('');
  const [fontsLoadedTick, setFontsLoadedTick] = useState(0);

  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const countRef = useRef<HTMLDivElement | null>(null);
  const bitWrapsRef = useRef<Array<HTMLDivElement | null>>([]);
  const [viewport, setViewport] = useState({ vw: 1440, vh: 900, heroH: 900 });

  // Measure viewport & hero height for bits and title sizing
  useEffect(() => {
    const update = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const heroH = sectionRef.current?.clientHeight || vh;
      setViewport({ vw, vh, heroH });
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [sectionRef]);

  useEffect(() => {
    let alive = true;
    document.fonts?.load('400 100px "Archivo Black"').then(() => {
      if (alive) setFontsLoadedTick((t) => t + 1);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Recompute title size on recipe swap start, resize, and font load
  useEffect(() => {
    const size = measureTitleSize(
      RECIPES[activeRecipeIndex].name,
      viewport.vw,
      viewport.vh
    );
    if (size) setTitleFontSize(size);
  }, [activeRecipeIndex, viewport.vw, viewport.vh, fontsLoadedTick]);

  // Title letter-rise + Counter soft crossfade on swapToken
  const prevSwapRef = useRef(swapToken);
  useEffect(() => {
    if (swapToken === prevSwapRef.current) return;
    prevSwapRef.current = swapToken;

    const nextIdx = activeRecipeIndex;
    if (reducedMotion) {
      setDisplayIndex(nextIdx);
      setCounterText(`0${nextIdx + 1}`);
      return;
    }

    const dir = swapDirection;
    const titleEl = titleRef.current;
    const countEl = countRef.current;

    // Outgoing letters
    if (titleEl) {
      const chars = Array.from(titleEl.querySelectorAll<HTMLElement>('.title-char'));
      chars.forEach((ch, idx) => {
        ch.animate(
          [
            { transform: 'translateY(0%)', opacity: 1 },
            { transform: `translateY(${dir > 0 ? '-110%' : '110%'})`, opacity: 0 },
          ],
          {
            duration: 300,
            delay: idx * 11,
            easing: 'cubic-bezier(.45,0,.75,.3)',
            fill: 'forwards',
          }
        );
      });
    }

    // Outgoing counter
    if (countEl) {
      countEl.animate(
        [
          { translate: '0 0', opacity: 1 },
          { translate: '0 -10px', opacity: 0 },
        ],
        {
          duration: 220,
          easing: 'cubic-bezier(.5,0,.75,0)',
          fill: 'forwards',
        }
      );
    }

    const countSwapTimer = window.setTimeout(() => {
      setCounterText(`0${nextIdx + 1}`);
      if (countEl) {
        countEl.animate(
          [
            { translate: '0 14px', opacity: 0 },
            { translate: '0 0', opacity: 1 },
          ],
          {
            duration: 380,
            easing: 'cubic-bezier(.22,1,.36,1)',
            fill: 'forwards',
          }
        );
      }
    }, 60);

    const titleSwapTimer = window.setTimeout(() => {
      setDisplayIndex(nextIdx);
      requestAnimationFrame(() => {
        if (!titleRef.current) return;
        const newChars = Array.from(
          titleRef.current.querySelectorAll<HTMLElement>('.title-char')
        );
        newChars.forEach((ch, idx) => {
          ch.animate(
            [
              { transform: `translateY(${dir > 0 ? '110%' : '-110%'})`, opacity: 0 },
              { transform: 'translateY(0%)', opacity: 1 },
            ],
            {
              duration: 620,
              delay: 120 + idx * 22,
              easing: 'cubic-bezier(.22,1,.36,1)',
              fill: 'both',
            }
          );
        });
      });
    }, 180);

    return () => {
      window.clearTimeout(countSwapTimer);
      window.clearTimeout(titleSwapTimer);
    };
  }, [swapToken, activeRecipeIndex, swapDirection, reducedMotion]);

  // Entrance & infinite drift for floating bits
  useEffect(() => {
    if (!entered || reducedMotion) return;
    const anims: Animation[] = [];

    bitWrapsRef.current.forEach((el, i) => {
      if (!el) return;
      const fadeAnim = el.animate(
        [
          { opacity: 0 },
          { opacity: 0.6 },
        ],
        {
          duration: 900,
          delay: 300 + 90 * i,
          easing: 'ease-out',
          fill: 'forwards',
        }
      );
      anims.push(fadeAnim);

      const dx = (i % 2 === 0 ? 1 : -1) * (12 + (i % 3));
      const dy = -(22 + 3 * i);
      const rot = (i % 2 === 0 ? 1 : -1) * (10 + (i % 3));

      const driftAnim = el.animate(
        [
          { transform: 'translate(0px, 0px) rotate(0deg)' },
          { transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)` },
          { transform: 'translate(0px, 0px) rotate(0deg)' },
        ],
        {
          duration: 7000 + 900 * i,
          delay: 300 + 90 * i,
          easing: 'ease-in-out',
          iterations: Infinity,
          composite: 'add',
        }
      );
      anims.push(driftAnim);
    });

    return () => {
      anims.forEach((a) => a.cancel());
    };
  }, [entered, reducedMotion]);

  // Keyboard navigation while hero is >= 50% in view
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const sec = sectionRef.current;
      if (!sec) return;
      const rect = sec.getBoundingClientRect();
      const visible = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
      if (visible < rect.height * 0.5) return;
      if (e.key === 'ArrowRight') onNext();
      else onPrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onNext, onPrev, sectionRef]);

  const titleWords = useMemo(() => {
    return RECIPES[displayIndex].name.toUpperCase().split(' ');
  }, [displayIndex]);

  const isPhone = viewport.vw < 820;
  const heroU = isPhone
    ? Math.min(viewport.vw / 560, viewport.heroH / 980)
    : Math.min(viewport.vw / 1440, viewport.vh / 900);

  return (
    <section
      id="flavors"
      ref={sectionRef}
      className={entered ? 'entered' : undefined}
    >
      <div className="reveal" ref={revealRef} aria-hidden="true" />
      <div className="rings" aria-hidden="true" />

      <div className="bits" aria-hidden="true">
        {HERO_BITS.map((spec, i) => {
          const box = BITS[spec.bit];
          const sp = getSpriteStyle(box, 0);
          const w = spec.size * heroU * (isPhone ? 1.3 : 1);
          const h = w * (box.h / box.w);
          const hidePhone = spec.bit === 1 || spec.bit === 3 || spec.bit === 4;

          return (
            <div
              key={i}
              ref={(el) => {
                bitWrapsRef.current[i] = el;
              }}
              className={`hero-bit-wrap${hidePhone ? ' hero-bit-hide-phone' : ''}`}
              style={{
                left: `${spec.x * 100}%`,
                top: `${spec.y * 100}%`,
                width: `${w}px`,
                height: `${h}px`,
                transform: `translate(-50%, -50%) rotate(${spec.rot}deg)`,
              }}
            >
              <div
                className="hero-bit spr"
                style={{
                  backgroundSize: sp.backgroundSize,
                  backgroundPosition: sp.backgroundPosition,
                }}
              />
            </div>
          );
        })}
      </div>

      <div
        className="arc"
        style={{ cursor: arcCursor }}
        onPointerDown={onPointerDownArc}
        onPointerMove={onPointerMoveArc}
        onPointerUp={onPointerUpArc}
        onPointerCancel={onPointerCancelArc}
        onMouseMove={onMouseMoveArc}
      />

      <button
        id="play"
        type="button"
        aria-label="Next recipe"
        onClick={onNext}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="#1d1a22" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12h14" />
          <path d="M13 6l6 6-6 6" />
        </svg>
      </button>

      <h1
        id="title"
        ref={titleRef}
        className="disp"
        aria-live="polite"
        style={titleFontSize ? { fontSize: titleFontSize } : undefined}
      >
        {titleWords.map((word, wi) => (
          <React.Fragment key={`${displayIndex}-${wi}`}>
            <span className="title-word">
              {Array.from(word).map((ch, ci) => (
                <span key={ci} className="title-char">
                  {ch}
                </span>
              ))}
            </span>
            {wi < titleWords.length - 1 ? ' ' : null}
          </React.Fragment>
        ))}
      </h1>

      <div id="count" ref={countRef} className="disp" aria-hidden="true">
        {counterText}
      </div>

      <button
        id="auto"
        type="button"
        aria-pressed={autoplay}
        onClick={onToggleAutoplay}
      >
        <span className="auto-ring" aria-hidden="true">
          {autoplay ? (
            <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor">
              <rect x="2.2" y="2" width="2.4" height="8" rx="1" />
              <rect x="7.4" y="2" width="2.4" height="8" rx="1" />
            </svg>
          ) : (
            <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor">
              <path d="M3 2.2l7 3.8-7 3.8z" />
            </svg>
          )}
        </span>
        <span className="auto-label">AUTOPLAY</span>
      </button>
    </section>
  );
}
