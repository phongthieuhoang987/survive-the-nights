import type {
  BatteryPickup,
  DoorDef,
  FloorData,
  FloorId,
  KeyPickup,
  PlankPickup,
  StairDef,
  TreeDef,
  Wall,
} from './types';

export const GRID_SIZE = 128;
export const WORLD_SCALE = 1.2;

/** Basement door world position (scaled 1.2x, anchor for the 12-cell forest radius) */
export const BASEMENT_DOOR_POS = {
  x: 68 * WORLD_SCALE,
  y: -110 * WORLD_SCALE,
};
export const FOREST_RADIUS_CELLS = 12;
export const FOREST_RADIUS_PX = FOREST_RADIUS_CELLS * GRID_SIZE; // 1536px

export const WALL_COLOR_PLASTER = '#cfc7b0';
export const WALL_COLOR_F2 = '#9da86c'; // green/yellow floral wallpaper tone
export const WALL_COLOR_WOOD_DEN = '#5d4232';
export const WALL_COLOR_STONE = '#5d5a53';
export const WALL_COLOR_BRICK = '#7d3a2d';
export const WALL_COLOR_ATTIC = '#6e5034';
export const WALL_COLOR_SUNROOM = '#b9b4a5';

function makeDoor(
  id: string,
  floor: FloorId,
  hingeX: number,
  hingeY: number,
  length: number,
  closedAngle: number,
  openAngle: number,
  style: DoorDef['style'],
  startOpen = false,
  isExterior = false
): DoorDef {
  return {
    id,
    floor,
    hingeX: hingeX * WORLD_SCALE,
    hingeY: hingeY * WORLD_SCALE,
    length: length * WORLD_SCALE,
    closedAngle,
    openAngle,
    style,
    isOpen: startOpen,
    isLocked: false,
    isExterior,
    isBoarded: false,
    swingSpeed: 12,
    angle: startOpen ? openAngle : closedAngle,
    targetAngle: startOpen ? openAngle : closedAngle,
  };
}

/**
 * 3 aligned staircases connecting the 4 floors (scaled 1.2x along with rooms):
 * - basement <-> f1: descends South inside x:28..108, y:-110..+110 (door at y=-110)
 * - f1 <-> f2: ascends North inside x:28..108, y:-110..+130 (open foot on f1 at y=+130, open top on f2 at y=-110)
 * - f2 <-> attic: ascends North inside x:-56..+22, y:-420..-240 (door at y=-240 on f2, open top in attic at y=-420)
 */
const RAW_STAIRS: StairDef[] = [
  {
    id: 'stairs_basement',
    lowerFloor: 'basement',
    upperFloor: 'f1',
    x: 28,
    y: -110,
    w: 80,
    h: 220,
    upDir: 'north',
    style: 'wood_basement',
    steps: 13,
  },
  {
    id: 'stairs_main',
    lowerFloor: 'f1',
    upperFloor: 'f2',
    x: 28,
    y: -110,
    w: 80,
    h: 240,
    upDir: 'north',
    style: 'wood_main',
    steps: 14,
  },
  {
    id: 'stairs_attic',
    lowerFloor: 'f2',
    upperFloor: 'attic',
    x: -56,
    y: -420,
    w: 78,
    h: 180,
    upDir: 'north',
    style: 'wood_attic',
    steps: 11,
  },
];

export const STAIRS: StairDef[] = RAW_STAIRS.map((s) => ({
  ...s,
  x: s.x * WORLD_SCALE,
  y: s.y * WORLD_SCALE,
  w: s.w * WORLD_SCALE,
  h: s.h * WORLD_SCALE,
}));

export function createInitialDoors(): DoorDef[] {
  return [
    // === FLOOR 1 DOORS (every door swings cleanly 90° along the shortest natural arc) ===
    // Green front door (South wall of main hallway, opens inward North)
    makeDoor('f1_front', 'f1', -52, 260, 62, 0, -Math.PI / 2, 'green', false, true),
    // Green back exterior door (North wall of Mudroom, opens inward South)
    makeDoor('f1_mudroom_back_green', 'f1', 252, -240, 62, 0, Math.PI / 2, 'green', false, true),
    // Sunroom exterior glass door (West wall, opens inward East)
    makeDoor('f1_sunroom_ext', 'f1', -740, -162, 64, Math.PI / 2, 0, 'glass_white', false, true),
    // TV Room / Back Den North French Door #1 (West double pair, opens inward South)
    makeDoor('f1_tv_french_1a', 'f1', -236, -530, 38, 0, Math.PI / 2, 'french', false, true),
    makeDoor('f1_tv_french_1b', 'f1', -160, -530, 38, Math.PI, Math.PI / 2, 'french', false, true),
    // TV Room / Back Den North French Door #2 (East double pair, opens inward South)
    makeDoor('f1_tv_french_2a', 'f1', 44, -530, 38, 0, Math.PI / 2, 'french', false, true),
    makeDoor('f1_tv_french_2b', 'f1', 120, -530, 38, Math.PI, Math.PI / 2, 'french', false, true),

    // Living Room door (East wall of Hallway, hinged South, opens inward East 90°)
    makeDoor('f1_living', 'f1', 110, 224, 62, -Math.PI / 2, 0, 'white', false),
    // Piano Room door (West wall of Hallway, hinged North, opens inward West 90°)
    makeDoor('f1_piano', 'f1', -70, 50, 62, Math.PI / 2, Math.PI, 'white', false),
    // Kitchen door from Hallway (West wall, hinged North, opens outward East into wide hall)
    makeDoor('f1_kitchen_hall', 'f1', -70, -196, 62, Math.PI / 2, 0, 'white', false),
    // Kitchen to Sunroom glass door (West wall, hinged North, opens inward West 90°)
    makeDoor('f1_kitchen_sunroom', 'f1', -410, -162, 64, Math.PI / 2, Math.PI, 'glass_white', false),
    // Mudroom to Laundry Room door (North wall of Laundry, opens inward South 90°)
    makeDoor('f1_laundry', 'f1', 176, -120, 58, 0, Math.PI / 2, 'white', false),
    // Hallway to Back Den / TV Room door (opens inward North 90°)
    makeDoor('f1_tv_hall', 'f1', -52, -240, 62, 0, -Math.PI / 2, 'white', false),
    // Kitchen to Back Den / TV Room door (opens inward North 90°)
    makeDoor('f1_tv_kitchen', 'f1', -182, -240, 62, 0, -Math.PI / 2, 'white', false),
    // Basement door under stairs (opens outward North into hallway 90°)
    makeDoor('f1_basement_door', 'f1', 38, -110, 60, 0, -Math.PI / 2, 'white', false),

    // === BASEMENT DOORS ===
    // Brick radio storage room heavy dark wooden door (opens inward West 90°)
    makeDoor('b_radio_room', 'basement', -210, -64, 62, Math.PI / 2, Math.PI, 'cellar_wood', false),

    // === FLOOR 2 DOORS ===
    // Attic door at North landing (opens inward North up attic stairs)
    makeDoor('f2_attic_door', 'f2', -48, -240, 62, 0, -Math.PI / 2, 'white', false),
    // Door #1: Kids Bedroom (West wall, opens inward West 90°)
    makeDoor('f2_kids', 'f2', -70, -196, 62, Math.PI / 2, Math.PI, 'white', false),
    // Door #2: Linen Closet (West wall, opens outward East into hallway 90°)
    makeDoor('f2_linen', 'f2', -70, -14, 52, -Math.PI / 2, 0, 'white', false),
    // Door #3: Bathroom (West wall, opens inward West 90°)
    makeDoor('f2_bath', 'f2', -70, 22, 60, Math.PI / 2, Math.PI, 'white', false),
    // Door #4: Master Bedroom (West wall, hinged South, opens inward West 90° cleanly!)
    makeDoor('f2_master', 'f2', -70, 184, 62, -Math.PI / 2, -Math.PI, 'white', false),
    // Master Walk-in Closet door (North wall of Master Bedroom, opens inward North 90°)
    makeDoor('f2_master_closet', 'f2', -338, 100, 56, 0, -Math.PI / 2, 'white', false),
    // Master Bedroom glass door to Balcony (South wall, opens outward South 90°)
    makeDoor('f2_balcony', 'f2', -222, 260, 62, 0, Math.PI / 2, 'glass_white', false, true),
    // Door #5: Sewing Bedroom (East wall of hallway, opens inward East 90°)
    makeDoor('f2_sewing', 'f2', 110, 224, 62, -Math.PI / 2, 0, 'white', false),
    // Sewing Bedroom to Fabric Storage Room (North wall of Sewing Bedroom, opens inward North 90°)
    makeDoor('f2_fabric_storage', 'f2', 226, 30, 62, 0, -Math.PI / 2, 'white', false),
  ];
}

