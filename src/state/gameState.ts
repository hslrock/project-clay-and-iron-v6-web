import { Lang } from '../i18n';
import { ARTIFACT_IDS } from '../data/items';
import { TECH_NODES, getTechById } from '../data/techTree';
import { BUILDINGS, StationType } from '../data/buildings';

export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';
export type IslandId = 'riverbank' | 'tundra';
export type TimeOfDayMode = 'auto' | 'day' | 'dusk' | 'night';
export type OutfitId = 'tunic' | 'poncho' | 'straw' | 'parka' | 'shell';

export interface PlacedBuilding {
  id: string;
  type: StationType;
  tx: number;
  tz: number;
  rot: 0 | 1 | 2 | 3; // 90-degree increments for camp decorating!
}

export interface RipeningJob {
  startedAtMs: number;
  durationMs: number;
}

export interface TechProgress {
  insight: number; // accumulated ⚡ up to node.insightCost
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
  lastInsightSyncMs: number;
  timeOfDayMode: TimeOfDayMode;

  activeIsland: IslandId;
  islands: Record<IslandId, PlacedBuilding[]>;
  hearthLit: boolean;

  outfit: OutfitId;
  inventory: Record<string, number>;
  craftedArtifacts: string[];

  activeTechId: string | null;
  techs: Record<string, TechProgress>;

  // 4 Stress-Free Real-Time Ripening Processes (cap at 100%, NEVER rot or explode!)
  retting: RipeningJob | null; // 2h
  tarJob: RipeningJob | null; // 2h
  hideJob: RipeningJob | null; // 3h
  boilJob: RipeningJob | null; // 1h
  mealBoostUntilMs: number; // Warm acorn porridge grants +1⚡/h for 2 hours!
}

const STORAGE_KEY = 'ci_v6_cozy_save_v2';
export const MS_PER_HOUR = 3600 * 1000;
export const MS_PER_DAY = 24 * MS_PER_HOUR;
export const DAYS_PER_SEASON = 7;

export function createInitialState(nowMs: number = Date.now()): GameState {
  const techs: Record<string, TechProgress> = {};
  for (const node of TECH_NODES) {
    techs[node.id] = { insight: 0, eurekaTriggered: false, completed: false };
  }
  return {
    version: 2,
    lang: 'ko',
    masterVolume: 70,
    sfxVolume: 80,
    worldStartMs: nowMs,
    timeOffsetMs: 0,
    lastInsightSyncMs: nowMs,
    timeOfDayMode: 'day',

    activeIsland: 'riverbank',
    islands: {
      riverbank: [],
      tundra: [],
    },
    hearthLit: false,

    outfit: 'tunic',
    inventory: {},
    craftedArtifacts: [],

    activeTechId: 'oldowan_knapping',
    techs,

    retting: null,
    tarJob: null,
    hideJob: null,
    boilJob: null,
    mealBoostUntilMs: 0,
  };
}

export function getActiveBuildings(state: GameState): PlacedBuilding[] {
  return state.islands[state.activeIsland] ?? [];
}

export function getSimNowMs(state: GameState, realNowMs: number = Date.now()): number {
  return realNowMs + state.timeOffsetMs;
}

export function getCalendar(state: GameState, realNowMs: number = Date.now()): {
  totalDay: number;
  season: SeasonId;
  seasonDay: number;
  hour: number;
  effectiveTod: 'day' | 'dusk' | 'night';
} {
  const simNow = getSimNowMs(state, realNowMs);
  const elapsedMs = Math.max(0, simNow - state.worldStartMs);
  const totalDay = Math.floor(elapsedMs / MS_PER_DAY) + 1;
  const seasonIdx = Math.floor((totalDay - 1) / DAYS_PER_SEASON) % 4;
  const seasons: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];
  const seasonDay = ((totalDay - 1) % DAYS_PER_SEASON) + 1;
  const hour = (10 + Math.floor((elapsedMs % MS_PER_DAY) / MS_PER_HOUR)) % 24;
  let effectiveTod: 'day' | 'dusk' | 'night' = 'day';
  if (state.timeOfDayMode !== 'auto') {
    effectiveTod = state.timeOfDayMode;
  } else if (hour >= 17 && hour <= 19) {
    effectiveTod = 'dusk';
  } else if (hour >= 20 || hour <= 5) {
    effectiveTod = 'night';
  }
  return { totalDay, season: seasons[seasonIdx], seasonDay, hour, effectiveTod };
}

