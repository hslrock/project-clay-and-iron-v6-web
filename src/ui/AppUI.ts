import { Lang, pick, t } from '../i18n';
import { ARTIFACT_IDS, ITEMS } from '../data/items';
import { TECH_NODES, getTechById, PaleolithicStage } from '../data/techTree';
import { BUILDINGS, BUILDING_LIST, StationType } from '../data/buildings';
import {
  addItem,
  canPlaceBuilding,
  clearSavedState,
  consumeItems,
  createInitialState,
  evaluateEurekas,
  GameState,
  getBagSlotCapacity,
  getCalendar,
  getInsightPerHour,
  getJobPercent,
  getSimNowMs,
  getTechPercent,
  getTechRemainingHours,
  getUnlockedOutfits,
  hasItems,
  IslandId,
  isTechUnlockedPrereqs,
  isTundraUnlocked,
  moveBuilding,
  MS_PER_DAY,
  MS_PER_HOUR,
  OutfitId,
  placeBuilding,
  PlacedBuilding,
  removeBuildingWithRefund,
  rotateBuilding,
  saveState,
  syncInsightResearch,
  TimeOfDayMode,
} from '../state/gameState';
import {
  createGatherBoard,
  GatherBoard,
  GatherContext,
  GatherZone,
  getUnbankedSlotCount,
  revealCell,
  toggleFlag,
} from '../puzzles/minesweeper';
import {
  applyNonogramAction,
  createNonogramState,
  NONOGRAM_LIST,
  NONOGRAM_PATTERNS,
  NonogramRecipeId,
  NonogramState,
} from '../puzzles/nonogram';
import { renderPioneerPortraitSvg } from './portrait';
import { VoxelScene, VoxelClickEvent } from '../voxel/VoxelScene';
import { sfx } from '../audio/sfx';

type ActiveModal = 'none' | 'gather' | 'tech' | 'bag' | 'codex' | 'menu' | 'nonogram';

interface ToastMessage {
  id: number;
  text: string;
  isError: boolean;
}

const OUTFIT_LABELS: Record<OutfitId, { ko: string; en: string }> = {
  tunic: { ko: '기본 튜닉', en: 'Basic Tunic' },
  poncho: { ko: '가죽 판초', en: 'Hide Poncho' },
  straw: { ko: '밀짚모자 · 바구니', en: 'Straw Hat & Basket' },
  parka: { ko: '겨울 모피 파카', en: 'Winter Fur Parka' },
  shell: { ko: '조개 목걸이 · 뼈 피리', en: 'Shell & Flute' },
};

export class AppUI {
  private hudRoot: HTMLElement;
  private state: GameState;
  private voxel: VoxelScene;

  private activeModal: ActiveModal = 'none';
  private activeStation: PlacedBuilding | null = null;
  private buildMode = false;
  private movingBuildingId: string | null = null;
  private popupTab: 'station' | 'decor' = 'station';
  private previewRot: 0 | 1 | 2 | 3 = 0;
  private tilePopup: { tx: number; tz: number; isWater: boolean; screenX: number; screenY: number } | null = null;

  private gatherZone: GatherZone = 'river';
  private gatherBoard: GatherBoard = createGatherBoard('river');
  private gatherFlagMode = false;

  private nonogram: NonogramState | null = null;
  private nonogramMode: 'core' | 'chip' = 'core';

  private selectedCodexId = TECH_NODES[0].id;
  private resetArmed = false;
  private toasts: ToastMessage[] = [];
  private toastSeq = 1;

  constructor(hudRoot: HTMLElement, state: GameState, voxel: VoxelScene) {
    this.hudRoot = hudRoot;
    this.state = state;
    this.voxel = voxel;
    sfx.masterVolume = state.masterVolume / 100;
    sfx.sfxVolume = state.sfxVolume / 100;
    syncInsightResearch(this.state);
    this.voxel.syncState(this.state);
    this.render();

    window.setInterval(() => {
      const done = syncInsightResearch(this.state);
      for (const id of done) {
        const node = getTechById(id);
        if (node) {
          sfx.playEureka();
          this.pushToast(
            this.lang() === 'ko' ? `기술 완료! [${node.name.ko}]` : `Tech Mastered! [${node.name.en}]`
          );
        }
      }
      if (done.length > 0 || this.activeStation || this.activeModal === 'tech' || this.activeModal === 'menu') {
        this.voxel.syncState(this.state);
        this.render();
      }
    }, 15000);
  }

  public openModalByName(modal: 'tech' | 'gather' | 'bag' | 'codex'): void {
    this.activeStation = null;
    this.voxel.focusStation(null);
    this.tilePopup = null;
    this.buildMode = false;
    this.movingBuildingId = null;
    this.voxel.setBuildMode(false, false);
    if (modal === 'gather') {
      this.openGather(this.gatherZone);
    } else {
      this.activeModal = modal;
      this.render();
    }
  }

  public handleVoxelClick(ev: VoxelClickEvent): void {
    if (this.activeModal !== 'none') return;

    if (this.movingBuildingId && ev.kind === 'empty_tile') {
      if (moveBuilding(this.state, this.movingBuildingId, ev.tx, ev.tz, ev.isWater)) {
        sfx.playEureka();
        this.pushToast(this.lang() === 'ko' ? '위치를 옮겼습니다!' : 'Moved placement!');
      } else {
        sfx.playFail();
        this.pushToast(
          this.lang() === 'ko' ? '이 타일에는 놓을 수 없습니다.' : 'Cannot move onto that tile.',
          true
        );
      }
      this.movingBuildingId = null;
      this.voxel.setBuildMode(false, false);
      this.commitState();
      return;
    }

    if (ev.kind === 'station') {
      sfx.playUiClick();
      this.tilePopup = null;
      this.buildMode = false;
      this.voxel.setBuildMode(false, false);
      this.activeStation = ev.building;
      this.voxel.focusStation(ev.building);
      this.render();
    } else if (ev.kind === 'natural') {
      sfx.playUiClick();
      this.tilePopup = null;
      this.buildMode = false;
      this.voxel.setBuildMode(false, false);
      this.openGather(ev.zone);
    } else if (ev.kind === 'empty_tile') {
      sfx.playUiClick();
      if (ev.isWater) this.popupTab = 'decor';
      this.tilePopup = { tx: ev.tx, tz: ev.tz, isWater: ev.isWater, screenX: ev.screenX, screenY: ev.screenY };
      this.render();
    }
  }

  private lang(): Lang {
    return this.state.lang;
  }

  private pushToast(text: string, isError = false): void {
    const id = this.toastSeq++;
    this.toasts.push({ id, text, isError });
    if (this.toasts.length > 4) this.toasts.shift();
    this.render();
    window.setTimeout(() => {
      this.toasts = this.toasts.filter((x) => x.id !== id);
      this.render();
    }, 3600);
  }

  private commitState(): void {
    const doneFromTime = syncInsightResearch(this.state);
    const { eurekas, completed } = evaluateEurekas(this.state);
    for (const techId of eurekas) {
      const node = getTechById(techId);
      if (node) {
        sfx.playEureka();
        this.pushToast(
          this.lang() === 'ko'
            ? `상승 요건 (+50%) 달성! [${node.name.ko}]`
            : `Boost (+50%) Achieved! [${node.name.en}]`
        );
      }
    }
    for (const techId of [...doneFromTime, ...completed]) {
      const node = getTechById(techId);
      if (node) {
        sfx.playEureka();
        this.pushToast(
          this.lang() === 'ko' ? `기술 연구 완료! [${node.name.ko}]` : `Technology Mastered! [${node.name.en}]`
        );
      }
    }
    saveState(this.state);
    this.voxel.syncState(this.state);
    this.render();
  }

  private getGatherContext(): GatherContext {
    return {
      hasScraper: this.state.craftedArtifacts.includes('flint_scraper') || (this.state.inventory.flint_scraper ?? 0) > 0,
      hasHandaxe: this.state.craftedArtifacts.includes('acheulean_handaxe'),
      hasHarpoon: this.state.craftedArtifacts.includes('bone_harpoon'),
    };
  }

  private openGather(zone: GatherZone): void {
    this.gatherZone = zone;
    this.gatherBoard = createGatherBoard(zone);
    this.gatherFlagMode = false;
    this.activeModal = 'gather';
    this.tilePopup = null;
    this.render();
  }

