import { Bilingual } from '../i18n';

export type NonogramRecipeId = 'flint_scraper' | 'flint_axe_blade' | 'copper_axe_mold';

export interface NonogramPattern {
  id: NonogramRecipeId;
  name: Bilingual;
  size: number;
  outputItemId: string;
  inputItemId: string;
  /** 1 = core blade to KEEP, 0 = outer cortex to CHIP away */
  solution: number[][];
}

export const NONOGRAM_PATTERNS: Record<NonogramRecipeId, NonogramPattern> = {
  flint_scraper: {
    id: 'flint_scraper',
    name: { ko: '부싯돌 박편 긁개 (5×5)', en: 'Flint Flake Scraper (5×5)' },
    size: 5,
    inputItemId: 'flint_raw',
    outputItemId: 'flint_scraper',
    solution: [
      [0, 1, 1, 1, 0],
      [1, 1, 1, 1, 0],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0],
      [0, 0, 1, 0, 0],
    ],
  },
  flint_axe_blade: {
    id: 'flint_axe_blade',
    name: { ko: '타제 부싯돌 도끼날 (5×5)', en: 'Flaked Flint Axe Blade (5×5)' },
    size: 5,
    inputItemId: 'flint_raw',
    outputItemId: 'flint_axe_blade',
    solution: [
      [0, 0, 1, 1, 0],
      [0, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1],
      [0, 0, 1, 1, 0],
    ],
  },
  copper_axe_mold: {
    id: 'copper_axe_mold',
    name: { ko: '구리 도끼 쌍합 거푸집 (7×7)', en: 'Copper Axe Bivalve Mold (7×7)' },
    size: 7,
    inputItemId: 'clay_fine',
    outputItemId: 'copper_axe',
    solution: [
      [0, 0, 0, 1, 1, 0, 0],
      [0, 0, 1, 1, 1, 1, 0],
      [0, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 1],
      [0, 0, 1, 1, 1, 1, 0],
      [0, 0, 0, 1, 1, 0, 0],
    ],
  },
};

export type CellMark = 'unknown' | 'core' | 'chipped';

export interface NonogramState {
  recipeId: NonogramRecipeId;
  size: number;
  rowClues: number[][];
  colClues: number[][];
  marks: CellMark[][];
  maxMistakes: number;
  mistakes: number;
  heatTreated: boolean;
  status: 'active' | 'solved' | 'shattered';
}

export function computeLineClues(line: number[]): number[] {
  const clues: number[] = [];
  let run = 0;
  for (const v of line) {
    if (v === 1) {
      run++;
    } else if (run > 0) {
      clues.push(run);
      run = 0;
    }
  }
  if (run > 0) clues.push(run);
  return clues.length > 0 ? clues : [0];
}

export function createNonogramState(recipeId: NonogramRecipeId, heatTreated: boolean): NonogramState {
  const pat = NONOGRAM_PATTERNS[recipeId];
  const size = pat.size;
  const rowClues = pat.solution.map((row) => computeLineClues(row));
  const colClues: number[][] = [];
  for (let c = 0; c < size; c++) {
    const col: number[] = [];
    for (let r = 0; r < size; r++) col.push(pat.solution[r][c]);
    colClues.push(computeLineClues(col));
  }
  const marks: CellMark[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => 'unknown' as CellMark)
  );
  return {
    recipeId,
    size,
    rowClues,
    colClues,
    marks,
    // Cold flint: 2 strikes shatter it; 310C sand-bath annealed flint grants +1 tolerance (3 strikes)
    maxMistakes: heatTreated ? 3 : 2,
    mistakes: 0,
    heatTreated,
    status: 'active',
  };
}

export function applyNonogramAction(
  state: NonogramState,
  row: number,
  col: number,
  action: 'core' | 'chip'
): { correct: boolean; solved: boolean; shattered: boolean } {
  if (state.status !== 'active') return { correct: false, solved: false, shattered: false };
  if (state.marks[row][col] !== 'unknown') return { correct: true, solved: false, shattered: false };

  const pat = NONOGRAM_PATTERNS[state.recipeId];
  const shouldKeep = pat.solution[row][col] === 1;

  if ((action === 'core' && shouldKeep) || (action === 'chip' && !shouldKeep)) {
    state.marks[row][col] = action === 'core' ? 'core' : 'chipped';
    // Check win: all core cells marked 'core'
    let allCoreDone = true;
    for (let r = 0; r < state.size; r++) {
      for (let c = 0; c < state.size; c++) {
        if (pat.solution[r][c] === 1 && state.marks[r][c] !== 'core') {
          allCoreDone = false;
          break;
        }
      }
      if (!allCoreDone) break;
    }
    if (allCoreDone) {
      // Auto-chip remaining cortex for crisp visual completion
      for (let r = 0; r < state.size; r++) {
        for (let c = 0; c < state.size; c++) {
          if (pat.solution[r][c] === 0) state.marks[r][c] = 'chipped';
        }
      }
      state.status = 'solved';
      return { correct: true, solved: true, shattered: false };
    }
    return { correct: true, solved: false, shattered: false };
  }

  // Wrong strike! Reveal truth of cell & damage flint integrity
  state.mistakes++;
  state.marks[row][col] = shouldKeep ? 'core' : 'chipped';
  if (state.mistakes >= state.maxMistakes) {
    state.status = 'shattered';
    return { correct: false, solved: false, shattered: true };
  }
  return { correct: false, solved: false, shattered: false };
}
