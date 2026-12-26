import type { DoorDef, FloorData, FurnitureDef, TreeDef } from './types';
import { getDoorEnd } from './renderer';

/** Push a circle (px, py, radius) out of a thick line segment (x1, y1)-(x2, y2) with halfThickness */
function resolveCircleSegment(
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
      // Fallback perpendicular push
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

/** Push a circle out of an axis-aligned solid rectangle centered at (f.x, f.y) */
function resolveCircleFurniture(
  px: number,
  py: number,
  radius: number,
  f: FurnitureDef
): { x: number; y: number } {
  if (!f.solid) return { x: px, y: py };
  // Give chairs/stools slightly softer collision so hallways stay easy to walk
  const shrink = f.kind === 'chair' || f.kind === 'stool' ? 4 : 1;
  const hw = Math.max(4, f.w / 2 - shrink);
  const hh = Math.max(4, f.h / 2 - shrink);
  const closestX = Math.max(f.x - hw, Math.min(px, f.x + hw));
  const closestY = Math.max(f.y - hh, Math.min(py, f.y + hh));
  const dx = px - closestX;
  const dy = py - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq < radius * radius) {
    if (distSq < 1e-6) {
      const penX = hw - Math.abs(px - f.x);
      const penY = hh - Math.abs(py - f.y);
      if (penX < penY) {
        return { x: px + (px < f.x ? -penX - radius : penX + radius), y: py };
      }
      return { x: px, y: py + (py < f.y ? -penY - radius : penY + radius) };
    }
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    return { x: px + (dx / dist) * push, y: py + (dy / dist) * push };
  }
  return { x: px, y: py };
}

/** Resolve all solid collisions for player on the current floor */
export function resolvePlayerCollisions(
  x: number,
  y: number,
  radius: number,
  floor: FloorData,
  doors: DoorDef[],
  trees: TreeDef[]
): { x: number; y: number } {
  let px = x;
  let py = y;

  // Iterate twice so corner sliding feels rock-solid without jitter
  for (let pass = 0; pass < 2; pass++) {
    // Walls
    for (let i = 0; i < floor.walls.length; i++) {
      const w = floor.walls[i];
      const res = resolveCircleSegment(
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

    // Windows (non-openable solid barriers!)
    for (let i = 0; i < floor.windows.length; i++) {
      const win = floor.windows[i];
      const res = resolveCircleSegment(px, py, radius, win.x1, win.y1, win.x2, win.y2, 6.5);
      px = res.x;
      py = res.y;
    }

    // Doors on this floor (solid only when closed and not broken so open/broken doors can be walked right through!)
    for (let i = 0; i < doors.length; i++) {
      const d = doors[i];
      if (d.floor !== floor.id) continue;
      if (d.isOpen || d.isBroken || d.style === 'hatch') continue;
      const end = getDoorEnd(d);
      const res = resolveCircleSegment(px, py, radius, d.hingeX, d.hingeY, end.x, end.y, 5.5);
      px = res.x;
      py = res.y;
    }

    // Solid furniture
    for (let i = 0; i < floor.furniture.length; i++) {
      const f = floor.furniture[i];
      if (!f.solid) continue;
      const res = resolveCircleFurniture(px, py, radius, f);
      px = res.x;
      py = res.y;
    }

    // Forest tree trunks on Floor 1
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

/** Find nearest interactive door within reach on the active floor */
export function findNearestDoor(
  px: number,
  py: number,
  floorId: FloorData['id'],
  doors: DoorDef[],
  maxDist = 86
): DoorDef | null {
  let best: DoorDef | null = null;
  let bestDist = maxDist;

  for (const d of doors) {
    if (d.floor !== floorId) continue;
    const closedEnd = getDoorEnd(d, d.closedAngle);
    const mx = (d.hingeX + closedEnd.x) / 2;
    const my = (d.hingeY + closedEnd.y) / 2;
    const dist = Math.hypot(px - mx, py - my);
    if (dist < bestDist) {
      bestDist = dist;
      best = d;
    }
  }
  return best;
}