  private openNonogram(recipeId: NonogramRecipeId): void {
    const pat = NONOGRAM_PATTERNS[recipeId];
    const canUseHeated = pat.inputItemId === 'flint_raw' && (this.state.inventory.flint_heated ?? 0) > 0;
    const neededId = canUseHeated ? 'flint_heated' : pat.inputItemId;
    if ((this.state.inventory[neededId] ?? 0) < 1) {
      sfx.playFail();
      this.pushToast(
        this.lang() === 'ko'
          ? `${ITEMS[neededId].name.ko} 1개가 필요합니다.`
          : `Requires 1 ${ITEMS[neededId].name.en}.`,
        true
      );
      return;
    }
    // Cozy stress-free rule: consume raw material only on completion (or free retry on mistake!)
    this.nonogram = createNonogramState(recipeId, canUseHeated);
    this.nonogramMode = 'core';
    this.activeModal = 'nonogram';
    this.render();
  }

  private formatCost(cost: Record<string, number>): string {
    return Object.entries(cost)
      .map(([id, qty]) => `${pick(this.lang(), ITEMS[id].name)} ${qty}`)
      .join(' · ');
  }

  private formatHours(hours: number): string {
    const L = this.lang();
    if (hours <= 0.02) return L === 'ko' ? '곧 완료' : 'Almost done';
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    if (h === 0) return L === 'ko' ? `${Math.max(1, m)}분` : `${Math.max(1, m)}m`;
    if (m === 0) return L === 'ko' ? `${h}시간` : `${h}h`;
    return L === 'ko' ? `${h}시간 ${m}분` : `${h}h ${m}m`;
  }

  private ringSvg(pct: number, color: string, size = 44): string {
    const r = size / 2 - 4;
    const c = 2 * Math.PI * r;
    const dash = ((100 - Math.max(0, Math.min(100, pct))) / 100) * c;
    return `
      <svg class="tech-ring-svg" viewBox="0 0 ${size} ${size}">
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#1b1f26" stroke-width="4" />
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="4"
          stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${dash.toFixed(1)}" stroke-linecap="round" />
      </svg>
    `;
  }

  private render(): void {
    const L = this.lang();
    const cal = getCalendar(this.state);
    const insightRate = getInsightPerHour(this.state);
    const isTundra = this.state.activeIsland === 'tundra';

    const seasonName =
      cal.season === 'spring'
        ? t(L, 'seasonSpring')
        : cal.season === 'summer'
          ? t(L, 'seasonSummer')
          : cal.season === 'autumn'
            ? t(L, 'seasonAutumn')
            : t(L, 'seasonWinter');

    const todName =
      cal.effectiveTod === 'day' ? t(L, 'todDay') : cal.effectiveTod === 'dusk' ? t(L, 'todDusk') : t(L, 'todNight');
    const islandName = isTundra ? t(L, 'islandTundra') : t(L, 'islandRiverbank');

    const activeTech = this.state.activeTechId ? getTechById(this.state.activeTechId) : null;
    const activePct = activeTech ? getTechPercent(this.state, activeTech.id) : 100;
    const activeEta = activeTech ? this.formatHours(getTechRemainingHours(this.state, activeTech.id)) : t(L, 'allMastered');

    const contextPillText = this.activeStation
      ? pick(L, BUILDINGS[this.activeStation.type].pillTitle)
      : `${islandName} · ${seasonName} · ${todName}`;

    const showBack = this.activeStation !== null || this.activeModal !== 'none';

    this.hudRoot.innerHTML = `
      <!-- Top-Left Cozy Insight HUD (NO 4 survival bars!) -->
      <div class="hud-top-left">
        <div class="ci-panel status-card">
          <div class="portrait-frame" data-open-bag="1" title="${t(L, 'wardrobeTitle')}">
            ${renderPioneerPortraitSvg(this.state.outfit, isTundra)}
          </div>
          <div class="status-meta">
            <div class="insight-row">
              <span class="insight-badge">⚡ ${t(L, 'insightLabel')} +${insightRate}${t(L, 'insightUnit')}</span>
              <span style="font-size:11px;color:var(--muted);font-weight:700">🏛 ${this.state.craftedArtifacts.length}/6</span>
            </div>
            <div class="active-tech-mini" data-open-tech="1">
              <div class="mini-ring-wrap" style="position:relative;display:flex;align-items:center;justify-content:center">
                ${this.ringSvg(activePct, activeTech ? '#c084fc' : '#69a85a', 26)}
                <span style="position:relative;font-size:11px">${activeTech ? activeTech.icon : '✨'}</span>
              </div>
              <div class="mini-tech-info">
                <div class="mini-tech-name">${activeTech ? pick(L, activeTech.name) : t(L, 'allMastered')}</div>
                <div class="mini-tech-eta">${activeTech ? `${activePct}% · ${activeEta}` : '12 / 12 ✓'}</div>
              </div>
            </div>
          </div>
        </div>
        <div class="ci-panel context-pill">${contextPillText}</div>
      </div>

      <!-- Top-Right Unified Hub (6 clean text buttons) -->
      <div class="ci-panel hud-top-right">
        <button class="nav-btn ${this.buildMode ? 'active' : ''}" data-nav="build">${t(L, 'navBuild')}</button>
        <button class="nav-btn ${this.activeModal === 'gather' ? 'active' : ''}" data-nav="gather">${t(L, 'navGather')}</button>
        <button class="nav-btn ${this.activeModal === 'tech' ? 'active' : ''}" data-nav="tech">${t(L, 'navTech')}</button>
        <button class="nav-btn ${this.activeModal === 'bag' ? 'active' : ''}" data-nav="bag">${t(L, 'navBag')}</button>
        <button class="nav-btn ${this.activeModal === 'codex' ? 'active' : ''}" data-nav="codex">${t(L, 'navCodex')}</button>
        <button class="nav-btn ${this.activeModal === 'menu' ? 'active' : ''}" data-nav="menu">${t(L, 'navMenu')}</button>
      </div>

      ${
        showBack
          ? `<div class="hud-bottom-left">
              <button class="ci-panel ci-btn" data-action="back">◀ ${t(L, 'back')}</button>
            </div>`
          : `<div class="ci-panel bottom-hint">
              ${this.movingBuildingId ? t(L, 'moveModeActive') : this.buildMode ? t(L, 'buildModeActive') : t(L, 'buildHint')}
            </div>`
      }

      ${this.tilePopup ? this.renderTilePopup() : ''}
      ${this.activeStation && this.activeModal === 'none' ? this.renderStationPanel(this.activeStation) : ''}
      ${this.activeModal === 'gather' ? this.renderGatherModal() : ''}
      ${this.activeModal === 'nonogram' ? this.renderNonogramModal() : ''}
      ${this.activeModal === 'tech' ? this.renderTechModal() : ''}
      ${this.activeModal === 'bag' ? this.renderBagModal() : ''}
      ${this.activeModal === 'codex' ? this.renderCodexModal() : ''}
      ${this.activeModal === 'menu' ? this.renderMenuModal() : ''}

      <div class="toast-stack">
        ${this.toasts.map((m) => `<div class="toast-msg ${m.isError ? 'error' : ''}">${m.text}</div>`).join('')}
      </div>
    `;

    this.bindEvents();
  }

  private renderTilePopup(): string {
    const L = this.lang();
    const pop = this.tilePopup!;
    const left = Math.min(window.innerWidth - 340, Math.max(18, pop.screenX + 12));
    const top = Math.min(window.innerHeight - 450, Math.max(96, pop.screenY - 40));

    const items = BUILDING_LIST.filter((def) => {
      if (pop.isWater) return Boolean(def.onWaterOnly);
      return !def.onWaterOnly && def.category === this.popupTab;
    });

    const rows = items
      .map((def) => {
        const chk = canPlaceBuilding(this.state, def.id, pop.isWater);
        const btnText = chk.ok
          ? t(L, 'placeBtn')
          : chk.reason === 'exists'
            ? t(L, 'alreadyBuilt')
            : chk.reason === 'tech'
              ? t(L, 'lockedByTech')
              : t(L, 'insufficientRes');
        return `
          <div class="tile-build-row">
            <div class="tile-build-info">
              <div class="tile-build-name">${def.icon} ${pick(L, def.name)} ${def.insightBonus > 0 ? `<span style="color:var(--amber);font-size:11px">+${def.insightBonus}⚡</span>` : ''}</div>
              <div class="tile-build-cost">${this.formatCost(def.cost)}</div>
            </div>
            <button class="ci-btn ${chk.ok ? 'ci-btn-accent' : ''}" data-place-building="${def.id}" ${chk.ok ? '' : 'disabled'}>
              ${btnText}
            </button>
          </div>
        `;
      })
      .join('');

    return `
      <div class="ci-panel tile-popup" style="left:${left}px;top:${top}px">
        <div class="tile-popup-header">
          <span>${t(L, 'tilePopupTitle')}</span>
          <div style="display:flex;gap:6px;align-items:center">
            <button class="ci-btn" style="padding:3px 7px;font-size:11px" data-action="rot-preview">↻ ${this.previewRot * 90}°</button>
            <button class="ci-btn" style="padding:3px 7px;font-size:11px" data-action="close-tile-popup">✕</button>
          </div>
        </div>
        ${
          !pop.isWater
            ? `<div class="popup-tabs">
                <button class="ci-btn ${this.popupTab === 'station' ? 'ci-btn-accent' : ''}" style="flex:1;padding:6px;font-size:11.5px" data-pop-tab="station">${t(L, 'tabStations')}</button>
                <button class="ci-btn ${this.popupTab === 'decor' ? 'ci-btn-accent' : ''}" style="flex:1;padding:6px;font-size:11.5px" data-pop-tab="decor">${t(L, 'tabDecor')}</button>
              </div>`
            : ''
        }
        ${rows}
      </div>
    `;
  }