const f1Walls: Wall[] = [
  // --- Hallway South exterior (gap for green Front Door x: -52 .. +10) ---
  { x1: -70, y1: 260, x2: -52, y2: 260, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: 10, y1: 260, x2: 110, y2: 260, thickness: 14, color: WALL_COLOR_PLASTER },

  // --- Hallway West wall (gaps for Piano x:-70, y:50..112; Kitchen x:-70, y:-196..-134) ---
  { x1: -70, y1: 260, x2: -70, y2: 112, thickness: 12, color: WALL_COLOR_PLASTER },
  { x1: -70, y1: 50, x2: -70, y2: -134, thickness: 12, color: WALL_COLOR_PLASTER },
  { x1: -70, y1: -196, x2: -70, y2: -240, thickness: 12, color: WALL_COLOR_PLASTER },

  // --- Hallway East wall (gaps for Living x:110, y:162..224; Mudroom archway x:110, y:-215..-132) ---
  { x1: 110, y1: 260, x2: 110, y2: 224, thickness: 12, color: WALL_COLOR_PLASTER },
  { x1: 110, y1: 162, x2: 110, y2: -132, thickness: 12, color: WALL_COLOR_PLASTER },
  { x1: 110, y1: -215, x2: 110, y2: -240, thickness: 12, color: WALL_COLOR_PLASTER },

  // --- Stairwell side rail separating walkway from stairs (x=28, y=-110..+130) ---
  { x1: 28, y1: -110, x2: 28, y2: 130, thickness: 8, color: '#6b472b', blocksLight: false },
  // --- Basement door header wall (y=-110, gap x: 38..98) ---
  { x1: 28, y1: -110, x2: 38, y2: -110, thickness: 10, color: WALL_COLOR_PLASTER },
  { x1: 98, y1: -110, x2: 110, y2: -110, thickness: 10, color: WALL_COLOR_PLASTER },

  // --- Living Room (x: 110..450, y: 30..260) ---
  { x1: 110, y1: 30, x2: 450, y2: 30, thickness: 12, color: WALL_COLOR_PLASTER },
  { x1: 110, y1: 260, x2: 205, y2: 260, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: 285, y1: 260, x2: 450, y2: 260, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: 450, y1: 30, x2: 450, y2: 62, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: 450, y1: 116, x2: 450, y2: 174, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: 450, y1: 228, x2: 450, y2: 260, thickness: 14, color: WALL_COLOR_PLASTER },

  // --- Laundry Room (x: 110..330, y: -120..+30) ---
  { x1: 110, y1: -120, x2: 176, y2: -120, thickness: 12, color: WALL_COLOR_PLASTER },
  { x1: 234, y1: -120, x2: 330, y2: -120, thickness: 12, color: WALL_COLOR_PLASTER },
  { x1: 330, y1: -120, x2: 330, y2: 30, thickness: 14, color: WALL_COLOR_PLASTER },

  // --- Mudroom (x: 110..410, y: -240..-120) ---
  { x1: 110, y1: -240, x2: 252, y2: -240, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: 314, y1: -240, x2: 410, y2: -240, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: 330, y1: -120, x2: 410, y2: -120, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: 410, y1: -240, x2: 410, y2: -210, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: 410, y1: -150, x2: 410, y2: -120, thickness: 14, color: WALL_COLOR_PLASTER },

  // --- Piano Room (x: -410..-70, y: -20..+260) ---
  { x1: -410, y1: -20, x2: -70, y2: -20, thickness: 12, color: WALL_COLOR_PLASTER },
  { x1: -410, y1: 260, x2: -345, y2: 260, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -275, y1: 260, x2: -205, y2: 260, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -135, y1: 260, x2: -70, y2: 260, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -410, y1: -20, x2: -410, y2: 18, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -410, y1: 76, x2: -410, y2: 164, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -410, y1: 222, x2: -410, y2: 260, thickness: 14, color: WALL_COLOR_PLASTER },

  // --- Kitchen / Dining (x: -410..-70, y: -240..-20) ---
  { x1: -410, y1: -240, x2: -330, y2: -240, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -260, y1: -240, x2: -182, y2: -240, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -120, y1: -240, x2: -70, y2: -240, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -410, y1: -240, x2: -410, y2: -162, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -410, y1: -98, x2: -410, y2: -20, thickness: 14, color: WALL_COLOR_PLASTER },

  // --- Sunroom / Grand Dining (x: -740..-410, y: -225..-35) ---
  { x1: -740, y1: -225, x2: -706, y2: -225, thickness: 12, color: WALL_COLOR_SUNROOM },
  { x1: -444, y1: -225, x2: -410, y2: -225, thickness: 12, color: WALL_COLOR_SUNROOM },
  { x1: -740, y1: -35, x2: -706, y2: -35, thickness: 12, color: WALL_COLOR_SUNROOM },
  { x1: -444, y1: -35, x2: -410, y2: -35, thickness: 12, color: WALL_COLOR_SUNROOM },
  { x1: -740, y1: -225, x2: -740, y2: -205, thickness: 12, color: WALL_COLOR_SUNROOM },
  { x1: -740, y1: -55, x2: -740, y2: -35, thickness: 12, color: WALL_COLOR_SUNROOM },

  // --- Back Den / TV Room (x: -360..+240, y: -530..-240) ---
  { x1: -70, y1: -240, x2: -52, y2: -240, thickness: 14, color: WALL_COLOR_WOOD_DEN },
  { x1: 10, y1: -240, x2: 110, y2: -240, thickness: 14, color: WALL_COLOR_WOOD_DEN },
  { x1: 110, y1: -240, x2: 240, y2: -240, thickness: 14, color: WALL_COLOR_WOOD_DEN },
  { x1: -360, y1: -530, x2: -236, y2: -530, thickness: 14, color: WALL_COLOR_WOOD_DEN },
  { x1: -160, y1: -530, x2: 44, y2: -530, thickness: 14, color: WALL_COLOR_WOOD_DEN },
  { x1: 120, y1: -530, x2: 240, y2: -530, thickness: 14, color: WALL_COLOR_WOOD_DEN },
  { x1: -360, y1: -530, x2: -360, y2: -475, thickness: 14, color: WALL_COLOR_WOOD_DEN },
  { x1: -360, y1: -415, x2: -360, y2: -335, thickness: 14, color: WALL_COLOR_WOOD_DEN },
  { x1: -360, y1: -275, x2: -360, y2: -240, thickness: 14, color: WALL_COLOR_WOOD_DEN },
  { x1: 240, y1: -530, x2: 240, y2: -485, thickness: 14, color: WALL_COLOR_WOOD_DEN },
  { x1: 240, y1: -425, x2: 240, y2: -370, thickness: 14, color: WALL_COLOR_WOOD_DEN },
  { x1: 240, y1: -310, x2: 240, y2: -240, thickness: 14, color: WALL_COLOR_WOOD_DEN },

  // --- Front Porch white railings (gap for steps x: -72..+28) ---
  { x1: -410, y1: 365, x2: -72, y2: 365, thickness: 8, color: '#e6e2d6', blocksLight: false },
  { x1: 28, y1: 365, x2: 450, y2: 365, thickness: 8, color: '#e6e2d6', blocksLight: false },
  { x1: -410, y1: 260, x2: -410, y2: 365, thickness: 8, color: '#e6e2d6', blocksLight: false },
  { x1: 450, y1: 260, x2: 450, y2: 365, thickness: 8, color: '#e6e2d6', blocksLight: false },
];

