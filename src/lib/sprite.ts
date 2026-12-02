import { CropBox, SHEET_H, SHEET_W } from '@/data/recipes';

export interface SpriteStyle {
  backgroundSize: string;
  backgroundPosition: string;
}

export function getSpriteStyle(box: CropBox, pad = 0): SpriteStyle {
  const x = box.x - pad;
  const y = box.y - pad;
  const w = box.w + 2 * pad;
  const h = box.h + 2 * pad;

  const sizeX = (SHEET_W / w) * 100;
  const sizeY = (SHEET_H / h) * 100;
  const posX = (x / (SHEET_W - w)) * 100;
  const posY = (y / (SHEET_H - h)) * 100;

  return {
    backgroundSize: `${sizeX.toFixed(6)}% ${sizeY.toFixed(6)}%`,
    backgroundPosition: `${posX.toFixed(6)}% ${posY.toFixed(6)}%`,
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function mixHex(hexA: string, hexB: string, t: number): string {
  const a = parseInt(hexA.replace('#', ''), 16);
  const b = parseInt(hexB.replace('#', ''), 16);
  const r1 = (a >> 16) & 255;
  const g1 = (a >> 8) & 255;
  const b1 = a & 255;
  const r2 = (b >> 16) & 255;
  const g2 = (b >> 8) & 255;
  const b2 = b & 255;
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const bl = Math.round(b1 + (b2 - b1) * t);
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}

export function flyToCart(
  sources: Array<{ rect: DOMRect; box: CropBox; pad: number }>,
  basketEl: HTMLElement | null,
  reducedMotion: boolean,
  onEachLand: () => void,
  onAllDone: () => void
): void {
  if (!sources.length) {
    onAllDone();
    return;
  }
  if (reducedMotion || !basketEl) {
    sources.forEach(() => onEachLand());
    onAllDone();
    return;
  }

  const basketRect = basketEl.getBoundingClientRect();
  const bx = basketRect.left + basketRect.width / 2;
  const by = basketRect.top + basketRect.height / 2;

  let completed = 0;

  sources.forEach((src, index) => {
    const { rect, box, pad } = src;
    if (rect.width <= 0 || rect.height <= 0) {
      completed++;
      onEachLand();
      if (completed === sources.length) onAllDone();
      return;
    }

    const sx = rect.left + rect.width / 2;
    const sy = rect.top + rect.height / 2;
    const dx = bx - sx;
    const dy = by - sy;
    const lift = Math.min(160, 0.35 * Math.abs(dy) + 60);
    const kScale = Math.min(0.2, 30 / rect.height);

    const flyer = document.createElement('div');
    const sp = getSpriteStyle(box, pad);
    flyer.className = 'spr';
    flyer.style.position = 'fixed';
    flyer.style.left = `${rect.left}px`;
    flyer.style.top = `${rect.top}px`;
    flyer.style.width = `${rect.width}px`;
    flyer.style.height = `${rect.height}px`;
    flyer.style.zIndex = '70';
    flyer.style.pointerEvents = 'none';
    flyer.style.backgroundSize = sp.backgroundSize;
    flyer.style.backgroundPosition = sp.backgroundPosition;
    flyer.style.filter = 'drop-shadow(0 10px 14px rgba(0, 0, 0, 0.25))';
    flyer.style.transformOrigin = 'center center';
    document.body.appendChild(flyer);

    const anim = flyer.animate(
      [
        {
          transform: 'translate3d(0px, 0px, 0px) scale(1) rotate(0deg)',
          opacity: 1,
          offset: 0,
        },
        {
          transform: `translate3d(${dx * 0.4}px, ${dy * 0.4 - lift}px, 0px) scale(${0.45 + kScale}) rotate(-10deg)`,
          opacity: 1,
          offset: 0.45,
        },
        {
          transform: `translate3d(${dx}px, ${dy}px, 0px) scale(${kScale}) rotate(-18deg)`,
          opacity: 0.15,
          offset: 1,
        },
      ],
      {
        duration: 900,
        delay: index * 120,
        easing: 'cubic-bezier(.5,0,.2,1)',
        fill: 'forwards',
      }
    );

    anim.onfinish = () => {
      flyer.remove();
      onEachLand();
      basketEl.animate(
        [
          { transform: 'scale(1)' },
          { transform: 'scale(1.18)' },
          { transform: 'scale(1)' },
        ],
        { duration: 320, easing: 'ease-out' }
      );
      completed++;
      if (completed === sources.length) {
        onAllDone();
      }
    };
  });
}
