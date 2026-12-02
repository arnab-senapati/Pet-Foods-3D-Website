'use client';

import React, { useMemo } from 'react';
import { BITS, INSIDE_STEPS, RECIPES } from '@/data/recipes';
import { mulberry32 } from '@/lib/easing';
import { getSpriteStyle } from '@/lib/sprite';

interface StormPieceSpec {
  id: number;
  angle: number;
  phase: number;
  spin: number;
  sizeFactor: number;
  useRecipeBit: boolean;
  fallbackBit: number;
}

interface InsideSectionProps {
  activeRecipeIndex: number;
  currentStep: number;
  sectionRef: React.RefObject<HTMLElement | null>;
  inBarRef: React.RefObject<HTMLDivElement | null>;
  inFrontRef: React.RefObject<HTMLDivElement | null>;
  darkRef: React.RefObject<HTMLDivElement | null>;
  numRef: React.RefObject<HTMLDivElement | null>;
  frontFrameRef: React.RefObject<HTMLDivElement | null>;
  headRef: React.RefObject<HTMLHeadingElement | null>;
  capRef: React.RefObject<HTMLParagraphElement | null>;
  stormRefs: React.MutableRefObject<Array<HTMLDivElement | null>>;
  displayStep: number;
  displayRecipeIndex: number;
  onSelectStep: (stepIndex: number) => void;
}

function StepIcon({ index }: { index: number }) {
  if (index === 0) {
    // Leaf
    return (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M19 5c-6.5 0-12 3.8-13.5 10.5-.4 1.7.8 3.2 2.5 2.9C14.7 17 19 11.5 19 5z" />
        <path d="M5 19c2.5-3 6-6 10-8" />
      </svg>
    );
  }
  if (index === 1) {
    // Four grains / wheat kernels
    return (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <ellipse cx="9" cy="8.5" rx="2.4" ry="3.8" transform="rotate(-25 9 8.5)" />
        <ellipse cx="15" cy="8.5" rx="2.4" ry="3.8" transform="rotate(25 15 8.5)" />
        <ellipse cx="9" cy="15.5" rx="2.4" ry="3.8" transform="rotate(25 9 15.5)" />
        <ellipse cx="15" cy="15.5" rx="2.4" ry="3.8" transform="rotate(-25 15 15.5)" />
      </svg>
    );
  }
  if (index === 2) {
    // Heart
    return (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 20s-7-4.6-8.6-9.2C2.3 7.6 4.4 4.8 7.5 4.8c1.9 0 3.5 1 4.5 2.5 1-1.5 2.6-2.5 4.5-2.5 3.1 0 5.2 2.8 4.1 6C19 15.4 12 20 12 20z" />
      </svg>
    );
  }
  // Bolt
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 3L5 14h6l-1 7 9-11h-6l0-7z" />
    </svg>
  );
}

export const STORM_SPECS: StormPieceSpec[] = (() => {
  const rand = mulberry32(90210);
  const items: StormPieceSpec[] = [];
  for (let i = 0; i < 20; i++) {
    items.push({
      id: i,
      angle: rand() * Math.PI * 2,
      phase: i / 20 + rand() * 0.03,
      spin: (rand() < 0.5 ? -1 : 1) * (180 + rand() * 180),
      sizeFactor: 0.7 + rand() * 0.7,
      useRecipeBit: rand() < 0.7,
      fallbackBit: Math.floor(rand() * 5),
    });
  }
  return items;
})();

export default function InsideSection({
  activeRecipeIndex,
  currentStep,
  sectionRef,
  inBarRef,
  inFrontRef,
  darkRef,
  numRef,
  frontFrameRef,
  headRef,
  capRef,
  stormRefs,
  displayStep,
  displayRecipeIndex,
  onSelectStep,
}: InsideSectionProps) {
  const stepDef = INSIDE_STEPS[displayStep] ?? INSIDE_STEPS[0];
  const recipe = RECIPES[displayRecipeIndex];
  const activeRecipe = RECIPES[activeRecipeIndex];

  const headLines = useMemo(() => {
    if (displayStep === 3) {
      return recipe.name.toUpperCase().split(' ');
    }
    return stepDef.headlineLines ?? [];
  }, [displayStep, recipe.name, stepDef.headlineLines]);

  return (
    <>
      <section id="inside" ref={sectionRef}>
        <div className="pin">
          <div className="in-dark" ref={darkRef} aria-hidden="true" />
          <div className="in-frame">
            <div className="in-num disp" ref={numRef} aria-hidden="true">
              {stepDef.num}
            </div>
            <div id="inBar" ref={inBarRef} aria-hidden="true" />
          </div>
        </div>
      </section>

      <div id="inFront" ref={inFrontRef}>
        <div className="in-frame" ref={frontFrameRef}>
          <h2 className="in-head disp" ref={headRef}>
            {headLines.map((line, i) => (
              <React.Fragment key={i}>
                <span
                  style={
                    displayStep === 3 && line.length > 9
                      ? { fontSize: '0.72em', display: 'inline-block' }
                      : undefined
                  }
                >
                  {line}
                </span>
                {i < headLines.length - 1 ? <br /> : null}
              </React.Fragment>
            ))}
          </h2>

          <div className="in-icons" role="tablist" aria-label="Inside steps">
            {INSIDE_STEPS.map((st, idx) => (
              <button
                key={st.num}
                type="button"
                className={`in-icon-btn${currentStep === idx ? ' active' : ''}`}
                aria-label={st.ariaLabel}
                aria-pressed={currentStep === idx}
                onClick={() => onSelectStep(idx)}
              >
                <StepIcon index={idx} />
              </button>
            ))}
          </div>

          <p className="in-cap" ref={capRef}>
            {stepDef.captionLines.map((line, i) => (
              <React.Fragment key={i}>
                {line}
                {i < stepDef.captionLines.length - 1 ? <br /> : null}
              </React.Fragment>
            ))}
          </p>
        </div>

        <div className="storm-layer" aria-hidden="true">
          {STORM_SPECS.map((spSpec, i) => {
            const bitIdx = spSpec.useRecipeBit ? activeRecipe.bitIndex : spSpec.fallbackBit;
            const box = BITS[bitIdx];
            const sp = getSpriteStyle(box, 0);
            return (
              <div
                key={spSpec.id}
                ref={(el) => {
                  stormRefs.current[i] = el;
                }}
                className="storm-piece spr"
                style={{
                  backgroundSize: sp.backgroundSize,
                  backgroundPosition: sp.backgroundPosition,
                }}
              />
            );
          })}
        </div>
      </div>
    </>
  );
}