const basementWalls: Wall[] = [
  { x1: -420, y1: -260, x2: 420, y2: -260, thickness: 18, color: WALL_COLOR_STONE },
  { x1: -420, y1: 260, x2: 420, y2: 260, thickness: 18, color: WALL_COLOR_STONE },
  { x1: -420, y1: -260, x2: -420, y2: 260, thickness: 18, color: WALL_COLOR_STONE },
  { x1: 420, y1: -260, x2: 420, y2: 260, thickness: 18, color: WALL_COLOR_STONE },

  // Stairwell side rails & closed North end (open South foot at y=+110!)
  { x1: 28, y1: -110, x2: 28, y2: 110, thickness: 8, color: '#6b472b', blocksLight: false },
  { x1: 108, y1: -110, x2: 108, y2: 110, thickness: 8, color: '#6b472b', blocksLight: false },
  { x1: 28, y1: -110, x2: 108, y2: -110, thickness: 10, color: WALL_COLOR_STONE },

  // Red Brick Radio / Storage Room (x:-420..-210, y:-260..+20)
  { x1: -210, y1: -260, x2: -210, y2: -64, thickness: 14, color: WALL_COLOR_BRICK },
  { x1: -210, y1: -2, x2: -210, y2: 20, thickness: 14, color: WALL_COLOR_BRICK },
  { x1: -420, y1: 20, x2: -210, y2: 20, thickness: 14, color: WALL_COLOR_BRICK },
];

const f2Walls: Wall[] = [
  // --- Hallway perimeter ---
  // North landing wall (gap for Attic door x:-48..+14)
  { x1: -70, y1: -240, x2: -48, y2: -240, thickness: 14, color: WALL_COLOR_F2 },
  { x1: 14, y1: -240, x2: 110, y2: -240, thickness: 14, color: WALL_COLOR_F2 },
  // South exterior wall of hallway (gap for window x:-45..+35)
  { x1: -70, y1: 260, x2: -45, y2: 260, thickness: 14, color: WALL_COLOR_F2 },
  { x1: 35, y1: 260, x2: 110, y2: 260, thickness: 14, color: WALL_COLOR_F2 },

  // West wall of hallway (gaps: Kids -196..-134; Linen -66..-14; Bath 22..82; Master 122..184)
  { x1: -70, y1: -240, x2: -70, y2: -196, thickness: 12, color: WALL_COLOR_F2 },
  { x1: -70, y1: -134, x2: -70, y2: -66, thickness: 12, color: WALL_COLOR_F2 },
  { x1: -70, y1: -14, x2: -70, y2: 22, thickness: 12, color: WALL_COLOR_F2 },
  { x1: -70, y1: 82, x2: -70, y2: 122, thickness: 12, color: WALL_COLOR_F2 },
  { x1: -70, y1: 184, x2: -70, y2: 260, thickness: 12, color: WALL_COLOR_F2 },

  // East wall of hallway (completely solid beside stairwell & fabric room gap; gap ONLY for Sewing door 162..224!)
  { x1: 110, y1: -240, x2: 110, y2: 162, thickness: 12, color: WALL_COLOR_F2 },
  { x1: 110, y1: 224, x2: 110, y2: 260, thickness: 12, color: WALL_COLOR_F2 },

  // White railing guarding the Main Stairwell on Floor 2:
  // NORTH edge (y=-110) stays WIDE OPEN so player walks off and back down seamlessly!
  // SOUTH edge (y=+130) & WEST edge (x=28) have safety railings!
  { x1: 28, y1: 130, x2: 108, y2: 130, thickness: 8, color: '#e6e2d6', blocksLight: false },
  { x1: 28, y1: -110, x2: 28, y2: 130, thickness: 8, color: '#e6e2d6', blocksLight: false },

  // --- Room #1: Kids Bedroom (x:-410..-70, y:-240..-70) ---
  { x1: -410, y1: -240, x2: -290, y2: -240, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -210, y1: -240, x2: -70, y2: -240, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -410, y1: -240, x2: -410, y2: -185, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -410, y1: -125, x2: -410, y2: -70, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -410, y1: -70, x2: -70, y2: -70, thickness: 12, color: WALL_COLOR_PLASTER },

  // --- Room #2: Linen Closet (x:-150..-70, y:-70..-10) tucked cleanly inside zero-void corner ---
  { x1: -150, y1: -70, x2: -150, y2: -10, thickness: 12, color: WALL_COLOR_PLASTER },
  { x1: -150, y1: -10, x2: -70, y2: -10, thickness: 12, color: WALL_COLOR_PLASTER },

  // --- Room #3: Bathroom (clean L-shape filling x:-260..-150, y:-70..100 + x:-150..-70, y:-10..100, ZERO leftover void!) ---
  { x1: -260, y1: -70, x2: -260, y2: 100, thickness: 12, color: WALL_COLOR_PLASTER },
  { x1: -260, y1: 100, x2: -70, y2: 100, thickness: 12, color: WALL_COLOR_PLASTER },

  // --- Walk-in Closet (fills entire West strip x:-410..-260, y:-70..100, zero void!) ---
  { x1: -410, y1: -70, x2: -410, y2: 100, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -410, y1: 100, x2: -338, y2: 100, thickness: 12, color: WALL_COLOR_PLASTER },
  { x1: -282, y1: 100, x2: -260, y2: 100, thickness: 12, color: WALL_COLOR_PLASTER },

  // --- Room #4: Master Bedroom (x:-410..-70, y:100..260) ---
  { x1: -410, y1: 100, x2: -410, y2: 152, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -410, y1: 214, x2: -410, y2: 260, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -410, y1: 260, x2: -222, y2: 260, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -160, y1: 260, x2: -138, y2: 260, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: -92, y1: 260, x2: -70, y2: 260, thickness: 14, color: WALL_COLOR_PLASTER },

  // Balcony railing (x:-410..-70, y:260..345)
  { x1: -410, y1: 345, x2: -70, y2: 345, thickness: 8, color: '#e6e2d6', blocksLight: false },
  { x1: -410, y1: 260, x2: -410, y2: 345, thickness: 8, color: '#e6e2d6', blocksLight: false },
  { x1: -70, y1: 260, x2: -70, y2: 345, thickness: 8, color: '#e6e2d6', blocksLight: false },

  // --- Room #5: Sewing Bedroom (x:110..450, y:30..260, wide doorway x:226..288) ---
  { x1: 110, y1: 30, x2: 226, y2: 30, thickness: 12, color: WALL_COLOR_PLASTER },
  { x1: 288, y1: 30, x2: 450, y2: 30, thickness: 12, color: WALL_COLOR_PLASTER },
  { x1: 110, y1: 260, x2: 215, y2: 260, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: 295, y1: 260, x2: 450, y2: 260, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: 450, y1: 30, x2: 450, y2: 168, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: 450, y1: 226, x2: 450, y2: 260, thickness: 14, color: WALL_COLOR_PLASTER },

  // --- Attached Fabric Storage Room (separated cleanly EAST of stairwell: x:136..350, y:-120..30!) ---
  { x1: 136, y1: -120, x2: 136, y2: 30, thickness: 12, color: WALL_COLOR_PLASTER },
  { x1: 136, y1: -120, x2: 350, y2: -120, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: 350, y1: -120, x2: 350, y2: -82, thickness: 14, color: WALL_COLOR_PLASTER },
  { x1: 350, y1: -22, x2: 350, y2: 30, thickness: 14, color: WALL_COLOR_PLASTER },
];

const atticWalls: Wall[] = [
  { x1: -410, y1: -520, x2: -410, y2: -280, thickness: 16, color: WALL_COLOR_ATTIC },
  { x1: -410, y1: -220, x2: -410, y2: 20, thickness: 16, color: WALL_COLOR_ATTIC },
  { x1: 450, y1: -520, x2: 450, y2: -280, thickness: 16, color: WALL_COLOR_ATTIC },
  { x1: 450, y1: -220, x2: 450, y2: 20, thickness: 16, color: WALL_COLOR_ATTIC },
  { x1: -410, y1: -520, x2: -200, y2: -520, thickness: 16, color: WALL_COLOR_ATTIC },
  { x1: -140, y1: -520, x2: 160, y2: -520, thickness: 16, color: WALL_COLOR_ATTIC },
  { x1: 220, y1: -520, x2: 450, y2: -520, thickness: 16, color: WALL_COLOR_ATTIC },
  { x1: -410, y1: 20, x2: 450, y2: 20, thickness: 16, color: WALL_COLOR_ATTIC },

  // Attic stairwell safety railings (NORTH top edge y=-420 is WIDE OPEN!)
  { x1: -56, y1: -420, x2: -56, y2: -240, thickness: 8, color: '#7b5532', blocksLight: false },
  { x1: 22, y1: -420, x2: 22, y2: -240, thickness: 8, color: '#7b5532', blocksLight: false },
  { x1: -56, y1: -240, x2: 22, y2: -240, thickness: 8, color: '#7b5532', blocksLight: false },
];

