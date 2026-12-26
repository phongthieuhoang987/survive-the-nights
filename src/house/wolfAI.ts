import { BASEMENT_DOOR_POS, FLOORS, FOREST_RADIUS_PX, STAIRS, WORLD_SCALE } from './houseData';
import type { DoorDef, FloorData, FloorId, Segment, TreeDef, WindowDef } from './types';

export const WOLF_RADIUS = 19 * 1.3; // 24.7px (30% larger than old unscaled player)
export const WOLF_BASE_SPEED = Math.round(148 * 0.7); // 104 px/s (30% slower)
export const WOLF_ENRAGED_MULT = 1.3; // +30% faster when enraged!
export const WOLF_STUN_SEC = 0.75;
export const WOLF_ENRAGE_SEC = 3.0;
export const WOLF_PROWL_SEC = 30; // prowls outside 30s before entering
export const WOLF_DOOR_OPEN_SEC = 2.0; // opening unlocked door takes 2s
export const WOLF_DOOR_BREAK_SEC = 5.0; // breaking normal door takes 5s
export const WOLF_WINDOW_BREAK_SEC = 3.0; // breaking window takes 3s
export const WOLF_LOCKED_DOOR_BREAK_SEC = 4.0; // breaking locked door takes 4s
export const WOLF_SEEN_FREEZE_SEC = 2.0; // pauses 2s when seen before moving
export const WOLF_BREAKER_OFF_CHANCE = 0.55; // 55% chance to break/turn OFF breaker in basement
export const WOLF_FOV_HALF_ANGLE = 0.85; // ~97° total forward vision cone (NOT 360°)
export const WOLF_SIGHT_RANGE = 520;

export interface PatrolNode {
  floor: FloorId;
  x: number;
  y: number;
  /** Optional tag for special behavior */
  tag?: 'basement_entry' | 'to_basement' | 'to_f1_from_basement' | 'to_f2' | 'to_f1_from_f2';
}

const s = WORLD_SCALE;

/**
 * Exterior perimeter route outside Floor 1 walls and porch railings.
 * Wolf circles around the house for ~45 seconds before choosing a breach target.
 */
export const WOLF_OUTSIDE_PROWL_ROUTE: Array<{ x: number; y: number }> = [
  { x: -490 * s, y: 420 * s }, // South-West yard
  { x: -20 * s, y: 418 * s },  // In front of front porch steps
  { x: 525 * s, y: 420 * s },  // South-East yard
  { x: 530 * s, y: 65 * s },   // East yard (outside Living Room)
  { x: 485 * s, y: -295 * s }, // North-East yard (outside Mudroom)
  { x: 290 * s, y: -595 * s }, // North-East behind TV Room
  { x: -415 * s, y: -595 * s },// North-West behind TV Room
  { x: -475 * s, y: -300 * s },// North-West yard (outside Kitchen)
  { x: -815 * s, y: -265 * s },// Far West north of Sunroom
  { x: -820 * s, y: -10 * s }, // Far West south of Sunroom
  { x: -490 * s, y: 65 * s },  // West yard (outside Piano Room)
];

/**
 * Full deterministic patrol loop matching the requested order:
 * Floor 1 rooms -> Basement (25% chance to flip breaker OFF!) -> Floor 2 rooms -> Loop back to Floor 1.
 * NEVER enters Attic!
 */