/** Total Camp Insight per hour (⚡/h): 2 base + placed stations/decor bonuses + warm porridge boost. */
export function getInsightPerHour(state: GameState, realNowMs: number = Date.now()): number {
  let total = 2;
  const seenBonusTypes = new Set<StationType>();
  for (const b of getActiveBuildings(state)) {
    const def = BUILDINGS[b.type];
    if (!def || def.insightBonus <= 0) continue;
    // Cap oil_lamp bonus at +2 so spamming lamps stays balanced while rewarding placement
    if (b.type === 'oil_lamp') {
      const lampCount = getActiveBuildings(state).filter((x) => x.type === 'oil_lamp').length;
      if (!seenBonusTypes.has('oil_lamp')) {
        total += Math.min(2, lampCount);
        seenBonusTypes.add('oil_lamp');
      }
    } else if (!seenBonusTypes.has(b.type)) {
      total += def.insightBonus;
      seenBonusTypes.add(b.type);
    }
  }
  if (state.mealBoostUntilMs > getSimNowMs(state, realNowMs)) {
    total += 1;
  }
  return total;
}

export function getBagSlotCapacity(state: GameState): number {
  return (state.inventory.reed_basket ?? 0) > 0 ? 8 : 4;
}

export function getUnlockedOutfits(state: GameState): OutfitId[] {
  const list: OutfitId[] = ['tunic'];
  if (state.techs.acheulean_handaxe?.completed || state.craftedArtifacts.length >= 1) list.push('poncho');
  if (state.techs.bast_retting?.completed || (state.inventory.reed_basket ?? 0) > 0) list.push('straw');
  if (state.techs.eyed_needle_parka?.completed || state.craftedArtifacts.includes('eyed_needle')) list.push('parka');
  if (state.techs.ochre_tally_art?.completed || state.craftedArtifacts.length >= 4) list.push('shell');
  return list;
}

export function isTundraUnlocked(state: GameState): boolean {
  return Boolean(state.techs.ochre_tally_art?.completed || state.craftedArtifacts.length >= 3);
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
  if ((ARTIFACT_IDS as readonly string[]).includes(id) && !state.craftedArtifacts.includes(id)) {
    state.craftedArtifacts.push(id);
  }
}

export function isTechUnlockedPrereqs(state: GameState, techId: string): boolean {
  const node = getTechById(techId);
  if (!node) return false;
  return node.prereqs.every((p) => state.techs[p]?.completed);
}

export function getTechPercent(state: GameState, techId: string): number {
  const node = getTechById(techId);
  const prog = state.techs[techId];
  if (!node || !prog) return 0;
  if (prog.completed) return 100;
  return Math.min(99, Math.floor((prog.insight / node.insightCost) * 100));
}

export function getTechRemainingHours(state: GameState, techId: string, realNowMs: number = Date.now()): number {
  const node = getTechById(techId);
  const prog = state.techs[techId];
  if (!node || !prog || prog.completed) return 0;
  const rem = Math.max(0, node.insightCost - prog.insight);
  const rate = Math.max(1, getInsightPerHour(state, realNowMs));
  return rem / rate;
}