const RAW_FLOORS: Record<FloorId, FloorData> = {
  f1: {
    id: 'f1',
    name: 'Tầng 1',
    exteriorMode: 'forest',
    zones: [
      { x: -410, y: 260, w: 860, h: 105, style: 'porch' },
      { x: -70, y: -240, w: 180, h: 500, style: 'wood' },
      { x: 110, y: 30, w: 340, h: 230, style: 'wood_dark' },
      { x: 110, y: -120, w: 220, h: 150, style: 'wood_dark' },
      { x: 110, y: -240, w: 300, h: 120, style: 'wood_dark' },
      { x: -410, y: -20, w: 340, h: 280, style: 'wood_dark' },
      { x: -410, y: -240, w: 340, h: 220, style: 'wood' },
      { x: -740, y: -225, w: 330, h: 190, style: 'stone' },
      { x: -360, y: -530, w: 600, h: 290, style: 'wood_dark' },
    ],
    rugs: [
      { x: -48, y: -225, w: 54, h: 430, style: 'runner' },
      { x: 185, y: 95, w: 170, h: 125, style: 'tan' },
      { x: 245, y: 125, w: 92, h: 72, style: 'cowhide' },
      { x: -345, y: 55, w: 205, h: 150, style: 'persian' },
      { x: -85, y: -455, w: 215, h: 160, style: 'persian' },
      { x: 252, y: -232, w: 62, h: 32, style: 'doormat' },
      { x: 146, y: -62, w: 38, h: 66, style: 'bath_mat' },
    ],
    walls: f1Walls,
    windows: [
      { x1: 205, y1: 260, x2: 285, y2: 260, curtains: 'both', side: 'south' },
      { x1: 450, y1: 62, x2: 450, y2: 116, curtains: 'both', side: 'east' },
      { x1: 450, y1: 174, x2: 450, y2: 228, curtains: 'both', side: 'east' },
      { x1: 410, y1: -210, x2: 410, y2: -150, curtains: 'both', side: 'east' },
      { x1: -345, y1: 260, x2: -275, y2: 260, curtains: 'both', side: 'south' },
      { x1: -205, y1: 260, x2: -135, y2: 260, curtains: 'both', side: 'south' },
      { x1: -410, y1: 18, x2: -410, y2: 76, curtains: 'both', side: 'west' },
      { x1: -410, y1: 164, x2: -410, y2: 222, curtains: 'both', side: 'west' },
      { x1: -330, y1: -240, x2: -260, y2: -240, curtains: 'both', side: 'north' },
      { x1: -706, y1: -225, x2: -444, y2: -225, curtains: 'none', side: 'north' },
      { x1: -706, y1: -35, x2: -444, y2: -35, curtains: 'none', side: 'south' },
      { x1: -740, y1: -205, x2: -740, y2: -162, curtains: 'none', side: 'west' },
      { x1: -740, y1: -98, x2: -740, y2: -55, curtains: 'none', side: 'west' },
      { x1: -360, y1: -475, x2: -360, y2: -415, curtains: 'both', side: 'west' },
      { x1: -360, y1: -335, x2: -360, y2: -275, curtains: 'both', side: 'west' },
      { x1: 240, y1: -485, x2: 240, y2: -425, curtains: 'both', side: 'east' },
      { x1: 240, y1: -370, x2: 240, y2: -310, curtains: 'both', side: 'east' },
    ],
    stairOpenings: [
      { x: 28, y: -110, w: 80, h: 220, stairId: 'stairs_basement', fromUpper: true },
    ],
    lamps: [
      { x: -20, y: 150, radius: 140, color: 'rgba(255, 226, 155, 0.24)', intensity: 0.78 },
      { x: -20, y: -140, radius: 145, color: 'rgba(255, 226, 155, 0.24)', intensity: 0.78 },
      { x: -55, y: 0, radius: 105, color: 'rgba(255, 214, 130, 0.24)', intensity: 0.72 },
      // Living Room
      { x: 280, y: 145, radius: 220, color: 'rgba(255, 228, 165, 0.22)', intensity: 0.85 },
      // Laundry & Mudroom
      { x: 220, y: -45, radius: 150, color: 'rgba(255, 232, 180, 0.2)', intensity: 0.72 },
      { x: 260, y: -180, radius: 170, color: 'rgba(255, 228, 168, 0.22)', intensity: 0.76 },
      // Piano Room
      { x: -245, y: 120, radius: 220, color: 'rgba(255, 224, 152, 0.22)', intensity: 0.84 },
      { x: -95, y: 18, radius: 115, color: 'rgba(255, 222, 145, 0.24)', intensity: 0.7 },
      // Kitchen & Sunroom
      { x: -245, y: -130, radius: 210, color: 'rgba(255, 232, 175, 0.22)', intensity: 0.82 },
      { x: -575, y: -130, radius: 225, color: 'rgba(255, 236, 190, 0.2)', intensity: 0.78 },
      // Back Den / TV Room
      { x: -60, y: -385, radius: 260, color: 'rgba(255, 226, 158, 0.22)', intensity: 0.84 },
      { x: -305, y: -380, radius: 140, color: 'rgba(255, 220, 140, 0.25)', intensity: 0.75 },
    ],
    furniture: [
      { kind: 'porch_post', x: -410, y: 365, w: 18, h: 18, solid: true },
      { kind: 'porch_post', x: -240, y: 365, w: 18, h: 18, solid: true },
      { kind: 'porch_post', x: -72, y: 365, w: 18, h: 18, solid: true },
      { kind: 'porch_post', x: 28, y: 365, w: 18, h: 18, solid: true },
      { kind: 'porch_post', x: 235, y: 365, w: 18, h: 18, solid: true },
      { kind: 'porch_post', x: 450, y: 365, w: 18, h: 18, solid: true },
      { kind: 'rocking_chair', x: -280, y: 306, w: 40, h: 42, solid: true },
      { kind: 'hammock', x: 285, y: 315, w: 130, h: 36, rotation: 0, solid: true },

      { kind: 'coat_rack', x: -52, y: 205, w: 28, h: 52, solid: true },
      { kind: 'wardrobe', x: -46, y: 146, w: 28, h: 48, solid: true },
      { kind: 'chair', x: -48, y: 5, w: 28, h: 28, rotation: Math.PI / 2, solid: true },
      { kind: 'table_side', x: -50, y: -42, w: 28, h: 34, solid: true },
      { kind: 'chest_green', x: -50, y: -96, w: 30, h: 48, solid: true },
      { kind: 'planks', x: 18, y: 80, w: 14, h: 42, solid: false },

      { kind: 'fireplace_stone', x: 432, y: 145, w: 32, h: 78, solid: true },
      { kind: 'plant_fern', x: 416, y: 215, w: 30, h: 30, solid: false },
      { kind: 'bookshelf', x: 375, y: 48, w: 72, h: 26, solid: true },
      { kind: 'planks', x: 370, y: 74, w: 48, h: 12, solid: false },
      { kind: 'desk_secretary', x: 255, y: 54, w: 58, h: 34, solid: true },
      { kind: 'chair', x: 255, y: 82, w: 28, h: 28, rotation: -Math.PI / 2, solid: true },
      { kind: 'plant_basket', x: 140, y: 58, w: 34, h: 34, solid: false },
      { kind: 'armchair_cream', x: 212, y: 128, w: 48, h: 48, rotation: 0.35, solid: true },
      { kind: 'table_side', x: 205, y: 168, w: 28, h: 28, solid: true },
      { kind: 'armchair_cream', x: 222, y: 205, w: 48, h: 48, rotation: -0.35, solid: true },
      { kind: 'ottoman', x: 300, y: 160, w: 42, h: 42, solid: true },
      { kind: 'wardrobe', x: 356, y: 234, w: 54, h: 28, solid: true },
      { kind: 'picture', x: 120, y: 95, w: 6, h: 26, solid: false },
      { kind: 'picture', x: 120, y: 132, w: 6, h: 26, solid: false },

      { kind: 'sink_utility', x: 136, y: -2, w: 34, h: 36, solid: true },
      { kind: 'washer', x: 136, y: -44, w: 38, h: 38, solid: true },
      { kind: 'dryer', x: 136, y: -86, w: 38, h: 38, solid: true },
      { kind: 'water_heater', x: 136, y: -108, w: 28, h: 28, solid: true },
      { kind: 'rack_metal', x: 298, y: -42, w: 34, h: 98, solid: true },
      { kind: 'wardrobe', x: 232, y: 6, w: 52, h: 26, solid: true },

      { kind: 'wardrobe', x: 356, y: -140, w: 72, h: 34, solid: true },
      { kind: 'planks', x: 220, y: -222, w: 36, h: 12, solid: false },

      { kind: 'fireplace_brick', x: -392, y: 120, w: 32, h: 78, solid: true },
      { kind: 'piano', x: -245, y: 6, w: 86, h: 38, solid: true },
      { kind: 'stool', x: -245, y: 40, w: 28, h: 22, solid: true },
      { kind: 'table_side', x: -94, y: 18, w: 30, h: 30, solid: true },
      { kind: 'plant_basket', x: -125, y: 10, w: 30, h: 30, solid: false },
      { kind: 'sofa_cream', x: -245, y: 78, w: 126, h: 46, rotation: Math.PI, solid: true },
      { kind: 'trunk_brown', x: -245, y: 130, w: 68, h: 34, solid: true },
      { kind: 'sofa_cream', x: -245, y: 184, w: 126, h: 46, rotation: 0, solid: true },
      { kind: 'ottoman', x: -338, y: 162, w: 28, h: 28, solid: true },
      { kind: 'wardrobe', x: -96, y: 218, w: 30, h: 52, solid: true },

      { kind: 'fridge', x: -108, y: -48, w: 46, h: 46, solid: true },
      { kind: 'counter', x: -182, y: -42, w: 94, h: 36, solid: true },
      { kind: 'stove', x: -258, y: -42, w: 48, h: 38, solid: true },
      { kind: 'counter', x: -306, y: -42, w: 42, h: 36, solid: true },
      { kind: 'sink_farm', x: -362, y: -42, w: 58, h: 38, solid: true },
      { kind: 'counter', x: -335, y: -214, w: 72, h: 32, solid: true },
      { kind: 'wardrobe', x: -386, y: -212, w: 28, h: 50, solid: true },
      { kind: 'table_dining_6', x: -240, y: -130, w: 132, h: 66, solid: true },

      { kind: 'table_banquet_8', x: -575, y: -130, w: 196, h: 72, solid: true },
      { kind: 'credenza', x: -575, y: -56, w: 108, h: 28, solid: true },
      { kind: 'wardrobe', x: -708, y: -206, w: 48, h: 26, solid: true },
      { kind: 'plant_fern', x: -438, y: -198, w: 30, h: 30, solid: false },
      { kind: 'plant_basket', x: -438, y: -62, w: 32, h: 32, solid: false },

      { kind: 'fireplace_white', x: -60, y: -512, w: 78, h: 32, solid: true },
      { kind: 'tv_crt', x: 210, y: -400, w: 34, h: 52, solid: true },
      { kind: 'credenza', x: 214, y: -290, w: 28, h: 64, solid: true },
      { kind: 'wardrobe', x: 196, y: -502, w: 54, h: 28, solid: true },
      { kind: 'chair', x: 186, y: -262, w: 26, h: 26, rotation: 0, solid: true },
      { kind: 'chair', x: 186, y: -322, w: 26, h: 26, rotation: 0, solid: true },
      { kind: 'sofa_leather', x: 42, y: -378, w: 48, h: 126, rotation: 0, solid: true },
      { kind: 'table_console', x: -6, y: -378, w: 26, h: 108, solid: true },
      { kind: 'armchair_leather', x: -308, y: -445, w: 50, h: 50, rotation: 0.4, solid: true },
      { kind: 'table_side', x: -316, y: -380, w: 32, h: 32, solid: true },
      { kind: 'bookshelf', x: -338, y: -315, w: 28, h: 72, solid: true },
    ],
  },

  basement: {
    id: 'basement',
    name: 'Tầng hầm',
    exteriorMode: 'earth_void',
    zones: [
      { x: -420, y: -260, w: 840, h: 520, style: 'concrete' },
    ],
    rugs: [],
    walls: basementWalls,
    windows: [],
    stairOpenings: [],
    lamps: [
      { x: 68, y: 120, radius: 195, color: 'rgba(255, 226, 155, 0.22)', intensity: 0.8 },
      { x: 180, y: -80, radius: 185, color: 'rgba(255, 224, 150, 0.18)', intensity: 0.68 },
      { x: -315, y: -120, radius: 165, color: 'rgba(255, 214, 128, 0.26)', intensity: 0.82 },
      { x: -80, y: 120, radius: 180, color: 'rgba(255, 224, 150, 0.18)', intensity: 0.68 },
    ],
    furniture: [
      { kind: 'column_wood', x: -160, y: -90, w: 24, h: 24, solid: true },
      { kind: 'column_wood', x: -160, y: 90, w: 24, h: 24, solid: true },
      { kind: 'column_wood', x: 240, y: -90, w: 24, h: 24, solid: true },
      { kind: 'column_wood', x: 240, y: 90, w: 24, h: 24, solid: true },
      { kind: 'breaker_box', x: 68, y: 244, w: 58, h: 16, solid: true },
      { kind: 'green_tank', x: 185, y: 215, w: 42, h: 42, solid: true },
      { kind: 'toolbox_table', x: 280, y: 222, w: 62, h: 36, solid: true },
      { kind: 'wardrobe', x: 368, y: 222, w: 64, h: 34, solid: true },
      { kind: 'wardrobe', x: -295, y: 228, w: 54, h: 28, solid: true },
      { kind: 'furnace', x: -85, y: 120, w: 68, h: 68, solid: true },
      { kind: 'rack_wood', x: -375, y: 140, w: 38, h: 102, solid: true },
      { kind: 'crate', x: -245, y: 205, w: 36, h: 36, solid: true },
      { kind: 'crate', x: 140, y: -185, w: 36, h: 36, solid: true },
      { kind: 'trunk_brown', x: -80, y: -210, w: 74, h: 38, solid: true },
      { kind: 'planks', x: 20, y: 228, w: 42, h: 14, solid: false },
      { kind: 'bulkhead_stairs', x: 378, y: -110, w: 68, h: 120, solid: true },
      { kind: 'radio_table', x: -325, y: -120, w: 76, h: 42, solid: true },
      { kind: 'wardrobe', x: -242, y: -210, w: 28, h: 52, solid: true },
      { kind: 'crate', x: -325, y: -62, w: 30, h: 30, solid: true },
      { kind: 'rack_wood', x: -395, y: -140, w: 30, h: 130, solid: true },
      { kind: 'rack_wood', x: -320, y: -238, w: 130, h: 30, solid: true },
    ],
  },

  f2: {
    id: 'f2',
    name: 'Tầng 2',
    exteriorMode: 'roof_void',
    zones: [
      // Hallway
      { x: -70, y: -240, w: 180, h: 500, style: 'wood' },
      // Kids Bedroom (#1 NW)
      { x: -410, y: -240, w: 340, h: 170, style: 'wood_light' },
      // Linen Closet (#2) tucked into corner
      { x: -150, y: -70, w: 80, h: 60, style: 'wood' },
      // Bathroom (#3) — clean tile covering ALL leftover space with zero void!
      { x: -260, y: -70, w: 110, h: 170, style: 'tile_bath' },
      { x: -150, y: -10, w: 80, h: 110, style: 'tile_bath' },
      // Walk-in Closet (West strip x:-410..-260, y:-70..100, zero void!)
      { x: -410, y: -70, w: 150, h: 170, style: 'wood' },
      // Master Bedroom (#4 SW)
      { x: -410, y: 100, w: 340, h: 160, style: 'wood_dark' },
      // Balcony outside Master Bedroom
      { x: -410, y: 260, w: 340, h: 85, style: 'balcony' },
      // Sewing Bedroom (#5 SE)
      { x: 110, y: 30, w: 340, h: 230, style: 'wood_dark' },
      // Fabric Storage Room (separated East of stairwell at x:136..350, y:-120..30!)
      { x: 136, y: -120, w: 214, h: 150, style: 'wood_dark' },
    ],
    rugs: [
      { x: -48, y: -210, w: 54, h: 430, style: 'runner' },
      { x: -225, y: -155, w: 98, h: 98, style: 'round_rag' },
      { x: -206, y: 36, w: 42, h: 28, style: 'bath_mat' },
      { x: -285, y: 148, w: 150, h: 100, style: 'persian' },
      { x: -362, y: 26, w: 56, h: 44, style: 'small_beige' },
      { x: 205, y: 105, w: 160, h: 115, style: 'persian' },
    ],
    walls: f2Walls,
    windows: [
      { x1: -45, y1: 260, x2: 35, y2: 260, curtains: 'both', side: 'south' },
      { x1: -290, y1: -240, x2: -210, y2: -240, curtains: 'both', side: 'north' },
      { x1: -410, y1: -185, x2: -410, y2: -125, curtains: 'both', side: 'west' },
      { x1: -410, y1: 152, x2: -410, y2: 214, curtains: 'both', side: 'west' },
      { x1: -138, y1: 260, x2: -92, y2: 260, curtains: 'both', side: 'south' },
      { x1: 215, y1: 260, x2: 295, y2: 260, curtains: 'both', side: 'south' },
      { x1: 450, y1: 168, x2: 450, y2: 226, curtains: 'both', side: 'east' },
      // Fabric Storage Room East window moved to x=350 matching wall
      { x1: 350, y1: -82, x2: 350, y2: -22, curtains: 'both', side: 'east' },
    ],
    stairOpenings: [
      { x: 28, y: -110, w: 80, h: 240, stairId: 'stairs_main', fromUpper: true },
    ],
    lamps: [
      // Hallway landing & south lamps
      { x: 66, y: -165, radius: 180, color: 'rgba(255, 224, 142, 0.28)', intensity: 0.86 },
      { x: 20, y: 120, radius: 165, color: 'rgba(255, 226, 155, 0.22)', intensity: 0.75 },
      // Kids bedroom
      { x: -240, y: -155, radius: 195, color: 'rgba(255, 224, 152, 0.22)', intensity: 0.8 },
      { x: -372, y: -102, radius: 115, color: 'rgba(255, 220, 140, 0.24)', intensity: 0.72 },
      // Bathroom & Walk-in Closet
      { x: -175, y: 40, radius: 145, color: 'rgba(255, 238, 198, 0.22)', intensity: 0.78 },
      { x: -335, y: 15, radius: 135, color: 'rgba(255, 226, 160, 0.2)', intensity: 0.72 },
      // Master bedroom
      { x: -222, y: 170, radius: 200, color: 'rgba(255, 224, 152, 0.22)', intensity: 0.82 },
      { x: -292, y: 122, radius: 115, color: 'rgba(255, 220, 140, 0.25)', intensity: 0.72 },
      // Sewing bedroom & Fabric storage
      { x: 280, y: 145, radius: 205, color: 'rgba(255, 224, 152, 0.22)', intensity: 0.82 },
      { x: 244, y: -45, radius: 150, color: 'rgba(255, 228, 165, 0.2)', intensity: 0.72 },
    ],
    furniture: [
      // Hallway props (plenty of clear landing space north of stairs top at y=-110)
      { kind: 'table_side', x: 66, y: -208, w: 34, h: 34, solid: true },
      { kind: 'wardrobe', x: 84, y: -158, w: 26, h: 48, solid: true },
      { kind: 'planks', x: 28, y: -222, w: 14, h: 36, solid: false },
      { kind: 'chest_green', x: -50, y: 105, w: 28, h: 44, solid: true },
      { kind: 'chair', x: -46, y: 228, w: 28, h: 28, rotation: Math.PI / 2, solid: true },

      // Room #1: Kids Bedroom
      { kind: 'bed_single_red', x: -322, y: -118, w: 94, h: 52, solid: true },
      { kind: 'table_side', x: -380, y: -102, w: 28, h: 28, solid: true },
      { kind: 'shelf_toys', x: -250, y: -218, w: 72, h: 24, solid: true },
      { kind: 'desk_secretary', x: -120, y: -218, w: 48, h: 28, solid: true },
      { kind: 'chair', x: -120, y: -194, w: 24, h: 24, rotation: -Math.PI / 2, solid: true },
      { kind: 'wardrobe', x: -94, y: -102, w: 30, h: 56, solid: true },
      { kind: 'planks', x: -388, y: -218, w: 14, h: 40, solid: false },

      // Room #2: Linen Closet
      { kind: 'shelf_linen', x: -130, y: -40, w: 30, h: 44, solid: true },

      // Room #3: Bathroom (clawfoot tub in West alcove, toilet near South wall)
      { kind: 'bathtub', x: -232, y: 15, w: 34, h: 72, solid: true },
      { kind: 'toilet', x: -162, y: 78, w: 26, h: 30, solid: true },
      { kind: 'wardrobe', x: -102, y: 74, w: 26, h: 42, solid: true },

      // Room #4: Master Bedroom (wardrobe moved cleanly north-west of door so doorway is 100% open!)
      { kind: 'fireplace_white', x: -392, y: 128, w: 30, h: 56, solid: true },
      { kind: 'bed_double_red', x: -222, y: 158, w: 72, h: 90, solid: true },
      { kind: 'trunk_arched', x: -222, y: 215, w: 58, h: 30, solid: true },
      { kind: 'table_side', x: -288, y: 126, w: 30, h: 30, solid: true },
      { kind: 'wardrobe', x: -132, y: 118, w: 58, h: 30, solid: true },
      { kind: 'dresser', x: -94, y: 224, w: 30, h: 54, solid: true },
      { kind: 'stool', x: -124, y: 224, w: 22, h: 22, solid: true },

      // Walk-in Closet (x:-410..-260, y:-70..100)
      { kind: 'clothes_rack', x: -335, y: -48, w: 108, h: 22, solid: true },
      { kind: 'wardrobe', x: -388, y: -4, w: 26, h: 48, solid: true },
      { kind: 'boots', x: -286, y: 18, w: 18, h: 16, solid: false },
      { kind: 'stool', x: -372, y: 42, w: 22, h: 22, solid: true },

      // Balcony posts
      { kind: 'porch_post', x: -410, y: 345, w: 16, h: 16, solid: true },
      { kind: 'porch_post', x: -240, y: 345, w: 16, h: 16, solid: true },
      { kind: 'porch_post', x: -70, y: 345, w: 16, h: 16, solid: true },

      // Room #5: Sewing Bedroom (wide clear corridor to Fabric Storage door at x:226..288, y=30)
      { kind: 'fireplace_white', x: 432, y: 112, w: 32, h: 68, solid: true },
      { kind: 'mannequin', x: 418, y: 168, w: 22, h: 22, solid: true },
      { kind: 'bed_double_red', x: 356, y: 102, w: 74, h: 92, solid: true },
      { kind: 'chest_green', x: 356, y: 166, w: 54, h: 28, solid: true },
      { kind: 'table_side', x: 404, y: 60, w: 30, h: 30, solid: true },
      { kind: 'table_sewing', x: 174, y: 58, w: 54, h: 30, solid: true },
      { kind: 'chair', x: 174, y: 84, w: 26, h: 26, rotation: -Math.PI / 2, solid: true },
      { kind: 'wardrobe', x: 136, y: 92, w: 30, h: 52, solid: true },
      { kind: 'chair', x: 136, y: 134, w: 26, h: 26, rotation: 0, solid: true },

      // Fabric Storage Room (x:136..350, y:-120..30, wide open straight north of door!)
      { kind: 'rack_fabric', x: 244, y: -98, w: 118, h: 30, solid: true },
      { kind: 'clothes_rack', x: 160, y: -74, w: 24, h: 58, solid: true },
      { kind: 'wardrobe', x: 160, y: -12, w: 26, h: 46, solid: true },
      { kind: 'boxes', x: 330, y: -26, w: 30, h: 26, solid: true },
      { kind: 'planks', x: 320, y: -98, w: 14, h: 42, solid: false },
    ],
  },

  attic: {
    id: 'attic',
    name: 'Gác xép',
    exteriorMode: 'roof_void',
    zones: [
      { x: -410, y: -520, w: 860, h: 540, style: 'wood_light' },
    ],
    rugs: [],
    walls: atticWalls,
    windows: [
      { x1: -410, y1: -280, x2: -410, y2: -220, curtains: 'both', side: 'west' },
      { x1: 450, y1: -280, x2: 450, y2: -220, curtains: 'both', side: 'east' },
      { x1: -200, y1: -520, x2: -140, y2: -520, curtains: 'none', side: 'north' },
      { x1: 160, y1: -520, x2: 220, y2: -520, curtains: 'none', side: 'north' },
    ],
    stairOpenings: [
      { x: -56, y: -420, w: 78, h: 180, stairId: 'stairs_attic', fromUpper: true },
    ],
    lamps: [
      { x: -16, y: -330, radius: 215, color: 'rgba(255, 224, 148, 0.24)', intensity: 0.82 },
      { x: -250, y: -250, radius: 205, color: 'rgba(255, 218, 138, 0.2)', intensity: 0.74 },
      { x: 250, y: -250, radius: 205, color: 'rgba(255, 218, 138, 0.2)', intensity: 0.74 },
    ],
    furniture: [
      { kind: 'chimney_brick', x: -386, y: -155, w: 46, h: 68, solid: true },
      { kind: 'chimney_brick', x: 424, y: -365, w: 46, h: 68, solid: true },
      { kind: 'chimney_white', x: -135, y: -190, w: 58, h: 52, solid: true },
      { kind: 'table_work', x: 185, y: -200, w: 120, h: 52, solid: true },
      { kind: 'armchair_cream', x: -280, y: -120, w: 48, h: 48, rotation: 0.4, solid: true },
      { kind: 'trunk_brown', x: -230, y: -170, w: 68, h: 36, solid: true },
      { kind: 'armchair_cream', x: -190, y: -280, w: 48, h: 48, rotation: -0.35, solid: true },
      { kind: 'trunk_arched', x: -335, y: -340, w: 48, h: 34, solid: true },
      { kind: 'camp_cot', x: 280, y: -420, w: 96, h: 44, solid: true },
      { kind: 'gun_crate', x: 315, y: -280, w: 64, h: 38, solid: true, label: 'Thùng súng' },
      { kind: 'wardrobe', x: -320, y: -250, w: 32, h: 52, solid: true },
      { kind: 'chest_green', x: 110, y: -95, w: 58, h: 32, solid: true },
      { kind: 'crate', x: 175, y: -145, w: 34, h: 34, solid: true },
      { kind: 'crate', x: 215, y: -125, w: 34, h: 34, solid: true },
      { kind: 'boxes', x: -360, y: -470, w: 48, h: 42, solid: true },
      { kind: 'boxes', x: -240, y: -480, w: 42, h: 36, solid: true },
      { kind: 'boxes', x: 60, y: -480, w: 42, h: 36, solid: true },
      { kind: 'boxes', x: 380, y: -470, w: 48, h: 42, solid: true },
      { kind: 'boxes', x: 375, y: -40, w: 52, h: 44, solid: true },
      { kind: 'boxes', x: -345, y: -40, w: 46, h: 40, solid: true },
    ],
  },
};