export const WOLF_PATROL_ROUTE: PatrolNode[] = [
  // === FLOOR 1 ===
  { floor: 'f1', x: -20 * s, y: 185 * s }, // Front hallway inside front door
  { floor: 'f1', x: -16 * s, y: 120 * s },
  { floor: 'f1', x: 75 * s, y: 192 * s }, // Hallway near Living Room door
  { floor: 'f1', x: 165 * s, y: 192 * s }, // Living Room
  { floor: 'f1', x: 300 * s, y: 118 * s },
  { floor: 'f1', x: 165 * s, y: 192 * s },
  { floor: 'f1', x: 75 * s, y: 192 * s },
  { floor: 'f1', x: -16 * s, y: 118 * s },
  { floor: 'f1', x: -21 * s, y: 80 * s }, // Hallway near Piano door
  { floor: 'f1', x: -135 * s, y: 80 * s }, // Piano Room
  { floor: 'f1', x: -21 * s, y: 80 * s },
  { floor: 'f1', x: -16 * s, y: -165 * s }, // Hallway near Kitchen & Mudroom
  { floor: 'f1', x: 240 * s, y: -175 * s }, // Mudroom
  { floor: 'f1', x: 205 * s, y: -62 * s }, // Laundry
  { floor: 'f1', x: 240 * s, y: -175 * s },
  { floor: 'f1', x: -16 * s, y: -165 * s },
  { floor: 'f1', x: -21 * s, y: -330 * s }, // TV Room / Back Den
  { floor: 'f1', x: -155 * s, y: -350 * s },
  { floor: 'f1', x: -155 * s, y: -165 * s }, // Kitchen
  { floor: 'f1', x: -365 * s, y: -130 * s }, // Near Sunroom glass door
  { floor: 'f1', x: -490 * s, y: -130 * s }, // Sunroom
  { floor: 'f1', x: -155 * s, y: -165 * s },
  { floor: 'f1', x: -16 * s, y: -165 * s },

  // === TO BASEMENT ===
  { floor: 'f1', x: 68 * s, y: -138 * s }, // Outside basement door
  { floor: 'f1', x: 68 * s, y: -115 * s, tag: 'to_basement' }, // Walk smoothly down basement stairs
  { floor: 'basement', x: 68 * s, y: 205 * s }, // Near breaker box
  { floor: 'basement', x: -200 * s, y: 185 * s },
  { floor: 'basement', x: 200 * s, y: -115 * s },
  { floor: 'basement', x: 68 * s, y: 122 * s, tag: 'to_f1_from_basement' }, // Walk smoothly up basement stairs

  // === BACK TO F1 -> UP TO FLOOR 2 ===
  { floor: 'f1', x: 68 * s, y: -140 * s },
  { floor: 'f1', x: -16 * s, y: -140 * s },
  { floor: 'f1', x: -16 * s, y: 155 * s }, // Walk around to foot of main stairs
  { floor: 'f1', x: 68 * s, y: 142 * s, tag: 'to_f2' }, // Walk smoothly up main stairs

  // === FLOOR 2 ===
  { floor: 'f2', x: 68 * s, y: -145 * s }, // North landing
  { floor: 'f2', x: -16 * s, y: -165 * s }, // Near Kids door
  { floor: 'f2', x: -195 * s, y: -165 * s }, // Kids Bedroom
  { floor: 'f2', x: -16 * s, y: -165 * s },
  { floor: 'f2', x: -16 * s, y: 52 * s }, // Near Bathroom door
  { floor: 'f2', x: -135 * s, y: 40 * s }, // Bathroom
  { floor: 'f2', x: -16 * s, y: 52 * s },
  { floor: 'f2', x: -16 * s, y: 152 * s }, // Near Master door
  { floor: 'f2', x: -145 * s, y: 165 * s }, // Master Bedroom
  { floor: 'f2', x: -16 * s, y: 152 * s },
  { floor: 'f2', x: 60 * s, y: 192 * s }, // Near Sewing door
  { floor: 'f2', x: 256 * s, y: 180 * s }, // Sewing Bedroom
  { floor: 'f2', x: 256 * s, y: -42 * s }, // Fabric Storage Room
  { floor: 'f2', x: 256 * s, y: 180 * s },
  { floor: 'f2', x: 60 * s, y: 192 * s },
  { floor: 'f2', x: -16 * s, y: 152 * s },
  { floor: 'f2', x: -16 * s, y: -145 * s },
  { floor: 'f2', x: 68 * s, y: -128 * s, tag: 'to_f1_from_f2' }, // Walk smoothly down main stairs to Floor 1!
];

export interface BreachTarget {
  type: 'door' | 'window';
  door?: DoorDef;
  win?: WindowDef;
  winKey?: string;
  /** Exterior standing spot where wolf approaches & breaks */
  outsideX: number;
  outsideY: number;
  /** Interior landing spot once broken / climbed through */
  insideX: number;
  insideY: number;
}

