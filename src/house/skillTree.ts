import { isDevUser } from './gameConfig';

export type SkillBranchId = 'slots' | 'speed' | 'hp' | 'building' | 'telekinesis';
export type PowerUpChoice = 'dash' | 'medkit' | 'instant_build' | null;

export interface SkillTreeState {
  points: number;
  upgrades: Record<SkillBranchId, number>;
  selectedPowerUp: PowerUpChoice;
}

export const SKILL_POINTS_PER_NIGHT = 3;
export const SKILL_UPGRADES_PER_LEVEL = 5;
export const SKILL_MAX_LEVEL = 5;
export const DEV_SKILL_POINTS = 1000;

export interface SkillBranchDef {
  id: SkillBranchId;
  name: string;
  shortDesc: string;
  maxUpgrades: number;
  lv2Perk?: string;
  lv5Perk?: string;
  powerUpId?: Exclude<PowerUpChoice, null>;
}

export const SKILL_BRANCHES: SkillBranchDef[] = [
  {
    id: 'slots',
    name: 'Túi đồ',
    shortDesc: 'Mặc định 5 ô · +1 ô mỗi cấp (tối đa 8 ô)',
    maxUpgrades: 15, // 3 levels -> 5 + 3 = 8 slots
  },
  {
    id: 'speed',
    name: 'Tốc độ',
    shortDesc: 'Tối đa +50% tốc độ chạy (+10% / cấp)',
    maxUpgrades: 25,
    lv2Perk: 'Power-up: Dash [Ctrl] (2s hồi chiêu)',
    lv5Perk: 'Max: Speed Force [T] (90s hồi · +180% tốc, xuyên tường, i-frame, tia sét)',
    powerUpId: 'dash',
  },
  {
    id: 'hp',
    name: 'Máu (HP)',
    shortDesc: 'Tối đa 300% máu (+40% / cấp) · Mất 100% đẩy sói & stun 2s',
    maxUpgrades: 25,
    lv2Perk: 'Power-up: Medkit [M] (60s hồi chiêu)',
    lv5Perk: 'Max: Hồi sinh 1 đồng đội [T] + Tự hồi sinh 1 lần (10s i-frame)',
    powerUpId: 'medkit',
  },
  {
    id: 'building',
    name: 'Xây dựng',
    shortDesc: 'Tối đa +200% tốc độ đóng ván/sửa (+40% / cấp)',
    maxUpgrades: 25,
    lv2Perk: 'Power-up: Instant Build [B] (20s hồi chiêu)',
    lv5Perk: 'Max: Hi sinh 30% HP đặt Turret bắn sói [T] (20 viên)',
    powerUpId: 'instant_build',
  },
  {
    id: 'telekinesis',
    name: 'Telekinesis',
    shortDesc: 'Mở khóa ở cấp 2 (10 lần nâng): [ ` ] định vị sói (20s hồi) + cảm nhận sói ở gần',
    maxUpgrades: 25,
    lv2Perk: 'Nhấn ` để dò vị trí sói (20s hồi chiêu)',
    lv5Perk: 'Cảm nhận sói xa hơn + đánh dấu lâu hơn',
  },
];

export function createDefaultSkillTree(username?: string | null): SkillTreeState {
  return {
    points: isDevUser(username) ? DEV_SKILL_POINTS : 0,
    upgrades: {
      slots: 0,
      speed: 0,
      hp: 0,
      building: 0,
      telekinesis: 0,
    },
    selectedPowerUp: null,
  };
}

export function getSkillLevel(upgrades: number): number {
  return Math.min(SKILL_MAX_LEVEL, Math.floor(Math.max(0, upgrades) / SKILL_UPGRADES_PER_LEVEL));
}

export function getInventorySlotCount(tree: SkillTreeState): number {
  return Math.min(8, 5 + Math.min(3, getSkillLevel(tree.upgrades.slots)));
}

export function getSpeedBonusMult(tree: SkillTreeState): number {
  // Up to +50% speed at 25 upgrades (2% per upgrade = 10% per level)
  return 1 + Math.min(25, tree.upgrades.speed) * 0.02;
}

