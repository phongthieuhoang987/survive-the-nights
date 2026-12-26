import type { FloorId, ThrownProjectile, TreeDef } from './types';
import type { WeatherType } from './gameConfig';

import type { DroppedItem } from './types';

export function drawMerchantRoad(
  ctx: CanvasRenderingContext2D,
  minX: number,
  maxX: number,
  y: number
): void {
  ctx.save();
  const pad = 110;
  const w = maxX - minX + pad * 2;
  ctx.fillStyle = 'rgba(138, 108, 72, 0.28)';
  ctx.beginPath();
  ctx.roundRect(minX - pad, y - 24, w, 48, 22);
  ctx.fill();

  ctx.strokeStyle = 'rgba(92, 69, 44, 0.22)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(minX - pad + 20, y);
  ctx.lineTo(maxX + pad - 20, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawMerchantNpc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number,
  isHighlighted: boolean,
  facing: 1 | -1 = 1,
  walking = true
): void {
  const bob = walking ? Math.sin(timeSec * 6.5) * 1.8 : Math.sin(timeSec * 2.0) * 0.9;
  const wheelRot = walking ? timeSec * 4.5 * facing : 0;
  ctx.save();
  ctx.translate(x, y);

  // Soft warm lantern aura around peddler & cart
  const auraR = isHighlighted ? 62 : 48;
  const g = ctx.createRadialGradient(-facing * 12, 0, 6, -facing * 12, 0, auraR);
  g.addColorStop(0, isHighlighted ? 'rgba(251, 191, 36, 0.56)' : 'rgba(251, 191, 36, 0.28)');
  g.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(-facing * 12, 0, auraR, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.scale(facing, 1);

  // Handle poles connecting peddler to rolling vendor cart behind them
  ctx.strokeStyle = '#5c3a1e';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-2, -6 + bob * 0.5);
  ctx.lineTo(-18, -9);
  ctx.moveTo(-2, 6 + bob * 0.5);
  ctx.lineTo(-18, 9);
  ctx.stroke();

  // Rolling vendor cart shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.roundRect(-54, -14, 38, 30, 5);
  ctx.fill();

  // Cart wooden wheels
  for (const wy of [-15, 13]) {
    ctx.save();
    ctx.translate(-35, wy);
    ctx.rotate(wheelRot);
    ctx.fillStyle = '#3f2814';
    ctx.strokeStyle = '#1c120a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-7, -2.5, 14, 5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Cart wooden body
  ctx.fillStyle = '#7c4318';
  ctx.strokeStyle = isHighlighted ? '#fde68a' : '#29170a';
  ctx.lineWidth = isHighlighted ? 2.4 : 2;
  ctx.beginPath();
  ctx.roundRect(-54, -13, 36, 26, 4);
  ctx.fill();
  ctx.stroke();

  // Striped colorful peddler awning roof over the cart
  const stripes = ['#dc2626', '#fef3c7', '#dc2626', '#fef3c7', '#dc2626'];
  const sw = 36 / stripes.length;
  for (let i = 0; i < stripes.length; i++) {
    ctx.fillStyle = stripes[i];
    ctx.fillRect(-54 + i * sw, -13, sw + 0.4, 26);
  }
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-54, -13, 36, 26, 4);
  ctx.stroke();

  // Hanging lantern glow at back corner of cart
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(-53, 13, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // Peddler shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(2, 10, 14, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm cloak body
  ctx.fillStyle = '#92400e';
  ctx.strokeStyle = isHighlighted ? '#fde68a' : '#29170a';
  ctx.lineWidth = isHighlighted ? 2.5 : 2.1;
  ctx.beginPath();
  ctx.arc(0, bob, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Conical straw hat (nón lá)
  ctx.fillStyle = '#f59e0b';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(1, bob - 1, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(1, bob - 1, 4.0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Subtle vendor badge when not highlighted so player spots them walking past
  if (!isHighlighted) {
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = 'Hàng rong';
    const tw = ctx.measureText(label).width + 10;
    ctx.fillStyle = 'rgba(18, 16, 13, 0.78)';
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-tw / 2, -32, tw, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.fillText(label, 0, -23.5);
  }

  ctx.restore();
}

export function drawMerchantPrompt(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const label = 'E · Hàng rong';
  ctx.save();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(label).width + 18;
  const py = y - 34;
  ctx.fillStyle = 'rgba(18, 16, 13, 0.92)';
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.95)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - tw / 2, py - 11, tw, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.fillText(label, x, py + 0.5);
  ctx.restore();
}

const DROPPED_ITEM_LABELS: Record<DroppedItem['kind'], string> = {
  gun: 'Súng',
  freeze_gun: 'Súng băng',
  taser_gun: 'Súng điện',
  bandage: 'Băng gạc',
  medkit: 'Medkit',
  axe: 'Rìu',
  bear_trap: 'Bẫy gấu',
  bell: 'Chuông',
  energy_drink: 'Nước tăng lực',
  snowball: 'Bóng tuyết',
  basketball: 'Bóng rổ',
  teleporter: 'Teleporter',
};

export function getDroppedItemLabel(kind: DroppedItem['kind'], count: number): string {
  const base = DROPPED_ITEM_LABELS[kind] ?? kind;
  if (kind === 'gun' || kind === 'freeze_gun' || kind === 'taser_gun') {
    return `${base} (${count} đạn)`;
  }
  return count > 1 ? `${base} ×${count}` : base;
}

export function drawDroppedItem(
  ctx: CanvasRenderingContext2D,
  item: DroppedItem,
  timeSec: number,
  isHighlighted: boolean
): void {
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.8);
  ctx.save();
  ctx.translate(item.x, item.y);

  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, (isHighlighted ? 24 : 17) + pulse * 3);
  g.addColorStop(0, isHighlighted ? 'rgba(253, 224, 71, 0.55)' : 'rgba(226, 232, 240, 0.25)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 27, 0, Math.PI * 2);
  ctx.fill();

  switch (item.kind) {
    case 'axe':
      ctx.rotate(-0.55);
      ctx.fillStyle = '#92400e';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-12, -2.2, 22, 4.4, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(4, -2.5);
      ctx.lineTo(12, -9);
      ctx.lineTo(14, 0);
      ctx.lineTo(12, 9);
      ctx.lineTo(4, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'gun':
    case 'freeze_gun':
    case 'taser_gun':
      ctx.rotate(-0.2);
      ctx.fillStyle =
        item.kind === 'freeze_gun'
          ? '#38bdf8'
          : item.kind === 'taser_gun'
          ? '#facc15'
          : '#1f2937';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-10, -4, 22, 6, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.roundRect(-10, 1, 7, 9, 2);
      ctx.fill();
      ctx.stroke();
      break;
    case 'bandage':
    case 'medkit':
      ctx.fillStyle = item.kind === 'medkit' ? '#ef4444' : '#f8fafc';
      ctx.strokeStyle = item.kind === 'medkit' ? '#7f1d1d' : '#64748b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-9, -7, 18, 14, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = item.kind === 'medkit' ? '#ffffff' : '#ef4444';
      ctx.fillRect(-2, -5, 4, 10);
      ctx.fillRect(-5, -2, 10, 4);
      break;
    case 'bear_trap':
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'bell':
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-2.5, -2.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'energy_drink':
      ctx.fillStyle = '#0ea5e9';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-5.5, -9, 11, 18, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-4.5, -2, 9, 4);
      break;
    case 'snowball':
      ctx.fillStyle = '#f1f5f9';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case 'basketball':
      ctx.fillStyle = '#ea580c';
      ctx.strokeStyle = '#431407';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case 'teleporter':
      ctx.fillStyle = '#22c55e';
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-8, -6, 16, 12, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#dcfce7';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
  }

  ctx.restore();
}

export function drawDroppedItemPrompt(ctx: CanvasRenderingContext2D, item: DroppedItem): void {
  drawSimpleWorldPrompt(
    ctx,
    item.x,
    item.y - 24,
    `E · Nhặt ${getDroppedItemLabel(item.kind, item.count)}`,
    '#fde68a',
    'rgba(253,224,71,0.9)'
  );
}

/**
 * Loads the custom player skin image and removes only the exterior connected white background
 * via edge BFS flood-fill, preserving all interior white (eyes, sleeves, hair highlight).
 */
export function loadCustomSkinCanvas(src: string, onReady: (canvas: HTMLCanvasElement) => void): void {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const size = 160;
    const w = img.naturalWidth || size;
    const h = img.naturalHeight || size;
    const scale = size / Math.max(w, h);
    const dw = Math.max(1, Math.round(w * scale));
    const dh = Math.max(1, Math.round(h * scale));

    const c = document.createElement('canvas');
    c.width = dw;
    c.height = dh;
    const cx = c.getContext('2d');
    if (!cx) return;
    cx.drawImage(img, 0, 0, dw, dh);

    try {
      const imgData = cx.getImageData(0, 0, dw, dh);
      const data = imgData.data;
      const visited = new Uint8Array(dw * dh);
      const queue = new Int32Array(dw * dh);
      let head = 0;
      let tail = 0;

      const isBgWhite = (idx: number): boolean => {
        const p = idx * 4;
        return data[p] > 232 && data[p + 1] > 232 && data[p + 2] > 232;
      };

      const push = (x: number, y: number) => {
        if (x < 0 || y < 0 || x >= dw || y >= dh) return;
        const idx = y * dw + x;
        if (visited[idx] || !isBgWhite(idx)) return;
        visited[idx] = 1;
        queue[tail++] = idx;
      };

      for (let x = 0; x < dw; x++) {
        push(x, 0);
        push(x, dh - 1);
      }
      for (let y = 0; y < dh; y++) {
        push(0, y);
        push(dw - 1, y);
      }

      while (head < tail) {
        const idx = queue[head++];
        data[idx * 4 + 3] = 0;
        const x = idx % dw;
        const y = (idx - x) / dw;
        push(x + 1, y);
        push(x - 1, y);
        push(x, y + 1);
        push(x, y - 1);
      }

      cx.putImageData(imgData, 0, 0);
    } catch {
      // Fallback safely to unmodified canvas if pixel read is ever blocked
    }
    onReady(c);
  };
  img.src = src;
}

export function drawCustomSkinSprite(
  ctx: CanvasRenderingContext2D,
  skinCanvas: HTMLCanvasElement,
  radius: number,
  bob = 0
): void {
  const aspect = skinCanvas.width / Math.max(1, skinCanvas.height);
  const drawH = radius * 2.75;
  const drawW = drawH * aspect;
  ctx.drawImage(skinCanvas, -drawW / 2, -drawH * 0.56 + bob, drawW, drawH);
}

export function drawAxePickup(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number,
  isHighlighted: boolean
): void {
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.5);
  ctx.save();
  ctx.translate(x, y);

  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, (isHighlighted ? 26 : 19) + pulse * 3);
  g.addColorStop(0, isHighlighted ? 'rgba(253, 224, 71, 0.55)' : 'rgba(226, 232, 240, 0.25)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(-0.55);
  // Handle
  ctx.fillStyle = '#92400e';
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-14, -2.5, 24, 5, 2);
  ctx.fill();
  ctx.stroke();

  // Steel blade
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(4, -3);
  ctx.lineTo(13, -10);
  ctx.lineTo(15, 0);
  ctx.lineTo(13, 10);
  ctx.lineTo(4, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawAxePrompt(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  drawSimpleWorldPrompt(ctx, x, y - 24, 'E · Nhặt Rìu', '#fde68a', 'rgba(253,224,71,0.9)');
}

export function drawChopTreePrompt(
  ctx: CanvasRenderingContext2D,
  tree: TreeDef,
  hits: number,
  maxHits: number
): void {
  drawSimpleWorldPrompt(
    ctx,
    tree.x,
    tree.y - tree.trunkR - 24,
    `E · Chặt gỗ (${hits}/${maxHits})`,
    '#fde68a',
    'rgba(245,158,11,0.9)'
  );
}

export function drawTreeStump(ctx: CanvasRenderingContext2D, x: number, y: number, trunkR: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.arc(2, 2, trunkR * 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = '#29170a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, trunkR * 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d9a773';
  ctx.beginPath();
  ctx.arc(0, 0, trunkR * 0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBearTrap(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  armed: boolean,
  timeSec: number
): void {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.arc(1, 2, 13, 0, Math.PI * 2);
  ctx.fill();

  if (armed) {
    // Open toothed jaws
    ctx.strokeStyle = '#94a3b8';
    ctx.fillStyle = '#334155';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pressure plate
    const pulse = 0.7 + 0.3 * Math.sin(timeSec * 4);
    ctx.fillStyle = `rgba(239, 68, 68, ${pulse * 0.65})`;
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Teeth ticks
    ctx.fillStyle = '#e2e8f0';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 10, Math.sin(a) * 10, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Snapped shut trap
    ctx.strokeStyle = '#475569';
    ctx.fillStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 5, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawExtraProjectile(ctx: CanvasRenderingContext2D, pr: ThrownProjectile): void {
  if (pr.kind !== 'snowball' && pr.kind !== 'bell') return;
  ctx.save();
  ctx.translate(pr.x, pr.y);
  ctx.rotate(pr.rot);
  if (pr.kind === 'snowball') {
    ctx.fillStyle = '#f1f5f9';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(-2, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawWeatherOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  weather: WeatherType,
  timeSec: number,
  lightningFlash: number
): void {
  if (weather === 'rain' || weather === 'thunderstorm') {
    ctx.save();
    ctx.strokeStyle =
      weather === 'thunderstorm'
        ? 'rgba(186, 230, 253, 0.34)'
        : 'rgba(147, 197, 253, 0.26)';
    ctx.lineWidth = 1.3;
    const count = weather === 'thunderstorm' ? 95 : 65;
    for (let i = 0; i < count; i++) {
      const seed = i * 97.31;
      const rx = ((seed * 13.7 + timeSec * 190) % (w + 120)) - 60;
      const ry = ((seed * 29.3 + timeSec * 680) % (h + 100)) - 50;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 20);
      ctx.stroke();
    }
    ctx.restore();
  } else if (weather === 'snow') {
    ctx.save();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.08)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
    for (let i = 0; i < 60; i++) {
      const seed = i * 53.71;
      const drift = Math.sin(timeSec * 1.1 + i) * 18;
      const sx = ((seed * 19.3 + drift) % w + w) % w;
      const sy = ((seed * 31.1 + timeSec * (45 + (i % 4) * 12)) % (h + 20)) - 10;
      const r = 1.5 + (i % 3) * 0.9;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (lightningFlash > 0.02) {
    ctx.save();
    ctx.fillStyle = `rgba(240, 249, 255, ${Math.min(0.85, lightningFlash)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

export function drawNightVisionOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number
): void {
  ctx.save();
  // Crisp cyan-green night vision tint
  ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal scanlines
  ctx.fillStyle = 'rgba(0, 30, 24, 0.14)';
  const offset = (timeSec * 24) % 4;
  for (let y = offset; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1);
  }

  // Soft goggle vignette
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.62);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(2, 20, 14, 0.62)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export function drawKeyholeOverlay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.save();
  // Subtle rounded keyhole brass rim glow around center
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(w, h) * 0.24;
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.32)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
  ctx.fillText('Đang nhìn qua lỗ khóa [Nhả L để dừng]', cx, h - 108);
  ctx.restore();
}

export function drawDevWolfLine(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  playerX: number,
  playerY: number,
  playerFloor: FloorId,
  wolfX: number,
  wolfY: number,
  wolfFloor: FloorId,
  floorLabel: string
): void {
  const dx = wolfX - playerX;
  const dy = wolfY - playerY;
  const distM = Math.round(Math.hypot(dx, dy) / 32);
  const angle = Math.atan2(dy, dx);
  const screenX = cx + dx;
  const screenY = cy + dy;

  ctx.save();
  ctx.strokeStyle = 'rgba(232, 121, 249, 0.78)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  const edgeLen = Math.min(Math.hypot(dx, dy), 220);
  ctx.lineTo(cx + Math.cos(angle) * edgeLen, cy + Math.sin(angle) * edgeLen);
  ctx.stroke();
  ctx.setLineDash([]);

  const badgeX =
    wolfFloor === playerFloor && screenX > 40 && screenX < cx * 2 - 40
      ? screenX
      : cx + Math.cos(angle) * 145;
  const badgeY =
    wolfFloor === playerFloor && screenY > 40 && screenY < cy * 2 - 40
      ? screenY - 34
      : cy + Math.sin(angle) * 145;

  const text = `SÓI · ${floorLabel} · ${distM}m`;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(text).width + 14;
  ctx.fillStyle = 'rgba(46, 16, 101, 0.92)';
  ctx.strokeStyle = 'rgba(232, 121, 249, 0.95)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(badgeX - tw / 2, badgeY - 10, tw, 20, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f5d0fe';
  ctx.fillText(text, badgeX, badgeY + 0.5);
  ctx.restore();
}

export function drawSimpleWorldPrompt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  textColor: string,
  borderColor: string
): void {
  ctx.save();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(18, 16, 13, 0.92)';
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - tw / 2, y - 11, tw, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = textColor;
  ctx.fillText(label, x, y + 0.5);
  ctx.restore();
}

export function drawBreakerProgressPrompt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ratio: number
): void {
  const clamped = Math.max(0, Math.min(1, ratio));
  const w = 132;
  const h = 22;
  const py = y - 34;
  ctx.save();
  ctx.fillStyle = 'rgba(18, 16, 13, 0.94)';
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, py - h / 2, w, h, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2 + 2, py - h / 2 + 2, (w - 4) * clamped, h - 4, 4);
  ctx.fill();

  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.fillText(`Đang sửa điện ${Math.round(clamped * 100)}%`, x, py + 0.5);
  ctx.restore();
}