/** Pick a random Floor 1 exterior door or window for the wolf to breach into the house */
export function pickRandomF1BreachTarget(
  doors: DoorDef[],
  brokenWindows: Set<string>
): BreachTarget {
  const candidates: BreachTarget[] = [];

  // Exterior F1 doors (skip secondary French leaf so wolf picks cleanly once per pair)
  const extDoors = doors.filter(
    (d) =>
      d.floor === 'f1' &&
      d.isExterior &&
      d.id !== 'f1_tv_french_1b' &&
      d.id !== 'f1_tv_french_2b'
  );

  for (const d of extDoors) {
    const mx = d.hingeX + Math.cos(d.closedAngle) * (d.length / 2);
    const my = d.hingeY + Math.sin(d.closedAngle) * (d.length / 2);
    let ox = mx;
    let oy = my;
    let ix = mx;
    let iy = my;

    if (d.id === 'f1_front') {
      oy = my + 42;
      iy = my - 46;
    } else if (d.id === 'f1_mudroom_back_green' || d.id.startsWith('f1_tv_french')) {
      oy = my - 42;
      iy = my + 46;
    } else if (d.id === 'f1_sunroom_ext') {
      ox = mx - 42;
      ix = mx + 46;
    }

    candidates.push({
      type: 'door',
      door: d,
      outsideX: ox,
      outsideY: oy,
      insideX: ix,
      insideY: iy,
    });
  }

  // Floor 1 exterior windows
  const f1Wins = FLOORS.f1.windows;
  for (let wi = 0; wi < f1Wins.length; wi++) {
    const w = f1Wins[wi];
    const winKey = `f1:${wi}`;
    if (brokenWindows.has(winKey)) continue;
    const mx = (w.x1 + w.x2) / 2;
    const my = (w.y1 + w.y2) / 2;
    let ox = mx;
    let oy = my;
    let ix = mx;
    let iy = my;

    if (w.side === 'south') {
      oy = my + 40;
      iy = my - 48;
    } else if (w.side === 'north') {
      oy = my - 40;
      iy = my + 48;
    } else if (w.side === 'east') {
      ox = mx + 40;
      ix = mx - 48;
    } else if (w.side === 'west') {
      ox = mx - 40;
      ix = mx + 48;
    }

    candidates.push({
      type: 'window',
      win: w,
      winKey,
      outsideX: ox,
      outsideY: oy,
      insideX: ix,
      insideY: iy,
    });
  }

  return candidates[Math.floor(Math.random() * candidates.length)] ?? candidates[0];
}

export function spawnWolfInForest(): { x: number; y: number } {
  // Spawn randomly from any 360° direction around the forest treeline
  const angle = Math.random() * Math.PI * 2;
  const dist = FOREST_RADIUS_PX * (0.86 + Math.random() * 0.08);
  return {
    x: BASEMENT_DOOR_POS.x + Math.cos(angle) * dist,
    y: BASEMENT_DOOR_POS.y + Math.sin(angle) * dist,
  };
}

export function getNearestOutsideProwlIndex(x: number, y: number): number {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < WOLF_OUTSIDE_PROWL_ROUTE.length; i++) {
    const pt = WOLF_OUTSIDE_PROWL_ROUTE[i];
    const d = Math.hypot(pt.x - x, pt.y - y);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function pointToSegDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * vx + (py - y1) * vy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
}

function resolveCircleSeg(
  px: number,
  py: number,
  radius: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  halfThickness: number
): { x: number; y: number } {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-6) return { x: px, y: py };

  let t = ((px - x1) * vx + (py - y1) * vy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;

  const cx = x1 + t * vx;
  const cy = y1 + t * vy;
  const dx = px - cx;
  const dy = py - cy;
  const distSq = dx * dx + dy * dy;
  const minDist = radius + halfThickness;

  if (distSq < minDist * minDist) {
    if (distSq < 1e-6) {
      const len = Math.sqrt(lenSq);
      return { x: px + (-vy / len) * minDist, y: py + (vx / len) * minDist };
    }
    const dist = Math.sqrt(distSq);
    const push = minDist - dist;
    return {
      x: px + (dx / dist) * push,
      y: py + (dy / dist) * push,
    };
  }
  return { x: px, y: py };
}

