import { WORLD_SCALE } from './houseData';
import type { FloorId } from './types';

export type WeatherType = 'normal' | 'rain' | 'snow' | 'thunderstorm';
export type DayPhase = 'morning' | 'night';

export const DEV_USERNAME = 'phongfemboi';
export function isDevUser(username: string | undefined | null): boolean {
  return (username ?? '').trim().toLowerCase() === DEV_USERNAME;
}

export const MORNING_DURATION_SEC = 90; // 1m30s daylight at start of every game
export const NIGHT_DURATION_SEC = 6 * 60; // 6 minutes night survival
export const FINAL_MINUTE_ENRAGE_SEC = 60; // auto-enrage when <= 1 minute remains
export const MAX_HIDE_SEC = 20; // cannot hide more than 20 seconds
export const BREAKER_REPAIR_SEC = 5.0; // 5s hold E to repair breaker
export const BREAKER_REPAIR_NOISE = 8.0; // noise level 8 on repair
export const WOLF_HEAR_THRESHOLD = 4.0; // noise >= 4 lures the wolf!

export const TREE_CHOP_HITS = 3; // 3 chops per tree
export const TREE_WOOD_REWARD = 3; // 3 wood planks per tree

export const BEAR_TRAP_STUN_SEC = 2.0; // 2s stun on wolf
export const BEAR_TRAP_SLOW_SEC = 10.0; // 10s slow on wolf
export const BEAR_TRAP_SLOW_MULT = 0.5; // -50% speed when trapped
export const BEAR_TRAP_DMG_PCT = 30; // 30% HP loss when stepped on

export const WINDOW_FALL_SLOW_SEC = 5.0; // 5s slow after falling from F2 window
export const WINDOW_FALL_SLOW_MULT = 0.6; // -40% speed

export const ENERGY_DRINK_SEC = 15.0;
export const ENERGY_DRINK_SPEED_MULT = 1.3; // +30% speed

export const RAIN_NOISE_MULT = 0.65; // rain reduces player noise
export const RAIN_SLIP_CHANCE = 0.1; // 10% chance to slip while sprinting outdoors
export const RAIN_SLIP_DURATION = 2.0; // 2s to get back up
export const SNOW_SPEED_MULT = 0.7; // -30% outdoor speed in snow
export const SNOWBALL_CRAFT_SEC = 1.0;
export const THUNDER_INTERVAL_SEC = 6.0;
export const THUNDER_STRIKE_CHANCE = 0.1; // 10% lightning strike chance

export const NOISE_SCALE_MAX = 12; // updated noise scale 0..12
export const OUTDOOR_GROUND_NOISE = 4.0; // rustling grass/leaves outdoors emits noise 4
export const WOLF_BOSS_MAX_HP = 30; // Night 7 boss wolf (1 bullet = 1/30 HP)

export const STARTING_MONEY = 500;

export interface NightConfig {
  night: number;
  label: string;
  wolfSpeedMult: number;
  prowlSec: number; // how fast wolf enters the house
  rewardMoney: number;
}

export const NIGHT_CONFIGS: NightConfig[] = [
  { night: 1, label: 'Đêm 1', wolfSpeedMult: 1.0, prowlSec: 30, rewardMoney: 450 },
  { night: 2, label: 'Đêm 2', wolfSpeedMult: 1.1, prowlSec: 30, rewardMoney: 550 },
  { night: 3, label: 'Đêm 3', wolfSpeedMult: 1.2, prowlSec: 30, rewardMoney: 680 },
  { night: 4, label: 'Đêm 4', wolfSpeedMult: 1.3, prowlSec: 30, rewardMoney: 820 },
  { night: 5, label: 'Đêm 5', wolfSpeedMult: 1.4, prowlSec: 30, rewardMoney: 1000 },
  { night: 6, label: 'Đêm 6', wolfSpeedMult: 1.5, prowlSec: 30, rewardMoney: 1250 },
  { night: 7, label: 'Đêm 7', wolfSpeedMult: 1.6, prowlSec: 30, rewardMoney: 2000 },
];

export function getNightConfig(night: number): NightConfig {
  const idx = Math.max(0, Math.min(NIGHT_CONFIGS.length - 1, Math.round(night) - 1));
  return NIGHT_CONFIGS[idx];
}

export interface WeatherMeta {
  id: WeatherType;
  label: string;
  shortDesc: string;
  color: string;
}