  private renderStationPanel(b: PlacedBuilding): string {
    const L = this.lang();
    const def = BUILDINGS[b.type];
    let statusMain = `${def.icon} ${pick(L, def.name)}`;
    let statusSub = def.insightBonus > 0 ? `⚡ +${def.insightBonus}${t(L, 'insightUnit')}` : pick(L, def.pillTitle);
    let actionsHtml = '';

    if (b.type === 'workbench') {
      const heated = this.state.inventory.flint_heated ?? 0;
      const heatUnlocked = this.state.techs.sand_heat_treat?.completed;
      statusMain = L === 'ko' ? '석기 · 구석기 유물 공방' : 'Paleolithic Artifact Bench';
      statusSub =
        L === 'ko'
          ? `부싯돌 ${this.state.inventory.flint_raw ?? 0} · 열처리 ${heated} · 뼈 ${this.state.inventory.animal_bone ?? 0}`
          : `Flint ${this.state.inventory.flint_raw ?? 0} · Heated ${heated} · Bone ${this.state.inventory.animal_bone ?? 0}`;

      const recipeBtns = NONOGRAM_LIST.map((pat) => {
        const unlocked = this.state.techs[pat.requiredTech]?.completed;
        const done = this.state.craftedArtifacts.includes(pat.outputItemId);
        return `
          <button class="ci-btn station-action-btn ${unlocked ? 'ci-btn-accent' : ''}" data-station-act="nono:${pat.id}" ${unlocked ? '' : 'disabled'}>
            <span>${pick(L, pat.name)}</span>
            <span>${done ? '✓' : '5×5'}</span>
          </button>
        `;
      }).join('');

      actionsHtml = `
        ${recipeBtns}
        <button class="ci-btn station-action-btn" data-station-act="wb_sand_heat" ${heatUnlocked ? '' : 'disabled'}>
          <span>${L === 'ko' ? '310°C 모래욕 열처리 (+1 여유)' : '310°C Sand-Bath Flint (+1)'}</span>
          <span>${heatUnlocked ? '⏳' : '🔒'}</span>
        </button>
        <button class="ci-btn station-action-btn" data-station-act="wb_haft_axe" ${this.state.techs.birch_tar_hafting?.completed ? '' : 'disabled'}>
          <span>${L === 'ko' ? '자루 결속 돌도끼 완성' : 'Assemble Hafted Stone Axe'}</span>
          <span>🪓</span>
        </button>
      `;
    } else if (b.type === 'retting_pool') {
      const pct = getJobPercent(this.state.retting, this.state);
      statusMain = this.state.retting
        ? L === 'ko'
          ? `강물 수침 진행: ${pct}%`
          : `Water Retting: ${pct}%`
        : L === 'ko'
          ? '수침조 대기 중 (2시간 · 부패 없음)'
          : 'Retting Pool Ready (2h · No Rot)';
      statusSub =
        pct >= 100
          ? L === 'ko'
            ? '✨ 수침 완료! 노끈을 꼬아 수확하세요'
            : '✨ Ready! Twist into 3-ply ssZ cordage'
          : L === 'ko'
            ? 'Abri du Maras(5만 년 전) 3합 ssZ 노끈'
            : 'Abri du Maras (50 ka) 3-ply ssZ cordage';
      actionsHtml = `
        <button class="ci-btn station-action-btn ${!this.state.retting ? 'ci-btn-accent' : ''}" data-station-act="ret_soak" ${this.state.retting ? 'disabled' : ''}>
          <span>${L === 'ko' ? '속껍질 강물 침지 (2시간)' : 'Soak Inner Bark (2h)'}</span>
          <span>2×</span>
        </button>
        <button class="ci-btn station-action-btn ${pct >= 100 ? 'ci-btn-accent' : ''}" data-station-act="ret_harvest" ${pct >= 100 ? '' : 'disabled'}>
          <span>${L === 'ko' ? 'ssZ 역방향 합사 노끈 수확' : 'Harvest 3-Ply ssZ Cordage'}</span>
          <span>+2</span>
        </button>
        <button class="ci-btn station-action-btn" data-station-act="ret_basket" ${(this.state.inventory.bast_cordage ?? 0) >= 2 && !(this.state.inventory.reed_basket ?? 0) ? '' : 'disabled'}>
          <span>${L === 'ko' ? '인피 코일 바구니 (8칸 가방)' : 'Craft 8-Slot Bast Basket'}</span>
          <span>${(this.state.inventory.reed_basket ?? 0) > 0 ? '✓' : '2×'}</span>
        </button>
      `;
    } else if (b.type === 'hearth') {
      const pct = getJobPercent(this.state.boilJob, this.state);
      statusMain = this.state.hearthLit
        ? L === 'ko'
          ? '모닥불 점화 중 (+1⚡/시간)'
          : 'Hearth Lit (+1⚡/h)'
        : L === 'ko'
          ? '점화 대기 (황철석 + 부싯깃)'
          : 'Unlit Hearth (Pyrite + Tinder)';
      statusSub = this.state.boilJob
        ? L === 'ko'
          ? `도토리 돌끓이기: ${pct}%`
          : `Acorn Stone-Boiling: ${pct}%`
        : L === 'ko'
          ? '따뜻한 도토리 죽은 2시간 동안 통찰력 +1⚡!'
          : 'Warm acorn porridge grants +1⚡/h for 2h!';
      actionsHtml = `
        <button class="ci-btn station-action-btn ${!this.state.hearthLit ? 'ci-btn-accent' : ''}" data-station-act="hr_ignite" ${this.state.hearthLit ? 'disabled' : ''}>
          <span>${L === 'ko' ? '황철석 타격 점화' : 'Strike Pyrite Sparks'}</span>
          <span>🔥</span>
        </button>
        <button class="ci-btn station-action-btn ${this.state.hearthLit && !this.state.boilJob ? 'ci-btn-accent' : ''}" data-station-act="hr_boil_start" ${this.state.hearthLit && !this.state.boilJob && this.state.techs.stone_boiling?.completed ? '' : 'disabled'}>
          <span>${L === 'ko' ? '도토리 용탈 · 돌끓이기 (1시간)' : 'Stone-Boil Acorns (1h)'}</span>
          <span>2×</span>
        </button>
        <button class="ci-btn station-action-btn ${pct >= 100 ? 'ci-btn-accent' : ''}" data-station-act="hr_boil_collect" ${pct >= 100 ? '' : 'disabled'}>
          <span>${L === 'ko' ? '구수한 도토리 죽 수확' : 'Collect Warm Porridge'}</span>
          <span>🍲</span>
        </button>
      `;
    } else if (b.type === 'tar_pit') {
      const pct = getJobPercent(this.state.tarJob, this.state);
      statusMain = this.state.tarJob
        ? L === 'ko'
          ? `자작나무 타르 건류: ${pct}%`
          : `Birch Tar Distilling: ${pct}%`
        : L === 'ko'
          ? '자작나무 타르 화덕 대기 (2시간)'
          : 'Birch Tar Pit Ready (2h)';
      statusSub =
        pct >= 100
          ? L === 'ko'
            ? '✨ 방수 천연 타르 추출 완료!'
            : '✨ Waterproof birch tar ready!'
          : L === 'ko'
            ? 'Campitello(19만 년 전) 산소차단 건류'
            : 'Campitello (191 ka) oxygen-free distillation';
      actionsHtml = `
        <button class="ci-btn station-action-btn ${!this.state.tarJob ? 'ci-btn-accent' : ''}" data-station-act="tar_start" ${this.state.tarJob ? 'disabled' : ''}>
          <span>${L === 'ko' ? '자작나무 껍질 건류 시작 (2시간)' : 'Start Bark Distillation (2h)'}</span>
          <span>2×</span>
        </button>
        <button class="ci-btn station-action-btn ${pct >= 100 ? 'ci-btn-accent' : ''}" data-station-act="tar_collect" ${pct >= 100 ? '' : 'disabled'}>
          <span>${L === 'ko' ? '자작나무 타르 수확' : 'Collect Birch Bark Tar'}</span>
          <span>+2</span>
        </button>
      `;
    } else if (b.type === 'hide_rack') {
      const pct = getJobPercent(this.state.hideJob, this.state);
      statusMain = this.state.hideJob
        ? L === 'ko'
          ? `가죽 훈연 숙성: ${pct}%`
          : `Hide Smoke-Curing: ${pct}%`
        : L === 'ko'
          ? '가죽 건조대 대기 (3시간)'
          : 'Hide Drying Rack Ready (3h)';
      statusSub =
        pct >= 100
          ? L === 'ko'
            ? '✨ 부드러운 방수 가죽 완성!'
            : '✨ Supple waterproof leather ready!'
          : L === 'ko'
            ? '알데히드 훈연 후 뼈바늘로 겨울 파카 바느질'
            : 'Smoke-cure hides to stitch cozy winter parkas';
      actionsHtml = `
        <button class="ci-btn station-action-btn ${!this.state.hideJob ? 'ci-btn-accent' : ''}" data-station-act="hide_start" ${this.state.hideJob ? 'disabled' : ''}>
          <span>${L === 'ko' ? '가죽 걸어 훈연 시작 (3시간)' : 'Hang & Smoke Hide (3h)'}</span>
          <span>1×</span>
        </button>
        <button class="ci-btn station-action-btn ${pct >= 100 ? 'ci-btn-accent' : ''}" data-station-act="hide_collect" ${pct >= 100 ? '' : 'disabled'}>
          <span>${L === 'ko' ? '훈연 방수 가죽 수확' : 'Collect Smoked Leather'}</span>
          <span>+2</span>
        </button>
        <button class="ci-btn station-action-btn" data-station-act="open_wardrobe">
          <span>${L === 'ko' ? '개척자 옷장 열기' : 'Open Pioneer Wardrobe'}</span>
          <span>🧥</span>
        </button>
      `;
    } else if (b.type === 'shelter') {
      actionsHtml = `
        <button class="ci-btn station-action-btn ci-btn-accent" data-station-act="open_wardrobe">
          <span>${L === 'ko' ? '개척자 옷장 갈아입히기' : 'Change Pioneer Outfit'}</span>
          <span>🧥</span>
        </button>
        <button class="ci-btn station-action-btn" data-station-act="toggle_tod">
          <span>${L === 'ko' ? '낮 · 황혼 · 밤 분위기 감상' : 'Cycle Day · Dusk · Night'}</span>
          <span>🌙</span>
        </button>
      `;
    } else if (b.type === 'ochre_gallery') {
      statusSub = L === 'ko' ? `전시 중인 구석기 유물: ${this.state.craftedArtifacts.length} / 6` : `Displayed Artifacts: ${this.state.craftedArtifacts.length} / 6`;
      actionsHtml = `
        <button class="ci-btn station-action-btn ci-btn-accent" data-station-act="open_wardrobe">
          <span>${L === 'ko' ? '유물 컬렉션 진열대 보기' : 'View Artifact Shelf'}</span>
          <span>🏛</span>
        </button>
        <button class="ci-btn station-action-btn" data-station-act="open_codex">
          <span>${L === 'ko' ? '고고학 현장 도감 읽기' : 'Open Archaeological Codex'}</span>
          <span>📖</span>
        </button>
      `;
    } else if (b.type === 'oil_lamp') {
      actionsHtml = `
        <button class="ci-btn station-action-btn ci-btn-accent" data-station-act="toggle_tod">
          <span>${L === 'ko' ? '황혼 · 밤 등잔 불빛 감상' : 'Preview Dusk & Night Glow'}</span>
          <span>🪔</span>
        </button>
      `;
    }

    return `
      <div class="ci-panel station-panel">
        <div class="station-status-box">
          <div class="station-status-main">${statusMain}</div>
          <div class="station-status-sub">${statusSub}</div>
        </div>
        ${actionsHtml}
        <div class="station-edit-row">
          <button class="ci-btn" style="padding:7px 4px;font-size:11px" data-edit-act="rotate">↻ ${t(L, 'rotateBtn')}</button>
          <button class="ci-btn" style="padding:7px 4px;font-size:11px" data-edit-act="move">✥ ${t(L, 'moveBtn')}</button>
          <button class="ci-btn ci-btn-danger" style="padding:7px 4px;font-size:11px" data-edit-act="remove">✕ ${L === 'ko' ? '환급' : 'Refund'}</button>
        </div>
        <div class="station-note">${pick(L, def.desc)}</div>
      </div>
    `;
  }