/**
 * Push the wolf out of all solid walls, windows, closed doors (except ignored doors),
 * and forest tree trunks so the wolf can NEVER run through walls!
 */
export function resolveWolfCollisions(
  x: number,
  y: number,
  radius: number,
  floor: FloorData,
  doors: DoorDef[],
  trees: TreeDef[],
  ignoreDoorId?: string
): { x: number; y: number } {
  let px = x;
  let py = y;

  for (let pass = 0; pass < 3; pass++) {
    // Solid walls
    for (let i = 0; i < floor.walls.length; i++) {
      const w = floor.walls[i];
      const res = resolveCircleSeg(
        px,
        py,
        radius,
        w.x1,
        w.y1,
        w.x2,
        w.y2,
        (w.thickness ?? 12) / 2
      );
      px = res.x;
      py = res.y;
    }

    // Solid windows
    for (let i = 0; i < floor.windows.length; i++) {
      const win = floor.windows[i];
      const res = resolveCircleSeg(px, py, radius, win.x1, win.y1, win.x2, win.y2, 6.5);
      px = res.x;
      py = res.y;
    }

    // Closed & unbroken doors block wolf until opened/broken
    for (let i = 0; i < doors.length; i++) {
      const d = doors[i];
      if (d.floor !== floor.id || d.isOpen || d.isBroken || d.style === 'hatch') continue;
      if (ignoreDoorId && d.id === ignoreDoorId) continue;
      const ex = d.hingeX + Math.cos(d.angle) * d.length;
      const ey = d.hingeY + Math.sin(d.angle) * d.length;
      const res = resolveCircleSeg(px, py, radius, d.hingeX, d.hingeY, ex, ey, 5.5);
      px = res.x;
      py = res.y;
    }

    // Forest trees on Floor 1
    if (floor.id === 'f1') {
      for (let i = 0; i < trees.length; i++) {
        const t = trees[i];
        if (t.kind === 'bush') continue;
        const dx = px - t.x;
        const dy = py - t.y;
        const minDist = radius + t.trunkR;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDist * minDist && distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const push = minDist - dist;
          px += (dx / dist) * push;
          py += (dy / dist) * push;
        }
      }
    }
  }

  return { x: px, y: py };
}

/**
 * Lightweight static BFS navigation grid per floor so the wolf always steers
 * cleanly around walls, windows, and porch railings through real doorways!
 */
export interface NavGrid {
  minX: number;
  minY: number;
  cellSize: number;
  cols: number;
  rows: number;
  blocked: Uint8Array;
}

const NAV_CELL = 24;

