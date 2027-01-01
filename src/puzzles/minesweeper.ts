export type GatherZone = 'river' | 'forest' | 'mine';

export interface MineCell {
  row: number;
  col: number;
  isHazard: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacentHazards: number;
  lootItemId: string | null;
  lootQty: number;
}

export interface GatherBoard {
  zone: GatherZone;
  rows: number;
  cols: number;
  hazardCount: number;
  cells: MineCell[][];
  initialized: boolean;
  status: 'active' | 'collapsed' | 'banked';
  unbankedLoot: Record<string, number>;
  safeRevealed: number;
  totalSafe: number;
  propsUsed: number;
}

export interface GatherContext {
  hasScraper: boolean;
  hasAxe: boolean;
  hasGroundAxe: boolean;
  hasCopperAxe: boolean;
  weather: 'clear' | 'rain' | 'after_rain' | 'frost';
  season: 'spring' | 'summer' | 'autumn' | 'winter';
}

function pickLootForCell(zone: GatherZone, ctx: GatherContext, rng: () => number): { id: string; qty: number } | null {
  const r = rng();
  if (zone === 'river') {
    if (ctx.weather === 'after_rain' && r < 0.16) return { id: 'pyrite', qty: 1 };
    if (ctx.weather === 'after_rain' && r < 0.24) return { id: 'native_copper', qty: 1 };
    if (r < 0.22) return { id: 'flint_raw', qty: 1 };
    if (r < 0.36) return { id: 'quartzite', qty: 1 };
    if (r < 0.50) return { id: 'clay_fine', qty: 1 };
    if (r < 0.62) return { id: 'clay_sandy', qty: 1 };
    if (r < 0.72) return { id: 'sand', qty: 1 };
    if (r < 0.80) return { id: 'pyrite', qty: 1 };
    if (r < 0.87) return { id: 'sandstone', qty: 1 };
    return null;
  }
  if (zone === 'forest') {
    if (r < 0.24) return { id: 'sticks', qty: 1 };
    if (r < 0.38) return { id: 'berries', qty: 1 };
    if (r < 0.50) return { id: 'tinder_fungus', qty: 1 };
    if (r < 0.62) return { id: 'acorn_raw', qty: ctx.season === 'autumn' ? 2 : 1 };
    if (r < 0.74) return ctx.hasScraper ? { id: 'bast_raw', qty: 1 } : { id: 'sticks', qty: 1 };
    if (r < 0.84) return ctx.hasScraper ? { id: 'pine_resin', qty: 1 } : { id: 'berries', qty: 1 };
    if (r < 0.94) return ctx.hasAxe || ctx.hasGroundAxe || ctx.hasCopperAxe ? { id: 'hardwood_log', qty: 1 } : { id: 'sticks', qty: 1 };
    return null;
  }
  // mine / quarry
  if (r < 0.24) return { id: 'flint_raw', qty: 1 };
  if (r < 0.38) return { id: 'pyrite', qty: 1 };
  if (r < 0.52) return { id: 'limestone', qty: 1 };
  if (r < 0.68) return { id: 'quartzite', qty: 1 };
  if (r < 0.82) return { id: 'malachite', qty: 1 };
  if (r < 0.92) return { id: 'native_copper', qty: 1 };
  return null;
}

export function createGatherBoard(zone: GatherZone): GatherBoard {
  const rows = zone === 'mine' ? 7 : 6;
  const cols = zone === 'mine' ? 7 : 6;
  const hazardCount = zone === 'river' ? 6 : zone === 'forest' ? 7 : 10;
  const cells: MineCell[][] = [];
  for (let r = 0; r < rows; r++) {
    const rowArr: MineCell[] = [];
    for (let c = 0; c < cols; c++) {
      rowArr.push({
        row: r,
        col: c,
        isHazard: false,
        revealed: false,
        flagged: false,
        adjacentHazards: 0,
        lootItemId: null,
        lootQty: 0,
      });
    }
    cells.push(rowArr);
  }
  return {
    zone,
    rows,
    cols,
    hazardCount,
    cells,
    initialized: false,
    status: 'active',
    unbankedLoot: {},
    safeRevealed: 0,
    totalSafe: rows * cols - hazardCount,
    propsUsed: 0,
  };
}

function getNeighbors(board: GatherBoard, r: number, c: number): MineCell[] {
  const out: MineCell[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < board.rows && nc >= 0 && nc < board.cols) {
        out.push(board.cells[nr][nc]);
      }
    }
  }
  return out;
}

