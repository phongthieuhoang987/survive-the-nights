import type {
  BatteryPickup,
  DoorDef,
  FloorData,
  FloorId,
  FloorZone,
  FurnitureDef,
  GunTracer,
  KeyPickup,
  PlankPickup,
  RemotePlayerState,
  Rug,
  Segment,
  StairDef,
  ThrownProjectile,
  TreeDef,
  WindowDef,
} from './types';
import { GRID_SIZE, WORLD_SCALE } from './houseData';

const INK = '#262018';

export function getDoorEnd(door: DoorDef, angle = door.angle): { x: number; y: number } {
  return {
    x: door.hingeX + Math.cos(angle) * door.length,
    y: door.hingeY + Math.sin(angle) * door.length,
  };
}

export function drawGrassAndGrid(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  camX: number,
  camY: number
) {
  ctx.fillStyle = '#80af49';
  ctx.fillRect(0, 0, viewW, viewH);

  const cx = viewW / 2;
  const cy = viewH / 2;
  const offsetX = ((-camX + cx) % GRID_SIZE + GRID_SIZE) % GRID_SIZE;
  const offsetY = ((-camY + cy) % GRID_SIZE + GRID_SIZE) % GRID_SIZE;

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.13)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = offsetX; x <= viewW; x += GRID_SIZE) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, viewH);
  }
  for (let y = offsetY; y <= viewH; y += GRID_SIZE) {
    ctx.moveTo(0, y);
    ctx.lineTo(viewW, y);
  }
  ctx.stroke();

  // Exterior yard paths / porch steps in world space (scaled 1.2x with the house)
  const s = WORLD_SCALE;
  ctx.save();
  ctx.translate(cx - camX, cy - camY);

  // Soft dirt front walkway south of porch steps
  ctx.fillStyle = '#b49e78';
  ctx.beginPath();
  ctx.roundRect(-72 * s, 365 * s, 100 * s, 440 * s, 26);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,48,28,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Front wooden steps connecting porch to walkway
  ctx.fillStyle = '#9b8869';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.fillRect(-72 * s, 365 * s, 100 * s, 50 * s);
  ctx.strokeRect(-72 * s, 365 * s, 100 * s, 50 * s);
  for (let sy = 378 * s; sy < 415 * s; sy += 12 * s) {
    ctx.beginPath();
    ctx.moveTo(-72 * s, sy);
    ctx.lineTo(28 * s, sy);
    ctx.strokeStyle = 'rgba(38,32,24,0.45)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  // White step rails
  ctx.strokeStyle = '#ece8dd';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-72 * s, 365 * s);
  ctx.lineTo(-72 * s, 415 * s);
  ctx.moveTo(28 * s, 365 * s);
  ctx.lineTo(28 * s, 415 * s);
  ctx.stroke();

  // Back yard stone stepping apron outside TV room French doors
  ctx.fillStyle = '#a49b87';
  ctx.beginPath();
  ctx.roundRect(-260 * s, -610 * s, 405 * s, 80 * s, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(38,32,24,0.2)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Stone step outside Mudroom green back door
  ctx.fillStyle = '#9f9a8e';
  ctx.fillRect(244 * s, -274 * s, 78 * s, 34 * s);
  ctx.strokeStyle = 'rgba(38,32,24,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(244 * s, -274 * s, 78 * s, 34 * s);

  // Stone landing outside Sunroom west glass door
  ctx.fillStyle = '#b4aa96';
  ctx.fillRect(-790 * s, -172 * s, 50 * s, 84 * s);
  ctx.strokeStyle = 'rgba(38,32,24,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-790 * s, -172 * s, 50 * s, 84 * s);

  ctx.restore();
}

export function drawFloorZone(ctx: CanvasRenderingContext2D, zone: FloorZone) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(zone.x, zone.y, zone.w, zone.h);
  ctx.clip();

  switch (zone.style) {
    case 'wood':
      ctx.fillStyle = '#8b5e36';
      ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
      drawPlanks(ctx, zone, 'rgba(35, 20, 8, 0.28)', 16, true);
      break;
    case 'wood_dark':
      ctx.fillStyle = '#6f4729';
      ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
      drawPlanks(ctx, zone, 'rgba(26, 14, 6, 0.34)', 15, true);
      break;
    case 'wood_light':
      ctx.fillStyle = '#a4784d';
      ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
      drawPlanks(ctx, zone, 'rgba(55, 34, 16, 0.22)', 16, false);
      break;
    case 'porch':
    case 'balcony':
      ctx.fillStyle = '#92795e';
      ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
      drawPlanks(ctx, zone, 'rgba(36, 26, 18, 0.28)', 12, false);
      break;
    case 'stone':
      ctx.fillStyle = '#b9b09f';
      ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
      ctx.strokeStyle = 'rgba(65, 58, 48, 0.26)';
      ctx.lineWidth = 2;
      for (let x = zone.x; x <= zone.x + zone.w; x += 42) {
        ctx.beginPath();
        ctx.moveTo(x, zone.y);
        ctx.lineTo(x, zone.y + zone.h);
        ctx.stroke();
      }
      for (let y = zone.y; y <= zone.y + zone.h; y += 42) {
        ctx.beginPath();
        ctx.moveTo(zone.x, y);
        ctx.lineTo(zone.x + zone.w, y);
        ctx.stroke();
      }
      break;
    case 'tile_bath':
      ctx.fillStyle = '#e7e1d3';
      ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
      ctx.strokeStyle = 'rgba(130, 122, 108, 0.25)';
      ctx.lineWidth = 1.5;
      for (let x = zone.x; x <= zone.x + zone.w; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, zone.y);
        ctx.lineTo(x, zone.y + zone.h);
        ctx.stroke();
      }
      for (let y = zone.y; y <= zone.y + zone.h; y += 24) {
        ctx.beginPath();
        ctx.moveTo(zone.x, y);
        ctx.lineTo(zone.x + zone.w, y);
        ctx.stroke();
      }
      break;
    case 'concrete':
      ctx.fillStyle = '#8b8374';
      ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
      // Subtle slab joints & organic floor cracks
      ctx.strokeStyle = 'rgba(42, 36, 28, 0.2)';
      ctx.lineWidth = 2;
      for (let x = zone.x; x <= zone.x + zone.w; x += 140) {
        ctx.beginPath();
        ctx.moveTo(x, zone.y);
        ctx.lineTo(x, zone.y + zone.h);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(30, 26, 22, 0.36)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-180, -40);
      ctx.lineTo(-90, 10);
      ctx.lineTo(-25, 32);
      ctx.moveTo(140, 140);
      ctx.lineTo(220, 110);
      ctx.lineTo(285, 165);
      ctx.moveTo(20, -160);
      ctx.lineTo(-30, -110);
      ctx.lineTo(-65, -75);
      ctx.stroke();
      break;
  }

  ctx.restore();
}

function drawPlanks(
  ctx: CanvasRenderingContext2D,
  zone: FloorZone,
  lineColor: string,
  spacing: number,
  vertical: boolean
) {
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  if (vertical) {
    for (let x = zone.x; x <= zone.x + zone.w; x += spacing) {
      ctx.moveTo(x, zone.y);
      ctx.lineTo(x, zone.y + zone.h);
    }
  } else {
    for (let y = zone.y; y <= zone.y + zone.h; y += spacing) {
      ctx.moveTo(zone.x, y);
      ctx.lineTo(zone.x + zone.w, y);
    }
  }
  ctx.stroke();
}

export function drawRug(ctx: CanvasRenderingContext2D, rug: Rug) {
  ctx.save();
  const cx = rug.x + rug.w / 2;
  const cy = rug.y + rug.h / 2;
  if (rug.rotation) {
    ctx.translate(cx, cy);
    ctx.rotate(rug.rotation);
    ctx.translate(-cx, -cy);
  }

  switch (rug.style) {
    case 'runner':
      ctx.fillStyle = '#9c6e46';
      ctx.fillRect(rug.x, rug.y, rug.w, rug.h);
      for (let y = rug.y + 8; y < rug.y + rug.h - 4; y += 16) {
        ctx.fillStyle = (Math.floor(y / 16) % 2 === 0) ? '#b98b5a' : '#7b4931';
        ctx.fillRect(rug.x + 3, y, rug.w - 6, 8);
      }
      ctx.strokeStyle = 'rgba(42,26,14,0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(rug.x, rug.y, rug.w, rug.h);
      break;
    case 'persian':
      ctx.fillStyle = '#7e2020';
      ctx.fillRect(rug.x, rug.y, rug.w, rug.h);
      ctx.strokeStyle = '#d3b278';
      ctx.lineWidth = 4;
      ctx.strokeRect(rug.x + 6, rug.y + 6, rug.w - 12, rug.h - 12);
      ctx.strokeStyle = '#33201b';
      ctx.lineWidth = 2;
      ctx.strokeRect(rug.x + 12, rug.y + 12, rug.w - 24, rug.h - 24);
      // Center medallion
      ctx.fillStyle = '#d6ba84';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rug.w * 0.2, rug.h * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#241918';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rug.w * 0.11, rug.h * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'tan':
      ctx.fillStyle = '#be9e6c';
      ctx.fillRect(rug.x, rug.y, rug.w, rug.h);
      ctx.strokeStyle = '#8b6e45';
      ctx.lineWidth = 3;
      ctx.strokeRect(rug.x + 5, rug.y + 5, rug.w - 10, rug.h - 10);
      break;
    case 'cowhide':
      ctx.fillStyle = '#ede5d6';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rug.w * 0.48, rug.h * 0.44, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6c3e26';
      ctx.beginPath();
      ctx.ellipse(cx - 12, cy - 8, rug.w * 0.22, rug.h * 0.18, 0.4, 0, Math.PI * 2);
      ctx.ellipse(cx + 16, cy + 10, rug.w * 0.2, rug.h * 0.16, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(42,26,14,0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rug.w * 0.48, rug.h * 0.44, 0.2, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'round_rag': {
      const r = Math.min(rug.w, rug.h) / 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = '#b99c72';
      ctx.fill();
      const rings = ['#7b8d69', '#c8a97e', '#8e6248', '#d5be96'];
      rings.forEach((col, idx) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r * (1 - (idx + 1) * 0.2), 0, Math.PI * 2);
        ctx.strokeStyle = col;
        ctx.lineWidth = 6;
        ctx.stroke();
      });
      break;
    }
    case 'bath_mat':
    case 'small_beige':
      ctx.fillStyle = '#d4c7a7';
      ctx.fillRect(rug.x, rug.y, rug.w, rug.h);
      ctx.strokeStyle = 'rgba(70,60,40,0.28)';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(rug.x + 2, rug.y + 2, rug.w - 4, rug.h - 4);
      break;
    case 'doormat':
      ctx.fillStyle = '#9c7d54';
      ctx.fillRect(rug.x, rug.y, rug.w, rug.h);
      ctx.strokeStyle = '#5c462c';
      ctx.lineWidth = 2;
      ctx.strokeRect(rug.x, rug.y, rug.w, rug.h);
      break;
  }

  ctx.restore();
}