/** Syncs real-time Camp Insight auto-research onto the currently selected activeTechId! */
export function syncInsightResearch(state: GameState, realNowMs: number = Date.now()): string[] {
  const simNow = getSimNowMs(state, realNowMs);
  const dtMs = Math.max(0, simNow - state.lastInsightSyncMs);
  state.lastInsightSyncMs = simNow;

  const completedNow: string[] = [];
  if (dtMs <= 0 || !state.activeTechId) return completedNow;

  const node = getTechById(state.activeTechId);
  const prog = state.techs[state.activeTechId];
  if (!node || !prog || prog.completed || !isTechUnlockedPrereqs(state, node.id)) return completedNow;

  const gained = (dtMs / MS_PER_HOUR) * getInsightPerHour(state, realNowMs);
  prog.insight = Math.min(node.insightCost, prog.insight + gained);
  if (prog.insight >= node.insightCost) {
    prog.completed = true;
    completedNow.push(node.id);
    // Auto-select next available tech for smooth flow
    const next = TECH_NODES.find((n) => !state.techs[n.id]?.completed && isTechUnlockedPrereqs(state, n.id));
    state.activeTechId = next ? next.id : null;
  }
  return completedNow;
}

/** Triggers +50% Eureka boost for a tech once when its real archaeological condition is satisfied. */
export function triggerEureka(state: GameState, techId: string): { triggered: boolean; completedNow: boolean } {
  const node = getTechById(techId);
  const prog = state.techs[techId];
  if (!node || !prog || prog.eurekaTriggered) return { triggered: false, completedNow: false };
  prog.eurekaTriggered = true;
  prog.insight = Math.min(node.insightCost, prog.insight + node.insightCost * 0.5);
  let completedNow = false;
  if (prog.insight >= node.insightCost && isTechUnlockedPrereqs(state, techId) && !prog.completed) {
    prog.completed = true;
    completedNow = true;
    if (state.activeTechId === techId) {
      const next = TECH_NODES.find((n) => !state.techs[n.id]?.completed && isTechUnlockedPrereqs(state, n.id));
      state.activeTechId = next ? next.id : null;
    }
  }
  return { triggered: true, completedNow };
}

export function evaluateEurekas(state: GameState): { eurekas: string[]; completed: string[] } {
  const eurekas: string[] = [];
  const completed: string[] = [];
  const check = (id: string, cond: boolean) => {
    if (!cond) return;
    const res = triggerEureka(state, id);
    if (res.triggered) eurekas.push(id);
    if (res.completedNow) completed.push(id);
  };

  const inv = state.inventory;
  const allBuildings = [...state.islands.riverbank, ...state.islands.tundra];
  const lithicCount = ['flint_scraper', 'acheulean_handaxe', 'flint_axe_blade'].filter((id) =>
    state.craftedArtifacts.includes(id)
  ).length;

  check('oldowan_knapping', (inv.flint_raw ?? 0) >= 1 && (inv.quartzite ?? 0) >= 1);
  check('acheulean_handaxe', state.craftedArtifacts.includes('flint_scraper'));
  check('pyrite_fire', (inv.pyrite ?? 0) >= 1 && (inv.tinder_fungus ?? 0) >= 1);
  check('stone_boiling', state.hearthLit);
  check('levallois_blade', lithicCount >= 2);
  check('bast_retting', (inv.bast_raw ?? 0) >= 2);
  check('birch_tar_hafting', (inv.birch_bark ?? 0) >= 1);
  check('hide_shelter', allBuildings.length >= 3);
  check('sand_heat_treat', (inv.sand ?? 0) >= 1 && (inv.flint_raw ?? 0) >= 1);
  check('bone_harpoon_lamp', (inv.sandstone ?? 0) >= 1 && (inv.animal_bone ?? 0) >= 1);
  check('eyed_needle_parka', (inv.smoked_leather ?? 0) >= 1);
  check('ochre_tally_art', (inv.ochre ?? 0) >= 1 && state.craftedArtifacts.length >= 3);

  return { eurekas, completed };
}