/**
 * Scale all rooms, walls, windows, rugs, and furniture positions by 1.2x,
 * while deliberately KEEPING furniture sizes (w, h) UNSCALED (1.0x)
 * so doorways and corridors have generous walking clearance!
 */
function scaleFloorData(f: FloorData, s: number): FloorData {
  return {
    ...f,
    zones: f.zones.map((z) => ({ ...z, x: z.x * s, y: z.y * s, w: z.w * s, h: z.h * s })),
    rugs: f.rugs.map((r) => ({ ...r, x: r.x * s, y: r.y * s, w: r.w * s, h: r.h * s })),
    walls: f.walls.map((w) => ({
      ...w,
      x1: w.x1 * s,
      y1: w.y1 * s,
      x2: w.x2 * s,
      y2: w.y2 * s,
    })),
    windows: f.windows.map((win) => ({
      ...win,
      x1: win.x1 * s,
      y1: win.y1 * s,
      x2: win.x2 * s,
      y2: win.y2 * s,
    })),
    stairOpenings: f.stairOpenings.map((o) => ({
      ...o,
      x: o.x * s,
      y: o.y * s,
      w: o.w * s,
      h: o.h * s,
    })),
    lamps: f.lamps.map((l) => ({
      ...l,
      x: l.x * s,
      y: l.y * s,
      radius: l.radius * s,
    })),
    furniture: f.furniture.map((furn) => ({
      ...furn,
      x: furn.x * s,
      y: furn.y * s,
      // w and h stay UNSCALED as requested!
    })),
  };
}