export function drawStaircase(
  ctx: CanvasRenderingContext2D,
  stair: StairDef,
  viewingFromUpper: boolean
) {
  ctx.save();

  // Base stairwell backing
  ctx.fillStyle = viewingFromUpper ? '#2a2018' : '#5e3c23';
  ctx.fillRect(stair.x, stair.y, stair.w, stair.h);

  const stepH = stair.h / stair.steps;
  for (let i = 0; i < stair.steps; i++) {
    const sy = stair.y + i * stepH;
    // Depth fade toward the lower floor so direction reads instantly!
    const t = i / Math.max(1, stair.steps - 1); // 0 = north/top, 1 = south/bottom
    const shade =
      stair.style === 'wood_basement'
        ? Math.floor(88 + (1 - t) * 58)
        : Math.floor(110 + (1 - t) * 55);

    ctx.fillStyle =
      stair.style === 'wood_basement'
        ? `rgb(${shade}, ${Math.floor(shade * 0.72)}, ${Math.floor(shade * 0.48)})`
        : `rgb(${shade}, ${Math.floor(shade * 0.65)}, ${Math.floor(shade * 0.36)})`;
    ctx.fillRect(stair.x + 2, sy, stair.w - 4, stepH);

    // Crisp riser edge line
    ctx.strokeStyle = 'rgba(28, 18, 10, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(stair.x + 2, sy);
    ctx.lineTo(stair.x + stair.w - 2, sy);
    ctx.stroke();

    // Subtle white painted riser trim on main staircase
    if (stair.style === 'wood_main') {
      ctx.fillStyle = 'rgba(240, 232, 214, 0.45)';
      ctx.fillRect(stair.x + 4, sy + stepH - 3.5, stair.w - 8, 2.5);
    }
  }

  // Dark recess tint when peeking down into stairwell from upper floor
  if (viewingFromUpper) {
    const grad = ctx.createLinearGradient(stair.x, stair.y, stair.x, stair.y + stair.h);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.08)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.48)');
    ctx.fillStyle = grad;
    ctx.fillRect(stair.x, stair.y, stair.w, stair.h);
  }

  // Handrails along left & right edges
  ctx.strokeStyle = stair.style === 'wood_main' ? '#704422' : '#7a5634';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(stair.x + 3, stair.y);
  ctx.lineTo(stair.x + 3, stair.y + stair.h);
  ctx.moveTo(stair.x + stair.w - 3, stair.y);
  ctx.lineTo(stair.x + stair.w - 3, stair.y + stair.h);
  ctx.stroke();

  // Subtle directional chevron arrows on staircase
  const midX = stair.x + stair.w / 2;
  ctx.strokeStyle = viewingFromUpper ? 'rgba(255,245,220,0.45)' : 'rgba(255,245,220,0.38)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let k = 0; k < 2; k++) {
    const ay = stair.y + stair.h * (k === 0 ? 0.34 : 0.68);
    const dir = stair.style === 'wood_basement' ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(midX - 10, ay - dir * 6);
    ctx.lineTo(midX, ay + dir * 5);
    ctx.lineTo(midX + 10, ay - dir * 6);
    ctx.stroke();
  }

  // Outer stair outline
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(stair.x, stair.y, stair.w, stair.h);

  ctx.restore();
}