export const WEATHER_OPTIONS: WeatherMeta[] = [
  { id: 'normal', label: 'Bình thường', shortDesc: 'Trời quang, không hiệu ứng', color: '#e2e8f0' },
  { id: 'rain', label: 'Mưa', shortDesc: 'Giảm ồn · 10% trượt ngoài trời', color: '#60a5fa' },
  { id: 'snow', label: 'Tuyết', shortDesc: 'Chậm 30% ngoài · Giữ E nặn tuyết', color: '#bae6fd' },
  { id: 'thunderstorm', label: 'Mưa sấm sét', shortDesc: 'Như mưa · 10% sét đánh chết ngay', color: '#c084fc' },
];

export function getWeatherMeta(weather: WeatherType): WeatherMeta {
  return WEATHER_OPTIONS.find((w) => w.id === weather) ?? WEATHER_OPTIONS[0];
}

export function pickRandomWeather(): WeatherType {
  const list: WeatherType[] = ['normal', 'rain', 'snow', 'thunderstorm'];
  return list[Math.floor(Math.random() * list.length)];
}

export type ShopItemId =
  | 'battery'
  | 'night_vision'
  | 'gun'
  | 'ammo'
  | 'bear_trap'
  | 'camera'
  | 'bell'
  | 'radar'
  | 'energy_drink'
  | 'medkit';

export interface ShopItemDef {
  id: ShopItemId;
  name: string;
  price: number;
  desc: string;
  stackLabel?: string;
  permanent?: boolean;
}

export const SHOP_ITEMS: ShopItemDef[] = [
  {
    id: 'battery',
    name: 'Pin đèn pin',
    price: 50,
    desc: 'Nạp +60% pin đèn',
    stackLabel: 'Stack 2',
  },
  {
    id: 'energy_drink',
    name: 'Nước tăng lực',
    price: 100,
    desc: 'Tăng 30% tốc độ trong 15s',
    stackLabel: 'Stack 5',
  },
  {
    id: 'ammo',
    name: 'Đạn súng',
    price: 100,
    desc: '1 viên đạn (nạp thêm cho súng)',
  },
  {
    id: 'bell',
    name: 'Chuông dụ sói',
    price: 200,
    desc: 'Tạo tiếng ồn 10 dụ sói tới',
    stackLabel: 'Stack 3',
  },
  {
    id: 'bear_trap',
    name: 'Bẫy gấu',
    price: 300,
    desc: 'Choáng sói 2s & chậm 40% trong 10s',
    stackLabel: 'Stack 4',
  },
  {
    id: 'gun',
    name: 'Súng ngắn',
    price: 1500,
    desc: 'Kèm 1 viên · Choáng sói / chảy máu người 30s',
  },
  {
    id: 'night_vision',
    name: 'Kính Night Vision',
    price: 2000,
    desc: 'Tầm nhìn xanh · Thay nút F đèn pin',
    permanent: true,
  },
  {
    id: 'camera',
    name: 'Hệ thống Camera',
    price: 2000,
    desc: 'Xem 5 camera quanh nhà [C]',
    permanent: true,
  },
  {
    id: 'medkit',
    name: 'Hộp cứu thương (Medkit)',
    price: 200,
    desc: 'Hồi đầy máu & giải chậm bẫy gấu / chảy máu',
    stackLabel: 'Stack 3',
  },
  {
    id: 'radar',
    name: 'Radar dò sói',
    price: 2500,
    desc: 'Hiện tầng, khoảng cách (m) & hướng sói',
    permanent: true,
  },
];

export const BASKETBALL_COURT = {
  floor: 'f1' as FloorId,
  x: 340 * WORLD_SCALE,
  y: -520 * WORLD_SCALE,
  w: 270 * WORLD_SCALE,
  h: 175 * WORLD_SCALE,
  hoopX: 340 * WORLD_SCALE + 270 * WORLD_SCALE - 18,
  hoopY: -520 * WORLD_SCALE + (175 * WORLD_SCALE) / 2,
};

export const BASKETBALL_SPAWN = {
  floor: 'f1' as FloorId,
  x: 340 * WORLD_SCALE + 135 * WORLD_SCALE,
  y: -520 * WORLD_SCALE + (175 * WORLD_SCALE) / 2,
};

export const JUMPSCARE_VIDEO_URL = '/assets/aistudio/Roblox_2026-12-26_18-57-06_e103404c.mp4';
export const JUMPSCARE_START_SEC = 11.6;