export function buildNavGrid(floor: FloorData, trees: TreeDef[]): NavGrid {
  // Bounds cover full house interior + outer yard (enough for forest spawn & prowling)
  const pad = floor.id === 'f1' ? 1680 : 120;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const w of floor.walls) {
    if (w.x1 < minX) minX = w.x1;
    if (w.x2 < minX) minX = w.x2;
    if (w.y1 < minY) minY = w.y1;
    if (w.y2 < minY) minY = w.y2;
    if (w.x1 > maxX) maxX = w.x1;
    if (w.x2 > maxX) maxX = w.x2;
    if (w.y1 > maxY) maxY = w.y1;
    if (w.y2 > maxY) maxY = w.y2;
  }

  if (floor.id === 'f1') {
    minX = Math.min(minX, BASEMENT_DOOR_POS.x - pad);
    minY = Math.min(minY, BASEMENT_DOOR_POS.y - pad);
    maxX = Math.max(maxX, BASEMENT_DOOR_POS.x + pad);
    maxY = Math.max(maxY, BASEMENT_DOOR_POS.y + pad);
  } else {
    minX -= pad;
    minY -= pad;
    maxX += pad;
    maxY += pad;
  }

  const cols = Math.ceil((maxX - minX) / NAV_CELL);
  const rows = Math.ceil((maxY - minY) / NAV_CELL);
  const blocked = new Uint8Array(cols * rows);

  // Use a modest clearance so every ~70px doorway remains cleanly passable
  const wallPad = 12;

  for (let i = 0; i < floor.walls.length; i++) {
    const w = floor.walls[i];
    const halfT = (w.thickness ?? 12) / 2 + wallPad;
    const c0 = Math.max(0, Math.floor((Math.min(w.x1, w.x2) - halfT - minX) / NAV_CELL));
    const c1 = Math.min(cols - 1, Math.floor((Math.max(w.x1, w.x2) + halfT - minX) / NAV_CELL));
    const r0 = Math.max(0, Math.floor((Math.min(w.y1, w.y2) - halfT - minY) / NAV_CELL));
    const r1 = Math.min(rows - 1, Math.floor((Math.max(w.y1, w.y2) + halfT - minY) / NAV_CELL));
    for (let r = r0; r <= r1; r++) {
      const cy = minY + (r + 0.5) * NAV_CELL;
      for (let c = c0; c <= c1; c++) {
        const cx = minX + (c + 0.5) * NAV_CELL;
        if (pointToSegDist(cx, cy, w.x1, w.y1, w.x2, w.y2) <= halfT) {
          blocked[r * cols + c] = 1;
        }
      }
    }
  }

  for (let i = 0; i < floor.windows.length; i++) {
    const win = floor.windows[i];
    const halfT = 6.5 + wallPad;
    const c0 = Math.max(0, Math.floor((Math.min(win.x1, win.x2) - halfT - minX) / NAV_CELL));
    const c1 = Math.min(cols - 1, Math.floor((Math.max(win.x1, win.x2) + halfT - minX) / NAV_CELL));
    const r0 = Math.max(0, Math.floor((Math.min(win.y1, win.y2) - halfT - minY) / NAV_CELL));
    const r1 = Math.min(rows - 1, Math.floor((Math.max(win.y1, win.y2) + halfT - minY) / NAV_CELL));
    for (let r = r0; r <= r1; r++) {
      const cy = minY + (r + 0.5) * NAV_CELL;
      for (let c = c0; c <= c1; c++) {
        const cx = minX + (c + 0.5) * NAV_CELL;
        if (pointToSegDist(cx, cy, win.x1, win.y1, win.x2, win.y2) <= halfT) {
          blocked[r * cols + c] = 1;
        }
      }
    }
  }

  if (floor.id === 'f1') {
    for (let i = 0; i < trees.length; i++) {
      const t = trees[i];
      if (t.kind === 'bush') continue;
      const rad = t.trunkR + 10;
      const c0 = Math.max(0, Math.floor((t.x - rad - minX) / NAV_CELL));
      const c1 = Math.min(cols - 1, Math.floor((t.x + rad - minX) / NAV_CELL));
      const r0 = Math.max(0, Math.floor((t.y - rad - minY) / NAV_CELL));
      const r1 = Math.min(rows - 1, Math.floor((t.y + rad - minY) / NAV_CELL));
      for (let r = r0; r <= r1; r++) {
        const cy = minY + (r + 0.5) * NAV_CELL;
        for (let c = c0; c <= c1; c++) {
          const cx = minX + (c + 0.5) * NAV_CELL;
          if (Math.hypot(cx - t.x, cy - t.y) <= rad) {
            blocked[r * cols + c] = 1;
          }
        }
      }
    }
  }

  return { minX, minY, cellSize: NAV_CELL, cols, rows, blocked };
}

function findNearestOpenCell(
  grid: NavGrid,
  c: number,
  r: number
): { c: number; r: number } | null {
  const cc = Math.max(0, Math.min(grid.cols - 1, c));
  const rr = Math.max(0, Math.min(grid.rows - 1, r));
  if (!grid.blocked[rr * grid.cols + cc]) return { c: cc, r: rr };
  for (let rad = 1; rad <= 6; rad++) {
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
        const nc = cc + dc;
        const nr = rr + dr;
        if (nc >= 0 && nc < grid.cols && nr >= 0 && nr < grid.rows) {
          if (!grid.blocked[nr * grid.cols + nc]) return { c: nc, r: nr };
        }
      }
    }
  }
  return null;
}

/**
 * Find a collision-free waypoint path around walls/windows using 8-way BFS.
 * Diagonal steps prevent corner-cutting through blocked cells.
 */