function populateBoard(board: GatherBoard, safeR: number, safeC: number, ctx: GatherContext, rng: () => number): void {
  const candidates: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      // Guarantee first clicked cell AND immediate 3x3 ring are hazard-free for fair start
      if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue;
      candidates.push({ r, c });
    }
  }
  // Fisher-Yates shuffle
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const count = Math.min(board.hazardCount, candidates.length);
  for (let i = 0; i < count; i++) {
    const { r, c } = candidates[i];
    board.cells[r][c].isHazard = true;
  }

  // Compute adjacency & distribute loot
  for (let r = 0; r < board.rows; r++) {
    for (let c = 0; c < board.cols; c++) {
      const cell = board.cells[r][c];
      if (cell.isHazard) continue;
      cell.adjacentHazards = getNeighbors(board, r, c).filter((n) => n.isHazard).length;
      const loot = pickLootForCell(board.zone, ctx, rng);
      if (loot) {
        cell.lootItemId = loot.id;
        cell.lootQty = loot.qty;
      }
    }
  }

  // Guarantee first clicked cell gives at least one thematic starter resource
  const startCell = board.cells[safeR][safeC];
  if (!startCell.lootItemId) {
    if (board.zone === 'river') {
      startCell.lootItemId = 'flint_raw';
      startCell.lootQty = 1;
    } else if (board.zone === 'forest') {
      startCell.lootItemId = 'sticks';
      startCell.lootQty = 1;
    } else {
      startCell.lootItemId = 'pyrite';
      startCell.lootQty = 1;
    }
  }

  board.initialized = true;
}

export interface RevealResult {
  hitHazard: boolean;
  newlyRevealed: number;
  gainedLoot: Array<{ id: string; qty: number }>;
}

export function revealCell(
  board: GatherBoard,
  row: number,
  col: number,
  ctx: GatherContext,
  rng: () => number = Math.random
): RevealResult {
  if (board.status !== 'active') return { hitHazard: false, newlyRevealed: 0, gainedLoot: [] };
  const target = board.cells[row]?.[col];
  if (!target || target.revealed || target.flagged) {
    return { hitHazard: false, newlyRevealed: 0, gainedLoot: [] };
  }

  if (!board.initialized) {
    populateBoard(board, row, col, ctx, rng);
  }

  if (target.isHazard) {
    target.revealed = true;
    board.status = 'collapsed';
    // Reveal all hazards on collapse so player sees why
    for (const rArr of board.cells) {
      for (const c of rArr) {
        if (c.isHazard) c.revealed = true;
      }
    }
    board.unbankedLoot = {};
    return { hitHazard: true, newlyRevealed: 1, gainedLoot: [] };
  }

  const queue: MineCell[] = [target];
  let newlyRevealed = 0;
  const gainedLoot: Array<{ id: string; qty: number }> = [];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.revealed || curr.flagged || curr.isHazard) continue;
    curr.revealed = true;
    newlyRevealed++;
    board.safeRevealed++;

    if (curr.lootItemId && curr.lootQty > 0) {
      board.unbankedLoot[curr.lootItemId] = (board.unbankedLoot[curr.lootItemId] ?? 0) + curr.lootQty;
      gainedLoot.push({ id: curr.lootItemId, qty: curr.lootQty });
    }

    if (curr.adjacentHazards === 0) {
      for (const nb of getNeighbors(board, curr.row, curr.col)) {
        if (!nb.revealed && !nb.flagged && !nb.isHazard) {
          queue.push(nb);
        }
      }
    }
  }

  return { hitHazard: false, newlyRevealed, gainedLoot };
}

export function toggleFlag(
  board: GatherBoard,
  row: number,
  col: number,
  availableTimberProps: number
): { changed: boolean; propDelta: number; reason?: 'no_props' } {
  if (board.status !== 'active') return { changed: false, propDelta: 0 };
  const cell = board.cells[row]?.[col];
  if (!cell || cell.revealed) return { changed: false, propDelta: 0 };

  if (cell.flagged) {
    cell.flagged = false;
    if (board.zone === 'mine') {
      board.propsUsed = Math.max(0, board.propsUsed - 1);
      return { changed: true, propDelta: 1 };
    }
    return { changed: true, propDelta: 0 };
  }

  if (board.zone === 'mine' && availableTimberProps <= 0) {
    return { changed: false, propDelta: 0, reason: 'no_props' };
  }

  cell.flagged = true;
  if (board.zone === 'mine') {
    board.propsUsed++;
    return { changed: true, propDelta: -1 };
  }
  return { changed: true, propDelta: 0 };
}
