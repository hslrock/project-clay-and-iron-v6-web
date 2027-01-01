export type GatherZone = 'river' | 'forest' | 'cliff';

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
  status: 'active' | 'slipped' | 'banked';
  unbankedLoot: Record<string, number>;
  safeRevealed: number;
  totalSafe: number;
}

export interface GatherContext {
  hasScraper: boolean;
  hasHandaxe: boolean;
  hasHarpoon: boolean;
}

function pickLootForCell(zone: GatherZone, ctx: GatherContext, rng: () => number): { id: string; qty: number } | null {
  const r = rng();
  if (zone === 'river') {
    if (r < 0.25) return { id: 'flint_raw', qty: 1 };
    if (r < 0.45) return { id: 'quartzite', qty: 1 };
    if (r < 0.62) return { id: 'sand', qty: 1 };
    if (r < 0.78) return { id: 'sandstone', qty: 1 };
    if (r < 0.90) return ctx.hasHarpoon ? { id: 'river_fish', qty: 1 } : { id: 'pyrite', qty: 1 };
    return null;
  }
  if (zone === 'forest') {
    if (r < 0.24) return { id: 'sticks', qty: 1 };
    if (r < 0.38) return { id: 'berries', qty: 1 };
    if (r < 0.50) return { id: 'tinder_fungus', qty: 1 };
    if (r < 0.64) return { id: 'acorn_raw', qty: 1 };
    if (r < 0.78) return ctx.hasScraper ? { id: 'bast_raw', qty: 1 } : { id: 'sticks', qty: 1 };
    if (r < 0.92) return ctx.hasScraper || ctx.hasHandaxe ? { id: 'birch_bark', qty: 1 } : { id: 'sticks', qty: 1 };
    return null;
  }
  // cliff & cave
  if (r < 0.24) return { id: 'pyrite', qty: 1 };
  if (r < 0.46) return { id: 'ochre', qty: 1 };
  if (r < 0.68) return { id: 'animal_bone', qty: 1 };
  if (r < 0.86) return { id: 'raw_hide', qty: 1 };
  if (r < 0.95) return { id: 'flint_raw', qty: 1 };
  return null;
}

/** Fast, cozy 5x5 stress-free gathering board (4 hazards, 100% safe first click & 3x3 ring). */
export function createGatherBoard(zone: GatherZone): GatherBoard {
  const rows = 5;
  const cols = 5;
  const hazardCount = 4;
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
      if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue;
      candidates.push({ r, c });
    }
  }
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const count = Math.min(board.hazardCount, candidates.length);
  for (let i = 0; i < count; i++) {
    board.cells[candidates[i].r][candidates[i].c].isHazard = true;
  }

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

  const startCell = board.cells[safeR][safeC];
  if (!startCell.lootItemId) {
    startCell.lootItemId = board.zone === 'river' ? 'flint_raw' : board.zone === 'forest' ? 'sticks' : 'pyrite';
    startCell.lootQty = 1;
  }
  board.initialized = true;
}

export function getUnbankedSlotCount(board: GatherBoard): number {
  return Object.values(board.unbankedLoot).reduce((a, b) => a + b, 0);
}

export function toggleFlag(board: GatherBoard, r: number, c: number): boolean {
  if (board.status !== 'active') return false;
  const cell = board.cells[r]?.[c];
  if (!cell || cell.revealed) return false;
  cell.flagged = !cell.flagged;
  return true;
}

export function revealCell(
  board: GatherBoard,
  r: number,
  c: number,
  ctx: GatherContext,
  maxSlots: number,
  rng: () => number = Math.random
): { hitSlip: boolean; newlyRevealed: number; bagFull: boolean } {
  if (board.status !== 'active') return { hitSlip: false, newlyRevealed: 0, bagFull: false };
  const cell = board.cells[r]?.[c];
  if (!cell || cell.revealed || cell.flagged) return { hitSlip: false, newlyRevealed: 0, bagFull: false };

  if (!board.initialized) {
    populateBoard(board, r, c, ctx, rng);
  }

  if (cell.isHazard) {
    cell.revealed = true;
    board.status = 'slipped';
    board.unbankedLoot = {};
    for (const row of board.cells) {
      for (const x of row) {
        if (x.isHazard) x.revealed = true;
      }
    }
    return { hitSlip: true, newlyRevealed: 1, bagFull: false };
  }

  let count = 0;
  let bagFull = false;
  const queue: MineCell[] = [cell];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.revealed || cur.isHazard || cur.flagged) continue;
    cur.revealed = true;
    board.safeRevealed++;
    count++;

    if (cur.lootItemId && cur.lootQty > 0) {
      if (getUnbankedSlotCount(board) < maxSlots) {
        board.unbankedLoot[cur.lootItemId] = (board.unbankedLoot[cur.lootItemId] ?? 0) + cur.lootQty;
      } else {
        bagFull = true;
      }
    }

    if (cur.adjacentHazards === 0) {
      for (const n of getNeighbors(board, cur.row, cur.col)) {
        if (!n.revealed && !n.isHazard && !n.flagged) {
          queue.push(n);
        }
      }
    }
  }

  return { hitSlip: false, newlyRevealed: count, bagFull };
}