export function computeWolfPath(
  grid: NavGrid,
  sx: number,
  sy: number,
  tx: number,
  ty: number
): Array<{ x: number; y: number }> {
  const startRawC = Math.floor((sx - grid.minX) / grid.cellSize);
  const startRawR = Math.floor((sy - grid.minY) / grid.cellSize);
  const goalRawC = Math.floor((tx - grid.minX) / grid.cellSize);
  const goalRawR = Math.floor((ty - grid.minY) / grid.cellSize);

  const start = findNearestOpenCell(grid, startRawC, startRawR);
  const goal = findNearestOpenCell(grid, goalRawC, goalRawR);
  if (!start || !goal) return [{ x: tx, y: ty }];
  if (start.c === goal.c && start.r === goal.r) return [{ x: tx, y: ty }];

  const total = grid.cols * grid.rows;
  const visited = new Uint8Array(total);
  const parent = new Int32Array(total).fill(-1);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const startIdx = start.r * grid.cols + start.c;
  const goalIdx = goal.r * grid.cols + goal.c;
  visited[startIdx] = 1;
  queue[tail++] = startIdx;

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];

  let found = false;
  while (head < tail) {
    const cur = queue[head++];
    if (cur === goalIdx) {
      found = true;
      break;
    }
    const r = Math.floor(cur / grid.cols);
    const c = cur - r * grid.cols;

    for (let i = 0; i < 8; i++) {
      const dc = dirs[i][0];
      const dr = dirs[i][1];
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nc >= grid.cols || nr < 0 || nr >= grid.rows) continue;
      const nIdx = nr * grid.cols + nc;
      if (visited[nIdx] || grid.blocked[nIdx]) continue;
      // Prevent cutting corners diagonally through walls
      if (dc !== 0 && dr !== 0) {
        if (grid.blocked[r * grid.cols + nc] || grid.blocked[nr * grid.cols + c]) continue;
      }
      visited[nIdx] = 1;
      parent[nIdx] = cur;
      queue[tail++] = nIdx;
    }
  }

  if (!found) return [{ x: tx, y: ty }];

  // Reconstruct cell centers from goal back to start
  const rev: Array<{ x: number; y: number }> = [];
  let cur = goalIdx;
  while (cur !== -1 && cur !== startIdx) {
    const r = Math.floor(cur / grid.cols);
    const c = cur - r * grid.cols;
    rev.push({
      x: grid.minX + (c + 0.5) * grid.cellSize,
      y: grid.minY + (r + 0.5) * grid.cellSize,
    });
    cur = parent[cur];
  }
  rev.reverse();

  // Replace last waypoint with exact target and downsample intermediate straight runs
  if (rev.length > 0) {
    const simplified: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < rev.length; i++) {
      if (i === 0 || i === rev.length - 1 || i % 2 === 0) {
        simplified.push(rev[i]);
      }
    }
    simplified[simplified.length - 1] = { x: tx, y: ty };
    return simplified;
  }
  return [{ x: tx, y: ty }];
}

export function hasLineOfSight(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  occluders: Segment[]
): boolean {
  const vx = bx - ax;
  const vy = by - ay;
  const len = Math.hypot(vx, vy);
  if (len < 1e-4) return true;
  const dx = vx / len;
  const dy = vy / len;

  for (let i = 0; i < occluders.length; i++) {
    const seg = occluders[i];
    const sx = seg.x2 - seg.x1;
    const sy = seg.y2 - seg.y1;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-6) continue;
    const qpx = seg.x1 - ax;
    const qpy = seg.y1 - ay;
    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * dy - qpy * dx) / denom;
    if (t > 2 && t < len - 2 && u >= 0 && u <= 1) {
      return false;
    }
  }
  return true;
}

export function isWolfOnPorch(floor: FloorId, x: number, y: number): boolean {
  if (floor !== 'f1') return false;
  return x >= -420 * s && x <= 460 * s && y >= 260 * s && y <= 445 * s;
}