export const FLOORS: Record<FloorId, FloorData> = {
  f1: scaleFloorData(RAW_FLOORS.f1, WORLD_SCALE),
  basement: scaleFloorData(RAW_FLOORS.basement, WORLD_SCALE),
  f2: scaleFloorData(RAW_FLOORS.f2, WORLD_SCALE),
  attic: scaleFloorData(RAW_FLOORS.attic, WORLD_SCALE),
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isInsideHouseClearance(x: number, y: number, pad: number): boolean {
  const s = WORLD_SCALE;
  if (x >= -410 * s - pad && x <= 450 * s + pad && y >= -240 * s - pad && y <= 365 * s + pad) return true;
  if (x >= -740 * s - pad && x <= -410 * s + pad && y >= -225 * s - pad && y <= -35 * s + pad) return true;
  if (x >= -360 * s - pad && x <= 240 * s + pad && y >= -530 * s - pad && y <= -240 * s + pad) return true;
  if (x >= -95 * s && x <= 55 * s && y >= 365 * s && y <= 840 * s) return true;
  if (x >= -270 * s && x <= 170 * s && y >= -680 * s && y <= -530 * s) return true;
  if (x >= -930 * s && x <= -740 * s && y >= -190 * s && y <= -70 * s) return true;
  if (x >= 210 * s && x <= 360 * s && y >= -380 * s && y <= -240 * s) return true;
  return false;
}

export function generateForest(): TreeDef[] {
  const rng = mulberry32(20261223);
  const trees: TreeDef[] = [];
  const cx = BASEMENT_DOOR_POS.x;
  const cy = BASEMENT_DOOR_POS.y;
  const innerClearR = FOREST_RADIUS_PX; // Completely empty open yard inside 12 cells!
  const outerForestR = FOREST_RADIUS_PX + 720; // Lush dense forest belt outside radius 12

  // Solid front treeline ring right along the outer edge of the 12-cell clearing
  const ringCount = 68;
  for (let i = 0; i < ringCount; i++) {
    const angle = (i / ringCount) * Math.PI * 2 + (rng() - 0.5) * 0.04;
    const r = 52 + rng() * 18;
    const dist = innerClearR + r + rng() * 28;
    const x = cx + Math.cos(angle) * dist;
    const y = cy + Math.sin(angle) * dist;
    trees.push({
      x,
      y,
      r,
      trunkR: 13,
      kind: i % 4 === 0 ? 'oak' : 'pine',
      seed: rng() * 1000,
    });
  }

  // Dense multi-row forest strictly OUTSIDE the 12-cell radius
  let attempts = 0;
  const targetTotal = 460;

  while (trees.length < targetTotal && attempts < 7000) {
    attempts++;
    const dist = innerClearR + 55 + rng() * (outerForestR - innerClearR - 55);
    const angle = rng() * Math.PI * 2;
    const x = cx + Math.cos(angle) * dist;
    const y = cy + Math.sin(angle) * dist;

    if (isInsideHouseClearance(x, y, 80)) continue;

    const kindRoll = rng();
    const kind: TreeDef['kind'] =
      kindRoll < 0.7 ? 'pine' : kindRoll < 0.92 ? 'oak' : 'bush';
    const r =
      kind === 'pine'
        ? 40 + rng() * 24
        : kind === 'oak'
        ? 46 + rng() * 24
        : 22 + rng() * 12;
    const trunkR = kind === 'bush' ? 6 : 11 + rng() * 5;

    // Ensure canopy never intrudes inside the open 12-cell clearing
    if (dist - r < innerClearR) continue;

    let overlaps = false;
    for (let i = 0; i < trees.length; i++) {
      const other = trees[i];
      const minDist = (r + other.r) * (kind === 'bush' || other.kind === 'bush' ? 0.68 : 0.8);
      const dx = x - other.x;
      const dy = y - other.y;
      if (dx * dx + dy * dy < minDist * minDist) {
        overlaps = true;
        break;
      }
    }
    if (overlaps) continue;

    trees.push({ x, y, r, trunkR, kind, seed: rng() * 1000 });
  }

  return trees;
}

function pointToSegmentDist(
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

function isValidBatterySpot(
  x: number,
  y: number,
  floor: FloorData,
  existingOnFloor: BatteryPickup[]
): boolean {
  // Keep away from player spawn on Floor 1
  if (floor.id === 'f1' && Math.hypot(x - -21 * WORLD_SCALE, y - 212 * WORLD_SCALE) < 95) {
    return false;
  }

  // Keep away from walls
  for (const w of floor.walls) {
    const minDist = (w.thickness ?? 12) / 2 + 24;
    if (pointToSegmentDist(x, y, w.x1, w.y1, w.x2, w.y2) < minDist) {
      return false;
    }
  }

  // Keep away from windows
  for (const win of floor.windows) {
    if (pointToSegmentDist(x, y, win.x1, win.y1, win.x2, win.y2) < 28) {
      return false;
    }
  }

  // Keep clear of solid furniture bounding boxes
  for (const f of floor.furniture) {
    if (!f.solid) continue;
    const hw = f.w / 2 + 18;
    const hh = f.h / 2 + 18;
    if (Math.abs(x - f.x) < hw && Math.abs(y - f.y) < hh) {
      return false;
    }
  }

  // Keep clear of staircases on this floor
  for (const st of STAIRS) {
    if (st.lowerFloor === floor.id || st.upperFloor === floor.id) {
      if (x >= st.x - 16 && x <= st.x + st.w + 16 && y >= st.y - 16 && y <= st.y + st.h + 16) {
        return false;
      }
    }
  }

  // Spread batteries out across rooms
  for (const b of existingOnFloor) {
    if (Math.hypot(x - b.x, y - b.y) < 165) {
      return false;
    }
  }

  return true;
}

/**
 * Randomly scatter flashlight batteries across valid interior walkable floor spots
 * on all 4 floors on every run.
 */
export function generateRandomBatteries(): BatteryPickup[] {
  const counts: Record<FloorId, number> = {
    basement: 2,
    f1: 3,
    f2: 2,
    attic: 2,
  };

  const fallbacks: Record<FloorId, Array<[number, number]>> = {
    basement: [
      [-180, 120],
      [180, 120],
    ],
    f1: [
      [-210, 40],
      [220, 30],
      [-160, -350],
    ],
    f2: [
      [-175, 130],
      [210, 100],
    ],
    attic: [
      [-200, 0],
      [180, -40],
    ],
  };

  const pickups: BatteryPickup[] = [];
  let seq = 1;

  for (const floorId of ['basement', 'f1', 'f2', 'attic'] as FloorId[]) {
    const floor = FLOORS[floorId];
    const target = counts[floorId];
    const interiorZones = floor.zones.filter(
      (z) => z.style !== 'porch' && z.style !== 'balcony' && z.w >= 90 && z.h >= 90
    );
    const onFloor: BatteryPickup[] = [];

    let attempts = 0;
    while (onFloor.length < target && attempts < 1400) {
      attempts++;
      const z = interiorZones[Math.floor(Math.random() * interiorZones.length)];
      if (!z) break;
      const pad = 28;
      const x = z.x + pad + Math.random() * Math.max(10, z.w - pad * 2);
      const y = z.y + pad + Math.random() * Math.max(10, z.h - pad * 2);
      if (!isValidBatterySpot(x, y, floor, onFloor)) continue;

      const item: BatteryPickup = {
        id: `bat_${floorId}_${seq++}`,
        floor: floorId,
        x,
        y,
      };
      onFloor.push(item);
    }

    // Safety fallback if any floor couldn't place all randomly
    for (let i = 0; i < fallbacks[floorId].length && onFloor.length < target; i++) {
      const [fx, fy] = fallbacks[floorId][i];
      onFloor.push({
        id: `bat_${floorId}_${seq++}`,
        floor: floorId,
        x: fx * WORLD_SCALE,
        y: fy * WORLD_SCALE,
      });
    }

    pickups.push(...onFloor);
  }

  return pickups;
}

/**
 * Randomly scatter strictly 8 wooden planks across valid interior floor spots
 * across all 4 floors (2 per floor).
 */
export function generateRandomPlanks(existingBatteries: BatteryPickup[]): PlankPickup[] {
  const counts: Record<FloorId, number> = {
    basement: 2,
    f1: 2,
    f2: 2,
    attic: 2,
  };

  const fallbacks: Record<FloorId, Array<[number, number]>> = {
    basement: [
      [140, 210],
      [-230, 175],
    ],
    f1: [
      [270, 145],
      [-310, -80],
    ],
    f2: [
      [215, 195],
      [-230, -135],
    ],
    attic: [
      [150, -165],
      [-185, 85],
    ],
  };

  const pickups: PlankPickup[] = [];
  let seq = 1;

  for (const floorId of ['basement', 'f1', 'f2', 'attic'] as FloorId[]) {
    const floor = FLOORS[floorId];
    const target = counts[floorId];
    const interiorZones = floor.zones.filter(
      (z) => z.style !== 'porch' && z.style !== 'balcony' && z.w >= 90 && z.h >= 90
    );
    const batsOnFloor = existingBatteries.filter((b) => b.floor === floorId);
    const onFloor: PlankPickup[] = [];

    let attempts = 0;
    while (onFloor.length < target && attempts < 1400) {
      attempts++;
      const z = interiorZones[Math.floor(Math.random() * interiorZones.length)];
      if (!z) break;
      const pad = 34;
      const x = z.x + pad + Math.random() * Math.max(10, z.w - pad * 2);
      const y = z.y + pad + Math.random() * Math.max(10, z.h - pad * 2);
      const combined = [
        ...batsOnFloor.map((b) => ({ id: b.id, floor: b.floor, x: b.x, y: b.y })),
        ...onFloor.map((p) => ({ id: p.id, floor: p.floor, x: p.x, y: p.y })),
      ];
      if (!isValidBatterySpot(x, y, floor, combined)) continue;

      onFloor.push({
        id: `plank_${floorId}_${seq++}`,
        floor: floorId,
        x,
        y,
      });
    }

    for (let i = 0; i < fallbacks[floorId].length && onFloor.length < target; i++) {
      const [fx, fy] = fallbacks[floorId][i];
      onFloor.push({
        id: `plank_${floorId}_${seq++}`,
        floor: floorId,
        x: fx * WORLD_SCALE,
        y: fy * WORLD_SCALE,
      });
    }

    pickups.push(...onFloor);
  }

  return pickups;
}

/**
 * Randomly spawn 1 golden key on basement, f1, or f2 (never attic)
 * to unlock the gun crate on the attic floor.
 */
export function generateRandomKey(
  existingBatteries: BatteryPickup[],
  existingPlanks: PlankPickup[]
): KeyPickup {
  const candidateFloors: FloorId[] = ['basement', 'f1', 'f2'];
  const fallbacks: Record<'basement' | 'f1' | 'f2', [number, number]> = {
    basement: [-270, 155],
    f1: [-295, 130],
    f2: [-215, -145],
  };

  for (let tries = 0; tries < 500; tries++) {
    const floorId = candidateFloors[Math.floor(Math.random() * candidateFloors.length)];
    const floor = FLOORS[floorId];
    const interiorZones = floor.zones.filter(
      (z) => z.style !== 'porch' && z.style !== 'balcony' && z.w >= 90 && z.h >= 90
    );
    const z = interiorZones[Math.floor(Math.random() * interiorZones.length)];
    if (!z) continue;
    const pad = 34;
    const x = z.x + pad + Math.random() * Math.max(10, z.w - pad * 2);
    const y = z.y + pad + Math.random() * Math.max(10, z.h - pad * 2);
    const combined = [
      ...existingBatteries.filter((b) => b.floor === floorId).map((b) => ({ id: b.id, floor: b.floor, x: b.x, y: b.y })),
      ...existingPlanks.filter((p) => p.floor === floorId).map((p) => ({ id: p.id, floor: p.floor, x: p.x, y: p.y })),
    ];
    if (!isValidBatterySpot(x, y, floor, combined)) continue;
    return {
      id: `key_${floorId}_${Math.floor(Math.random() * 100000)}`,
      floor: floorId,
      x,
      y,
    };
  }

  const fbFloor = candidateFloors[Math.floor(Math.random() * candidateFloors.length)] as 'basement' | 'f1' | 'f2';
  const [fx, fy] = fallbacks[fbFloor];
  return {
    id: `key_${fbFloor}_fb`,
    floor: fbFloor,
    x: fx * WORLD_SCALE,
    y: fy * WORLD_SCALE,
  };
}

/** Fixed medical bandage station inside Floor 2 Sewing Bedroom (right next to the sewing table) */
export const SEWING_ROOM_BANDAGE_POS = {
  floor: 'f2' as FloorId,
  x: 212 * WORLD_SCALE,
  y: 112 * WORLD_SCALE,
};