export function getMaxHpPercent(tree: SkillTreeState, hasArmor = false): number {
  // Base 100%, up to 300% from HP branch (+8% per upgrade = +40% per level, max +200%)
  const treeHp = 100 + Math.min(25, tree.upgrades.hp) * 8;
  return treeHp + (hasArmor ? 100 : 0);
}

export function getBuildSpeedMult(tree: SkillTreeState): number {
  // Base 1.0x, up to 3.0x (+200%) at 25 upgrades (+8% per upgrade = +40% per level)
  return 1 + Math.min(25, tree.upgrades.building) * 0.08;
}

export function hasTelekinesis(tree: SkillTreeState): boolean {
  return tree.upgrades.telekinesis >= 10;
}

export function getUnlockedPowerUps(tree: SkillTreeState): Array<Exclude<PowerUpChoice, null>> {
  const out: Array<Exclude<PowerUpChoice, null>> = [];
  if (getSkillLevel(tree.upgrades.speed) >= 2) out.push('dash');
  if (getSkillLevel(tree.upgrades.hp) >= 2) out.push('medkit');
  if (getSkillLevel(tree.upgrades.building) >= 2) out.push('instant_build');
  return out;
}

export function getActivePowerUp(tree: SkillTreeState): PowerUpChoice {
  const unlocked = getUnlockedPowerUps(tree);
  if (tree.selectedPowerUp && unlocked.includes(tree.selectedPowerUp)) {
    return tree.selectedPowerUp;
  }
  return unlocked[0] ?? null;
}

const STORAGE_KEY_PREFIX = 'stn_skills_';

export function loadSkillTree(uid: string, username?: string | null): SkillTreeState {
  const fallback = createDefaultSkillTree(username);
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${uid}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SkillTreeState>;
    const upgrades: Record<SkillBranchId, number> = {
      slots: Math.max(0, Math.min(15, Number(parsed.upgrades?.slots ?? 0) || 0)),
      speed: Math.max(0, Math.min(25, Number(parsed.upgrades?.speed ?? 0) || 0)),
      hp: Math.max(0, Math.min(25, Number(parsed.upgrades?.hp ?? 0) || 0)),
      building: Math.max(0, Math.min(25, Number(parsed.upgrades?.building ?? 0) || 0)),
      telekinesis: Math.max(0, Math.min(25, Number(parsed.upgrades?.telekinesis ?? 0) || 0)),
    };
    const rawPoints = Math.max(0, Math.round(Number(parsed.points ?? fallback.points) || 0));
    const points = isDevUser(username) ? Math.max(DEV_SKILL_POINTS, rawPoints) : rawPoints;
    const sp = parsed.selectedPowerUp;
    const selectedPowerUp: PowerUpChoice =
      sp === 'dash' || sp === 'medkit' || sp === 'instant_build' ? sp : null;
    return { points, upgrades, selectedPowerUp };
  } catch {
    return fallback;
  }
}

export function saveSkillTree(uid: string, tree: SkillTreeState): void {
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${uid}`, JSON.stringify(tree));
  } catch {
    // Ignore quota errors
  }
}

const UNLOCKED_NIGHT_PREFIX = 'stn_unlocked_night_';

export function loadUnlockedNight(uid: string, username?: string | null): number {
  if (isDevUser(username)) return 7;
  try {
    const raw = Number(localStorage.getItem(`${UNLOCKED_NIGHT_PREFIX}${uid}`) ?? '1');
    if (Number.isFinite(raw) && raw >= 1 && raw <= 7) return Math.round(raw);
    return 1;
  } catch {
    return 1;
  }
}

export function saveUnlockedNight(uid: string, night: number): void {
  try {
    const prev = Number(localStorage.getItem(`${UNLOCKED_NIGHT_PREFIX}${uid}`) ?? '1') || 1;
    const next = Math.max(prev, Math.max(1, Math.min(7, Math.round(night))));
    localStorage.setItem(`${UNLOCKED_NIGHT_PREFIX}${uid}`, String(next));
  } catch {
    // Ignore quota errors
  }
}