/** True when player is on Floor 1 outside the exterior walls (front porch, yard, or forest) */
export function isPlayerOutsideF1(floor: FloorId, x: number, y: number): boolean {
  if (floor !== 'f1') return false;
  const rx = x / s;
  const ry = y / s;
  // Main rooms (Living, Hallway, Piano, Kitchen, Laundry, Mudroom)
  if (rx >= -410 && rx <= 450 && ry >= -240 && ry <= 260) {
    // Exclude small notch east of Mudroom/Laundry above Living Room
    if (rx > 410 && ry < 30) return true;
    return false;
  }
  // Sunroom
  if (rx >= -740 && rx <= -410 && ry >= -225 && ry <= -35) return false;
  // Back Den / TV Room
  if (rx >= -360 && rx <= 240 && ry >= -530 && ry <= -240) return false;
  return true;
}

export function getStairTransitionPoint(stairId: string, toUpper: boolean): { x: number; y: number } {
  const st = STAIRS.find((item) => item.id === stairId);
  if (!st) return { x: 0, y: 0 };
  return {
    x: st.x + st.w / 2,
    y: toUpper ? st.y - 26 : st.y + st.h + 26,
  };
}

export const WOLF_ROOM_POOL: Record<'f1' | 'basement' | 'f2', Array<{ x: number; y: number; name: string }>> = {
  f1: [
    { x: -20 * s, y: 185 * s, name: 'front_hall' },
    { x: 165 * s, y: 192 * s, name: 'living' },
    { x: 300 * s, y: 118 * s, name: 'living_east' },
    { x: -135 * s, y: 80 * s, name: 'piano' },
    { x: 240 * s, y: -175 * s, name: 'mudroom' },
    { x: 205 * s, y: -62 * s, name: 'laundry' },
    { x: -155 * s, y: -350 * s, name: 'tv' },
    { x: -21 * s, y: -330 * s, name: 'tv_hall' },
    { x: -155 * s, y: -165 * s, name: 'kitchen' },
    { x: -490 * s, y: -130 * s, name: 'sunroom' },
    { x: -16 * s, y: -140 * s, name: 'north_hall' },
  ],
  basement: [
    { x: 68 * s, y: 205 * s, name: 'breaker' },
    { x: -200 * s, y: 185 * s, name: 'basement_west' },
    { x: 200 * s, y: -115 * s, name: 'basement_east' },
    { x: -120 * s, y: -60 * s, name: 'basement_mid' },
  ],
  f2: [
    { x: -195 * s, y: -165 * s, name: 'kids' },
    { x: -135 * s, y: 40 * s, name: 'bath' },
    { x: -145 * s, y: 165 * s, name: 'master' },
    { x: 256 * s, y: 180 * s, name: 'sewing' },
    { x: 256 * s, y: -42 * s, name: 'fabric' },
    { x: -16 * s, y: 15 * s, name: 'f2_hall' },
  ],
};

/**
 * Picks an unpredictable next destination inside the house (f1 / basement / f2).
 * Significantly boosts basement frequency so the wolf checks the breaker & basement often!
 */
export function pickRandomWolfDestination(
  currentFloor: FloorId,
  hopsSinceBasement: number,
  lastX: number,
  lastY: number
): { floor: 'f1' | 'basement' | 'f2'; x: number; y: number } {
  const roll = Math.random();
  let targetFloor: 'f1' | 'basement' | 'f2' =
    currentFloor === 'basement' || currentFloor === 'f2' ? currentFloor : 'f1';

  if (hopsSinceBasement >= 3 && currentFloor !== 'basement') {
    targetFloor = 'basement';
  } else if (currentFloor === 'f1') {
    if (roll < 0.36) targetFloor = 'basement';
    else if (roll < 0.62) targetFloor = 'f2';
    else targetFloor = 'f1';
  } else if (currentFloor === 'basement') {
    if (roll < 0.45) targetFloor = 'basement';
    else if (roll < 0.8) targetFloor = 'f1';
    else targetFloor = 'f2';
  } else {
    if (roll < 0.3) targetFloor = 'basement';
    else if (roll < 0.65) targetFloor = 'f1';
    else targetFloor = 'f2';
  }

  const pool = WOLF_ROOM_POOL[targetFloor];
  const candidates = pool.filter(
    (p) => targetFloor !== currentFloor || Math.hypot(p.x - lastX, p.y - lastY) > 90
  );
  const chosen =
    candidates.length > 0
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : pool[Math.floor(Math.random() * pool.length)];

  return { floor: targetFloor, x: chosen.x, y: chosen.y };
}
