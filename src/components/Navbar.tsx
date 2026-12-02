'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

export type NavSectionId = 'flavors' | 'inside' | 'shop' | 'range';
export type NavTheme = 'default' | 'light' | 'dark';

interface NavbarProps {
  entered: boolean;
  activeSection: NavSectionId;
  theme: NavTheme;
  cartCount: number;
  basketRef: React.RefObject<HTMLButtonElement | null>;
  onNavigate: (id: NavSectionId) => void;
}

const NAV_ITEMS: Array<{ id: NavSectionId; label: string }> = [
  { id: 'flavors', label: 'Recipes' },
  { id: 'inside', label: 'Inside' },
  { id: 'shop', label: 'Shop' },
  { id: 'range', label: 'Range' },
];

export default function Navbar({
  entered,
  activeSection,
  theme,
  cartCount,
  basketRef,
  onNavigate,
}: NavbarProps) {
  const pillRef = useRef<HTMLDivElement | null>(null);
  const linkRefs = useRef<Record<NavSectionId, HTMLButtonElement | null>>({
    flavors: null,
    inside: null,
    shop: null,
    range: null,
  });
  const [hlStyle, setHlStyle] = useState<{ left: number; width: number }>({ left: 0, width: 0 });
  const [settled, setSettled] = useState(false);
  const [badgePop, setBadgePop] = useState(false);
  const prevCountRef = useRef(cartCount);

  useEffect(() => {
    if (!entered) return;
    const t = window.setTimeout(() => setSettled(true), 920);
    return () => window.clearTimeout(t);
  }, [entered]);

  useEffect(() => {
    if (cartCount > prevCountRef.current) {
      setBadgePop(false);
      requestAnimationFrame(() => setBadgePop(true));
      const t = window.setTimeout(() => setBadgePop(false), 380);
      prevCountRef.current = cartCount;
      return () => window.clearTimeout(t);
    }
    prevCountRef.current = cartCount;
  }, [cartCount]);

  const updateHighlight = () => {
    const activeEl = linkRefs.current[activeSection];
    if (!activeEl) return;
    setHlStyle({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
    });
  };

  useLayoutEffect(() => {
    updateHighlight();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection, entered]);

  useEffect(() => {
    window.addEventListener('resize', updateHighlight);
    return () => window.removeEventListener('resize', updateHighlight);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  const navClasses = [
    entered ? 'entered' : '',
    settled ? 'settled' : '',
    theme === 'light' ? 'light' : theme === 'dark' ? 'dark' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <nav id="nav" className={navClasses} aria-label="Primary navigation">
      <a
        href="#flavors"
        className="nav-brand"
        onClick={(e) => {
          e.preventDefault();
          onNavigate('flavors');
        }}
      >
        <svg className="nav-mark" viewBox="0 0 36 36" aria-hidden="true">
          <circle className="disc" cx="18" cy="18" r="18" />
          <path
            className="glyph"
            d="M18 17.5c3.6 0 6.6 3.3 6.6 6.1 0 2.3-2 3-3.6 3-1.3 0-2-.7-3-.7s-1.7.7-3 .7c-1.6 0-3.6-.7-3.6-3 0-2.8 3-6.1 6.6-6.1z M11 12.2a2.3 2.9 0 1 1 0 5.8 2.3 2.9 0 0 1 0-5.8z M25 12.2a2.3 2.9 0 1 1 0 5.8 2.3 2.9 0 0 1 0-5.8z M15.4 7.8a2.3 2.9 0 1 1 0 5.8 2.3 2.9 0 0 1 0-5.8z M20.6 7.8a2.3 2.9 0 1 1 0 5.8 2.3 2.9 0 0 1 0-5.8z"
          />
        </svg>
        <span className="nav-word">WOOFLE</span>
      </a>

      <div className="nav-pill" ref={pillRef}>
        <div
          className="nav-hl"
          style={{ left: `${hlStyle.left}px`, width: `${hlStyle.width}px` }}
          aria-hidden="true"
        />
        {NAV_ITEMS.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              ref={(el) => {
                linkRefs.current[item.id] = el;
              }}
              className={`nav-link${active ? ' active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="nav-right">
        <button
          type="button"
          className="nav-off"
          onClick={() => onNavigate('range')}
        >
          % OFF
        </button>

        <button
          ref={basketRef}
          type="button"
          className="nav-basket"
          aria-label={`Cart (${cartCount} items)`}
          onClick={() => onNavigate('range')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 7h12l1.2 12H4.8L6 7z" />
            <path d="M9 7V6a3 3 0 0 1 6 0v1" />
          </svg>
          <span
            className={`nav-badge${cartCount > 0 ? ' show' : ''}${badgePop ? ' pop' : ''}`}
          >
            {cartCount}
          </span>
        </button>

        <button
          type="button"
          className="nav-dibs"
          onClick={() => onNavigate('shop')}
        >
          First dibs
        </button>
      </div>
    </nav>
  );
}
