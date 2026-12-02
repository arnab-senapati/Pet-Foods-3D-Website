import * as THREE from 'three';
import {
  ANALYSIS_ROWS,
  BH,
  PACK_PAD,
  RECIPES,
  Recipe,
  SHEET_W,
} from '@/data/recipes';
import { mulberry32 } from '@/lib/easing';
import { hexToRgba, mixHex } from '@/lib/sprite';

export interface RecipeTexturePair {
  front: THREE.CanvasTexture;
  back: THREE.CanvasTexture;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function createFrontTexture(img: HTMLImageElement, recipe: Recipe): THREE.CanvasTexture {
  const cw = Math.round((recipe.box.w + PACK_PAD * 2) * 1.5 * 0.75);
  const ch = Math.round(cw * BH);
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;

  const scale = img.naturalWidth / SHEET_W;
  const sx = (recipe.box.x - PACK_PAD) * scale;
  const sy = (recipe.box.y - PACK_PAD) * scale;
  const sw = (recipe.box.w + PACK_PAD * 2) * scale;
  const sh = (recipe.box.h + PACK_PAD * 2) * scale;

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createBackTexture(img: HTMLImageElement, recipe: Recipe): THREE.CanvasTexture {
  const W = Math.round((recipe.box.w + PACK_PAD * 2) * 1.5 * 0.75);
  const H = Math.round(W * BH);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const scale = img.naturalWidth / SHEET_W;
  const sx = (recipe.box.x - PACK_PAD) * scale;
  const sy = (recipe.box.y - PACK_PAD) * scale;
  const sw = (recipe.box.w + PACK_PAD * 2) * scale;
  const sh = (recipe.box.h + PACK_PAD * 2) * scale;

  // 1. Draw crop mirrored horizontally for alpha silhouette + shading
  ctx.save();
  ctx.translate(W, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
  ctx.restore();

  // 2. Fill body and seal bands using source-atop
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const sealH = H * 0.075;
  ctx.fillStyle = hexToRgba(recipe.color, 0.35);
  ctx.fillRect(0, 0, W, sealH);
  ctx.fillRect(0, H - sealH, W, sealH);

  ctx.fillStyle = hexToRgba(recipe.color, 0.9);
  ctx.fillRect(0, sealH, W, H - sealH * 2);

  // 3. Horizontal sheen gradient over the body
  const sheen = ctx.createLinearGradient(0, 0, W, 0);
  sheen.addColorStop(0, 'rgba(0,0,0,0.10)');
  sheen.addColorStop(0.28, 'rgba(255,255,255,0.14)');
  sheen.addColorStop(0.5, 'rgba(0,0,0,0)');
  sheen.addColorStop(0.8, 'rgba(0,0,0,0.04)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // 4. Text & panels
  const ink = mixHex(recipe.color, '#1d1a22', 0.78);

  // Brand header
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `400 ${0.085 * W}px "Archivo Black", sans-serif`;
  ctx.fillText('WOOFLE', W * 0.5, H * 0.15);

  ctx.font = `500 ${0.042 * W}px "DM Mono", monospace`;
  ctx.fillText(`${recipe.name.toUpperCase()} · 150 G`, W * 0.5, H * 0.185);

  // Info panel: white rounded rect at 92% opacity, x 15%..85%, y 21.5%..57.5%
  const panelX = 0.15 * W;
  const panelY = 0.215 * H;
  const panelW = 0.7 * W;
  const panelH = 0.36 * H;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 0.03 * W);
  ctx.fill();

  const innerLeft = 0.195 * W;
  const innerRight = 0.805 * W;

  ctx.fillStyle = '#1d1a22';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `400 ${0.058 * W}px "Archivo Black", sans-serif`;
  ctx.fillText('ANALYSIS', innerLeft, 0.236 * H);

  ctx.fillStyle = 'rgba(29, 26, 34, 0.72)';
  ctx.font = `400 ${0.032 * W}px "DM Mono", monospace`;
  ctx.fillText('Per 100 g of treats', innerLeft, 0.278 * H);

  // Solid rule
  ctx.strokeStyle = '#1d1a22';
  ctx.lineWidth = Math.max(1.5, 0.0022 * H);
  ctx.beginPath();
  ctx.moveTo(innerLeft, 0.308 * H);
  ctx.lineTo(innerRight, 0.308 * H);
  ctx.stroke();

  // 7 rows
  const rowStart = 0.324 * H;
  const rowStep = 0.034 * H;
  ANALYSIS_ROWS.forEach((row, idx) => {
    const ry = rowStart + idx * rowStep;
    ctx.fillStyle = '#1d1a22';
    ctx.font = `${row.bold ? 500 : 400} ${0.032 * W}px "DM Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(row.label, innerLeft, ry);
    ctx.textAlign = 'right';
    ctx.fillText(row.value, innerRight, ry);

    // Hairline under each row
    ctx.strokeStyle = 'rgba(29, 26, 34, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(innerLeft, ry + 0.025 * H);
    ctx.lineTo(innerRight, ry + 0.025 * H);
    ctx.stroke();
  });

  // Ingredients
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `500 ${0.034 * W}px "DM Mono", monospace`;
  ctx.fillText('INGREDIENTS', W * 0.5, H * 0.62);

  ctx.font = `400 ${0.034 * W}px "DM Mono", monospace`;
  ctx.textBaseline = 'top';
  const lines = wrapTextLines(ctx, recipe.ingredients, 0.7 * W);
  const lineStep = 0.027 * H;
  const ingStart = 0.642 * H;
  lines.forEach((line, idx) => {
    ctx.fillText(line, W * 0.5, ingStart + idx * lineStep);
  });

  // Barcode card at 73.5% height
  const barCardW = 0.42 * W;
  const barCardH = 0.108 * H;
  const barCardX = (W - barCardW) * 0.5;
  const barCardY = 0.735 * H;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  drawRoundedRect(ctx, barCardX, barCardY, barCardW, barCardH, 0.02 * W);
  ctx.fill();

  const rand = mulberry32(4100 + recipe.id * 131);
  let bx = barCardX + 0.035 * W;
  const maxBx = barCardX + barCardW - 0.035 * W;
  const barY = barCardY + 0.014 * H;
  const barH = 0.058 * H;
  ctx.fillStyle = '#1d1a22';
  while (bx < maxBx - 2) {
    const bw = (1 + Math.floor(rand() * 3.5)) * (W / 556) * 1.4;
    const gap = (1 + Math.floor(rand() * 3)) * (W / 556) * 1.4;
    if (bx + bw > maxBx) break;
    ctx.fillRect(bx, barY, bw, barH);
    bx += bw + gap;
  }

  ctx.fillStyle = '#1d1a22';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = `400 ${0.024 * W}px "DM Mono", monospace`;
  ctx.fillText(recipe.barcodeDigits, W * 0.5, barCardY + 0.078 * H);

  // Footer
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `500 ${0.034 * W}px "DM Mono", monospace`;
  ctx.fillText('BAKED SLOW', W * 0.5, H * 0.885);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function createShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.setTransform(1, 0, 0, 2, 0, 0);
  const grad = ctx.createRadialGradient(64, 88, 4, 64, 88, 40);
  grad.addColorStop(0, 'rgba(30, 18, 40, 0.55)');
  grad.addColorStop(1, 'rgba(30, 18, 40, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildAllRecipeTextures(img: HTMLImageElement): RecipeTexturePair[] {
  return RECIPES.map((recipe) => ({
    front: createFrontTexture(img, recipe),
    back: createBackTexture(img, recipe),
  }));
}
