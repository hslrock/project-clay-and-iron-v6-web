import { Lang } from '../i18n';
import { ITEMS } from '../data/items';
import { TECH_NODES, getTechById } from '../data/techTree';
import { BUILDINGS, StationType } from '../data/buildings';

export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';
export type WeatherId = 'clear' | 'rain' | 'after_rain' | 'frost';

export interface PlacedBuilding {
  id: string;
  type: StationType;
  tx: number;
  tz: number;
}

export interface RettingJob {
  startedAtMs: number;
  /** 12 hours real-time to reach 80% optimal; >15 hours (>100%) rots! */
  durationOptimalMs: number;
  scraped: boolean;
  sTwisted: boolean;
  zPlied: boolean;
}

export interface KilnJob {
  clayType: 'fine' | 'sandy';
  temperAdded: boolean;
  burnished: boolean;
  dryingStartedAtMs: number;
  /** 12 hours real-time to drop moisture from 100% to <=12% */
  firingTempC: number;
  firingState: 'prep' | 'drying' | 'firing' | 'done';
}

export interface CharcoalJob {
  startedAtMs: number;
  /** 12h carbonize + 6h cool = 18h total */
  phase: 'sealed' | 'cooling' | 'ready';
}

export interface FurnaceState {
  tempC: number;
  coReducing: boolean;
  copperBrittleness: number; // 0-100; hammering raises it, >85 cracks unless annealed
  copperProgress: number; // 0-100
}

export interface CellarState {
  wallsCharred: boolean;
  storedMeals: number;
  claySealed: boolean;
}

export interface TechProgress {
  progress: number; // 0..100
  eurekaTriggered: boolean;
  completed: boolean;
}

export interface GameState {
  version: number;
  lang: Lang;
  masterVolume: number;
  sfxVolume: number;
  worldStartMs: number;
  timeOffsetMs: number;
  lastActiveMs: number;
  weather: WeatherId;

  // Vitals (offline-safe: never kills player while closed)
  hp: number;
  warmth: number;
  food: number;
  water: number;

  inventory: Record<string, number>;
  buildings: PlacedBuilding[];
  hearthLit: boolean;

  activeTechId: string | null;
  techs: Record<string, TechProgress>;

  retting: RettingJob | null;
  kiln: KilnJob | null;
  charcoal: CharcoalJob | null;
  furnace: FurnaceState;
  cellar: CellarState;
}

const STORAGE_KEY = 'ci_v6_save_v1';
export const MS_PER_HOUR = 3600 * 1000;
export const MS_PER_DAY = 24 * MS_PER_HOUR;
export const DAYS_PER_SEASON = 7;

export function createInitialState(nowMs: number = Date.now()): GameState {
  const techs: Record<string, TechProgress> = {};
  for (const node of TECH_NODES) {
    techs[node.id] = { progress: 0, eurekaTriggered: false, completed: false };
  }
  return {
    version: 1,
    lang: 'ko',
    masterVolume: 70,
    sfxVolume: 80,
    worldStartMs: nowMs,
    timeOffsetMs: 0,
    lastActiveMs: nowMs,
    weather: 'clear',

    hp: 100,
    warmth: 78,
    food: 82,
    water: 85,

    // Day 1 empty start: barehanded pioneer, zero buildings, zero stockpiles!
    inventory: {},
    buildings: [],
    hearthLit: false,

    activeTechId: 'lithic_percussion',
    techs,

    retting: null,
    kiln: null,
    charcoal: null,
    furnace: {
      tempC: 25,
      coReducing: false,
      copperBrittleness: 0,
      copperProgress: 0,
    },
    cellar: {
      wallsCharred: false,
      storedMeals: 0,
      claySealed: false,
    },
  };
}

