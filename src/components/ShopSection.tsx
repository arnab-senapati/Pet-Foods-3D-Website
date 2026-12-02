'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PACK_PAD, RECIPES } from '@/data/recipes';
import { flyToCart, getSpriteStyle } from '@/lib/sprite';

interface ShopSectionProps {
  activeRecipeIndex: number;
  reducedMotion: boolean;
  basketRef: React.RefObject<HTMLButtonElement | null>;
  sectionRef: React.RefObject<HTMLElement | null>;
  cardGridRef: React.RefObject<HTMLDivElement | null>;
  livePkRef: React.MutableRefObject<HTMLDivElement | null>;
  onPokeLiveCard: (sx: number, sy: number) => void;
  onLiveCardTilt: (tx: number, ty: number) => void;
  onAddToCart: (count: number) => void;
}

export default function ShopSection({
  activeRecipeIndex,
  reducedMotion,
  basketRef,
  sectionRef,
  cardGridRef,
  livePkRef,
  onPokeLiveCard,
  onLiveCardTilt,
  onAddToCart,
}: ShopSectionProps) {
  const [revealed, setRevealed] = useState(false);
  const pkRefs = useRef<Array<HTMLDivElement | null>>([]);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const isFinePointerRef = useRef(true);

  useEffect(() => {
    isFinePointerRef.current = window.matchMedia('(pointer: fine)').matches;
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (reducedMotion) {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.18) {
            setRevealed(true);
            observer.disconnect();
          }
        }
      },
      { threshold: [0.18] }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion, sectionRef]);

  const handleCardPointerMove = (idx: number, e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !isFinePointerRef.current || e.pointerType !== 'mouse') return;
    const card = cardRefs.current[idx];
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    card.classList.add('tilting');
    card.style.transform = `translateY(-8px) rotateX(${(-y * 12).toFixed(2)}deg) rotateY(${(x * 12).toFixed(2)}deg)`;
    if (idx === activeRecipeIndex) {
      onLiveCardTilt(x, y);
    }
  };

  const handleCardPointerLeave = (idx: number) => {
    const card = cardRefs.current[idx];
    if (!card) return;
    card.classList.remove('tilting');
    card.style.transform = '';
    if (idx === activeRecipeIndex) {
      onLiveCardTilt(0, 0);
    }
  };

  const handleCardPointerDown = (idx: number, e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('.add')) return;
    const card = cardRefs.current[idx];
    if (!card || reducedMotion) return;
    card.style.transform = 'scale(0.97)';
  };

  const handleCardPointerUp = (idx: number, e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('.add')) return;
    const card = cardRefs.current[idx];
    if (card) {
      if (isFinePointerRef.current && e.pointerType === 'mouse') {
        handleCardPointerMove(idx, e);
      } else {
        card.style.transform = '';
      }
    }
    triggerPoke(idx);
  };

  const triggerPoke = (idx: number) => {
    if (reducedMotion) return;
    if (idx === activeRecipeIndex) {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / 500);
        let sx = 1;
        let sy = 1;
        if (t < 0.3) {
          const p = t / 0.3;
          sx = 1 + 0.06 * p;
          sy = 1 - 0.07 * p;
        } else if (t < 0.6) {
          const p = (t - 0.3) / 0.3;
          sx = 1.06 + (0.97 - 1.06) * p;
          sy = 0.93 + (1.04 - 0.93) * p;
        } else {
          const p = (t - 0.6) / 0.4;
          sx = 0.97 + (1 - 0.97) * p;
          sy = 1.04 + (1 - 1.04) * p;
        }
        onPokeLiveCard(sx, sy);
        if (t < 1) requestAnimationFrame(tick);
        else onPokeLiveCard(1, 1);
      };
      requestAnimationFrame(tick);
      return;
    }

    const pk = pkRefs.current[idx];
    if (!pk) return;
    pk.animate(
      [
        { transform: 'translateX(-50%) translateZ(30px) scale(1, 1)', offset: 0 },
        { transform: 'translateX(-50%) translateZ(30px) scale(1.06, 0.93)', offset: 0.3 },
        { transform: 'translateX(-50%) translateZ(30px) scale(0.97, 1.04)', offset: 0.6 },
        { transform: 'translateX(-50%) translateZ(30px) scale(1, 1)', offset: 1 },
      ],
      { duration: 500, easing: 'ease-out' }
    );
  };

  const handleAddClick = (idx: number, e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const pk = pkRefs.current[idx];
    const recipe = RECIPES[idx];
    if (!pk) {
      onAddToCart(1);
      return;
    }
    const rect = pk.getBoundingClientRect();
    flyToCart(
      [{ rect, box: recipe.box, pad: PACK_PAD }],
      basketRef.current,
      reducedMotion,
      () => {},
      () => {
        onAddToCart(1);
      }
    );
  };

  return (
    <section
      id="shop"
      ref={sectionRef}
      className={revealed ? 'revealed' : undefined}
    >
      <h2 className="sh-head disp">
        <span className="line-mask">
          <span className="line-inner">GRAB</span>
        </span>
        <span className="line-mask">
          <span className="line-inner">A POUCH</span>
        </span>
      </h2>

      <p className="sh-cap">
        Five recipes. Baked in
        <br />
        small batches. Pick their
        <br />
        favourite (or try them all).
      </p>

      <div className="sh-grid" ref={cardGridRef}>
        {RECIPES.map((recipe, idx) => {
          const sp = getSpriteStyle(recipe.box, PACK_PAD);
          const firstSpace = recipe.name.indexOf(' ');
          const line1 = firstSpace === -1 ? recipe.name : recipe.name.slice(0, firstSpace);
          const line2 = firstSpace === -1 ? '' : recipe.name.slice(firstSpace + 1);
          const isLive = idx === activeRecipeIndex;

          return (
            <div
              key={recipe.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              className={`card${isLive ? ' live' : ''}`}
              style={{
                background: recipe.color,
                transitionDelay: revealed ? `${idx * 80}ms` : '0ms',
              }}
              onPointerMove={(e) => handleCardPointerMove(idx, e)}
              onPointerLeave={() => handleCardPointerLeave(idx)}
              onPointerDown={(e) => handleCardPointerDown(idx, e)}
              onPointerUp={(e) => handleCardPointerUp(idx, e)}
            >
              <h3 className="card-name disp">
                {line1}
                {line2 ? (
                  <>
                    <br />
                    {line2}
                  </>
                ) : null}
              </h3>

              <div
                ref={(el) => {
                  pkRefs.current[idx] = el;
                  if (isLive) livePkRef.current = el;
                }}
                className="pk spr"
                style={{
                  backgroundSize: sp.backgroundSize,
                  backgroundPosition: sp.backgroundPosition,
                }}
              />

              <button
                type="button"
                className="add"
                aria-label={`Add a pouch of ${recipe.name} to the cart`}
                onClick={(e) => handleAddClick(idx, e)}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M8 3v10M3 8h10" />
                </svg>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
