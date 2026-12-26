import { WORLD_SCALE } from './houseData';
import type { FloorId } from './types';

export type ObjectivePickupKind =
  | 'nails'
  | 'hammer'
  | 'cassette'
  | 'fuse'
  | 'attic_key_obj'
  | 'blueprint'
  | 'cargo'
  | 'radio_part';

export interface ObjectivePickup {
  id: string;
  kind: ObjectivePickupKind;
  floor: FloorId;
  x: number;
  y: number;
}

export interface MiniBreakerDef {
  id: string;
  label: string;
  floor: FloorId;
  x: number;
  y: number;
}

/**
 * Exact red-circled positions from user screenshots:
 * 1. image_50bd3903.png -> Floor 1 East laundry doorway area
 * 2. image_cf044280.png -> Basement South wall left of main breaker box
 */
export const NIGHT2_MINI_BREAKERS: MiniBreakerDef[] = [
  {
    id: 'mb_f1_laundry',
    label: 'Cầu dao phụ (Tầng 1)',
    floor: 'f1',
    x: 204 * WORLD_SCALE,
    y: 44 * WORLD_SCALE,
  },
  {
    id: 'mb_basement_south',
    label: 'Cầu dao phụ (Hầm)',
    floor: 'basement',
    x: -14 * WORLD_SCALE,
    y: 238 * WORLD_SCALE,
  },
];

/**
 * Exact red-circled position from image_a874de3b.png -> Basement SE corner (between green tank & crates)
 */
export const NIGHT4_GENERATOR_POS = {
  floor: 'basement' as FloorId,
  x: 280 * WORLD_SCALE,
  y: 222 * WORLD_SCALE,
};

export const BASEMENT_RADIO_POS = {
  floor: 'basement' as FloorId,
  x: -325 * WORLD_SCALE,
  y: -115 * WORLD_SCALE,
};

export const VAN_POS = {
  floor: 'f1' as FloorId,
  x: -305 * WORLD_SCALE,
  y: 495 * WORLD_SCALE,
};

export const CAVE_TRAIL_PORTAL_POS = {
  floor: 'f1' as FloorId,
  x: -545 * WORLD_SCALE,
  y: 520 * WORLD_SCALE,
};

/** Safe indoor random spawn pool for Night 2–6 objective items */
const OBJ_SPAWN_POOL: Array<{ floor: FloorId; x: number; y: number }> = [
  { floor: 'f1', x: -240 * WORLD_SCALE, y: -135 * WORLD_SCALE },
  { floor: 'f1', x: -575 * WORLD_SCALE, y: -135 * WORLD_SCALE },
  { floor: 'f1', x: 240 * WORLD_SCALE, y: -175 * WORLD_SCALE },
  { floor: 'f1', x: 265 * WORLD_SCALE, y: 155 * WORLD_SCALE },
  { floor: 'f1', x: -250 * WORLD_SCALE, y: 135 * WORLD_SCALE },
  { floor: 'f1', x: 110 * WORLD_SCALE, y: -380 * WORLD_SCALE },
  { floor: 'f1', x: -225 * WORLD_SCALE, y: -395 * WORLD_SCALE },
  { floor: 'f2', x: -255 * WORLD_SCALE, y: -155 * WORLD_SCALE },
  { floor: 'f2', x: -235 * WORLD_SCALE, y: 175 * WORLD_SCALE },
  { floor: 'f2', x: 235 * WORLD_SCALE, y: 120 * WORLD_SCALE },
  { floor: 'f2', x: 235 * WORLD_SCALE, y: -45 * WORLD_SCALE },
  { floor: 'f2', x: -195 * WORLD_SCALE, y: 30 * WORLD_SCALE },
  { floor: 'basement', x: 160 * WORLD_SCALE, y: -90 * WORLD_SCALE },
  { floor: 'basement', x: -140 * WORLD_SCALE, y: -120 * WORLD_SCALE },
  { floor: 'basement', x: -60 * WORLD_SCALE, y: 100 * WORLD_SCALE },
];

function shufflePool<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateNightObjectives(night: number): ObjectivePickup[] {
  const pool = shufflePool(OBJ_SPAWN_POOL);
  const out: ObjectivePickup[] = [];
  let cursor = 0;
  const nextPos = () => {
    const p = pool[cursor % pool.length];
    cursor += 1;
    return p;
  };

  if (night === 2) {
    out.push({ id: 'obj_nails', kind: 'nails', ...nextPos() });
    out.push({ id: 'obj_hammer', kind: 'hammer', ...nextPos() });
  } else if (night === 3) {
    for (let i = 0; i < 3; i++) {
      out.push({ id: `obj_cassette_${i}`, kind: 'cassette', ...nextPos() });
    }
  } else if (night === 4) {
    for (let i = 0; i < 3; i++) {
      out.push({ id: `obj_fuse_${i}`, kind: 'fuse', ...nextPos() });
    }
  } else if (night === 5) {
    out.push({ id: 'obj_attic_key', kind: 'attic_key_obj', ...nextPos() });
    out.push({
      id: 'obj_blueprint',
      kind: 'blueprint',
      floor: 'attic',
      x: 42 * WORLD_SCALE,
      y: -15 * WORLD_SCALE,
    });
  } else if (night === 6) {
    for (let i = 0; i < 2; i++) {
      const p = nextPos();
      out.push({ id: `obj_cargo_${i}`, kind: 'cargo', floor: p.floor === 'basement' ? 'f1' : p.floor, x: p.x, y: p.y });
    }
    for (let i = 0; i < 3; i++) {
      out.push({ id: `obj_radio_part_${i}`, kind: 'radio_part', ...nextPos() });
    }
  }

  return out;
}