export function drawFurniture(
  ctx: CanvasRenderingContext2D,
  f: FurnitureDef,
  powerOn = true,
  crateOpen = false
) {
  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.rotation) ctx.rotate(f.rotation);
  const hw = f.w / 2;
  const hh = f.h / 2;

  ctx.lineWidth = 2.4;
  ctx.strokeStyle = INK;

  // Soft shadow helper
  const shadow = (rw = f.w, rh = f.h, r = 5) => {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.roundRect(-rw / 2 + 3, -rh / 2 + 4, rw, rh, r);
    ctx.fill();
  };

  switch (f.kind) {
    case 'sofa_cream':
    case 'sofa_leather': {
      const base = f.kind === 'sofa_cream' ? '#dfd2ad' : '#6c341f';
      const cushion = f.kind === 'sofa_cream' ? '#ebe0c0' : '#854229';
      shadow(f.w, f.h, 8);
      ctx.fillStyle = base;
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, f.w, f.h, 8);
      ctx.fill();
      ctx.stroke();
      // Backrest & arms
      ctx.fillStyle = base;
      ctx.beginPath();
      ctx.roundRect(-hw + 4, -hh + 3, f.w - 8, f.h * 0.28, 5);
      ctx.fill();
      ctx.stroke();
      // Seat cushions
      ctx.fillStyle = cushion;
      const vertical = f.h > f.w;
      if (vertical) {
        const ch = (f.h - 20) / 3;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.roundRect(-hw + 8, -hh + 10 + i * ch, f.w - 18, ch - 3, 4);
          ctx.fill();
          ctx.stroke();
        }
      } else {
        const cw = (f.w - 20) / 3;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.roundRect(-hw + 10 + i * cw, -hh + 13, cw - 3, f.h - 18, 4);
          ctx.fill();
          ctx.stroke();
        }
      }
      break;
    }

    case 'armchair_cream':
    case 'armchair_leather': {
      const base = f.kind === 'armchair_cream' ? '#dfd2ad' : '#6c341f';
      const cushion = f.kind === 'armchair_cream' ? '#ece1c4' : '#854229';
      shadow(f.w, f.h, 8);
      ctx.fillStyle = base;
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, f.w, f.h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = cushion;
      ctx.beginPath();
      ctx.roundRect(-hw + 9, -hh + 9, f.w - 18, f.h - 14, 5);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'ottoman':
      shadow(f.w, f.h, 7);
      ctx.fillStyle = '#ddd0a9';
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, f.w, f.h, 7);
      ctx.fill();
      ctx.stroke();
      break;

    case 'trunk_brown':
    case 'trunk_arched':
      shadow(f.w, f.h, 4);
      ctx.fillStyle = f.kind === 'trunk_arched' ? '#8c5a32' : '#7f4d2b';
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, f.w, f.h, 4);
      ctx.fill();
      ctx.stroke();
      // Leather straps
      ctx.fillStyle = '#c89b52';
      ctx.fillRect(-hw + 8, -hh, 6, f.h);
      ctx.fillRect(hw - 14, -hh, 6, f.h);
      ctx.fillRect(-hw, -2, f.w, 4);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      break;

    case 'chest_green':
      shadow(f.w, f.h, 3);
      ctx.fillStyle = '#627345';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      ctx.fillStyle = '#4e5c35';
      ctx.fillRect(-hw + 4, -hh + 4, f.w - 8, f.h - 8);
      break;

    case 'table_dining_6':
    case 'table_banquet_8': {
      const seats = f.kind === 'table_dining_6' ? 2 : 4;
      const chairsPerSide = seats;
      const step = (f.w - 28) / chairsPerSide;
      // Draw chairs around table
      ctx.fillStyle = f.kind === 'table_dining_6' ? '#8b5128' : '#4f2c1b';
      for (let i = 0; i < chairsPerSide; i++) {
        const cx = -hw + 14 + step * (i + 0.5);
        ctx.fillRect(cx - 10, -hh - 12, 20, 14);
        ctx.strokeRect(cx - 10, -hh - 12, 20, 14);
        ctx.fillRect(cx - 10, hh - 2, 20, 14);
        ctx.strokeRect(cx - 10, hh - 2, 20, 14);
      }
      if (f.kind === 'table_dining_6') {
        ctx.fillRect(-hw - 12, -10, 14, 20);
        ctx.strokeRect(-hw - 12, -10, 14, 20);
        ctx.fillRect(hw - 2, -10, 14, 20);
        ctx.strokeRect(hw - 2, -10, 14, 20);
      }
      // Tabletop
      shadow(f.w, f.h, 4);
      ctx.fillStyle = f.kind === 'table_dining_6' ? '#9e6234' : '#6a4228';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      // Center runner cloth
      ctx.fillStyle = '#e6dec9';
      ctx.fillRect(-hw + 18, -8, f.w - 36, 16);
      // Centerpiece bowl/candlesticks
      ctx.fillStyle = '#d9d3c3';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'table_side':
      shadow(f.w, f.h, 3);
      ctx.fillStyle = '#c47539';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      // Subtle lamp shade on side table
      ctx.fillStyle = '#fff0b8';
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(hw, hh) * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.stroke();
      break;

    case 'table_console':
    case 'table_work':
      shadow(f.w, f.h, 3);
      ctx.fillStyle = '#9e6a3c';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      break;

    case 'table_sewing':
      shadow(f.w, f.h, 3);
      ctx.fillStyle = '#ad6434';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      // Vintage black sewing machine body
      ctx.fillStyle = '#252629';
      ctx.fillRect(-14, -6, 28, 12);
      ctx.fillStyle = '#cf4035';
      ctx.beginPath();
      ctx.arc(-8, -2, 3, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'desk_secretary':
      shadow(f.w, f.h, 3);
      ctx.fillStyle = '#8b3e24';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      ctx.fillStyle = '#6c2f1b';
      ctx.fillRect(-hw + 3, -hh + 3, f.w - 6, f.h * 0.45);
      break;

    case 'piano':
      shadow(f.w, f.h, 4);
      ctx.fillStyle = '#73381f';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      // White piano keys strip
      ctx.fillStyle = '#f3eee0';
      ctx.fillRect(-hw + 5, hh - 13, f.w - 10, 10);
      ctx.strokeRect(-hw + 5, hh - 13, f.w - 10, 10);
      ctx.fillStyle = '#1f1c1a';
      for (let kx = -hw + 11; kx < hw - 10; kx += 8) {
        ctx.fillRect(kx, hh - 13, 3.5, 6);
      }
      break;

    case 'chair':
    case 'stool':
      shadow(f.w, f.h, f.kind === 'stool' ? f.w / 2 : 4);
      ctx.fillStyle = '#7a4526';
      if (f.kind === 'stool') {
        ctx.beginPath();
        ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, f.w, f.h, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#5c3119';
        ctx.fillRect(-hw + 2, -hh + 2, f.w - 4, 6);
      }
      break;

    case 'coat_rack':
      shadow(f.w, f.h, 4);
      ctx.fillStyle = '#5e341c';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      ctx.fillStyle = '#c8c8be';
      ctx.fillRect(-hw + 6, -hh + 10, f.w - 12, f.h - 20);
      break;

    case 'bookshelf':
      shadow(f.w, f.h, 2);
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      break;

    case 'wardrobe':
      shadow(f.w, f.h, 3);
      ctx.fillStyle = '#7d4a26';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      ctx.strokeStyle = 'rgba(30,18,10,0.5)';
      ctx.beginPath();
      if (f.w >= f.h) {
        ctx.moveTo(0, -hh);
        ctx.lineTo(0, hh);
      } else {
        ctx.moveTo(-hw, 0);
        ctx.lineTo(hw, 0);
      }
      ctx.stroke();
      break;

    case 'dresser':
    case 'credenza':
      shadow(f.w, f.h, 3);
      ctx.fillStyle = f.kind === 'dresser' ? '#b36b33' : '#7b4927';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      break;

    case 'fireplace_stone':
    case 'fireplace_brick':
    case 'fireplace_white': {
      shadow(f.w, f.h, 3);
      const col =
        f.kind === 'fireplace_stone'
          ? '#a99e8d'
          : f.kind === 'fireplace_brick'
          ? '#9e4733'
          : '#e5dfd1';
      ctx.fillStyle = col;
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      // Dark hearth inset
      ctx.fillStyle = '#261f1b';
      if (f.w > f.h) {
        ctx.fillRect(-hw + 14, -hh + 6, f.w - 28, f.h - 12);
      } else {
        ctx.fillRect(-hw + 6, -hh + 14, f.w - 12, f.h - 28);
      }
      break;
    }

    case 'tv_crt':
      shadow(f.w, f.h, 3);
      ctx.fillStyle = '#6c4223';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      ctx.fillStyle = '#333b3e';
      ctx.fillRect(-hw + 3, -hh + 6, f.w * 0.45, f.h - 12);
      break;

    case 'fridge':
      shadow(f.w, f.h, 4);
      ctx.fillStyle = '#ebd98e';
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, f.w, f.h, 4);
      ctx.fill();
      ctx.stroke();
      break;

    case 'stove':
      shadow(f.w, f.h, 3);
      ctx.fillStyle = '#f0ebd9';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      ctx.fillStyle = '#303133';
      [[-10, -7], [10, -7], [-10, 7], [10, 7]].forEach(([bx, by]) => {
        ctx.beginPath();
        ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
        ctx.fill();
      });
      break;

    case 'sink_farm':
    case 'sink_utility':
      shadow(f.w, f.h, 3);
      ctx.fillStyle = '#ded3b9';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      ctx.fillStyle = '#f8f6f0';
      ctx.fillRect(-hw + 6, -hh + 6, f.w - 12, f.h - 12);
      ctx.strokeRect(-hw + 6, -hh + 6, f.w - 12, f.h - 12);
      ctx.fillStyle = '#9aa0a6';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'counter':
      shadow(f.w, f.h, 2);
      ctx.fillStyle = '#d3b07c';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      break;

    case 'washer':
    case 'dryer':
      shadow(f.w, f.h, 4);
      ctx.fillStyle = '#e5cf9c';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      ctx.fillStyle = '#5c4b37';
      ctx.beginPath();
      ctx.arc(hw - 6, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'water_heater':
    case 'green_tank':
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.arc(3, 4, hw, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = f.kind === 'green_tank' ? '#586942' : '#ece7d8';
      ctx.beginPath();
      ctx.arc(0, 0, hw, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, hw * 0.35, 0, Math.PI * 2);
      ctx.stroke();
      break;

    case 'furnace':
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.arc(4, 5, hw, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#624838';
      ctx.beginPath();
      ctx.arc(0, 0, hw, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8b6a56';
      ctx.beginPath();
      ctx.arc(0, 0, hw * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;

    case 'gun_crate':
      shadow(f.w, f.h, 3);
      if (crateOpen) {
        // Opened military crate showing empty padded dark interior
        ctx.fillStyle = '#3b2e1e';
        ctx.fillRect(-hw, -hh, f.w, f.h);
        ctx.strokeRect(-hw, -hh, f.w, f.h);
        ctx.fillStyle = '#1f2326';
        ctx.fillRect(-hw + 5, -hh + 5, f.w - 10, f.h - 10);
        // Opened hinged lid behind crate
        ctx.fillStyle = '#5c4328';
        ctx.fillRect(-hw, -hh - 10, f.w, 10);
        ctx.strokeRect(-hw, -hh - 10, f.w, 10);
      } else {
        // Locked heavy wooden gun crate with iron straps & golden padlock
        ctx.fillStyle = '#6f4e2a';
        ctx.fillRect(-hw, -hh, f.w, f.h);
        ctx.strokeRect(-hw, -hh, f.w, f.h);
        // Wood slats
        ctx.strokeStyle = 'rgba(42, 26, 12, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-hw + 2, -6);
        ctx.lineTo(hw - 2, -6);
        ctx.moveTo(-hw + 2, 6);
        ctx.lineTo(hw - 2, 6);
        ctx.stroke();
        // Iron straps
        ctx.fillStyle = '#2d333b';
        ctx.fillRect(-hw + 8, -hh, 6, f.h);
        ctx.fillRect(hw - 14, -hh, 6, f.h);
        // Bright gold padlock emblem
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -4, 4.5, Math.PI, 0, false);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-6.5, -3.5, 13, 10, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1c1917';
        ctx.beginPath();
        ctx.arc(0, 1.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;

    case 'breaker_box':
      shadow(f.w, f.h, 2);
      ctx.fillStyle = '#5f6368';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      ctx.fillStyle = powerOn ? '#f5b83b' : '#b92c25';
      ctx.fillRect(-6, -4, 12, 8);
      if (powerOn) {
        ctx.fillStyle = 'rgba(255, 224, 110, 0.4)';
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      break;

    case 'toolbox_table':
      shadow(f.w, f.h, 3);
      ctx.fillStyle = '#2d3134';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      ctx.fillStyle = '#a82c25';
      ctx.fillRect(-hw + 8, -hh + 6, f.w - 16, f.h - 14);
      ctx.strokeRect(-hw + 8, -hh + 6, f.w - 16, f.h - 14);
      break;

    case 'rack_metal':
    case 'rack_wood':
    case 'rack_fabric':
      shadow(f.w, f.h, 2);
      ctx.fillStyle = f.kind === 'rack_metal' ? '#585c60' : '#7b5533';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      // Boxes / fabric bolts inside rack
      if (f.kind === 'rack_fabric') {
        const cols = ['#d6c8a8', '#52603c', '#8b5e38', '#dcd1b7'];
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = cols[i];
          ctx.fillRect(-hw + 8 + i * ((f.w - 16) / 4), -hh + 4, (f.w - 22) / 4, f.h - 8);
          ctx.strokeRect(-hw + 8 + i * ((f.w - 16) / 4), -hh + 4, (f.w - 22) / 4, f.h - 8);
        }
      } else {
        ctx.fillStyle = '#b4804a';
        ctx.fillRect(-hw + 4, -hh + 4, f.w - 8, f.h * 0.4);
        ctx.strokeRect(-hw + 4, -hh + 4, f.w - 8, f.h * 0.4);
        ctx.fillStyle = '#8b302a';
        ctx.fillRect(-hw + 4, 2, f.w - 8, f.h * 0.36);
        ctx.strokeRect(-hw + 4, 2, f.w - 8, f.h * 0.36);
      }
      break;

    case 'shelf_linen':
      shadow(f.w, f.h, 2);
      ctx.fillStyle = '#e5dac0';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      ctx.fillStyle = '#f5f1e6';
      ctx.fillRect(-hw + 5, -hh + 6, f.w - 10, f.h - 12);
      break;

    case 'shelf_toys':
      shadow(f.w, f.h, 2);
      ctx.fillStyle = '#e8dfc9';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      ctx.fillStyle = '#cf3b30';
      ctx.fillRect(-16, -6, 18, 12);
      ctx.fillStyle = '#4e7e9e';
      ctx.fillRect(10, -5, 14, 10);
      break;

    case 'clothes_rack':
      ctx.fillStyle = '#8b6844';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      break;

    case 'crate':
    case 'boxes':
      shadow(f.w, f.h, 2);
      ctx.fillStyle = f.kind === 'crate' ? '#8c663d' : '#c09056';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      if (f.kind === 'crate') {
        ctx.beginPath();
        ctx.moveTo(-hw, -hh);
        ctx.lineTo(hw, hh);
        ctx.moveTo(hw, -hh);
        ctx.lineTo(-hw, hh);
        ctx.strokeStyle = 'rgba(38,24,14,0.45)';
        ctx.stroke();
      } else {
        ctx.fillStyle = '#996d3f';
        ctx.fillRect(-hw + 3, -3, f.w - 6, 6);
      }
      break;

    case 'planks':
      ctx.fillStyle = '#c4a270';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      break;

    case 'plant_fern':
    case 'plant_basket': {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.arc(2, 3, hw * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = f.kind === 'plant_fern' ? '#b34c2e' : '#c6a573';
      ctx.beginPath();
      ctx.arc(0, 0, hw * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const leaves = 7;
      ctx.fillStyle = f.kind === 'plant_fern' ? '#498234' : '#3e6e31';
      for (let i = 0; i < leaves; i++) {
        const a = (i / leaves) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * hw * 0.45, Math.sin(a) * hw * 0.45, hw * 0.45, hw * 0.2, a, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      break;
    }

    case 'bed_single_red':
    case 'bed_double_red': {
      shadow(f.w, f.h, 5);
      // Frame
      ctx.fillStyle = f.kind === 'bed_single_red' ? '#9e4722' : '#d8ccb2';
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, f.w, f.h, 4);
      ctx.fill();
      ctx.stroke();
      // Quilt
      ctx.fillStyle = f.kind === 'bed_single_red' ? '#9e6b46' : '#73211b';
      ctx.fillRect(-hw + 4, -hh + 4, f.w - 8, f.h - 8);
      ctx.strokeRect(-hw + 4, -hh + 4, f.w - 8, f.h - 8);
      if (f.kind === 'bed_single_red') {
        // Dark stripe blanket & teddy bear
        ctx.fillStyle = '#33302c';
        ctx.fillRect(-hw + 22, -hh + 4, 24, f.h - 8);
        ctx.fillStyle = '#f1ede4';
        ctx.fillRect(-hw + 6, -hh + 10, 16, f.h - 20);
        ctx.fillStyle = '#d9b576';
        ctx.beginPath();
        ctx.arc(-hw + 28, -4, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Double pillows at North headboard
        ctx.fillStyle = '#efe6d2';
        ctx.fillRect(-hw + 7, -hh + 6, f.w / 2 - 10, 16);
        ctx.strokeRect(-hw + 7, -hh + 6, f.w / 2 - 10, 16);
        ctx.fillRect(3, -hh + 6, f.w / 2 - 10, 16);
        ctx.strokeRect(3, -hh + 6, f.w / 2 - 10, 16);
      }
      break;
    }

    case 'camp_cot':
      shadow(f.w, f.h, 3);
      ctx.fillStyle = '#d2c29d';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      break;

    case 'bathtub':
      shadow(f.w, f.h, 12);
      ctx.fillStyle = '#f5f1e7';
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, f.w, f.h, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#dce7ea';
      ctx.beginPath();
      ctx.roundRect(-hw + 6, -hh + 8, f.w - 12, f.h - 16, 10);
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.stroke();
      break;

    case 'toilet':
      shadow(f.w, f.h, 8);
      ctx.fillStyle = '#f3efe6';
      ctx.beginPath();
      ctx.ellipse(0, 4, hw * 0.85, hh * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#99643c';
      ctx.beginPath();
      ctx.ellipse(0, 4, hw * 0.6, hh * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ece8de';
      ctx.fillRect(-hw + 2, -hh, f.w - 4, 10);
      ctx.strokeRect(-hw + 2, -hh, f.w - 4, 10);
      break;

    case 'mannequin':
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.arc(2, 3, hw, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c8aa7a';
      ctx.beginPath();
      ctx.ellipse(0, 0, hw * 0.9, hh * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;

    case 'radio_table':
      shadow(f.w, f.h, 3);
      ctx.fillStyle = '#735032';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      ctx.fillStyle = '#26292c';
      ctx.fillRect(-18, -10, 36, 20);
      ctx.strokeRect(-18, -10, 36, 20);
      ctx.fillStyle = '#f5ca69';
      ctx.fillRect(-12, -5, 10, 5);
      break;

    case 'rocking_chair':
      shadow(f.w, f.h, 6);
      ctx.strokeStyle = '#efeae0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-hw + 6, -hh);
      ctx.lineTo(-hw + 6, hh);
      ctx.moveTo(hw - 6, -hh);
      ctx.lineTo(hw - 6, hh);
      ctx.stroke();
      ctx.fillStyle = '#ede8de';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fillRect(-hw + 8, -hh + 6, f.w - 16, f.h - 14);
      ctx.strokeRect(-hw + 8, -hh + 6, f.w - 16, f.h - 14);
      break;

    case 'hammock':
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(3, 5, hw, hh * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b97748';
      ctx.beginPath();
      ctx.ellipse(0, 0, hw * 0.85, hh * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#e5dac1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-hw, 0);
      ctx.lineTo(-hw * 0.8, 0);
      ctx.moveTo(hw, 0);
      ctx.lineTo(hw * 0.8, 0);
      ctx.stroke();
      break;

    case 'column_wood':
      shadow(f.w, f.h, 2);
      ctx.fillStyle = '#6c4223';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      break;

    case 'porch_post':
      shadow(f.w, f.h, 2);
      ctx.fillStyle = '#ece8dd';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      break;

    case 'chimney_brick':
      shadow(f.w, f.h, 2);
      ctx.fillStyle = '#8b3c2d';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      break;

    case 'chimney_white':
      shadow(f.w, f.h, 2);
      ctx.fillStyle = '#dcd6c7';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      ctx.fillStyle = '#c5bfb0';
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(hw, hh) * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;

    case 'bulkhead_stairs':
      ctx.fillStyle = '#6c685f';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      ctx.strokeRect(-hw, -hh, f.w, f.h);
      for (let sy = -hh + 12; sy < hh; sy += 14) {
        ctx.beginPath();
        ctx.moveTo(-hw, sy);
        ctx.lineTo(hw, sy);
        ctx.stroke();
      }
      break;

    case 'boots':
      ctx.fillStyle = '#922e25';
      ctx.beginPath();
      ctx.roundRect(-8, -6, 6, 12, 2);
      ctx.roundRect(2, -6, 6, 12, 2);
      ctx.fill();
      ctx.stroke();
      break;

    case 'picture':
      ctx.fillStyle = '#3d2a1b';
      ctx.fillRect(-hw, -hh, f.w, f.h);
      break;
  }

  ctx.restore();
}

export function drawWalls(ctx: CanvasRenderingContext2D, floor: FloorData) {
  ctx.save();
  ctx.lineCap = 'square';
  for (const w of floor.walls) {
    const t = w.thickness ?? 12;
    // Outer dark outline
    ctx.strokeStyle = INK;
    ctx.lineWidth = t + 4;
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
    ctx.stroke();

    // Inner wall fill
    ctx.strokeStyle = w.color ?? '#cfc7b0';
    ctx.lineWidth = t;
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawWindows(
  ctx: CanvasRenderingContext2D,
  windows: WindowDef[],
  floorId?: FloorId,
  boardedWindows?: Set<string>,
  brokenWindows?: Set<string>
) {
  ctx.save();
  for (let wi = 0; wi < windows.length; wi++) {
    const win = windows[wi];
    const dx = win.x2 - win.x1;
    const dy = win.y2 - win.y1;
    const len = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const key = floorId ? `${floorId}:${wi}` : '';
    const isBroken = Boolean(key && brokenWindows?.has(key));
    const isBoarded = Boolean(!isBroken && key && boardedWindows?.has(key));

    ctx.save();
    ctx.translate(win.x1, win.y1);
    ctx.rotate(angle);

    // Outer sill/frame
    ctx.fillStyle = '#e7e2d5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.fillRect(0, -6.5, len, 13);
    ctx.strokeRect(0, -6.5, len, 13);

    if (isBroken) {
      // Shattered open dark frame with tiny jagged glass shards along edges
      ctx.fillStyle = '#182026';
      ctx.fillRect(2, -3.5, len - 4, 7);
      ctx.fillStyle = 'rgba(180, 225, 240, 0.72)';
      ctx.beginPath();
      ctx.moveTo(2, -3.5);
      ctx.lineTo(10, 0);
      ctx.lineTo(2, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(len - 2, -3.5);
      ctx.lineTo(len - 11, -0.5);
      ctx.lineTo(len - 2, 3.5);
      ctx.closePath();
      ctx.fill();
    } else {
      // Glass pane (translucent feel even when boarded so player sees through)
      ctx.fillStyle = isBoarded ? 'rgba(120, 165, 185, 0.55)' : '#8cb6c9';
      ctx.fillRect(2, -3.5, len - 4, 7);

      // Mullion divider
      ctx.strokeStyle = '#efeae0';
      ctx.lineWidth = 2;
      const divs = Math.max(2, Math.floor(len / 48));
      for (let i = 1; i < divs; i++) {
        const mx = (len / divs) * i;
        ctx.beginPath();
        ctx.moveTo(mx, -5);
        ctx.lineTo(mx, 5);
        ctx.stroke();
      }
    }

    // Cream curtains on ends if specified
    if (win.curtains === 'both') {
      ctx.fillStyle = '#ebe3ce';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.fillRect(1, -9, 10, 4.5);
      ctx.strokeRect(1, -9, 10, 4.5);
      ctx.fillRect(len - 11, -9, 10, 4.5);
      ctx.strokeRect(len - 11, -9, 10, 4.5);
    }

    // Nailed wooden planks when boarded up
    if (isBoarded) {
      const drawBoard = (ox: number, oy: number, w: number, rot: number, color: string) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(rot);
        ctx.fillStyle = color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.fillRect(-w / 2, -4, w, 8);
        ctx.strokeRect(-w / 2, -4, w, 8);
        ctx.fillStyle = '#2f3437';
        ctx.beginPath();
        ctx.arc(-w / 2 + 5, 0, 1.5, 0, Math.PI * 2);
        ctx.arc(w / 2 - 5, 0, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawBoard(len / 2, -4.5, len + 10, 0.05, '#a67542');
      drawBoard(len / 2, 4.5, len + 8, -0.06, '#8f6034');
      drawBoard(len / 2, 0, len + 12, 0.14, '#b6834c');
    }

    ctx.restore();
  }
  ctx.restore();
}

export function drawDoor(
  ctx: CanvasRenderingContext2D,
  door: DoorDef,
  isHighlighted: boolean
) {
  const end = getDoorEnd(door);

  ctx.save();

  // Subtle dashed swing arc along shortest angle path when highlighted
  if (isHighlighted) {
    let diff = door.openAngle - door.closedAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ctx.strokeStyle = 'rgba(255, 240, 175, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(door.hingeX, door.hingeY, door.length, door.closedAngle, door.closedAngle + diff, diff < 0);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Door leaf outline (broken doors show splintered shorter stub)
  if (door.isBroken) {
    ctx.save();
    ctx.strokeStyle = 'rgba(92, 58, 30, 0.55)';
    ctx.lineWidth = 5;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(door.hingeX, door.hingeY);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.setLineDash([]);
    // Splintered wood chips on threshold
    const closedEnd = getDoorEnd(door, door.closedAngle);
    ctx.fillStyle = '#926036';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.fillRect((door.hingeX + closedEnd.x) / 2 - 6, (door.hingeY + closedEnd.y) / 2 - 2, 12, 4);
    ctx.strokeRect((door.hingeX + closedEnd.x) / 2 - 6, (door.hingeY + closedEnd.y) / 2 - 2, 12, 4);
    ctx.restore();
    ctx.restore();
    return;
  }

  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(door.hingeX, door.hingeY);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();

  // Door leaf color by style
  let fill = '#f2ede0';
  if (door.style === 'green') fill = '#29422b';
  else if (door.style === 'glass_white' || door.style === 'french') fill = '#d6e3e6';
  else if (door.style === 'cellar_wood') fill = '#5f3c23';
  else if (door.style === 'hatch') fill = '#b8a07a';

  ctx.strokeStyle = fill;
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(door.hingeX, door.hingeY);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();

  // Brass doorknob near free end
  const knobX = door.hingeX + Math.cos(door.angle) * (door.length - 8);
  const knobY = door.hingeY + Math.sin(door.angle) * (door.length - 8);
  ctx.fillStyle = door.isLocked ? '#ef4444' : isHighlighted ? '#ffd95b' : '#c99b44';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(knobX, knobY, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Padlock icon centered on locked doors (when not boarded)
  if (door.isLocked && !door.isBoarded) {
    const midX = (door.hingeX + end.x) / 2;
    const midY = (door.hingeY + end.y) / 2;
    ctx.save();
    ctx.translate(midX, midY);
    // Shackle
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -3.5, 3.5, Math.PI, 0, false);
    ctx.stroke();
    // Lock body
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-5.5, -3.5, 11, 8.5, 2);
    ctx.fill();
    ctx.stroke();
    // Keyhole dot
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, 0.7, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Nailed wooden planks when exterior door is boarded up
  if (door.isBoarded) {
    const midX = (door.hingeX + end.x) / 2;
    const midY = (door.hingeY + end.y) / 2;
    const drawDoorPlank = (offY: number, rotDelta: number, color: string) => {
      ctx.save();
      ctx.translate(midX, midY);
      ctx.rotate(door.angle + rotDelta);
      ctx.fillStyle = color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      const pw = door.length + 10;
      ctx.fillRect(-pw / 2, offY - 3.6, pw, 7.2);
      ctx.strokeRect(-pw / 2, offY - 3.6, pw, 7.2);
      ctx.fillStyle = '#2f3437';
      ctx.beginPath();
      ctx.arc(-pw / 2 + 5, offY, 1.4, 0, Math.PI * 2);
      ctx.arc(pw / 2 - 5, offY, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawDoorPlank(-4.2, 0.05, '#a67542');
    drawDoorPlank(4.2, -0.05, '#8f6034');
    drawDoorPlank(0, 0.14, '#b6834c');
  }

  ctx.restore();
}

export function drawDoorPrompt(
  ctx: CanvasRenderingContext2D,
  door: DoorDef,
  holdProgress?: { kind: 'gentle' | 'board'; ratio: number } | null
) {
  const closedEnd = getDoorEnd(door, door.closedAngle);
  const mx = (door.hingeX + closedEnd.x) / 2;
  const my = (door.hingeY + closedEnd.y) / 2 - 22;

  ctx.save();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let label: string;
  let borderColor: string;
  let textColor: string;
  let barColor = '#38bdf8';

  if (holdProgress?.kind === 'board') {
    label = 'Giữ Q · Đang đóng gỗ...';
    borderColor = 'rgba(251, 191, 36, 0.9)';
    textColor = '#fef08a';
    barColor = '#f59e0b';
  } else if (holdProgress?.kind === 'gentle') {
    label = door.isOpen ? 'Giữ E · Đóng nhẹ...' : 'Giữ E · Mở nhẹ...';
    borderColor = 'rgba(56, 189, 248, 0.9)';
    textColor = '#bae6fd';
    barColor = '#38bdf8';
  } else if (door.isBoarded) {
    label = 'Đã đóng gỗ';
    borderColor = 'rgba(217, 119, 6, 0.85)';
    textColor = '#fde68a';
  } else if (door.isLocked) {
    label = door.isExterior ? 'Đã khóa · L · Mở khóa | Q(2.5s) · Đóng gỗ' : 'Đã khóa · L · Mở khóa';
    borderColor = 'rgba(248, 113, 113, 0.85)';
    textColor = '#fecaca';
  } else if (door.isOpen) {
    label = 'E · Đóng (giữ 1.5s nhẹ)';
    borderColor = 'rgba(255, 240, 190, 0.65)';
    textColor = '#fff5d1';
  } else {
    label = door.isExterior
      ? 'E · Mở (giữ nhẹ) | L · Khóa | Q · Đóng gỗ'
      : 'E · Mở (giữ 1.5s nhẹ) | L · Khóa';
    borderColor = 'rgba(255, 240, 190, 0.65)';
    textColor = '#fff5d1';
  }

  const hasBar = Boolean(holdProgress && holdProgress.ratio > 0);
  const tw = Math.max(120, ctx.measureText(label).width + 18);
  const boxH = hasBar ? 30 : 23;
  ctx.fillStyle = 'rgba(18, 16, 13, 0.92)';
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(mx - tw / 2, my - boxH / 2, tw, boxH, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.fillText(label, mx, hasBar ? my - 4 : my + 0.5);

  if (hasBar && holdProgress) {
    const bw = tw - 16;
    const bx = mx - bw / 2;
    const by = my + 6;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(bx, by, bw, 4);
    ctx.fillStyle = barColor;
    ctx.fillRect(bx, by, bw * Math.min(1, Math.max(0, holdProgress.ratio)), 4);
  }
  ctx.restore();
}

export function drawWindowPrompt(
  ctx: CanvasRenderingContext2D,
  win: WindowDef,
  isBoarded: boolean,
  boardRatio = 0,
  isBroken = false
) {
  const mx = (win.x1 + win.x2) / 2;
  const my = (win.y1 + win.y2) / 2 - 22;

  ctx.save();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const hasBar = boardRatio > 0 && !isBoarded && !isBroken;
  const label = isBroken
    ? 'E · Leo qua cửa sổ (đã vỡ)'
    : isBoarded
    ? 'Đã đóng gỗ (chỉ nhìn xuyên)'
    : hasBar
    ? 'Giữ Q · Đang đóng gỗ...'
    : 'E · Leo qua  |  Giữ Q (2.5s) · Đóng gỗ';
  const tw = Math.max(120, ctx.measureText(label).width + 18);
  const boxH = hasBar ? 30 : 23;

  ctx.fillStyle = 'rgba(18, 16, 13, 0.92)';
  ctx.strokeStyle = isBroken
    ? 'rgba(248, 113, 113, 0.85)'
    : isBoarded
    ? 'rgba(217, 119, 6, 0.85)'
    : 'rgba(251, 191, 36, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(mx - tw / 2, my - boxH / 2, tw, boxH, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isBroken ? '#fecaca' : '#fde68a';
  ctx.fillText(label, mx, hasBar ? my - 4 : my + 0.5);

  if (hasBar) {
    const bw = tw - 16;
    const bx = mx - bw / 2;
    const by = my + 6;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(bx, by, bw, 4);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(bx, by, bw * Math.min(1, Math.max(0, boardRatio)), 4);
  }
  ctx.restore();
}

export function drawHidingPrompt(
  ctx: CanvasRenderingContext2D,
  furn: FurnitureDef,
  isHiding: boolean
) {
  const py = furn.y - furn.h / 2 - 18;
  ctx.save();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const isBed =
    furn.kind === 'bed_single_red' || furn.kind === 'bed_double_red' || furn.kind === 'camp_cot';
  const label = isHiding
    ? 'E · Rời chỗ trốn'
    : isBed
    ? 'E · Trốn dưới giường'
    : 'E · Trốn trong tủ';
  const tw = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(18, 16, 13, 0.92)';
  ctx.strokeStyle = isHiding ? 'rgba(167, 243, 208, 0.85)' : 'rgba(147, 197, 253, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(furn.x - tw / 2, py - 11.5, tw, 23, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isHiding ? '#d1fae5' : '#dbeafe';
  ctx.fillText(label, furn.x, py + 0.5);
  ctx.restore();
}

export function drawWolf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  wolfImg: HTMLImageElement | null,
  stunned: boolean,
  enraged: boolean,
  breakingRatio: number,
  timeSec: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Enraged fiery crimson aura
  if (enraged) {
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 16);
    const ag = ctx.createRadialGradient(0, 0, radius * 0.4, 0, 0, radius * (1.85 + pulse * 0.25));
    ag.addColorStop(0, 'rgba(239, 68, 68, 0.72)');
    ag.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.arc(0, 0, radius * (1.85 + pulse * 0.25), 0, Math.PI * 2);
    ctx.fill();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.arc(2, 3.5, radius + 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Clipped wolf face portrait from user attachment (exact old player size: r = 19)
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.clip();

  if (wolfImg && wolfImg.complete && wolfImg.naturalWidth > 0) {
    // Crop tightly around the grinning wolf face (eyes & teeth centered)
    const iw = wolfImg.naturalWidth;
    const ih = wolfImg.naturalHeight;
    const cropSize = Math.min(iw, ih) * 0.78;
    const sx = (iw - cropSize) * 0.48;
    const sy = Math.max(0, ih * 0.04);
    ctx.drawImage(wolfImg, sx, sy, cropSize, cropSize, -radius, -radius, radius * 2, radius * 2);
  } else {
    ctx.fillStyle = '#1f1b1b';
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-6, -4, 3.5, 0, Math.PI * 2);
    ctx.arc(6, -4, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (stunned) {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.26)';
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  } else if (enraged) {
    ctx.fillStyle = 'rgba(220, 38, 38, 0.25)';
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  }
  ctx.restore();

  // Crisp menacing outline ring
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.lineWidth = enraged ? 3.4 : 2.6;
  ctx.strokeStyle = stunned ? '#facc15' : enraged ? '#ef4444' : '#181010';
  ctx.stroke();

  // Spinning stun stars
  if (stunned) {
    for (let i = 0; i < 3; i++) {
      const a = timeSec * 8 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(a) * (radius + 6);
      const sy = Math.sin(a) * (radius + 6) * 0.55 - radius * 0.45;
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Breaking door/window progress bar over wolf head
  if (breakingRatio > 0) {
    const bw = 42;
    ctx.fillStyle = 'rgba(18, 12, 12, 0.85)';
    ctx.fillRect(-bw / 2, -radius - 13, bw, 6);
    ctx.fillStyle = enraged ? '#ef4444' : '#f97316';
    ctx.fillRect(-bw / 2 + 1, -radius - 12, (bw - 2) * Math.min(1, breakingRatio), 4);
  }

  ctx.restore();
}

export function drawProjectile(ctx: CanvasRenderingContext2D, proj: ThrownProjectile) {
  ctx.save();
  ctx.translate(proj.x, proj.y);
  ctx.rotate(proj.rot);

  if (proj.kind === 'battery') {
    ctx.fillStyle = '#1f2933';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-7, -3.5, 13, 7, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#eab308';
    ctx.fillRect(1, -2.5, 4, 5);
  } else if (proj.kind === 'plank') {
    ctx.fillStyle = '#b47f45';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-12, -3.5, 24, 7, 1.5);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#9ca3af';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawBatteryPickup(
  ctx: CanvasRenderingContext2D,
  battery: BatteryPickup,
  timeSec: number,
  isHighlighted: boolean
) {
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.8 + battery.x * 0.05);

  ctx.save();
  ctx.translate(battery.x, battery.y);

  // Subtle floor glint aura
  const auraR = (isHighlighted ? 21 : 16) + pulse * 3;
  const ag = ctx.createRadialGradient(0, 0, 2, 0, 0, auraR);
  ag.addColorStop(0, isHighlighted ? 'rgba(250, 224, 120, 0.55)' : 'rgba(250, 210, 90, 0.34)');
  ag.addColorStop(1, 'rgba(250, 210, 90, 0)');
  ctx.fillStyle = ag;
  ctx.beginPath();
  ctx.arc(0, 0, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Slight tilt for natural resting look on floor
  ctx.rotate(-0.42);

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.roundRect(-9, -4, 20, 11, 2.5);
  ctx.fill();

  // Main cylindrical battery body (dark green/charcoal vintage cell + copper-gold cap)
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.fillStyle = '#1f2933';
  ctx.beginPath();
  ctx.roundRect(-10, -5.5, 19, 11, 2.2);
  ctx.fill();
  ctx.stroke();

  // Copper/gold positive end band
  ctx.fillStyle = '#eab308';
  ctx.fillRect(2, -4.5, 6, 9);

  // Tiny metallic + nub
  ctx.fillStyle = '#e5e7eb';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.fillRect(9, -2.5, 3.2, 5);
  ctx.strokeRect(9, -2.5, 3.2, 5);

  // Subtle highlight streak
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(-8, -3.5, 14, 2);

  // Crisp highlight ring when in reach
  if (isHighlighted) {
    ctx.rotate(0.42);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

export function drawBatteryPrompt(ctx: CanvasRenderingContext2D, battery: BatteryPickup) {
  const py = battery.y - 24;
  ctx.save();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const label = 'E · Nhặt pin';
  const tw = ctx.measureText(label).width + 16;
  ctx.fillStyle = 'rgba(18, 16, 13, 0.9)';
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.82)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(battery.x - tw / 2, py - 11, tw, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.fillText(label, battery.x, py + 0.5);
  ctx.restore();
}

export function drawPlankPickup(
  ctx: CanvasRenderingContext2D,
  plank: PlankPickup,
  timeSec: number,
  isHighlighted: boolean
) {
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.1 + plank.y * 0.04);

  ctx.save();
  ctx.translate(plank.x, plank.y);

  // Subtle warm wooden glint aura
  const auraR = (isHighlighted ? 26 : 19) + pulse * 3;
  const ag = ctx.createRadialGradient(0, 0, 2, 0, 0, auraR);
  ag.addColorStop(0, isHighlighted ? 'rgba(245, 195, 110, 0.5)' : 'rgba(217, 155, 76, 0.28)');
  ag.addColorStop(1, 'rgba(217, 155, 76, 0)');
  ctx.fillStyle = ag;
  ctx.beginPath();
  ctx.arc(0, 0, auraR, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(0.32);

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.roundRect(-19, -3.5, 40, 11, 2);
  ctx.fill();

  // Plank body
  ctx.fillStyle = '#b47f45';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-20, -5.5, 40, 11, 2);
  ctx.fill();
  ctx.stroke();

  // Wood grain streaks
  ctx.strokeStyle = 'rgba(72, 42, 16, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-16, -2);
  ctx.lineTo(14, -1.6);
  ctx.moveTo(-12, 2);
  ctx.lineTo(16, 2.2);
  ctx.stroke();

  // Nail heads at ends
  ctx.fillStyle = '#3f454a';
  ctx.beginPath();
  ctx.arc(-14.5, 0, 1.7, 0, Math.PI * 2);
  ctx.arc(14.5, 0, 1.7, 0, Math.PI * 2);
  ctx.fill();

  if (isHighlighted) {
    ctx.rotate(-0.32);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

export function drawPlankPrompt(ctx: CanvasRenderingContext2D, plank: PlankPickup) {
  const py = plank.y - 26;
  ctx.save();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const label = 'E · Nhặt ván gỗ';
  const tw = ctx.measureText(label).width + 16;
  ctx.fillStyle = 'rgba(18, 16, 13, 0.9)';
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(plank.x - tw / 2, py - 11, tw, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fde68a';
  ctx.fillText(label, plank.x, py + 0.5);
  ctx.restore();
}

export function drawBreakerPrompt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  powerOn: boolean
) {
  const py = y - 28;
  ctx.save();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const label = powerOn ? 'E · Tắt điện' : 'E · Bật điện';
  const tw = ctx.measureText(label).width + 16;
  ctx.fillStyle = 'rgba(20, 18, 15, 0.88)';
  ctx.strokeStyle = powerOn ? 'rgba(255, 214, 96, 0.78)' : 'rgba(248, 113, 113, 0.78)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - tw / 2, py - 11, tw, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = powerOn ? '#fff2b8' : '#fecaca';
  ctx.fillText(label, x, py + 0.5);
  ctx.restore();
}

export function drawKeyPickup(
  ctx: CanvasRenderingContext2D,
  keyItem: KeyPickup,
  timeSec: number,
  isHighlighted: boolean
) {
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4.2 + keyItem.x * 0.03);
  ctx.save();
  ctx.translate(keyItem.x, keyItem.y);

  // Shimmering golden aura so the single random key feels rewarding to spot
  const auraR = (isHighlighted ? 26 : 20) + pulse * 4;
  const ag = ctx.createRadialGradient(0, 0, 2, 0, 0, auraR);
  ag.addColorStop(0, isHighlighted ? 'rgba(254, 240, 138, 0.85)' : 'rgba(250, 204, 21, 0.55)');
  ag.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = ag;
  ctx.beginPath();
  ctx.arc(0, 0, auraR, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(-0.55);

  // Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(2, 3, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Key shaft & teeth
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(14, 0);
  ctx.moveTo(9, 0);
  ctx.lineTo(9, 5.5);
  ctx.moveTo(13, 0);
  ctx.lineTo(13, 4.5);
  ctx.stroke();

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(14, 0);
  ctx.moveTo(9, 0);
  ctx.lineTo(9, 5.5);
  ctx.moveTo(13, 0);
  ctx.lineTo(13, 4.5);
  ctx.stroke();

  // Key bow (handle ring)
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-9, 0, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.arc(-9, 0, 2.3, 0, Math.PI * 2);
  ctx.fill();

  if (isHighlighted) {
    ctx.rotate(0.55);
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.92)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

export function drawKeyPrompt(ctx: CanvasRenderingContext2D, keyItem: KeyPickup) {
  const py = keyItem.y - 26;
  ctx.save();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const label = 'E · Nhặt chìa khóa';
  const tw = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(18, 16, 13, 0.92)';
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(keyItem.x - tw / 2, py - 11, tw, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.fillText(label, keyItem.x, py + 0.5);
  ctx.restore();
}

export function drawGunCratePrompt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  isOpen: boolean,
  hasKey: boolean
) {
  const py = y - 36;
  ctx.save();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const label = isOpen
    ? 'Thùng đã mở (đã lấy súng)'
    : hasKey
    ? 'E · Mở thùng lấy súng!'
    : 'Thùng súng (cần chìa khóa)';
  const tw = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(18, 16, 13, 0.92)';
  ctx.strokeStyle = isOpen
    ? 'rgba(161, 161, 170, 0.6)'
    : hasKey
    ? 'rgba(250, 204, 21, 0.95)'
    : 'rgba(248, 113, 113, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - tw / 2, py - 11.5, tw, 23, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isOpen ? '#d4d4d8' : hasKey ? '#fef08a' : '#fecaca';
  ctx.fillText(label, x, py + 0.5);
  ctx.restore();
}

export function drawWolfVisionCone(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  angle: number,
  halfSpread: number,
  range: number,
  occluders: Segment[],
  enraged: boolean
) {
  const poly = computeConePolygon(ox, oy, angle, halfSpread, range, occluders, 44);
  if (poly.length < 3) return;

  ctx.save();
  const grad = ctx.createRadialGradient(ox, oy, 10, ox, oy, range);
  if (enraged) {
    grad.addColorStop(0, 'rgba(239, 68, 68, 0.48)');
    grad.addColorStop(0.55, 'rgba(220, 38, 38, 0.24)');
    grad.addColorStop(1, 'rgba(220, 38, 38, 0.03)');
  } else {
    grad.addColorStop(0, 'rgba(239, 68, 68, 0.34)');
    grad.addColorStop(0.55, 'rgba(220, 38, 38, 0.16)');
    grad.addColorStop(1, 'rgba(220, 38, 38, 0.02)');
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(poly[0].x, poly[0].y);
  for (let i = 1; i < poly.length; i++) {
    ctx.lineTo(poly[i].x, poly[i].y);
  }
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = enraged ? 'rgba(248, 113, 113, 0.72)' : 'rgba(239, 68, 68, 0.48)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

export function drawGunTracer(ctx: CanvasRenderingContext2D, tracer: GunTracer) {
  const alpha = Math.max(0, tracer.life / Math.max(0.01, tracer.maxLife));
  ctx.save();
  ctx.strokeStyle = `rgba(254, 240, 138, ${alpha * 0.95})`;
  ctx.lineWidth = 3.2 * alpha + 1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tracer.x1, tracer.y1);
  ctx.lineTo(tracer.x2, tracer.y2);
  ctx.stroke();

  ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(tracer.x1, tracer.y1);
  ctx.lineTo(tracer.x2, tracer.y2);
  ctx.stroke();
  ctx.restore();
}

export function drawBandageStation(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number,
  isHighlighted: boolean
) {
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.8);
  ctx.save();
  ctx.translate(x, y);

  // Subtle soft medical glow so bleeding players can spot it immediately
  const glowR = (isHighlighted ? 30 : 24) + pulse * 4;
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, glowR);
  g.addColorStop(0, isHighlighted ? 'rgba(248, 113, 113, 0.58)' : 'rgba(248, 113, 113, 0.28)');
  g.addColorStop(1, 'rgba(248, 113, 113, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.roundRect(-13, -8, 28, 20, 4);
  ctx.fill();

  // White first-aid bandage pouch
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = isHighlighted ? '#fecaca' : '#1e293b';
  ctx.lineWidth = isHighlighted ? 2.4 : 2;
  ctx.beginPath();
  ctx.roundRect(-14, -10, 28, 20, 4);
  ctx.fill();
  ctx.stroke();

  // Red cross symbol
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(-3, -6.5, 6, 13);
  ctx.fillRect(-6.5, -3, 13, 6);

  if (isHighlighted) {
    ctx.strokeStyle = 'rgba(254, 202, 202, 0.92)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

export function drawBandagePrompt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  isBleeding: boolean
) {
  const py = y - 28;
  ctx.save();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const label = isBleeding ? 'E · Băng bó cầm máu!' : 'E · Lấy băng gạc';
  const tw = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(18, 16, 13, 0.92)';
  ctx.strokeStyle = isBleeding ? 'rgba(248, 113, 113, 0.95)' : 'rgba(226, 232, 240, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - tw / 2, py - 11, tw, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isBleeding ? '#fecaca' : '#f8fafc';
  ctx.fillText(label, x, py + 0.5);
  ctx.restore();
}

export function drawBloodDrop(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  alpha: number
) {
  ctx.save();
  ctx.fillStyle = `rgba(185, 28, 28, ${Math.max(0, Math.min(1, alpha))})`;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPlayerNameTag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  username: string,
  isSelf = false,
  isDead = false,
  bleedSec = 0,
  hp?: number,
  maxHp?: number
) {
  const label = isDead
    ? `${username} (Đã chết)`
    : bleedSec > 0
    ? `${username} · ${Math.ceil(bleedSec)}s`
    : username;
  ctx.save();
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = Math.max(46, ctx.measureText(label).width + 12);
  const tagY = y - 28;
  ctx.fillStyle = isDead
    ? 'rgba(69, 10, 10, 0.88)'
    : bleedSec > 0
    ? 'rgba(127, 29, 29, 0.88)'
    : 'rgba(9, 11, 14, 0.82)';
  ctx.strokeStyle = isDead || bleedSec > 0
    ? 'rgba(248, 113, 113, 0.82)'
    : isSelf
    ? 'rgba(251, 191, 36, 0.65)'
    : 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x - tw / 2, tagY - 9, tw, 18, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isDead || bleedSec > 0 ? '#fecaca' : isSelf ? '#fef08a' : '#f1f5f9';
  ctx.fillText(label, x, tagY + 0.5);

  // Overhead HP bar
  if (!isDead && typeof hp === 'number' && typeof maxHp === 'number' && maxHp > 0) {
    const bw = Math.max(42, tw - 4);
    const bh = 4.5;
    const bx = x - bw / 2;
    const by = tagY - 15;
    const ratio = Math.max(0, Math.min(1, hp / maxHp));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.beginPath();
    ctx.roundRect(bx - 1, by - 1, bw + 2, bh + 2, 2.5);
    ctx.fill();
    ctx.fillStyle =
      ratio > 0.6 ? '#22c55e' : ratio > 0.3 ? '#facc15' : '#ef4444';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw * ratio, bh, 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawRemotePlayer(
  ctx: CanvasRenderingContext2D,
  p: RemotePlayerState,
  playerScale = 0.8,
  customSkin: HTMLCanvasElement | null = null
) {
  if (p.hiding || p.invisible) return;
  const r = 19 * playerScale;
  const handR = 6.8 * playerScale;
  const outlineW = 3 * playerScale;
  const useCustomSkin =
    customSkin !== null && p.username.trim().toLowerCase() === 'phongfemboi';

  ctx.save();
  ctx.translate(p.x, p.y);
  if (!p.alive) ctx.globalAlpha = 0.45;

  // Shadow
  ctx.beginPath();
  ctx.arc(1.8, 2.8, r + 1, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.24)';
  ctx.fill();

  ctx.save();
  ctx.rotate(p.angle);

  // Held flashlight or gun (exact same appearance as local player)
  const handRightX = r * 0.92;
  const handRightY = r * 0.56;
  if (p.holdingGun) {
    ctx.fillStyle = '#1f2937';
    ctx.strokeStyle = '#2b241d';
    ctx.lineWidth = 1.8;
    ctx.fillRect(handRightX, handRightY - 2.8, 22 * playerScale, 5.6);
    ctx.strokeRect(handRightX, handRightY - 2.8, 22 * playerScale, 5.6);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(handRightX - 2, handRightY - 2.4, 5, 4.8);
  } else {
    const lensX = handRightX + 14 * playerScale;
    const lensY = handRightY;
    const length = 22 * playerScale;
    const bodyHalfW = 3.8 * playerScale;
    const headHalfW = 5.4 * playerScale;
    const headLen = 7 * playerScale;
    const backX = lensX - length;
    ctx.fillStyle = '#2d333b';
    ctx.strokeStyle = '#2b241d';
    ctx.lineWidth = 2 * playerScale;
    ctx.beginPath();
    ctx.roundRect(backX, lensY - bodyHalfW, length - headLen + 1, bodyHalfW * 2, 1.6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1c2128';
    ctx.fillRect(backX + 4 * playerScale, lensY - bodyHalfW + 0.8, 5 * playerScale, bodyHalfW * 2 - 1.6);
    ctx.fillStyle = '#545d68';
    ctx.beginPath();
    ctx.roundRect(lensX - headLen, lensY - headHalfW, headLen, headHalfW * 2, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.flashlightOn ? '#fff6c2' : '#768390';
    ctx.beginPath();
    ctx.roundRect(lensX - 1.6 * playerScale, lensY - headHalfW + 1, 2 * playerScale, headHalfW * 2 - 2, 0.7);
    ctx.fill();
  }

  if (!useCustomSkin) {
    // Hands (identical warm skin tone for EVERY other player!)
    const drawH = (hx: number, hy: number) => {
      ctx.beginPath();
      ctx.arc(hx + 1.5, hy + 2, handR + 0.35, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx, hy, handR, 0, Math.PI * 2);
      ctx.fillStyle = '#f8c574';
      ctx.fill();
      ctx.lineWidth = outlineW * 0.85;
      ctx.strokeStyle = '#2b241d';
      ctx.stroke();
    };
    drawH(r * 0.84, -r * 0.66);
    drawH(handRightX, handRightY);

    // Body (identical warm skin, shade, highlight, and outline as local player!)
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = p.alive ? '#f8c574' : '#64748b';
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - 0.6, 0, Math.PI * 2);
    ctx.clip();

    ctx.beginPath();
    ctx.arc(-3.2, -3.2, r * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = '#e5ad59';
    ctx.globalAlpha = 0.28;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(4.4, -3.6, r * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = '#fce0a2';
    ctx.globalAlpha = 0.35;
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.lineWidth = outlineW;
    ctx.strokeStyle = '#2b241d';
    ctx.stroke();
  }

  ctx.restore();

  if (useCustomSkin && customSkin) {
    const aspect = customSkin.width / Math.max(1, customSkin.height);
    const drawH = r * 2.75;
    const drawW = drawH * aspect;
    ctx.drawImage(customSkin, -drawW / 2, -drawH * 0.56, drawW, drawH);
  }

  if (p.frozen) {
    ctx.fillStyle = 'rgba(125, 211, 252, 0.48)';
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.92)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-r - 4, -r - 4, (r + 4) * 2, (r + 4) * 2, 7);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Crisp overhead username tag + HP bar
  drawPlayerNameTag(
    ctx,
    p.x,
    p.y,
    p.username,
    false,
    !p.alive,
    p.bleeding ? p.bleedTimer ?? 30 : 0,
    p.hp,
    p.maxHp
  );
}

export function drawTrees(ctx: CanvasRenderingContext2D, trees: TreeDef[]) {
  ctx.save();
  for (const t of trees) {
    // Shadow beneath tree canopy
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.arc(t.x + 8, t.y + 10, t.r * 0.94, 0, Math.PI * 2);
    ctx.fill();

    if (t.kind === 'pine') {
      // Survev.io layered star-like conifer canopy
      drawStarCanopy(ctx, t.x, t.y, t.r, 11, '#2f5e2e', '#1c3a1c', t.seed);
      drawStarCanopy(ctx, t.x, t.y, t.r * 0.72, 9, '#3e7337', '#21421f', t.seed + 1.3);
      drawStarCanopy(ctx, t.x, t.y, t.r * 0.42, 7, '#518b41', '#284f24', t.seed + 2.6);
    } else if (t.kind === 'oak') {
      // Survev.io lush scalloped deciduous canopy
      drawStarCanopy(ctx, t.x, t.y, t.r, 10, '#4d7f32', '#264319', t.seed, 0.88);
      ctx.fillStyle = '#629c3f';
      ctx.beginPath();
      ctx.arc(t.x - t.r * 0.14, t.y - t.r * 0.14, t.r * 0.48, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Bush
      drawStarCanopy(ctx, t.x, t.y, t.r, 7, '#467430', '#243d19', t.seed, 0.84);
    }
  }
  ctx.restore();
}

function drawStarCanopy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  lobes: number,
  fill: string,
  stroke: string,
  seed: number,
  innerRatio = 0.72
) {
  ctx.beginPath();
  const points = lobes * 2;
  for (let i = 0; i <= points; i++) {
    const a = seed + (i / points) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * innerRatio;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.6;
  ctx.stroke();
}

/**
 * Collect light-blocking segments for a floor (solid walls + closed interior doors).
 * Exterior doors and ALL windows are ALWAYS see-through (even when boarded or closed!).
 */
export function buildLightOccluders(
  floor: FloorData,
  doors: DoorDef[]
): Segment[] {
  const segs: Segment[] = [];
  for (const w of floor.walls) {
    if (w.blocksLight === false) continue;
    segs.push({ x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2 });
  }
  for (const d of doors) {
    if (d.floor !== floor.id) continue;
    if (d.isBroken || d.isExterior || d.style === 'glass_white' || d.style === 'french' || d.style === 'hatch') {
      continue;
    }
    const end = getDoorEnd(d);
    segs.push({ x1: d.hingeX, y1: d.hingeY, x2: end.x, y2: end.y });
  }
  return segs;
}

/** Fast watertight ray-segment intersection returning parametric t along ray (origin + dir * t) */
function rayIntersectSegment(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  s: Segment,
  maxDist: number
): number {
  const sx = s.x2 - s.x1;
  const sy = s.y2 - s.y1;
  const denom = dx * sy - dy * sx;
  if (Math.abs(denom) < 1e-6) return maxDist;
  const qpx = s.x1 - ox;
  const qpy = s.y1 - oy;
  const t = (qpx * sy - qpy * sx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;
  // Tiny endpoint tolerance eliminates pinhole leaks at wall corners/joints
  if (t >= 0 && t < maxDist && u >= -0.002 && u <= 1.002) {
    return t;
  }
  return maxDist;
}

/**
 * Clamp the flashlight raycast origin from player center (px, py) toward lens (tx, ty)
 * so the origin can NEVER poke through a solid wall or closed door when hugging walls.
 */
export function clampLightOrigin(
  px: number,
  py: number,
  tx: number,
  ty: number,
  occluders: Segment[],
  margin = 9
): { x: number; y: number; blocked: boolean } {
  const vx = tx - px;
  const vy = ty - py;
  const dist = Math.hypot(vx, vy);
  if (dist < 1e-4) return { x: px, y: py, blocked: false };
  const dx = vx / dist;
  const dy = vy / dist;

  let bestT = dist;
  let blocked = false;
  for (let i = 0; i < occluders.length; i++) {
    const t = rayIntersectSegment(px, py, dx, dy, occluders[i], bestT);
    if (t < bestT) {
      bestT = t;
      blocked = true;
    }
  }

  if (blocked) {
    const safeT = Math.max(0, bestT - margin);
    return { x: px + dx * safeT, y: py + dy * safeT, blocked: true };
  }
  return { x: tx, y: ty, blocked: false };
}

/**
 * Build a 360° wall-occluded visibility polygon around the player so the
 * personal ambient halo never bleeds across walls or closed doors.
 */
export function computeHaloPolygon(
  ox: number,
  oy: number,
  maxDist: number,
  occluders: Segment[],
  rayCount = 72
): Array<{ x: number; y: number }> {
  const bound = maxDist + 40;
  const local: Segment[] = [];
  for (let i = 0; i < occluders.length; i++) {
    const s = occluders[i];
    if (
      Math.max(s.x1, s.x2) < ox - bound ||
      Math.min(s.x1, s.x2) > ox + bound ||
      Math.max(s.y1, s.y2) < oy - bound ||
      Math.min(s.y1, s.y2) > oy + bound
    ) {
      continue;
    }
    local.push(s);
  }

  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < rayCount; i++) {
    const a = (i / rayCount) * Math.PI * 2;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let bestT = maxDist;
    for (let j = 0; j < local.length; j++) {
      const t = rayIntersectSegment(ox, oy, dx, dy, local[j], bestT);
      if (t < bestT) bestT = t;
    }
    pts.push({ x: ox + dx * bestT, y: oy + dy * bestT });
  }
  return pts;
}

export function computeConePolygon(
  ox: number,
  oy: number,
  aimAngle: number,
  halfSpread: number,
  maxDist: number,
  occluders: Segment[],
  rayCount = 64
): Array<{ x: number; y: number }> {
  // Filter to only segments roughly near origin
  const bound = maxDist + 60;
  const local: Segment[] = [];
  for (let i = 0; i < occluders.length; i++) {
    const s = occluders[i];
    if (
      Math.max(s.x1, s.x2) < ox - bound ||
      Math.min(s.x1, s.x2) > ox + bound ||
      Math.max(s.y1, s.y2) < oy - bound ||
      Math.min(s.y1, s.y2) > oy + bound
    ) {
      continue;
    }
    local.push(s);
  }

  const pts: Array<{ x: number; y: number }> = [{ x: ox, y: oy }];
  for (let i = 0; i <= rayCount; i++) {
    const a = aimAngle - halfSpread + (i / rayCount) * halfSpread * 2;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let bestT = maxDist;
    for (let j = 0; j < local.length; j++) {
      const t = rayIntersectSegment(ox, oy, dx, dy, local[j], bestT);
      if (t < bestT) bestT = t;
    }
    pts.push({ x: ox + dx * bestT, y: oy + dy * bestT });
  }
  return pts;
}

export function drawFloorScene(
  ctx: CanvasRenderingContext2D,
  floorId: FloorId,
  floor: FloorData,
  doors: DoorDef[],
  stairs: StairDef[],
  trees: TreeDef[],
  highlightedDoorId: string | null,
  alpha: number,
  powerOn = true,
  batteries: BatteryPickup[] = [],
  highlightedBatteryId: string | null = null,
  timeSec = 0,
  planks: PlankPickup[] = [],
  highlightedPlankId: string | null = null,
  boardedWindows?: Set<string>,
  brokenWindows?: Set<string>,
  keyPickup: KeyPickup | null = null,
  highlightedKey = false,
  atticCrateOpen = false
) {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Floor zones
  for (const zone of floor.zones) {
    drawFloorZone(ctx, zone);
  }

  // Rugs
  for (const rug of floor.rugs) {
    drawRug(ctx, rug);
  }

  // Staircases visible from this floor (BOTH lower and upper ends always show their stairs!)
  for (const st of stairs) {
    if (st.lowerFloor === floorId) {
      drawStaircase(ctx, st, false);
    } else if (st.upperFloor === floorId) {
      drawStaircase(ctx, st, true);
    }
  }

  // Furniture
  for (const furn of floor.furniture) {
    drawFurniture(ctx, furn, powerOn, furn.kind === 'gun_crate' ? atticCrateOpen : false);
  }

  // Random battery pickups on this floor
  for (const bat of batteries) {
    if (bat.floor === floorId) {
      drawBatteryPickup(ctx, bat, timeSec, bat.id === highlightedBatteryId);
    }
  }

  // Random wooden plank pickups on this floor
  for (const plank of planks) {
    if (plank.floor === floorId) {
      drawPlankPickup(ctx, plank, timeSec, plank.id === highlightedPlankId);
    }
  }

  // Single random golden key for attic gun crate
  if (keyPickup && keyPickup.floor === floorId) {
    drawKeyPickup(ctx, keyPickup, timeSec, highlightedKey);
  }

  // Walls
  drawWalls(ctx, floor);

  // Windows (climbable unless boarded; broken windows show shattered glass)
  drawWindows(ctx, floor.windows, floorId, boardedWindows, brokenWindows);

  // Doors belonging to this floor
  for (const d of doors) {
    if (d.floor === floorId) {
      drawDoor(ctx, d, d.id === highlightedDoorId);
    }
  }

  // Trees around the house on Floor 1
  if (floorId === 'f1') {
    drawTrees(ctx, trees);
  }

  ctx.restore();
}
