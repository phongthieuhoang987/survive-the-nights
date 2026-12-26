export type FloorId = 'basement' | 'f1' | 'f2' | 'attic';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FloorZone extends Rect {
  style: 'wood' | 'wood_light' | 'wood_dark' | 'stone' | 'concrete' | 'tile_bath' | 'porch' | 'balcony';
  label?: string;
}

export interface Wall {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thickness?: number;
  color?: string;
  blocksLight?: boolean;
}

export interface WindowDef {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  curtains?: 'left' | 'right' | 'both' | 'none';
  side?: 'north' | 'south' | 'east' | 'west';
}

export interface DoorDef {
  id: string;
  floor: FloorId;
  hingeX: number;
  hingeY: number;
  length: number;
  closedAngle: number;
  openAngle: number;
  style: 'white' | 'green' | 'glass_white' | 'french' | 'cellar_wood' | 'hatch';
  isOpen: boolean;
  isLocked: boolean;
  isExterior?: boolean;
  isBoarded?: boolean;
  isBroken?: boolean;
  swingSpeed?: number;
  angle: number; // animated current angle
  targetAngle: number;
}

export interface Rug {
  x: number;
  y: number;
  w: number;
  h: number;
  style: 'runner' | 'persian' | 'tan' | 'cowhide' | 'round_rag' | 'bath_mat' | 'doormat' | 'small_beige';
  rotation?: number;
}

export interface LampDef {
  x: number;
  y: number;
  radius: number;
  color: string;
  intensity: number;
}

export type FurnitureKind =
  | 'sofa_cream'
  | 'sofa_leather'
  | 'armchair_cream'
  | 'armchair_leather'
  | 'ottoman'
  | 'trunk_brown'
  | 'trunk_arched'
  | 'chest_green'
  | 'table_dining_6'
  | 'table_banquet_8'
  | 'table_side'
  | 'table_console'
  | 'table_work'
  | 'table_sewing'
  | 'desk_secretary'
  | 'piano'
  | 'chair'
  | 'stool'
  | 'coat_rack'
  | 'bookshelf'
  | 'wardrobe'
  | 'dresser'
  | 'credenza'
  | 'fireplace_stone'
  | 'fireplace_brick'
  | 'fireplace_white'
  | 'tv_crt'
  | 'fridge'
  | 'stove'
  | 'sink_farm'
  | 'sink_utility'
  | 'counter'
  | 'washer'
  | 'dryer'
  | 'water_heater'
  | 'green_tank'
  | 'furnace'
  | 'breaker_box'
  | 'toolbox_table'
  | 'rack_metal'
  | 'rack_wood'
  | 'rack_fabric'
  | 'shelf_linen'
  | 'shelf_toys'
  | 'clothes_rack'
  | 'crate'
  | 'boxes'
  | 'planks'
  | 'plant_fern'
  | 'plant_basket'
  | 'bed_single_red'
  | 'bed_double_red'
  | 'camp_cot'
  | 'bathtub'
  | 'toilet'
  | 'mannequin'
  | 'radio_table'
  | 'rocking_chair'
  | 'hammock'
  | 'column_wood'
  | 'chimney_brick'
  | 'chimney_white'
  | 'railing'
  | 'porch_post'
  | 'bulkhead_stairs'
  | 'picture'
  | 'boots'
  | 'gun_crate';

export interface FurnitureDef {
  kind: FurnitureKind;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation?: number;
  solid?: boolean;
  label?: string;
}

export interface StairDef {
  id: string;
  lowerFloor: FloorId;
  upperFloor: FloorId;
  /** Bounds on BOTH floors so geometry aligns seamlessly */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Direction player walks to go UP from lowerFloor to upperFloor */
  upDir: 'north' | 'south' | 'east' | 'west';
  style: 'wood_main' | 'wood_basement' | 'wood_attic';
  /** Number of steps to draw */
  steps: number;
}

export interface TreeDef {
  x: number;
  y: number;
  r: number;
  trunkR: number;
  kind: 'pine' | 'oak' | 'bush';
  seed: number;
}

