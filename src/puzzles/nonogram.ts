import { Bilingual } from '../i18n';

export type NonogramRecipeId =
  | 'flint_scraper'
  | 'acheulean_handaxe'
  | 'flint_axe_blade'
  | 'bone_harpoon'
  | 'sandstone_lamp'
  | 'eyed_needle';

export interface NonogramPattern {
  id: NonogramRecipeId;
  name: Bilingual;
  size: number;
  requiredTech: string;
  inputItemId: string;
  outputItemId: string;
  /** 1 = core artifact shape to KEEP, 0 = outer material to CHIP away */
  solution: number[][];
}

export const NONOGRAM_PATTERNS: Record<NonogramRecipeId, NonogramPattern> = {
  flint_scraper: {
    id: 'flint_scraper',
    name: { ko: '부싯돌 박편 긁개 (5×5)', en: 'Flint Flake Scraper (5×5)' },
    size: 5,
    requiredTech: 'oldowan_knapping',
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
  acheulean_handaxe: {
    id: 'acheulean_handaxe',
    name: { ko: '양면 주먹도끼 (5×5)', en: 'Acheulean Handaxe (5×5)' },
    size: 5,
    requiredTech: 'acheulean_handaxe',
    inputItemId: 'flint_raw',
    outputItemId: 'acheulean_handaxe',
    solution: [
      [0, 0, 1, 0, 0],
      [0, 1, 1, 1, 0],
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0],
    ],
  },
  flint_axe_blade: {
    id: 'flint_axe_blade',
    name: { ko: '르발루아 돌도끼날 (5×5)', en: 'Levallois Axe Blade (5×5)' },
    size: 5,
    requiredTech: 'levallois_blade',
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
  bone_harpoon: {
    id: 'bone_harpoon',
    name: { ko: '미늘 뼈 작살 (5×5)', en: 'Barbed Bone Harpoon (5×5)' },
    size: 5,
    requiredTech: 'bone_harpoon_lamp',
    inputItemId: 'animal_bone',
    outputItemId: 'bone_harpoon',
    solution: [
      [0, 0, 1, 0, 0],
      [0, 1, 1, 1, 0],
      [0, 0, 1, 1, 0],
      [0, 1, 1, 0, 0],
      [0, 0, 1, 0, 0],
    ],
  },
  sandstone_lamp: {
    id: 'sandstone_lamp',
    name: { ko: '사암 지방 등잔 (5×5)', en: 'Sandstone Oil Lamp (5×5)' },
    size: 5,
    requiredTech: 'bone_harpoon_lamp',
    inputItemId: 'sandstone',
    outputItemId: 'sandstone_lamp',
    solution: [
      [0, 0, 1, 0, 0],
      [1, 0, 0, 0, 1],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0],
      [0, 0, 1, 0, 0],
    ],
  },
  eyed_needle: {
    id: 'eyed_needle',
    name: { ko: '바늘귀 뼈바늘 (5×5)', en: 'Eyed Bone Needle (5×5)' },
    size: 5,
    requiredTech: 'eyed_needle_parka',
    inputItemId: 'animal_bone',
    outputItemId: 'eyed_needle',
    solution: [
      [0, 1, 1, 1, 0],
      [0, 1, 0, 1, 0],
      [0, 0, 1, 0, 0],
      [0, 0, 1, 0, 0],
      [0, 0, 1, 0, 0],
    ],
  },
};

export const NONOGRAM_LIST: NonogramPattern[] = Object.values(NONOGRAM_PATTERNS);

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
  status: 'active' | 'solved' | 'retry';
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
    // Cozy stress-free tolerance: 3 mistakes (or 4 with 310C sand-bath heat treatment)
    maxMistakes: heatTreated ? 4 : 3,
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
): { correct: boolean; solved: boolean; needsRetry: boolean } {
  if (state.status !== 'active') return { correct: false, solved: false, needsRetry: false };
  if (state.marks[row][col] !== 'unknown') return { correct: true, solved: false, needsRetry: false };

  const pat = NONOGRAM_PATTERNS[state.recipeId];
  const expectedCore = pat.solution[row][col] === 1;
  const isCorrect = (action === 'core' && expectedCore) || (action === 'chip' && !expectedCore);

  if (isCorrect) {
    state.marks[row][col] = expectedCore ? 'core' : 'chipped';
  } else {
    state.mistakes++;
    state.marks[row][col] = expectedCore ? 'core' : 'chipped';
    if (state.mistakes >= state.maxMistakes) {
      state.status = 'retry';
      return { correct: false, solved: false, needsRetry: true };
    }
  }

  let allCoresFound = true;
  for (let r = 0; r < state.size; r++) {
    for (let c = 0; c < state.size; c++) {
      if (pat.solution[r][c] === 1 && state.marks[r][c] !== 'core') {
        allCoresFound = false;
        break;
      }
    }
  }
  if (allCoresFound) {
    state.status = 'solved';
    return { correct: isCorrect, solved: true, needsRetry: false };
  }
  return { correct: isCorrect, solved: false, needsRetry: false };
}