/** Deterministic Stage 2 homestead preset used only by ?preset=homestead showcase links. */
export function createShowcaseHomesteadState(nowMs: number = Date.now()): GameState {
  const s = createInitialState(nowMs);
  s.timeOffsetMs = 4 * MS_PER_DAY;
  s.hearthLit = true;
  s.hp = 100;
  s.warmth = 94;
  s.food = 90;
  s.water = 92;

  const completedTechs = [
    'lithic_percussion',
    'pyrite_fire',
    'stone_boiling',
    'bast_retting',
    'compound_pitch',
    'sand_heat_treat',
    'wet_grinding',
    'pit_kiln_pottery',
    'anaerobic_pit',
    'charcoal_clamp',
  ];
  for (const id of completedTechs) {
    s.techs[id] = { progress: 100, eurekaTriggered: true, completed: true };
  }
  s.techs.copper_smelt = { progress: 50, eurekaTriggered: true, completed: false };
  s.activeTechId = 'copper_smelt';

  s.inventory = {
    flint_raw: 2,
    flint_heated: 2,
    quartzite: 3,
    pyrite: 1,
    clay_fine: 3,
    sand: 3,
    sandstone: 1,
    sticks: 4,
    hardwood_log: 4,
    bast_raw: 2,
    bast_cordage: 3,
    pine_resin: 2,
    compound_pitch: 2,
    clay_pot: 2,
    charcoal: 4,
    malachite: 2,
    acorn_mush: 3,
    flint_scraper: 1,
    reed_basket: 1,
    ground_stone_axe: 1,
  };

  s.buildings = [
    { id: 'pit_house_1', type: 'pit_house', tx: 8, tz: 2 },
    { id: 'hearth_1', type: 'hearth', tx: 8, tz: 5 },
    { id: 'workbench_1', type: 'workbench', tx: 10, tz: 4 },
    { id: 'pit_kiln_1', type: 'pit_kiln', tx: 12, tz: 4 },
    { id: 'retting_pool_1', type: 'retting_pool', tx: 7, tz: 10 },
    { id: 'root_cellar_1', type: 'root_cellar', tx: 4, tz: 13 },
    { id: 'copper_furnace_1', type: 'copper_furnace', tx: 10, tz: 13 },
  ];

  const simNow = nowMs + s.timeOffsetMs;
  const durationOptimalMs = 12 * MS_PER_HOUR;
  s.retting = {
    startedAtMs: simNow - Math.round(durationOptimalMs * (78 / 85)),
    durationOptimalMs,
    scraped: false,
    sTwisted: false,
    zPlied: false,
  };
  s.cellar = {
    wallsCharred: true,
    storedMeals: 4,
    claySealed: true,
  };

  return s;
}

export function getSimNowMs(state: GameState, realNowMs: number = Date.now()): number {
  return realNowMs + state.timeOffsetMs;
}

export function getCalendar(state: GameState, realNowMs: number = Date.now()): {
  totalDay: number;
  season: SeasonId;
  seasonDay: number;
  hour: number;
} {
  const elapsedMs = Math.max(0, getSimNowMs(state, realNowMs) - state.worldStartMs);
  const totalDaysFloat = elapsedMs / MS_PER_DAY;
  const totalDay = Math.floor(totalDaysFloat) + 1;
  const seasonIdx = Math.floor((totalDay - 1) / DAYS_PER_SEASON) % 4;
  const seasons: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];
  const seasonDay = ((totalDay - 1) % DAYS_PER_SEASON) + 1;
  const hour = (8 + Math.floor((elapsedMs % MS_PER_DAY) / MS_PER_HOUR)) % 24;
  return { totalDay, season: seasons[seasonIdx], seasonDay, hour };
}

export function getPioneerStage(state: GameState): 0 | 1 | 2 | 3 {
  if (state.techs.copper_smelt?.completed || (state.inventory.copper_axe ?? 0) > 0) return 3;
  if (state.techs.pit_kiln_pottery?.completed || state.techs.wet_grinding?.completed) return 2;
  if (state.techs.lithic_percussion?.completed || (state.inventory.flint_scraper ?? 0) > 0) return 1;
  return 0;
}

export function getCarryCapacityKg(state: GameState): number {
  if ((state.inventory.reed_basket ?? 0) > 0) return 12;
  return 4;
}

export function getCurrentWeightKg(state: GameState): number {
  let sum = 0;
  for (const [id, qty] of Object.entries(state.inventory)) {
    if (qty <= 0) continue;
    const item = ITEMS[id];
    if (item && item.category !== 'tool') {
      sum += item.weightKg * qty;
    }
  }
  return Math.round(sum * 10) / 10;
}

export function hasItems(state: GameState, cost: Record<string, number>): boolean {
  for (const [id, qty] of Object.entries(cost)) {
    if ((state.inventory[id] ?? 0) < qty) return false;
  }
  return true;
}

export function consumeItems(state: GameState, cost: Record<string, number>): boolean {
  if (!hasItems(state, cost)) return false;
  for (const [id, qty] of Object.entries(cost)) {
    state.inventory[id] = (state.inventory[id] ?? 0) - qty;
    if (state.inventory[id] <= 0) delete state.inventory[id];
  }
  return true;
}

export function addItem(state: GameState, id: string, qty: number): void {
  if (qty <= 0) return;
  state.inventory[id] = (state.inventory[id] ?? 0) + qty;
}

export function isTechUnlockedPrereqs(state: GameState, techId: string): boolean {
  const node = getTechById(techId);
  if (!node) return false;
  return node.prereqs.every((p) => state.techs[p]?.completed);
}

/** Triggers +50% Eureka boost for a tech if not already triggered; auto-completes at >=100%. */
export function triggerEureka(state: GameState, techId: string): { triggered: boolean; completedNow: boolean } {
  const prog = state.techs[techId];
  if (!prog || prog.eurekaTriggered) return { triggered: false, completedNow: false };
  prog.eurekaTriggered = true;
  prog.progress = Math.min(100, prog.progress + 50);
  let completedNow = false;
  if (prog.progress >= 100 && isTechUnlockedPrereqs(state, techId) && !prog.completed) {
    prog.completed = true;
    completedNow = true;
  }
  return { triggered: true, completedNow };
}