/** Stress-free real-time progress (0..100%). Caps cleanly at 100% and NEVER rots! */
export function getJobPercent(job: RipeningJob | null, state: GameState, realNowMs: number = Date.now()): number {
  if (!job) return 0;
  const elapsed = Math.max(0, getSimNowMs(state, realNowMs) - job.startedAtMs);
  return Math.min(100, Math.round((elapsed / job.durationMs) * 100));
}

export function canPlaceBuilding(
  state: GameState,
  type: StationType,
  isWaterTile: boolean
): { ok: boolean; reason?: 'tech' | 'res' | 'exists' | 'water' } {
  const def = BUILDINGS[type];
  const list = getActiveBuildings(state);
  if (def.unique && list.some((b) => b.type === type)) return { ok: false, reason: 'exists' };
  if (def.requiredTech && !state.techs[def.requiredTech]?.completed) return { ok: false, reason: 'tech' };
  if (def.onWaterOnly && !isWaterTile) return { ok: false, reason: 'water' };
  if (!def.onWaterOnly && isWaterTile) return { ok: false, reason: 'water' };
  if (!hasItems(state, def.cost)) return { ok: false, reason: 'res' };
  return { ok: true };
}

export function placeBuilding(
  state: GameState,
  type: StationType,
  tx: number,
  tz: number,
  rot: 0 | 1 | 2 | 3 = 0,
  isWaterTile = false
): boolean {
  const check = canPlaceBuilding(state, type, isWaterTile);
  if (!check.ok) return false;
  if (!consumeItems(state, BUILDINGS[type].cost)) return false;
  getActiveBuildings(state).push({ id: `${type}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, type, tx, tz, rot });
  return true;
}

export function rotateBuilding(state: GameState, id: string): boolean {
  const b = getActiveBuildings(state).find((x) => x.id === id);
  if (!b) return false;
  b.rot = ((b.rot + 1) % 4) as 0 | 1 | 2 | 3;
  return true;
}

export function moveBuilding(state: GameState, id: string, tx: number, tz: number, isWaterTile: boolean): boolean {
  const list = getActiveBuildings(state);
  const b = list.find((x) => x.id === id);
  if (!b) return false;
  const def = BUILDINGS[b.type];
  if (def.onWaterOnly && !isWaterTile) return false;
  if (!def.onWaterOnly && isWaterTile) return false;
  if (list.some((x) => x.id !== id && x.tx === tx && x.tz === tz)) return false;
  b.tx = tx;
  b.tz = tz;
  return true;
}

/** Demolishes a placed station/decoration with 100% material refund for stress-free camp decorating! */
export function removeBuildingWithRefund(state: GameState, id: string): boolean {
  const list = getActiveBuildings(state);
  const idx = list.findIndex((x) => x.id === id);
  if (idx < 0) return false;
  const [removed] = list.splice(idx, 1);
  for (const [itemId, qty] of Object.entries(BUILDINGS[removed.type].cost)) {
    addItem(state, itemId, qty);
  }
  return true;
}

/** Rich showcase homestead preset (?preset=homestead) showing the cozy decorated Paleolithic camp! */
export function createShowcaseHomesteadState(
  nowMs: number = Date.now(),
  island: IslandId = 'riverbank',
  tod: TimeOfDayMode = 'day'
): GameState {
  const s = createInitialState(nowMs);
  s.timeOffsetMs = 3 * MS_PER_DAY;
  s.lastInsightSyncMs = nowMs + s.timeOffsetMs;
  s.activeIsland = island;
  s.timeOfDayMode = tod;
  s.hearthLit = true;
  s.outfit = island === 'tundra' ? 'parka' : 'straw';

  for (const node of TECH_NODES) {
    if (node.id === 'ochre_tally_art') {
      s.techs[node.id] = { insight: node.insightCost * 0.65, eurekaTriggered: true, completed: false };
    } else {
      s.techs[node.id] = { insight: node.insightCost, eurekaTriggered: true, completed: true };
    }
  }
  s.activeTechId = 'ochre_tally_art';
  s.craftedArtifacts = ['flint_scraper', 'acheulean_handaxe', 'flint_axe_blade', 'bone_harpoon', 'sandstone_lamp'];

  s.inventory = {
    flint_raw: 3,
    flint_heated: 2,
    quartzite: 5,
    sand: 3,
    sandstone: 3,
    sticks: 6,
    bast_raw: 3,
    birch_bark: 3,
    tinder_fungus: 2,
    acorn_raw: 3,
    berries: 3,
    pyrite: 2,
    ochre: 2,
    animal_bone: 3,
    raw_hide: 2,
    river_fish: 2,
    bast_cordage: 4,
    birch_tar: 2,
    smoked_leather: 2,
    acorn_mush: 2,
    reed_basket: 1,
    stone_axe: 1,
    flint_scraper: 1,
    acheulean_handaxe: 1,
    flint_axe_blade: 1,
    bone_harpoon: 1,
    sandstone_lamp: 1,
  };

  const decoratedCamp: PlacedBuilding[] = [
    // Core stations
    { id: 'sh_1', type: 'shelter', tx: 8, tz: 2, rot: 0 },
    { id: 'hr_1', type: 'hearth', tx: 6, tz: 4, rot: 0 },
    { id: 'wb_1', type: 'workbench', tx: 10, tz: 4, rot: 0 },
    { id: 'tp_1', type: 'tar_pit', tx: 12, tz: 4, rot: 0 },
    { id: 'rp_1', type: 'retting_pool', tx: 7, tz: 10, rot: 0 },
    { id: 'hk_1', type: 'hide_rack', tx: 4, tz: 12, rot: 0 },
    { id: 'og_1', type: 'ochre_gallery', tx: 9, tz: 13, rot: 0 },
    // Cozy Paleolithic decorations & log footbridge!
    { id: 'br_1', type: 'log_bridge', tx: 5, tz: 8, rot: 0 },
    { id: 'lp_1', type: 'oil_lamp', tx: 7, tz: 4, rot: 0 },
    { id: 'lp_2', type: 'oil_lamp', tx: 6, tz: 11, rot: 0 },
    { id: 'pt_1', type: 'pebble_path', tx: 8, tz: 4, rot: 0 },
    { id: 'pt_2', type: 'pebble_path', tx: 8, tz: 5, rot: 0 },
    { id: 'bn_1', type: 'log_bench', tx: 5, tz: 5, rot: 1 },
    { id: 'fw_1', type: 'firewood_stack', tx: 9, tz: 2, rot: 0 },
    { id: 'fr_1', type: 'fish_rack', tx: 10, tz: 10, rot: 0 },
    { id: 'fl_1', type: 'wildflower_bed', tx: 6, tz: 13, rot: 0 },
    { id: 'cn_1', type: 'stone_cairn', tx: 3, tz: 10, rot: 0 },
    { id: 'tl_1', type: 'tally_monolith', tx: 11, tz: 13, rot: 0 },
  ];

  s.islands.riverbank = decoratedCamp.map((b) => ({ ...b }));
  s.islands.tundra = decoratedCamp.map((b) => ({ ...b, id: `td_${b.id}` }));

  const simNow = nowMs + s.timeOffsetMs;
  s.retting = { startedAtMs: simNow - Math.round(2 * MS_PER_HOUR * 0.85), durationMs: 2 * MS_PER_HOUR };
  s.hideJob = { startedAtMs: simNow - 3 * MS_PER_HOUR, durationMs: 3 * MS_PER_HOUR }; // 100% ready!

  return s;
}

export function saveState(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function loadState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || parsed.version !== 2) return createInitialState();
    for (const node of TECH_NODES) {
      if (!parsed.techs[node.id]) {
        parsed.techs[node.id] = { insight: 0, eurekaTriggered: false, completed: false };
      }
    }
    syncInsightResearch(parsed);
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
