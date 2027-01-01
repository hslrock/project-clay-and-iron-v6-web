import { describe, it, expect } from 'vitest';
import { createGatherBoard, getUnbankedSlotCount, revealCell, toggleFlag } from '../src/puzzles/minesweeper';
import { applyNonogramAction, createNonogramState, NONOGRAM_PATTERNS } from '../src/puzzles/nonogram';
import {
  addItem,
  createInitialState,
  createShowcaseHomesteadState,
  evaluateEurekas,
  getActiveBuildings,
  getBagSlotCapacity,
  getInsightPerHour,
  getJobPercent,
  MS_PER_HOUR,
  placeBuilding,
  removeBuildingWithRefund,
  rotateBuilding,
  syncInsightResearch,
} from '../src/state/gameState';
import { UI_TEXT } from '../src/i18n';
import { TECH_NODES } from '../src/data/techTree';

describe('Project Clay & Iron v6.0 Paleolithic Cozy Craft & Diorama Engines', () => {
  it('starts on empty Day 1 riverbank island with Korean default, 12 Paleolithic techs, and base 2⚡/h Insight', () => {
    const t0 = 1_700_000_000_000;
    const s = createInitialState(t0);
    expect(s.lang).toBe('ko');
    expect(TECH_NODES.length).toBe(12);
    expect(getActiveBuildings(s).length).toBe(0);
    expect(getInsightPerHour(s, t0)).toBe(2);
    expect(getBagSlotCapacity(s)).toBe(4);
  });

  it('5x5 Minesweeper guarantees safe 3x3 first click, respects slot capacity, and handles flags stress-free', () => {
    const board = createGatherBoard('river');
    expect(board.rows).toBe(5);
    expect(board.cols).toBe(5);
    const res = revealCell(board, 2, 2, { hasScraper: false, hasHandaxe: false, hasHarpoon: false }, 4, () => 0.2);
    expect(res.hitSlip).toBe(false);
    expect(res.newlyRevealed).toBeGreaterThan(0);
    expect(getUnbankedSlotCount(board)).toBeLessThanOrEqual(4);

    expect(toggleFlag(board, 0, 0)).toBe(true);
    expect(board.cells[0][0].flagged).toBe(true);
  });

  it('5x5 Nonogram crafts Paleolithic artifacts and grants +1 tolerance with 310C sand-bath heat treatment', () => {
    const cold = createNonogramState('flint_scraper', false);
    const heated = createNonogramState('flint_scraper', true);
    expect(cold.maxMistakes).toBe(3);
    expect(heated.maxMistakes).toBe(4);

    const pat = NONOGRAM_PATTERNS.flint_scraper;
    let solved = false;
    for (let r = 0; r < pat.size; r++) {
      for (let c = 0; c < pat.size; c++) {
        if (pat.solution[r][c] === 1) {
          const out = applyNonogramAction(heated, r, c, 'core');
          if (out.solved) solved = true;
        }
      }
    }
    expect(solved).toBe(true);
    expect(heated.status).toBe('solved');
  });

  it('advances active tech automatically via Camp Insight (⚡/h) and jumps +50% on Eureka boost', () => {
    const t0 = 1_700_000_000_000;
    const s = createInitialState(t0);
    // Eureka (+50% = 2⚡ out of 4⚡)
    addItem(s, 'flint_raw', 1);
    addItem(s, 'quartzite', 1);
    const res = evaluateEurekas(s);
    expect(res.eurekas).toContain('oldowan_knapping');
    expect(s.techs.oldowan_knapping.insight).toBe(2);

    // 1 real hour at 2⚡/h completes remaining 2⚡!
    s.timeOffsetMs += MS_PER_HOUR;
    const done = syncInsightResearch(s, t0);
    expect(done).toContain('oldowan_knapping');
    expect(s.techs.oldowan_knapping.completed).toBe(true);
  });

  it('supports camp decorating placement, 90-degree rotation, and 100% material refund on demolish', () => {
    const t0 = 1_700_000_000_000;
    const s = createInitialState(t0);
    addItem(s, 'quartzite', 1);
    expect(placeBuilding(s, 'stone_cairn', 5, 5, 0, false)).toBe(true);
    expect(s.inventory.quartzite ?? 0).toBe(0);

    const b = getActiveBuildings(s)[0];
    expect(rotateBuilding(s, b.id)).toBe(true);
    expect(b.rot).toBe(1);

    expect(removeBuildingWithRefund(s, b.id)).toBe(true);
    expect(getActiveBuildings(s).length).toBe(0);
    expect(s.inventory.quartzite).toBe(1);
  });

  it('caps stress-free ripening jobs cleanly at 100% with zero rot even after 24h', () => {
    const t0 = 1_700_000_000_000;
    const s = createInitialState(t0);
    s.retting = { startedAtMs: t0, durationMs: 2 * MS_PER_HOUR };
    expect(getJobPercent(s.retting, s, t0 + MS_PER_HOUR)).toBe(50);
    expect(getJobPercent(s.retting, s, t0 + 24 * MS_PER_HOUR)).toBe(100);
  });

  it('builds deterministic decorated showcase homestead with bridges, lamps, and complete translations', () => {
    const t0 = 1_700_000_000_000;
    const s = createShowcaseHomesteadState(t0);
    expect(getActiveBuildings(s).length).toBeGreaterThanOrEqual(15);
    expect(getInsightPerHour(s, t0)).toBeGreaterThanOrEqual(10);
    for (const [k, v] of Object.entries(UI_TEXT)) {
      expect(v.ko.trim().length, `Missing KO for ${k}`).toBeGreaterThan(0);
      expect(v.en.trim().length, `Missing EN for ${k}`).toBeGreaterThan(0);
    }
  });
});