export function advanceResearch(state: GameState, techId: string, amount: number): boolean {
  const prog = state.techs[techId];
  if (!prog || prog.completed || !isTechUnlockedPrereqs(state, techId)) return false;
  prog.progress = Math.min(100, prog.progress + amount);
  if (prog.progress >= 100) {
    prog.completed = true;
    return true;
  }
  return false;
}

/** Evaluates automatic historical Eureka triggers based on player inventory/world milestones. */
export function evaluateEurekas(state: GameState, realNowMs: number = Date.now()): string[] {
  const newlyTriggered: string[] = [];
  const check = (id: string, cond: boolean) => {
    if (!cond) return;
    const res = triggerEureka(state, id);
    if (res.triggered) newlyTriggered.push(id);
  };
  const inv = state.inventory;
  const cal = getCalendar(state, realNowMs);

  check('lithic_percussion', (inv.flint_raw ?? 0) >= 1);
  check('pyrite_fire', (inv.pyrite ?? 0) >= 1);
  check('stone_boiling', (inv.quartzite ?? 0) >= 1 && state.hearthLit);
  check('bast_retting', (inv.bast_raw ?? 0) >= 1);
  check('compound_pitch', (inv.pine_resin ?? 0) >= 1);
  check('sand_heat_treat', (inv.sand ?? 0) >= 1 && (inv.flint_raw ?? 0) >= 1);
  check('wet_grinding', (inv.sandstone ?? 0) >= 1);
  check('pit_kiln_pottery', ((inv.clay_fine ?? 0) + (inv.clay_sandy ?? 0)) >= 1 && (inv.sand ?? 0) >= 1);
  check('anaerobic_pit', (inv.acorn_mush ?? 0) >= 1 || cal.season === 'autumn');
  check('charcoal_clamp', (inv.hardwood_log ?? 0) >= 3);
  check('copper_smelt', (inv.malachite ?? 0) >= 1 || (inv.native_copper ?? 0) >= 1);

  return newlyTriggered;
}

/** Computes real-time Bast Retting progress (0..120+). Optimal 70..100%; >100% rots! */
export function getRettingPercent(state: GameState, realNowMs: number = Date.now()): number {
  if (!state.retting) return 0;
  const elapsed = Math.max(0, getSimNowMs(state, realNowMs) - state.retting.startedAtMs);
  return Math.round((elapsed / state.retting.durationOptimalMs) * 85);
}

/** Computes real-time Clay Drying moisture (100% wet -> 10% bone-dry over 12h). */
export function getKilnMoisturePercent(state: GameState, realNowMs: number = Date.now()): number {
  if (!state.kiln) return 100;
  if (state.kiln.firingState === 'prep') return 100;
  const elapsed = Math.max(0, getSimNowMs(state, realNowMs) - state.kiln.dryingStartedAtMs);
  const dryFraction = Math.min(1, elapsed / (12 * MS_PER_HOUR));
  return Math.round(100 - dryFraction * 90);
}

/** Computes real-time Charcoal Clamp stage (0..12h carbonizing, 12..18h cooling, >=18h ready). */
export function getCharcoalStatus(state: GameState, realNowMs: number = Date.now()): {
  hours: number;
  phase: 'none' | 'carbonizing' | 'cooling' | 'ready';
} {
  if (!state.charcoal) return { hours: 0, phase: 'none' };
  const hours = Math.max(0, (getSimNowMs(state, realNowMs) - state.charcoal.startedAtMs) / MS_PER_HOUR);
  if (hours < 12) return { hours: Math.round(hours * 10) / 10, phase: 'carbonizing' };
  if (hours < 18) return { hours: Math.round(hours * 10) / 10, phase: 'cooling' };
  return { hours: Math.round(hours * 10) / 10, phase: 'ready' };
}

export function canPlaceBuilding(state: GameState, type: StationType): { ok: boolean; reason?: 'tech' | 'res' | 'exists' } {
  const def = BUILDINGS[type];
  if (state.buildings.some((b) => b.type === type)) return { ok: false, reason: 'exists' };
  if (!state.techs[def.requiredTech]?.completed) return { ok: false, reason: 'tech' };
  if (!hasItems(state, def.cost)) return { ok: false, reason: 'res' };
  return { ok: true };
}

export function placeBuilding(state: GameState, type: StationType, tx: number, tz: number): boolean {
  const check = canPlaceBuilding(state, type);
  if (!check.ok) return false;
  if (!consumeItems(state, BUILDINGS[type].cost)) return false;
  state.buildings.push({ id: `${type}_${Date.now()}`, type, tx, tz });
  return true;
}

export function saveState(state: GameState): void {
  try {
    state.lastActiveMs = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in sandboxed frames
  }
}

export function loadState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || parsed.version !== 1) return createInitialState();
    // Ensure any newly added tech nodes exist
    for (const node of TECH_NODES) {
      if (!parsed.techs[node.id]) {
        parsed.techs[node.id] = { progress: 0, eurekaTriggered: false, completed: false };
      }
    }
    return parsed;
  } catch {
    return createInitialState();
  }
}

export function clearSavedState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