  private renderTechModal(): string {
    const L = this.lang();
    const insightRate = getInsightPerHour(this.state);
    const stages: Array<{ id: PaleolithicStage; title: string }> = [
      { id: 1, title: t(L, 'eraEarly') },
      { id: 2, title: t(L, 'eraMid') },
      { id: 3, title: t(L, 'eraLate') },
    ];

    const cols = stages
      .map((st) => {
        const cards = TECH_NODES.filter((n) => n.stage === st.id)
          .map((node) => {
            const prog = this.state.techs[node.id];
            const unlocked = isTechUnlockedPrereqs(this.state, node.id);
            const pct = getTechPercent(this.state, node.id);
            const isStudying = this.state.activeTechId === node.id && !prog.completed;
            const etaText = prog.completed
              ? `✓ ${t(L, 'techDone')}`
              : !unlocked
                ? `🔒 ${t(L, 'techLocked')}`
                : this.formatHours(getTechRemainingHours(this.state, node.id));
            const ringColor = prog.completed ? '#69a85a' : isStudying ? '#c084fc' : '#d99b38';

            return `
              <div class="tech-card ${prog.completed ? 'done' : isStudying ? 'studying' : !unlocked ? 'locked' : ''}" data-select-tech="${node.id}">
                <div class="tech-card-main">
                  <div class="tech-ring-box">
                    ${this.ringSvg(pct, ringColor, 44)}
                    <span class="tech-ring-icon">${node.icon}</span>
                  </div>
                  <div class="tech-card-body">
                    <div class="tech-card-top">
                      <span class="tech-card-name">${pick(L, node.name)}</span>
                      <span class="tech-card-eta">${etaText}</span>
                    </div>
                    <div class="unlock-badges">
                      ${node.unlockBadges.map((u) => `<span class="unlock-chip">${pick(L, u)}</span>`).join('')}
                    </div>
                  </div>
                </div>
                <div class="tech-boost-strip ${prog.eurekaTriggered ? 'boosted' : ''}">
                  <span>${prog.eurekaTriggered ? `✨ ${t(L, 'boostDone')}` : `↳ ${t(L, 'boostLabel')}: ${pick(L, node.eurekaHint)}`}</span>
                  <button class="ci-btn" style="padding:2px 6px;font-size:10px" data-open-codex="${node.id}">${t(L, 'viewCodex')}</button>
                </div>
              </div>
            `;
          })
          .join('');
        return `
          <div class="era-col">
            <div class="era-col-title">${st.title}</div>
            ${cards}
          </div>
        `;
      })
      .join('');

    return `
      <div class="modal-backdrop">
        <div class="ci-panel modal-card">
          <div class="modal-header">
            <span class="modal-title">
              <span>${t(L, 'techTitle')}</span>
              <span class="insight-badge">⚡ +${insightRate}${t(L, 'insightUnit')}</span>
            </span>
            <button class="ci-btn" data-action="close-modal">✕ ${t(L, 'close')}</button>
          </div>
          <div class="modal-body">
            <div style="font-size:12px;color:var(--muted)">${t(L, 'techSub')}</div>
            <div class="tech-grid-3">${cols}</div>
          </div>
        </div>
      </div>
    `;
  }