export interface FloorData {
  id: FloorId;
  name: string;
  zones: FloorZone[];
  rugs: Rug[];
  walls: Wall[];
  windows: WindowDef[];
  furniture: FurnitureDef[];
  lamps: LampDef[];
  /** Stairwell cutouts drawn over floor when viewing from upperFloor */
  stairOpenings: Array<Rect & { stairId: string; fromUpper: boolean }>;
  /** Ambient background tint outside walls (only visible indoors on non-f1 floors) */
  exteriorMode: 'forest' | 'roof_void' | 'earth_void';
}

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface BatteryPickup {
  id: string;
  floor: FloorId;
  x: number;
  y: number;
}

export interface PlankPickup {
  id: string;
  floor: FloorId;
  x: number;
  y: number;
}

export interface KeyPickup {
  id: string;
  floor: FloorId;
  x: number;
  y: number;
}

export type InventoryItemKind =
  | 'battery'
  | 'plank'
  | 'key'
  | 'gun'
  | 'freeze_gun'
  | 'taser_gun'
  | 'bandage'
  | 'medkit'
  | 'axe'
  | 'bear_trap'
  | 'bell'
  | 'energy_drink'
  | 'snowball'
  | 'basketball'
  | 'teleporter';

export interface InventoryItem {
  kind: InventoryItemKind;
  count: number;
}

export interface BearTrap {
  id: string;
  floor: FloorId;
  x: number;
  y: number;
  armed: boolean;
}

export interface DroppedItem {
  id: string;
  kind: Exclude<InventoryItemKind, 'battery' | 'plank' | 'key'>;
  floor: FloorId;
  x: number;
  y: number;
  count: number;
}

export interface Corpse {
  id: string;
  username: string;
  floor: FloorId;
  x: number;
  y: number;
  revived?: boolean;
}

export interface Turret {
  id: string;
  ownerId: string;
  floor: FloorId;
  x: number;
  y: number;
  ammo: number;
  cooldown: number;
  angle: number;
}

export interface PortalState {
  id: string;
  floor: FloorId;
  x: number;
  y: number;
  destFloor: FloorId;
  destX: number;
  destY: number;
  life: number;
}

export interface RouletteTableState {
  active: boolean;
  floor: FloorId;
  x: number;
  y: number;
  poisonCup: number; // 0, 1, 2
  pickedCups: Array<{ cup: number; byId: string; byName: string; hitPoison: boolean }>;
  turn: 'guest' | 'dev' | 'done';
  ownerId: string;
}

export interface ChatMessage {
  id: number;
  sender: string;
  text: string;
  isWolf?: boolean;
}

export interface ThrownProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  floor: FloorId;
  kind: 'battery' | 'plank' | 'pebble' | 'snowball' | 'bell' | 'basketball';
  rot: number;
  life: number;
}

export interface GunTracer {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  floor: FloorId;
  life: number;
  maxLife: number;
}

export interface BloodDrop {
  x: number;
  y: number;
  floor: FloorId;
  r: number;
  life: number;
  maxLife: number;
}

export interface RemotePlayerState {
  id: string;
  username: string;
  floor: FloorId;
  x: number;
  y: number;
  angle: number;
  hiding: boolean;
  flashlightOn: boolean;
  alive: boolean;
  moving: boolean;
  holdingGun: boolean;
  bleeding?: boolean;
  bleedTimer?: number;
  slipping?: boolean;
  nightVisionOn?: boolean;
  hp?: number;
  maxHp?: number;
  invisible?: boolean;
  frozen?: boolean;
}

export interface LobbyPlayerInfo {
  id: string;
  username: string;
  isHost: boolean;
  floor: FloorId;
  alive: boolean;
}

export interface LobbyRoomState {
  code: string;
  hostId: string;
  phase: 'lobby' | 'playing' | 'win' | 'caught';
  maxPlayers: number;
  selectedNight: number;
  selectedWeather: 'random' | 'normal' | 'rain' | 'snow' | 'thunderstorm';
  players: LobbyPlayerInfo[];
}

export function getFloorStatusLabel(floor: FloorId): string {
  switch (floor) {
    case 'basement':
      return 'Tầng Hầm';
    case 'f1':
      return 'Tầng 1';
    case 'f2':
      return 'Tầng 2';
    case 'attic':
      return 'Tầng Gác';
  }
}


