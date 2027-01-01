import { describe, it, expect } from 'vitest';
import { createGatherBoard, revealCell, toggleFlag } from '../src/puzzles/minesweeper';
import { applyNonogramAction, createNonogramState, NONOGRAM_PATTERNS } from '../src/puzzles/nonogram';
import {
  addItem,
  advanceResearch,
  createInitialState,
  createShowcaseHomesteadState,
  evaluateEurekas,
  getCharcoalStatus,
  getKilnMoisturePercent,
  getPioneerStage,
  getRettingPercent,
  MS_PER_HOUR,
  placeBuilding,
} from '../src/state/gameState';
import { UI_TEXT } from '../src/i18n';

describe('Project Clay & Iron v6.0 Core Engines', () => {
  it('starts on Day 1 with empty plot (zero buildings) and Korean default language', () => {
    const s = createInitialState(1_700_000_000_000);
    expect(s.lang).toBe('ko');
    expect(s.buildings.length).toBe(0);
    expect(Object.keys(s.inventory).length).toBe(0);
  });

  it('Minesweeper guarantees safe first click and consumes real timber props in quarry', () => {
    const board = createGatherBoard('mine');
    const ctx = {
      hasScraper: true,
      hasAxe: true,
      hasGroundAxe: false,
      hasCopperAxe: false,
      weather: 'clear' as const,
      season: 'spring' as const,
    };
    const res = revealCell(board, 3, 3, ctx, () => 0.25);
    expect(res.hitHazard).toBe(false);
    expect(res.newlyRevealed).toBeGreaterThan(0);

    // No props -> blocked
    const denied = toggleFlag(board, 0, 0, 0);
    expect(denied.changed).toBe(false);
    expect(denied.reason).toBe('no_props');

    // With prop -> consumes 1
    const ok = toggleFlag(board, 0, 0, 2);
    expect(ok.changed).toBe(true);
    expect(ok.propDelta).toBe(-1);
  });

  it('Nonogram solves flint scraper and respects 310C sand-bath +1 mistake tolerance', () => {
    const cold = createNonogramState('flint_scraper', false);
    const heated = createNonogramState('flint_scraper', true);
    expect(heated.maxMistakes).toBe(cold.maxMistakes + 1);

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

  it('triggers +50% Eureka boost on physical discovery and unlocks building placement', () => {
    const now = 1_700_000_000_000;
    const s = createInitialState(now);
    addItem(s, 'flint_raw', 1);
    const eurekas = evaluateEurekas(s, now);
    expect(eurekas).toContain('lithic_percussion');
    expect(s.techs.lithic_percussion.progress).toBe(50);

    advanceResearch(s, 'lithic_percussion', 50);
    expect(s.techs.lithic_percussion.completed).toBe(true);

    addItem(s, 'sticks', 2);
    addItem(s, 'quartzite', 1);
    expect(placeBuilding(s, 'workbench', 4, 3)).toBe(true);
    expect(s.buildings.length).toBe(1);
  });

  it('tracks real-time Bast Retting (including >100% rot), Pottery drying, and 18h Charcoal cooling', () => {
    const t0 = 1_700_000_000_000;
    const s = createInitialState(t0);
    s.retting = { startedAtMs: t0, durationOptimalMs: 12 * MS_PER_HOUR, scraped: false, sTwisted: false, zPlied: false };
    s.kiln = { clayType: 'fine', temperAdded: true, burnished: true, dryingStartedAtMs: t0, firingTempC: 25, firingState: 'drying' };
    s.charcoal = { startedAtMs: t0, phase: 'sealed' };

    expect(getRettingPercent(s, t0 + 12 * MS_PER_HOUR)).toBe(85);
    expect(getRettingPercent(s, t0 + 16 * MS_PER_HOUR)).toBeGreaterThan(100);
    expect(getKilnMoisturePercent(s, t0 + 12 * MS_PER_HOUR)).toBeLessThanOrEqual(15);
    expect(getCharcoalStatus(s, t0 + 10 * MS_PER_HOUR).phase).toBe('carbonizing');
    expect(getCharcoalStatus(s, t0 + 15 * MS_PER_HOUR).phase).toBe('cooling');
    expect(getCharcoalStatus(s, t0 + 19 * MS_PER_HOUR).phase).toBe('ready');
  });

  it('has complete Korean and English translations for every UI key', () => {
    for (const [k, v] of Object.entries(UI_TEXT)) {
      expect(v.ko.trim().length, `Missing KO for ${k}`).toBeGreaterThan(0);
      expect(v.en.trim().length, `Missing EN for ${k}`).toBeGreaterThan(0);
    }
  });

  it('builds deterministic Stage 2 showcase homestead state with 7 stations and ~78% retting', () => {
    const t0 = 1_700_000_000_000;
    const s = createShowcaseHomesteadState(t0);
    expect(getPioneerStage(s)).toBe(2);
    expect(s.buildings.length).toBe(7);
    const pct = getRettingPercent(s, t0);
    expect(pct).toBeGreaterThanOrEqual(75);
    expect(pct).toBeLessThanOrEqual(80);
  });
});
