'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PACK_PAD, RECIPES } from '@/data/recipes';
import { flyToCart, getSpriteStyle, hexToRgba } from '@/lib/sprite';

interface BuilderSectionProps {
  activeRecipeIndex: number;
  reducedMotion: boolean;
  basketRef: React.RefObject<HTMLButtonElement | null>;
  sectionRef: React.RefObject<HTMLElement | null>;
  onAddToCart: (count: number) => void;
}

export default function BuilderSection({
  activeRecipeIndex,
  reducedMotion,
  basketRef,
  sectionRef,
  onAddToCart,
}: BuilderSectionProps) {
  const [slots, setSlots] = useState<Array<number | null>>([null, null, null]);
  const [revealed, setRevealed] = useState(false);
  const [glowColor, setGlowColor] = useState<string>(hexToRgba('#ee9e5c', 0.72));
  const [pulseKey, setPulseKey] = useState(0);
  const [buyState, setBuyState] = useState<'idle' | 'added'>('idle');

  const touchedRef = useRef(false);
  const autoFilledRef = useRef(false);
  const slotPackRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);

  // Line reveal + auto-fill 3 slots the first time 30% in view
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const timers: number[] = [];

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.3) {
            setRevealed(true);
            if (!touchedRef.current && !autoFilledRef.current) {
              autoFilledRef.current = true;
              const base = activeRecipeIndex;
              const picks = [base, (base + 1) % 5, (base + 2) % 5];

              if (reducedMotion) {
                setSlots(picks);
                setGlowColor(hexToRgba(RECIPES[picks[2]].color, 0.72));
              } else {
                const delays = [250, 410, 570];
                picks.forEach((recipeId, slotIdx) => {
                  const t = window.setTimeout(() => {
                    if (touchedRef.current) return;
                    setSlots((prev) => {
                      const next = [...prev];
                      next[slotIdx] = recipeId;
                      return next;
                    });
                    setGlowColor(hexToRgba(RECIPES[recipeId].color, 0.72));
                    setPulseKey((k) => k + 1);
                  }, delays[slotIdx]);
                  timers.push(t);
                });
              }
            }
            observer.disconnect();
          }
        }
      },
      { threshold: [0.3] }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [activeRecipeIndex, reducedMotion, sectionRef]);

  const handleRemoveSlot = (slotIdx: number) => {
    touchedRef.current = true;
    setSlots((prev) => {
      const next = [...prev];
      next[slotIdx] = null;
      return next;
    });
    setPulseKey((k) => k + 1);
  };

  const handleAddThumbnail = (recipeId: number) => {
    touchedRef.current = true;
    setSlots((prev) => {
      const emptyIdx = prev.indexOf(null);
      if (emptyIdx === -1) return prev;
      const next = [...prev];
      next[emptyIdx] = recipeId;
      setGlowColor(hexToRgba(RECIPES[recipeId].color, 0.72));
      setPulseKey((k) => k + 1);
      return next;
    });
  };

  const filledCount = slots.filter((s) => s !== null).length;
  const remaining = 3 - filledCount;
  const isFull = remaining === 0;

  const handleBuy = () => {
    if (!isFull || buyState === 'added') return;
    touchedRef.current = true;

    const sources: Array<{ rect: DOMRect; box: typeof RECIPES[number]['box']; pad: number }> = [];
    slots.forEach((recipeId, idx) => {
      if (recipeId === null) return;
      const el = slotPackRefs.current[idx];
      if (!el) return;
      sources.push({
        rect: el.getBoundingClientRect(),
        box: RECIPES[recipeId].box,
        pad: PACK_PAD,
      });
    });

    flyToCart(
      sources,
      basketRef.current,
      reducedMotion,
      () => {},
      () => {
        onAddToCart(1);
      }
    );

    window.setTimeout(() => {
      setSlots([null, null, null]);
      setBuyState('added');
      setPulseKey((k) => k + 1);
      window.setTimeout(() => {
        setBuyState('idle');
      }, 1600);
    }, 60);
  };

  return (
    <section
      id="range"
      ref={sectionRef}
      className={revealed ? 'revealed' : undefined}
    >
      <div className="rg-inner">
        <h2 className="rg-head disp">
          <span className="line-mask">
            <span className="line-inner">BUILD YOUR</span>
          </span>
          <span className="line-mask">
            <span className="line-inner">
              <span className="rg-three">3</span> PACK &amp;
            </span>
          </span>
          <span className="line-mask">
            <span className="line-inner">SAVE $1.49</span>
          </span>
        </h2>

        <div className="rg-thumbs">
          {RECIPES.map((recipe) => {
            const sp = getSpriteStyle(recipe.box, PACK_PAD);
            const count = slots.filter((s) => s === recipe.id).length;

            return (
              <button
                key={recipe.id}
                type="button"
                className="rg-thumb"
                aria-label={`Add ${recipe.name} to 3-pack`}
                onClick={() => handleAddThumbnail(recipe.id)}
              >
                <span
                  className="rg-thumb-box"
                  style={{ background: recipe.color }}
                >
                  <span
                    className="rg-thumb-pk spr"
                    style={{
                      backgroundSize: sp.backgroundSize,
                      backgroundPosition: sp.backgroundPosition,
                    }}
                  />
                </span>
                <span className="rg-thumb-name">{recipe.name}</span>
                <span className={`rg-thumb-ring${count > 0 ? ' on' : ''}`}>
                  {count === 1 ? '✓' : count > 1 ? count : ''}
                </span>
              </button>
            );
          })}
        </div>

        <button
          id="buy"
          type="button"
          className={buyState === 'added' ? 'added' : undefined}
          disabled={!isFull && buyState !== 'added'}
          onClick={handleBuy}
        >
          <span>
            {buyState === 'added'
              ? 'Added to cart'
              : isFull
                ? 'Add to cart'
                : `Pick ${remaining} more`}
          </span>
          {buyState !== 'added' && <span className="buy-price">$7.48</span>}
        </button>
      </div>

      <div
        key={pulseKey}
        className={`rg-glow${pulseKey > 0 && !reducedMotion ? ' pulse' : ''}`}
        style={{ '--g': glowColor } as React.CSSProperties}
      >
        {slots.map((recipeId, idx) => {
          const filled = recipeId !== null;
          const recipe = filled ? RECIPES[recipeId] : null;
          const sp = recipe ? getSpriteStyle(recipe.box, PACK_PAD) : null;

          return (
            <div key={idx} className={`rg-slot s${idx}${filled ? ' filled' : ''}`}>
              {recipe && sp && (
                <div
                  ref={(el) => {
                    slotPackRefs.current[idx] = el;
                  }}
                  className="rg-slot-pack spr"
                  style={{
                    backgroundSize: sp.backgroundSize,
                    backgroundPosition: sp.backgroundPosition,
                  }}
                />
              )}
              {filled ? (
                <button
                  type="button"
                  className="rg-slot-x"
                  aria-label={`Remove ${recipe?.name ?? ''} from slot ${idx + 1}`}
                  onClick={() => handleRemoveSlot(idx)}
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M3 3l8 8M11 3l-8 8" />
                  </svg>
                </button>
              ) : (
                <span className="rg-slot-x" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M3 3l8 8M11 3l-8 8" />
                  </svg>
                </span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
