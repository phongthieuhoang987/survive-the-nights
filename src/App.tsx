/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  Camera as CameraIcon,
  Home,
  LogOut,
  Radar as RadarIcon,
  Radio,
  ShoppingBag,
  Sparkles,
  User as UserIcon,
  X,
  Zap,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { CaveQuestModal } from './components/CaveQuestModal';
import { DevMenu } from './components/DevMenu';
import { JumpscareOverlay } from './components/JumpscareOverlay';
import { LobbyScreen } from './components/LobbyScreen';
import { RouletteModal } from './components/RouletteModal';
import { ShopModal } from './components/ShopModal';
import { SkillTreeModal } from './components/SkillTreeModal';
import {
  auth,
  ensureUserProfile,
  recordMatchResult,
  testConnection,
  type UserProfile,
} from './firebase';
import { mpClient, type ServerMessage } from './multiplayer/wsClient';
import {
  AXE_SPAWN_POS,
  BASKETBALL_COURT,
  BASKETBALL_SPAWN,
  BEAR_TRAP_DMG_PCT,
  BEAR_TRAP_SLOW_MULT,
  BEAR_TRAP_SLOW_SEC,
  BEAR_TRAP_STUN_SEC,
  BREAKER_REPAIR_NOISE,
  BREAKER_REPAIR_SEC,
  CAMERAS,
  DEV_SKIN_URL,
  ENERGY_DRINK_SEC,
  ENERGY_DRINK_SPEED_MULT,
  FINAL_MINUTE_ENRAGE_SEC,
  getMerchantPos,
  getNightConfig,
  getWeatherMeta,
  isDevUser,
  MAX_HIDE_SEC,
  MERCHANT_PATH,
  MORNING_DURATION_SEC,
  NIGHT_DURATION_SEC as CFG_NIGHT_DURATION_SEC,
  NOISE_SCALE_MAX,
  OUTDOOR_GROUND_NOISE,
  pickRandomWeather,
  RAIN_NOISE_MULT,
  RAIN_SLIP_CHANCE,
  RAIN_SLIP_DURATION,
  SHOP_ITEMS,
  SNOW_SPEED_MULT,
  SNOWBALL_CRAFT_SEC,
  STARTING_MONEY,
  THUNDER_INTERVAL_SEC,
  THUNDER_STRIKE_CHANCE,
  TREE_CHOP_HITS,
  TREE_WOOD_REWARD,
  WINDOW_FALL_SLOW_MULT,
  WINDOW_FALL_SLOW_SEC,
  WOLF_BOSS_MAX_HP,
  WOLF_HEAR_THRESHOLD,
  type DayPhase,
  type ShopItemId,
  type WeatherType,
} from './house/gameConfig';
import {
  drawAxePickup,
  drawAxePrompt,
  drawBearTrap,
  drawBreakerProgressPrompt,
  drawChopTreePrompt,
  drawCustomSkinSprite,
  drawDevWolfLine,
  drawDroppedItem,
  drawDroppedItemPrompt,
  drawExtraProjectile,
  drawKeyholeOverlay,
  drawMerchantNpc,
  drawMerchantPrompt,
  drawMerchantRoad,
  drawNightVisionOverlay,
  drawSimpleWorldPrompt,
  drawTreeStump,
  drawWeatherOverlay,
  getDroppedItemLabel,
  loadCustomSkinCanvas,
} from './house/extrasRenderer';
import {
  areNightObjectivesComplete,
  BASEMENT_RADIO_POS,
  createInitialObjectiveProgress,
  generateNightObjectives,
  getObjectiveLines,
  getObjectivePickupLabel,
  NIGHT2_MINI_BREAKERS,
  NIGHT4_GENERATOR_POS,
  VAN_POS,
  type ObjectivePickup,
  type ObjectiveProgress,
} from './house/objectives';
import {
  createDefaultSkillTree,
  getActivePowerUp,
  getBuildSpeedMult,
  getInventorySlotCount,
  getMaxHpPercent,
  getSkillLevel,
  getSpeedBonusMult,
  hasTelekinesis,
  loadSkillTree,
  loadUnlockedNight,
  saveSkillTree,
  saveUnlockedNight,
  SKILL_POINTS_PER_NIGHT,
  type PowerUpChoice,
  type SkillBranchId,
  type SkillTreeState,
} from './house/skillTree';
import {
  drawBasketball,
  drawBasketballCourt,
  drawCorpseAndBlood,
  drawDucCopNpc,
  drawGenerator,
  drawGreenPortal,
  drawMiniBreaker,
  drawMysteriousVan,
  drawObjectivePickup,
  drawRouletteTable,
  drawSpeedForceTrail,
  drawTurret,
  drawWolfIceOverlay,
} from './house/worldExtras';
import {
  BASEMENT_DOOR_POS,
  createInitialDoors,
  FLOORS,
  FOREST_RADIUS_PX,
  generateForest,
  generateRandomBatteries,
  generateRandomKey,
  generateRandomPlanks,
  SEWING_ROOM_BANDAGE_POS,
  STAIRS,
  WORLD_SCALE,
} from './house/houseData';
import {
  buildLightOccluders,
  clampLightOrigin,
  computeConePolygon,
  computeHaloPolygon,
  drawBandagePrompt,
  drawBandageStation,
  drawBatteryPrompt,
  drawBloodDrop,
  drawBreakerPrompt,
  drawDoorPrompt,
  drawFloorScene,
  drawGrassAndGrid,
  drawGunCratePrompt,
  drawGunTracer,
  drawHidingPrompt,
  drawKeyPrompt,
  drawPlankPrompt,
  drawPlayerNameTag,
  drawProjectile,
  drawRemotePlayer,
  drawWindowPrompt,
  drawWolf,
  drawWolfVisionCone,
} from './house/renderer';
import { findNearestDoor, resolvePlayerCollisions } from './house/collision';
import {
  playBearTrapSound,
  playBellSound,
  playBoardCompleteSound,
  playBreakerSound,
  playBreakSound,
  playCashSound,
  playChopSound,
  playDoorLockedRattleSound,
  playDoorLockSound,
  playDoorQuietSound,
  playDoorSound,
  playDrinkSound,
  playFlashlightClick,
  playFootstepSound,
  playGunshotSound,
  playHammerTapSound,
  playHideSound,
  playPickupSound,
  playReloadBatterySound,
  playSlipSound,
  playStunSound,
  playThrowSound,
  playThunderSound,
  playUnlockSound,
  playWhistleSound,
  playWinSound,
  playWolfAlertSound,
} from './house/audio';
import {
  buildNavGrid,
  computeWolfPath,
  getNearestOutsideProwlIndex,
  hasLineOfSight,
  isPlayerOutsideF1,
  isWolfOnPorch,
  pickRandomF1BreachTarget,
  pickRandomWolfDestination,
  resolveWolfCollisions,
  spawnWolfInForest,
  WOLF_BASE_SPEED,
  WOLF_BREAKER_OFF_CHANCE,
  WOLF_DOOR_BREAK_SEC,
  WOLF_DOOR_OPEN_SEC,
  WOLF_ENRAGED_MULT,
  WOLF_ENRAGE_SEC,
  WOLF_FOV_HALF_ANGLE,
  WOLF_LOCKED_DOOR_BREAK_SEC,
  WOLF_OUTSIDE_PROWL_ROUTE,
  WOLF_RADIUS,
  WOLF_SEEN_FREEZE_SEC,
  WOLF_SIGHT_RANGE,
  WOLF_STUN_SEC,
  WOLF_WINDOW_BREAK_SEC,
  type BreachTarget,
  type NavGrid,
} from './house/wolfAI';
import {
  getFloorStatusLabel,
  type BatteryPickup,
  type BearTrap,
  type BloodDrop,
  type ChatMessage,
  type Corpse,
  type DoorDef,
  type DroppedItem,
  type FloorId,
  type FurnitureDef,
  type GunTracer,
  type InventoryItem,
  type InventoryItemKind,
  type KeyPickup,
  type LobbyRoomState,
  type PlankPickup,
  type PortalState,
  type RemotePlayerState,
  type RouletteTableState,
  type StairDef,
  type ThrownProjectile,
  type TreeDef,
  type Turret,
  type WindowDef,
} from './house/types';

const PLAYER_SCALE = 0.8;
const PLAYER_RADIUS = 19 * PLAYER_SCALE;
const HAND_RADIUS = 6.8 * PLAYER_SCALE;
const OUTLINE_WIDTH = 3 * PLAYER_SCALE;
const WALK_SPEED = Math.round(275 * 0.75); // 206
const SPRINT_SPEED = Math.round(WALK_SPEED * 1.55); // 319

const NOISE_BAR_COUNT = NOISE_SCALE_MAX;
const BATTERY_DRAIN_PER_SEC = 1 / 1.2; // 1% every 1.2s
const BATTERY_RECHARGE_AMOUNT = 60;
const GENTLE_DOOR_HOLD_SEC = 1.5;
const BOARD_HOLD_SEC = 2.5;
const KEYHOLE_HOLD_SEC = 0.28;
const NIGHT_DURATION_SEC = CFG_NIGHT_DURATION_SEC; // 6 minutes -> dawn win!

function getMaxStackForKind(kind: InventoryItemKind): number {
  switch (kind) {
    case 'battery':
      return 2;
    case 'plank':
      return 4;
    case 'bear_trap':
      return 4;
    case 'bell':
      return 3;
    case 'energy_drink':
      return 5;
    case 'snowball':
      return 3;
    case 'medkit':
      return 3;
    case 'gun':
    case 'freeze_gun':
    case 'taser_gun':
      return 99;
    case 'teleporter':
      return 5;
    case 'axe':
    case 'key':
    case 'bandage':
    case 'basketball':
      return 1;
  }
}

function loadPlayerMoney(uid: string): number {
  try {
    const raw = window.localStorage.getItem(`stn_money_${uid}`);
    if (raw === null) return STARTING_MONEY;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : STARTING_MONEY;
  } catch {
    return STARTING_MONEY;
  }
}

function savePlayerMoney(uid: string, amount: number): void {
  try {
    window.localStorage.setItem(`stn_money_${uid}`, String(Math.max(0, Math.floor(amount))));
  } catch {
    // ignore storage errors
  }
}

const HIDING_KINDS = new Set([
  'bed_single_red',
  'bed_double_red',
  'camp_cot',
  'wardrobe',
  'dresser',
]);

const COLORS = {
  shadow: 'rgba(0, 0, 0, 0.24)',
  skin: '#f8c574',
  skinShade: '#e5ad59',
  skinHighlight: '#fce0a2',
  outline: '#2b241d',
  flashlightBody: '#2d333b',
  flashlightGrip: '#1c2128',
  flashlightHead: '#545d68',
  flashlightLensOn: '#fff6c2',
  flashlightLensOff: '#768390',
};

interface SoundRipple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

interface NearbyWindow {
  key: string;
  win: WindowDef;
  dist: number;
  isBoarded: boolean;
  isBroken: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function normalizeAngleDiff(diff: number): number {
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function formatTimeRemaining(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function formatNightClock(elapsedNightSec: number): string {
  const ratio = clamp(elapsedNightSec / NIGHT_DURATION_SEC, 0, 1);
  const totalMins = Math.floor(ratio * 360); // 12:00 AM -> 6:00 AM
  const hh = Math.floor(totalMins / 60);
  const mm = totalMins % 60;
  return `${hh === 0 ? 12 : hh}:${String(mm).padStart(2, '0')} AM`;
}

function getPairedFrenchDoorId(id: string): string | null {
  switch (id) {
    case 'f1_tv_french_1a':
      return 'f1_tv_french_1b';
    case 'f1_tv_french_1b':
      return 'f1_tv_french_1a';
    case 'f1_tv_french_2a':
      return 'f1_tv_french_2b';
    case 'f1_tv_french_2b':
      return 'f1_tv_french_2a';
    default:
      return null;
  }
}

function getNoiseStatus(bars: number): { label: string; colorClass: string } {
  if (bars <= 0) return { label: 'YÊN LẶNG', colorClass: 'text-emerald-400' };
  if (bars <= 3) return { label: 'NHẸ', colorClass: 'text-lime-400' };
  if (bars <= 6) return { label: 'VỪA', colorClass: 'text-amber-400' };
  if (bars <= 8) return { label: 'ỒN', colorClass: 'text-orange-400' };
  return { label: 'RẤT ỒN', colorClass: 'text-red-400' };
}

function getBarColor(index: number): string {
  if (index < 3) return '#4ade80';
  if (index < 5) return '#a3e635';
  if (index < 7) return '#facc15';
  if (index < 9) return '#fb923c';
  return '#f87171';
}

function getBatteryColor(pct: number): string {
  if (pct > 45) return '#4ade80';
  if (pct > 20) return '#facc15';
  return '#f87171';
}

function BatteryIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <g transform="rotate(-28 16 16)">
        <rect x="6" y="10" width="18" height="12" rx="2.5" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
        <rect x="17" y="11" width="6" height="10" rx="1" fill="#eab308" />
        <rect x="24" y="13" width="3" height="6" rx="1" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
        <rect x="8.5" y="12.2" width="7" height="2.4" rx="1" fill="rgba(255,255,255,0.28)" />
        <path d="M12.5 14.5l-2 3.2h2.2l-0.7 2.8 2.3-3.5h-2.1z" fill="#fef08a" />
      </g>
    </svg>
  );
}

function PlankIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <g transform="rotate(-26 16 16)">
        <rect x="3" y="11.5" width="26" height="9" rx="1.6" fill="#b47f45" stroke="#262018" strokeWidth="2" />
        <line x1="6" y1="14.5" x2="25" y2="14.5" stroke="rgba(72,42,16,0.55)" strokeWidth="1.2" />
        <line x1="8" y1="17.8" x2="24" y2="17.8" stroke="rgba(72,42,16,0.45)" strokeWidth="1.2" />
        <circle cx="6.5" cy="16" r="1.3" fill="#3f454a" />
        <circle cx="25.5" cy="16" r="1.3" fill="#3f454a" />
      </g>
    </svg>
  );
}

function KeyIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <g transform="rotate(-32 16 16)">
        <circle cx="10" cy="16" r="5.5" fill="#facc15" stroke="#422006" strokeWidth="2" />
        <circle cx="10" cy="16" r="2" fill="#1c1917" />
        <rect x="15" y="14.2" width="12" height="3.6" rx="1" fill="#facc15" stroke="#422006" strokeWidth="1.8" />
        <rect x="21" y="17.2" width="2.5" height="4" rx="0.5" fill="#facc15" stroke="#422006" strokeWidth="1.5" />
        <rect x="24.5" y="17.2" width="2.5" height="3.4" rx="0.5" fill="#facc15" stroke="#422006" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

function GunIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <g transform="rotate(-14 16 16)">
        <rect x="6" y="10.5" width="21" height="5.5" rx="1.2" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.8" />
        <rect x="18" y="11.5" width="8.5" height="2" rx="0.6" fill="#e2e8f0" />
        <path d="M9 16h5.5l-2 9.5H7.5l1.5-9.5z" fill="#78350f" stroke="#0f172a" strokeWidth="1.8" strokeLinejoin="round" />
        <rect x="14.5" y="16" width="4" height="3.5" rx="0.8" fill="none" stroke="#0f172a" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

function BandageIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="4.5" y="8.5" width="23" height="15" rx="3.5" fill="#f8fafc" stroke="#1e293b" strokeWidth="2" />
      <rect x="13.5" y="11" width="5" height="10" rx="0.6" fill="#dc2626" />
      <rect x="11" y="13.5" width="10" height="5" rx="0.6" fill="#dc2626" />
    </svg>
  );
}

function AxeIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <g transform="rotate(-35 16 16)">
        <rect x="4" y="14" width="22" height="4" rx="1.5" fill="#92400e" stroke="#1c1917" strokeWidth="1.6" />
        <path d="M18 14l6-7 3 9-3 9-6-7z" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.6" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

function BearTrapIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="10" fill="#334155" stroke="#94a3b8" strokeWidth="2.2" />
      <circle cx="16" cy="16" r="3.6" fill="#ef4444" />
      <circle cx="16" cy="7.5" r="1.4" fill="#f1f5f9" />
      <circle cx="16" cy="24.5" r="1.4" fill="#f1f5f9" />
      <circle cx="7.5" cy="16" r="1.4" fill="#f1f5f9" />
      <circle cx="24.5" cy="16" r="1.4" fill="#f1f5f9" />
    </svg>
  );
}

function BellIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M16 6a7 7 0 0 0-7 7v6l-2.5 3h19L23 19v-6a7 7 0 0 0-7-7z" fill="#facc15" stroke="#713f12" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="16" cy="24.5" r="2.5" fill="#ca8a04" stroke="#713f12" strokeWidth="1.4" />
    </svg>
  );
}

function EnergyDrinkIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="10" y="6" width="12" height="20" rx="2.5" fill="#0ea5e9" stroke="#0f172a" strokeWidth="1.8" />
      <rect x="11" y="5" width="10" height="3" rx="1" fill="#e2e8f0" />
      <path d="M17 11l-4 6h3.2l-1.2 4.5 4.2-6.2H16z" fill="#fde047" />
    </svg>
  );
}

function SnowballIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="9.5" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="2" />
      <circle cx="13" cy="13" r="2.5" fill="#ffffff" />
      <circle cx="19" cy="18" r="1.5" fill="#cbd5e1" />
    </svg>
  );
}

function MedkitIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="6" y="9" width="20" height="16" rx="3" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.8" />
      <path d="M12 9V7a2 2 0 012-2h4a2 2 0 012 2v2" fill="none" stroke="#fecaca" strokeWidth="2" />
      <rect x="14" y="12" width="4" height="10" rx="0.5" fill="#ffffff" />
      <rect x="11" y="15" width="10" height="4" rx="0.5" fill="#ffffff" />
    </svg>
  );
}

function BasketballIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="10" fill="#ea580c" stroke="#431407" strokeWidth="2" />
      <path d="M6 16h20M16 6v20M9 9c3.5 3.5 3.5 10.5 0 14M23 9c-3.5 3.5-3.5 10.5 0 14" fill="none" stroke="#1c1917" strokeWidth="1.4" />
    </svg>
  );
}

function TeleporterIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <ellipse cx="16" cy="16" rx="9" ry="11" fill="#22c55e" stroke="#bbf7d0" strokeWidth="2.2" />
      <ellipse cx="16" cy="16" rx="4.5" ry="6" fill="#dcfce7" />
    </svg>
  );
}

function ColoredGunIcon({ tint, className = 'h-7 w-7' }: { tint: string; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="4" y="11" width="23" height="6.5" rx="2" fill={tint} stroke="#0f172a" strokeWidth="1.8" />
      <rect x="7" y="17" width="6.5" height="9.5" rx="1.8" fill="#451a03" stroke="#0f172a" strokeWidth="1.6" />
      <rect x="20" y="9" width="5" height="2" rx="0.6" fill="#e2e8f0" />
    </svg>
  );
}

function computeWindowClimbExit(win: WindowDef, px: number, py: number): { x: number; y: number } {
  const mx = (win.x1 + win.x2) / 2;
  const my = (win.y1 + win.y2) / 2;
  const dx = win.x2 - win.x1;
  const dy = win.y2 - win.y1;
  const isHorizontal = Math.abs(dx) >= Math.abs(dy);
  const offset = 36;

  if (isHorizontal) {
    // Player north of horizontal window -> land south; vice versa
    return { x: mx, y: py < my ? my + offset : my - offset };
  }
  return { x: px < mx ? mx + offset : mx - offset, y: my };
}

type GameInitMsg = Extract<ServerMessage, { type: 'game:init' }>;

interface FloorStatusEntry {
  id: string;
  username: string;
  floor: FloorId;
  alive: boolean;
  hiding: boolean;
  bleeding?: boolean;
  bleedTimer?: number;
  hp?: number;
  maxHp?: number;
  isSelf: boolean;
}

const GUN_RANGE = 580;
const GUN_STUN_SEC = 4.0;
const BLEED_DURATION_SEC = 30;
const FREEZE_GUN_SEC = 3.0;
const FREEZE_SLOW_SEC = 5.0;
const TASER_STUN_SEC = 5.0;

export default function App() {
  const [gameKey, setGameKey] = useState(0);
  const [inLobby, setInLobby] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [room, setRoom] = useState<LobbyRoomState | null>(null);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [mpInit, setMpInit] = useState<GameInitMsg | null>(null);
  const [isSolo, setIsSolo] = useState(false);
  const [soloNight, setSoloNight] = useState(1);
  const [soloWeather, setSoloWeather] = useState<'random' | WeatherType>('random');
  const [soloActiveWeather, setSoloActiveWeather] = useState<WeatherType>('normal');
  const [skillTree, setSkillTree] = useState<SkillTreeState>(() => createDefaultSkillTree(null));
  const [unlockedNight, setUnlockedNight] = useState(1);
  const [skillTreeOpen, setSkillTreeOpen] = useState(false);
  const authFormBusyRef = useRef(false);

  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (authFormBusyRef.current) return;
      if (!nextUser) {
        setUser(null);
        setProfile(null);
        setRoom(null);
        setMpInit(null);
        setInLobby(true);
        setAuthReady(true);
        return;
      }
      try {
        const loaded = await ensureUserProfile(nextUser);
        setUser(nextUser);
        setProfile(loaded);
        setSkillTree(loadSkillTree(nextUser.uid, loaded.username));
        setUnlockedNight(loadUnlockedNight(nextUser.uid, loaded.username));
      } catch (err) {
        console.error('Failed to load user profile:', err);
        setUser(null);
        setProfile(null);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsubscribe();
  }, []);

  // Global WebSocket listener for lobby / room lifecycle
  useEffect(() => {
    if (!user || !profile) return;
    mpClient.connect();
    const unsubscribe = mpClient.subscribe((msg) => {
      if (msg.type === 'lobby:state') {
        setRoom({
          code: msg.code,
          hostId: msg.hostId,
          phase: msg.phase,
          maxPlayers: msg.maxPlayers,
          selectedNight: msg.selectedNight ?? 1,
          selectedWeather: msg.selectedWeather ?? 'random',
          players: msg.players,
        });
        setRoomError(null);
        mpClient.rememberRoom(msg.code, user.uid, profile.username);
      } else if (msg.type === 'lobby:error') {
        setRoomError(msg.message);
      } else if (msg.type === 'game:init') {
        setRoomError(null);
        setIsSolo(false);
        setMpInit(msg);
        setInLobby(false);
        setGameKey((k) => k + 1);
      } else if (msg.type === 'host:changed') {
        setRoom((prev) =>
          prev
            ? {
                ...prev,
                hostId: msg.hostId,
                players: prev.players.map((p) => ({ ...p, isHost: p.id === msg.hostId })),
              }
            : prev
        );
      }
    });
    return () => {
      unsubscribe();
    };
  }, [user, profile]);

  const handleAuthenticated = (nextUser: User, nextProfile: UserProfile) => {
    authFormBusyRef.current = false;
    setUser(nextUser);
    setProfile(nextProfile);
    setSkillTree(loadSkillTree(nextUser.uid, nextProfile.username));
    setUnlockedNight(loadUnlockedNight(nextUser.uid, nextProfile.username));
    setRoom(null);
    setMpInit(null);
    setInLobby(true);
    setAuthReady(true);
    setGameKey((k) => k + 1);
  };

  const handleUpgradeSkill = (branch: SkillBranchId) => {
    if (!user) return;
    setSkillTree((prev) => {
      const maxUp = branch === 'slots' ? 15 : 25;
      if (prev.points <= 0 || prev.upgrades[branch] >= maxUp) return prev;
      const next: SkillTreeState = {
        ...prev,
        points: prev.points - 1,
        upgrades: {
          ...prev.upgrades,
          [branch]: prev.upgrades[branch] + 1,
        },
      };
      saveSkillTree(user.uid, next);
      return next;
    });
  };

  const handleSelectPowerUp = (choice: Exclude<PowerUpChoice, null>) => {
    if (!user) return;
    setSkillTree((prev) => {
      const next: SkillTreeState = { ...prev, selectedPowerUp: choice };
      saveSkillTree(user.uid, next);
      return next;
    });
  };

  const handleNightWin = (completedNight: number) => {
    if (!user) return;
    setSkillTree((prev) => {
      const next: SkillTreeState = { ...prev, points: prev.points + SKILL_POINTS_PER_NIGHT };
      saveSkillTree(user.uid, next);
      return next;
    });
    if (completedNight < 7) {
      const nextUnlock = Math.max(unlockedNight, completedNight + 1);
      setUnlockedNight(nextUnlock);
      saveUnlockedNight(user.uid, nextUnlock);
    }
  };

  const handleSoloConfigChange = (night: number, weather: 'random' | WeatherType) => {
    const clamped = Math.max(1, Math.min(unlockedNight, night));
    setSoloNight(clamped);
    setSoloWeather(weather);
  };

  const handleRoomConfigChange = (night: number, weather: 'random' | WeatherType) => {
    if (!room || !user || room.hostId !== user.uid) return;
    mpClient.send({
      type: 'lobby:config',
      selectedNight: Math.max(1, Math.min(7, night)),
      selectedWeather: weather,
    });
  };

  const handleStartSolo = () => {
    if (room) {
      mpClient.send({ type: 'lobby:leave' });
      setRoom(null);
    }
    setRoomError(null);
    setIsSolo(true);
    setMpInit(null);
    setSoloActiveWeather(soloWeather === 'random' ? pickRandomWeather() : soloWeather);
    setGameKey((k) => k + 1);
    setInLobby(false);
  };

  const handleCreateRoom = () => {
    if (!user || !profile) return;
    setRoomError(null);
    mpClient.send({
      type: 'lobby:create',
      playerId: user.uid,
      username: profile.username,
    });
  };

  const handleJoinRoom = (code: string) => {
    if (!user || !profile) return;
    setRoomError(null);
    mpClient.send({
      type: 'lobby:join',
      code: code.trim().toUpperCase(),
      playerId: user.uid,
      username: profile.username,
    });
  };

  const handleLeaveRoom = () => {
    mpClient.send({ type: 'lobby:leave' });
    setRoom(null);
    setMpInit(null);
    setRoomError(null);
    setInLobby(true);
  };

  const resolveWeatherForStart = (sel: 'random' | WeatherType): WeatherType =>
    sel === 'random' ? pickRandomWeather() : sel;

  const emitRoomStart = (overrideNight?: number) => {
    const batteries = generateRandomBatteries();
    const planks = generateRandomPlanks(batteries);
    const keyPickup = generateRandomKey(batteries, planks);
    const targetNight = overrideNight ?? room?.selectedNight ?? 1;
    mpClient.send({
      type: 'lobby:start',
      batteries,
      planks,
      keyPickup,
      selectedNight: targetNight,
      weather: resolveWeatherForStart(room?.selectedWeather ?? 'random'),
    });
  };

  const handleStartRoomMatch = () => {
    if (!room || !user || room.hostId !== user.uid) return;
    emitRoomStart();
  };

  const handleRestartGame = (nextNightOverride?: number) => {
    if (!isSolo && room) {
      if (user && room.hostId === user.uid) {
        const batteries = generateRandomBatteries();
        const planks = generateRandomPlanks(batteries);
        const keyPickup = generateRandomKey(batteries, planks);
        const targetNight = nextNightOverride ?? room.selectedNight ?? 1;
        mpClient.send({
          type: 'game:restart',
          batteries,
          planks,
          keyPickup,
          selectedNight: targetNight,
          weather: resolveWeatherForStart(room.selectedWeather ?? 'random'),
        });
      }
      return;
    }
    if (typeof nextNightOverride === 'number') {
      setSoloNight(Math.max(1, Math.min(7, nextNightOverride)));
    }
    setSoloActiveWeather(resolveWeatherForStart(soloWeather));
    setGameKey((k) => k + 1);
  };

  const handleBackToLobby = () => {
    if (!isSolo && room) {
      mpClient.send({ type: 'lobby:leave' });
      setRoom(null);
    }
    setMpInit(null);
    setInLobby(true);
  };

  const handleLogout = async () => {
    authFormBusyRef.current = false;
    mpClient.send({ type: 'lobby:leave' });
    mpClient.disconnect();
    setRoom(null);
    setMpInit(null);
    await signOut(auth);
    setUser(null);
    setProfile(null);
    setInLobby(true);
  };

  if (!authReady) {
    return (
      <main className="flex h-screen w-screen items-center justify-center bg-[#06090c] text-xs font-bold tracking-widest text-zinc-400 uppercase">
        Đang tải tài khoản...
      </main>
    );
  }

  if (!user || !profile) {
    return (
      <AuthGate
        onAuthenticated={handleAuthenticated}
        onBusyChange={(busy) => {
          authFormBusyRef.current = busy;
        }}
      />
    );
  }

  if (inLobby) {
    return (
      <>
        <LobbyScreen
          profile={profile}
          userId={user.uid}
          room={room}
          roomError={roomError}
          soloNight={soloNight}
          soloWeather={soloWeather}
          unlockedNight={unlockedNight}
          skillPoints={skillTree.points}
          onOpenSkillTree={() => setSkillTreeOpen(true)}
          onSoloConfigChange={handleSoloConfigChange}
          onRoomConfigChange={handleRoomConfigChange}
          onStartSolo={handleStartSolo}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onLeaveRoom={handleLeaveRoom}
          onStartRoomMatch={handleStartRoomMatch}
          onLogout={handleLogout}
          onClearRoomError={() => setRoomError(null)}
        />
        {skillTreeOpen && (
          <SkillTreeModal
            tree={skillTree}
            onUpgrade={handleUpgradeSkill}
            onSelectPowerUp={handleSelectPowerUp}
            onClose={() => setSkillTreeOpen(false)}
          />
        )}
      </>
    );
  }

  const isMpMode = !isSolo && mpInit !== null;
  const isHost = isMpMode ? (room?.hostId ?? mpInit.hostId) === user.uid : true;
  const activeNight = isMpMode ? (mpInit.selectedNight ?? 1) : soloNight;
  const activeWeather: WeatherType = isMpMode ? (mpInit.weather ?? 'normal') : soloActiveWeather;

  return (
    <>
      <GameSession
        key={gameKey}
        user={user}
        profile={profile}
        mpInit={isMpMode ? mpInit : null}
        roomCode={isMpMode ? (room?.code ?? mpInit.code) : null}
        isHost={isHost}
        night={activeNight}
        weather={activeWeather}
        skillTree={skillTree}
        onOpenSkillTree={() => setSkillTreeOpen(true)}
        onNightWin={handleNightWin}
        onProfileUpdate={setProfile}
        onBackToLobby={handleBackToLobby}
        onLogout={handleLogout}
        onRestart={handleRestartGame}
      />
      {skillTreeOpen && (
        <SkillTreeModal
          tree={skillTree}
          onUpgrade={handleUpgradeSkill}
          onSelectPowerUp={handleSelectPowerUp}
          onClose={() => setSkillTreeOpen(false)}
        />
      )}
    </>
  );
}