export interface ObjectiveProgress {
  boardedCount: number;
  breakerRepaired: boolean;
  miniBreakers: Record<string, boolean>;
  hasNails: boolean;
  hasHammer: boolean;
  cassettes: number;
  radioProgress: number; // 0..30s
  radioDone: boolean;
  fuses: number;
  blackoutTriggered: boolean;
  generatorOn: boolean;
  hasAtticKeyObj: boolean;
  hasBlueprint: boolean;
  f5WindowsBoarded: number;
  cargoDelivered: number;
  carryingCargo: boolean;
  radioParts: number;
  vanQuestDone: boolean;
}

export function createInitialObjectiveProgress(): ObjectiveProgress {
  return {
    boardedCount: 0,
    breakerRepaired: false,
    miniBreakers: {
      mb_f1_laundry: false,
      mb_basement_south: false,
    },
    hasNails: false,
    hasHammer: false,
    cassettes: 0,
    radioProgress: 0,
    radioDone: false,
    fuses: 0,
    blackoutTriggered: false,
    generatorOn: false,
    hasAtticKeyObj: false,
    hasBlueprint: false,
    f5WindowsBoarded: 0,
    cargoDelivered: 0,
    carryingCargo: false,
    radioParts: 0,
    vanQuestDone: false,
  };
}

export interface ObjectiveLine {
  label: string;
  done: boolean;
  progress?: string;
}

export function getObjectiveLines(night: number, prog: ObjectiveProgress): ObjectiveLine[] {
  switch (night) {
    case 1:
      return [
        { label: 'Gia cố cửa sổ / cửa chính', done: prog.boardedCount >= 3, progress: `${Math.min(3, prog.boardedCount)}/3` },
        { label: 'Bật cầu dao (giữ E 3s)', done: prog.breakerRepaired },
      ];
    case 2: {
      const mbCount =
        (prog.miniBreakers.mb_f1_laundry ? 1 : 0) +
        (prog.miniBreakers.mb_basement_south ? 1 : 0);
      return [
        { label: 'Bật 2 cầu dao phụ (3s, ồn 7)', done: mbCount >= 2, progress: `${mbCount}/2` },
        { label: 'Tìm hộp đinh', done: prog.hasNails },
        { label: 'Tìm cái búa', done: prog.hasHammer },
        { label: 'Gia cố cửa (cần búa & đinh)', done: prog.boardedCount >= 4, progress: `${Math.min(4, prog.boardedCount)}/4` },
      ];
    }
    case 3:
      return [
        { label: 'Tìm băng cassette', done: prog.cassettes >= 3, progress: `${Math.min(3, prog.cassettes)}/3` },
        {
          label: 'Phát đài Radio hầm (30s, ồn 10)',
          done: prog.radioDone,
          progress: prog.radioDone ? 'Xong' : `${Math.round(prog.radioProgress)}/30s`,
        },
      ];
    case 4:
      return [
        { label: 'Tìm cầu chì quanh nhà', done: prog.fuses >= 3, progress: `${Math.min(3, prog.fuses)}/3` },
        { label: 'Khởi động máy phát điện (hầm)', done: prog.generatorOn },
      ];
    case 5:
      return [
        { label: 'Tìm chìa khóa gác xép', done: prog.hasAtticKeyObj },
        { label: 'Lấy bản thảo ngôi nhà (gác)', done: prog.hasBlueprint },
        { label: 'Đóng các cửa sổ', done: prog.f5WindowsBoarded >= 4, progress: `${Math.min(4, prog.f5WindowsBoarded)}/4` },
      ];
    case 6:
      return [
        { label: 'Bưng thùng hàng xuống phòng Radio', done: prog.cargoDelivered >= 2, progress: `${Math.min(2, prog.cargoDelivered)}/2` },
        { label: 'Tìm mảnh Radio rải rác', done: prog.radioParts >= 3, progress: `${Math.min(3, prog.radioParts)}/3` },
      ];
    case 7:
      return [
        { label: 'Nhiệm vụ xe van bí ẩn & hang động', done: prog.vanQuestDone },
        { label: 'Tiêu diệt sói đầu đàn (30 máu)', done: false },
      ];
    default:
      return [];
  }
}

export function areNightObjectivesComplete(night: number, prog: ObjectiveProgress): boolean {
  const lines = getObjectiveLines(night, prog);
  if (night === 7) return true; // Night 7 wins by killing the boss wolf
  return lines.every((l) => l.done);
}

export function getObjectivePickupLabel(kind: ObjectivePickupKind): string {
  switch (kind) {
    case 'nails':
      return 'Hộp đinh';
    case 'hammer':
      return 'Cái búa';
    case 'cassette':
      return 'Băng cassette';
    case 'fuse':
      return 'Cầu chì';
    case 'attic_key_obj':
      return 'Chìa khóa gác xép';
    case 'blueprint':
      return 'Bản thảo ngôi nhà';
    case 'cargo':
      return 'Thùng hàng';
    case 'radio_part':
      return 'Mảnh Radio';
  }
}