export const DEV_SKIN_URL = '/assets/aistudio/image_ce8c85bb.png';

/** Wandering morning peddler ("người bán hàng rong") strolling across the front yard road */
export const MERCHANT_PATH = {
  floor: 'f1' as FloorId,
  minX: -460 * WORLD_SCALE,
  maxX: 480 * WORLD_SCALE,
  y: 452 * WORLD_SCALE,
  speed: 44, // px/s gentle stroll
  pauseSec: 2.0,
};

export const MERCHANT_POS = {
  floor: 'f1' as FloorId,
  x: 110 * WORLD_SCALE,
  y: MERCHANT_PATH.y,
};

export function getMerchantPos(morningElapsedSec: number): {
  floor: FloorId;
  x: number;
  y: number;
  facing: 1 | -1;
  walking: boolean;
} {
  const { minX, maxX, y, speed, pauseSec, floor } = MERCHANT_PATH;
  const span = maxX - minX;
  const legSec = span / speed;
  const cycleSec = (legSec + pauseSec) * 2;
  // Start near the front porch heading east so players see the peddler right away
  const startOffset = ((-190 * WORLD_SCALE - minX) / span) * legSec;
  const t = (((morningElapsedSec + startOffset) % cycleSec) + cycleSec) % cycleSec;

  if (t < legSec) {
    return { floor, x: minX + t * speed, y, facing: 1, walking: true };
  }
  if (t < legSec + pauseSec) {
    return { floor, x: maxX, y, facing: -1, walking: false };
  }
  const tBack = t - (legSec + pauseSec);
  if (tBack < legSec) {
    return { floor, x: maxX - tBack * speed, y, facing: -1, walking: true };
  }
  return { floor, x: minX, y, facing: 1, walking: false };
}

/** Wood-chopping axe spawn right on the front porch corner */
export const AXE_SPAWN_POS = {
  floor: 'f1' as FloorId,
  x: -145 * WORLD_SCALE,
  y: 350 * WORLD_SCALE,
};

export interface CameraDef {
  id: string;
  label: string;
  floor: FloorId;
  x: number;
  y: number;
}

/** 5 security cameras around the house (unlocked via Shop $2000) */
export const CAMERAS: CameraDef[] = [
  { id: 'cam_front', label: 'Cam 1 · Cửa chính', floor: 'f1', x: -20 * WORLD_SCALE, y: 205 * WORLD_SCALE },
  { id: 'cam_tv', label: 'Cam 2 · Phòng TV', floor: 'f1', x: -75 * WORLD_SCALE, y: -355 * WORLD_SCALE },
  { id: 'cam_basement', label: 'Cam 3 · Tầng hầm', floor: 'basement', x: 68 * WORLD_SCALE, y: 175 * WORLD_SCALE },
  { id: 'cam_f2_hall', label: 'Cam 4 · Hành lang T2', floor: 'f2', x: -16 * WORLD_SCALE, y: 15 * WORLD_SCALE },
  { id: 'cam_sewing', label: 'Cam 5 · Phòng may vá', floor: 'f2', x: 205 * WORLD_SCALE, y: 135 * WORLD_SCALE },
];

export const TELEPORT_TARGETS: Array<{ id: string; label: string; floor: FloorId; x: number; y: number }> = [
  { id: 'tp_front', label: 'Cửa chính (T1)', floor: 'f1', x: -20 * WORLD_SCALE, y: 212 * WORLD_SCALE },
  { id: 'tp_merchant', label: 'Người bán (Sân)', floor: 'f1', x: 75 * WORLD_SCALE, y: 448 * WORLD_SCALE },
  { id: 'tp_tv', label: 'Phòng TV (T1)', floor: 'f1', x: -60 * WORLD_SCALE, y: -350 * WORLD_SCALE },
  { id: 'tp_basement', label: 'Cầu dao (Hầm)', floor: 'basement', x: 68 * WORLD_SCALE, y: 200 * WORLD_SCALE },
  { id: 'tp_sewing', label: 'May vá (T2)', floor: 'f2', x: 212 * WORLD_SCALE, y: 145 * WORLD_SCALE },
  { id: 'tp_attic', label: 'Thùng súng (Gác)', floor: 'attic', x: -20 * WORLD_SCALE, y: -40 * WORLD_SCALE },
];