  private renderGatherModal(): string {
    const L = this.lang();
    const b = this.gatherBoard;
    const cap = getBagSlotCapacity(this.state);
    const used = getUnbankedSlotCount(b);
    const unbankedEntries = Object.entries(b.unbankedLoot);

    const cellsHtml = b.cells
      .flat()
      .map((cell) => {
        let cls = 'ms-cell';
        let inner = '';
        if (cell.revealed) {
          cls += ' revealed';
          if (cell.isHazard) {
            cls += ' hazard';
            inner = '💧';
          } else {
            const numHtml =
              cell.adjacentHazards > 0
                ? `<span class="num-${Math.min(4, cell.adjacentHazards)}">${cell.adjacentHazards}</span>`
                : '';
            const lootHtml = cell.lootItemId
              ? `<span class="ms-loot-tag">${pick(L, ITEMS[cell.lootItemId].name)}</span>`
              : '';
            inner = `${numHtml}${lootHtml}`;
          }
        } else if (cell.flagged) {
          cls += ' flagged';
          inner = '🚩';
        }
        return `<button class="${cls}" data-ms-r="${cell.row}" data-ms-c="${cell.col}">${inner}</button>`;
      })
      .join('');

    return `
      <div class="modal-backdrop">
        <div class="ci-panel modal-card" style="max-width:760px">
          <div class="modal-header">
            <span class="modal-title">${t(L, 'gatherTitle')}</span>
            <button class="ci-btn" data-action="close-modal">✕ ${t(L, 'close')}</button>
          </div>
          <div class="modal-body">
            <div class="zone-tabs">
              <button class="ci-btn ${this.gatherZone === 'river' ? 'ci-btn-accent' : ''}" data-zone="river">🌊 ${t(L, 'zoneRiver')}</button>
              <button class="ci-btn ${this.gatherZone === 'forest' ? 'ci-btn-accent' : ''}" data-zone="forest">🌲 ${t(L, 'zoneForest')}</button>
              <button class="ci-btn ${this.gatherZone === 'cliff' ? 'ci-btn-accent' : ''}" data-zone="cliff">🪨 ${t(L, 'zoneCliff')}</button>
            </div>
            <div style="font-size:12px;color:var(--muted)">${t(L, 'msHint')}</div>
            <div class="gather-layout">
              <div class="ms-grid" style="grid-template-columns:repeat(5, 58px)">${cellsHtml}</div>
              <div class="settings-box">
                <div style="display:flex;gap:6px">
                  <button class="ci-btn ${!this.gatherFlagMode ? 'ci-btn-accent' : ''}" style="flex:1" data-ms-mode="dig">⛏ ${t(L, 'msDigMode')}</button>
                  <button class="ci-btn ${this.gatherFlagMode ? 'ci-btn-accent' : ''}" style="flex:1" data-ms-mode="flag">🚩 ${t(L, 'msFlagMode')}</button>
                </div>
                <div style="font-size:12.5px;font-weight:800;color:var(--amber)">${t(L, 'msSlots')}: ${used} / ${cap}</div>
                <div style="font-size:12px;display:flex;flex-direction:column;gap:4px;min-height:92px">
                  ${
                    unbankedEntries.length === 0
                      ? `<span style="color:var(--muted)">${L === 'ko' ? '칸을 눌러 채집해 보세요!' : 'Click tiles to gather!'}</span>`
                      : unbankedEntries
                          .map(([id, qty]) => `<div>• ${pick(L, ITEMS[id].name)} × ${qty}</div>`)
                          .join('')
                  }
                </div>
                <button class="ci-btn ci-btn-accent" data-action="ms-bank" ${unbankedEntries.length > 0 && b.status === 'active' ? '' : 'disabled'}>
                  ✔ ${t(L, 'msSafeReturn')}
                </button>
                <button class="ci-btn" data-action="ms-reset">↻ ${t(L, 'msNewTrip')}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderNonogramModal(): string {
    const L = this.lang();
    const ng = this.nonogram!;
    const pat = NONOGRAM_PATTERNS[ng.recipeId];

    const colHeaderCells = ng.colClues
      .map((clue) => `<th class="nono-clue-col">${clue.join('<br/>')}</th>`)
      .join('');

    const rowsHtml = ng.marks
      .map((rowArr, r) => {
        const clue = `<th class="nono-clue-row">${ng.rowClues[r].join(' ')}</th>`;
        const cells = rowArr
          .map((m, c) => {
            const cls = m === 'core' ? 'nono-cell core' : m === 'chipped' ? 'nono-cell chipped' : 'nono-cell';
            const sym = m === 'core' ? '◆' : m === 'chipped' ? '×' : '';
            return `<td><button class="${cls}" data-nono-r="${r}" data-nono-c="${c}">${sym}</button></td>`;
          })
          .join('');
        return `<tr>${clue}${cells}</tr>`;
      })
      .join('');

    return `
      <div class="modal-backdrop">
        <div class="ci-panel modal-card" style="max-width:740px">
          <div class="modal-header">
            <span class="modal-title">${t(L, 'nonoTitle')} — ${pick(L, pat.name)}</span>
            <button class="ci-btn" data-action="close-modal">✕ ${t(L, 'close')}</button>
          </div>
          <div class="modal-body">
            <div style="font-size:12px;color:var(--muted)">${t(L, 'nonoHint')}</div>
            <div class="nono-wrap">
              <table class="nono-table">
                <thead><tr><th></th>${colHeaderCells}</tr></thead>
                <tbody>${rowsHtml}</tbody>
              </table>
              <div class="settings-box" style="min-width:230px">
                <div style="font-size:13px;font-weight:800;color:var(--amber)">
                  ${t(L, 'nonoTolerance')}: ${ng.maxMistakes - ng.mistakes} / ${ng.maxMistakes}
                  ${ng.heatTreated ? '<div style="font-size:11px;color:#8ad17a">310°C 열처리 (+1 여유)</div>' : ''}
                </div>
                <div style="display:flex;gap:6px">
                  <button class="ci-btn ${this.nonogramMode === 'core' ? 'ci-btn-accent' : ''}" style="flex:1" data-nono-mode="core">◆ ${t(L, 'nonoCoreMode')}</button>
                  <button class="ci-btn ${this.nonogramMode === 'chip' ? 'ci-btn-accent' : ''}" style="flex:1" data-nono-mode="chip">× ${t(L, 'nonoChipMode')}</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderBagModal(): string {
    const L = this.lang();
    const entries = Object.entries(this.state.inventory).filter(([, qty]) => qty > 0);
    const unlockedOutfits = getUnlockedOutfits(this.state);

    const wardrobeHtml = (['tunic', 'poncho', 'straw', 'parka', 'shell'] as OutfitId[])
      .map((id) => {
        const unlocked = unlockedOutfits.includes(id);
        const sel = this.state.outfit === id;
        return `
          <button class="ci-btn outfit-btn ${sel ? 'selected' : ''}" data-wear-outfit="${id}" ${unlocked ? '' : 'disabled'}>
            ${sel ? '✓ ' : unlocked ? '' : '🔒 '}${pick(L, OUTFIT_LABELS[id])}
          </button>
        `;
      })
      .join('');

    const artifactHtml = ARTIFACT_IDS.map((id) => {
      const done = this.state.craftedArtifacts.includes(id);
      const it = ITEMS[id];
      return `
        <div class="bag-item" style="opacity:${done ? 1 : 0.48};border-color:${done ? 'var(--amber)' : 'rgba(184,115,74,0.25)'}">
          <div style="font-weight:800;font-size:12.5px">
            <span class="bag-swatch" style="background:${it.color}"></span>${pick(L, it.name)} ${done ? '✨' : '🔒'}
          </div>
          <div style="font-size:11px;color:var(--muted)">${pick(L, it.desc)}</div>
        </div>
      `;
    }).join('');

    return `
      <div class="modal-backdrop">
        <div class="ci-panel modal-card">
          <div class="modal-header">
            <span class="modal-title">${t(L, 'bagTitle')} (${t(L, 'msSlots')} ${getBagSlotCapacity(this.state)})</span>
            <button class="ci-btn" data-action="close-modal">✕ ${t(L, 'close')}</button>
          </div>
          <div class="modal-body">
            <div>
              <div class="codex-sec-title">🧥 ${t(L, 'wardrobeTitle')}</div>
              <div class="wardrobe-row">${wardrobeHtml}</div>
            </div>
            <div>
              <div class="codex-sec-title">🏛 ${t(L, 'artifactsTitle')} (${this.state.craftedArtifacts.length}/6)</div>
              <div class="bag-grid">${artifactHtml}</div>
            </div>
            <div>
              <div class="codex-sec-title">🎒 ${L === 'ko' ? '보유 재료 & 요리' : 'Materials & Food'}</div>
              ${
                entries.length === 0
                  ? `<div style="padding:18px;text-align:center;color:var(--muted)">${t(L, 'bagEmpty')}</div>`
                  : `<div class="bag-grid">
                      ${entries
                        .map(([id, qty]) => {
                          const it = ITEMS[id];
                          if (!it) return '';
                          return `
                            <div class="bag-item">
                              <div style="display:flex;justify-content:space-between;font-weight:800;font-size:12.5px">
                                <span><span class="bag-swatch" style="background:${it.color}"></span>${pick(L, it.name)}</span>
                                <span style="color:var(--amber)">× ${qty}</span>
                              </div>
                              <div style="font-size:11px;color:var(--muted);line-height:1.4">${pick(L, it.desc)}</div>
                              ${
                                id === 'acorn_mush'
                                  ? `<button class="ci-btn ci-btn-accent" style="padding:5px 8px;font-size:11px" data-eat-porridge="1">${L === 'ko' ? '따뜻하게 먹기 (+1⚡ 2h)' : 'Eat Warm (+1⚡ 2h)'}</button>`
                                  : ''
                              }
                            </div>
                          `;
                        })
                        .join('')}
                    </div>`
              }
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderCodexModal(): string {
    const L = this.lang();
    const cur = getTechById(this.selectedCodexId) ?? TECH_NODES[0];
    return `
      <div class="modal-backdrop">
        <div class="ci-panel modal-card">
          <div class="modal-header">
            <span class="modal-title">${t(L, 'codexTitle')}</span>
            <button class="ci-btn" data-action="close-modal">✕ ${t(L, 'close')}</button>
          </div>
          <div class="modal-body">
            <div class="codex-layout">
              <div class="codex-list">
                ${TECH_NODES.map((n) => {
                  const done = this.state.techs[n.id]?.completed;
                  return `<button class="codex-item ${n.id === cur.id ? 'active' : ''}" data-codex-select="${n.id}">${n.icon} ${pick(L, n.name)} ${done ? '✓' : ''}</button>`;
                }).join('')}
              </div>
              <div class="codex-detail">
                <div style="font-size:17px;font-weight:800">${cur.icon} ${pick(L, cur.name)}</div>
                <div>
                  <div class="codex-sec-title">${t(L, 'codexRecord')}</div>
                  <div class="codex-sec-text">${pick(L, cur.codexRecord)}</div>
                </div>
                <div>
                  <div class="codex-sec-title">${t(L, 'codexPrinciple')}</div>
                  <div class="codex-sec-text">${pick(L, cur.codexPrinciple)}</div>
                </div>
                <div>
                  <div class="codex-sec-title">${t(L, 'codexBoost')}</div>
                  <div class="codex-sec-text">${pick(L, cur.eurekaHint)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderMenuModal(): string {
    const L = this.lang();
    const tundraOk = isTundraUnlocked(this.state);
    return `
      <div class="modal-backdrop">
        <div class="ci-panel modal-card" style="max-width:800px">
          <div class="modal-header">
            <span class="modal-title">${t(L, 'menuTitle')}</span>
            <button class="ci-btn" data-action="close-modal">✕ ${t(L, 'close')}</button>
          </div>
          <div class="modal-body">
            <div class="settings-grid">
              <div class="settings-box">
                <label style="font-size:12px;font-weight:800;color:var(--amber)">${t(L, 'menuLanguage')}</label>
                <select class="ci-select" id="lang-select">
                  <option value="ko" ${this.state.lang === 'ko' ? 'selected' : ''}>한국어 (기본)</option>
                  <option value="en" ${this.state.lang === 'en' ? 'selected' : ''}>English</option>
                </select>

                <label style="font-size:12px;font-weight:800;color:var(--amber);margin-top:4px">${t(L, 'menuIsland')}</label>
                <div style="display:flex;gap:6px">
                  <button class="ci-btn ${this.state.activeIsland === 'riverbank' ? 'ci-btn-accent' : ''}" style="flex:1" data-switch-island="riverbank">🌿 ${t(L, 'islandRiverbank')}</button>
                  <button class="ci-btn ${this.state.activeIsland === 'tundra' ? 'ci-btn-accent' : ''}" style="flex:1" data-switch-island="tundra" ${tundraOk ? '' : 'disabled'}>❄️ ${t(L, 'islandTundra')} ${tundraOk ? '' : '🔒'}</button>
                </div>

                <label style="font-size:12px;font-weight:800;color:var(--amber);margin-top:4px">${t(L, 'menuTimeOfDay')}</label>
                <select class="ci-select" id="tod-select">
                  <option value="day" ${this.state.timeOfDayMode === 'day' ? 'selected' : ''}>☀️ ${t(L, 'todDay')}</option>
                  <option value="dusk" ${this.state.timeOfDayMode === 'dusk' ? 'selected' : ''}>🌅 ${t(L, 'todDusk')}</option>
                  <option value="night" ${this.state.timeOfDayMode === 'night' ? 'selected' : ''}>🌙 ${t(L, 'todNight')}</option>
                  <option value="auto" ${this.state.timeOfDayMode === 'auto' ? 'selected' : ''}>⏱ ${L === 'ko' ? '현실 시계 자동' : 'Real Clock Auto'}</option>
                </select>

                <label style="font-size:12px;font-weight:700;margin-top:4px">${t(L, 'menuMasterVol')}: ${this.state.masterVolume}%</label>
                <input type="range" min="0" max="100" value="${this.state.masterVolume}" class="ci-range" id="vol-master" />
                <label style="font-size:12px;font-weight:700">${t(L, 'menuSfxVol')}: ${this.state.sfxVolume}%</label>
                <input type="range" min="0" max="100" value="${this.state.sfxVolume}" class="ci-range" id="vol-sfx" />
              </div>

              <div class="settings-box">
                <div style="font-size:12.5px;font-weight:800;color:var(--amber)">${t(L, 'menuTimeSimTitle')}</div>
                <div style="font-size:11.5px;color:var(--muted);line-height:1.45">${t(L, 'menuTimeSimDesc')}</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  <button class="ci-btn ci-btn-accent" data-action="skip-1h">⏩ ${t(L, 'menuSkip1h')}</button>
                  <button class="ci-btn ci-btn-accent" data-action="skip-3h">⏩ ${t(L, 'menuSkip3h')}</button>
                  <button class="ci-btn" data-action="skip-1d">⏩ ${t(L, 'menuSkip1d')}</button>
                </div>
                <div style="display:flex;gap:8px;margin-top:auto">
                  <button class="ci-btn" data-action="save-now">💾 ${t(L, 'menuSaveNow')}</button>
                  <button class="ci-btn ci-btn-danger" data-action="reset-world">
                    ${this.resetArmed ? t(L, 'menuResetConfirm') : t(L, 'menuReset1')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private handleStationAction(act: string): void {
    const L = this.lang();
    const now = getSimNowMs(this.state);

    if (act.startsWith('nono:')) {
      this.openNonogram(act.slice(5) as NonogramRecipeId);
      return;
    }
    if (act === 'wb_sand_heat') {
      if (!consumeItems(this.state, { flint_raw: 1, sand: 1 })) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '부싯돌 원석 1 + 강모래 1이 필요합니다.' : 'Needs 1 Raw Flint + 1 Sand.', true);
        return;
      }
      addItem(this.state, 'flint_heated', 1);
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '310°C 모래욕 열처리 완료! 네모로직 허용 오차 +1' : '310°C Flint ready! +1 Nonogram tolerance');
      this.commitState();
      return;
    }
    if (act === 'wb_haft_axe') {
      if (!consumeItems(this.state, { flint_axe_blade: 1, bast_cordage: 1, birch_tar: 1, sticks: 1 })) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '도끼날 1 + 3합 노끈 1 + 자작나무 타르 1 + 가지 1이 필요합니다.' : 'Needs Blade + Cordage + Birch Tar + Stick.', true);
        return;
      }
      addItem(this.state, 'stone_axe', 1);
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '자루 결속 돌도끼를 완성했습니다!' : 'Crafted Hafted Stone Axe!');
      this.commitState();
      return;
    }
    if (act === 'ret_soak') {
      if (!consumeItems(this.state, { bast_raw: 2 })) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '생나무 속껍질 2개가 필요합니다.' : 'Needs 2 Raw Inner Bark.', true);
        return;
      }
      this.state.retting = { startedAtMs: now, durationMs: 2 * MS_PER_HOUR };
      sfx.playWaterSplash();
      this.pushToast(L === 'ko' ? '속껍질을 강물 수침조에 담갔습니다. (2시간 후 완성 · 부패 없음)' : 'Submerged bark in water (2h, stress-free).');
      this.commitState();
      return;
    }
    if (act === 'ret_harvest' && getJobPercent(this.state.retting, this.state) >= 100) {
      this.state.retting = null;
      addItem(this.state, 'bast_cordage', 2);
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '3합 ssZ 인피 노끈 2개를 완성했습니다!' : 'Harvested 2× 3-Ply ssZ Cordage!');
      this.commitState();
      return;
    }
    if (act === 'ret_basket') {
      if (!consumeItems(this.state, { bast_cordage: 2 })) return;
      addItem(this.state, 'reed_basket', 1);
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '인피 코일 바구니 완성! 5×5 채집 슬롯이 8칸으로 넓어졌습니다.' : 'Bast Basket crafted! Bag capacity is now 8 slots.');
      this.commitState();
      return;
    }
    if (act === 'hr_ignite') {
      if (!hasItems(this.state, { pyrite: 1, tinder_fungus: 1 })) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '황철석 1 + 말굽버섯 부싯깃 1이 필요합니다.' : 'Needs 1 Iron Pyrite + 1 Tinder Fungus.', true);
        return;
      }
      consumeItems(this.state, { tinder_fungus: 1 });
      this.state.hearthLit = true;
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '황철석 불꽃으로 8돌 화덕을 점화했습니다!' : 'Lit the Stone Hearth with pyrite sparks!');
      this.commitState();
      return;
    }
    if (act === 'hr_boil_start') {
      if (!consumeItems(this.state, { acorn_raw: 2 })) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '가을 도토리 2개가 필요합니다.' : 'Needs 2 Wild Acorns.', true);
        return;
      }
      this.state.boilJob = { startedAtMs: now, durationMs: MS_PER_HOUR };
      sfx.playWaterSplash();
      this.pushToast(L === 'ko' ? '규암 돌끓이기로 도토리 죽을 끓이기 시작했습니다. (1시간)' : 'Started stone-boiling acorns (1h).');
      this.commitState();
      return;
    }
    if (act === 'hr_boil_collect' && getJobPercent(this.state.boilJob, this.state) >= 100) {
      this.state.boilJob = null;
      addItem(this.state, 'acorn_mush', 1);
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '구수한 도토리 죽을 완성했습니다!' : 'Collected Warm Acorn Porridge!');
      this.commitState();
      return;
    }
    if (act === 'tar_start') {
      if (!consumeItems(this.state, { birch_bark: 2 })) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '자작나무 껍질·송진 2개가 필요합니다.' : 'Needs 2 Birch Bark & Resin.', true);
        return;
      }
      this.state.tarJob = { startedAtMs: now, durationMs: 2 * MS_PER_HOUR };
      sfx.playUiClick();
      this.pushToast(L === 'ko' ? '자작나무 타르 건류를 시작했습니다. (2시간)' : 'Started birch tar dry distillation (2h).');
      this.commitState();
      return;
    }
    if (act === 'tar_collect' && getJobPercent(this.state.tarJob, this.state) >= 100) {
      this.state.tarJob = null;
      addItem(this.state, 'birch_tar', 2);
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '자작나무 타르 접착제 2개를 수확했습니다!' : 'Harvested 2× Birch Bark Tar!');
      this.commitState();
      return;
    }
    if (act === 'hide_start') {
      if (!consumeItems(this.state, { raw_hide: 1 })) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '천연 가죽·지방 1개가 필요합니다.' : 'Needs 1 Raw Hide & Tallow.', true);
        return;
      }
      this.state.hideJob = { startedAtMs: now, durationMs: 3 * MS_PER_HOUR };
      sfx.playUiClick();
      this.pushToast(L === 'ko' ? '가죽 건조대에 걸어 훈연 숙성을 시작했습니다. (3시간)' : 'Hung raw hide for smoke-curing (3h).');
      this.commitState();
      return;
    }
    if (act === 'hide_collect' && getJobPercent(this.state.hideJob, this.state) >= 100) {
      this.state.hideJob = null;
      addItem(this.state, 'smoked_leather', 2);
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '부드러운 훈연 방수 가죽 2개를 완성했습니다!' : 'Harvested 2× Smoked Leather!');
      this.commitState();
      return;
    }
    if (act === 'open_wardrobe') {
      this.activeModal = 'bag';
      this.render();
      return;
    }
    if (act === 'open_codex') {
      this.activeModal = 'codex';
      this.render();
      return;
    }
    if (act === 'toggle_tod') {
      this.state.timeOfDayMode =
        this.state.timeOfDayMode === 'day' ? 'dusk' : this.state.timeOfDayMode === 'dusk' ? 'night' : 'day';
      sfx.playUiClick();
      this.commitState();
      return;
    }
  }

  private bindEvents(): void {
    this.hudRoot.querySelector('[data-open-bag]')?.addEventListener('click', () => {
      sfx.playUiClick();
      this.activeModal = 'bag';
      this.render();
    });
    this.hudRoot.querySelector('[data-open-tech]')?.addEventListener('click', () => {
      sfx.playUiClick();
      this.activeModal = 'tech';
      this.render();
    });

    this.hudRoot.querySelectorAll<HTMLElement>('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playUiClick();
        const nav = btn.dataset.nav!;
        this.tilePopup = null;
        this.resetArmed = false;
        this.movingBuildingId = null;

        if (nav === 'build') {
          this.activeModal = 'none';
          this.activeStation = null;
          this.voxel.focusStation(null);
          this.buildMode = !this.buildMode;
          this.voxel.setBuildMode(this.buildMode, false);
          this.render();
          return;
        }
        this.buildMode = false;
        this.voxel.setBuildMode(false, false);
        if (nav === 'gather') {
          this.openGather(this.gatherZone);
        } else {
          this.activeModal = this.activeModal === nav ? 'none' : (nav as ActiveModal);
          this.render();
        }
      });
    });

    this.hudRoot.querySelectorAll<HTMLElement>('[data-pop-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playUiClick();
        this.popupTab = btn.dataset.popTab === 'decor' ? 'decor' : 'station';
        this.render();
      });
    });

    this.hudRoot.querySelectorAll<HTMLElement>('[data-edit-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.activeStation) return;
        const act = btn.dataset.editAct!;
        if (act === 'rotate') {
          rotateBuilding(this.state, this.activeStation.id);
          sfx.playUiClick();
          this.commitState();
        } else if (act === 'move') {
          this.movingBuildingId = this.activeStation.id;
          this.activeStation = null;
          this.voxel.focusStation(null);
          this.voxel.setBuildMode(false, true);
          sfx.playUiClick();
          this.render();
        } else if (act === 'remove') {
          removeBuildingWithRefund(this.state, this.activeStation.id);
          this.activeStation = null;
          this.voxel.focusStation(null);
          sfx.playUiClick();
          this.pushToast(this.lang() === 'ko' ? '철거 완료! 재료를 100% 환급받았습니다.' : 'Removed with 100% material refund!');
          this.commitState();
        }
      });
    });

    this.hudRoot.querySelectorAll<HTMLElement>('[data-action]').forEach((el) => {
      el.addEventListener('click', () => {
        const act = el.dataset.action!;
        sfx.playUiClick();
        if (act === 'back') {
          if (this.activeModal !== 'none') {
            this.activeModal = 'none';
            this.nonogram = null;
          } else if (this.activeStation) {
            this.activeStation = null;
            this.voxel.focusStation(null);
          }
          this.render();
        } else if (act === 'close-modal') {
          this.activeModal = 'none';
          this.nonogram = null;
          this.render();
        } else if (act === 'close-tile-popup') {
          this.tilePopup = null;
          this.render();
        } else if (act === 'rot-preview') {
          this.previewRot = ((this.previewRot + 1) % 4) as 0 | 1 | 2 | 3;
          this.render();
        } else if (act === 'ms-bank') {
          for (const [id, qty] of Object.entries(this.gatherBoard.unbankedLoot)) {
            addItem(this.state, id, qty);
          }
          this.gatherBoard.status = 'banked';
          this.gatherBoard.unbankedLoot = {};
          sfx.playEureka();
          this.pushToast(t(this.lang(), 'msBankedOk'));
          this.activeModal = 'none';
          this.commitState();
        } else if (act === 'ms-reset') {
          this.gatherBoard = createGatherBoard(this.gatherZone);
          this.render();
        } else if (act === 'skip-1h') {
          this.state.timeOffsetMs += MS_PER_HOUR;
          this.pushToast(this.lang() === 'ko' ? '+1시간 경과 (통찰력 & 숙성 반영)' : 'Advanced +1 hour.');
          this.commitState();
        } else if (act === 'skip-3h') {
          this.state.timeOffsetMs += 3 * MS_PER_HOUR;
          this.pushToast(this.lang() === 'ko' ? '+3시간 경과 (통찰력 & 숙성 반영)' : 'Advanced +3 hours.');
          this.commitState();
        } else if (act === 'skip-1d') {
          this.state.timeOffsetMs += MS_PER_DAY;
          this.pushToast(this.lang() === 'ko' ? '+1일 경과했습니다.' : 'Advanced +1 day.');
          this.commitState();
        } else if (act === 'save-now') {
          saveState(this.state);
          this.pushToast(this.lang() === 'ko' ? '저장되었습니다.' : 'Saved!');
        } else if (act === 'reset-world') {
          if (!this.resetArmed) {
            this.resetArmed = true;
            this.render();
          } else {
            clearSavedState();
            this.state = createInitialState();
            this.activeStation = null;
            this.activeModal = 'none';
            this.resetArmed = false;
            this.voxel.focusStation(null);
            this.commitState();
          }
        }
      });
    });

    this.hudRoot.querySelectorAll<HTMLElement>('[data-place-building]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.tilePopup) return;
        const type = btn.dataset.placeBuilding as StationType;
        if (placeBuilding(this.state, type, this.tilePopup.tx, this.tilePopup.tz, this.previewRot, this.tilePopup.isWater)) {
          sfx.playEureka();
          this.pushToast(
            this.lang() === 'ko'
              ? `${BUILDINGS[type].name.ko}을(를) 캠프에 배치했습니다!`
              : `Placed ${BUILDINGS[type].name.en}!`
          );
          this.tilePopup = null;
          this.commitState();
        }
      });
    });

    this.hudRoot.querySelectorAll<HTMLElement>('[data-station-act]').forEach((btn) => {
      btn.addEventListener('click', () => this.handleStationAction(btn.dataset.stationAct!));
    });

    this.hudRoot.querySelectorAll<HTMLElement>('[data-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playUiClick();
        this.openGather(btn.dataset.zone as GatherZone);
      });
    });

    this.hudRoot.querySelectorAll<HTMLElement>('[data-ms-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playUiClick();
        this.gatherFlagMode = btn.dataset.msMode === 'flag';
        this.render();
      });
    });

    this.hudRoot.querySelectorAll<HTMLElement>('[data-ms-r]').forEach((btn) => {
      const r = Number(btn.dataset.msR);
      const c = Number(btn.dataset.msC);
      const doFlag = () => {
        if (toggleFlag(this.gatherBoard, r, c)) {
          sfx.playUiClick();
          this.render();
        }
      };
      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        doFlag();
      });
      btn.addEventListener('click', () => {
        if (this.gatherFlagMode) {
          doFlag();
          return;
        }
        const res = revealCell(this.gatherBoard, r, c, this.getGatherContext(), getBagSlotCapacity(this.state));
        if (res.hitSlip) {
          sfx.playFail();
          this.pushToast(t(this.lang(), 'msSlipMsg'), true);
          this.render();
        } else if (res.newlyRevealed > 0) {
          sfx.playStoneHit();
          this.render();
        }
      });
    });

    this.hudRoot.querySelectorAll<HTMLElement>('[data-nono-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playUiClick();
        this.nonogramMode = btn.dataset.nonoMode === 'core' ? 'core' : 'chip';
        this.render();
      });
    });

    this.hudRoot.querySelectorAll<HTMLElement>('[data-nono-r]').forEach((btn) => {
      const r = Number(btn.dataset.nonoR);
      const c = Number(btn.dataset.nonoC);
      const runAct = (act: 'core' | 'chip') => {
        if (!this.nonogram) return;
        const res = applyNonogramAction(this.nonogram, r, c, act);
        if (res.solved) {
          const pat = NONOGRAM_PATTERNS[this.nonogram.recipeId];
          const consumeId = this.nonogram.heatTreated ? 'flint_heated' : pat.inputItemId;
          consumeItems(this.state, { [consumeId]: 1 });
          addItem(this.state, pat.outputItemId, 1);
          sfx.playEureka();
          this.pushToast(t(this.lang(), 'nonoSuccess'));
          this.nonogram = null;
          this.activeModal = 'none';
          this.commitState();
        } else if (res.needsRetry) {
          sfx.playFail();
          this.pushToast(t(this.lang(), 'nonoRetry'), true);
          this.nonogram = createNonogramState(this.nonogram.recipeId, this.nonogram.heatTreated);
          this.render();
        } else {
          if (res.correct) sfx.playStoneHit();
          else sfx.playFail();
          this.render();
        }
      };
      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        runAct('chip');
      });
      btn.addEventListener('click', () => runAct(this.nonogramMode));
    });

    // Tech card selection (NO click-grind +25% button — selects active study target for real-time Insight!)
    this.hudRoot.querySelectorAll<HTMLElement>('[data-select-tech]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('[data-open-codex]')) return;
        const id = card.dataset.selectTech!;
        const prog = this.state.techs[id];
        if (!prog || prog.completed || !isTechUnlockedPrereqs(this.state, id)) return;
        syncInsightResearch(this.state);
        this.state.activeTechId = id;
        sfx.playUiClick();
        const node = getTechById(id)!;
        this.pushToast(
          this.lang() === 'ko'
            ? `[${node.name.ko}] 연구를 시작했습니다! (거점 통찰력으로 자동 진행)`
            : `Studying [${node.name.en}] automatically via Camp Insight!`
        );
        this.commitState();
      });
    });

    this.hudRoot.querySelectorAll<HTMLElement>('[data-open-codex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playUiClick();
        this.selectedCodexId = btn.dataset.openCodex!;
        this.activeModal = 'codex';
        this.render();
      });
    });

    this.hudRoot.querySelectorAll<HTMLElement>('[data-codex-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playUiClick();
        this.selectedCodexId = btn.dataset.codexSelect!;
        this.render();
      });
    });

    this.hudRoot.querySelectorAll<HTMLElement>('[data-wear-outfit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.state.outfit = btn.dataset.wearOutfit as OutfitId;
        sfx.playEureka();
        this.commitState();
      });
    });

    this.hudRoot.querySelector('[data-eat-porridge]')?.addEventListener('click', () => {
      if (!consumeItems(this.state, { acorn_mush: 1 })) return;
      this.state.mealBoostUntilMs = getSimNowMs(this.state) + 2 * MS_PER_HOUR;
      sfx.playEureka();
      this.pushToast(this.lang() === 'ko' ? '따뜻한 도토리 죽! 2시간 동안 통찰력 +1⚡' : 'Warm porridge! +1⚡/h Insight for 2h');
      this.commitState();
    });

    this.hudRoot.querySelectorAll<HTMLElement>('[data-switch-island]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.state.activeIsland = btn.dataset.switchIsland as IslandId;
        this.activeStation = null;
        this.voxel.focusStation(null);
        sfx.playEureka();
        this.commitState();
      });
    });

    const langSel = this.hudRoot.querySelector<HTMLSelectElement>('#lang-select');
    if (langSel) {
      langSel.addEventListener('change', () => {
        this.state.lang = langSel.value === 'en' ? 'en' : 'ko';
        sfx.playUiClick();
        this.commitState();
      });
    }
    const todSel = this.hudRoot.querySelector<HTMLSelectElement>('#tod-select');
    if (todSel) {
      todSel.addEventListener('change', () => {
        this.state.timeOfDayMode = todSel.value as TimeOfDayMode;
        sfx.playUiClick();
        this.commitState();
      });
    }
    const volMaster = this.hudRoot.querySelector<HTMLInputElement>('#vol-master');
    if (volMaster) {
      volMaster.addEventListener('input', () => {
        this.state.masterVolume = Number(volMaster.value);
        sfx.masterVolume = this.state.masterVolume / 100;
        saveState(this.state);
        this.render();
      });
    }
    const volSfx = this.hudRoot.querySelector<HTMLInputElement>('#vol-sfx');
    if (volSfx) {
      volSfx.addEventListener('input', () => {
        this.state.sfxVolume = Number(volSfx.value);
        sfx.sfxVolume = this.state.sfxVolume / 100;
        saveState(this.state);
        this.render();
      });
    }
  }
}