function GameSession({
  user,
  profile,
  mpInit,
  roomCode,
  isHost,
  night,
  weather: initialWeather,
  skillTree,
  onOpenSkillTree,
  onNightWin,
  onProfileUpdate,
  onBackToLobby,
  onLogout,
  onRestart,
}: {
  user: User;
  profile: UserProfile;
  mpInit: GameInitMsg | null;
  roomCode: string | null;
  isHost: boolean;
  night: number;
  weather: WeatherType;
  skillTree: SkillTreeState;
  onOpenSkillTree: () => void;
  onNightWin: (night: number) => void;
  onProfileUpdate: (next: UserProfile) => void;
  onBackToLobby: () => void;
  onLogout: () => void;
  onRestart: (nextNightOverride?: number) => void;
}) {
  const nightCfg = getNightConfig(night);
  const [weather, setWeather] = useState<WeatherType>(initialWeather);
  const weatherMeta = getWeatherMeta(weather);
  const isDevAccount = isDevUser(profile.username);
  const slotCount = getInventorySlotCount(skillTree);
  const skillTreeRef = useRef(skillTree);
  skillTreeRef.current = skillTree;
  const weatherRef = useRef(weather);
  weatherRef.current = weather;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const camCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const recordedResultRef = useRef(false);
  const rewardedMoneyRef = useRef(false);
  const rewardedSkillRef = useRef(false);
  const usernameRef = useRef(profile.username);
  usernameRef.current = profile.username;
  const isHostRef = useRef(isHost);
  isHostRef.current = isHost;
  const isMp = mpInit !== null;

  const chatOpenRef = useRef(false);
  const modalOpenRef = useRef(false);
  const camStateRef = useRef<{ open: boolean; idx: number }>({ open: false, idx: 0 });
  const devRef = useRef({
    locateWolf: false,
    freezeWolf: false,
    fastForward: false,
    clockPaused: false,
    infiniteMoney: false,
    noclip: false,
    infiniteAmmo: false,
    godMode: false,
    invisible: false,
    wolfSpeedMult: 1.0,
    selfSpeedMult: 1.0,
  });

  const actionsRef = useRef<{
    useInventorySlot: (slotIndex: number) => void;
    sendChat: (text: string) => void;
    buyShopItem: (itemId: ShopItemId) => void;
    toggleFreezeWolf: () => void;
    skipPhaseOrAdvance: () => void;
    toggleClockPaused: () => void;
    toggleInfiniteAmmo: () => void;
    toggleGodMode: () => void;
    toggleInvisible: () => void;
    setWolfSpeedMult: (val: number) => void;
    setSelfSpeedMult: (val: number) => void;
    duplicateWolf: () => void;
    setWeatherLive: (w: WeatherType) => void;
    giveItem: (kind: InventoryItemKind, qty?: number) => void;
    spawnPortal: (floor: FloorId, x: number, y: number, label: string) => void;
    teleport: (floor: FloorId, x: number, y: number, label: string) => void;
    teleportToWolf: () => void;
    teleportToPlayer: (playerId: string) => void;
    bringPlayer: (playerId: string) => void;
    forceWhistle: (playerId: string) => void;
    spawnRoulette: () => void;
    pickRouletteCup: (cupIdx: number) => void;
    completeCaveQuest: () => void;
  }>({
    useInventorySlot: () => {},
    sendChat: () => {},
    buyShopItem: () => {},
    toggleFreezeWolf: () => {},
    skipPhaseOrAdvance: () => {},
    toggleClockPaused: () => {},
    toggleInfiniteAmmo: () => {},
    toggleGodMode: () => {},
    toggleInvisible: () => {},
    setWolfSpeedMult: () => {},
    setSelfSpeedMult: () => {},
    duplicateWolf: () => {},
    setWeatherLive: () => {},
    giveItem: () => {},
    spawnPortal: () => {},
    teleport: () => {},
    teleportToWolf: () => {},
    teleportToPlayer: () => {},
    bringPlayer: () => {},
    forceWhistle: () => {},
    spawnRoulette: () => {},
    pickRouletteCup: () => {},
    completeCaveQuest: () => {},
  });

  const [noiseBars, setNoiseBars] = useState(0);
  const [batteryPct, setBatteryPct] = useState(100);
  const [flashlightState, setFlashlightState] = useState(true);
  const [inventory, setInventory] = useState<Array<InventoryItem | null>>(() =>
    Array.from({ length: slotCount }, () => null)
  );
  const [selectedSlot, setSelectedSlot] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [subtitle, setSubtitle] = useState<string | null>(null);
  const [dayPhaseHud, setDayPhaseHud] = useState<DayPhase>('morning');
  const [morningLeftHud, setMorningLeftHud] = useState(MORNING_DURATION_SEC);
  const [timeLeftSec, setTimeLeftSec] = useState(NIGHT_DURATION_SEC);
  const [gameResult, setGameResult] = useState<'playing' | 'win' | 'caught'>('playing');
  const [loseReason, setLoseReason] = useState<string | null>(null);
  const [showJumpscare, setShowJumpscare] = useState(false);
  const [localCaught, setLocalCaught] = useState(false);
  const [deadByBleed, setDeadByBleed] = useState(false);
  const [bleedSecHud, setBleedSecHud] = useState(0);
  const [hideLeftHud, setHideLeftHud] = useState(0);
  const [slipSecHud, setSlipSecHud] = useState(0);
  const [speedBuffHud, setSpeedBuffHud] = useState(0);
  const [enrageFinalMinHud, setEnrageFinalMinHud] = useState(false);
  const [hpHud, setHpHud] = useState<number>(() => getMaxHpPercent(skillTree, false));
  const [maxHpHud, setMaxHpHud] = useState<number>(() => getMaxHpPercent(skillTree, false));
  const [frozenHud, setFrozenHud] = useState(false);
  const [freezeBreakCount, setFreezeBreakCount] = useState(0);
  const [drunkHud, setDrunkHud] = useState(false);
  const [trapSlowHud, setTrapSlowHud] = useState(false);
  const [fallSlowHud, setFallSlowHud] = useState(0);
  const [bossHpHud, setBossHpHud] = useState(WOLF_BOSS_MAX_HP);
  const [speedForceHud, setSpeedForceHud] = useState(0);
  const [telekinesisWarning, setTelekinesisWarning] = useState(false);
  const [objectiveProgHud, setObjectiveProgHud] = useState<ObjectiveProgress>(() =>
    createInitialObjectiveProgress()
  );
  const [rouletteTableHud, setRouletteTableHud] = useState<RouletteTableState | null>(null);
  const [rouletteOpen, setRouletteOpen] = useState(false);
  const [caveQuestOpen, setCaveQuestOpen] = useState(false);
  const [skillCdHud, setSkillCdHud] = useState({ dash: 0, medkit: 0, instant: 0, tele: 0, ult: 0 });
  const [money, setMoney] = useState<number>(() => loadPlayerMoney(user.uid));
  const [ownedNightVision, setOwnedNightVision] = useState(false);
  const [ownedCamera, setOwnedCamera] = useState(false);
  const [ownedRadar, setOwnedRadar] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [activeCamIdx, setActiveCamIdx] = useState(0);
  const [radarInfo, setRadarInfo] = useState<{ floor: FloorId; distM: number; angle: number } | null>(null);

  // Dev Menu state (phongfemboi ONLY)
  const [devLocateWolf, setDevLocateWolf] = useState(false);
  const [devFreezeWolf, setDevFreezeWolf] = useState(false);
  const [devFastForward, setDevFastForward] = useState(false);
  const [devClockPaused, setDevClockPaused] = useState(false);
  const [devInfiniteMoney, setDevInfiniteMoney] = useState(false);
  const [devNoclip, setDevNoclip] = useState(false);
  const [devInfiniteAmmo, setDevInfiniteAmmo] = useState(false);
  const [devGodMode, setDevGodMode] = useState(false);
  const [devInvisible, setDevInvisible] = useState(false);
  const [devWolfSpeed, setDevWolfSpeed] = useState(1.0);
  const [devSelfSpeed, setDevSelfSpeed] = useState(1.0);

  const [playerStatuses, setPlayerStatuses] = useState<FloorStatusEntry[]>(() => [
    {
      id: user.uid,
      username: profile.username,
      floor: 'f1',
      alive: true,
      hiding: false,
      bleeding: false,
      bleedTimer: 0,
      hp: getMaxHpPercent(skillTree, false),
      maxHp: getMaxHpPercent(skillTree, false),
      isSelf: true,
    },
  ]);

  // Chat state (bottom-left)
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    modalOpenRef.current = shopOpen || cameraOpen || rouletteOpen || caveQuestOpen;
    camStateRef.current = { open: cameraOpen, idx: activeCamIdx };
  }, [shopOpen, cameraOpen, rouletteOpen, caveQuestOpen, activeCamIdx]);

  useEffect(() => {
    devRef.current = {
      locateWolf: isDevAccount && devLocateWolf,
      freezeWolf: devFreezeWolf,
      fastForward: isDevAccount && devFastForward,
      clockPaused: devClockPaused,
      infiniteMoney: isDevAccount && devInfiniteMoney,
      noclip: isDevAccount && devNoclip,
      infiniteAmmo: isDevAccount && devInfiniteAmmo,
      godMode: isDevAccount && devGodMode,
      invisible: isDevAccount && devInvisible,
      wolfSpeedMult: devWolfSpeed,
      selfSpeedMult: isDevAccount ? devSelfSpeed : 1.0,
    };
  }, [
    isDevAccount,
    devLocateWolf,
    devFreezeWolf,
    devFastForward,
    devClockPaused,
    devInfiniteMoney,
    devNoclip,
    devInfiniteAmmo,
    devGodMode,
    devInvisible,
    devWolfSpeed,
    devSelfSpeed,
  ]);

  useEffect(() => {
    savePlayerMoney(user.uid, money);
  }, [user.uid, money]);

  // Reward money + skill points + unlock next night on win once per round
  useEffect(() => {
    if (gameResult !== 'win') return;
    if (!rewardedMoneyRef.current) {
      rewardedMoneyRef.current = true;
      setMoney((prev) => prev + nightCfg.rewardMoney);
    }
    if (!rewardedSkillRef.current) {
      rewardedSkillRef.current = true;
      onNightWin(night);
    }
  }, [gameResult, nightCfg.rewardMoney, night, onNightWin]);

  useEffect(() => {
    chatOpenRef.current = chatOpen;
    if (chatOpen) {
      window.setTimeout(() => chatInputRef.current?.focus(), 0);
    }
  }, [chatOpen]);

  // Persist match outcome (wins / losses / bestSurvivedSec) once per round end
  useEffect(() => {
    if (gameResult === 'playing' || recordedResultRef.current) return;
    recordedResultRef.current = true;
    const survived =
      gameResult === 'win' ? NIGHT_DURATION_SEC : Math.max(0, NIGHT_DURATION_SEC - timeLeftSec);
    void recordMatchResult(user, profile, gameResult, survived)
      .then((updated) => onProfileUpdate(updated))
      .catch((err) => {
        console.error('Failed to save match stats:', err);
      });
  }, [gameResult, timeLeftSec, user, profile, onProfileUpdate]);

  useEffect(() => {
    document.documentElement.classList.add('dark');

    let chatSeq = 1;
    const pushChat = (sender: string, text: string, isWolf = false) => {
      setChatMessages((prev) => [...prev.slice(-11), { id: chatSeq++, sender, text, isWolf }]);
    };

    const showToast = (msg: string) => {
      setToast(msg);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 2200);
    };

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const lightCanvas = document.createElement('canvas');
    const lightCtx = lightCanvas.getContext('2d');
    if (!lightCtx) return;

    const visionCanvas = document.createElement('canvas');
    const visionCtx = visionCanvas.getContext('2d');
    if (!visionCtx) return;

    // Load user's wolf face attachment & phongfemboi custom plushie skin
    const wolfImg = new Image();
    wolfImg.src = '/assets/aistudio/image_0b8a5408.png';
    let customSkinCanvas: HTMLCanvasElement | null = null;
    loadCustomSkinCanvas(DEV_SKIN_URL, (c) => {
      customSkinCanvas = c;
    });

    const doors: DoorDef[] = createInitialDoors();
    if (mpInit) {
      for (const d of doors) {
        const synced = mpInit.doors[d.id];
        if (synced) {
          d.isOpen = synced.isOpen;
          d.isLocked = synced.isLocked;
          d.isBoarded = synced.isBoarded;
          d.isBroken = synced.isBroken;
          d.angle = synced.isOpen ? d.openAngle : d.closedAngle;
          d.targetAngle = d.angle;
        }
      }
    }
    const trees = generateForest();
    const choppedTrees = new Set<number>(mpInit?.choppedTrees ?? []);
    const treeChopHits = new Map<number, number>();
    let liveTrees: TreeDef[] = trees.filter((_, idx) => !choppedTrees.has(idx));
    const rebuildLiveTrees = () => {
      liveTrees = trees.filter((_, idx) => !choppedTrees.has(idx));
    };

    const traps: BearTrap[] = mpInit?.traps
      ? mpInit.traps.map((t) => ({ ...t }))
      : [];
    let axePickedUp = false;
    let trapSeq = 1;
    let woodSeq = 1;

    const batteries: BatteryPickup[] = mpInit
      ? mpInit.batteries.map((b) => ({ ...b }))
      : generateRandomBatteries();
    const planks: PlankPickup[] = mpInit
      ? mpInit.planks.map((p) => ({ ...p }))
      : generateRandomPlanks(batteries);
    let keyPickup: KeyPickup | null = mpInit
      ? mpInit.keyPickup
        ? { ...mpInit.keyPickup }
        : null
      : generateRandomKey(batteries, planks);
    const droppedItems: DroppedItem[] = mpInit?.droppedItems
      ? mpInit.droppedItems.map((d) => ({ ...d }))
      : [];
    let atticCrateOpen = Boolean(mpInit?.atticCrateOpen);

    const boardedWindows = new Set<string>(mpInit?.boardedWindows ?? []);
    const brokenWindows = new Set<string>(mpInit?.brokenWindows ?? []);
    const keys = new Set<string>();
    const ripples: SoundRipple[] = [];
    const projectiles: ThrownProjectile[] = [];
    const tracers: GunTracer[] = [];
    const bloodDrops: BloodDrop[] = [];
    let bleedDropAccum = 0;
    let lastReportedBleedHud = 0;
    const remotePlayers = new Map<string, RemotePlayerState>();
    if (mpInit) {
      for (const rp of mpInit.players) {
        if (rp.id !== user.uid) remotePlayers.set(rp.id, { ...rp });
      }
    }

    const invSlots: Array<InventoryItem | null> = Array.from(
      { length: slotCount },
      () => null
    );
    let currentSelectedSlot = 0;

    // Initial player spawn (spread slightly in multiplayer)
    const selfInit = mpInit?.players.find((p) => p.id === user.uid);
    const initialMaxHp = getMaxHpPercent(skillTreeRef.current, false);
    const player = {
      x: selfInit ? selfInit.x : -21 * WORLD_SCALE,
      y: selfInit ? selfInit.y : 212 * WORLD_SCALE,
      angle: -Math.PI / 2,
      walkPhase: 0,
      floor: (selfInit ? selfInit.floor : 'f1') as FloorId,
      alive: selfInit ? selfInit.alive : true,
      bleeding: Boolean(selfInit?.bleeding),
      bleedTimer: selfInit?.bleedTimer ?? 0,
      hp: initialMaxHp,
      maxHp: initialMaxHp,
      hasArmor: false,
      iframeTimer: 0,
      frozenTimer: 0,
      freezeSlowTimer: 0,
      freezeBreakTaps: 0,
      trapSlow: false,
      fallSlowTimer: 0,
      drunk: false,
      selfReviveUsed: false,
      teammateReviveUsed: false,
      activeStairId: null as string | null,
      hidingFurn: null as FurnitureDef | null,
      hideExitX: selfInit ? selfInit.x : -21 * WORLD_SCALE,
      hideExitY: selfInit ? selfInit.y : 212 * WORLD_SCALE,
      climbing: null as {
        fromX: number;
        fromY: number;
        toX: number;
        toY: number;
        t: number;
        fallToF1?: boolean;
      } | null,
    };

    // Skill cooldowns & active states
    let dashCd = 0;
    let dashTimer = 0;
    let dashDirX = 0;
    let dashDirY = 0;
    let medkitCd = 0;
    let instantBuildCd = 0;
    let telekinesisCd = 0;
    let ultCd = 0;
    let speedForceTimer = 0;
    let lastSkillCdPushAt = 0;

    // Extra world entities (Turn 3)
    const objProg: ObjectiveProgress = createInitialObjectiveProgress();
    const objectivePickups: ObjectivePickup[] = generateNightObjectives(night);
    let miniBreakerHold: { id: string; elapsed: number } | null = null;
    let radioHold = 0;
    const corpses: Corpse[] = [];
    const turrets: Turret[] = [];
    const portals: PortalState[] = [];
    let portalSeq = 1;
    let turretSeq = 1;
    let rouletteTable: RouletteTableState | null = null;
    let extraWolves: Array<{
      id: string;
      x: number;
      y: number;
      angle: number;
      floor: FloorId;
      stunTimer: number;
      slowTimer: number;
      enrageTimer: number;
      moving: boolean;
    }> = [];
    let bossHp = WOLF_BOSS_MAX_HP;
    let ducCopWolfDmgDealt = 0;
    let basketballWorld: { floor: FloorId; x: number; y: number } | null = {
      floor: BASKETBALL_SPAWN.floor,
      x: BASKETBALL_SPAWN.x,
      y: BASKETBALL_SPAWN.y,
    };

    // NPC Đức Cớp (wanders indoors, laughs every ~30s luring wolf, pulls knife on Night 7!)
    const ducCop = {
      floor: 'f1' as FloorId,
      x: 115 * WORLD_SCALE,
      y: 120 * WORLD_SCALE,
      angle: 0,
      targetX: 115 * WORLD_SCALE,
      targetY: 120 * WORLD_SCALE,
      laughTimer: 26,
      laughingShow: 0,
      attackCd: 0,
      wanderTimer: 0,
    };

    const syncHpHud = () => {
      setHpHud(Math.round(player.hp));
      setMaxHpHud(Math.round(player.maxHp));
    };

    const pushObjectivesHud = () => {
      setObjectiveProgHud({
        ...objProg,
        miniBreakers: { ...objProg.miniBreakers },
      });
    };

    // Build wall-safe BFS navigation grids (f1, basement, f2 — wolf never enters attic)
    const navGrids: Record<'f1' | 'basement' | 'f2', NavGrid> = {
      f1: buildNavGrid(FLOORS.f1, trees),
      basement: buildNavGrid(FLOORS.basement, trees),
      f2: buildNavGrid(FLOORS.f2, trees),
    };

    // Wolf AI state (spawns randomly from any side in the forest, prowls outside 30s before breaking in!)
    const rawWolfSpawn = spawnWolfInForest();
    const wolfSpawn = resolveWolfCollisions(
      rawWolfSpawn.x,
      rawWolfSpawn.y,
      WOLF_RADIUS,
      FLOORS.f1,
      doors,
      trees
    );
    const startProwlIdx = getNearestOutsideProwlIndex(wolfSpawn.x, wolfSpawn.y);
    const wolf: {
      x: number;
      y: number;
      angle: number;
      floor: FloorId;
      mode:
        | 'prowl_outside'
        | 'approach_breach'
        | 'breaking_entry'
        | 'climbing_window'
        | 'patrol'
        | 'investigate'
        | 'chase';
      prowlTimer: number;
      prowlIdx: number;
      patrolIdx: number;
      breachTarget: BreachTarget | null;
      breakTimer: number;
      breakDuration: number;
      lockedDoorTarget: DoorDef | null;
      openDoorTarget: DoorDef | null;
      openDoorTimer: number;
      climbStartX: number;
      climbStartY: number;
      climbT: number;
      investigateX: number;
      investigateY: number;
      investigateFloor: FloorId;
      investigateTimer: number;
      stunTimer: number;
      freezeTimer: number;
      enrageTimer: number;
      slowTimer: number;
      seenFreezeTimer: number;
      seenCooldown: number;
      seeChatCooldown: number;
      pauseTimer: number;
      pauseBaseAngle: number;
      outsideChase: boolean;
      targetRoom: { floor: 'f1' | 'basement' | 'f2'; x: number; y: number } | null;
      hopsSinceBasement: number;
      stairWalk: {
        stairId: 'stairs_basement' | 'stairs_main';
        targetFloor: FloorId;
        midY: number;
        toY: number;
        crossedMid: boolean;
        advancePatrol: boolean;
      } | null;
      basementBreakerRolled: boolean;
      moving: boolean;
      path: Array<{ x: number; y: number }>;
      pathTargetX: number;
      pathTargetY: number;
      pathFloor: FloorId;
      pathRefreshTimer: number;
      stuckTimer: number;
      stuckCheckX: number;
      stuckCheckY: number;
    } = {
      x: wolfSpawn.x,
      y: wolfSpawn.y,
      angle: Math.atan2(BASEMENT_DOOR_POS.y - wolfSpawn.y, BASEMENT_DOOR_POS.x - wolfSpawn.x),
      floor: 'f1',
      mode: 'prowl_outside',
      prowlTimer: nightCfg.prowlSec,
      prowlIdx: startProwlIdx,
      patrolIdx: 0,
      breachTarget: null,
      breakTimer: 0,
      breakDuration: WOLF_DOOR_BREAK_SEC,
      lockedDoorTarget: null,
      openDoorTarget: null,
      openDoorTimer: 0,
      climbStartX: 0,
      climbStartY: 0,
      climbT: 0,
      investigateX: 0,
      investigateY: 0,
      investigateFloor: 'f1',
      investigateTimer: 0,
      stunTimer: 0,
      freezeTimer: 0,
      enrageTimer: night === 7 ? 9999 : 0,
      slowTimer: 0,
      seenFreezeTimer: 0,
      seenCooldown: 0,
      seeChatCooldown: 0,
      pauseTimer: 1.2,
      pauseBaseAngle: Math.atan2(BASEMENT_DOOR_POS.y - wolfSpawn.y, BASEMENT_DOOR_POS.x - wolfSpawn.x),
      outsideChase: false,
      targetRoom: null,
      hopsSinceBasement: 0,
      stairWalk: null,
      basementBreakerRolled: false,
      moving: false,
      path: [],
      pathTargetX: 0,
      pathTargetY: 0,
      pathFloor: 'f1',
      pathRefreshTimer: 0,
      stuckTimer: 0,
      stuckCheckX: wolfSpawn.x,
      stuckCheckY: wolfSpawn.y,
    };

    let eventSubtitle: string | null = null;
    let eventSubtitleTimer = 0;
    let lastSubtitleShown: string | null = null;

    let totalElapsedFromStart = mpInit?.startedAt
      ? Math.max(0, (Date.now() - mpInit.startedAt) / 1000)
      : 0;
    let dayPhase: DayPhase = totalElapsedFromStart < MORNING_DURATION_SEC ? 'morning' : 'night';
    let morningLeft = Math.max(0, MORNING_DURATION_SEC - totalElapsedFromStart);
    let lastReportedMorningLeft = Math.ceil(morningLeft);
    let lastReportedDayPhase: DayPhase = dayPhase;
    let finalMinuteEnrage = night === 7;
    let darkness = dayPhase === 'morning' ? 0 : 1;

    let flashlightOn = true;
    let flashlightBattery = 100;
    let lastReportedBattery = 100;
    let localOwnedNightVision = false;
    let localOwnedCamera = false;
    let localOwnedRadar = false;
    // Night 1 starts with breaker OFF!
    let powerOn = night === 1 ? false : mpInit ? mpInit.powerOn : true;

    let hideTimer = 0;
    let lastReportedHideHud = 0;
    let speedBuffTimer = 0;
    let lastReportedSpeedHud = 0;
    let slipTimer = 0;
    let lastReportedSlipHud = 0;
    let slipCheckAccum = 0;
    let outdoorNoiseAccum = 0;
    let thunderCheckAccum = 0;
    let lightningFlash = 0;
    let snowballHoldElapsed = 0;
    let breakerRepairHold = 0;
    let lKeyHold: { door: DoorDef; elapsed: number; peeking: boolean } | null = null;
    let peekingDoor: DoorDef | null = null;
    let lastRadarPushAt = 0;

    let mouseActive = false;
    let mouseX = 0;
    let mouseY = 0;
    let viewWidth = window.innerWidth;
    let viewHeight = window.innerHeight;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsedSec = 0;

    let nightElapsed =
      dayPhase === 'night'
        ? clamp(totalElapsedFromStart - MORNING_DURATION_SEC, 0, NIGHT_DURATION_SEC)
        : 0;
    let lastReportedTimeLeft = NIGHT_DURATION_SEC - nightElapsed;
    let gameOverState: 'playing' | 'win' | 'caught' = mpInit
      ? mpInit.phase === 'win'
        ? 'win'
        : mpInit.phase === 'caught'
        ? 'caught'
        : 'playing'
      : 'playing';
    if (mpInit?.wolf) {
      wolf.x = mpInit.wolf.x;
      wolf.y = mpInit.wolf.y;
      wolf.angle = mpInit.wolf.angle;
      wolf.floor = mpInit.wolf.floor;
      const validModes = new Set([
        'prowl_outside',
        'approach_breach',
        'breaking_entry',
        'climbing_window',
        'patrol',
        'investigate',
        'chase',
      ]);
      if (validModes.has(mpInit.wolf.mode)) {
        wolf.mode = mpInit.wolf.mode as typeof wolf.mode;
      }
      if (typeof mpInit.wolf.prowlTimer === 'number') {
        wolf.prowlTimer = mpInit.wolf.prowlTimer;
      }
      wolf.stunTimer = mpInit.wolf.stunTimer;
      wolf.enrageTimer = mpInit.wolf.enrageTimer;
      wolf.slowTimer = mpInit.wolf.slowTimer ?? 0;
      wolf.moving = mpInit.wolf.moving;
    }

    let remoteWolfTarget: {
      x: number;
      y: number;
      angle: number;
      floor: FloorId;
      mode: string;
      prowlTimer?: number;
      stunTimer: number;
      enrageTimer: number;
      slowTimer?: number;
      breakRatio: number;
      moving: boolean;
    } | null = mpInit?.wolf
      ? {
          x: mpInit.wolf.x,
          y: mpInit.wolf.y,
          angle: mpInit.wolf.angle,
          floor: mpInit.wolf.floor,
          mode: mpInit.wolf.mode,
          prowlTimer: mpInit.wolf.prowlTimer,
          stunTimer: mpInit.wolf.stunTimer,
          enrageTimer: mpInit.wolf.enrageTimer,
          slowTimer: mpInit.wolf.slowTimer ?? 0,
          breakRatio: mpInit.wolf.breakRatio,
          moving: mpInit.wolf.moving,
        }
      : null;

    let nearestDoor: DoorDef | null = null;
    let nearestBattery: BatteryPickup | null = null;
    let nearestPlank: PlankPickup | null = null;
    let nearestKey: KeyPickup | null = null;
    let nearestDropped: DroppedItem | null = null;
    let nearestWindow: NearbyWindow | null = null;
    let nearestHiding: FurnitureDef | null = null;
    let nearestObjPickup: ObjectivePickup | null = null;
    let nearestMiniBreakerId: string | null = null;
    let nearGenerator = false;
    let nearRadio = false;
    let nearVan = false;
    let nearBasketball = false;
    let nearestPortal: PortalState | null = null;
    let nearRoulette = false;
    let nearestTreeIdx = -1;
    let nearBreaker = false;
    let nearGunCrate = false;
    let nearBandage = false;
    let nearMerchant = false;
    let nearAxe = false;
    let activePrompt:
      | 'none'
      | 'merchant'
      | 'van'
      | 'portal'
      | 'roulette'
      | 'basketball'
      | 'obj_pickup'
      | 'mini_breaker'
      | 'generator'
      | 'radio'
      | 'axe'
      | 'tree'
      | 'breaker'
      | 'gun_crate'
      | 'bandage'
      | 'key'
      | 'battery'
      | 'plank'
      | 'dropped'
      | 'door'
      | 'window'
      | 'hide' = 'none';

    let noiseLevel = 0;
    let lastReportedBars = 0;
    let lastStepSign = 0;
    let lastNoiseEventX = player.x;
    let lastNoiseEventY = player.y;
    let lastNoiseEventFloor: FloorId = player.floor;

    let eDoorHold: { door: DoorDef; elapsed: number; triggered: boolean } | null = null;
    let qBoardHold:
      | { targetType: 'door'; door: DoorDef; elapsed: number; nextTap: number }
      | { targetType: 'window'; winInfo: NearbyWindow; elapsed: number; nextTap: number }
      | null = null;

    let lastPlayerSyncAt = 0;
    let lastWolfSyncAt = 0;
    let lastRafTime = performance.now();
    let lastReceivedWolfStateAt = Date.now();
    let lastStatusPushAt = 0;

    const breakerFurn = FLOORS.basement.furniture.find((f) => f.kind === 'breaker_box') ?? null;
    const gunCrateFurn = FLOORS.attic.furniture.find((f) => f.kind === 'gun_crate') ?? null;
    const doorById = new Map<string, DoorDef>();
    for (const d of doors) doorById.set(d.id, d);

    const syncDoorToNetwork = (d: DoorDef) => {
      if (!isMp) return;
      mpClient.send({
        type: 'door:update',
        doorId: d.id,
        isOpen: d.isOpen,
        isLocked: d.isLocked,
        isBoarded: Boolean(d.isBoarded),
        isBroken: Boolean(d.isBroken),
      });
    };

    const syncPlayerStatusesHud = (force = false) => {
      if (!force && elapsedSec - lastStatusPushAt < 0.25) return;
      lastStatusPushAt = elapsedSec;
      const entries: FloorStatusEntry[] = [
        {
          id: user.uid,
          username: usernameRef.current || 'Bạn',
          floor: player.floor,
          alive: player.alive,
          hiding: Boolean(player.hidingFurn),
          bleeding: player.bleeding,
          bleedTimer: player.bleedTimer,
          hp: Math.round(player.hp),
          maxHp: Math.round(player.maxHp),
          isSelf: true,
        },
      ];
      for (const rp of remotePlayers.values()) {
        entries.push({
          id: rp.id,
          username: rp.username,
          floor: rp.floor,
          alive: rp.alive,
          hiding: rp.hiding,
          bleeding: Boolean(rp.bleeding),
          bleedTimer: rp.bleedTimer ?? 0,
          hp: rp.hp ?? 100,
          maxHp: rp.maxHp ?? 100,
          isSelf: false,
        });
      }
      setPlayerStatuses(entries);
    };

    const triggerEventSubtitle = (text: string, duration = 3.0, broadcastToRoom = true) => {
      eventSubtitle = text;
      eventSubtitleTimer = duration;
      if (isMp && broadcastToRoom && isHostRef.current) {
        mpClient.send({ type: 'subtitle:broadcast', text });
      }
    };

    const hasKeyInInventory = (): boolean =>
      invSlots.some((s) => s !== null && s.kind === 'key' && s.count > 0);

    const hasAnyGunInInventory = (): boolean =>
      invSlots.some(
        (s) =>
          s !== null &&
          (s.kind === 'gun' || s.kind === 'freeze_gun' || s.kind === 'taser_gun') &&
          s.count > 0
      );

    const isHoldingGun = (): boolean => {
      const s = invSlots[currentSelectedSlot];
      return Boolean(
        s &&
          (s.kind === 'gun' || s.kind === 'freeze_gun' || s.kind === 'taser_gun') &&
          s.count > 0
      );
    };

    const lureWolfTo = (floor: FloorId, wx: number, wy: number, duration = 7.5, broadcast = true) => {
      if (floor === 'attic') return;
      if (
        dayPhase === 'night' &&
        wolf.stunTimer <= 0 &&
        gameOverState === 'playing' &&
        wolf.mode !== 'prowl_outside' &&
        wolf.mode !== 'approach_breach' &&
        wolf.mode !== 'breaking_entry' &&
        wolf.mode !== 'climbing_window'
      ) {
        wolf.investigateX = wx;
        wolf.investigateY = wy;
        wolf.investigateFloor = floor;
        wolf.investigateTimer = Math.max(wolf.investigateTimer, duration);
        wolf.pauseTimer = 0;
        if (wolf.mode !== 'chase') wolf.mode = 'investigate';
        clearWolfPath();
      }
      if (isMp && broadcast) {
        mpClient.send({ type: 'wolf:lure', floor, x: wx, y: wy });
      }
    };

    const emitNoise = (amount: number, wx: number, wy: number, rippleMaxR = 0, ignoreRain = false) => {
      if (amount <= 0) return;
      const isOutdoors = isPlayerOutsideF1(player.floor, wx, wy);
      const curW = weatherRef.current;
      const rainMult =
        !ignoreRain && isOutdoors && (curW === 'rain' || curW === 'thunderstorm')
          ? RAIN_NOISE_MULT
          : 1;
      const effectiveAmount = amount * rainMult;
      noiseLevel = clamp(Math.max(noiseLevel, effectiveAmount), 0, NOISE_BAR_COUNT);
      lastNoiseEventX = wx;
      lastNoiseEventY = wy;
      lastNoiseEventFloor = player.floor;
      if (rippleMaxR > 0) {
        ripples.push({ x: wx, y: wy, r: 8, maxR: rippleMaxR, alpha: 0.72 });
      }
      // ANY noise >= 4 lures the wolf to that sound location!
      if (effectiveAmount >= WOLF_HEAR_THRESHOLD) {
        lureWolfTo(player.floor, wx, wy, effectiveAmount >= 8 ? 10 : 7.5, true);
      }
    };

    const syncInventory = () => {
      setInventory(invSlots.map((slot) => (slot ? { ...slot } : null)));
    };

    const syncBatteryHud = (force = false) => {
      const rounded = Math.round(flashlightBattery);
      if (force || rounded !== lastReportedBattery) {
        lastReportedBattery = rounded;
        setBatteryPct(rounded);
      }
    };

    const findSlotForAdd = (kind: InventoryItemKind): number => {
      const maxStack = getMaxStackForKind(kind);
      const stackIdx = invSlots.findIndex(
        (s) => s !== null && s.kind === kind && s.count < maxStack
      );
      if (stackIdx !== -1) return stackIdx;
      return invSlots.findIndex((s) => s === null);
    };

    const addItemToInventory = (kind: InventoryItemKind, qty = 1): number => {
      const maxStack = getMaxStackForKind(kind);
      let remaining = qty;
      for (let i = 0; i < invSlots.length && remaining > 0; i++) {
        const s = invSlots[i];
        if (s && s.kind === kind && s.count < maxStack) {
          const add = Math.min(remaining, maxStack - s.count);
          s.count += add;
          remaining -= add;
        }
      }
      for (let i = 0; i < invSlots.length && remaining > 0; i++) {
        if (invSlots[i] === null) {
          const add = Math.min(remaining, maxStack);
          invSlots[i] = { kind, count: add };
          remaining -= add;
        }
      }
      syncInventory();
      return qty - remaining;
    };

    const hasPlankInInventory = (): boolean =>
      invSlots.some((s) => s !== null && s.kind === 'plank' && s.count > 0);

    const consumeOneItem = (kind: InventoryItemKind, preferSelected = true): boolean => {
      let idx = -1;
      if (
        preferSelected &&
        invSlots[currentSelectedSlot]?.kind === kind &&
        invSlots[currentSelectedSlot]!.count > 0
      ) {
        idx = currentSelectedSlot;
      } else {
        idx = invSlots.findIndex((s) => s !== null && s.kind === kind && s.count > 0);
      }
      if (idx === -1) return false;
      const slot = invSlots[idx]!;
      if (slot.count > 1) slot.count -= 1;
      else invSlots[idx] = null;
      syncInventory();
      return true;
    };

    const breakDoor = (door: DoorDef) => {
      door.isBroken = true;
      door.isBoarded = false;
      door.isLocked = false;
      door.isOpen = true;
      door.targetAngle = door.openAngle;
      door.angle = door.openAngle;
      syncDoorToNetwork(door);
      const pairedId = getPairedFrenchDoorId(door.id);
      if (pairedId) {
        const p = doorById.get(pairedId);
        if (p) {
          p.isBroken = true;
          p.isBoarded = false;
          p.isLocked = false;
          p.isOpen = true;
          p.targetAngle = p.openAngle;
          p.angle = p.openAngle;
          syncDoorToNetwork(p);
        }
      }
      playBreakSound(false);
      triggerEventSubtitle('a door broken', 3.2);
      const mx = door.hingeX + Math.cos(door.closedAngle) * (door.length / 2);
      const my = door.hingeY + Math.sin(door.closedAngle) * (door.length / 2);
      ripples.push({ x: mx, y: my, r: 10, maxR: 155, alpha: 0.85 });
    };

    const toggleDoor = (door: DoorDef, quiet = false) => {
      const endX = door.hingeX + Math.cos(door.closedAngle) * door.length;
      const endY = door.hingeY + Math.sin(door.closedAngle) * door.length;
      const mx = (door.hingeX + endX) / 2;
      const my = (door.hingeY + endY) / 2;

      if (door.isBroken) {
        showToast('Cửa đã bị sói phá!');
        return;
      }
      if (door.isBoarded) {
        emitNoise(2.4, mx, my, 64);
        playDoorLockedRattleSound();
        showToast('Cửa đã đóng gỗ');
        return;
      }
      if (door.isLocked) {
        emitNoise(3.0, mx, my, 80);
        playDoorLockedRattleSound();
        showToast('Cửa đang khóa — nhấn L để mở khóa');
        return;
      }

      const next = !door.isOpen;
      const speed = quiet ? 3.2 : 12;
      door.isOpen = next;
      door.swingSpeed = speed;
      door.targetAngle = next ? door.openAngle : door.closedAngle;
      syncDoorToNetwork(door);

      const pairedId = getPairedFrenchDoorId(door.id);
      if (pairedId) {
        const paired = doorById.get(pairedId);
        if (paired) {
          paired.isOpen = next;
          paired.swingSpeed = speed;
          paired.targetAngle = next ? paired.openAngle : paired.closedAngle;
          syncDoorToNetwork(paired);
        }
      }

      if (quiet) {
        emitNoise(1.0, mx, my, 0);
        playDoorQuietSound(next);
      } else {
        emitNoise(4.0, mx, my, 110);
        playDoorSound(next);
      }
      if (next && Math.hypot(player.x - mx, player.y - my) < 340) {
        triggerEventSubtitle('A door opens', 2.4, true);
      }
    };

    const toggleDoorLock = (door: DoorDef) => {
      const endX = door.hingeX + Math.cos(door.closedAngle) * door.length;
      const endY = door.hingeY + Math.sin(door.closedAngle) * door.length;
      const mx = (door.hingeX + endX) / 2;
      const my = (door.hingeY + endY) / 2;

      if (door.isBroken) {
        showToast('Cửa đã bị phá hỏng');
        return;
      }
      if (door.isBoarded) {
        showToast('Cửa đã đóng gỗ');
        return;
      }
      if (door.isOpen) {
        showToast('Hãy đóng cửa trước khi khóa');
        return;
      }

      const nextLocked = !door.isLocked;
      door.isLocked = nextLocked;
      syncDoorToNetwork(door);
      const pairedId = getPairedFrenchDoorId(door.id);
      if (pairedId) {
        const paired = doorById.get(pairedId);
        if (paired) {
          paired.isLocked = nextLocked;
          syncDoorToNetwork(paired);
        }
      }

      emitNoise(4.0, mx, my, 92);
      playDoorLockSound(nextLocked);
      showToast(nextLocked ? 'Đã khóa cửa' : 'Đã mở khóa cửa');
    };

    const pickupBattery = (bat: BatteryPickup) => {
      const targetIdx = findSlotForAdd('battery');
      if (targetIdx === -1) {
        showToast('Túi đồ đã đầy');
        return;
      }
      const idx = batteries.findIndex((b) => b.id === bat.id);
      if (idx === -1) return;
      batteries.splice(idx, 1);

      const existing = invSlots[targetIdx];
      if (existing && existing.kind === 'battery') existing.count += 1;
      else invSlots[targetIdx] = { kind: 'battery', count: 1 };

      currentSelectedSlot = targetIdx;
      setSelectedSlot(targetIdx);
      syncInventory();
      emitNoise(1.0, bat.x, bat.y, 0);
      playPickupSound();
      if (isMp) mpClient.send({ type: 'item:pickup', kind: 'battery', itemId: bat.id });
      showToast(`Đã nhặt pin (ô ${targetIdx + 1}: ${invSlots[targetIdx]!.count}/2) — Nhấp/G để nạp`);
    };

    const pickupPlank = (plank: PlankPickup) => {
      const targetIdx = findSlotForAdd('plank');
      if (targetIdx === -1) {
        showToast('Túi đồ đã đầy');
        return;
      }
      const idx = planks.findIndex((p) => p.id === plank.id);
      if (idx === -1) return;
      planks.splice(idx, 1);

      const existing = invSlots[targetIdx];
      if (existing && existing.kind === 'plank') existing.count += 1;
      else invSlots[targetIdx] = { kind: 'plank', count: 1 };

      currentSelectedSlot = targetIdx;
      setSelectedSlot(targetIdx);
      syncInventory();
      emitNoise(1.2, plank.x, plank.y, 0);
      playPickupSound();
      if (isMp) mpClient.send({ type: 'item:pickup', kind: 'plank', itemId: plank.id });
      showToast(`Đã nhặt ván gỗ (ô ${targetIdx + 1}: ${invSlots[targetIdx]!.count}/2)`);
    };

    const pickupKey = (k: KeyPickup) => {
      const targetIdx = invSlots.findIndex((s) => s === null);
      if (targetIdx === -1) {
        showToast('Túi đồ đã đầy');
        return;
      }
      if (!keyPickup || keyPickup.id !== k.id) return;
      keyPickup = null;
      invSlots[targetIdx] = { kind: 'key', count: 1 };
      currentSelectedSlot = targetIdx;
      setSelectedSlot(targetIdx);
      syncInventory();
      emitNoise(1.0, k.x, k.y, 0);
      playPickupSound();
      if (isMp) mpClient.send({ type: 'item:pickup', kind: 'key', itemId: k.id });
      showToast('Đã nhặt chìa khóa — lên tầng gác mở thùng súng!');
    };

    const pickupDropped = (item: DroppedItem) => {
      const idx = droppedItems.findIndex((d) => d.id === item.id);
      if (idx === -1) return;
      if (item.kind === 'gun') {
        const emptyIdx = invSlots.findIndex((s) => s === null);
        const existingGun = invSlots.find((s) => s?.kind === 'gun');
        if (existingGun) {
          existingGun.count += item.count;
          syncInventory();
        } else if (emptyIdx !== -1) {
          invSlots[emptyIdx] = { kind: 'gun', count: item.count };
          currentSelectedSlot = emptyIdx;
          setSelectedSlot(emptyIdx);
          syncInventory();
        } else {
          showToast('Túi đồ đã đầy');
          return;
        }
      } else {
        const added = addItemToInventory(item.kind, item.count);
        if (added <= 0) {
          showToast('Túi đồ đã đầy hoặc đã đạt stack tối đa!');
          return;
        }
        const remaining = item.count - added;
        if (remaining > 0) {
          item.count = remaining;
          playPickupSound();
          showToast(`Đã nhặt ${added}× ${getDroppedItemLabel(item.kind, added)}`);
          return;
        }
      }
      droppedItems.splice(idx, 1);
      emitNoise(1.0, item.x, item.y, 0);
      playPickupSound();
      if (isMp) mpClient.send({ type: 'item:pickup', kind: 'dropped', itemId: item.id });
      showToast(`Đã nhặt ${getDroppedItemLabel(item.kind, item.count)}`);
    };

    const dropSelectedItem = () => {
      if (player.hidingFurn || player.climbing || !player.alive) return;
      const slot = invSlots[currentSelectedSlot];
      if (!slot || slot.count <= 0) {
        showToast('Không có đồ trên tay để thả');
        return;
      }

      const kind = slot.kind;
      const dropCount = kind === 'gun' ? slot.count : 1;
      const cosA = Math.cos(player.angle);
      const sinA = Math.sin(player.angle);
      const rawX = player.x + cosA * (PLAYER_RADIUS + 18);
      const rawY = player.y + sinA * (PLAYER_RADIUS + 18);
      const safe = resolvePlayerCollisions(
        rawX,
        rawY,
        12,
        FLOORS[player.floor],
        doors,
        liveTrees
      );

      if (kind === 'key' && keyPickup !== null) {
        showToast('Đã có chìa khóa rơi trên bản đồ');
        return;
      }

      if (kind === 'gun' || slot.count <= 1) {
        invSlots[currentSelectedSlot] = null;
      } else {
        slot.count -= 1;
      }
      syncInventory();

      const dropId = `drop_${user.uid.slice(0, 6)}_${kind}_${Date.now()}_${droppedItemSeq++}`;
      if (kind === 'battery') {
        batteries.push({ id: dropId, floor: player.floor, x: safe.x, y: safe.y });
        if (isMp) {
          mpClient.send({
            type: 'item:drop',
            kind: 'battery',
            itemId: dropId,
            floor: player.floor,
            x: safe.x,
            y: safe.y,
          });
        }
        showToast('Đã thả 1 viên pin xuống đất');
      } else if (kind === 'plank') {
        planks.push({ id: dropId, floor: player.floor, x: safe.x, y: safe.y });
        if (isMp) {
          mpClient.send({
            type: 'item:drop',
            kind: 'plank',
            itemId: dropId,
            floor: player.floor,
            x: safe.x,
            y: safe.y,
          });
        }
        showToast('Đã thả 1 ván gỗ xuống đất');
      } else if (kind === 'key') {
        keyPickup = { id: dropId, floor: player.floor, x: safe.x, y: safe.y };
        if (isMp) {
          mpClient.send({
            type: 'item:drop',
            kind: 'key',
            itemId: dropId,
            floor: player.floor,
            x: safe.x,
            y: safe.y,
          });
        }
        showToast('Đã thả chìa khóa xuống đất');
      } else {
        const dropped: DroppedItem = {
          id: dropId,
          kind,
          floor: player.floor,
          x: safe.x,
          y: safe.y,
          count: dropCount,
        };
        droppedItems.push(dropped);
        if (isMp) {
          mpClient.send({
            type: 'item:drop',
            kind,
            itemId: dropId,
            floor: player.floor,
            x: safe.x,
            y: safe.y,
            count: dropCount,
          });
        }
        showToast(`Đã thả ${getDroppedItemLabel(kind, dropCount)} xuống đất`);
      }
      playPickupSound();
      emitNoise(1.4, safe.x, safe.y, 40);
    };

    const interactGunCrate = () => {
      if (atticCrateOpen) {
        showToast('Thùng súng đã được mở rồi');
        return;
      }
      if (!hasKeyInInventory()) {
        playDoorLockedRattleSound();
        showToast('Cần chìa khóa để mở thùng súng!');
        return;
      }
      // Consume key and grant gun with 1 bullet (stun-only on wolf, bleeding on players)
      consumeOneItem('key', false);
      const gunSlot = invSlots.findIndex((s) => s === null);
      if (gunSlot !== -1) {
        invSlots[gunSlot] = { kind: 'gun', count: 1 };
        currentSelectedSlot = gunSlot;
        setSelectedSlot(gunSlot);
      } else {
        invSlots[currentSelectedSlot] = { kind: 'gun', count: 1 };
      }
      atticCrateOpen = true;
      syncInventory();
      playUnlockSound();
      emitNoise(3.5, gunCrateFurn?.x ?? player.x, gunCrateFurn?.y ?? player.y, 90);
      if (isMp) mpClient.send({ type: 'crate:open' });
      showToast('Đã lấy Súng (1 viên đạn) — choáng sói hoặc bắn người chảy máu 30s!');
    };

    const sendLocalPlayerStateNow = () => {
      if (!isMp) return;
      mpClient.send({
        type: 'player:state',
        floor: player.floor,
        x: player.x,
        y: player.y,
        angle: player.angle,
        hiding: Boolean(player.hidingFurn),
        flashlightOn: !localOwnedNightVision && flashlightOn && flashlightBattery > 0 && player.alive,
        alive: player.alive,
        moving: false,
        holdingGun: isHoldingGun(),
        bleeding: player.bleeding,
        bleedTimer: player.bleedTimer,
        slipping: slipTimer > 0,
        nightVisionOn: localOwnedNightVision && flashlightOn,
        hp: Math.round(player.hp),
        maxHp: Math.round(player.maxHp),
        frozen: player.frozenTimer > 0,
        invisible: devRef.current.invisible,
      });
    };

    const stopLocalBleeding = (toastMsg: string) => {
      player.bleeding = false;
      player.bleedTimer = 0;
      lastReportedBleedHud = 0;
      setBleedSecHud(0);
      playPickupSound();
      showToast(toastMsg);
      sendLocalPlayerStateNow();
      syncPlayerStatusesHud(true);
    };

    const interactBandage = () => {
      if (player.bleeding) {
        stopLocalBleeding('Đã dùng băng gạc cầm máu!');
        return;
      }
      if (invSlots.some((s) => s?.kind === 'bandage')) {
        showToast('Bạn đã có băng gạc trong túi rồi');
        return;
      }
      const emptyIdx = invSlots.findIndex((s) => s === null);
      if (emptyIdx === -1) {
        showToast('Túi đồ đã đầy — hãy cầm máu khi bị bắn');
        return;
      }
      invSlots[emptyIdx] = { kind: 'bandage', count: 1 };
      currentSelectedSlot = emptyIdx;
      setSelectedSlot(emptyIdx);
      syncInventory();
      playPickupSound();
      showToast('Đã lấy băng gạc (phòng may vá) — nhấp ô để cầm máu khi bị bắn');
    };

    const useBandageFromSlot = (slotIndex: number) => {
      const item = invSlots[slotIndex];
      if (!item || item.kind !== 'bandage') return;
      if (!player.bleeding) {
        showToast('Bạn không bị chảy máu');
        return;
      }
      if (item.count > 1) item.count -= 1;
      else invSlots[slotIndex] = null;
      syncInventory();
      stopLocalBleeding('Đã băng bó cầm máu!');
    };

    const useBatteryFromSlot = (slotIndex: number) => {
      const item = invSlots[slotIndex];
      if (!item || item.kind !== 'battery') return;
      if (flashlightBattery >= 99.5) {
        showToast('Đèn pin đã đầy pin (100%)');
        return;
      }
      if (item.count > 1) item.count -= 1;
      else invSlots[slotIndex] = null;
      flashlightBattery = clamp(flashlightBattery + BATTERY_RECHARGE_AMOUNT, 0, 100);
      syncInventory();
      syncBatteryHud(true);
      emitNoise(2.0, player.x, player.y, 54);
      playReloadBatterySound();
      showToast(`Đã nạp pin (+${BATTERY_RECHARGE_AMOUNT}%)`);
    };

    const reloadAnyBattery = () => {
      if (flashlightBattery >= 99.5) {
        showToast('Đèn pin đã đầy pin (100%)');
        return;
      }
      if (invSlots[currentSelectedSlot]?.kind === 'battery') {
        useBatteryFromSlot(currentSelectedSlot);
        return;
      }
      const firstIdx = invSlots.findIndex((s) => s?.kind === 'battery');
      if (firstIdx === -1) {
        showToast('Không còn pin trong túi đồ');
        return;
      }
      currentSelectedSlot = firstIdx;
      setSelectedSlot(firstIdx);
      useBatteryFromSlot(firstIdx);
    };

    const spawnPlayerCorpseAndKill = (reason: string, isBleed = false) => {
      if (devRef.current.godMode) return;
      if (!player.alive) return;
      player.alive = false;
      player.hp = 0;
      syncHpHud();
      player.bleeding = false;
      player.bleedTimer = 0;
      lastReportedBleedHud = 0;
      setBleedSecHud(0);
      corpses.push({
        id: `corpse_${user.uid}_${Date.now()}`,
        username: usernameRef.current || 'Bạn',
        floor: player.floor,
        x: player.x,
        y: player.y,
        revived: false,
      });
      setDeadByBleed(isBleed);
      setLoseReason(reason);
      playWolfAlertSound();
      if (isMp) {
        setLocalCaught(true);
        showToast(reason);
        sendLocalPlayerStateNow();
      } else {
        setShowJumpscare(!isBleed);
        gameOverState = 'caught';
        setGameResult('caught');
      }
    };

    const damageLocalPlayer = (amountPct: number, fromWolf = false) => {
      if (!player.alive || devRef.current.godMode || player.iframeTimer > 0) return;
      player.hp = Math.max(0, player.hp - amountPct);
      syncHpHud();
      if (fromWolf) {
        // Knock wolf back + stun 2s when losing 100% HP or wearing armor
        wolf.stunTimer = Math.max(wolf.stunTimer, 2.0);
        wolf.enrageTimer = 0;
        const dx = wolf.x - player.x;
        const dy = wolf.y - player.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const pushed = resolveWolfCollisions(
          wolf.x + (dx / len) * 68,
          wolf.y + (dy / len) * 68,
          WOLF_RADIUS,
          FLOORS[wolf.floor],
          doors,
          liveTrees
        );
        wolf.x = pushed.x;
        wolf.y = pushed.y;
        player.iframeTimer = 2.0;
        playStunSound();
      }
      if (player.hp <= 0) {
        // HP Lv5 self-revive perk (+10s iframe)
        if (getSkillLevel(skillTreeRef.current.upgrades.hp) >= 5 && !player.selfReviveUsed) {
          player.selfReviveUsed = true;
          player.hp = Math.round(player.maxHp * 0.5);
          player.iframeTimer = 10.0;
          syncHpHud();
          showToast('Tự hồi sinh! (+10s bất tử)');
          return;
        }
        spawnPlayerCorpseAndKill(
          fromWolf ? 'Bạn đã bị sói hạ gục!' : 'Bạn đã hết máu!',
          false
        );
      } else if (fromWolf) {
        showToast(`Mất ${Math.round(amountPct)}% máu! Sói bị đẩy lùi & choáng 2s (Còn ${Math.round(player.hp)}% HP)`);
      }
    };

    const damageBossWolf = (dmg: number, shooterLabel: string) => {
      if (night !== 7 || gameOverState !== 'playing') return;
      bossHp = Math.max(0, bossHp - dmg);
      setBossHpHud(bossHp);
      if (bossHp <= 0) {
        gameOverState = 'win';
        setGameResult('win');
        playWinSound();
        showToast(`${shooterLabel} đã tiêu diệt Sói đầu đàn Đêm 7!`);
        if (isMp) mpClient.send({ type: 'game:outcome', outcome: 'win', reason: 'wolf_defeated' });
      }
    };

    const fireGun = () => {
      if (player.hidingFurn || player.climbing || !player.alive || gameOverState !== 'playing') return;
      const selected = invSlots[currentSelectedSlot];
      if (
        !selected ||
        (selected.kind !== 'gun' && selected.kind !== 'freeze_gun' && selected.kind !== 'taser_gun') ||
        selected.count <= 0
      ) {
        return;
      }
      const gunKind = selected.kind;

      if (!devRef.current.infiniteAmmo) {
        if (selected.count > 1) selected.count -= 1;
        else invSlots[currentSelectedSlot] = null;
        syncInventory();
      }

      const cosA = Math.cos(player.angle);
      const sinA = Math.sin(player.angle);
      const x1 = player.x + cosA * (PLAYER_RADIUS + 10);
      const y1 = player.y + sinA * (PLAYER_RADIUS + 10);

      // Raycast against walls / closed doors
      const occluders = buildLightOccluders(FLOORS[player.floor], doors);
      let bestDist = GUN_RANGE;
      for (const s of occluders) {
        const vx = s.x2 - s.x1;
        const vy = s.y2 - s.y1;
        const denom = cosA * vy - sinA * vx;
        if (Math.abs(denom) < 1e-6) continue;
        const qpx = s.x1 - x1;
        const qpy = s.y1 - y1;
        const t = (qpx * vy - qpy * vx) / denom;
        const u = (qpx * sinA - qpy * cosA) / denom;
        if (t >= 0 && t < bestDist && u >= 0 && u <= 1) {
          bestDist = t;
        }
      }

      // Check wolf circle intersection
      let hitWolf = false;
      let hitPlayerId: string | null = null;
      let hitPlayerName: string | null = null;
      if (wolf.floor === player.floor) {
        const fx = x1 - wolf.x;
        const fy = y1 - wolf.y;
        const hitR = WOLF_RADIUS + 6;
        const b = 2 * (fx * cosA + fy * sinA);
        const c = fx * fx + fy * fy - hitR * hitR;
        const disc = b * b - 4 * c;
        if (disc >= 0) {
          const sq = Math.sqrt(disc);
          const tHit = (-b - sq) / 2;
          if (tHit >= 0 && tHit < bestDist) {
            bestDist = tHit;
            hitWolf = true;
          }
        }
      }

      // Check other alive non-hiding players on the same floor
      if (isMp) {
        for (const rp of remotePlayers.values()) {
          if (!rp.alive || rp.hiding || rp.floor !== player.floor) continue;
          const fx = x1 - rp.x;
          const fy = y1 - rp.y;
          const hitR = PLAYER_RADIUS + 4;
          const b = 2 * (fx * cosA + fy * sinA);
          const c = fx * fx + fy * fy - hitR * hitR;
          const disc = b * b - 4 * c;
          if (disc >= 0) {
            const sq = Math.sqrt(disc);
            const tHit = (-b - sq) / 2;
            if (tHit >= 0 && tHit < bestDist) {
              bestDist = tHit;
              hitWolf = false;
              hitPlayerId = rp.id;
              hitPlayerName = rp.username;
            }
          }
        }
      }

      const x2 = x1 + cosA * bestDist;
      const y2 = y1 + sinA * bestDist;

      playGunshotSound();
      emitNoise(8.0, player.x, player.y, 190);
      tracers.push({ x1, y1, x2, y2, floor: player.floor, life: 0.24, maxLife: 0.24 });

      if (isMp) {
        mpClient.send({
          type: 'gun:fire',
          floor: player.floor,
          x1,
          y1,
          x2,
          y2,
          hitWolf,
          hitPlayerId,
          hitPlayerName,
        });
      }

      if (hitWolf) {
        if (gunKind === 'freeze_gun') {
          wolf.freezeTimer = FREEZE_GUN_SEC;
          wolf.stunTimer = Math.max(wolf.stunTimer, FREEZE_GUN_SEC);
          wolf.slowTimer = Math.max(wolf.slowTimer, FREEZE_SLOW_SEC);
          playStunSound();
          showToast('Trúng Súng băng! Sói bị đóng băng 3s & làm chậm 5s!');
        } else if (gunKind === 'taser_gun') {
          wolf.stunTimer = Math.max(wolf.stunTimer, TASER_STUN_SEC);
          playStunSound();
          showToast(`Trúng Súng điện! Sói choáng ${TASER_STUN_SEC}s!`);
        } else {
          wolf.stunTimer = GUN_STUN_SEC;
          wolf.enrageTimer = 0;
          wolf.lockedDoorTarget = null;
          playStunSound();
          ripples.push({ x: wolf.x, y: wolf.y, r: 8, maxR: 120, alpha: 0.95 });
          if (night === 7) {
            damageBossWolf(1, usernameRef.current || 'Bạn');
            showToast(`Trúng Boss Sói! (-1/30 HP · Còn ${bossHp}/${WOLF_BOSS_MAX_HP})`);
          } else {
            showToast(`Trúng sói! Con sói bị choáng ${GUN_STUN_SEC} giây!`);
          }
        }
      } else if (hitPlayerId && hitPlayerName) {
        for (let k = 0; k < 6; k++) {
          const ang = Math.random() * Math.PI * 2;
          const d = 4 + Math.random() * 14;
          bloodDrops.push({
            x: x2 + Math.cos(ang) * d,
            y: y2 + Math.sin(ang) * d,
            floor: player.floor,
            r: 2.5 + Math.random() * 2.5,
            life: 6,
            maxLife: 6,
          });
        }
        showToast(
          gunKind === 'freeze_gun'
            ? `Đã đóng băng ${hitPlayerName}!`
            : gunKind === 'taser_gun'
            ? `Đã giật điện ${hitPlayerName}!`
            : `Đã bắn trúng ${hitPlayerName}! (Chảy máu 30s)`
        );
      } else {
        showToast('Bắn trượt!');
      }
    };

    let droppedItemSeq = 1;
    const pickupAxe = () => {
      if (axePickedUp) return;
      const added = addItemToInventory('axe', 1);
      if (added <= 0) {
        showToast('Túi đồ đã đầy!');
        return;
      }
      axePickedUp = true;
      const idx = invSlots.findIndex((s) => s?.kind === 'axe');
      if (idx !== -1) {
        currentSelectedSlot = idx;
        setSelectedSlot(idx);
      }
      playPickupSound();
      showToast('Đã nhặt Rìu! Cầm rìu chặt cây ngoài sân (3 nhát = 3 ván gỗ)');
    };

    const isHoldingAxe = (): boolean => invSlots[currentSelectedSlot]?.kind === 'axe';

    const chopTreeAt = (treeIdx: number) => {
      if (treeIdx < 0 || treeIdx >= trees.length || choppedTrees.has(treeIdx)) return;
      const tr = trees[treeIdx];
      if (tr.kind === 'bush') return;
      const hits = (treeChopHits.get(treeIdx) ?? 0) + 1;
      treeChopHits.set(treeIdx, hits);
      playChopSound();
      emitNoise(4.2, tr.x, tr.y, 110);
      if (hits >= TREE_CHOP_HITS) {
        choppedTrees.add(treeIdx);
        treeChopHits.delete(treeIdx);
        rebuildLiveTrees();
        if (isMp) mpClient.send({ type: 'tree:chop', treeIdx });
        const added = addItemToInventory('plank', TREE_WOOD_REWARD);
        const overflow = TREE_WOOD_REWARD - added;
        for (let k = 0; k < overflow; k++) {
          const dropId = `wood_${user.uid.slice(0, 6)}_${Date.now()}_${woodSeq++}`;
          const dropX = tr.x + (k - 0.5) * 18;
          const dropY = tr.y + 18;
          planks.push({ id: dropId, floor: 'f1', x: dropX, y: dropY });
          if (isMp) {
            mpClient.send({ type: 'item:drop', kind: 'plank', itemId: dropId, floor: 'f1', x: dropX, y: dropY });
          }
        }
        showToast(
          overflow > 0
            ? `Đã chặt xong cây! +${added} ván gỗ (${overflow} rơi xuống đất)`
            : `Đã chặt xong cây! +${TREE_WOOD_REWARD} ván gỗ`
        );
      } else {
        showToast(`Chặt gỗ (${hits}/${TREE_CHOP_HITS})`);
      }
    };

    const placeBearTrap = (slotIndex: number) => {
      const item = invSlots[slotIndex];
      if (!item || item.kind !== 'bear_trap' || item.count <= 0) return;
      if (item.count > 1) item.count -= 1;
      else invSlots[slotIndex] = null;
      syncInventory();
      const trap: BearTrap = {
        id: `trap_${user.uid.slice(0, 6)}_${Date.now()}_${trapSeq++}`,
        floor: player.floor,
        x: player.x,
        y: player.y,
        armed: true,
      };
      traps.push(trap);
      playPickupSound();
      if (isMp) mpClient.send({ type: 'trap:place', trap });
      showToast('Đã đặt bẫy gấu! Sói giẫm phải sẽ choáng 2s & chậm 40% trong 10s');
    };

    const drinkEnergyDrink = (slotIndex: number) => {
      const item = invSlots[slotIndex];
      if (!item || item.kind !== 'energy_drink' || item.count <= 0) return;
      if (item.count > 1) item.count -= 1;
      else invSlots[slotIndex] = null;
      syncInventory();
      speedBuffTimer = ENERGY_DRINK_SEC;
      lastReportedSpeedHud = Math.ceil(ENERGY_DRINK_SEC);
      setSpeedBuffHud(lastReportedSpeedHud);
      playDrinkSound();
      showToast(`+30% tốc độ chạy trong ${ENERGY_DRINK_SEC}s!`);
    };

    const ringBellAt = (floor: FloorId, wx: number, wy: number) => {
      playBellSound();
      emitNoise(10.0, wx, wy, 260, true);
      if (isMp) mpClient.send({ type: 'bell:ring', floor, x: wx, y: wy });
      showToast('Chuông vang lên (ồn 10)! Con sói sẽ chạy tới đó!');
    };

    const whistle = () => {
      if (!player.alive || player.hidingFurn || gameOverState !== 'playing') return;
      playWhistleSound();
      emitNoise(6.0, player.x, player.y, 175, true);
      showToast('Huýt sáo (ồn 6)!');
    };

    const startNightPhaseNow = (announce = true, force = false) => {
      if (dayPhase === 'night') return;
      if (night === 7 && !objProg.vanQuestDone && !force) {
        morningLeft = 5;
        setMorningLeftHud(5);
        showToast('Phải hoàn thành nhiệm vụ Xe Van Bí Ẩn ngoài sân trước khi vào Đêm 7!');
        return;
      }
      dayPhase = 'night';
      morningLeft = 0;
      nightElapsed = 0;
      lastReportedDayPhase = 'night';
      setDayPhaseHud('night');
      setMorningLeftHud(0);
      setShopOpen(false);
      wolf.prowlTimer = nightCfg.prowlSec;
      wolf.mode = 'prowl_outside';
      wolf.targetRoom = null;
      if (night === 7) {
        wolf.enrageTimer = 9999;
        finalMinuteEnrage = true;
        setEnrageFinalMinHud(true);
      }
      clearWolfPath();
      if (announce) {
        playWolfAlertSound();
        showToast(`${nightCfg.label} bắt đầu! Người bán đã rời đi — cẩn thận con sói!`);
      }
    };

    const throwItem = () => {
      if (player.hidingFurn || player.climbing || !player.alive) return;
      const selected = invSlots[currentSelectedSlot];
      if (!selected || selected.count <= 0) {
        showToast('Không có đồ trên tay để ném');
        return;
      }
      if (selected.kind === 'gun' || selected.kind === 'freeze_gun' || selected.kind === 'taser_gun') {
        fireGun();
        return;
      }
      if (selected.kind === 'key') {
        showToast('Không thể ném chìa khóa — mang lên tầng gác để mở thùng súng!');
        return;
      }
      if (selected.kind === 'bandage' || selected.kind === 'medkit') {
        showToast('Nhấp ô để sử dụng hồi máu / cầm máu!');
        return;
      }
      if (selected.kind === 'axe') {
        showToast('Không thể ném rìu — nhấn E gần cây để chặt gỗ!');
        return;
      }
      if (selected.kind === 'teleporter') {
        showToast('Mở Dev Menu -> Item để đặt cổng xanh Rick!');
        return;
      }
      if (selected.kind === 'bear_trap') {
        placeBearTrap(currentSelectedSlot);
        return;
      }
      if (selected.kind === 'energy_drink') {
        drinkEnergyDrink(currentSelectedSlot);
        return;
      }
      const kind: ThrownProjectile['kind'] = selected.kind;
      if (selected.count > 1) selected.count -= 1;
      else invSlots[currentSelectedSlot] = null;
      syncInventory();

      const speed = kind === 'snowball' ? 620 : kind === 'basketball' ? 540 : 560;
      const cosA = Math.cos(player.angle);
      const sinA = Math.sin(player.angle);
      projectiles.push({
        x: player.x + cosA * (PLAYER_RADIUS + 8),
        y: player.y + sinA * (PLAYER_RADIUS + 8),
        vx: cosA * speed,
        vy: sinA * speed,
        floor: player.floor,
        kind,
        rot: player.angle,
        life: kind === 'basketball' ? 0.95 : 0.72,
      });
      playThrowSound();
      if (kind === 'bell') {
        emitNoise(2.0, player.x, player.y, 50);
      } else {
        emitNoise(3.0, player.x, player.y, 82);
      }
    };

    const toggleBreaker = () => {
      if (!breakerFurn) return;
      if (powerOn) {
        powerOn = false;
        emitNoise(5.0, breakerFurn.x, breakerFurn.y, 130);
        playBreakerSound(false);
        if (isMp) mpClient.send({ type: 'power:update', powerOn: false });
      }
      // When power is OFF, repairing requires holding E for 5 seconds (handled in update loop)!
    };

    const exitHiding = (reasonToast?: string) => {
      if (!player.hidingFurn) return;
      player.x = player.hideExitX;
      player.y = player.hideExitY;
      player.hidingFurn = null;
      hideTimer = 0;
      lastReportedHideHud = 0;
      setHideLeftHud(0);
      playHideSound(false);
      if (reasonToast) showToast(reasonToast);
    };

    const toggleHide = (furn: FurnitureDef) => {
      if (player.hidingFurn) {
        exitHiding();
        return;
      }
      player.hideExitX = player.x;
      player.hideExitY = player.y;
      player.x = furn.x;
      player.y = furn.y;
      player.hidingFurn = furn;
      hideTimer = MAX_HIDE_SEC;
      lastReportedHideHud = MAX_HIDE_SEC;
      setHideLeftHud(MAX_HIDE_SEC);
      playHideSound(true);
    };

    const tryClimbWindow = (winInfo: NearbyWindow) => {
      if (winInfo.isBoarded && !winInfo.isBroken) {
        showToast('Cửa sổ đã đóng gỗ — không thể leo');
        return;
      }
      const dest = computeWindowClimbExit(winInfo.win, player.x, player.y);
      const isF2Fall = player.floor === 'f2';
      player.climbing = {
        fromX: player.x,
        fromY: player.y,
        toX: dest.x,
        toY: dest.y,
        t: 0,
        fallToF1: isF2Fall,
      };
      emitNoise(2.2, (winInfo.win.x1 + winInfo.win.x2) / 2, (winInfo.win.y1 + winInfo.win.y2) / 2, 50);
      playDoorQuietSound(true);
    };

    const tryStartBoarding = () => {
      if (player.hidingFurn || player.climbing) return;
      if (nearestDoor && (activePrompt === 'door' || !nearestWindow)) {
        if (!nearestDoor.isExterior) {
          showToast('Chỉ cửa ra ngoài và cửa sổ mới đóng gỗ được');
          return;
        }
        if (nearestDoor.isBroken) {
          showToast('Cửa đã bị phá hỏng');
          return;
        }
        if (nearestDoor.isBoarded) {
          showToast('Cửa này đã được đóng gỗ');
          return;
        }
        if (nearestDoor.isOpen) {
          showToast('Hãy đóng cửa trước khi đóng gỗ');
          return;
        }
        if (!hasPlankInInventory()) {
          showToast('Cần ván gỗ để đóng');
          return;
        }
        qBoardHold = { targetType: 'door', door: nearestDoor, elapsed: 0, nextTap: 0.45 };
        return;
      }

      if (nearestWindow) {
        if (nearestWindow.isBroken) {
          showToast('Cửa sổ đã vỡ');
          return;
        }
        if (nearestWindow.isBoarded) {
          showToast('Cửa sổ này đã được đóng gỗ');
          return;
        }
        if (!hasPlankInInventory()) {
          showToast('Cần ván gỗ để đóng');
          return;
        }
        qBoardHold = { targetType: 'window', winInfo: nearestWindow, elapsed: 0, nextTap: 0.45 };
      }
    };

    const useMedkitEffect = (msg: string) => {
      player.hp = player.maxHp;
      player.trapSlow = false;
      player.bleeding = false;
      player.bleedTimer = 0;
      lastReportedBleedHud = 0;
      setBleedSecHud(0);
      setTrapSlowHud(false);
      syncHpHud();
      playPickupSound();
      showToast(msg);
      sendLocalPlayerStateNow();
      syncPlayerStatusesHud(true);
    };

    const useMedkitFromSlot = (slotIndex: number) => {
      const item = invSlots[slotIndex];
      if (!item || item.kind !== 'medkit') return;
      if (item.count > 1) item.count -= 1;
      else invSlots[slotIndex] = null;
      syncInventory();
      useMedkitEffect('Đã dùng Medkit! Hồi đầy máu & giải làm chậm bẫy gấu!');
    };

    const activateSkillDash = () => {
      const tree = skillTreeRef.current;
      if (getActivePowerUp(tree) !== 'dash') return;
      if (dashCd > 0) {
        showToast(`Dash đang hồi (${Math.ceil(dashCd)}s)`);
        return;
      }
      const len = Math.hypot(
        (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
          (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0),
        (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) -
          (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0)
      );
      if (len > 0) {
        dashDirX =
          ((keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
            (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0)) /
          len;
        dashDirY =
          ((keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) -
            (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0)) /
          len;
      } else {
        dashDirX = Math.cos(player.angle);
        dashDirY = Math.sin(player.angle);
      }
      dashTimer = 0.22;
      dashCd = 2.0;
      if (speedForceTimer > 0) player.iframeTimer = Math.max(player.iframeTimer, 0.35);
      playThrowSound();
    };

    const activateSkillMedkit = () => {
      if (getActivePowerUp(skillTreeRef.current) !== 'medkit') return;
      if (medkitCd > 0) {
        showToast(`Medkit skill đang hồi (${Math.ceil(medkitCd)}s)`);
        return;
      }
      medkitCd = 60.0;
      useMedkitEffect('Power-up Medkit! Hồi đầy máu!');
    };

    const activateSkillInstantBuild = () => {
      if (getActivePowerUp(skillTreeRef.current) !== 'instant_build') return;
      if (instantBuildCd > 0) {
        showToast(`Instant Build đang hồi (${Math.ceil(instantBuildCd)}s)`);
        return;
      }
      if (!hasPlankInInventory()) {
        showToast('Cần ván gỗ trong túi để đóng nhanh!');
        return;
      }
      if (nearestDoor && nearestDoor.isExterior && !nearestDoor.isBroken && !nearestDoor.isBoarded && !nearestDoor.isOpen) {
        if (consumeOneItem('plank', true)) {
          nearestDoor.isBoarded = true;
          syncDoorToNetwork(nearestDoor);
          objProg.boardedCount += 1;
          pushObjectivesHud();
          instantBuildCd = 20.0;
          playBoardCompleteSound();
          showToast('Instant Build! Đã đóng gỗ cửa ngay lập tức!');
        }
      } else if (nearestWindow && !nearestWindow.isBroken && !nearestWindow.isBoarded) {
        if (consumeOneItem('plank', true)) {
          boardedWindows.add(nearestWindow.key);
          if (isMp) {
            mpClient.send({ type: 'window:update', winKey: nearestWindow.key, isBoarded: true, isBroken: false });
          }
          objProg.boardedCount += 1;
          if (night === 5) objProg.f5WindowsBoarded += 1;
          pushObjectivesHud();
          instantBuildCd = 20.0;
          playBoardCompleteSound();
          showToast('Instant Build! Đã đóng gỗ cửa sổ ngay lập tức!');
        }
      } else {
        showToast('Đứng gần cửa ra ngoài/cửa sổ đóng kín để dùng Instant Build [B]');
      }
    };

    const activateTelekinesis = () => {
      if (!hasTelekinesis(skillTreeRef.current)) return;
      if (telekinesisCd > 0) {
        showToast(`Telekinesis đang hồi (${Math.ceil(telekinesisCd)}s)`);
        return;
      }
      telekinesisCd = 20.0;
      const distM = Math.round(Math.hypot(wolf.x - player.x, wolf.y - player.y) / 32);
      setRadarInfo({
        floor: wolf.floor,
        distM,
        angle: Math.atan2(wolf.y - player.y, wolf.x - player.x),
      });
      showToast(`Telekinesis: Sói ở ${getFloorStatusLabel(wolf.floor)} cách ${distM}m!`);
    };

    const activateLv5Ultimate = () => {
      const tree = skillTreeRef.current;
      if (getSkillLevel(tree.upgrades.speed) >= 5 && ultCd <= 0) {
        speedForceTimer = 8.0;
        ultCd = 90.0;
        player.iframeTimer = Math.max(player.iframeTimer, 8.0);
        setSpeedForceHud(8);
        playDrinkSound();
        showToast('SPEED FORCE! (+180% tốc độ, xuyên tường Dash & i-frame 8s)');
        return;
      }
      if (getSkillLevel(tree.upgrades.hp) >= 5 && !player.teammateReviveUsed) {
        const c = corpses.find(
          (cp) => !cp.revived && cp.floor === player.floor && Math.hypot(cp.x - player.x, cp.y - player.y) < 92
        );
        if (c) {
          c.revived = true;
          player.teammateReviveUsed = true;
          playPickupSound();
          showToast(`Đã hồi sinh ${c.username}!`);
          return;
        }
      }
      if (getSkillLevel(tree.upgrades.building) >= 5 && player.hp > 35) {
        player.hp = Math.max(1, player.hp - 30);
        syncHpHud();
        turrets.push({
          id: `turret_${turretSeq++}`,
          ownerId: user.uid,
          floor: player.floor,
          x: player.x + Math.cos(player.angle) * 28,
          y: player.y + Math.sin(player.angle) * 28,
          angle: player.angle,
          ammo: 20,
          cooldown: 0,
        });
        playBoardCompleteSound();
        showToast('Đã đặt Turret tự bắn sói (20 viên · hi sinh 30% HP)!');
        return;
      }
      showToast('Chưa mở khóa / đang hồi chiêu Ultimate [T]');
    };

    const interactObjectivePickup = (it: ObjectivePickup) => {
      const idx = objectivePickups.findIndex((o) => o.id === it.id);
      if (idx === -1) return;
      if (it.kind === 'cargo') {
        if (objProg.carryingCargo) {
          showToast('Bạn đang bưng 1 thùng hàng rồi! Mang xuống phòng Radio tầng hầm!');
          return;
        }
        objProg.carryingCargo = true;
        objectivePickups.splice(idx, 1);
        pushObjectivesHud();
        playPickupSound();
        showToast('Đang bưng thùng hàng! Đưa xuống máy Radio dưới tầng hầm!');
        return;
      }
      objectivePickups.splice(idx, 1);
      if (it.kind === 'nails') objProg.hasNails = true;
      else if (it.kind === 'hammer') objProg.hasHammer = true;
      else if (it.kind === 'cassette') objProg.cassettes += 1;
      else if (it.kind === 'fuse') objProg.fuses += 1;
      else if (it.kind === 'attic_key_obj') objProg.hasAtticKeyObj = true;
      else if (it.kind === 'blueprint') objProg.hasBlueprint = true;
      else if (it.kind === 'radio_part') objProg.radioParts += 1;
      pushObjectivesHud();
      playPickupSound();
      showToast(`Đã nhặt mục tiêu: ${getObjectivePickupLabel(it.kind)} (không tốn túi đồ)`);
    };

    const spawnRouletteTable = () => {
      if (!isDevAccount) return;
      rouletteTable = {
        active: true,
        floor: player.floor,
        x: player.x + Math.cos(player.angle) * 58,
        y: player.y + Math.sin(player.angle) * 58,
        poisonCup: Math.floor(Math.random() * 3),
        pickedCups: [],
        turn: 'guest',
        ownerId: user.uid,
      };
      setRouletteTableHud({ ...rouletteTable, pickedCups: [] });
      showToast('Đã triệu hồi bàn Drunken Roulette 3 ly!');
    };

    actionsRef.current = {
      useInventorySlot: (slotIndex: number) => {
        const idx = clamp(slotIndex, 0, slotCount - 1);
        currentSelectedSlot = idx;
        setSelectedSlot(idx);
        const item = invSlots[idx];
        if (item?.kind === 'battery') {
          useBatteryFromSlot(idx);
        } else if (item?.kind === 'bandage') {
          useBandageFromSlot(idx);
        } else if (item?.kind === 'medkit') {
          useMedkitFromSlot(idx);
        } else if (item?.kind === 'bear_trap') {
          placeBearTrap(idx);
        } else if (item?.kind === 'bell') {
          if (item.count > 1) item.count -= 1;
          else invSlots[idx] = null;
          syncInventory();
          ringBellAt(player.floor, player.x, player.y);
        } else if (item?.kind === 'energy_drink') {
          drinkEnergyDrink(idx);
        } else if (item?.kind === 'axe') {
          showToast('Cầm rìu đứng gần cây ngoài sân và nhấn E để chặt gỗ (3 nhát = 3 ván)');
        } else if (item?.kind === 'snowball') {
          showToast('Nhấp chuột hoặc nhấn R để ném bóng tuyết (gây ENRAGED sói!)');
        } else if (item?.kind === 'basketball') {
          showToast('Nhấp chuột hoặc nhấn R để ném bóng rổ!');
        } else if (item?.kind === 'plank') {
          showToast('Giữ Q (2.5s) gần cửa ra ngoài/cửa sổ để đóng gỗ');
        } else if (item?.kind === 'key') {
          showToast('Mang chìa khóa lên tầng gác để mở thùng súng');
        } else if (item?.kind === 'gun' || item?.kind === 'freeze_gun' || item?.kind === 'taser_gun') {
          showToast('Nhấp chuột để bắn!');
        } else if (item?.kind === 'teleporter') {
          showToast('Mở Dev Menu -> Item để đặt cổng xanh Rick!');
        }
      },
      sendChat: (rawText: string) => {
        const text = rawText.trim();
        if (!text) return;
        if (isMp) {
          mpClient.send({ type: 'chat:send', text });
        } else {
          pushChat(usernameRef.current || 'Bạn', text, false);
        }
        emitNoise(3.0, player.x, player.y, 78);
      },
      buyShopItem: (itemId: ShopItemId) => {
        const def = SHOP_ITEMS.find((it) => it.id === itemId);
        if (!def) return;
        if (itemId === 'night_vision' && localOwnedNightVision) return;
        if (itemId === 'camera' && localOwnedCamera) return;
        if (itemId === 'radar' && localOwnedRadar) return;
        // Must own a gun before buying ammo!
        if (itemId === 'ammo' && !hasAnyGunInInventory()) {
          showToast('Phải có súng trước mới mua được đạn!');
          return;
        }

        const inf = devRef.current.infiniteMoney;
        const tryGrant = (okToPay: boolean) => {
          if (!okToPay) {
            showToast('Không đủ tiền!');
            return;
          }
          if (itemId === 'night_vision') {
            localOwnedNightVision = true;
            setOwnedNightVision(true);
            flashlightOn = true;
            setFlashlightState(true);
            playCashSound();
            showToast('Đã mua Kính Night Vision! Nhấn [F] để bật/tắt!');
          } else if (itemId === 'camera') {
            localOwnedCamera = true;
            setOwnedCamera(true);
            playCashSound();
            showToast('Đã mua Hệ thống 5 Camera! Nhấn [C] để xem!');
          } else if (itemId === 'radar') {
            localOwnedRadar = true;
            setOwnedRadar(true);
            playCashSound();
            showToast('Đã mua Radar dò sói!');
          } else if (itemId === 'gun') {
            const added = addItemToInventory('gun', 1);
            if (added <= 0) {
              showToast('Túi đồ đã đầy!');
              if (!inf) setMoney((p) => p + def.price);
              return;
            }
            playCashSound();
            showToast('Đã mua Súng (1 viên đạn)!');
          } else if (itemId === 'ammo') {
            const gunSlot = invSlots.find(
              (s) => s?.kind === 'gun' || s?.kind === 'freeze_gun' || s?.kind === 'taser_gun'
            );
            if (!gunSlot) {
              if (!inf) setMoney((p) => p + def.price);
              showToast('Phải có súng trước mới mua được đạn!');
              return;
            }
            gunSlot.count += 1;
            syncInventory();
            playCashSound();
            showToast(`Đã nạp +1 viên đạn (${gunSlot.count} viên)`);
          } else {
            const kind = itemId as InventoryItemKind;
            const added = addItemToInventory(kind, 1);
            if (added <= 0) {
              showToast('Túi đồ đã đầy hoặc đã đạt stack tối đa!');
              if (!inf) setMoney((p) => p + def.price);
              return;
            }
            playCashSound();
            showToast(`Đã mua ${def.name}!`);
          }
        };

        if (inf) {
          tryGrant(true);
        } else {
          setMoney((prev) => {
            if (prev < def.price) {
              window.setTimeout(() => showToast('Không đủ tiền!'), 0);
              return prev;
            }
            window.setTimeout(() => tryGrant(true), 0);
            return prev - def.price;
          });
        }
      },
      toggleFreezeWolf: () => {
        if (!isDevAccount) return;
        const next = !devRef.current.freezeWolf;
        devRef.current.freezeWolf = next;
        setDevFreezeWolf(next);
        if (isMp) mpClient.send({ type: 'dev:wolf_freeze', frozen: next });
        showToast(next ? '[DEV] Đã đóng băng sói' : '[DEV] Đã mở băng sói');
      },
      skipPhaseOrAdvance: () => {
        if (!isDevAccount) return;
        if (dayPhase === 'morning') {
          startNightPhaseNow(true, true);
          if (isMp) mpClient.send({ type: 'dev:phase_skip', target: 'night' });
        } else {
          nightElapsed = Math.min(NIGHT_DURATION_SEC, nightElapsed + 60);
          if (isMp) mpClient.send({ type: 'dev:phase_skip', target: 'advance60' });
          showToast('[DEV] Đã tua nhanh +60 giây');
        }
      },
      toggleClockPaused: () => {
        if (!isDevAccount) return;
        const next = !devRef.current.clockPaused;
        devRef.current.clockPaused = next;
        setDevClockPaused(next);
        if (isMp) mpClient.send({ type: 'dev:clock_paused', paused: next });
        showToast(next ? '[DEV] Đã dừng đồng hồ' : '[DEV] Đồng hồ tiếp tục chạy');
      },
      toggleInfiniteAmmo: () => {
        if (!isDevAccount) return;
        const next = !devRef.current.infiniteAmmo;
        devRef.current.infiniteAmmo = next;
        setDevInfiniteAmmo(next);
        if (next && !hasAnyGunInInventory()) {
          addItemToInventory('gun', 1);
          const idx = invSlots.findIndex((s) => s?.kind === 'gun');
          if (idx !== -1) {
            currentSelectedSlot = idx;
            setSelectedSlot(idx);
          }
        }
        showToast(next ? '[DEV] Súng vô hạn đạn ON' : '[DEV] Súng vô hạn đạn OFF');
      },
      toggleGodMode: () => {
        if (!isDevAccount) return;
        const next = !devRef.current.godMode;
        devRef.current.godMode = next;
        setDevGodMode(next);
        showToast(next ? '[DEV] Bất tử (God Mode) ON' : '[DEV] God Mode OFF');
      },
      toggleInvisible: () => {
        if (!isDevAccount) return;
        const next = !devRef.current.invisible;
        devRef.current.invisible = next;
        setDevInvisible(next);
        sendLocalPlayerStateNow();
        showToast(next ? '[DEV] Tàng hình ON' : '[DEV] Tàng hình OFF');
      },
      setWolfSpeedMult: (val: number) => {
        if (!isDevAccount) return;
        const clamped = Math.max(0.2, Math.min(3.0, val));
        devRef.current.wolfSpeedMult = clamped;
        setDevWolfSpeed(clamped);
        if (isMp) mpClient.send({ type: 'dev:wolf_speed', mult: clamped });
      },
      setSelfSpeedMult: (val: number) => {
        if (!isDevAccount) return;
        const clamped = Math.max(0.5, Math.min(3.0, val));
        devRef.current.selfSpeedMult = clamped;
        setDevSelfSpeed(clamped);
      },
      duplicateWolf: () => {
        if (!isDevAccount) return;
        extraWolves.push({
          id: `clone_${Date.now()}_${extraWolves.length}`,
          x: wolf.x + 36,
          y: wolf.y + 24,
          angle: wolf.angle,
          floor: wolf.floor,
          stunTimer: 0,
          slowTimer: 0,
          enrageTimer: 0,
          moving: true,
        });
        if (isMp) mpClient.send({ type: 'dev:wolf_duplicate' });
        showToast(`[DEV] Đã nhân bản sói! (Tổng bản sao: ${extraWolves.length})`);
      },
      setWeatherLive: (w: WeatherType) => {
        if (!isDevAccount) return;
        setWeather(w);
        weatherRef.current = w;
        if (isMp) mpClient.send({ type: 'dev:weather', weather: w });
        showToast(`[DEV] Đã đổi thời tiết: ${getWeatherMeta(w).label}`);
      },
      giveItem: (kind: InventoryItemKind, qty = 1) => {
        if (!isDevAccount) return;
        const added = addItemToInventory(kind, qty);
        if (added > 0) {
          playPickupSound();
          showToast(`[DEV] Nhận ${qty}× ${kind}`);
        } else {
          showToast('Túi đồ đã đầy!');
        }
      },
      spawnPortal: (floor: FloorId, x: number, y: number, label: string) => {
        if (!isDevAccount) return;
        const p: PortalState = {
          id: `portal_${portalSeq++}`,
          floor: player.floor,
          x: player.x + Math.cos(player.angle) * 60,
          y: player.y + Math.sin(player.angle) * 60,
          destFloor: floor,
          destX: x,
          destY: y,
          life: 60,
        };
        portals.push(p);
        playUnlockSound();
        showToast(`[DEV] Đã mở cổng xanh Rick tới ${label}`);
      },
      teleport: (floor: FloorId, x: number, y: number, label: string) => {
        if (!isDevAccount) return;
        exitHiding();
        player.floor = floor;
        player.x = x;
        player.y = y;
        player.activeStairId = null;
        player.climbing = null;
        sendLocalPlayerStateNow();
        syncPlayerStatusesHud(true);
        showToast(`[DEV] Đã dịch chuyển tới ${label}`);
      },
      teleportToWolf: () => {
        if (!isDevAccount) return;
        exitHiding();
        player.floor = wolf.floor;
        player.x = wolf.x + 54;
        player.y = wolf.y;
        player.activeStairId = null;
        player.climbing = null;
        sendLocalPlayerStateNow();
        syncPlayerStatusesHud(true);
        showToast('[DEV] Đã dịch chuyển tới gần Sói');
      },
      teleportToPlayer: (playerId: string) => {
        if (!isDevAccount) return;
        const rp = remotePlayers.get(playerId);
        if (!rp) return;
        exitHiding();
        player.floor = rp.floor;
        player.x = rp.x + 36;
        player.y = rp.y;
        player.activeStairId = null;
        player.climbing = null;
        sendLocalPlayerStateNow();
        showToast(`[DEV] Đã TP tới ${rp.username}`);
      },
      bringPlayer: (playerId: string) => {
        if (!isDevAccount || !isMp) return;
        mpClient.send({
          type: 'dev:bring',
          targetId: playerId,
          floor: player.floor,
          x: player.x + 32,
          y: player.y,
        });
        showToast('[DEV] Đã kéo người chơi về đây');
      },
      forceWhistle: (playerId: string) => {
        if (!isDevAccount || !isMp) return;
        mpClient.send({ type: 'dev:force_whistle', targetId: playerId });
        showToast('[DEV] Đã ép người chơi huýt sáo');
      },
      spawnRoulette: () => spawnRouletteTable(),
      pickRouletteCup: (cupIdx: number) => {
        if (!rouletteTable || !rouletteTable.active) return;
        if (rouletteTable.pickedCups.some((p) => p.cup === cupIdx)) return;
        if (rouletteTable.turn === 'guest' && isDevAccount) {
          showToast('Người chơi khác phải chọn trước!');
          return;
        }
        if (rouletteTable.turn === 'dev' && !isDevAccount) {
          showToast('Chờ phongfemboi chọn ly!');
          return;
        }
        const hitPoison = cupIdx === rouletteTable.poisonCup;
        rouletteTable.pickedCups.push({
          cup: cupIdx,
          byId: user.uid,
          byName: usernameRef.current || 'Người chơi',
          hitPoison,
        });
        if (hitPoison) {
          player.drunk = true;
          setDrunkHud(true);
          showToast('Uống trúng rượu mạnh! Màn hình bị mờ hết đêm!');
        } else {
          showToast('May mắn — ly nước lọc!');
        }
        rouletteTable.turn = rouletteTable.turn === 'guest' ? 'dev' : 'done';
        setRouletteTableHud({ ...rouletteTable, pickedCups: [...rouletteTable.pickedCups] });
      },
      completeCaveQuest: () => {
        setCaveQuestOpen(false);
        objProg.vanQuestDone = true;
        pushObjectivesHud();
        // Reward Gun (15 bullets) + Armor (+100% HP)
        if (!player.hasArmor) {
          player.hasArmor = true;
          player.maxHp = getMaxHpPercent(skillTreeRef.current, true);
          player.hp = player.maxHp;
          syncHpHud();
        }
        const gunSlot = invSlots.find((s) => s?.kind === 'gun');
        if (gunSlot) {
          gunSlot.count += 15;
          syncInventory();
        } else {
          addItemToInventory('gun', 15);
        }
        playWinSound();
        showToast('Nhiệm vụ hang động hoàn tất! Nhận Súng (15 đạn) & Giáp (+100% HP)!');
      },
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewWidth = window.innerWidth;
      viewHeight = window.innerHeight;
      canvas.width = Math.floor(viewWidth * dpr);
      canvas.height = Math.floor(viewHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      lightCanvas.width = Math.max(1, Math.floor(viewWidth));
      lightCanvas.height = Math.max(1, Math.floor(viewHeight));
      visionCanvas.width = Math.max(1, Math.floor(viewWidth));
      visionCanvas.height = Math.max(1, Math.floor(viewHeight));
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameOverState !== 'playing') return;

      // Spam Space to break out when frozen by Freeze Gun
      if (e.code === 'Space' && player.frozenTimer > 0) {
        e.preventDefault();
        player.freezeBreakTaps += 1;
        setFreezeBreakCount(player.freezeBreakTaps);
        if (player.freezeBreakTaps >= 8) {
          player.frozenTimer = 0;
          player.freezeBreakTaps = 0;
          setFrozenHud(false);
          setFreezeBreakCount(0);
          playBreakSound(false);
          showToast('Đã phá vỡ lớp băng!');
        }
        return;
      }

      if (e.key === 'Escape') {
        if (camStateRef.current.open) {
          setCameraOpen(false);
          return;
        }
        if (modalOpenRef.current) {
          setShopOpen(false);
          setRouletteOpen(false);
          return;
        }
      }

      // Open chat with '/'
      if (e.key === '/' && !chatOpenRef.current && !modalOpenRef.current) {
        e.preventDefault();
        keys.clear();
        setChatOpen(true);
        return;
      }

      // While typing in chat or modal open, ignore gameplay hotkeys
      if (chatOpenRef.current || (modalOpenRef.current && !camStateRef.current.open)) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setChatOpen(false);
          setShopOpen(false);
          setRouletteOpen(false);
          chatInputRef.current?.blur();
        }
        return;
      }

      if (e.code === 'KeyC' && !e.repeat) {
        if (localOwnedCamera) {
          setCameraOpen((prev) => !prev);
          keys.clear();
        } else {
          showToast('Chưa có Camera — mua ở người bán buổi sáng ($2000)');
        }
        return;
      }

      // Spawn Drunken Roulette table with '-' for phongfemboi
      if ((e.code === 'Minus' || e.key === '-') && !e.repeat && isDevAccount) {
        spawnRouletteTable();
        return;
      }

      if (camStateRef.current.open) return;

      if (
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight'
      ) {
        if (e.code !== 'ShiftLeft' && e.code !== 'ShiftRight') e.preventDefault();
        keys.add(e.code);
      } else if ((e.code === 'ControlLeft' || e.code === 'ControlRight') && !e.repeat) {
        e.preventDefault();
        activateSkillDash();
      } else if (e.code === 'KeyM' && !e.repeat) {
        activateSkillMedkit();
      } else if (e.code === 'KeyB' && !e.repeat) {
        activateSkillInstantBuild();
      } else if (e.code === 'Backquote' && !e.repeat) {
        activateTelekinesis();
      } else if (e.code === 'KeyT' && !e.repeat) {
        activateLv5Ultimate();
      } else if (e.code === 'KeyF' && !e.repeat) {
        if (!localOwnedNightVision && !flashlightOn && flashlightBattery <= 0) {
          playFlashlightClick(false);
          showToast('Hết pin — nhấp ô pin hoặc nhấn G để nạp');
          return;
        }
        flashlightOn = !flashlightOn;
        setFlashlightState(flashlightOn);
        playFlashlightClick(flashlightOn);
      } else if (e.code === 'KeyG' && !e.repeat) {
        reloadAnyBattery();
      } else if (e.code === 'KeyH' && !e.repeat) {
        whistle();
      } else if (e.code === 'KeyR' && !e.repeat) {
        throwItem();
      } else if (e.code === 'Backspace' && !e.repeat) {
        e.preventDefault();
        dropSelectedItem();
      } else if (e.code === 'KeyE' && !e.repeat) {
        keys.add('KeyE');
        if (player.hidingFurn) {
          toggleHide(player.hidingFurn);
          return;
        }
        if (player.climbing || !player.alive) return;

        if (activePrompt === 'merchant' && dayPhase === 'morning') {
          keys.clear();
          setShopOpen(true);
        } else if (activePrompt === 'van' && dayPhase === 'morning' && night === 7 && !objProg.vanQuestDone) {
          keys.clear();
          setCaveQuestOpen(true);
        } else if (activePrompt === 'portal' && nearestPortal) {
          exitHiding();
          player.floor = nearestPortal.destFloor;
          player.x = nearestPortal.destX;
          player.y = nearestPortal.destY;
          player.activeStairId = null;
          playUnlockSound();
          showToast('Đã đi qua cổng dịch chuyển Rick!');
        } else if (activePrompt === 'roulette' && rouletteTable?.active) {
          keys.clear();
          setRouletteTableHud({ ...rouletteTable, pickedCups: [...rouletteTable.pickedCups] });
          setRouletteOpen(true);
        } else if (activePrompt === 'basketball' && basketballWorld) {
          const added = addItemToInventory('basketball', 1);
          if (added > 0) {
            basketballWorld = null;
            playPickupSound();
            showToast('Đã nhặt bóng rổ! Nhấp chuột hoặc R để ném!');
          } else {
            showToast('Túi đồ đã đầy!');
          }
        } else if (activePrompt === 'obj_pickup' && nearestObjPickup) {
          interactObjectivePickup(nearestObjPickup);
        } else if (activePrompt === 'generator' && night === 4 && !objProg.generatorOn) {
          if (objProg.fuses >= 3) {
            objProg.generatorOn = true;
            powerOn = true;
            pushObjectivesHud();
            playBreakerSound(true);
            emitNoise(8, NIGHT4_GENERATOR_POS.x, NIGHT4_GENERATOR_POS.y, 180, true);
            showToast('Đã khởi động máy phát điện! Đèn đã sáng lại!');
          } else {
            showToast(`Cần 3 cầu chì (${objProg.fuses}/3)`);
          }
        } else if (activePrompt === 'radio') {
          if (night === 6 && objProg.carryingCargo) {
            objProg.carryingCargo = false;
            objProg.cargoDelivered += 1;
            pushObjectivesHud();
            playPickupSound();
            showToast(`Đã giao thùng hàng xuống Radio (${objProg.cargoDelivered}/2)!`);
          } else {
            radioHold = 0;
          }
        } else if (activePrompt === 'mini_breaker') {
          miniBreakerHold = nearestMiniBreakerId ? { id: nearestMiniBreakerId, elapsed: 0 } : null;
        } else if (activePrompt === 'axe') {
          pickupAxe();
        } else if (activePrompt === 'tree' && isHoldingAxe() && nearestTreeIdx !== -1) {
          chopTreeAt(nearestTreeIdx);
        } else if (activePrompt === 'breaker') {
          if (powerOn) toggleBreaker();
          else breakerRepairHold = 0;
        } else if (activePrompt === 'gun_crate') {
          interactGunCrate();
        } else if (activePrompt === 'bandage') {
          interactBandage();
        } else if (activePrompt === 'key' && nearestKey) {
          pickupKey(nearestKey);
        } else if (activePrompt === 'battery' && nearestBattery) {
          pickupBattery(nearestBattery);
        } else if (activePrompt === 'plank' && nearestPlank) {
          pickupPlank(nearestPlank);
        } else if (activePrompt === 'dropped' && nearestDropped) {
          pickupDropped(nearestDropped);
        } else if (activePrompt === 'hide' && nearestHiding) {
          toggleHide(nearestHiding);
        } else if (activePrompt === 'window' && nearestWindow) {
          tryClimbWindow(nearestWindow);
        } else if (activePrompt === 'door' && nearestDoor) {
          if (nearestDoor.isBroken || nearestDoor.isBoarded || nearestDoor.isLocked) {
            toggleDoor(nearestDoor, false);
          } else {
            eDoorHold = { door: nearestDoor, elapsed: 0, triggered: false };
          }
        }
      } else if (e.code === 'KeyQ' && !e.repeat) {
        if (player.alive) tryStartBoarding();
      } else if (e.code === 'KeyL' && !e.repeat) {
        if (nearestDoor && !player.hidingFurn && player.alive) {
          lKeyHold = { door: nearestDoor, elapsed: 0, peeking: false };
        }
      } else if (!e.repeat && e.code.startsWith('Digit')) {
        const digit = Number(e.code.slice(5));
        if (digit >= 1 && digit <= slotCount) {
          const idx = digit - 1;
          if (currentSelectedSlot === idx && invSlots[idx]?.kind === 'battery') {
            useBatteryFromSlot(idx);
          } else {
            currentSelectedSlot = idx;
            setSelectedSlot(idx);
          }
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
      if (e.code === 'KeyE') {
        if (eDoorHold && !eDoorHold.triggered) {
          toggleDoor(eDoorHold.door, false);
        }
        eDoorHold = null;
        breakerRepairHold = 0;
        snowballHoldElapsed = 0;
        miniBreakerHold = null;
      } else if (e.code === 'KeyQ') {
        qBoardHold = null;
      } else if (e.code === 'KeyL') {
        if (lKeyHold && !lKeyHold.peeking) {
          toggleDoorLock(lKeyHold.door);
        }
        lKeyHold = null;
        peekingDoor = null;
      }
    };

    const handleBlur = () => {
      keys.clear();
      eDoorHold = null;
      qBoardHold = null;
      lKeyHold = null;
      peekingDoor = null;
      breakerRepairHold = 0;
      snowballHoldElapsed = 0;
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouseActive = true;
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button !== 0 || chatOpenRef.current || modalOpenRef.current || gameOverState !== 'playing') return;
      const worldX = player.x + (e.clientX - viewWidth / 2);
      const worldY = player.y + (e.clientY - viewHeight / 2);

      if (player.hidingFurn) {
        toggleHide(player.hidingFurn);
        return;
      }
      if (!player.alive) return;

      const clickMerchant = getMerchantPos(Math.max(0, MORNING_DURATION_SEC - morningLeft));
      if (
        dayPhase === 'morning' &&
        nearMerchant &&
        Math.hypot(worldX - clickMerchant.x, worldY - clickMerchant.y) < 76
      ) {
        keys.clear();
        setShopOpen(true);
        return;
      }
      if (
        !axePickedUp &&
        nearAxe &&
        Math.hypot(worldX - AXE_SPAWN_POS.x, worldY - AXE_SPAWN_POS.y) < 42
      ) {
        pickupAxe();
        return;
      }
      if (
        isHoldingAxe() &&
        nearestTreeIdx !== -1 &&
        Math.hypot(worldX - trees[nearestTreeIdx].x, worldY - trees[nearestTreeIdx].y) <
          trees[nearestTreeIdx].trunkR + 36
      ) {
        chopTreeAt(nearestTreeIdx);
        return;
      }
      if (
        nearBreaker &&
        breakerFurn &&
        powerOn &&
        Math.hypot(worldX - breakerFurn.x, worldY - breakerFurn.y) < 58
      ) {
        toggleBreaker();
        return;
      }
      if (
        nearGunCrate &&
        gunCrateFurn &&
        Math.hypot(worldX - gunCrateFurn.x, worldY - gunCrateFurn.y) < 62
      ) {
        interactGunCrate();
        return;
      }
      if (
        nearBandage &&
        Math.hypot(worldX - SEWING_ROOM_BANDAGE_POS.x, worldY - SEWING_ROOM_BANDAGE_POS.y) < 52
      ) {
        interactBandage();
        return;
      }
      if (nearestKey && Math.hypot(worldX - nearestKey.x, worldY - nearestKey.y) < 42) {
        pickupKey(nearestKey);
        return;
      }
      if (nearestBattery && Math.hypot(worldX - nearestBattery.x, worldY - nearestBattery.y) < 40) {
        pickupBattery(nearestBattery);
        return;
      }
      if (nearestPlank && Math.hypot(worldX - nearestPlank.x, worldY - nearestPlank.y) < 44) {
        pickupPlank(nearestPlank);
        return;
      }
      if (nearestDropped && Math.hypot(worldX - nearestDropped.x, worldY - nearestDropped.y) < 44) {
        pickupDropped(nearestDropped);
        return;
      }
      if (nearestDoor) {
        const endX = nearestDoor.hingeX + Math.cos(nearestDoor.closedAngle) * nearestDoor.length;
        const endY = nearestDoor.hingeY + Math.sin(nearestDoor.closedAngle) * nearestDoor.length;
        const mx = (nearestDoor.hingeX + endX) / 2;
        const my = (nearestDoor.hingeY + endY) / 2;
        if (Math.hypot(worldX - mx, worldY - my) < 58) {
          toggleDoor(nearestDoor, false);
          return;
        }
      }
      if (isHoldingGun()) {
        fireGun();
      } else if (invSlots[currentSelectedSlot]?.kind === 'snowball') {
        throwItem();
      }
    };

    const findStairById = (id: string | null): StairDef | null => {
      if (!id) return null;
      return STAIRS.find((s) => s.id === id) ?? null;
    };

    const findNearestBattery = (): { bat: BatteryPickup | null; dist: number } => {
      let best: BatteryPickup | null = null;
      let bestDist = 66;
      for (const bat of batteries) {
        if (bat.floor !== player.floor) continue;
        const d = Math.hypot(player.x - bat.x, player.y - bat.y);
        if (d < bestDist) {
          bestDist = d;
          best = bat;
        }
      }
      return { bat: best, dist: bestDist };
    };

    const findNearestPlank = (): { plank: PlankPickup | null; dist: number } => {
      let best: PlankPickup | null = null;
      let bestDist = 68;
      for (const p of planks) {
        if (p.floor !== player.floor) continue;
        const d = Math.hypot(player.x - p.x, player.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          best = p;
        }
      }
      return { plank: best, dist: bestDist };
    };

    const findNearestKey = (): { keyItem: KeyPickup | null; dist: number } => {
      if (!keyPickup || keyPickup.floor !== player.floor) {
        return { keyItem: null, dist: Infinity };
      }
      const d = Math.hypot(player.x - keyPickup.x, player.y - keyPickup.y);
      if (d < 70) return { keyItem: keyPickup, dist: d };
      return { keyItem: null, dist: Infinity };
    };

    const findNearestDropped = (): { item: DroppedItem | null; dist: number } => {
      let best: DroppedItem | null = null;
      let bestDist = 70;
      for (const it of droppedItems) {
        if (it.floor !== player.floor) continue;
        const d = Math.hypot(player.x - it.x, player.y - it.y);
        if (d < bestDist) {
          bestDist = d;
          best = it;
        }
      }
      return { item: best, dist: bestDist };
    };

    const findNearestWindow = (): NearbyWindow | null => {
      const floorData = FLOORS[player.floor];
      let best: NearbyWindow | null = null;
      let bestDist = 74;
      for (let wi = 0; wi < floorData.windows.length; wi++) {
        const win = floorData.windows[wi];
        const mx = (win.x1 + win.x2) / 2;
        const my = (win.y1 + win.y2) / 2;
        const d = Math.hypot(player.x - mx, player.y - my);
        if (d < bestDist) {
          bestDist = d;
          const key = `${player.floor}:${wi}`;
          best = {
            key,
            win,
            dist: d,
            isBoarded: boardedWindows.has(key),
            isBroken: brokenWindows.has(key),
          };
        }
      }
      return best;
    };

    const findNearestHidingSpot = (): { furn: FurnitureDef | null; dist: number } => {
      const floorData = FLOORS[player.floor];
      let best: FurnitureDef | null = null;
      let bestDist = 64;
      for (const f of floorData.furniture) {
        if (!HIDING_KINDS.has(f.kind)) continue;
        const d = Math.hypot(player.x - f.x, player.y - f.y);
        const reach = Math.max(f.w, f.h) * 0.45 + 34;
        if (d < Math.min(bestDist + 24, reach) && d < bestDist + 20) {
          bestDist = d;
          best = f;
        }
      }
      return { furn: best, dist: bestDist };
    };

    const updateStairState = () => {
      let active = findStairById(player.activeStairId);

      if (active) {
        const outsideX = player.x < active.x - 10 || player.x > active.x + active.w + 10;
        const outsideNorth = player.y < active.y - 6;
        const outsideSouth = player.y > active.y + active.h + 6;
        if (outsideX || outsideNorth || outsideSouth) {
          if (outsideNorth) player.floor = active.upperFloor;
          else if (outsideSouth) player.floor = active.lowerFloor;
          player.activeStairId = null;
          active = null;
        }
      }

      if (!active) {
        const basementDoor = doorById.get('f1_basement_door');
        const atticDoor = doorById.get('f2_attic_door');

        for (const st of STAIRS) {
          const inX = player.x >= st.x && player.x <= st.x + st.w;
          if (!inX) continue;

          if (st.id === 'stairs_main') {
            if (player.floor === 'f1' && player.y <= st.y + st.h && player.y >= st.y + st.h - 48) {
              player.activeStairId = st.id;
              active = st;
              break;
            }
            if (player.floor === 'f2' && player.y >= st.y && player.y <= st.y + 48) {
              player.activeStairId = st.id;
              active = st;
              break;
            }
          } else if (st.id === 'stairs_basement') {
            if (
              player.floor === 'f1' &&
              (basementDoor?.isOpen || basementDoor?.isBroken) &&
              player.y >= st.y &&
              player.y <= st.y + 46
            ) {
              player.activeStairId = st.id;
              active = st;
              break;
            }
            if (
              player.floor === 'basement' &&
              player.y <= st.y + st.h &&
              player.y >= st.y + st.h - 48
            ) {
              player.activeStairId = st.id;
              active = st;
              break;
            }
          } else if (st.id === 'stairs_attic') {
            if (
              player.floor === 'f2' &&
              (atticDoor?.isOpen || atticDoor?.isBroken) &&
              player.y <= st.y + st.h &&
              player.y >= st.y + st.h - 46
            ) {
              player.activeStairId = st.id;
              active = st;
              break;
            }
            if (player.floor === 'attic' && player.y >= st.y && player.y <= st.y + 48) {
              player.activeStairId = st.id;
              active = st;
              break;
            }
          }
        }
      }

      if (active) {
        const t = clamp((active.y + active.h - player.y) / active.h, 0, 1);
        player.floor = t >= 0.5 ? active.upperFloor : active.lowerFloor;
      }
    };

    const clearWolfPath = () => {
      wolf.path = [];
      wolf.pathRefreshTimer = 0;
    };

    const moveWolfToward = (tx: number, ty: number, speed: number, dt: number): boolean => {
      const totalDist = Math.hypot(tx - wolf.x, ty - wolf.y);
      if (totalDist <= 10) {
        wolf.moving = false;
        clearWolfPath();
        return true;
      }

      // Compute / refresh BFS path around walls, windows, porch railings, and trees
      wolf.pathRefreshTimer -= dt;
      const targetMoved = Math.hypot(tx - wolf.pathTargetX, ty - wolf.pathTargetY) > 28;
      if (
        wolf.floor !== 'attic' &&
        (wolf.path.length === 0 || wolf.pathFloor !== wolf.floor || targetMoved || wolf.pathRefreshTimer <= 0)
      ) {
        const grid = navGrids[wolf.floor];
        wolf.path = computeWolfPath(grid, wolf.x, wolf.y, tx, ty);
        wolf.pathTargetX = tx;
        wolf.pathTargetY = ty;
        wolf.pathFloor = wolf.floor;
        wolf.pathRefreshTimer = 0.45;
      }

      // Advance through reached waypoints
      while (wolf.path.length > 1 && Math.hypot(wolf.path[0].x - wolf.x, wolf.path[0].y - wolf.y) < 18) {
        wolf.path.shift();
      }
      const nextPt = wolf.path.length > 0 ? wolf.path[0] : { x: tx, y: ty };

      const dx = nextPt.x - wolf.x;
      const dy = nextPt.y - wolf.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 2) {
        wolf.moving = false;
        return totalDist <= 18;
      }

      // Auto-interact with doors in front of wolf (open unlocked 2s, break locked 4s / x2 boarded)
      if (
        wolf.mode !== 'prowl_outside' &&
        wolf.mode !== 'approach_breach' &&
        wolf.mode !== 'breaking_entry' &&
        wolf.mode !== 'climbing_window'
      ) {
        for (const d of doors) {
          if (d.floor !== wolf.floor || d.isOpen || d.isBroken) continue;
          const mx = d.hingeX + Math.cos(d.closedAngle) * (d.length / 2);
          const my = d.hingeY + Math.sin(d.closedAngle) * (d.length / 2);
          if (Math.hypot(wolf.x - mx, wolf.y - my) < 54) {
            if (d.isLocked || d.isBoarded) {
              if (!wolf.lockedDoorTarget) {
                wolf.lockedDoorTarget = d;
                const baseDur = d.isBoarded
                  ? WOLF_LOCKED_DOOR_BREAK_SEC * 2
                  : WOLF_LOCKED_DOOR_BREAK_SEC;
                wolf.breakDuration = Math.max(1.2, baseDur);
                wolf.breakTimer = 0;
              }
              wolf.moving = false;
              return false;
            }
            // Start 2s door opening delay
            if (!wolf.openDoorTarget || wolf.openDoorTarget.id !== d.id) {
              wolf.openDoorTarget = d;
              wolf.openDoorTimer = 0;
            }
            wolf.moving = false;
            return false;
          }
        }
      }

      const step = Math.min(dist, speed * dt);
      const rawX = wolf.x + (dx / dist) * step;
      const rawY = wolf.y + (dy / dist) * step;

      // Hard physical collision resolution so wolf NEVER clips through walls, windows, closed doors, or live trees!
      const resolved = resolveWolfCollisions(rawX, rawY, WOLF_RADIUS, FLOORS[wolf.floor], doors, liveTrees);
      const movedX = resolved.x - wolf.x;
      const movedY = resolved.y - wolf.y;
      const movedDist = Math.hypot(movedX, movedY);
      wolf.x = resolved.x;
      wolf.y = resolved.y;
      wolf.moving = movedDist > 0.25;

      // Smoothly turn wolf's facing angle along its direction of travel
      const desiredAngle = movedDist > 0.25 ? Math.atan2(movedY, movedX) : Math.atan2(dy, dx);
      wolf.angle += normalizeAngleDiff(desiredAngle - wolf.angle) * Math.min(1, dt * 8.5);

      // If blocked by corner/door, force quicker path recalculation
      if (movedDist < step * 0.2 && wolf.pathRefreshTimer > 0.12) {
        wolf.pathRefreshTimer = 0.12;
      }

      return Math.hypot(tx - wolf.x, ty - wolf.y) <= 18;
    };

    const updateWolf = (dt: number) => {
      if (gameOverState !== 'playing' || dayPhase === 'morning' || devRef.current.freezeWolf) {
        wolf.moving = false;
        return;
      }

      if (wolf.seeChatCooldown > 0) wolf.seeChatCooldown -= dt;
      if (wolf.seenCooldown > 0) wolf.seenCooldown -= dt;
      if (wolf.slowTimer > 0) wolf.slowTimer = Math.max(0, wolf.slowTimer - dt);
      if (eventSubtitleTimer > 0) {
        eventSubtitleTimer -= dt;
        if (eventSubtitleTimer <= 0) eventSubtitle = null;
      }

      // Freeze gun ice timer (3s frozen -> 5s slow already set when shot)
      if (wolf.freezeTimer > 0) {
        wolf.freezeTimer = Math.max(0, wolf.freezeTimer - dt);
        wolf.moving = false;
        if (wolf.freezeTimer <= 0) {
          showToast('Băng tan! Sói thoát khỏi băng và bị chậm!');
        }
        return;
      }

      // Check armed bear traps on wolf's floor!
      for (const trap of traps) {
        if (trap.armed && trap.floor === wolf.floor) {
          if (Math.hypot(wolf.x - trap.x, wolf.y - trap.y) <= WOLF_RADIUS + 14) {
            trap.armed = false;
            wolf.stunTimer = Math.max(wolf.stunTimer, BEAR_TRAP_STUN_SEC);
            wolf.slowTimer = BEAR_TRAP_SLOW_SEC;
            wolf.enrageTimer = 0;
            wolf.lockedDoorTarget = null;
            wolf.openDoorTarget = null;
            playBearTrapSound();
            ripples.push({ x: trap.x, y: trap.y, r: 8, maxR: 130, alpha: 0.9 });
            showToast(`Sói giẫm bẫy gấu! Choáng ${BEAR_TRAP_STUN_SEC}s & chậm 50% trong ${BEAR_TRAP_SLOW_SEC}s!`);
            if (isMp) mpClient.send({ type: 'trap:trigger', trapId: trap.id });
            return;
          }
        }
      }

      // Advance outer prowl timer scaled by selected Night (pauses while actively chasing a player outside!)
      if (wolf.mode === 'prowl_outside' && !wolf.outsideChase) {
        wolf.prowlTimer -= dt;
        if (wolf.prowlTimer <= 0) {
          wolf.prowlTimer = 0;
          wolf.pauseTimer = 0;
          wolf.breachTarget = pickRandomF1BreachTarget(doors, brokenWindows);
          wolf.mode = 'approach_breach';
          clearWolfPath();
        }
      }

      // Stun countdown -> immediately triggers Enraged (3.0s)!
      if (wolf.stunTimer > 0) {
        wolf.stunTimer -= dt;
        wolf.moving = false;
        if (wolf.stunTimer <= 0) {
          wolf.stunTimer = 0;
          wolf.enrageTimer = Math.max(wolf.enrageTimer, WOLF_ENRAGE_SEC);
          playWolfAlertSound();
        }
        return;
      }

      if (finalMinuteEnrage || night === 7) {
        wolf.enrageTimer = Math.max(wolf.enrageTimer, 1.5);
      } else if (wolf.enrageTimer > 0) {
        wolf.enrageTimer = Math.max(0, wolf.enrageTimer - dt);
      }

      // Helper to broadcast wolf alert chat with spotted player's name
      const emitWolfSeeChat = (targetName: string) => {
        if (wolf.seeChatCooldown > 0) return;
        wolf.seeChatCooldown = 5.5;
        playWolfAlertSound();
        const msg = `I see you, ${targetName}`;
        triggerEventSubtitle(msg, 3.0, false);
        if (isMp) {
          mpClient.send({ type: 'chat:send', text: msg, isWolf: true });
        } else {
          pushChat('Sói', msg, true);
        }
      };

      // Detect alive non-invisible players inside wolf's forward FOV cone
      const isInsideHouse =
        wolf.mode === 'patrol' || wolf.mode === 'investigate' || wolf.mode === 'chase';
      const candidateTargets: Array<{
        x: number;
        y: number;
        floor: FloorId;
        hiding: boolean;
        name: string;
        invisible: boolean;
      }> = [];
      if (player.alive) {
        candidateTargets.push({
          x: player.x,
          y: player.y,
          floor: player.floor,
          hiding: Boolean(player.hidingFurn),
          name: usernameRef.current || 'Bạn',
          invisible: devRef.current.invisible,
        });
      }
      if (isMp) {
        for (const rp of remotePlayers.values()) {
          if (rp.alive) {
            candidateTargets.push({
              x: rp.x,
              y: rp.y,
              floor: rp.floor,
              hiding: rp.hiding,
              name: rp.username,
              invisible: Boolean(rp.invisible),
            });
          }
        }
      }

      let spottedTarget: { x: number; y: number; floor: FloorId; name: string } | null = null;
      let spottedDist = Infinity;
      for (const t of candidateTargets) {
        if (t.hiding || t.invisible || wolf.floor !== t.floor) continue;
        const outsideNow = isPlayerOutsideF1(t.floor, t.x, t.y);
        if (!isInsideHouse && !(wolf.mode === 'prowl_outside' && outsideNow)) continue;
        const distP = Math.hypot(wolf.x - t.x, wolf.y - t.y);
        const angleToTarget = Math.atan2(t.y - wolf.y, t.x - wolf.x);
        const inWolfFov = Math.abs(normalizeAngleDiff(angleToTarget - wolf.angle)) <= WOLF_FOV_HALF_ANGLE;
        const occluders = buildLightOccluders(FLOORS[wolf.floor], doors);
        if (
          inWolfFov &&
          distP < WOLF_SIGHT_RANGE &&
          distP < spottedDist &&
          hasLineOfSight(wolf.x, wolf.y, t.x, t.y, occluders)
        ) {
          spottedDist = distP;
          spottedTarget = t;
        }
      }

      if (spottedTarget) {
        if (wolf.mode === 'prowl_outside' && !wolf.outsideChase) {
          wolf.outsideChase = true;
          wolf.pauseTimer = 0;
          clearWolfPath();
          emitWolfSeeChat(spottedTarget.name);
          if (wolf.seenFreezeTimer <= 0 && wolf.seenCooldown <= 0) {
            wolf.seenFreezeTimer = WOLF_SEEN_FREEZE_SEC;
            wolf.moving = false;
          }
        } else if (wolf.mode === 'patrol' || wolf.mode === 'investigate') {
          wolf.mode = 'chase';
          wolf.pauseTimer = 0;
          wolf.stairWalk = null;
          emitWolfSeeChat(spottedTarget.name);
          if (wolf.seenFreezeTimer <= 0 && wolf.seenCooldown <= 0) {
            wolf.seenFreezeTimer = WOLF_SEEN_FREEZE_SEC;
            wolf.moving = false;
          }
        }
      }

      // Hold wolf completely still staring at target briefly before chasing
      if (wolf.seenFreezeTimer > 0) {
        wolf.seenFreezeTimer -= dt;
        wolf.moving = false;
        const faceTarget = spottedTarget ?? (player.alive && wolf.floor === player.floor ? player : null);
        if (faceTarget) {
          const ang = Math.atan2(faceTarget.y - wolf.y, faceTarget.x - wolf.x);
          wolf.angle += normalizeAngleDiff(ang - wolf.angle) * Math.min(1, dt * 10);
        }
        if (wolf.seenFreezeTimer <= 0) {
          wolf.seenFreezeTimer = 0;
        }
        return;
      }

      const nightSpeedBonus = 1 + Math.max(0, night - 1) * 0.1;
      const speed =
        WOLF_BASE_SPEED *
        nightSpeedBonus *
        devRef.current.wolfSpeedMult *
        (wolf.enrageTimer > 0 || finalMinuteEnrage || night === 7 ? WOLF_ENRAGED_MULT : 1) *
        (wolf.slowTimer > 0 ? BEAR_TRAP_SLOW_MULT : 1);

      // Opening an unlocked closed door takes WOLF_DOOR_OPEN_SEC (2s)
      if (wolf.openDoorTarget) {
        wolf.moving = false;
        wolf.openDoorTimer += dt;
        if (wolf.openDoorTimer >= WOLF_DOOR_OPEN_SEC) {
          const d = wolf.openDoorTarget;
          wolf.openDoorTarget = null;
          wolf.openDoorTimer = 0;
          if (!d.isOpen && !d.isBroken && !d.isLocked && !d.isBoarded) {
            d.isOpen = true;
            d.swingSpeed = 10;
            d.targetAngle = d.openAngle;
            syncDoorToNetwork(d);
            const pairedId = getPairedFrenchDoorId(d.id);
            if (pairedId) {
              const p = doorById.get(pairedId);
              if (p) {
                p.isOpen = true;
                p.swingSpeed = 10;
                p.targetAngle = p.openAngle;
                syncDoorToNetwork(p);
              }
            }
            playDoorSound(true);
            triggerEventSubtitle('A door opens', 2.4, true);
          }
          clearWolfPath();
        }
        return;
      }

      // If breaking an interior locked/boarded door (4s base, x2 if boarded)
      if (wolf.lockedDoorTarget) {
        wolf.moving = false;
        wolf.breakTimer += dt;
        if (wolf.breakTimer >= wolf.breakDuration) {
          breakDoor(wolf.lockedDoorTarget);
          wolf.lockedDoorTarget = null;
          wolf.breakTimer = 0;
          clearWolfPath();
        }
        return;
      }

      // Catch local player check (skip if hiding, invisible, iframe, godMode, or already caught)
      if (
        player.alive &&
        !player.hidingFurn &&
        !devRef.current.invisible &&
        wolf.floor === player.floor &&
        gameOverState === 'playing'
      ) {
        const distCatch = Math.hypot(player.x - wolf.x, player.y - wolf.y);
        if (distCatch < WOLF_RADIUS + PLAYER_RADIUS - 2) {
          damageLocalPlayer(100, true);
          return;
        }
      }

      // Continuous step-by-step staircase walking (NO teleporting!)
      if (wolf.stairWalk) {
        const sw = wolf.stairWalk;
        // Ensure basement door is open when entering/exiting stairs_basement
        if (sw.stairId === 'stairs_basement') {
          const bDoor = doorById.get('f1_basement_door');
          if (bDoor && !bDoor.isOpen && !bDoor.isBroken) {
            if (bDoor.isLocked || bDoor.isBoarded) {
              wolf.lockedDoorTarget = bDoor;
              const baseDur = bDoor.isBoarded ? 6 : 3;
              wolf.breakDuration = Math.max(0.8, baseDur - (wolf.enrageTimer > 0 ? 1 : 0));
              wolf.breakTimer = 0;
              wolf.moving = false;
              return;
            }
            bDoor.isOpen = true;
            bDoor.swingSpeed = 10;
            bDoor.targetAngle = bDoor.openAngle;
            syncDoorToNetwork(bDoor);
            playDoorSound(true);
          }
        }

        const targetX = 68 * WORLD_SCALE;
        const dx = targetX - wolf.x;
        const dy = sw.toY - wolf.y;
        const dist = Math.hypot(dx, dy);
        const step = Math.min(dist, speed * 0.85 * dt);
        if (dist > 0.5) {
          wolf.x += (dx / dist) * step;
          wolf.y += (dy / dist) * step;
          const desiredAngle = Math.atan2(dy, dx);
          wolf.angle += normalizeAngleDiff(desiredAngle - wolf.angle) * Math.min(1, dt * 8.5);
          wolf.moving = true;
        }

        // Flip wolf.floor seamlessly at the exact staircase midpoint (zero teleport!)
        const goingDown = sw.toY > sw.midY;
        if (!sw.crossedMid && (goingDown ? wolf.y >= sw.midY : wolf.y <= sw.midY)) {
          sw.crossedMid = true;
          wolf.floor = sw.targetFloor;
          if (sw.targetFloor === 'basement' && !wolf.basementBreakerRolled) {
            wolf.basementBreakerRolled = true;
            if (powerOn && Math.random() < WOLF_BREAKER_OFF_CHANCE) {
              powerOn = false;
              playBreakerSound(false);
              if (isMp) mpClient.send({ type: 'power:update', powerOn: false });
              showToast('Sói đã tắt cầu dao ở tầng hầm!');
            }
          }
        }

        if (dist <= 4) {
          wolf.x = targetX;
          wolf.y = sw.toY;
          wolf.floor = sw.targetFloor;
          const adv = sw.advancePatrol;
          wolf.stairWalk = null;
          clearWolfPath();
          if (adv) {
            wolf.targetRoom = null;
          }
          // Brief eerie pause listening at the stair landing inside the house
          wolf.pauseTimer = 1.4 + Math.random() * 1.2;
          wolf.pauseBaseAngle = wolf.angle;
          wolf.moving = false;
        }
        return;
      }

      // Standing-still lurk pauses (makes the wolf stand motionless much more often!)
      if (
        wolf.pauseTimer > 0 &&
        (wolf.mode === 'prowl_outside' || wolf.mode === 'patrol' || wolf.mode === 'investigate')
      ) {
        wolf.pauseTimer -= dt;
        wolf.moving = false;
        // Subtle slow head-turn scan left & right while standing still listening
        const scan = Math.sin(elapsedSec * 1.15) * 0.52;
        const targetAng = wolf.pauseBaseAngle + scan;
        wolf.angle += normalizeAngleDiff(targetAng - wolf.angle) * Math.min(1, dt * 2.4);
        if (wolf.pauseTimer <= 0) {
          wolf.pauseTimer = 0;
        }
        return;
      }

      // Stuck watchdog: if wolf is not displaced for ~3.2s while actively moving, reset path & advance
      if (Math.hypot(wolf.x - wolf.stuckCheckX, wolf.y - wolf.stuckCheckY) > 10) {
        wolf.stuckCheckX = wolf.x;
        wolf.stuckCheckY = wolf.y;
        wolf.stuckTimer = 0;
      } else {
        wolf.stuckTimer += dt;
        if (wolf.stuckTimer > 3.2) {
          wolf.stuckTimer = 0;
          wolf.stuckCheckX = wolf.x;
          wolf.stuckCheckY = wolf.y;
          clearWolfPath();
          if (wolf.mode === 'patrol') {
            wolf.targetRoom = pickRandomWolfDestination(wolf.floor, wolf.hopsSinceBasement, wolf.x, wolf.y);
          } else if (wolf.mode === 'prowl_outside') {
            wolf.prowlIdx = (wolf.prowlIdx + 1) % WOLF_OUTSIDE_PROWL_ROUTE.length;
          } else if (wolf.mode === 'investigate' || wolf.mode === 'chase') {
            wolf.mode = 'patrol';
            wolf.targetRoom = null;
          }
        }
      }

      const startStairWalk = (
        stairId: 'stairs_basement' | 'stairs_main',
        targetFloor: FloorId,
        midY: number,
        toY: number,
        advancePatrol: boolean
      ) => {
        if (targetFloor === 'basement') wolf.basementBreakerRolled = false;
        wolf.stairWalk = {
          stairId,
          targetFloor,
          midY,
          toY,
          crossedMid: false,
          advancePatrol,
        };
        clearWolfPath();
      };

      // State machine
      const playerOutsideNow = isPlayerOutsideF1(player.floor, player.x, player.y);
      if (wolf.mode === 'prowl_outside') {
        if (wolf.outsideChase) {
          const distP = Math.hypot(player.x - wolf.x, player.y - wolf.y);
          const occluders = buildLightOccluders(FLOORS.f1, doors);
          const stillOutside =
            player.alive &&
            !player.hidingFurn &&
            playerOutsideNow &&
            distP < 600 &&
            hasLineOfSight(wolf.x, wolf.y, player.x, player.y, occluders);
          if (!stillOutside) {
            wolf.outsideChase = false;
            wolf.seenCooldown = 2.0;
            wolf.pauseTimer = 2.5;
            wolf.pauseBaseAngle = Math.atan2(player.y - wolf.y, player.x - wolf.x);
            wolf.moving = false;
            clearWolfPath();
          } else {
            moveWolfToward(player.x, player.y, speed, dt);
          }
        } else {
          const pt = WOLF_OUTSIDE_PROWL_ROUTE[wolf.prowlIdx % WOLF_OUTSIDE_PROWL_ROUTE.length];
          if (moveWolfToward(pt.x, pt.y, speed * 0.9, dt)) {
            wolf.prowlIdx = (wolf.prowlIdx + 1) % WOLF_OUTSIDE_PROWL_ROUTE.length;
            wolf.pauseTimer = 2.2 + Math.random() * 3.0;
            wolf.pauseBaseAngle = Math.atan2(BASEMENT_DOOR_POS.y - wolf.y, BASEMENT_DOOR_POS.x - wolf.x);
            wolf.moving = false;
          }
        }
      } else if (wolf.mode === 'approach_breach') {
        const bt = wolf.breachTarget;
        if (!bt) {
          wolf.mode = 'patrol';
          clearWolfPath();
          return;
        }
        const arrived = moveWolfToward(bt.outsideX, bt.outsideY, speed, dt);
        if (arrived) {
          wolf.mode = 'breaking_entry';
          wolf.breakTimer = 0;
          clearWolfPath();
          if (bt.type === 'window' && bt.winKey) {
            const isBoarded = boardedWindows.has(bt.winKey);
            wolf.breakDuration = isBoarded ? WOLF_WINDOW_BREAK_SEC * 2 : WOLF_WINDOW_BREAK_SEC;
          } else if (bt.type === 'door' && bt.door) {
            const isBoarded = Boolean(bt.door.isBoarded);
            wolf.breakDuration = isBoarded ? WOLF_DOOR_BREAK_SEC * 2 : WOLF_DOOR_BREAK_SEC;
          }
          wolf.moving = false;
        }
      } else if (wolf.mode === 'breaking_entry') {
        const bt = wolf.breachTarget;
        if (!bt) {
          wolf.mode = 'patrol';
          return;
        }
        wolf.moving = false;
        wolf.breakTimer += dt;
        if (wolf.breakTimer >= wolf.breakDuration) {
          wolf.breakTimer = 0;
          if (bt.type === 'window' && bt.winKey) {
            boardedWindows.delete(bt.winKey);
            brokenWindows.add(bt.winKey);
            if (isMp) {
              mpClient.send({
                type: 'window:update',
                winKey: bt.winKey,
                isBoarded: false,
                isBroken: true,
              });
            }
            playBreakSound(true);
            triggerEventSubtitle('a window broken', 3.2);
            wolf.climbStartX = wolf.x;
            wolf.climbStartY = wolf.y;
            wolf.climbT = 0;
            wolf.mode = 'climbing_window';
            clearWolfPath();
          } else if (bt.type === 'door' && bt.door) {
            breakDoor(bt.door);
            const safeIn = resolveWolfCollisions(
              bt.insideX,
              bt.insideY,
              WOLF_RADIUS,
              FLOORS.f1,
              doors,
              trees
            );
            wolf.x = safeIn.x;
            wolf.y = safeIn.y;
            wolf.mode = 'patrol';
            wolf.patrolIdx = 0;
            wolf.pauseTimer = 2.0 + Math.random() * 1.5;
            wolf.pauseBaseAngle = wolf.angle;
            clearWolfPath();
          }
        }
      } else if (wolf.mode === 'climbing_window') {
        const bt = wolf.breachTarget;
        if (!bt) {
          wolf.mode = 'patrol';
          return;
        }
        wolf.climbT += dt / 1.0;
        wolf.x = wolf.climbStartX + (bt.insideX - wolf.climbStartX) * clamp(wolf.climbT, 0, 1);
        wolf.y = wolf.climbStartY + (bt.insideY - wolf.climbStartY) * clamp(wolf.climbT, 0, 1);
        wolf.moving = true;
        if (wolf.climbT >= 1) {
          const safeIn = resolveWolfCollisions(wolf.x, wolf.y, WOLF_RADIUS, FLOORS.f1, doors, trees);
          wolf.x = safeIn.x;
          wolf.y = safeIn.y;
          wolf.mode = 'patrol';
          wolf.patrolIdx = 0;
          wolf.pauseTimer = 2.0 + Math.random() * 1.5;
          wolf.pauseBaseAngle = wolf.angle;
          clearWolfPath();
        }
      } else if (wolf.mode === 'chase') {
        // Persistent chase: pursue closest visible non-hiding non-invisible player even outdoors
        let chaseTarget: { x: number; y: number; floor: FloorId } | null = null;
        let bestChaseDist = 820;
        const occluders = buildLightOccluders(FLOORS[wolf.floor], doors);
        const allPlayers: Array<{
          x: number;
          y: number;
          floor: FloorId;
          hiding: boolean;
          alive: boolean;
          invisible: boolean;
        }> = [
          {
            x: player.x,
            y: player.y,
            floor: player.floor,
            hiding: Boolean(player.hidingFurn),
            alive: player.alive,
            invisible: devRef.current.invisible,
          },
        ];
        if (isMp) {
          for (const rp of remotePlayers.values()) {
            allPlayers.push({
              x: rp.x,
              y: rp.y,
              floor: rp.floor,
              hiding: rp.hiding,
              alive: rp.alive,
              invisible: Boolean(rp.invisible),
            });
          }
        }
        for (const t of allPlayers) {
          if (!t.alive || t.hiding || t.invisible || t.floor !== wolf.floor) continue;
          const d = Math.hypot(t.x - wolf.x, t.y - wolf.y);
          if (d < bestChaseDist && hasLineOfSight(wolf.x, wolf.y, t.x, t.y, occluders)) {
            bestChaseDist = d;
            chaseTarget = t;
          }
        }
        if (!chaseTarget) {
          const fallback = spottedTarget ?? player;
          wolf.investigateX = fallback.x;
          wolf.investigateY = fallback.y;
          wolf.investigateFloor = fallback.floor;
          wolf.investigateTimer = 8.5;
          wolf.seenCooldown = 2.0;
          wolf.mode = 'investigate';
          clearWolfPath();
        } else {
          moveWolfToward(chaseTarget.x, chaseTarget.y, speed, dt);
        }
      } else if (wolf.mode === 'investigate') {
        wolf.investigateTimer -= dt;
        // Never follow into attic!
        if (wolf.investigateFloor === 'attic') {
          wolf.mode = 'patrol';
          wolf.pauseTimer = 2.2 + Math.random() * 1.2;
          wolf.pauseBaseAngle = wolf.angle;
          clearWolfPath();
        } else if (wolf.floor !== wolf.investigateFloor) {
          if (wolf.floor === 'f1' && wolf.investigateFloor === 'basement') {
            if (moveWolfToward(68 * WORLD_SCALE, -120 * WORLD_SCALE, speed, dt)) {
              startStairWalk('stairs_basement', 'basement', 0, 122 * WORLD_SCALE, false);
            }
          } else if (wolf.floor === 'basement') {
            if (moveWolfToward(68 * WORLD_SCALE, 122 * WORLD_SCALE, speed, dt)) {
              startStairWalk('stairs_basement', 'f1', 0, -140 * WORLD_SCALE, false);
            }
          } else if (wolf.floor === 'f1' && wolf.investigateFloor === 'f2') {
            if (moveWolfToward(68 * WORLD_SCALE, 142 * WORLD_SCALE, speed, dt)) {
              startStairWalk('stairs_main', 'f2', 10 * WORLD_SCALE, -140 * WORLD_SCALE, false);
            }
          } else if (wolf.floor === 'f2') {
            if (moveWolfToward(68 * WORLD_SCALE, -128 * WORLD_SCALE, speed, dt)) {
              startStairWalk('stairs_main', 'f1', 10 * WORLD_SCALE, 155 * WORLD_SCALE, false);
            }
          }
        } else {
          const arrived = moveWolfToward(wolf.investigateX, wolf.investigateY, speed, dt);
          if (arrived || wolf.investigateTimer <= 0) {
            wolf.mode = 'patrol';
            wolf.pauseTimer = 2.2 + Math.random() * 1.5;
            wolf.pauseBaseAngle = wolf.angle;
            clearWolfPath();
          }
        }
      } else {
        // Free-roaming UNPREDICTABLE PATROL inside the house (boosted basement visits!)
        if (!wolf.targetRoom) {
          wolf.targetRoom = pickRandomWolfDestination(wolf.floor, wolf.hopsSinceBasement, wolf.x, wolf.y);
          if (wolf.targetRoom.floor === 'basement') wolf.hopsSinceBasement = 0;
          else wolf.hopsSinceBasement += 1;
        }
        const dest = wolf.targetRoom;
        if (wolf.floor !== dest.floor) {
          if (wolf.floor === 'f1' && dest.floor === 'basement') {
            if (moveWolfToward(68 * WORLD_SCALE, -120 * WORLD_SCALE, speed, dt)) {
              startStairWalk('stairs_basement', 'basement', 0, 122 * WORLD_SCALE, false);
            }
          } else if (wolf.floor === 'basement') {
            if (moveWolfToward(68 * WORLD_SCALE, 122 * WORLD_SCALE, speed, dt)) {
              startStairWalk('stairs_basement', 'f1', 0, -140 * WORLD_SCALE, false);
            }
          } else if (wolf.floor === 'f1' && dest.floor === 'f2') {
            if (moveWolfToward(68 * WORLD_SCALE, 142 * WORLD_SCALE, speed, dt)) {
              startStairWalk('stairs_main', 'f2', 10 * WORLD_SCALE, -140 * WORLD_SCALE, false);
            }
          } else if (wolf.floor === 'f2') {
            if (moveWolfToward(68 * WORLD_SCALE, -128 * WORLD_SCALE, speed, dt)) {
              startStairWalk('stairs_main', 'f1', 10 * WORLD_SCALE, 155 * WORLD_SCALE, false);
            }
          } else {
            wolf.targetRoom = null;
          }
        } else {
          const arrived = moveWolfToward(dest.x, dest.y, speed, dt);
          if (arrived) {
            wolf.targetRoom = pickRandomWolfDestination(wolf.floor, wolf.hopsSinceBasement, wolf.x, wolf.y);
            if (wolf.targetRoom.floor === 'basement') wolf.hopsSinceBasement = 0;
            else wolf.hopsSinceBasement += 1;
            wolf.pauseTimer = 1.6 + Math.random() * 2.4;
            wolf.pauseBaseAngle = wolf.angle;
            wolf.moving = false;
          }
        }
      }

      // Update wolf proximity / action subtitles
      let nextSub: string | null = null;
      if (eventSubtitle) {
        nextSub = eventSubtitle;
      } else if (isWolfOnPorch(wolf.floor, wolf.x, wolf.y)) {
        nextSub = 'steps on porch';
      } else if (wolf.floor === player.floor) {
        const dPlayer = Math.hypot(wolf.x - player.x, wolf.y - player.y);
        if (dPlayer < 330) {
          nextSub = wolf.moving ? 'heavy steps' : 'Breathing';
        }
      }
      if (nextSub !== lastSubtitleShown) {
        lastSubtitleShown = nextSub;
        setSubtitle(nextSub);
      }
    };

    const update = (dt: number) => {
      elapsedSec += dt;
      if (lightningFlash > 0) lightningFlash = Math.max(0, lightningFlash - dt * 2.4);

      const clockMult = devRef.current.clockPaused ? 0 : devRef.current.fastForward ? 5 : 1;

      // Day/Night progression: 1m30s morning daylight -> Night 6m survival -> Dawn WIN!
      if (gameOverState === 'playing') {
        if (dayPhase === 'morning') {
          morningLeft = Math.max(0, morningLeft - dt * clockMult);
          const ceilM = Math.ceil(morningLeft);
          if (ceilM !== lastReportedMorningLeft) {
            lastReportedMorningLeft = ceilM;
            setMorningLeftHud(ceilM);
          }
          if (morningLeft <= 0) {
            startNightPhaseNow(true);
          }
        } else {
          nightElapsed += dt * clockMult;
          const remaining = Math.max(0, NIGHT_DURATION_SEC - nightElapsed);
          if (Math.ceil(remaining) !== Math.ceil(lastReportedTimeLeft)) {
            lastReportedTimeLeft = remaining;
            setTimeLeftSec(remaining);
          }
          // Auto-enrage wolf during the final 1 minute!
          if (!finalMinuteEnrage && remaining <= FINAL_MINUTE_ENRAGE_SEC) {
            finalMinuteEnrage = true;
            setEnrageFinalMinHud(true);
            wolf.enrageTimer = Math.max(wolf.enrageTimer, 999);
            playWolfAlertSound();
            showToast('1 PHÚT CUỐI! Con sói đã nổi điên (+30% tốc độ)!');
          }
          // Night 4 sudden blackout trigger
          if (night === 4 && !objProg.blackoutTriggered && nightElapsed >= 25) {
            objProg.blackoutTriggered = true;
            powerOn = false;
            playBreakerSound(false);
            if (isMp) mpClient.send({ type: 'power:update', powerOn: false });
            showToast('SỰ CỐ! Điện tắt đột ngột — kiếm 3 cầu chì & bật máy phát ở tầng hầm!');
            pushObjectivesHud();
          }
          if (remaining <= 0) {
            if (!isMp || isHostRef.current) {
              const objOk = areNightObjectivesComplete(night, objProg);
              if (night === 7) {
                if (bossHp <= 0) {
                  gameOverState = 'win';
                  setGameResult('win');
                  playWinSound();
                  if (isMp) mpClient.send({ type: 'game:outcome', outcome: 'win', reason: 'wolf_defeated' });
                } else {
                  gameOverState = 'caught';
                  setLoseReason('Không kịp hạ gục Boss sói trước bình minh!');
                  setGameResult('caught');
                  playWolfAlertSound();
                  if (isMp) mpClient.send({ type: 'game:outcome', outcome: 'caught', reason: null });
                }
              } else if (!objOk) {
                gameOverState = 'caught';
                setLoseReason('Chưa hoàn thành nhiệm vụ đêm trước bình minh!');
                setGameResult('caught');
                playWolfAlertSound();
                if (isMp) mpClient.send({ type: 'game:outcome', outcome: 'caught', reason: null });
              } else {
                gameOverState = 'win';
                setGameResult('win');
                playWinSound();
                if (isMp) {
                  mpClient.send({ type: 'game:outcome', outcome: 'win', reason: 'dawn' });
                }
              }
            }
          }
        }
      }

      // Skill cooldowns, player timers & telekinesis danger sense
      if (dashCd > 0) dashCd = Math.max(0, dashCd - dt);
      if (dashTimer > 0) dashTimer = Math.max(0, dashTimer - dt);
      if (medkitCd > 0) medkitCd = Math.max(0, medkitCd - dt);
      if (instantBuildCd > 0) instantBuildCd = Math.max(0, instantBuildCd - dt);
      if (telekinesisCd > 0) telekinesisCd = Math.max(0, telekinesisCd - dt);
      if (ultCd > 0) ultCd = Math.max(0, ultCd - dt);
      if (speedForceTimer > 0) speedForceTimer = Math.max(0, speedForceTimer - dt);
      if (player.iframeTimer > 0) player.iframeTimer = Math.max(0, player.iframeTimer - dt);
      if (player.frozenTimer > 0) {
        player.frozenTimer = Math.max(0, player.frozenTimer - dt);
        if (player.frozenTimer <= 0) {
          player.freezeBreakTaps = 0;
          setFrozenHud(false);
          setFreezeBreakCount(0);
        }
      }
      if (player.freezeSlowTimer > 0) player.freezeSlowTimer = Math.max(0, player.freezeSlowTimer - dt);
      if (player.fallSlowTimer > 0) player.fallSlowTimer = Math.max(0, player.fallSlowTimer - dt);
      if (elapsedSec - lastSkillCdPushAt >= 0.25) {
        lastSkillCdPushAt = elapsedSec;
        setSkillCdHud({
          dash: Math.ceil(dashCd),
          medkit: Math.ceil(medkitCd),
          instant: Math.ceil(instantBuildCd),
          tele: Math.ceil(telekinesisCd),
          ult: Math.ceil(ultCd),
        });
        setSpeedForceHud(Math.ceil(speedForceTimer));
        setFallSlowHud(Math.ceil(player.fallSlowTimer));
        setTrapSlowHud(player.trapSlow);
        if (hasTelekinesis(skillTreeRef.current) && dayPhase === 'night' && player.alive) {
          const nearW =
            wolf.floor === player.floor && Math.hypot(wolf.x - player.x, wolf.y - player.y) < 220;
          setTelekinesisWarning(nearW);
        } else {
          setTelekinesisWarning(false);
        }
      }

      // Morning is bright daylight (0); Night is pitch black (1); Dawn win fades smoothly back to 0!
      const targetDark =
        gameOverState === 'win'
          ? 0
          : dayPhase === 'morning'
          ? 0
          : 1;
      darkness += (targetDark - darkness) * Math.min(1, dt * 1.6);

      // Hide limit countdown (max 20 seconds!)
      if (player.hidingFurn && gameOverState === 'playing') {
        hideTimer = Math.max(0, hideTimer - dt);
        const ceilH = Math.ceil(hideTimer);
        if (ceilH !== lastReportedHideHud) {
          lastReportedHideHud = ceilH;
          setHideLeftHud(ceilH);
        }
        if (hideTimer <= 0) {
          exitHiding('Bạn đã trốn quá 20 giây — phải ra ngoài!');
        }
      } else if (lastReportedHideHud !== 0) {
        lastReportedHideHud = 0;
        setHideLeftHud(0);
      }

      // Speed buff (Energy drink +30%) countdown
      if (speedBuffTimer > 0) {
        speedBuffTimer = Math.max(0, speedBuffTimer - dt);
        const ceilSp = Math.ceil(speedBuffTimer);
        if (ceilSp !== lastReportedSpeedHud) {
          lastReportedSpeedHud = ceilSp;
          setSpeedBuffHud(ceilSp);
        }
      } else if (lastReportedSpeedHud !== 0) {
        lastReportedSpeedHud = 0;
        setSpeedBuffHud(0);
      }

      // Rain slip immobilization countdown (2 seconds to stand back up)
      if (slipTimer > 0) {
        slipTimer = Math.max(0, slipTimer - dt);
        const ceilSl = Math.ceil(slipTimer);
        if (ceilSl !== lastReportedSlipHud) {
          lastReportedSlipHud = ceilSl;
          setSlipSecHud(ceilSl);
        }
      } else if (lastReportedSlipHud !== 0) {
        lastReportedSlipHud = 0;
        setSlipSecHud(0);
      }

      // Flashlight battery drain (1% / 1.2s; Night Vision does NOT drain flashlight battery!)
      if (!localOwnedNightVision && flashlightOn && dayPhase === 'night' && gameOverState === 'playing') {
        flashlightBattery = Math.max(0, flashlightBattery - BATTERY_DRAIN_PER_SEC * dt);
        if (flashlightBattery <= 0) {
          flashlightOn = false;
          setFlashlightState(false);
          playFlashlightClick(false);
          showToast('Đèn pin hết pin — nhấp ô pin hoặc nhấn G để nạp');
        }
        syncBatteryHud(false);
      }

      // Thunderstorm random lightning strike (host authoritative: 10% every 6s during night!)
      if (
        weatherRef.current === 'thunderstorm' &&
        dayPhase === 'night' &&
        gameOverState === 'playing' &&
        (!isMp || isHostRef.current)
      ) {
        thunderCheckAccum += dt;
        if (thunderCheckAccum >= THUNDER_INTERVAL_SEC) {
          thunderCheckAccum = 0;
          if (Math.random() < THUNDER_STRIKE_CHANCE) {
            const outdoorTargets: Array<{ kind: 'player' | 'wolf'; id?: string }> = [];
            if (isPlayerOutsideF1(wolf.floor, wolf.x, wolf.y)) {
              outdoorTargets.push({ kind: 'wolf' });
            }
            if (player.alive && !player.hidingFurn && isPlayerOutsideF1(player.floor, player.x, player.y)) {
              outdoorTargets.push({ kind: 'player', id: user.uid });
            }
            if (isMp) {
              for (const rp of remotePlayers.values()) {
                if (rp.alive && !rp.hiding && isPlayerOutsideF1(rp.floor, rp.x, rp.y)) {
                  outdoorTargets.push({ kind: 'player', id: rp.id });
                }
              }
            }
            if (outdoorTargets.length > 0) {
              const hit = outdoorTargets[Math.floor(Math.random() * outdoorTargets.length)];
              lightningFlash = 0.95;
              playThunderSound();
              if (hit.kind === 'wolf') {
                gameOverState = 'win';
                setGameResult('win');
                playWinSound();
                showToast('SÉT ĐÁNH TRÚNG CON SÓI! Cả đội sống sót!');
                if (isMp) {
                  mpClient.send({ type: 'lightning:strike', targetType: 'wolf' });
                  mpClient.send({ type: 'game:outcome', outcome: 'win', reason: 'wolf_defeated' });
                }
              } else if (hit.id === user.uid) {
                if (isMp) mpClient.send({ type: 'lightning:strike', targetType: 'player', targetId: user.uid });
                player.alive = false;
                player.bleeding = false;
                setLocalCaught(true);
                showToast('BẠN ĐÃ BỊ SÉT ĐÁNH CHẾT NGAY LẬP TỨC!');
                sendLocalPlayerStateNow();
                if (!isMp) {
                  gameOverState = 'caught';
                  setGameResult('caught');
                }
              } else if (hit.id && isMp) {
                mpClient.send({ type: 'lightning:strike', targetType: 'player', targetId: hit.id });
              }
            } else {
              lightningFlash = 0.55;
              playThunderSound();
              if (isMp) mpClient.send({ type: 'lightning:strike', targetType: 'sky' });
            }
          }
        }
      }

      // Smoothly swing doors
      for (const d of doors) {
        const diff = normalizeAngleDiff(d.targetAngle - d.angle);
        if (Math.abs(diff) > 0.002) {
          const speed = d.swingSpeed ?? 12;
          d.angle += diff * Math.min(1, dt * speed);
        } else {
          d.angle = d.targetAngle;
        }
      }

      // Player climbing animation across window (F2 window drops to f1 + 5s slow!)
      if (player.climbing) {
        player.climbing.t += dt / 0.5;
        const t = clamp(player.climbing.t, 0, 1);
        player.x = player.climbing.fromX + (player.climbing.toX - player.climbing.fromX) * t;
        player.y = player.climbing.fromY + (player.climbing.toY - player.climbing.fromY) * t;
        if (t >= 1) {
          const shouldFall = player.climbing.fallToF1;
          player.climbing = null;
          if (shouldFall) {
            player.floor = 'f1';
            player.fallSlowTimer = WINDOW_FALL_SLOW_SEC;
            setFallSlowHud(Math.ceil(WINDOW_FALL_SLOW_SEC));
            emitNoise(5.5, player.x, player.y, 120);
            showToast('Rơi từ tầng 2 xuống tầng 1! Chậm 40% trong 5s!');
          }
        }
      }

      // Player movement (blocked while hiding, climbing, frozen, chatting, modal open, or slipped!)
      let dx = 0;
      let dy = 0;
      const canMove =
        gameOverState === 'playing' &&
        player.alive &&
        !player.hidingFurn &&
        !player.climbing &&
        player.frozenTimer <= 0 &&
        slipTimer <= 0 &&
        !chatOpenRef.current &&
        !modalOpenRef.current;

      if (canMove) {
        if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;
      }

      const outdoorsNow = isPlayerOutsideF1(player.floor, player.x, player.y);
      const sprinting = canMove && (keys.has('ShiftLeft') || keys.has('ShiftRight'));
      const moving = dx !== 0 || dy !== 0;
      const curWeather = weatherRef.current;
      const snowMult = curWeather === 'snow' && outdoorsNow ? SNOW_SPEED_MULT : 1;
      const drinkMult = speedBuffTimer > 0 ? ENERGY_DRINK_SPEED_MULT : 1;
      const skillSpdMult = getSpeedBonusMult(skillTreeRef.current);
      const trapSlowMult = player.trapSlow ? BEAR_TRAP_SLOW_MULT : 1;
      const fallSlowMult = player.fallSlowTimer > 0 ? WINDOW_FALL_SLOW_MULT : 1;
      const freezeSlowMult = player.freezeSlowTimer > 0 ? 0.6 : 1;
      const sfMult = speedForceTimer > 0 ? 2.8 : 1;
      const speed =
        (sprinting ? SPRINT_SPEED : WALK_SPEED) *
        snowMult *
        drinkMult *
        skillSpdMult *
        trapSlowMult *
        fallSlowMult *
        freezeSlowMult *
        sfMult *
        devRef.current.selfSpeedMult;

      // Rain / thunderstorm outdoor sprint slip (10% chance per 0.5s check -> 2s to get up!)
      if (moving && sprinting && outdoorsNow && (curWeather === 'rain' || curWeather === 'thunderstorm')) {
        slipCheckAccum += dt;
        if (slipCheckAccum >= 0.5) {
          slipCheckAccum = 0;
          if (Math.random() < RAIN_SLIP_CHANCE) {
            slipTimer = RAIN_SLIP_DURATION;
            lastReportedSlipHud = Math.ceil(RAIN_SLIP_DURATION);
            setSlipSecHud(lastReportedSlipHud);
            playSlipSound();
            showToast('Trượt ngã do mưa! Cần 2s để đứng dậy...');
          }
        }
      } else {
        slipCheckAccum = 0;
      }

      // Active Dash impulse
      if (dashTimer > 0 && player.alive && !player.hidingFurn && player.frozenTimer <= 0) {
        const dashSpd = 640 * (speedForceTimer > 0 ? 1.5 : 1);
        player.x += dashDirX * dashSpd * dt;
        player.y += dashDirY * dashSpd * dt;
      } else if (moving) {
        const len = Math.hypot(dx, dy);
        dx /= len;
        dy /= len;
        player.x += dx * speed * dt;
        player.y += dy * speed * dt;
        player.walkPhase += dt * (sprinting ? 16 : 9.5);

        const stepSign = Math.sin(player.walkPhase) >= 0 ? 1 : -1;
        if (stepSign !== lastStepSign) {
          lastStepSign = stepSign;
          const onStairs = player.activeStairId !== null;
          if (sprinting) {
            playFootstepSound(true, onStairs);
            emitNoise(5.0, player.x, player.y, 72);
          }
        }
        // Outdoor grass rustle noise (4.0)
        if (outdoorsNow && player.floor === 'f1') {
          outdoorNoiseAccum += dt;
          if (outdoorNoiseAccum >= 1.1) {
            outdoorNoiseAccum = 0;
            emitNoise(OUTDOOR_GROUND_NOISE, player.x, player.y, 65);
          }
        }
      } else {
        lastStepSign = 0;
      }

      // Check armed bear traps on local player (30% HP dmg + permanent 50% slow until Medkit!)
      if (player.alive && !player.hidingFurn && gameOverState === 'playing') {
        for (const trap of traps) {
          if (trap.armed && trap.floor === player.floor) {
            if (Math.hypot(player.x - trap.x, player.y - trap.y) <= PLAYER_RADIUS + 11) {
              trap.armed = false;
              player.trapSlow = true;
              setTrapSlowHud(true);
              playBearTrapSound();
              ripples.push({ x: trap.x, y: trap.y, r: 8, maxR: 110, alpha: 0.85 });
              showToast(`Giẫm bẫy gấu! -${BEAR_TRAP_DMG_PCT}% máu & chậm 50% vĩnh viễn (cần Medkit)!`);
              damageLocalPlayer(BEAR_TRAP_DMG_PCT, false);
              if (isMp) mpClient.send({ type: 'trap:trigger', trapId: trap.id });
              break;
            }
          }
        }
      }

      // Decay noise level
      const decayRate = moving ? 2.4 : 3.2;
      noiseLevel = Math.max(0, noiseLevel - decayRate * dt);
      const bars = Math.min(NOISE_BAR_COUNT, Math.ceil(noiseLevel - 0.12));
      if (bars !== lastReportedBars) {
        lastReportedBars = bars;
        setNoiseBars(bars);
      }

      // Decay gunshot tracers
      for (let i = tracers.length - 1; i >= 0; i--) {
        tracers[i].life -= dt;
        if (tracers[i].life <= 0) tracers.splice(i, 1);
      }

      // Expand & fade sound ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += dt * 210;
        rp.alpha = Math.max(0, (1 - rp.r / rp.maxR) * 0.65);
        if (rp.r >= rp.maxR) ripples.splice(i, 1);
      }

      // Continuous bleeding countdown (30s -> death unless bandaged in Sewing Room f2)
      bleedDropAccum += dt;
      if (player.alive && player.bleeding && gameOverState === 'playing') {
        player.bleedTimer = Math.max(0, player.bleedTimer - dt);
        const ceilSec = Math.ceil(player.bleedTimer);
        if (ceilSec !== lastReportedBleedHud) {
          lastReportedBleedHud = ceilSec;
          setBleedSecHud(ceilSec);
        }
        if (bleedDropAccum >= 0.45) {
          bloodDrops.push({
            x: player.x + (Math.random() - 0.5) * 14,
            y: player.y + (Math.random() - 0.5) * 14,
            floor: player.floor,
            r: 2.2 + Math.random() * 2.2,
            life: 6,
            maxLife: 6,
          });
        }
        if (player.bleedTimer <= 0) {
          setDeadByBleed(true);
          spawnPlayerCorpseAndKill('Bạn đã mất máu quá nhiều và chết!', true);
        }
      } else if (lastReportedBleedHud !== 0) {
        lastReportedBleedHud = 0;
        setBleedSecHud(0);
      }

      if (bleedDropAccum >= 0.45) {
        if (isMp) {
          for (const rp of remotePlayers.values()) {
            if (rp.alive && rp.bleeding && rp.floor === player.floor && !rp.hiding) {
              bloodDrops.push({
                x: rp.x + (Math.random() - 0.5) * 14,
                y: rp.y + (Math.random() - 0.5) * 14,
                floor: rp.floor,
                r: 2.2 + Math.random() * 2.0,
                life: 6,
                maxLife: 6,
              });
            }
          }
        }
        bleedDropAccum = 0;
      }

      for (let i = bloodDrops.length - 1; i >= 0; i--) {
        bloodDrops[i].life -= dt;
        if (bloodDrops[i].life <= 0) bloodDrops.splice(i, 1);
      }

      // Update thrown projectiles & check hit on wolf!
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const pr = projectiles[i];
        pr.life -= dt;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.rot += dt * 14;

        // Check wolf hit
        if (
          pr.floor === wolf.floor &&
          gameOverState === 'playing' &&
          Math.hypot(pr.x - wolf.x, pr.y - wolf.y) <= WOLF_RADIUS + 9
        ) {
          if (pr.kind === 'bell') {
            ringBellAt(pr.floor, pr.x, pr.y);
            projectiles.splice(i, 1);
            continue;
          }
          if (pr.kind === 'snowball' || pr.kind === 'basketball') {
            // Snowball & basketball do NO stun — they trigger ENRAGED!
            wolf.enrageTimer = Math.max(wolf.enrageTimer, WOLF_ENRAGE_SEC);
            playWolfAlertSound();
            ripples.push({ x: wolf.x, y: wolf.y, r: 6, maxR: 110, alpha: 0.9 });
            if (pr.kind === 'basketball') {
              basketballWorld = { floor: pr.floor, x: pr.x, y: pr.y };
              showToast('Bóng rổ ném trúng sói! Không choáng — sói nổi điên (+30% tốc độ)!');
            } else {
              showToast('Bóng tuyết trúng sói! Không choáng — sói nổi điên (+30% tốc độ)!');
            }
            projectiles.splice(i, 1);
            continue;
          }
          wolf.stunTimer = WOLF_STUN_SEC;
          wolf.enrageTimer = 0;
          wolf.lockedDoorTarget = null;
          playStunSound();
          ripples.push({ x: wolf.x, y: wolf.y, r: 6, maxR: 88, alpha: 0.9 });
          if (isMp) mpClient.send({ type: 'wolf:hit_by_throw' });

          // Drop the thrown item back onto the ground near the wolf (wall-safe!)
          if (pr.kind === 'battery' || pr.kind === 'plank') {
            const safeDrop = resolvePlayerCollisions(
              pr.x - Math.sign(pr.vx || 1) * 14,
              pr.y - Math.sign(pr.vy || 0) * 14,
              12,
              FLOORS[pr.floor],
              doors,
              liveTrees
            );
            const dropId = `drop_${user.uid.slice(0, 6)}_${pr.kind}_${Date.now()}_${droppedItemSeq++}`;
            if (pr.kind === 'battery') {
              batteries.push({ id: dropId, floor: pr.floor, x: safeDrop.x, y: safeDrop.y });
            } else {
              planks.push({ id: dropId, floor: pr.floor, x: safeDrop.x, y: safeDrop.y });
            }
            if (isMp) {
              mpClient.send({
                type: 'item:drop',
                kind: pr.kind,
                itemId: dropId,
                floor: pr.floor,
                x: safeDrop.x,
                y: safeDrop.y,
              });
            }
          }

          showToast('Trúng sói! Đồ rơi xuống đất — choáng 0.75s rồi nổi điên 3s!');
          projectiles.splice(i, 1);
          continue;
        }

        // Stop against walls
        const occluders = buildLightOccluders(FLOORS[pr.floor], doors);
        let hitWall = false;
        for (let j = 0; j < occluders.length; j++) {
          const s = occluders[j];
          const vx = s.x2 - s.x1;
          const vy = s.y2 - s.y1;
          const lenSq = vx * vx + vy * vy;
          if (lenSq < 1e-4) continue;
          const t = clamp(((pr.x - s.x1) * vx + (pr.y - s.y1) * vy) / lenSq, 0, 1);
          const dist = Math.hypot(pr.x - (s.x1 + t * vx), pr.y - (s.y1 + t * vy));
          if (dist < 8) {
            hitWall = true;
            break;
          }
        }
        if (hitWall || pr.life <= 0) {
          if (pr.kind === 'bell') ringBellAt(pr.floor, pr.x, pr.y);
          else if (pr.kind === 'basketball') {
            basketballWorld = { floor: pr.floor, x: pr.x, y: pr.y };
            emitNoise(3.5, pr.x, pr.y, 85);
          } else if (hitWall) emitNoise(3.0, pr.x, pr.y, 70);
          projectiles.splice(i, 1);
        }
      }

      // Collisions & stairs (skip while hiding, climbing window, dev noclip, or Speed Force dash)
      const phasingWall = speedForceTimer > 0 && dashTimer > 0;
      if (!player.hidingFurn && !player.climbing && !devRef.current.noclip && !phasingWall) {
        updateStairState();

        const activeStair = findStairById(player.activeStairId);
        if (activeStair) {
          const minX = activeStair.x + PLAYER_RADIUS + 4;
          const maxX = activeStair.x + activeStair.w - PLAYER_RADIUS - 4;
          player.x = clamp(player.x, minX, maxX);

          if (activeStair.id === 'stairs_basement') {
            const bDoor = doorById.get('f1_basement_door');
            if (!bDoor?.isOpen && !bDoor?.isBroken && player.y < activeStair.y + PLAYER_RADIUS + 6) {
              player.y = activeStair.y + PLAYER_RADIUS + 6;
            }
          } else if (activeStair.id === 'stairs_attic') {
            const aDoor = doorById.get('f2_attic_door');
            if (!aDoor?.isOpen && !aDoor?.isBroken && player.y > activeStair.y + activeStair.h - PLAYER_RADIUS - 6) {
              player.y = activeStair.y + activeStair.h - PLAYER_RADIUS - 6;
            }
          }
        } else {
          const floorData = FLOORS[player.floor];
          const resolved = resolvePlayerCollisions(
            player.x,
            player.y,
            PLAYER_RADIUS,
            floorData,
            doors,
            liveTrees
          );
          player.x = resolved.x;
          player.y = resolved.y;

          const fdx = player.x - BASEMENT_DOOR_POS.x;
          const fdy = player.y - BASEMENT_DOOR_POS.y;
          const maxWalkR = FOREST_RADIUS_PX - 12;
          const fDist = Math.hypot(fdx, fdy);
          if (player.floor === 'f1' && fDist > maxWalkR) {
            player.x = BASEMENT_DOOR_POS.x + (fdx / fDist) * maxWalkR;
            player.y = BASEMENT_DOOR_POS.y + (fdy / fDist) * maxWalkR;
          }
        }
      }

      // Interactive targets
      if (player.hidingFurn) {
        activePrompt = 'hide';
        nearestHiding = player.hidingFurn;
      } else if (!player.alive) {
        activePrompt = 'none';
      } else {
        const merchantNow = getMerchantPos(Math.max(0, MORNING_DURATION_SEC - morningLeft));
        const merchantDistRaw =
          dayPhase === 'morning' && player.floor === merchantNow.floor
            ? Math.hypot(player.x - merchantNow.x, player.y - merchantNow.y)
            : Infinity;
        nearMerchant = merchantDistRaw < 104;

        const axeDistRaw =
          !axePickedUp && player.floor === AXE_SPAWN_POS.floor
            ? Math.hypot(player.x - AXE_SPAWN_POS.x, player.y - AXE_SPAWN_POS.y)
            : Infinity;
        nearAxe = axeDistRaw < 68;

        nearestTreeIdx = -1;
        let bestTreeDist = 78;
        if (player.floor === 'f1' && isHoldingAxe()) {
          for (let ti = 0; ti < trees.length; ti++) {
            if (choppedTrees.has(ti) || trees[ti].kind === 'bush') continue;
            const d = Math.hypot(player.x - trees[ti].x, player.y - trees[ti].y) - trees[ti].trunkR;
            if (d < bestTreeDist) {
              bestTreeDist = d;
              nearestTreeIdx = ti;
            }
          }
        }

        nearBreaker =
          player.floor === 'basement' &&
          breakerFurn !== null &&
          Math.hypot(player.x - breakerFurn.x, player.y - breakerFurn.y) < 88;
        const breakerDist =
          nearBreaker && breakerFurn
            ? Math.hypot(player.x - breakerFurn.x, player.y - breakerFurn.y)
            : Infinity;

        nearGunCrate =
          player.floor === 'attic' &&
          gunCrateFurn !== null &&
          Math.hypot(player.x - gunCrateFurn.x, player.y - gunCrateFurn.y) < 92;
        const crateDist =
          nearGunCrate && gunCrateFurn
            ? Math.hypot(player.x - gunCrateFurn.x, player.y - gunCrateFurn.y)
            : Infinity;

        const bandageDistRaw =
          player.floor === SEWING_ROOM_BANDAGE_POS.floor
            ? Math.hypot(player.x - SEWING_ROOM_BANDAGE_POS.x, player.y - SEWING_ROOM_BANDAGE_POS.y)
            : Infinity;
        nearBandage = bandageDistRaw < 76;
        const bandageDist = nearBandage ? bandageDistRaw : Infinity;

        const keySearch = findNearestKey();
        nearestKey = keySearch.keyItem;

        const batSearch = findNearestBattery();
        nearestBattery = batSearch.bat;

        const plankSearch = findNearestPlank();
        nearestPlank = plankSearch.plank;

        const droppedSearch = findNearestDropped();
        nearestDropped = droppedSearch.item;

        const hideSearch = findNearestHidingSpot();
        nearestHiding = hideSearch.furn;

        nearestDoor = findNearestDoor(player.x, player.y, player.floor, doors, 82);
        const doorDist = nearestDoor
          ? Math.hypot(
              player.x -
                (nearestDoor.hingeX + Math.cos(nearestDoor.closedAngle) * (nearestDoor.length / 2)),
              player.y -
                (nearestDoor.hingeY + Math.sin(nearestDoor.closedAngle) * (nearestDoor.length / 2))
            )
          : Infinity;

        nearestWindow = findNearestWindow();
        const winDist = nearestWindow ? nearestWindow.dist : Infinity;

        nearestPortal = null;
        for (const pt of portals) {
          if (pt.floor === player.floor && Math.hypot(player.x - pt.x, player.y - pt.y) < 58) {
            nearestPortal = pt;
            break;
          }
        }
        nearRoulette = Boolean(
          rouletteTable &&
            rouletteTable.active &&
            rouletteTable.floor === player.floor &&
            Math.hypot(player.x - rouletteTable.x, player.y - rouletteTable.y) < 68
        );
        nearVan =
          night === 7 &&
          dayPhase === 'morning' &&
          !objProg.vanQuestDone &&
          player.floor === VAN_POS.floor &&
          Math.hypot(player.x - VAN_POS.x, player.y - VAN_POS.y) < 92;
        nearBasketball = Boolean(
          basketballWorld &&
            basketballWorld.floor === player.floor &&
            Math.hypot(player.x - basketballWorld.x, player.y - basketballWorld.y) < 54
        );
        nearestObjPickup = null;
        for (const op of objectivePickups) {
          if (op.floor === player.floor && Math.hypot(player.x - op.x, player.y - op.y) < 58) {
            nearestObjPickup = op;
            break;
          }
        }
        nearestMiniBreakerId = null;
        if (night === 2) {
          for (const mb of NIGHT2_MINI_BREAKERS) {
            if (!objProg.miniBreakers[mb.id] && player.floor === mb.floor && Math.hypot(player.x - mb.x, player.y - mb.y) < 68) {
              nearestMiniBreakerId = mb.id;
              break;
            }
          }
        }
        nearGenerator =
          night === 4 &&
          !objProg.generatorOn &&
          player.floor === NIGHT4_GENERATOR_POS.floor &&
          Math.hypot(player.x - NIGHT4_GENERATOR_POS.x, player.y - NIGHT4_GENERATOR_POS.y) < 78;
        nearRadio =
          (night === 3 || night === 6) &&
          !objProg.radioDone &&
          player.floor === BASEMENT_RADIO_POS.floor &&
          Math.hypot(player.x - BASEMENT_RADIO_POS.x, player.y - BASEMENT_RADIO_POS.y) < 74;

        if (nearestPortal) {
          activePrompt = 'portal';
        } else if (nearRoulette) {
          activePrompt = 'roulette';
        } else if (nearVan) {
          activePrompt = 'van';
        } else if (nearestMiniBreakerId) {
          activePrompt = 'mini_breaker';
        } else if (nearGenerator) {
          activePrompt = 'generator';
        } else if (nearRadio) {
          activePrompt = 'radio';
        } else if (nearestObjPickup) {
          activePrompt = 'obj_pickup';
        } else if (nearMerchant) {
          activePrompt = 'merchant';
        } else if (nearBasketball) {
          activePrompt = 'basketball';
        } else if (nearAxe && axeDistRaw <= doorDist) {
          activePrompt = 'axe';
        } else if (
          nearBandage &&
          (player.bleeding || (bandageDist <= batSearch.dist && bandageDist <= plankSearch.dist && bandageDist <= doorDist))
        ) {
          activePrompt = 'bandage';
        } else if (
          nearBreaker &&
          breakerDist <= batSearch.dist &&
          breakerDist <= plankSearch.dist &&
          breakerDist <= doorDist
        ) {
          activePrompt = 'breaker';
        } else if (nearGunCrate && crateDist <= batSearch.dist && crateDist <= plankSearch.dist) {
          activePrompt = 'gun_crate';
        } else if (
          nearestKey &&
          keySearch.dist <= batSearch.dist &&
          keySearch.dist <= plankSearch.dist &&
          keySearch.dist <= doorDist
        ) {
          activePrompt = 'key';
        } else if (
          nearestBattery &&
          batSearch.dist <= plankSearch.dist &&
          batSearch.dist <= doorDist &&
          batSearch.dist <= winDist
        ) {
          activePrompt = 'battery';
        } else if (nearestPlank && plankSearch.dist <= droppedSearch.dist && plankSearch.dist <= doorDist && plankSearch.dist <= winDist) {
          activePrompt = 'plank';
        } else if (nearestDropped && droppedSearch.dist <= doorDist && droppedSearch.dist <= winDist) {
          activePrompt = 'dropped';
        } else if (nearestDoor && doorDist <= winDist) {
          activePrompt = 'door';
        } else if (nearestWindow && winDist <= hideSearch.dist) {
          activePrompt = 'window';
        } else if (nearestHiding) {
          activePrompt = 'hide';
        } else if (nearestTreeIdx !== -1) {
          activePrompt = 'tree';
        } else {
          activePrompt = 'none';
        }
      }

      // Hold E (3s) to flip Night 2 mini-breakers -> emits noise 7!
      if (activePrompt === 'mini_breaker' && nearestMiniBreakerId && keys.has('KeyE')) {
        if (!miniBreakerHold || miniBreakerHold.id !== nearestMiniBreakerId) {
          miniBreakerHold = { id: nearestMiniBreakerId, elapsed: 0 };
        }
        miniBreakerHold.elapsed += dt;
        if (miniBreakerHold.elapsed >= 3.0) {
          const mbId = miniBreakerHold.id;
          miniBreakerHold = null;
          objProg.miniBreakers[mbId] = true;
          const mb = NIGHT2_MINI_BREAKERS.find((m) => m.id === mbId);
          playBreakerSound(true);
          if (mb) emitNoise(7.0, mb.x, mb.y, 175, true);
          pushObjectivesHud();
          showToast('Đã bật cầu dao phụ! (Ồn 7)');
        }
      } else {
        miniBreakerHold = null;
      }

      // Hold E (30s) to operate basement radio (Night 3 w/ 3 cassettes, Night 6 w/ radio parts) -> noise 10!
      if (
        activePrompt === 'radio' &&
        keys.has('KeyE') &&
        ((night === 3 && objProg.cassettes >= 3) || (night === 6 && objProg.radioParts >= 3))
      ) {
        radioHold += dt;
        objProg.radioProgress = radioHold;
        if (Math.floor(radioHold) % 5 === 0 && Math.random() < dt * 1.5) {
          emitNoise(10.0, BASEMENT_RADIO_POS.x, BASEMENT_RADIO_POS.y, 240, true);
        }
        if (radioHold >= 30.0) {
          radioHold = 0;
          objProg.radioProgress = 30;
          objProg.radioDone = true;
          playUnlockSound();
          emitNoise(10.0, BASEMENT_RADIO_POS.x, BASEMENT_RADIO_POS.y, 250, true);
          pushObjectivesHud();
          showToast('Đã phát tín hiệu radio tầng hầm!');
        }
      } else if (radioHold > 0 && (!keys.has('KeyE') || activePrompt !== 'radio')) {
        radioHold = Math.max(0, radioHold - dt * 2);
        objProg.radioProgress = radioHold;
      }

      // Hold E (5s) to repair breaker when power is OFF -> emits noise 8!
      if (activePrompt === 'breaker' && !powerOn && keys.has('KeyE') && breakerFurn) {
        breakerRepairHold += dt;
        if (breakerRepairHold >= BREAKER_REPAIR_SEC) {
          breakerRepairHold = 0;
          powerOn = true;
          if (night === 1) {
            objProg.breakerRepaired = true;
            pushObjectivesHud();
          }
          playBreakerSound(true);
          emitNoise(BREAKER_REPAIR_NOISE, breakerFurn.x, breakerFurn.y, 195, true);
          if (isMp) mpClient.send({ type: 'power:update', powerOn: true });
          showToast('Đã sửa xong cầu dao! (Ồn 8)');
        }
      } else {
        breakerRepairHold = 0;
      }

      // Hold E outdoors in snow weather to craft snowball (1s -> stack 3)
      if (
        weatherRef.current === 'snow' &&
        outdoorsNow &&
        activePrompt === 'none' &&
        keys.has('KeyE') &&
        player.alive &&
        !player.hidingFurn
      ) {
        snowballHoldElapsed += dt;
        if (snowballHoldElapsed >= SNOWBALL_CRAFT_SEC) {
          snowballHoldElapsed = 0;
          const added = addItemToInventory('snowball', 1);
          if (added > 0) {
            playPickupSound();
            showToast('Đã nặn 1 bóng tuyết!');
          } else {
            showToast('Túi đồ đầy / đạt tối đa 3 bóng tuyết!');
          }
        }
      } else {
        snowballHoldElapsed = 0;
      }

      // Hold L (>= 0.28s) near a closed door to peek through the keyhole!
      if (lKeyHold) {
        if (!nearestDoor || nearestDoor.id !== lKeyHold.door.id) {
          lKeyHold = null;
          peekingDoor = null;
        } else {
          lKeyHold.elapsed += dt;
          if (!lKeyHold.peeking && lKeyHold.elapsed >= KEYHOLE_HOLD_SEC) {
            if (!lKeyHold.door.isOpen && !lKeyHold.door.isBroken) {
              lKeyHold.peeking = true;
              peekingDoor = lKeyHold.door;
            }
          }
        }
      } else {
        peekingDoor = null;
      }

      // Gentle-open hold on E (1.5s)
      if (eDoorHold) {
        if (
          !nearestDoor ||
          nearestDoor.id !== eDoorHold.door.id ||
          eDoorHold.door.isBoarded ||
          eDoorHold.door.isBroken ||
          eDoorHold.door.isLocked
        ) {
          eDoorHold = null;
        } else if (!eDoorHold.triggered) {
          eDoorHold.elapsed += dt;
          if (eDoorHold.elapsed >= GENTLE_DOOR_HOLD_SEC) {
            eDoorHold.triggered = true;
            toggleDoor(eDoorHold.door, true);
          }
        }
      }

      // Board hold on Q (2.5s)
      if (qBoardHold) {
        const stillValid =
          hasPlankInInventory() &&
          (qBoardHold.targetType === 'door'
            ? nearestDoor?.id === qBoardHold.door.id &&
              !qBoardHold.door.isBoarded &&
              !qBoardHold.door.isBroken &&
              !qBoardHold.door.isOpen
            : nearestWindow?.key === qBoardHold.winInfo.key &&
              !boardedWindows.has(qBoardHold.winInfo.key) &&
              !brokenWindows.has(qBoardHold.winInfo.key));

        if (!stillValid) {
          qBoardHold = null;
        } else {
          const buildMult = getBuildSpeedMult(skillTreeRef.current);
          qBoardHold.elapsed += dt * buildMult;
          if (qBoardHold.elapsed >= qBoardHold.nextTap && qBoardHold.elapsed < BOARD_HOLD_SEC) {
            qBoardHold.nextTap += 0.62;
            const wx =
              qBoardHold.targetType === 'door'
                ? qBoardHold.door.hingeX +
                  Math.cos(qBoardHold.door.closedAngle) * (qBoardHold.door.length / 2)
                : (qBoardHold.winInfo.win.x1 + qBoardHold.winInfo.win.x2) / 2;
            const wy =
              qBoardHold.targetType === 'door'
                ? qBoardHold.door.hingeY +
                  Math.sin(qBoardHold.door.closedAngle) * (qBoardHold.door.length / 2)
                : (qBoardHold.winInfo.win.y1 + qBoardHold.winInfo.win.y2) / 2;
            emitNoise(2.6, wx, wy, 56);
            playHammerTapSound();
          }
          if (qBoardHold.elapsed >= BOARD_HOLD_SEC) {
            if (consumeOneItem('plank', true)) {
              const canCountNight2 = night !== 2 || (objProg.hasNails && objProg.hasHammer);
              if (qBoardHold.targetType === 'door') {
                const d = qBoardHold.door;
                d.isBoarded = true;
                syncDoorToNetwork(d);
                const pairedId = getPairedFrenchDoorId(d.id);
                if (pairedId) {
                  const paired = doorById.get(pairedId);
                  if (paired) {
                    paired.isBoarded = true;
                    syncDoorToNetwork(paired);
                  }
                }
                const mx = d.hingeX + Math.cos(d.closedAngle) * (d.length / 2);
                const my = d.hingeY + Math.sin(d.closedAngle) * (d.length / 2);
                emitNoise(4.0, mx, my, 100);
                playBoardCompleteSound();
                if (canCountNight2) objProg.boardedCount += 1;
                pushObjectivesHud();
                showToast(
                  !canCountNight2
                    ? 'Đã đóng gỗ (cần Búa & Hộp đinh để tính nhiệm vụ Đêm 2!)'
                    : 'Đã đóng gỗ cửa'
                );
              } else {
                boardedWindows.add(qBoardHold.winInfo.key);
                if (isMp) {
                  mpClient.send({
                    type: 'window:update',
                    winKey: qBoardHold.winInfo.key,
                    isBoarded: true,
                    isBroken: false,
                  });
                }
                const mx = (qBoardHold.winInfo.win.x1 + qBoardHold.winInfo.win.x2) / 2;
                const my = (qBoardHold.winInfo.win.y1 + qBoardHold.winInfo.win.y2) / 2;
                emitNoise(4.0, mx, my, 100);
                playBoardCompleteSound();
                if (canCountNight2) {
                  objProg.boardedCount += 1;
                  if (night === 5 && objProg.hasBlueprint) objProg.f5WindowsBoarded += 1;
                }
                pushObjectivesHud();
                showToast(
                  !canCountNight2
                    ? 'Đã đóng gỗ cửa sổ (cần Búa & Hộp đinh để tính nhiệm vụ Đêm 2!)'
                    : 'Đã đóng gỗ cửa sổ'
                );
              }
            }
            qBoardHold = null;
          }
        }
      }

      if (mouseActive && !player.hidingFurn) {
        player.angle = Math.atan2(mouseY - viewHeight / 2, mouseX - viewWidth / 2);
      } else if (moving) {
        player.angle = Math.atan2(dy, dx);
      }

      // Silence unused lint on lastNoise tracking (ready for future audio hooks)
      void lastNoiseEventX;
      void lastNoiseEventY;
      void lastNoiseEventFloor;

      // Update wolf AI (host-authoritative in multiplayer, smooth sync for non-host!)
      if (!isMp || isHostRef.current) {
        updateWolf(dt);
        if (isMp && elapsedSec - lastWolfSyncAt >= 0.066) {
          lastWolfSyncAt = elapsedSec;
          const breakRatio =
            wolf.lockedDoorTarget || wolf.mode === 'breaking_entry'
              ? wolf.breakTimer / Math.max(0.1, wolf.breakDuration)
              : 0;
          mpClient.send({
            type: 'wolf:sync',
            x: wolf.x,
            y: wolf.y,
            angle: wolf.angle,
            floor: wolf.floor,
            mode: wolf.mode,
            prowlTimer: wolf.prowlTimer,
            stunTimer: wolf.stunTimer,
            enrageTimer: wolf.enrageTimer,
            slowTimer: wolf.slowTimer,
            breakRatio,
            moving: wolf.moving,
          });
        }
      } else if (remoteWolfTarget) {
        const floorChanged = wolf.floor !== remoteWolfTarget.floor;
        wolf.floor = remoteWolfTarget.floor;
        if (floorChanged || Math.hypot(remoteWolfTarget.x - wolf.x, remoteWolfTarget.y - wolf.y) > 160) {
          wolf.x = remoteWolfTarget.x;
          wolf.y = remoteWolfTarget.y;
        } else {
          const lerp = Math.min(1, dt * 14);
          wolf.x += (remoteWolfTarget.x - wolf.x) * lerp;
          wolf.y += (remoteWolfTarget.y - wolf.y) * lerp;
        }
        wolf.angle += normalizeAngleDiff(remoteWolfTarget.angle - wolf.angle) * Math.min(1, dt * 14);
        const validModes = new Set([
          'prowl_outside',
          'approach_breach',
          'breaking_entry',
          'climbing_window',
          'patrol',
          'investigate',
          'chase',
        ]);
        if (validModes.has(remoteWolfTarget.mode)) {
          wolf.mode = remoteWolfTarget.mode as typeof wolf.mode;
        }
        if (typeof remoteWolfTarget.prowlTimer === 'number') {
          wolf.prowlTimer = remoteWolfTarget.prowlTimer;
        }
        wolf.stunTimer = remoteWolfTarget.stunTimer;
        wolf.enrageTimer = remoteWolfTarget.enrageTimer;
        wolf.slowTimer = remoteWolfTarget.slowTimer ?? 0;
        wolf.moving = remoteWolfTarget.moving;
        wolf.breakTimer = remoteWolfTarget.breakRatio;
        wolf.breakDuration = 1;

        // Non-host local proximity subtitle & catch check
        let nextSub: string | null = null;
        if (eventSubtitleTimer > 0) {
          eventSubtitleTimer -= dt;
          if (eventSubtitleTimer <= 0) eventSubtitle = null;
        }
        if (dayPhase === 'night') {
          if (eventSubtitle) {
            nextSub = eventSubtitle;
          } else if (isWolfOnPorch(wolf.floor, wolf.x, wolf.y)) {
            nextSub = 'steps on porch';
          } else if (wolf.floor === player.floor) {
            const dP = Math.hypot(wolf.x - player.x, wolf.y - player.y);
            if (dP < 330) nextSub = wolf.moving ? 'heavy steps' : 'Breathing';
          }
        }
        if (nextSub !== lastSubtitleShown) {
          lastSubtitleShown = nextSub;
          setSubtitle(nextSub);
        }

        if (
          dayPhase === 'night' &&
          player.alive &&
          !player.hidingFurn &&
          !devRef.current.invisible &&
          wolf.stunTimer <= 0 &&
          wolf.freezeTimer <= 0 &&
          wolf.floor === player.floor &&
          gameOverState === 'playing' &&
          Math.hypot(player.x - wolf.x, player.y - wolf.y) < WOLF_RADIUS + PLAYER_RADIUS - 2
        ) {
          damageLocalPlayer(100, true);
        }
      }

      // NPC Đức Cớp (wanders indoors, laughs every ~30s luring wolf, pulls knife on Night 7!)
      if (gameOverState === 'playing') {
        ducCop.wanderTimer -= dt;
        ducCop.laughTimer -= dt;
        if (ducCop.laughingShow > 0) ducCop.laughingShow = Math.max(0, ducCop.laughingShow - dt);
        if (ducCop.attackCd > 0) ducCop.attackCd = Math.max(0, ducCop.attackCd - dt);

        if (ducCop.laughTimer <= 0) {
          ducCop.laughTimer = 28 + Math.random() * 8;
          ducCop.laughingShow = 3.0;
          triggerEventSubtitle('laughing', 3.0, false);
          if (dayPhase === 'night' && (!isMp || isHostRef.current)) {
            emitNoise(8.0, ducCop.x, ducCop.y, 190, true);
            lureWolfTo(ducCop.floor, ducCop.x, ducCop.y, 9.0, false);
          }
        }

        if (night === 7 && dayPhase === 'night') {
          // On Night 7 Đức Cớp pulls a knife and attacks both player & boss wolf!
          const distWolf = wolf.floor === ducCop.floor ? Math.hypot(wolf.x - ducCop.x, wolf.y - ducCop.y) : Infinity;
          const distPlayer =
            player.alive && !player.hidingFurn && player.floor === ducCop.floor
              ? Math.hypot(player.x - ducCop.x, player.y - ducCop.y)
              : Infinity;
          const attackTarget =
            distWolf < distPlayer && distWolf < 360
              ? { kind: 'wolf' as const, x: wolf.x, y: wolf.y, dist: distWolf }
              : distPlayer < 300
              ? { kind: 'player' as const, x: player.x, y: player.y, dist: distPlayer }
              : null;
          if (attackTarget) {
            ducCop.targetX = attackTarget.x;
            ducCop.targetY = attackTarget.y;
            if (attackTarget.dist < 32 && ducCop.attackCd <= 0) {
              ducCop.attackCd = 2.0;
              if (attackTarget.kind === 'player') {
                damageLocalPlayer(20, false);
                showToast('Đức Cớp cầm dao đâm bạn! (-20% máu)');
              } else if (ducCopWolfDmgDealt < Math.ceil(WOLF_BOSS_MAX_HP / 3)) {
                ducCopWolfDmgDealt += 1;
                damageBossWolf(1, 'Đức Cớp');
                showToast('Đức Cớp lao vào chém con sói!');
              }
            }
          }
        } else if (ducCop.wanderTimer <= 0 || Math.hypot(ducCop.targetX - ducCop.x, ducCop.targetY - ducCop.y) < 16) {
          ducCop.wanderTimer = 3.5 + Math.random() * 4;
          const spots = [
            { x: 115 * WORLD_SCALE, y: 120 * WORLD_SCALE },
            { x: -18 * WORLD_SCALE, y: 185 * WORLD_SCALE },
            { x: 145 * WORLD_SCALE, y: 205 * WORLD_SCALE },
            { x: 40 * WORLD_SCALE, y: 210 * WORLD_SCALE },
          ];
          const pick = spots[Math.floor(Math.random() * spots.length)];
          ducCop.targetX = pick.x;
          ducCop.targetY = pick.y;
        }
        const ddx = ducCop.targetX - ducCop.x;
        const ddy = ducCop.targetY - ducCop.y;
        const dd = Math.hypot(ddx, ddy);
        if (dd > 6) {
          const dspd = night === 7 && dayPhase === 'night' ? 115 : 68;
          ducCop.x += (ddx / dd) * dspd * dt;
          ducCop.y += (ddy / dd) * dspd * dt;
          ducCop.angle = Math.atan2(ddy, ddx);
        }
      }

      // Auto-turrets (Building Lv5 Ultimate)
      for (let i = turrets.length - 1; i >= 0; i--) {
        const tur = turrets[i];
        if (tur.ammo <= 0) {
          turrets.splice(i, 1);
          continue;
        }
        tur.cooldown -= dt;
        if (dayPhase === 'night' && tur.floor === wolf.floor) {
          const distW = Math.hypot(wolf.x - tur.x, wolf.y - tur.y);
          if (distW < 380) {
            tur.angle = Math.atan2(wolf.y - tur.y, wolf.x - tur.x);
            if (tur.cooldown <= 0) {
              tur.cooldown = 0.7;
              tur.ammo -= 1;
              tracers.push({
                x1: tur.x,
                y1: tur.y,
                x2: wolf.x,
                y2: wolf.y,
                floor: tur.floor,
                life: 0.16,
                maxLife: 0.16,
              });
              playGunshotSound();
              if (night === 7) damageBossWolf(1, 'Turret');
              else wolf.stunTimer = Math.max(wolf.stunTimer, 0.4);
            }
          }
        }
      }

      // Extra cloned wolves (Dev Menu duplicate)
      if (dayPhase === 'night' && !devRef.current.freezeWolf) {
        for (const ew of extraWolves) {
          if (ew.stunTimer > 0) {
            ew.stunTimer = Math.max(0, ew.stunTimer - dt);
            continue;
          }
          const tgtX = player.alive && player.floor === ew.floor && !devRef.current.invisible ? player.x : wolf.x;
          const tgtY = player.alive && player.floor === ew.floor && !devRef.current.invisible ? player.y : wolf.y;
          const edx = tgtX - ew.x;
          const edy = tgtY - ew.y;
          const ed = Math.hypot(edx, edy);
          if (ed > 12) {
            const espd = WOLF_BASE_SPEED * 0.9 * devRef.current.wolfSpeedMult;
            ew.x += (edx / ed) * espd * dt;
            ew.y += (edy / ed) * espd * dt;
            ew.angle = Math.atan2(edy, edx);
            ew.moving = true;
          }
          if (player.alive && !player.hidingFurn && !devRef.current.invisible && ew.floor === player.floor && ed < WOLF_RADIUS + PLAYER_RADIUS - 2) {
            damageLocalPlayer(100, true);
          }
        }
      }

      // Broadcast local player state (~12Hz)
      if (isMp && elapsedSec - lastPlayerSyncAt >= 0.08) {
        lastPlayerSyncAt = elapsedSec;
        mpClient.send({
          type: 'player:state',
          floor: player.floor,
          x: player.x,
          y: player.y,
          angle: player.angle,
          hiding: Boolean(player.hidingFurn),
          flashlightOn: !localOwnedNightVision && flashlightOn && flashlightBattery > 0,
          alive: player.alive,
          moving,
          holdingGun: isHoldingGun(),
          bleeding: player.bleeding,
          bleedTimer: player.bleedTimer,
          slipping: slipTimer > 0,
          nightVisionOn: localOwnedNightVision && flashlightOn,
          hp: Math.round(player.hp),
          maxHp: Math.round(player.maxHp),
          frozen: player.frozenTimer > 0,
          invisible: devRef.current.invisible,
        });
      }

      // Update Radar widget (~5Hz) when owned or Dev locateWolf ON
      if ((localOwnedRadar || devRef.current.locateWolf) && elapsedSec - lastRadarPushAt >= 0.2) {
        lastRadarPushAt = elapsedSec;
        const rdx = wolf.x - player.x;
        const rdy = wolf.y - player.y;
        setRadarInfo({
          floor: wolf.floor,
          distM: Math.round(Math.hypot(rdx, rdy) / 32),
          angle: Math.atan2(rdy, rdx),
        });
      }

      // Refresh floor status panel (~4Hz)
      syncPlayerStatusesHud(false);
    };

    const drawHand = (x: number, y: number) => {
      ctx.beginPath();
      ctx.arc(x + 1.5, y + 2, HAND_RADIUS + 0.35, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.shadow;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, HAND_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.skin;
      ctx.fill();
      ctx.lineWidth = OUTLINE_WIDTH * 0.85;
      ctx.strokeStyle = COLORS.outline;
      ctx.stroke();
    };

    const drawFlashlightItem = (lensX: number, lensY: number) => {
      const length = 22 * PLAYER_SCALE;
      const bodyHalfW = 3.8 * PLAYER_SCALE;
      const headHalfW = 5.4 * PLAYER_SCALE;
      const headLen = 7 * PLAYER_SCALE;
      const backX = lensX - length;

      ctx.save();
      ctx.translate(1.4, 2);
      ctx.fillStyle = COLORS.shadow;
      ctx.beginPath();
      ctx.roundRect(backX, lensY - bodyHalfW, length - headLen + 1, bodyHalfW * 2, 1.6);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(lensX - headLen, lensY - headHalfW, headLen, headHalfW * 2, 1.5);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = COLORS.flashlightBody;
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 2 * PLAYER_SCALE;
      ctx.beginPath();
      ctx.roundRect(backX, lensY - bodyHalfW, length - headLen + 1, bodyHalfW * 2, 1.6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS.flashlightGrip;
      ctx.fillRect(
        backX + 4 * PLAYER_SCALE,
        lensY - bodyHalfW + 0.8,
        5 * PLAYER_SCALE,
        bodyHalfW * 2 - 1.6
      );

      ctx.fillStyle = COLORS.flashlightHead;
      ctx.beginPath();
      ctx.roundRect(lensX - headLen, lensY - headHalfW, headLen, headHalfW * 2, 1.5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle =
        flashlightOn && flashlightBattery > 0 ? COLORS.flashlightLensOn : COLORS.flashlightLensOff;
      ctx.beginPath();
      ctx.roundRect(
        lensX - 1.6 * PLAYER_SCALE,
        lensY - headHalfW + 1,
        2 * PLAYER_SCALE,
        headHalfW * 2 - 2,
        0.7
      );
      ctx.fill();
    };

    const drawPlayer = (isMoving: boolean) => {
      if (player.hidingFurn) return;
      const cx = viewWidth / 2;
      const cy = viewHeight / 2;
      const sway = isMoving ? Math.sin(player.walkPhase) * 2.6 * PLAYER_SCALE : 0;
      const useCustomSkin = isDevAccount && customSkinCanvas !== null;

      ctx.save();
      ctx.translate(cx, cy);
      if (!player.alive) ctx.globalAlpha = 0.45;
      else if (devRef.current.invisible) ctx.globalAlpha = 0.35;

      // Speed Force yellow lightning trail behind player
      if (speedForceTimer > 0 && isMoving) {
        drawSpeedForceTrail(ctx, 0, 0, player.angle, elapsedSec);
      }

      ctx.beginPath();
      ctx.arc(1.8, 2.8, PLAYER_RADIUS + 1, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.shadow;
      ctx.fill();

      ctx.save();
      ctx.rotate(player.angle);

      const handRightX = PLAYER_RADIUS * 0.92 + sway;
      const handRightY = PLAYER_RADIUS * 0.56;
      if (isHoldingGun()) {
        const heldKind = invSlots[selectedSlot]?.kind;
        ctx.fillStyle =
          heldKind === 'freeze_gun'
            ? '#0284c7'
            : heldKind === 'taser_gun'
            ? '#ca8a04'
            : '#1f2937';
        ctx.strokeStyle = COLORS.outline;
        ctx.lineWidth = 1.8;
        ctx.fillRect(handRightX, handRightY - 2.8, 22 * PLAYER_SCALE, 5.6);
        ctx.strokeRect(handRightX, handRightY - 2.8, 22 * PLAYER_SCALE, 5.6);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(handRightX - 2, handRightY - 2.4, 5, 4.8);
      } else {
        drawFlashlightItem(handRightX + 14 * PLAYER_SCALE, handRightY);
      }

      if (!useCustomSkin) {
        drawHand(PLAYER_RADIUS * 0.84 - sway * 0.8, -PLAYER_RADIUS * 0.66);
        drawHand(handRightX, handRightY);

        ctx.beginPath();
        ctx.arc(0, 0, PLAYER_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = player.alive ? COLORS.skin : '#64748b';
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, PLAYER_RADIUS - 0.6, 0, Math.PI * 2);
        ctx.clip();

        ctx.beginPath();
        ctx.arc(-3.2, -3.2, PLAYER_RADIUS * 0.9, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.skinShade;
        ctx.globalAlpha = 0.28;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(4.4, -3.6, PLAYER_RADIUS * 0.55, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.skinHighlight;
        ctx.globalAlpha = 0.35;
        ctx.fill();
        ctx.restore();

        ctx.beginPath();
        ctx.arc(0, 0, PLAYER_RADIUS, 0, Math.PI * 2);
        ctx.lineWidth = OUTLINE_WIDTH;
        ctx.strokeStyle = COLORS.outline;
        ctx.stroke();
      }

      ctx.restore();

      if (useCustomSkin && customSkinCanvas) {
        const bob = isMoving ? Math.sin(player.walkPhase * 1.6) * 1.8 : 0;
        drawCustomSkinSprite(ctx, customSkinCanvas, PLAYER_RADIUS, bob);
      }

      // Ice crystal overlay when local player is frozen
      if (player.frozenTimer > 0) {
        drawWolfIceOverlay(ctx, 0, 0, PLAYER_RADIUS + 4, Math.min(1, player.frozenTimer / 3));
      }

      ctx.restore();
    };

    const drawLightingAndVision = (sway: number) => {
      const floorData = FLOORS[player.floor];
      const cx = viewWidth / 2;
      const cy = viewHeight / 2;

      const lensLocalX = PLAYER_RADIUS * 0.92 + sway + 14 * PLAYER_SCALE;
      const lensLocalY = PLAYER_RADIUS * 0.56;
      const cosA = Math.cos(player.angle);
      const sinA = Math.sin(player.angle);
      const rawLensX = player.x + cosA * lensLocalX - sinA * lensLocalY;
      const rawLensY = player.y + sinA * lensLocalX + cosA * lensLocalY;
      const beamLength = Math.max(380, Math.min(viewWidth, viewHeight) * 0.62);
      const beamHalfAngle = 0.44;

      const occluders = buildLightOccluders(floorData, doors);
      const safeOrigin = clampLightOrigin(player.x, player.y, rawLensX, rawLensY, occluders, 9);
      const lensWorldX = safeOrigin.x;
      const lensWorldY = safeOrigin.y;

      let beamFactor = 1;
      if (flashlightOn && flashlightBattery > 0 && flashlightBattery < 15) {
        const wave = Math.sin(elapsedSec * 28) * Math.sin(elapsedSec * 11.7);
        beamFactor = wave > 0.58 ? 0.25 : 0.72 + (flashlightBattery / 15) * 0.28;
      }
      const nightVisionActive = localOwnedNightVision && flashlightOn && dayPhase === 'night';
      const beamActive =
        !nightVisionActive &&
        !player.hidingFurn &&
        flashlightOn &&
        flashlightBattery > 0 &&
        beamFactor > 0.05;

      const coneWorld = beamActive
        ? computeConePolygon(
            lensWorldX,
            lensWorldY,
            player.angle,
            beamHalfAngle,
            beamLength,
            occluders,
            72
          )
        : null;

      // === 1. Night darkness mask (bypassed by Night Vision; fades to 0 in morning/dawn!) ===
      if (darkness > 0.01 && !nightVisionActive && !peekingDoor) {
        lightCtx.globalCompositeOperation = 'source-over';
        lightCtx.clearRect(0, 0, lightCanvas.width, lightCanvas.height);
        lightCtx.fillStyle = powerOn
          ? `rgba(5, 9, 15, ${darkness * 0.9})`
          : `rgba(0, 0, 0, ${darkness * 0.99})`;
        lightCtx.fillRect(0, 0, lightCanvas.width, lightCanvas.height);

        lightCtx.globalCompositeOperation = 'destination-out';

        if (powerOn) {
          for (const lamp of floorData.lamps) {
            const sx = cx + (lamp.x - player.x);
            const sy = cy + (lamp.y - player.y);
            if (
              sx + lamp.radius < 0 ||
              sx - lamp.radius > viewWidth ||
              sy + lamp.radius < 0 ||
              sy - lamp.radius > viewHeight
            ) {
              continue;
            }
            const poly = computeHaloPolygon(lamp.x, lamp.y, lamp.radius, occluders, 56);
            if (poly.length < 3) continue;
            const lg = lightCtx.createRadialGradient(sx, sy, 8, sx, sy, lamp.radius);
            lg.addColorStop(0, `rgba(0,0,0,${0.92 * lamp.intensity})`);
            lg.addColorStop(0.55, `rgba(0,0,0,${0.62 * lamp.intensity})`);
            lg.addColorStop(1, 'rgba(0,0,0,0)');
            lightCtx.fillStyle = lg;
            lightCtx.beginPath();
            lightCtx.moveTo(cx + (poly[0].x - player.x), cy + (poly[0].y - player.y));
            for (let i = 1; i < poly.length; i++) {
              lightCtx.lineTo(cx + (poly[i].x - player.x), cy + (poly[i].y - player.y));
            }
            lightCtx.closePath();
            lightCtx.fill();
          }
        }

        if (coneWorld && coneWorld.length > 2) {
          const lensScreenX = cx + (lensWorldX - player.x);
          const lensScreenY = cy + (lensWorldY - player.y);
          const bg = lightCtx.createRadialGradient(
            lensScreenX,
            lensScreenY,
            4,
            lensScreenX,
            lensScreenY,
            beamLength
          );
          bg.addColorStop(0, `rgba(0,0,0,${beamFactor})`);
          bg.addColorStop(0.62, `rgba(0,0,0,${0.92 * beamFactor})`);
          bg.addColorStop(0.88, `rgba(0,0,0,${0.45 * beamFactor})`);
          bg.addColorStop(1, 'rgba(0,0,0,0)');
          lightCtx.fillStyle = bg;
          lightCtx.beginPath();
          lightCtx.moveTo(cx + (coneWorld[0].x - player.x), cy + (coneWorld[0].y - player.y));
          for (let i = 1; i < coneWorld.length; i++) {
            lightCtx.lineTo(cx + (coneWorld[i].x - player.x), cy + (coneWorld[i].y - player.y));
          }
          lightCtx.closePath();
          lightCtx.fill();
        }

        ctx.drawImage(lightCanvas, 0, 0, viewWidth, viewHeight);
      }

      // Warm house lamp glow
      if (powerOn && !nightVisionActive) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const tintBoost = 0.25 + darkness * 0.65;
        for (const lamp of floorData.lamps) {
          const sx = cx + (lamp.x - player.x);
          const sy = cy + (lamp.y - player.y);
          if (
            sx + lamp.radius < 0 ||
            sx - lamp.radius > viewWidth ||
            sy + lamp.radius < 0 ||
            sy - lamp.radius > viewHeight
          ) {
            continue;
          }
          const poly = computeHaloPolygon(lamp.x, lamp.y, lamp.radius, occluders, 56);
          if (poly.length < 3) continue;
          const wg = ctx.createRadialGradient(sx, sy, 4, sx, sy, lamp.radius);
          wg.addColorStop(0, `rgba(255, 224, 148, ${0.18 * lamp.intensity * tintBoost})`);
          wg.addColorStop(1, 'rgba(255, 224, 148, 0)');
          ctx.fillStyle = wg;
          ctx.beginPath();
          ctx.moveTo(cx + (poly[0].x - player.x), cy + (poly[0].y - player.y));
          for (let i = 1; i < poly.length; i++) {
            ctx.lineTo(cx + (poly[i].x - player.x), cy + (poly[i].y - player.y));
          }
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Warm additive flashlight beam glow
      if (coneWorld && coneWorld.length > 2) {
        const lensScreenX = cx + (lensWorldX - player.x);
        const lensScreenY = cy + (lensWorldY - player.y);
        const strength = (0.06 + darkness * 0.23) * beamFactor;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const grad = ctx.createRadialGradient(
          lensScreenX,
          lensScreenY,
          2,
          lensScreenX,
          lensScreenY,
          beamLength
        );
        grad.addColorStop(0, `rgba(255, 246, 194, ${strength})`);
        grad.addColorStop(0.5, `rgba(255, 236, 160, ${strength * 0.42})`);
        grad.addColorStop(1, 'rgba(255, 232, 145, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(cx + (coneWorld[0].x - player.x), cy + (coneWorld[0].y - player.y));
        for (let i = 1; i < coneWorld.length; i++) {
          ctx.lineTo(cx + (coneWorld[i].x - player.x), cy + (coneWorld[i].y - player.y));
        }
        ctx.closePath();
        ctx.fill();

        ctx.clip();
        const tipRadius = safeOrigin.blocked ? 9 : 14;
        const tipGrad = ctx.createRadialGradient(
          lensScreenX,
          lensScreenY,
          1,
          lensScreenX,
          lensScreenY,
          tipRadius
        );
        tipGrad.addColorStop(0, `rgba(255, 250, 214, ${(0.42 + darkness * 0.48) * beamFactor})`);
        tipGrad.addColorStop(1, 'rgba(255, 246, 194, 0)');
        ctx.fillStyle = tipGrad;
        ctx.beginPath();
        ctx.arc(lensScreenX, lensScreenY, tipRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // === 2. Opaque PITCH-BLACK Wall Occlusion & Vision Cone (always active during night, or keyhole peek!) ===
      if (peekingDoor) {
        const mx = peekingDoor.hingeX + Math.cos(peekingDoor.closedAngle) * (peekingDoor.length / 2);
        const my = peekingDoor.hingeY + Math.sin(peekingDoor.closedAngle) * (peekingDoor.length / 2);
        const nx = -Math.sin(peekingDoor.closedAngle);
        const ny = Math.cos(peekingDoor.closedAngle);
        const sideDot = (player.x - mx) * nx + (player.y - my) * ny;
        const outSign = sideDot >= 0 ? -1 : 1;
        const peekX = mx + nx * outSign * 24;
        const peekY = my + ny * outSign * 24;
        const peekAngle = Math.atan2(ny * outSign, nx * outSign);
        const peekCone = computeConePolygon(peekX, peekY, peekAngle, 0.34, 420, occluders, 56);

        visionCtx.globalCompositeOperation = 'source-over';
        visionCtx.clearRect(0, 0, visionCanvas.width, visionCanvas.height);
        visionCtx.fillStyle = 'rgba(0, 0, 0, 1)';
        visionCtx.fillRect(0, 0, visionCanvas.width, visionCanvas.height);

        visionCtx.globalCompositeOperation = 'destination-out';
        if (peekCone.length > 2) {
          const psx = cx + (peekX - player.x);
          const psy = cy + (peekY - player.y);
          const pg = visionCtx.createRadialGradient(psx, psy, 8, psx, psy, 420);
          pg.addColorStop(0, 'rgba(0,0,0,1)');
          pg.addColorStop(0.85, 'rgba(0,0,0,1)');
          pg.addColorStop(1, 'rgba(0,0,0,0)');
          visionCtx.fillStyle = pg;
          visionCtx.beginPath();
          visionCtx.moveTo(cx + (peekCone[0].x - player.x), cy + (peekCone[0].y - player.y));
          for (let i = 1; i < peekCone.length; i++) {
            visionCtx.lineTo(cx + (peekCone[i].x - player.x), cy + (peekCone[i].y - player.y));
          }
          visionCtx.closePath();
          visionCtx.fill();
        }
        ctx.drawImage(visionCanvas, 0, 0, viewWidth, viewHeight);
        drawKeyholeOverlay(ctx, viewWidth, viewHeight);
      } else if (darkness > 0.05) {
        const visionDist = Math.hypot(viewWidth, viewHeight) * 0.72;
        const visionOuter = computeConePolygon(
          player.x,
          player.y,
          player.angle,
          nightVisionActive ? 1.15 : 1.04,
          visionDist,
          occluders,
          88
        );
        const visionInner = computeConePolygon(
          player.x,
          player.y,
          player.angle,
          nightVisionActive ? 1.04 : 0.92,
          visionDist,
          occluders,
          88
        );
        const selfRadius = player.hidingFurn ? 95 : powerOn || nightVisionActive ? 42 : 24;
        const selfHalo = computeHaloPolygon(player.x, player.y, selfRadius, occluders, 48);

        visionCtx.globalCompositeOperation = 'source-over';
        visionCtx.clearRect(0, 0, visionCanvas.width, visionCanvas.height);
        // 100% opaque pitch black behind walls & closed doors so nothing leaks through!
        visionCtx.fillStyle = `rgba(0, 0, 0, ${Math.min(1, darkness * 1.0)})`;
        visionCtx.fillRect(0, 0, visionCanvas.width, visionCanvas.height);

        visionCtx.globalCompositeOperation = 'destination-out';

        if (!player.hidingFurn && visionOuter.length > 2) {
          visionCtx.fillStyle = 'rgba(0,0,0,0.52)';
          visionCtx.beginPath();
          visionCtx.moveTo(cx + (visionOuter[0].x - player.x), cy + (visionOuter[0].y - player.y));
          for (let i = 1; i < visionOuter.length; i++) {
            visionCtx.lineTo(cx + (visionOuter[i].x - player.x), cy + (visionOuter[i].y - player.y));
          }
          visionCtx.closePath();
          visionCtx.fill();
        }

        if (!player.hidingFurn && visionInner.length > 2) {
          const vg = visionCtx.createRadialGradient(cx, cy, 18, cx, cy, visionDist);
          vg.addColorStop(0, 'rgba(0,0,0,1)');
          vg.addColorStop(0.86, 'rgba(0,0,0,1)');
          vg.addColorStop(1, 'rgba(0,0,0,0)');
          visionCtx.fillStyle = vg;
          visionCtx.beginPath();
          visionCtx.moveTo(cx + (visionInner[0].x - player.x), cy + (visionInner[0].y - player.y));
          for (let i = 1; i < visionInner.length; i++) {
            visionCtx.lineTo(cx + (visionInner[i].x - player.x), cy + (visionInner[i].y - player.y));
          }
          visionCtx.closePath();
          visionCtx.fill();
        }

        if (selfHalo.length > 2) {
          const sg = visionCtx.createRadialGradient(cx, cy, 10, cx, cy, selfRadius);
          sg.addColorStop(0, 'rgba(0,0,0,1)');
          sg.addColorStop(0.65, 'rgba(0,0,0,0.92)');
          sg.addColorStop(1, 'rgba(0,0,0,0)');
          visionCtx.fillStyle = sg;
          visionCtx.beginPath();
          visionCtx.moveTo(cx + (selfHalo[0].x - player.x), cy + (selfHalo[0].y - player.y));
          for (let i = 1; i < selfHalo.length; i++) {
            visionCtx.lineTo(cx + (selfHalo[i].x - player.x), cy + (selfHalo[i].y - player.y));
          }
          visionCtx.closePath();
          visionCtx.fill();
        }

        ctx.drawImage(visionCanvas, 0, 0, viewWidth, viewHeight);
      }

      if (nightVisionActive) {
        drawNightVisionOverlay(ctx, viewWidth, viewHeight, elapsedSec);
      }
    };

    const frame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      lastRafTime = now;

      const isMoving =
        !player.hidingFurn &&
        !player.climbing &&
        !chatOpenRef.current &&
        (keys.has('KeyW') ||
          keys.has('KeyA') ||
          keys.has('KeyS') ||
          keys.has('KeyD') ||
          keys.has('ArrowUp') ||
          keys.has('ArrowDown') ||
          keys.has('ArrowLeft') ||
          keys.has('ArrowRight'));

      update(dt);

      const cx = viewWidth / 2;
      const cy = viewHeight / 2;
      const activeStair = findStairById(player.activeStairId);

      if (!activeStair && player.floor === 'basement') {
        ctx.fillStyle = '#1b1815';
        ctx.fillRect(0, 0, viewWidth, viewHeight);
      } else if (!activeStair && (player.floor === 'f2' || player.floor === 'attic')) {
        drawGrassAndGrid(ctx, viewWidth, viewHeight, player.x, player.y);
        ctx.fillStyle = 'rgba(20, 28, 16, 0.48)';
        ctx.fillRect(0, 0, viewWidth, viewHeight);
      } else {
        drawGrassAndGrid(ctx, viewWidth, viewHeight, player.x, player.y);
      }

      ctx.save();
      ctx.translate(cx - player.x, cy - player.y);

      const highlightedDoorId = activePrompt === 'door' ? nearestDoor?.id ?? null : null;
      const highlightedBatteryId = activePrompt === 'battery' ? nearestBattery?.id ?? null : null;
      const highlightedPlankId = activePrompt === 'plank' ? nearestPlank?.id ?? null : null;
      const highlightedKey = activePrompt === 'key' && nearestKey !== null;

      if (activeStair) {
        const t = clamp((activeStair.y + activeStair.h - player.y) / activeStair.h, 0, 1);
        const lowerData = FLOORS[activeStair.lowerFloor];
        const upperData = FLOORS[activeStair.upperFloor];
        const lowerAlpha = t <= 0.5 ? 1 : clamp(1 - (t - 0.5) * 1.45, 0.28, 1);
        const upperAlpha = t >= 0.5 ? 1 : clamp(0.28 + t * 1.45, 0.28, 1);

        drawFloorScene(
          ctx,
          activeStair.lowerFloor,
          lowerData,
          doors,
          STAIRS,
          liveTrees,
          highlightedDoorId,
          lowerAlpha,
          powerOn,
          batteries,
          highlightedBatteryId,
          elapsedSec,
          planks,
          highlightedPlankId,
          boardedWindows,
          brokenWindows,
          keyPickup,
          highlightedKey,
          atticCrateOpen
        );
        drawFloorScene(
          ctx,
          activeStair.upperFloor,
          upperData,
          doors,
          STAIRS,
          liveTrees,
          highlightedDoorId,
          upperAlpha,
          powerOn,
          batteries,
          highlightedBatteryId,
          elapsedSec,
          planks,
          highlightedPlankId,
          boardedWindows,
          brokenWindows,
          keyPickup,
          highlightedKey,
          atticCrateOpen
        );
      } else {
        drawFloorScene(
          ctx,
          player.floor,
          FLOORS[player.floor],
          doors,
          STAIRS,
          liveTrees,
          highlightedDoorId,
          1,
          powerOn,
          batteries,
          highlightedBatteryId,
          elapsedSec,
          planks,
          highlightedPlankId,
          boardedWindows,
          brokenWindows,
          keyPickup,
          highlightedKey,
          atticCrateOpen
        );
      }

      // Draw chopped tree stumps & backyard basketball court on f1
      if (player.floor === 'f1') {
        drawBasketballCourt(ctx);
        if (choppedTrees.size > 0) {
          for (const ti of choppedTrees) {
            const tr = trees[ti];
            if (tr) drawTreeStump(ctx, tr.x, tr.y, tr.trunkR);
          }
        }
      }

      // Draw world basketball
      if (basketballWorld && basketballWorld.floor === player.floor) {
        drawBasketball(ctx, basketballWorld.x, basketballWorld.y, 9);
      }

      // Draw Mysterious Van on Night 7 morning
      if (night === 7 && dayPhase === 'morning' && player.floor === VAN_POS.floor) {
        drawMysteriousVan(ctx, VAN_POS.x, VAN_POS.y, objProg.vanQuestDone, activePrompt === 'van');
      }

      // Draw Night 2 mini-breakers
      if (night === 2) {
        for (const mb of NIGHT2_MINI_BREAKERS) {
          if (player.floor === mb.floor) {
            const holdRatio =
              miniBreakerHold && miniBreakerHold.id === mb.id ? miniBreakerHold.elapsed / 3.0 : 0;
            drawMiniBreaker(
              ctx,
              mb.x,
              mb.y,
              Boolean(objProg.miniBreakers[mb.id]),
              activePrompt === 'mini_breaker' && nearestMiniBreakerId === mb.id,
              holdRatio
            );
          }
        }
      }

      // Draw Night 4 backup generator in basement
      if (night === 4 && player.floor === NIGHT4_GENERATOR_POS.floor) {
        drawGenerator(
          ctx,
          NIGHT4_GENERATOR_POS.x,
          NIGHT4_GENERATOR_POS.y,
          objProg.generatorOn,
          activePrompt === 'generator',
          objProg.fuses
        );
      }

      // Draw objective pickups on current floor
      for (const op of objectivePickups) {
        if (op.floor === player.floor) {
          drawObjectivePickup(
            ctx,
            op,
            elapsedSec,
            activePrompt === 'obj_pickup' && nearestObjPickup?.id === op.id
          );
        }
      }

      // Draw NPC Đức Cớp
      if (player.floor === ducCop.floor) {
        drawDucCopNpc(
          ctx,
          ducCop.x,
          ducCop.y,
          ducCop.angle,
          elapsedSec,
          night === 7 && dayPhase === 'night',
          ducCop.laughingShow > 0
        );
      }

      // Draw player corpses & blood pools
      for (const cp of corpses) {
        if (cp.floor === player.floor) {
          drawCorpseAndBlood(ctx, cp);
        }
      }

      // Draw auto-turrets
      for (const tur of turrets) {
        if (tur.floor === player.floor) {
          drawTurret(ctx, tur);
        }
      }

      // Draw Rick green portals
      for (const pt of portals) {
        if (pt.floor === player.floor) {
          drawGreenPortal(ctx, pt, elapsedSec);
        }
      }

      // Draw Drunken Roulette Table
      if (rouletteTable && rouletteTable.active && rouletteTable.floor === player.floor) {
        drawRouletteTable(ctx, rouletteTable, elapsedSec);
      }

      // Draw wandering morning peddler NPC & road (only during morning daylight)
      const renderMerchant = getMerchantPos(Math.max(0, MORNING_DURATION_SEC - morningLeft));
      if (dayPhase === 'morning' && player.floor === renderMerchant.floor) {
        drawMerchantRoad(ctx, MERCHANT_PATH.minX, MERCHANT_PATH.maxX, MERCHANT_PATH.y);
        drawMerchantNpc(
          ctx,
          renderMerchant.x,
          renderMerchant.y,
          elapsedSec,
          activePrompt === 'merchant',
          renderMerchant.facing,
          renderMerchant.walking
        );
      }

      // Draw wood-chopping axe pickup on porch
      if (!axePickedUp && player.floor === AXE_SPAWN_POS.floor) {
        drawAxePickup(ctx, AXE_SPAWN_POS.x, AXE_SPAWN_POS.y, elapsedSec, activePrompt === 'axe');
      }

      // Draw generic dropped items on current floor
      for (const item of droppedItems) {
        if (item.floor === player.floor) {
          drawDroppedItem(
            ctx,
            item,
            elapsedSec,
            activePrompt === 'dropped' && nearestDropped?.id === item.id
          );
        }
      }

      // Draw placed bear traps on current floor
      for (const trap of traps) {
        if (trap.floor === player.floor) {
          drawBearTrap(ctx, trap.x, trap.y, trap.armed, elapsedSec);
        }
      }

      // Draw Sewing Room bandage station on Floor 2
      const f2Visible =
        player.floor === SEWING_ROOM_BANDAGE_POS.floor ||
        (activeStair &&
          (activeStair.lowerFloor === SEWING_ROOM_BANDAGE_POS.floor ||
            activeStair.upperFloor === SEWING_ROOM_BANDAGE_POS.floor));
      if (f2Visible) {
        drawBandageStation(
          ctx,
          SEWING_ROOM_BANDAGE_POS.x,
          SEWING_ROOM_BANDAGE_POS.y,
          elapsedSec,
          activePrompt === 'bandage'
        );
      }

      // Draw blood drops on current floor
      for (const bd of bloodDrops) {
        if (bd.floor === player.floor) {
          drawBloodDrop(ctx, bd.x, bd.y, bd.r, (bd.life / bd.maxLife) * 0.85);
        }
      }

      // Draw remote multiplayer teammates on the same floor
      if (isMp) {
        for (const rp of remotePlayers.values()) {
          if (
            rp.floor === player.floor ||
            (activeStair && (rp.floor === activeStair.lowerFloor || rp.floor === activeStair.upperFloor))
          ) {
            drawRemotePlayer(ctx, rp, PLAYER_SCALE, customSkinCanvas);
          }
        }
      }

      // Draw Wolf AI + its red facing vision cone inside the scene (only during night!)
      const wolfVisibleOnFloor =
        dayPhase === 'night' &&
        (wolf.floor === player.floor ||
          (activeStair && (wolf.floor === activeStair.lowerFloor || wolf.floor === activeStair.upperFloor)));
      if (wolfVisibleOnFloor) {
        const wolfOccluders = buildLightOccluders(FLOORS[wolf.floor], doors);
        drawWolfVisionCone(
          ctx,
          wolf.x,
          wolf.y,
          wolf.angle,
          WOLF_FOV_HALF_ANGLE,
          Math.min(WOLF_SIGHT_RANGE, 290),
          wolfOccluders,
          wolf.enrageTimer > 0 || finalMinuteEnrage
        );
        const breakRatio =
          wolf.lockedDoorTarget || wolf.mode === 'breaking_entry'
            ? wolf.breakTimer / Math.max(0.1, wolf.breakDuration)
            : !isHostRef.current && isMp
            ? wolf.breakTimer
            : 0;
        drawWolf(
          ctx,
          wolf.x,
          wolf.y,
          WOLF_RADIUS,
          wolfImg,
          wolf.stunTimer > 0,
          wolf.enrageTimer > 0 || finalMinuteEnrage || night === 7,
          breakRatio,
          elapsedSec
        );
        if (wolf.freezeTimer > 0) {
          drawWolfIceOverlay(ctx, wolf.x, wolf.y, WOLF_RADIUS + 4, Math.min(1, wolf.freezeTimer / 3));
        }
      }

      // Draw extra cloned wolves (Dev Menu duplicate)
      if (dayPhase === 'night') {
        for (const ew of extraWolves) {
          if (ew.floor === player.floor) {
            drawWolf(ctx, ew.x, ew.y, WOLF_RADIUS, wolfImg, ew.stunTimer > 0, true, 0, elapsedSec);
          }
        }
      }

      // Draw thrown projectiles
      for (const pr of projectiles) {
        if (pr.floor === player.floor) {
          if (pr.kind === 'basketball') drawBasketball(ctx, pr.x, pr.y, 8);
          else if (pr.kind === 'snowball' || pr.kind === 'bell') drawExtraProjectile(ctx, pr);
          else drawProjectile(ctx, pr);
        }
      }

      // Draw gunshot tracers
      for (const tr of tracers) {
        if (tr.floor === player.floor) drawGunTracer(ctx, tr);
      }

      ctx.restore();

      const sway = isMoving ? Math.sin(player.walkPhase) * 2.6 * PLAYER_SCALE : 0;
      drawLightingAndVision(sway);

      // Morning warm sunlight / Dawn golden tint
      if (dayPhase === 'morning' || gameOverState === 'win') {
        ctx.fillStyle = `rgba(255, 224, 150, ${(1 - darkness) * 0.14})`;
        ctx.fillRect(0, 0, viewWidth, viewHeight);
      }

      // Weather rain / snow / thunderstorm lightning flash overlay
      drawWeatherOverlay(ctx, viewWidth, viewHeight, weatherRef.current, elapsedSec, lightningFlash);

      // Sound ripples
      if (ripples.length > 0) {
        ctx.save();
        ctx.translate(cx - player.x, cy - player.y);
        for (const rp of ripples) {
          ctx.strokeStyle = `rgba(255, 240, 185, ${rp.alpha})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Keep teammate overhead names & HP bars crisp above darkness mask if nearby & visible on same floor
      if (isMp) {
        const nameOcc = buildLightOccluders(FLOORS[player.floor], doors);
        ctx.save();
        ctx.translate(cx - player.x, cy - player.y);
        for (const rp of remotePlayers.values()) {
          if (rp.hiding || rp.invisible || rp.floor !== player.floor) continue;
          if (Math.hypot(rp.x - player.x, rp.y - player.y) > 560) continue;
          if (darkness > 0.25 && !hasLineOfSight(player.x, player.y, rp.x, rp.y, nameOcc)) continue;
          drawPlayerNameTag(
            ctx,
            rp.x,
            rp.y,
            rp.username,
            false,
            !rp.alive,
            rp.bleeding ? rp.bleedTimer ?? BLEED_DURATION_SEC : 0,
            rp.hp ?? 100,
            rp.maxHp ?? 100
          );
        }
        ctx.restore();
      }

      // Dev Menu Locate Wolf indicator (ONLY visible to phongfemboi when toggled ON)
      if (devRef.current.locateWolf && dayPhase === 'night') {
        drawDevWolfLine(
          ctx,
          cx,
          cy,
          player.x,
          player.y,
          player.floor,
          wolf.x,
          wolf.y,
          wolf.floor,
          getFloorStatusLabel(wolf.floor)
        );
      }

      // Draw local player + username tag + HP bar on top of vision mask
      drawPlayer(isMoving);
      if (!player.hidingFurn) {
        drawPlayerNameTag(
          ctx,
          cx,
          cy,
          usernameRef.current || 'Bạn',
          true,
          !player.alive,
          player.bleeding ? player.bleedTimer : 0,
          player.hp,
          player.maxHp
        );
      }

      // Draw crisp interaction prompt above vision mask
      ctx.save();
      ctx.translate(cx - player.x, cy - player.y);
      if (player.hidingFurn) {
        drawHidingPrompt(ctx, player.hidingFurn, true);
      } else if (activePrompt === 'basketball' && basketballWorld) {
        drawSimpleWorldPrompt(ctx, basketballWorld.x, basketballWorld.y - 24, 'E · Nhặt bóng rổ', '#fed7aa', 'rgba(249,115,22,0.9)');
      } else if (activePrompt === 'radio') {
        const ready = (night === 3 && objProg.cassettes >= 3) || (night === 6 && objProg.radioParts >= 3);
        const rLabel =
          radioHold > 0
            ? `Đang phát radio ${Math.round((radioHold / 30) * 100)}%`
            : ready
            ? 'Giữ E (30s) · Phát radio tầng hầm (Ồn 10)'
            : night === 3
            ? `Cần 3 băng cassette (${objProg.cassettes}/3)`
            : 'Cần linh kiện radio!';
        drawSimpleWorldPrompt(ctx, BASEMENT_RADIO_POS.x, BASEMENT_RADIO_POS.y - 28, rLabel, '#ddd6fe', 'rgba(167,139,250,0.92)');
      } else if (activePrompt === 'merchant' && dayPhase === 'morning') {
        drawMerchantPrompt(ctx, renderMerchant.x, renderMerchant.y);
      } else if (activePrompt === 'axe') {
        drawAxePrompt(ctx, AXE_SPAWN_POS.x, AXE_SPAWN_POS.y);
      } else if (activePrompt === 'tree' && nearestTreeIdx !== -1) {
        drawChopTreePrompt(
          ctx,
          trees[nearestTreeIdx],
          treeChopHits.get(nearestTreeIdx) ?? 0,
          TREE_CHOP_HITS
        );
      } else if (activePrompt === 'bandage') {
        drawBandagePrompt(ctx, SEWING_ROOM_BANDAGE_POS.x, SEWING_ROOM_BANDAGE_POS.y, player.bleeding);
      } else if (activePrompt === 'breaker' && breakerFurn) {
        if (!powerOn && breakerRepairHold > 0) {
          drawBreakerProgressPrompt(ctx, breakerFurn.x, breakerFurn.y, breakerRepairHold / BREAKER_REPAIR_SEC);
        } else {
          drawBreakerPrompt(ctx, breakerFurn.x, breakerFurn.y, powerOn);
        }
      } else if (activePrompt === 'gun_crate' && gunCrateFurn) {
        drawGunCratePrompt(ctx, gunCrateFurn.x, gunCrateFurn.y, atticCrateOpen, hasKeyInInventory());
      } else if (activePrompt === 'key' && nearestKey) {
        drawKeyPrompt(ctx, nearestKey);
      } else if (activePrompt === 'battery' && nearestBattery) {
        drawBatteryPrompt(ctx, nearestBattery);
      } else if (activePrompt === 'plank' && nearestPlank) {
        drawPlankPrompt(ctx, nearestPlank);
      } else if (activePrompt === 'dropped' && nearestDropped) {
        drawDroppedItemPrompt(ctx, nearestDropped);
      } else if (qBoardHold?.targetType === 'door') {
        drawDoorPrompt(ctx, qBoardHold.door, {
          kind: 'board',
          ratio: qBoardHold.elapsed / BOARD_HOLD_SEC,
        });
      } else if (qBoardHold?.targetType === 'window') {
        drawWindowPrompt(
          ctx,
          qBoardHold.winInfo.win,
          qBoardHold.winInfo.isBoarded,
          qBoardHold.elapsed / BOARD_HOLD_SEC,
          qBoardHold.winInfo.isBroken
        );
      } else if (activePrompt === 'door' && nearestDoor) {
        const gentleHold =
          eDoorHold && eDoorHold.door.id === nearestDoor.id && !eDoorHold.triggered
            ? { kind: 'gentle' as const, ratio: eDoorHold.elapsed / GENTLE_DOOR_HOLD_SEC }
            : null;
        drawDoorPrompt(ctx, nearestDoor, gentleHold);
      } else if (activePrompt === 'window' && nearestWindow) {
        drawWindowPrompt(
          ctx,
          nearestWindow.win,
          nearestWindow.isBoarded,
          0,
          nearestWindow.isBroken
        );
      } else if (activePrompt === 'hide' && nearestHiding) {
        drawHidingPrompt(ctx, nearestHiding, false);
      } else if (
        weatherRef.current === 'snow' &&
        isPlayerOutsideF1(player.floor, player.x, player.y) &&
        player.alive
      ) {
        const label =
          snowballHoldElapsed > 0
            ? `Đang nặn tuyết ${Math.round((snowballHoldElapsed / SNOWBALL_CRAFT_SEC) * 100)}%`
            : 'Giữ E · Nặn bóng tuyết';
        drawSimpleWorldPrompt(ctx, player.x, player.y - 36, label, '#e0f2fe', 'rgba(186,230,253,0.85)');
      }
      ctx.restore();

      // Render live 5-camera CCTV monitor when open
      if (camStateRef.current.open && camCanvasRef.current) {
        const cEl = camCanvasRef.current;
        const cCtx = cEl.getContext('2d');
        const cam = CAMERAS[camStateRef.current.idx] ?? CAMERAS[0];
        if (cCtx && cam) {
          const cw = cEl.width;
          const ch = cEl.height;
          cCtx.fillStyle = '#090d10';
          cCtx.fillRect(0, 0, cw, ch);
          cCtx.save();
          cCtx.translate(cw / 2, ch / 2);
          cCtx.scale(0.62, 0.62);
          cCtx.translate(-cam.x, -cam.y);
          drawFloorScene(
            cCtx,
            cam.floor,
            FLOORS[cam.floor],
            doors,
            STAIRS,
            liveTrees,
            null,
            1,
            powerOn,
            batteries,
            null,
            elapsedSec,
            planks,
            null,
            boardedWindows,
            brokenWindows,
            keyPickup,
            false,
            atticCrateOpen
          );
          if (isMp) {
            for (const rp of remotePlayers.values()) {
              if (rp.floor === cam.floor && !rp.hiding) {
                drawRemotePlayer(cCtx, rp, PLAYER_SCALE, customSkinCanvas);
              }
            }
          }
          if (dayPhase === 'night' && wolf.floor === cam.floor) {
            drawWolf(
              cCtx,
              wolf.x,
              wolf.y,
              WOLF_RADIUS,
              wolfImg,
              wolf.stunTimer > 0,
              wolf.enrageTimer > 0 || finalMinuteEnrage,
              0,
              elapsedSec
            );
          }
          cCtx.restore();

          // Subtle monochrome CCTV tint + scanlines
          cCtx.fillStyle = 'rgba(16, 185, 129, 0.08)';
          cCtx.fillRect(0, 0, cw, ch);
          cCtx.fillStyle = 'rgba(0, 0, 0, 0.18)';
          for (let sy = 0; sy < ch; sy += 4) {
            cCtx.fillRect(0, sy, cw, 1);
          }
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    // Multiplayer WebSocket event handlers inside GameSession
    const unsubMp = isMp
      ? mpClient.subscribe((msg) => {
          if (msg.type === 'player:state') {
            if (msg.player.id === user.uid) return;
            remotePlayers.set(msg.player.id, msg.player);
            syncPlayerStatusesHud(true);
          } else if (msg.type === 'player:left') {
            remotePlayers.delete(msg.playerId);
            syncPlayerStatusesHud(true);
          } else if (msg.type === 'chat:msg') {
            pushChat(msg.sender, msg.text, Boolean(msg.isWolf));
          } else if (msg.type === 'door:update') {
            const d = doorById.get(msg.doorId);
            if (d) {
              d.isOpen = msg.isOpen;
              d.isLocked = msg.isLocked;
              d.isBoarded = msg.isBoarded;
              d.isBroken = msg.isBroken;
              d.targetAngle = msg.isOpen ? d.openAngle : d.closedAngle;
              if (msg.isBroken) d.angle = d.openAngle;
            }
          } else if (msg.type === 'window:update') {
            if (msg.isBroken) {
              brokenWindows.add(msg.winKey);
              boardedWindows.delete(msg.winKey);
            } else if (msg.isBoarded) {
              boardedWindows.add(msg.winKey);
            } else {
              boardedWindows.delete(msg.winKey);
            }
          } else if (msg.type === 'power:update') {
            if (powerOn !== msg.powerOn) {
              powerOn = msg.powerOn;
              playBreakerSound(powerOn);
              showToast(powerOn ? 'Điện đã bật lại!' : 'Cầu dao đã bị tắt!');
            }
          } else if (msg.type === 'item:removed') {
            if (msg.kind === 'battery') {
              const i = batteries.findIndex((b) => b.id === msg.itemId);
              if (i !== -1) batteries.splice(i, 1);
            } else if (msg.kind === 'plank') {
              const i = planks.findIndex((p) => p.id === msg.itemId);
              if (i !== -1) planks.splice(i, 1);
            } else if (msg.kind === 'key') {
              if (keyPickup && keyPickup.id === msg.itemId) keyPickup = null;
            } else if (msg.kind === 'dropped') {
              const i = droppedItems.findIndex((d) => d.id === msg.itemId);
              if (i !== -1) droppedItems.splice(i, 1);
            }
          } else if (msg.type === 'item:added') {
            if (msg.kind === 'battery') {
              if (!batteries.some((b) => b.id === msg.item.id)) {
                batteries.push({ ...msg.item });
              }
            } else if (msg.kind === 'plank') {
              if (!planks.some((p) => p.id === msg.item.id)) {
                planks.push({ ...msg.item });
              }
            } else if (msg.kind === 'key') {
              if (!keyPickup) keyPickup = { ...msg.item };
            } else if (msg.kind === 'dropped') {
              if (!droppedItems.some((d) => d.id === msg.item.id)) {
                droppedItems.push({ ...msg.item });
              }
            }
          } else if (msg.type === 'crate:opened') {
            atticCrateOpen = true;
            playUnlockSound();
            showToast(`${msg.openedBy} đã mở thùng súng trên tầng gác!`);
          } else if (msg.type === 'gun:fired') {
            tracers.push({
              x1: msg.x1,
              y1: msg.y1,
              x2: msg.x2,
              y2: msg.y2,
              floor: msg.floor,
              life: 0.22,
              maxLife: 0.22,
            });
            if (msg.shooterName !== usernameRef.current) {
              playGunshotSound();
            }
            if (msg.hitWolf) {
              wolf.stunTimer = GUN_STUN_SEC;
              wolf.enrageTimer = 0;
              wolf.lockedDoorTarget = null;
              playStunSound();
              ripples.push({ x: wolf.x, y: wolf.y, r: 8, maxR: 120, alpha: 0.95 });
              showToast(`${msg.shooterName} bắn trúng sói! Choáng ${GUN_STUN_SEC} giây!`);
            } else if (msg.hitPlayerId === user.uid) {
              player.bleeding = true;
              player.bleedTimer = BLEED_DURATION_SEC;
              lastReportedBleedHud = BLEED_DURATION_SEC;
              setBleedSecHud(BLEED_DURATION_SEC);
              playWolfAlertSound();
              for (let k = 0; k < 8; k++) {
                const ang = Math.random() * Math.PI * 2;
                const d = 4 + Math.random() * 18;
                bloodDrops.push({
                  x: player.x + Math.cos(ang) * d,
                  y: player.y + Math.sin(ang) * d,
                  floor: player.floor,
                  r: 2.6 + Math.random() * 2.8,
                  life: 6,
                  maxLife: 6,
                });
              }
              showToast('Bạn bị bắn! Chảy máu liên tục — lên phòng may vá (Tầng 2) lấy băng gạc!');
              sendLocalPlayerStateNow();
              syncPlayerStatusesHud(true);
            } else if (msg.hitPlayerName) {
              showToast(`${msg.shooterName} đã bắn trúng ${msg.hitPlayerName}!`);
            }
          } else if (msg.type === 'wolf:state') {
            lastReceivedWolfStateAt = Date.now();
            if (!isHostRef.current) {
              remoteWolfTarget = msg.wolf;
            }
          } else if (msg.type === 'wolf:hit_by_throw') {
            wolf.stunTimer = WOLF_STUN_SEC;
            wolf.enrageTimer = 0;
            wolf.lockedDoorTarget = null;
            playStunSound();
            ripples.push({ x: wolf.x, y: wolf.y, r: 6, maxR: 88, alpha: 0.9 });
          } else if (msg.type === 'wolf:lured') {
            if (isHostRef.current) lureWolfTo(msg.floor, msg.x, msg.y, 8.5, false);
          } else if (msg.type === 'tree:chopped') {
            choppedTrees.add(msg.treeIdx);
            rebuildLiveTrees();
          } else if (msg.type === 'trap:placed') {
            if (!traps.some((t) => t.id === msg.trap.id)) {
              traps.push({ ...msg.trap });
            }
          } else if (msg.type === 'trap:triggered') {
            const tr = traps.find((t) => t.id === msg.trapId);
            if (tr && tr.armed) {
              tr.armed = false;
              wolf.stunTimer = Math.max(wolf.stunTimer, BEAR_TRAP_STUN_SEC);
              wolf.slowTimer = BEAR_TRAP_SLOW_SEC;
              wolf.enrageTimer = 0;
              wolf.lockedDoorTarget = null;
              playBearTrapSound();
              ripples.push({ x: tr.x, y: tr.y, r: 8, maxR: 130, alpha: 0.9 });
              showToast(`Sói giẫm bẫy gấu! Choáng ${BEAR_TRAP_STUN_SEC}s & chậm 40% trong ${BEAR_TRAP_SLOW_SEC}s!`);
            }
          } else if (msg.type === 'bell:rang') {
            playBellSound();
            ripples.push({ x: msg.x, y: msg.y, r: 10, maxR: 260, alpha: 0.85 });
            if (isHostRef.current) lureWolfTo(msg.floor, msg.x, msg.y, 10, false);
            showToast(`${msg.by} vừa rung chuông dụ sói!`);
          } else if (msg.type === 'lightning:struck') {
            lightningFlash = 0.95;
            playThunderSound();
            if (msg.targetType === 'wolf') {
              showToast('SÉT ĐÁNH TRÚNG CON SÓI!');
            } else if (msg.targetType === 'player' && msg.targetId === user.uid) {
              player.alive = false;
              player.bleeding = false;
              setLocalCaught(true);
              showToast('BẠN ĐÃ BỊ SÉT ĐÁNH CHẾT NGAY LẬP TỨC!');
              sendLocalPlayerStateNow();
            } else if (msg.targetType === 'player') {
              showToast('Một người chơi ngoài trời vừa bị sét đánh!');
            }
          } else if (msg.type === 'dev:wolf_frozen') {
            devRef.current.freezeWolf = msg.frozen;
            setDevFreezeWolf(msg.frozen);
            showToast(msg.frozen ? 'Con sói đã bị đóng băng!' : 'Con sói đã tiếp tục di chuyển!');
          } else if (msg.type === 'dev:clock_paused') {
            devRef.current.clockPaused = msg.paused;
            setDevClockPaused(msg.paused);
          } else if (msg.type === 'dev:phase_skip') {
            if (msg.target === 'night') startNightPhaseNow(true);
            else if (msg.target === 'advance60') {
              nightElapsed = Math.min(NIGHT_DURATION_SEC, nightElapsed + 60);
            }
          } else if (msg.type === 'dev:bring') {
            if (msg.targetId === user.uid) {
              player.floor = msg.floor;
              player.x = msg.x;
              player.y = msg.y;
              player.hidingFurn = null;
              player.climbing = null;
              showToast('Bạn đã được dịch chuyển bởi Dev!');
            }
          } else if (msg.type === 'dev:force_whistle') {
            if (msg.targetId === user.uid) {
              playWhistleSound();
              emitNoise(10, player.x, player.y, 230, true);
              showToast('Bạn vừa bị ép huýt sáo! (Ồn 10)');
            }
          } else if (msg.type === 'dev:wolf_speed') {
            devRef.current.wolfSpeedMult = msg.mult;
            setDevWolfSpeed(msg.mult);
          } else if (msg.type === 'dev:wolf_duplicate') {
            extraWolves.push({
              id: `wclone_${Date.now()}_${Math.random()}`,
              x: wolf.x + 28,
              y: wolf.y + 18,
              angle: wolf.angle,
              floor: wolf.floor,
              stunTimer: 0,
              slowTimer: 0,
              enrageTimer: 999,
              moving: false,
            });
            showToast('Một con sói nhân bản vừa xuất hiện!');
          } else if (msg.type === 'dev:weather') {
            weatherRef.current = msg.weather;
            setWeather(msg.weather);
            showToast(`Thời tiết đã đổi: ${msg.weather}`);
          } else if (msg.type === 'subtitle:event') {
            triggerEventSubtitle(msg.text, 3.0, false);
          } else if (msg.type === 'game:outcome') {
            gameOverState = msg.outcome;
            setGameResult(msg.outcome);
            if (msg.outcome === 'win') playWinSound();
            else playWolfAlertSound();
          } else if (msg.type === 'host:changed') {
            const wasHost = isHostRef.current;
            const nowHost = msg.hostId === user.uid;
            isHostRef.current = nowHost;
            if (!wasHost && nowHost && remoteWolfTarget) {
              const validModes = new Set([
                'prowl_outside',
                'approach_breach',
                'breaking_entry',
                'climbing_window',
                'patrol',
                'investigate',
                'chase',
              ]);
              if (validModes.has(remoteWolfTarget.mode)) {
                wolf.mode = remoteWolfTarget.mode as typeof wolf.mode;
              }
              if (typeof remoteWolfTarget.prowlTimer === 'number') {
                wolf.prowlTimer = remoteWolfTarget.prowlTimer;
              }
              wolf.slowTimer = remoteWolfTarget.slowTimer ?? 0;
              wolf.stuckTimer = 0;
              wolf.stuckCheckX = wolf.x;
              wolf.stuckCheckY = wolf.y;
            }
          }
        })
      : () => {};

    // Background-tab host backup tick & non-host stale-wolf failover watchdog
    const wolfFallbackInterval = window.setInterval(() => {
      if (!isMp || gameOverState !== 'playing') return;
      const nowPerf = performance.now();
      if (isHostRef.current) {
        if (nowPerf - lastRafTime > 220) {
          elapsedSec += 0.2;
          updateWolf(0.2);
          const breakRatio =
            wolf.lockedDoorTarget || wolf.mode === 'breaking_entry'
              ? wolf.breakTimer / Math.max(0.1, wolf.breakDuration)
              : 0;
          mpClient.send({
            type: 'wolf:sync',
            x: wolf.x,
            y: wolf.y,
            angle: wolf.angle,
            floor: wolf.floor,
            mode: wolf.mode,
            prowlTimer: wolf.prowlTimer,
            stunTimer: wolf.stunTimer,
            enrageTimer: wolf.enrageTimer,
            slowTimer: wolf.slowTimer,
            breakRatio,
            moving: wolf.moving,
          });
        }
      } else if (
        document.visibilityState === 'visible' &&
        Date.now() - lastReceivedWolfStateAt > 2000
      ) {
        lastReceivedWolfStateAt = Date.now();
        mpClient.send({ type: 'wolf:claim_host' });
      }
    }, 200);

    resize();
    syncPlayerStatusesHud(true);
    window.addEventListener('resize', resize);
    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearInterval(wolfFallbackInterval);
      unsubMp();
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
    };
  }, [isMp, mpInit, user.uid, nightCfg.label, nightCfg.prowlSec, nightCfg.wolfSpeedMult, isDevAccount]);

  const noiseStatus = getNoiseStatus(noiseBars);
  const batteryColor = getBatteryColor(batteryPct);
  const elapsedNight = NIGHT_DURATION_SEC - timeLeftSec;

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (chatInput.trim()) {
      actionsRef.current.sendChat(chatInput);
    }
    setChatInput('');
    setChatOpen(false);
    chatInputRef.current?.blur();
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden select-none bg-[#050709]">
      <canvas
        ref={canvasRef}
        className={`block h-full w-full cursor-crosshair transition-[filter] duration-300 ${
          drunkHud && dayPhaseHud === 'night' ? 'blur-[3px]' : ''
        }`}
        aria-label="2D top-down survival house canvas"
      />

      {/* Top-left: Morning/Night Phase + Night X/7 + Weather + Money + Player Floor Status */}
      <div className="pointer-events-none fixed top-4 left-4 z-20 flex flex-col items-start gap-2">
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-white/15 bg-zinc-950/82 px-3 py-1.5 shadow-lg backdrop-blur-sm">
          <span
            className={`text-xs font-extrabold tracking-wider ${
              dayPhaseHud === 'morning' ? 'text-amber-300' : enrageFinalMinHud ? 'animate-pulse text-red-400' : 'text-amber-200'
            }`}
          >
            {dayPhaseHud === 'morning' ? 'BUỔI SÁNG' : formatNightClock(elapsedNight)}
          </span>
          <span className="h-3 w-px bg-white/15" />
          <span className="font-mono text-[11px] font-bold text-zinc-200">
            {dayPhaseHud === 'morning'
              ? formatTimeRemaining(morningLeftHud)
              : formatTimeRemaining(timeLeftSec)}
          </span>
          <span className="h-3 w-px bg-white/15" />
          <span className="text-[10px] font-extrabold tracking-wider text-sky-300 uppercase">
            {nightCfg.label}/7
          </span>
          <span className="h-3 w-px bg-white/15" />
          <span className="text-[10px] font-bold" style={{ color: weatherMeta.color }}>
            {weatherMeta.label}
          </span>
          <span className="h-3 w-px bg-white/15" />
          <span className="font-mono text-[11px] font-black text-emerald-300">
            {devInfiniteMoney && isDevAccount ? '$∞' : `$${money.toLocaleString('en-US')}`}
          </span>
          {roomCode && (
            <>
              <span className="h-3 w-px bg-white/15" />
              <span className="flex items-center gap-1 font-mono text-[10px] font-bold tracking-wider text-emerald-300">
                <Radio className="h-3 w-3" />
                {roomCode}
              </span>
            </>
          )}
        </div>

        {/* Quick-access Shop button during morning */}
        {dayPhaseHud === 'morning' && gameResult === 'playing' && (
          <button
            type="button"
            onClick={() => setShopOpen(true)}
            className="pointer-events-auto flex cursor-pointer items-center gap-1.5 rounded-md border border-amber-300/55 bg-amber-500/20 px-2.5 py-1 text-[11px] font-extrabold text-amber-200 shadow-lg backdrop-blur-sm transition hover:bg-amber-500/35"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Mở Cửa hàng buổi sáng
          </button>
        )}

        {/* Radar widget (owned or Dev locateWolf) */}
        {(ownedRadar || (isDevAccount && devLocateWolf)) && radarInfo && dayPhaseHud === 'night' && (
          <div className="flex items-center gap-2 rounded-md border border-emerald-400/45 bg-zinc-950/86 px-2.5 py-1.5 text-[11px] font-bold text-emerald-200 shadow-lg backdrop-blur-sm">
            <RadarIcon className="h-4 w-4 animate-pulse text-emerald-400" />
            <span>
              Sói: <strong>{getFloorStatusLabel(radarInfo.floor)}</strong> · {radarInfo.distM}m
            </span>
            <span
              className="inline-block font-mono text-sm leading-none text-red-400"
              style={{ transform: `rotate(${radarInfo.angle}rad)` }}
            >
              ➜
            </span>
          </div>
        )}

        {/* Player Floor Status list */}
        <div className="min-w-[168px] rounded-md border border-white/12 bg-zinc-950/76 px-2.5 py-2 shadow-lg backdrop-blur-sm">
          <div className="mb-1 flex items-center justify-between text-[9.5px] font-bold tracking-wider text-zinc-400 uppercase">
            <span>Trạng thái tầng</span>
          </div>
          <div className="flex flex-col gap-1">
            {playerStatuses.map((ps) => (
              <div
                key={ps.id}
                className="flex items-center justify-between gap-3 text-[11px] leading-tight"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      !ps.alive
                        ? 'bg-red-500'
                        : ps.bleeding
                        ? 'animate-pulse bg-red-400'
                        : ps.hiding
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                    }`}
                  />
                  <span
                    className={`max-w-[96px] truncate font-semibold ${
                      ps.isSelf ? 'text-amber-200' : 'text-zinc-200'
                    } ${!ps.alive ? 'line-through opacity-60' : ''}`}
                  >
                    {ps.username}
                  </span>
                </span>
                <span
                  className={`shrink-0 font-mono text-[10px] font-bold ${
                    !ps.alive
                      ? 'text-red-400'
                      : ps.bleeding
                      ? 'text-red-400'
                      : 'text-zinc-300'
                  }`}
                >
                  {!ps.alive
                    ? 'Đã chết'
                    : ps.bleeding
                    ? `${Math.ceil(ps.bleedTimer ?? BLEED_DURATION_SEC)}s`
                    : getFloorStatusLabel(ps.floor)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top-right: Objectives panel + Camera / Skill Tree / Account / Lobby / Logout */}
      <div className="fixed top-4 right-4 z-20 flex flex-col items-end gap-2">
        <div className="flex items-center gap-2 rounded-md border border-white/15 bg-zinc-950/80 px-2.5 py-1.5 text-[11px] shadow-lg backdrop-blur-sm">
          {ownedCamera && (
            <button
              type="button"
              onClick={() => setCameraOpen((v) => !v)}
              className="flex cursor-pointer items-center gap-1 rounded border border-emerald-400/45 bg-emerald-950/70 px-2 py-0.5 text-[10px] font-bold text-emerald-200 transition hover:bg-emerald-900/80"
            >
              <CameraIcon className="h-3 w-3" />
              CAM [C]
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSkillTree}
            className="flex cursor-pointer items-center gap-1 rounded border border-amber-400/45 bg-amber-950/70 px-2 py-0.5 text-[10px] font-bold text-amber-200 transition hover:bg-amber-900/80"
          >
            <Sparkles className="h-3 w-3" />
            Skill
          </button>
          <UserIcon className="h-3.5 w-3.5 text-amber-300" />
          <span className="max-w-[110px] truncate font-bold text-zinc-100">{profile.username}</span>
          <span className="h-3 w-px bg-white/15" />
          <span className="font-mono text-[10px] text-zinc-400">
            {profile.wins}W·{profile.losses}L
          </span>
          <button
            type="button"
            onClick={onBackToLobby}
            title="Về sảnh chờ"
            className="ml-0.5 flex cursor-pointer items-center gap-1 rounded border border-white/15 bg-zinc-900/90 px-2 py-0.5 text-[10px] font-bold text-zinc-300 transition hover:border-amber-300/50 hover:text-amber-200"
          >
            <Home className="h-3 w-3" />
            Sảnh
          </button>
          <button
            type="button"
            onClick={onLogout}
            title="Đăng xuất"
            className="flex cursor-pointer items-center gap-1 rounded border border-white/15 bg-zinc-900/90 px-2 py-0.5 text-[10px] font-bold text-zinc-300 transition hover:border-red-400/50 hover:text-red-300"
          >
            <LogOut className="h-3 w-3" />
            Thoát
          </button>
        </div>

        {/* Per-Night Objectives Panel */}
        <div className="pointer-events-none w-[238px] rounded-md border border-amber-300/30 bg-zinc-950/80 px-3 py-2 shadow-lg backdrop-blur-sm">
          <div className="mb-1 text-[9.5px] font-black tracking-wider text-amber-300 uppercase">
            Nhiệm vụ Đêm {night}
          </div>
          <div className="flex flex-col gap-1">
            {getObjectiveLines(night, objectiveProgHud).map((line, idx) => (
              <div
                key={`${line.label}_${idx}`}
                className={`flex items-start justify-between gap-2 text-[10.5px] leading-tight ${
                  line.done ? 'text-emerald-300 line-through opacity-80' : 'text-zinc-200'
                }`}
              >
                <span className="flex items-start gap-1.5">
                  <span className="mt-0.5 font-mono text-[10px]">{line.done ? '✓' : '○'}</span>
                  <span>{line.label}</span>
                </span>
                {line.progress && (
                  <span className="shrink-0 font-mono text-[9.5px] font-bold text-amber-200">
                    {line.progress}
                  </span>
                )}
              </div>
            ))}
          </div>
          {(objectiveProgHud.hasNails || objectiveProgHud.hasHammer) && (
            <div className="mt-1.5 flex items-center gap-2 border-t border-white/10 pt-1 text-[10px] font-bold text-sky-300">
              {objectiveProgHud.hasNails && <span>🔩 Hộp đinh</span>}
              {objectiveProgHud.hasHammer && <span>🔨 Búa</span>}
            </div>
          )}
        </div>
      </div>

      {/* Transient toast */}
      {toast && (
        <div className="pointer-events-none fixed top-5 left-1/2 z-30 -translate-x-1/2 rounded-md border border-amber-200/35 bg-zinc-950/88 px-4 py-1.5 text-xs font-semibold tracking-wide text-amber-100 shadow-lg backdrop-blur-sm">
          {toast}
        </div>
      )}

      {/* Status pills below toast */}
      <div className="pointer-events-none fixed top-14 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1.5">
        {night === 7 && dayPhaseHud === 'night' && gameResult === 'playing' && (
          <div className="w-[260px] rounded-md border border-red-500/75 bg-zinc-950/92 px-3 py-1.5 shadow-xl">
            <div className="mb-1 flex items-center justify-between text-[10px] font-black tracking-wider text-red-300 uppercase">
              <span>BOSS SÓI ĐÊM 7</span>
              <span>
                {bossHpHud}/{WOLF_BOSS_MAX_HP}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded bg-zinc-800">
              <div
                className="h-full bg-gradient-to-r from-red-600 to-amber-500 transition-all duration-150"
                style={{ width: `${Math.max(0, (bossHpHud / WOLF_BOSS_MAX_HP) * 100)}%` }}
              />
            </div>
          </div>
        )}
        {enrageFinalMinHud && dayPhaseHud === 'night' && gameResult === 'playing' && night !== 7 && (
          <div className="animate-pulse rounded-md border border-red-500/75 bg-red-950/90 px-4 py-1 text-xs font-black tracking-wider text-red-200 uppercase shadow-lg">
            1 PHÚT CUỐI — SÓI NỔI ĐIÊN (+30% TỐC ĐỘ)
          </div>
        )}
        {frozenHud && gameResult === 'playing' && (
          <div className="animate-pulse rounded-md border border-sky-300/80 bg-sky-950/92 px-4 py-1.5 text-xs font-black text-sky-100 shadow-lg">
            BỊ ĐÓNG BĂNG! Spam [Space] để phá ({freezeBreakCount}/6)
          </div>
        )}
        {telekinesisWarning && gameResult === 'playing' && (
          <div className="animate-pulse rounded-md border border-red-400/80 bg-red-950/90 px-3.5 py-0.5 text-[11px] font-black text-red-200 shadow-lg">
            Cảm nhận nguy hiểm: Sói đang rất gần!
          </div>
        )}
        {speedForceHud > 0 && gameResult === 'playing' && (
          <div className="rounded-md border border-yellow-300/80 bg-yellow-950/90 px-3.5 py-0.5 text-[11px] font-black text-yellow-200 shadow-lg">
            SPEED FORCE: {speedForceHud}s (Xuyên tường + iFrame)
          </div>
        )}
        {trapSlowHud && gameResult === 'playing' && (
          <div className="rounded-md border border-orange-400/75 bg-orange-950/90 px-3 py-0.5 text-[10.5px] font-bold text-orange-200 shadow">
            Dính bẫy gấu (-50% tốc độ — cần Medkit)
          </div>
        )}
        {fallSlowHud > 0 && gameResult === 'playing' && (
          <div className="rounded-md border border-amber-400/75 bg-amber-950/90 px-3 py-0.5 text-[10.5px] font-bold text-amber-200 shadow">
            Rơi tầng 2: chậm 40% ({fallSlowHud}s)
          </div>
        )}
        {drunkHud && dayPhaseHud === 'night' && gameResult === 'playing' && (
          <div className="rounded-md border border-purple-400/75 bg-purple-950/90 px-3 py-0.5 text-[10.5px] font-bold text-purple-200 shadow">
            Đang say rượu (mờ màn hình đến hết đêm)
          </div>
        )}
        {hideLeftHud > 0 && gameResult === 'playing' && (
          <div
            className={`rounded-md border px-3.5 py-1 text-xs font-extrabold tracking-wide shadow-lg backdrop-blur-sm ${
              hideLeftHud <= 5
                ? 'animate-pulse border-red-400/80 bg-red-950/90 text-red-100'
                : 'border-amber-300/60 bg-zinc-950/88 text-amber-100'
            }`}
          >
            Đang trốn: {hideLeftHud}s / {MAX_HIDE_SEC}s
          </div>
        )}
        {slipSecHud > 0 && gameResult === 'playing' && (
          <div className="rounded-md border border-sky-400/75 bg-sky-950/90 px-3.5 py-1 text-xs font-extrabold text-sky-100 shadow-lg">
            Trượt ngã — đứng dậy sau {slipSecHud}s
          </div>
        )}
        {speedBuffHud > 0 && gameResult === 'playing' && (
          <div className="rounded-md border border-cyan-400/70 bg-cyan-950/85 px-3 py-0.5 text-[11px] font-bold text-cyan-200 shadow">
            Tốc độ +30% ({speedBuffHud}s)
          </div>
        )}
      </div>

      {/* Red bleeding screen edge vignette + warning banner */}
      {bleedSecHud > 0 && gameResult === 'playing' && (
        <>
          <div className="pointer-events-none fixed inset-0 z-10 animate-pulse shadow-[inset_0_0_110px_rgba(220,38,38,0.65)]" />
          <div className="pointer-events-none fixed top-28 left-1/2 z-20 -translate-x-1/2 rounded-md border border-red-400/75 bg-red-950/90 px-4 py-1.5 text-xs font-extrabold tracking-wide text-red-100 shadow-lg backdrop-blur-sm">
            ĐANG CHẢY MÁU: {bleedSecHud}s — Lấy băng gạc ở Phòng May Vá (Tầng 2)!
          </div>
        </>
      )}

      {/* Spectator banner when local player is caught or bled out while teammates still survive */}
      {localCaught && gameResult === 'playing' && (
        <div className="pointer-events-none fixed top-28 left-1/2 z-20 -translate-x-1/2 rounded-md border border-red-400/55 bg-red-950/85 px-4 py-1.5 text-xs font-bold tracking-wide text-red-100 shadow-lg backdrop-blur-sm">
          {deadByBleed
            ? 'Bạn đã mất máu quá nhiều và chết — đang chờ đồng đội...'
            : 'Bạn đã bị sói bắt / sét đánh — đang chờ đồng đội...'}
        </div>
      )}

      {/* Bottom-left: Chat Box (30% larger, still clear of centered inventory bar) */}
      <div className="fixed bottom-4 left-4 z-20 flex w-[292px] min-w-[169px] max-w-[calc(50vw-155px)] flex-col gap-1.5">
        <div className="pointer-events-none flex min-h-[88px] max-h-[164px] flex-col justify-end gap-0.5 overflow-y-auto rounded-md border border-white/15 bg-zinc-950/72 p-2.5 shadow-lg backdrop-blur-sm">
          {chatMessages.length === 0 ? (
            <div className="text-[11px] text-zinc-500/80 italic">Chưa có tin nhắn...</div>
          ) : (
            chatMessages.map((m) => (
              <div key={m.id} className="text-[11px] leading-snug break-words">
                <span className={m.isWolf ? 'font-extrabold text-red-400' : 'font-bold text-amber-300'}>
                  {m.sender}:
                </span>{' '}
                <span className={m.isWolf ? 'font-semibold text-red-200' : 'text-zinc-100'}>
                  {m.text}
                </span>
              </div>
            ))
          )}
        </div>
        {chatOpen ? (
          <form onSubmit={handleChatSubmit} className="flex">
            <input
              ref={chatInputRef}
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onBlur={() => setChatOpen(false)}
              maxLength={80}
              placeholder="Nhắn tin... (Enter gửi · 3 ồn)"
              className="w-full rounded border border-amber-300/75 bg-zinc-950/92 px-2.5 py-1.5 text-[11px] text-zinc-100 outline-none placeholder:text-zinc-500"
            />
          </form>
        ) : (
          <div className="pointer-events-none px-0.5 text-[10px] font-semibold tracking-wide text-zinc-400/80">
            [/] Chat (ồn 3)
          </div>
        )}
      </div>

      {/* Bottom-center: Wolf Action Subtitle + Skill cooldown strip + Inventory hotbar */}
      <div className="pointer-events-none fixed bottom-5 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1.5">
        {subtitle && (
          <div className="rounded bg-zinc-950/88 px-3.5 py-1 text-xs font-bold tracking-wider text-zinc-100 uppercase shadow-md ring-1 ring-white/15">
            [{subtitle}]
          </div>
        )}

        {/* Local HP & Skill cooldown mini-strip */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <div className="flex items-center gap-1.5 rounded border border-white/15 bg-zinc-950/82 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
            <span>HP</span>
            <div className="h-2 w-16 overflow-hidden rounded bg-zinc-800">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${Math.max(0, Math.min(100, (hpHud / Math.max(1, maxHpHud)) * 100))}%`,
                  backgroundColor:
                    hpHud / Math.max(1, maxHpHud) > 0.6
                      ? '#22c55e'
                      : hpHud / Math.max(1, maxHpHud) > 0.3
                      ? '#facc15'
                      : '#ef4444',
                }}
              />
            </div>
            <span className="font-mono text-[9.5px] text-zinc-200">
              {hpHud}/{maxHpHud}
            </span>
          </div>
          {getActivePowerUp(skillTree) === 'dash' && (
            <span className="rounded border border-cyan-400/40 bg-zinc-950/85 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-cyan-200">
              [Ctrl] Dash {skillCdHud.dash > 0 ? `${skillCdHud.dash}s` : '✓'}
            </span>
          )}
          {getActivePowerUp(skillTree) === 'medkit' && (
            <span className="rounded border border-rose-400/40 bg-zinc-950/85 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-rose-200">
              [M] Medkit {skillCdHud.medkit > 0 ? `${skillCdHud.medkit}s` : '✓'}
            </span>
          )}
          {getActivePowerUp(skillTree) === 'instant_build' && (
            <span className="rounded border border-amber-400/40 bg-zinc-950/85 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-amber-200">
              [B] Đóng ngay {skillCdHud.instant > 0 ? `${skillCdHud.instant}s` : '✓'}
            </span>
          )}
          {hasTelekinesis(skillTree) && (
            <span className="rounded border border-purple-400/40 bg-zinc-950/85 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-purple-200">
              [`] Cảm ứng {skillCdHud.tele > 0 ? `${skillCdHud.tele}s` : '✓'}
            </span>
          )}
          {(getSkillLevel(skillTree.upgrades.speed) >= 5 ||
            getSkillLevel(skillTree.upgrades.hp) >= 5 ||
            getSkillLevel(skillTree.upgrades.building) >= 5) && (
            <span className="rounded border border-yellow-400/50 bg-zinc-950/85 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-yellow-200">
              [T] Ultimate {skillCdHud.ult > 0 ? `${skillCdHud.ult}s` : '✓'}
            </span>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-white/15 bg-zinc-950/80 p-1.5 shadow-xl backdrop-blur-sm">
          {inventory.map((item, i) => {
            const isSelected = selectedSlot === i;
            return (
              <button
                key={i}
                type="button"
                onClick={() => actionsRef.current.useInventorySlot(i)}
                title={
                  item?.kind === 'battery'
                    ? `Pin đèn (${item.count}/2) — Nhấp hoặc G nạp (+60%)`
                    : item?.kind === 'plank'
                    ? `Ván gỗ (${item.count}/4) — Giữ Q (2.5s) ở cửa ra ngoài/cửa sổ`
                    : item?.kind === 'key'
                    ? 'Chìa khóa — Mang lên tầng gác để mở thùng súng'
                    : item?.kind === 'gun'
                    ? `Súng (${item.count} viên) — Choáng sói hoặc bắn người chảy máu 30s`
                    : item?.kind === 'freeze_gun'
                    ? `Súng băng (${item.count} viên) — Đóng băng 3s + chậm 5s`
                    : item?.kind === 'taser_gun'
                    ? `Súng điện (${item.count} viên) — Stun 5s`
                    : item?.kind === 'teleporter'
                    ? `Teleporter (${item.count}) — Mở cổng dịch chuyển xanh`
                    : item?.kind === 'bandage'
                    ? 'Băng gạc — Nhấp để cầm máu khi bị bắn'
                    : item?.kind === 'medkit'
                    ? `Medkit (${item.count}) — Hồi full máu & gỡ chậm bẫy gấu`
                    : item?.kind === 'axe'
                    ? 'Rìu — Cầm chặt cây ngoài sân (3 nhát = 3 ván gỗ)'
                    : item?.kind === 'bear_trap'
                    ? `Bẫy gấu (${item.count}/4) — Nhấp để đặt bẫy sói`
                    : item?.kind === 'bell'
                    ? `Chuông dụ sói (${item.count}/3) — Rung/ném tạo tiếng ồn 10`
                    : item?.kind === 'energy_drink'
                    ? `Nước tăng lực (${item.count}/5) — Nhấp uống (+30% tốc độ 15s)`
                    : item?.kind === 'basketball'
                    ? 'Bóng rổ — Ném chơi hoặc ném vào sói (sói enraged!)'
                    : item?.kind === 'snowball'
                    ? `Bóng tuyết (${item.count}/3) — Ném vào sói (sói enraged!)`
                    : `Ô ${i + 1}`
                }
                className={`relative flex h-12 w-12 cursor-pointer items-center justify-center rounded-md border transition ${
                  isSelected
                    ? 'border-amber-300/90 bg-amber-400/15 shadow-[0_0_10px_rgba(251,191,36,0.28)]'
                    : 'border-white/15 bg-zinc-900/75 hover:border-white/35 hover:bg-zinc-800/80'
                }`}
              >
                <span className="absolute top-0.5 left-1 text-[9px] font-bold text-zinc-400">
                  {i + 1}
                </span>
                {item?.kind === 'battery' ? (
                  <BatteryIcon className="h-7 w-7" />
                ) : item?.kind === 'plank' ? (
                  <PlankIcon className="h-7 w-7" />
                ) : item?.kind === 'key' ? (
                  <KeyIcon className="h-7 w-7" />
                ) : item?.kind === 'gun' ? (
                  <GunIcon className="h-7 w-7" />
                ) : item?.kind === 'freeze_gun' ? (
                  <ColoredGunIcon className="h-7 w-7" tint="#38bdf8" />
                ) : item?.kind === 'taser_gun' ? (
                  <ColoredGunIcon className="h-7 w-7" tint="#facc15" />
                ) : item?.kind === 'teleporter' ? (
                  <TeleporterIcon className="h-7 w-7" />
                ) : item?.kind === 'bandage' ? (
                  <BandageIcon className="h-7 w-7" />
                ) : item?.kind === 'medkit' ? (
                  <MedkitIcon className="h-7 w-7" />
                ) : item?.kind === 'axe' ? (
                  <AxeIcon className="h-7 w-7" />
                ) : item?.kind === 'bear_trap' ? (
                  <BearTrapIcon className="h-7 w-7" />
                ) : item?.kind === 'bell' ? (
                  <BellIcon className="h-7 w-7" />
                ) : item?.kind === 'energy_drink' ? (
                  <EnergyDrinkIcon className="h-7 w-7" />
                ) : item?.kind === 'basketball' ? (
                  <BasketballIcon className="h-7 w-7" />
                ) : item?.kind === 'snowball' ? (
                  <SnowballIcon className="h-7 w-7" />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-white/10" />
                )}
                {item && (
                  <span className="absolute right-1 bottom-0.5 text-[10px] leading-none font-extrabold text-amber-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    {(item.kind === 'gun' || item.kind === 'freeze_gun' || item.kind === 'taser_gun') &&
                    devInfiniteAmmo &&
                    isDevAccount
                      ? '∞'
                      : item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom-right HUD: Flashlight / Night Vision + 10-bar Noise Meter */}
      <div className="pointer-events-none fixed right-5 bottom-5 z-10 flex flex-col items-end gap-2">
        <div className="w-[218px] rounded-md border border-white/15 bg-zinc-950/80 px-3 py-2 shadow-lg backdrop-blur-sm">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold tracking-wider uppercase">
            <span className={ownedNightVision ? 'text-emerald-300' : 'text-zinc-400'}>
              {ownedNightVision ? 'NIGHT VISION' : 'ĐÈN PIN'}{' '}
              <span className="text-zinc-500">
                {flashlightState && (ownedNightVision || batteryPct > 0) ? 'BẬT' : 'TẮT'} [F]
              </span>
            </span>
            <span style={{ color: ownedNightVision ? '#34d399' : batteryColor }}>
              {ownedNightVision ? '∞' : `${batteryPct}%`}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-[3px] bg-white/10">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: ownedNightVision ? '100%' : `${batteryPct}%`,
                backgroundColor: ownedNightVision ? '#10b981' : batteryColor,
                boxShadow: `0 0 8px ${(ownedNightVision ? '#10b981' : batteryColor)}66`,
              }}
            />
          </div>
        </div>

        <div className="w-[218px] rounded-md border border-white/15 bg-zinc-950/80 px-3 py-2 shadow-lg backdrop-blur-sm">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold tracking-wider uppercase">
            <span className="text-zinc-400">TIẾNG ĐỘNG</span>
            <span className={noiseStatus.colorClass}>{noiseStatus.label}</span>
          </div>
          <div className="grid grid-cols-12 gap-0.5">
            {Array.from({ length: NOISE_BAR_COUNT }).map((_, i) => {
              const active = i < noiseBars;
              return (
                <div
                  key={i}
                  className="h-3 rounded-[2px] transition-colors duration-75"
                  style={{
                    backgroundColor: active ? getBarColor(i) : 'rgba(255,255,255,0.1)',
                    boxShadow: active ? `0 0 6px ${getBarColor(i)}80` : 'none',
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Morning Shop Modal */}
      {shopOpen && dayPhaseHud === 'morning' && (
        <ShopModal
          money={money}
          infiniteMoney={isDevAccount && devInfiniteMoney}
          ownedNightVision={ownedNightVision}
          ownedCamera={ownedCamera}
          ownedRadar={ownedRadar}
          onBuy={(id) => actionsRef.current.buyShopItem(id)}
          onClose={() => setShopOpen(false)}
        />
      )}

      {/* 5-Camera Live CCTV Modal */}
      {cameraOpen && ownedCamera && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-xl border border-emerald-400/40 bg-zinc-950/96 p-4 text-zinc-100 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-black tracking-widest text-emerald-300 uppercase">
                <CameraIcon className="h-4 w-4" />
                {CAMERAS[activeCamIdx]?.label ?? 'Camera'}
              </div>
              <button
                type="button"
                onClick={() => setCameraOpen(false)}
                className="cursor-pointer rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-hidden rounded-lg border border-emerald-500/35 bg-black">
              <canvas ref={camCanvasRef} width={520} height={310} className="block w-full" />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              {CAMERAS.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveCamIdx(idx)}
                  className={`cursor-pointer rounded border px-2 py-1.5 text-[10px] font-bold transition ${
                    idx === activeCamIdx
                      ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                      : 'border-white/12 bg-zinc-900 text-zinc-400 hover:border-white/30 hover:text-zinc-200'
                  }`}
                >
                  Cam {idx + 1}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Dev Menu (ONLY rendered for username "phongfemboi") */}
      {isDevAccount && (
        <DevMenu
          locateWolf={devLocateWolf}
          freezeWolf={devFreezeWolf}
          fastForward={devFastForward}
          clockPaused={devClockPaused}
          infiniteMoney={devInfiniteMoney}
          noclip={devNoclip}
          infiniteAmmo={devInfiniteAmmo}
          godMode={devGodMode}
          invisible={devInvisible}
          wolfSpeedMult={devWolfSpeed}
          selfSpeedMult={devSelfSpeed}
          weather={weather}
          dayPhase={dayPhaseHud}
          teammates={playerStatuses.filter((p) => !p.isSelf)}
          onToggleLocateWolf={() => setDevLocateWolf((v) => !v)}
          onToggleFreezeWolf={() => actionsRef.current.toggleFreezeWolf()}
          onToggleFastForward={() => setDevFastForward((v) => !v)}
          onToggleClockPaused={() => actionsRef.current.toggleClockPaused()}
          onToggleInfiniteMoney={() => setDevInfiniteMoney((v) => !v)}
          onToggleNoclip={() => setDevNoclip((v) => !v)}
          onToggleInfiniteAmmo={() => actionsRef.current.toggleInfiniteAmmo()}
          onToggleGodMode={() => actionsRef.current.toggleGodMode()}
          onToggleInvisible={() => actionsRef.current.toggleInvisible()}
          onWolfSpeedChange={(val) => actionsRef.current.setWolfSpeedMult(val)}
          onSelfSpeedChange={(val) => actionsRef.current.setSelfSpeedMult(val)}
          onDuplicateWolf={() => actionsRef.current.duplicateWolf()}
          onSkipPhaseOrAdvance={() => actionsRef.current.skipPhaseOrAdvance()}
          onSetWeather={(w) => actionsRef.current.setWeatherLive(w)}
          onGiveItem={(kind, qty) => actionsRef.current.giveItem(kind, qty)}
          onSpawnPortal={(fl, tx, ty, lbl) => actionsRef.current.spawnPortal(fl, tx, ty, lbl)}
          onTeleport={(fl, tx, ty, lbl) => actionsRef.current.teleport(fl, tx, ty, lbl)}
          onTeleportToWolf={() => actionsRef.current.teleportToWolf()}
          onTeleportToPlayer={(id) => actionsRef.current.teleportToPlayer(id)}
          onBringPlayer={(id) => actionsRef.current.bringPlayer(id)}
          onForceWhistle={(id) => actionsRef.current.forceWhistle(id)}
          onSpawnRoulette={() => actionsRef.current.spawnRoulette()}
        />
      )}

      {/* Fullscreen Jumpscare Video Overlay when caught */}
      {showJumpscare && <JumpscareOverlay onDone={() => setShowJumpscare(false)} />}

      {/* Drunken Roulette 3-cup Modal */}
      {rouletteOpen && rouletteTableHud && (
        <RouletteModal
          table={rouletteTableHud}
          isDev={isDevAccount}
          onPickCup={(idx) => actionsRef.current.pickRouletteCup(idx)}
          onClose={() => setRouletteOpen(false)}
        />
      )}

      {/* Mysterious Van Cave Quest Modal (Night 7 Morning) */}
      {caveQuestOpen && (
        <CaveQuestModal
          onComplete={() => actionsRef.current.completeCaveQuest()}
          onCancel={() => setCaveQuestOpen(false)}
        />
      )}

      {/* Win / Caught Overlay */}
      {gameResult !== 'playing' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4 rounded-xl border border-white/20 bg-zinc-950/92 px-10 py-8 text-center shadow-2xl">
            <h2
              className={`text-3xl font-black tracking-wider uppercase ${
                gameResult === 'win' ? 'text-amber-300' : 'text-red-500'
              }`}
            >
              {gameResult === 'win'
                ? `WIN — ${nightCfg.label.toUpperCase()} HOÀN TẤT!`
                : isMp
                ? 'CẢ ĐỘI ĐÃ BỊ HẠ'
                : deadByBleed
                ? 'BẠN ĐÃ MẤT MÁU QUÁ NHIỀU'
                : 'BẠN ĐÃ BỊ BẮT'}
            </h2>
            <p className="text-sm text-zinc-300">
              {gameResult === 'win'
                ? night === 7
                  ? `Bạn đã tiêu diệt Boss sói và hoàn thành toàn bộ 7 đêm! (+$${nightCfg.rewardMoney.toLocaleString('en-US')})`
                  : `Bạn đã sống sót và nhận thưởng +$${nightCfg.rewardMoney.toLocaleString('en-US')} (+3 điểm Skill Tree)!`
                : loseReason
                ? loseReason
                : deadByBleed
                ? 'Bạn đã không kịp lấy băng gạc trong phòng may vá.'
                : 'Con sói hoặc thiên tai đã hạ gục bạn.'}
            </p>
            <div className="flex items-center gap-4 rounded-md border border-white/10 bg-zinc-900/80 px-4 py-2 text-xs text-zinc-300">
              <span>
                Thắng: <strong className="text-amber-300">{profile.wins}</strong>
              </span>
              <span className="h-3 w-px bg-white/15" />
              <span>
                Thua: <strong className="text-red-400">{profile.losses}</strong>
              </span>
              <span className="h-3 w-px bg-white/15" />
              <span>
                Tiền: <strong className="text-emerald-300">${money.toLocaleString('en-US')}</strong>
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-3">
              {(!isMp || isHost) ? (
                <>
                  {gameResult === 'win' && night < 7 && (
                    <button
                      type="button"
                      onClick={() => onRestart(night + 1)}
                      className="cursor-pointer rounded-md border border-emerald-300/75 bg-emerald-500/85 px-6 py-2 text-sm font-extrabold tracking-wider text-zinc-950 uppercase transition hover:bg-emerald-400"
                    >
                      Đêm {night + 1}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onRestart(night)}
                    className="cursor-pointer rounded-md border border-amber-300/75 bg-amber-500/85 px-6 py-2 text-sm font-extrabold tracking-wider text-zinc-950 uppercase transition hover:bg-amber-400"
                  >
                    Chơi lại
                  </button>
                </>
              ) : (
                <div className="rounded-md border border-white/15 bg-zinc-900/80 px-4 py-2 text-xs font-semibold text-zinc-300">
                  Chờ chủ phòng bắt đầu lại...
                </div>
              )}
              <button
                type="button"
                onClick={onBackToLobby}
                className="cursor-pointer rounded-md border border-white/20 bg-zinc-900 px-4 py-2 text-sm font-bold text-zinc-200 transition hover:border-amber-300/50 hover:text-amber-200"
              >
                Về sảnh
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="cursor-pointer rounded-md border border-white/20 bg-zinc-900 px-4 py-2 text-sm font-bold text-zinc-200 transition hover:border-red-400/50 hover:text-red-200"
              >
                Đăng xuất
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
