import { Lang, pick, t } from '../i18n';
import { ITEMS } from '../data/items';
import { TECH_NODES, getTechById, EraId } from '../data/techTree';
import { BUILDINGS, BUILDING_LIST, StationType } from '../data/buildings';
import {
  GameState,
  PlacedBuilding,
  MS_PER_HOUR,
  MS_PER_DAY,
  addItem,
  advanceResearch,
  canPlaceBuilding,
  clearSavedState,
  consumeItems,
  createInitialState,
  evaluateEurekas,
  getCalendar,
  getCarryCapacityKg,
  getCharcoalStatus,
  getCurrentWeightKg,
  getKilnMoisturePercent,
  getPioneerStage,
  getRettingPercent,
  getSimNowMs,
  hasItems,
  isTechUnlockedPrereqs,
  placeBuilding,
  saveState,
} from '../state/gameState';
import {
  createGatherBoard,
  GatherBoard,
  GatherContext,
  GatherZone,
  revealCell,
  toggleFlag,
} from '../puzzles/minesweeper';
import {
  applyNonogramAction,
  createNonogramState,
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

export class AppUI {
  private hudRoot: HTMLElement;
  private state: GameState;
  private voxel: VoxelScene;

  private activeModal: ActiveModal = 'none';
  private activeStation: PlacedBuilding | null = null;
  private buildMode = false;
  private tilePopup: { tx: number; tz: number; screenX: number; screenY: number } | null = null;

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
    this.voxel.syncState(this.state);
    this.render();

    // Refresh real-time gauges every 30s
    window.setInterval(() => {
      if (this.activeStation || this.activeModal === 'menu') {
        this.render();
      }
    }, 30000);
  }

  public handleVoxelClick(ev: VoxelClickEvent): void {
    if (this.activeModal !== 'none') return;
    if (ev.kind === 'station') {
      sfx.playUiClick();
      this.tilePopup = null;
      this.buildMode = false;
      this.voxel.setBuildMode(false);
      this.activeStation = ev.building;
      this.voxel.focusStation(ev.building);
      this.render();
    } else if (ev.kind === 'natural') {
      sfx.playUiClick();
      this.tilePopup = null;
      this.buildMode = false;
      this.voxel.setBuildMode(false);
      this.openGather(ev.zone);
    } else if (ev.kind === 'empty_tile') {
      sfx.playUiClick();
      this.tilePopup = { tx: ev.tx, tz: ev.tz, screenX: ev.screenX, screenY: ev.screenY };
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
    }, 3800);
  }

  private commitState(): void {
    const newEurekas = evaluateEurekas(this.state);
    for (const techId of newEurekas) {
      const node = getTechById(techId);
      if (node) {
        sfx.playEureka();
        this.pushToast(
          this.lang() === 'ko'
            ? `영감 (+50%) 달성! [${node.name.ko}]`
            : `Eureka (+50%)! [${node.name.en}]`
        );
      }
    }
    saveState(this.state);
    this.voxel.syncState(this.state);
    this.render();
  }

  private getGatherContext(): GatherContext {
    const inv = this.state.inventory;
    const cal = getCalendar(this.state);
    return {
      hasScraper: (inv.flint_scraper ?? 0) > 0,
      hasAxe: (inv.stone_axe ?? 0) > 0,
      hasGroundAxe: (inv.ground_stone_axe ?? 0) > 0,
      hasCopperAxe: (inv.copper_axe ?? 0) > 0,
      weather: this.state.weather,
      season: cal.season,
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
    const useHeated = recipeId !== 'copper_axe_mold' && (this.state.inventory.flint_heated ?? 0) > 0;
    const neededId = useHeated ? 'flint_heated' : pat.inputItemId;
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
    consumeItems(this.state, { [neededId]: 1 });
    this.nonogram = createNonogramState(recipeId, useHeated);
    this.nonogramMode = 'core';
    this.activeModal = 'nonogram';
    this.commitState();
  }

  private formatCost(cost: Record<string, number>): string {
    return Object.entries(cost)
      .map(([id, qty]) => `${pick(this.lang(), ITEMS[id].name)} ${qty}`)
      .join(' · ');
  }

  private getSeasonLabel(season: string): string {
    const map: Record<string, 'seasonSpring' | 'seasonSummer' | 'seasonAutumn' | 'seasonWinter'> = {
      spring: 'seasonSpring',
      summer: 'seasonSummer',
      autumn: 'seasonAutumn',
      winter: 'seasonWinter',
    };
    return t(this.lang(), map[season] ?? 'seasonSpring');
  }

  private getWeatherLabel(w: string): string {
    const map: Record<string, 'weatherClear' | 'weatherRain' | 'weatherAfterRain' | 'weatherFrost'> = {
      clear: 'weatherClear',
      rain: 'weatherRain',
      after_rain: 'weatherAfterRain',
      frost: 'weatherFrost',
    };
    return t(this.lang(), map[w] ?? 'weatherClear');
  }

  public render(): void {
    const L = this.lang();
    const cal = getCalendar(this.state);
    const stage = getPioneerStage(this.state);
    const winter = cal.season === 'winter';

    const locationText = this.activeStation
      ? pick(L, BUILDINGS[this.activeStation.type].pillTitle)
      : this.activeModal === 'gather'
        ? `${t(L, 'navGather')} · ${
            this.gatherZone === 'river'
              ? t(L, 'zoneRiver')
              : this.gatherZone === 'forest'
                ? t(L, 'zoneForest')
                : t(L, 'zoneMine')
          }`
        : `${this.getSeasonLabel(cal.season)} · ${cal.totalDay}${L === 'ko' ? t(L, 'dayUnit') : ` ${t(L, 'dayUnit')}`} · ${this.getWeatherLabel(this.state.weather)}`;

    const showBack = this.activeStation !== null || this.activeModal !== 'none';

    this.hudRoot.innerHTML = `
      <!-- Top-Left: Evolving Portrait + 4 Vitals + Season/Location Pill -->
      <div class="hud-top-left">
        <div class="ci-panel vitals-card">
          <div class="portrait-frame">${renderPioneerPortraitSvg(stage, winter)}</div>
          <div class="vitals-bars">
            <div class="vital-row">
              <span class="vital-label">${t(L, 'hp')}</span>
              <div class="vital-track"><div class="vital-fill" style="width:${this.state.hp}%;background:var(--hp)"></div></div>
            </div>
            <div class="vital-row">
              <span class="vital-label">${t(L, 'warmth')}</span>
              <div class="vital-track"><div class="vital-fill" style="width:${this.state.warmth}%;background:var(--warmth)"></div></div>
            </div>
            <div class="vital-row">
              <span class="vital-label">${t(L, 'food')}</span>
              <div class="vital-track"><div class="vital-fill" style="width:${this.state.food}%;background:var(--food)"></div></div>
            </div>
            <div class="vital-row">
              <span class="vital-label">${t(L, 'water')}</span>
              <div class="vital-track"><div class="vital-fill" style="width:${this.state.water}%;background:var(--water)"></div></div>
            </div>
          </div>
        </div>
        <div class="ci-panel location-pill">${locationText}</div>
      </div>

      <!-- Top-Right: Single Unified Text Dock (Zero Bottom Toolbar) -->
      <div class="ci-panel hud-top-right">
        <button class="dock-btn ${this.buildMode ? 'active' : ''}" data-nav="build">${t(L, 'navBuild')}</button>
        <button class="dock-btn ${this.activeModal === 'gather' ? 'active' : ''}" data-nav="gather">${t(L, 'navGather')}</button>
        <button class="dock-btn ${this.activeModal === 'tech' ? 'active' : ''}" data-nav="tech">${t(L, 'navTech')}</button>
        <button class="dock-btn ${this.activeModal === 'bag' ? 'active' : ''}" data-nav="bag">${t(L, 'navBag')}</button>
        <button class="dock-btn ${this.activeModal === 'codex' ? 'active' : ''}" data-nav="codex">${t(L, 'navCodex')}</button>
        <button class="dock-btn ${this.activeModal === 'menu' ? 'active' : ''}" data-nav="menu">${t(L, 'navMenu')}</button>
      </div>

      ${this.renderTileBuildPopup()}
      ${this.activeStation && this.activeModal === 'none' ? this.renderStationRightPanel(this.activeStation) : ''}
      ${this.activeModal !== 'none' ? this.renderModal() : ''}

      ${
        showBack
          ? `<div class="hud-bottom-left"><button class="ci-panel ci-btn" data-action="back">◀ ${t(L, 'back')}</button></div>`
          : `<div class="camp-hint-chip">${this.buildMode ? t(L, 'buildModeBanner') : t(L, 'campHintEmpty')}</div>`
      }

      <div class="toast-stack">
        ${this.toasts.map((tm) => `<div class="toast-item ${tm.isError ? 'error' : ''}">${tm.text}</div>`).join('')}
      </div>
    `;

    this.bindEvents();
  }

  private renderTileBuildPopup(): string {
    if (!this.tilePopup || this.activeModal !== 'none' || this.activeStation) return '';
    const L = this.lang();
    const left = Math.min(window.innerWidth - 266, Math.max(18, this.tilePopup.screenX + 12));
    const top = Math.min(window.innerHeight - 320, Math.max(88, this.tilePopup.screenY - 60));

    const unlocked = BUILDING_LIST.filter((b) => this.state.techs[b.requiredTech]?.completed);
    const body =
      unlocked.length === 0
        ? `<div class="station-note">${t(L, 'buildNoneUnlocked')}</div>`
        : unlocked
            .map((b) => {
              const check = canPlaceBuilding(this.state, b.id);
              const badge =
                check.reason === 'exists'
                  ? t(L, 'buildAlready')
                  : check.reason === 'res'
                    ? t(L, 'buildNeedRes')
                    : t(L, 'buildPlace');
              return `
                <button class="ci-btn build-item-btn ${check.ok ? 'ci-btn-accent' : ''}" data-place-building="${b.id}" ${check.ok ? '' : 'disabled'}>
                  <span>${pick(L, b.name)} · <small>${badge}</small></span>
                  <span class="build-item-cost">${this.formatCost(b.cost)}</span>
                </button>
              `;
            })
            .join('');

    return `
      <div class="ci-panel tile-build-popup" style="left:${left}px;top:${top}px;">
        <div class="tile-build-header">
          <span>${t(L, 'buildPopupTitle')} (${this.tilePopup.tx}, ${this.tilePopup.tz})</span>
          <button class="ci-btn" style="padding:2px 7px;font-size:11px" data-action="close-tile-popup">✕</button>
        </div>
        <div class="build-list">${body}</div>
      </div>
    `;
  }

  /** Renders the exact right-side dark-slate copper-rivet status + 4-action panel locked to image_2.png! */
  private renderStationRightPanel(b: PlacedBuilding): string {
    const L = this.lang();
    let statusMain = '';
    let statusSub = '';
    let note = '';
    let actions: Array<{ id: string; label: string; sub?: string; accent?: boolean; disabled?: boolean }> = [];

    if (b.type === 'retting_pool') {
      const pct = getRettingPercent(this.state);
      const isRotted = this.state.retting && pct > 100;
      const isReady = this.state.retting && pct >= 70 && pct <= 100;
      statusMain = this.state.retting
        ? L === 'ko'
          ? `수침 발효: ${pct}%`
          : `RETTING: ${pct}%`
        : L === 'ko'
          ? '수침조 비어 있음'
          : 'POOL EMPTY';
      statusSub = !this.state.retting
        ? L === 'ko'
          ? '생나무 속껍질 2개 투입 필요'
          : 'Requires 2 Raw Inner Bark'
        : isRotted
          ? L === 'ko'
            ? '과수침 부패! (영구 손실)'
            : 'OVER-RETTED ROT! (LOST)'
          : isReady
            ? L === 'ko'
              ? '펙틴 연화 최적 (70~100%)'
              : 'PECTIN SOFT (OPTIMAL)'
            : L === 'ko'
              ? '강물 발효 중 (설정에서 +6시간 테스트 가능)'
              : 'Soaking... (use +6h in Menu to test)';
      actions = [
        {
          id: 'ret_soak',
          label: L === 'ko' ? '속껍질 강물 침지' : 'SOAK BARK',
          sub: '2x',
          disabled: !!this.state.retting && !isRotted,
          accent: !this.state.retting,
        },
        {
          id: 'ret_scrape',
          label: L === 'ko' ? '부싯돌 표피 긁기' : 'SCRAPE',
          sub: this.state.retting?.scraped ? '✓' : '',
          disabled: !isReady || !!this.state.retting?.scraped,
        },
        {
          id: 'ret_twist',
          label: L === 'ko' ? 'S-꼬임 → Z-합사 이음' : 'S-TWIST / Z-PLY',
          sub: '+2',
          disabled: !isReady || !this.state.retting?.scraped,
          accent: !!this.state.retting?.scraped && !!isReady,
        },
        {
          id: 'ret_basket',
          label: L === 'ko' ? '코일 바구니 제작 (12kg)' : 'WEAVE BASKET (12kg)',
          sub: (this.state.inventory.reed_basket ?? 0) > 0 ? '✓' : '노끈 3',
          disabled: (this.state.inventory.reed_basket ?? 0) > 0 || (this.state.inventory.bast_cordage ?? 0) < 3,
        },
      ];
      note =
        L === 'ko'
          ? 'Abri du Maras(5만 년 전) 고증: 강물에 불려 펙틴을 녹인 뒤 반대 방향 합사로 꼬아야 풀리지 않습니다. 100% 초과 방치 시 부패합니다.'
          : 'Abri du Maras (50 ka): Ret bark in water to dissolve pectin, then counter-ply ssZ. Leaving past 100% rots the fiber.';
    } else if (b.type === 'workbench') {
      const heated = this.state.inventory.flint_heated ?? 0;
      statusMain = L === 'ko' ? `열처리 부싯돌: ${heated}개` : `ANNEALED FLINT: ${heated}`;
      statusSub = this.state.techs.sand_heat_treat?.completed
        ? L === 'ko'
          ? '310°C 모래욕 열처리 가능 (+1 허용)'
          : '310°C Sand Bath Ready (+1 Tolerance)'
        : L === 'ko'
          ? '냉간 냅핑 (네모로직 5×5)'
          : 'Cold Knapping (5×5 Nonogram)';
      actions = [
        {
          id: 'wb_sand_heat',
          label: L === 'ko' ? '310°C 모래욕 열처리' : 'SAND HEAT 310°C',
          disabled: !this.state.techs.sand_heat_treat?.completed || !this.state.hearthLit,
        },
        {
          id: 'wb_knap_scraper',
          label: L === 'ko' ? '박편 긁개 냅핑 (네모로직)' : 'KNAP SCRAPER (NONO)',
          accent: (this.state.inventory.flint_scraper ?? 0) === 0,
        },
        {
          id: 'wb_knap_axe',
          label: L === 'ko' ? '도끼날 냅핑 (네모로직)' : 'KNAP AXE BLADE',
          accent: (this.state.inventory.flint_scraper ?? 0) > 0 && (this.state.inventory.flint_axe_blade ?? 0) === 0,
        },
        {
          id: 'wb_haft_or_grind',
          label:
            (this.state.inventory.stone_axe ?? 0) > 0 && this.state.techs.wet_grinding?.completed
              ? L === 'ko'
                ? '습식 사암 연마 (마제 돌도끼)'
                : 'WET GRIND AXE'
              : L === 'ko'
                ? '피치·노끈 결속 (돌도끼)'
                : 'PITCH HAFT AXE',
          accent: (this.state.inventory.flint_axe_blade ?? 0) > 0,
        },
      ];
      note =
        L === 'ko'
          ? '부싯돌 날 + 3합 노끈 + 복합 송진 피치 + 자루가 모여야 진짜 돌도끼가 완성됩니다. 사암+물로 연마하면 파손 저항이 크게 오릅니다.'
          : 'Combine knapped blade + ssZ cordage + 3:1:1 pitch + stick to haft a real Stone Axe. Wet sandstone grinding removes brittle ridges.';
    } else if (b.type === 'hearth') {
      statusMain = this.state.hearthLit
        ? L === 'ko'
          ? '화덕 상태: 점화됨 (따뜻함)'
          : 'HEARTH: LIT (WARM)'
        : L === 'ko'
          ? '화덕 상태: 꺼짐'
          : 'HEARTH: UNLIT';
      statusSub = L === 'ko' ? '황철석 + 부싯돌 + 말굽버섯으로 발화' : 'Requires Pyrite + Flint + Tinder Fungus';
      actions = [
        {
          id: 'hr_ignite',
          label: L === 'ko' ? '황철석 타격 발화' : 'PYRITE SPARK FIRE',
          accent: !this.state.hearthLit,
          disabled: this.state.hearthLit,
        },
        {
          id: 'hr_pitch',
          label: L === 'ko' ? '복합 송진 피치 배합 (3:1:1)' : 'MIX COMPOUND PITCH',
          disabled: !this.state.hearthLit || !this.state.techs.compound_pitch?.completed,
        },
        {
          id: 'hr_acorn',
          label: L === 'ko' ? '도토리 용탈 & 규암 돌끓이기' : 'LEACH & STONE BOIL',
          disabled: !this.state.hearthLit || !this.state.techs.stone_boiling?.completed,
        },
        {
          id: 'hr_warm',
          label: L === 'ko' ? '장작 보충 · 체온 회복' : 'STOKED WARMTH',
          disabled: !this.state.hearthLit,
        },
      ];
      note =
        L === 'ko'
          ? 'Barnham(40만 년 전) 고증: 부싯돌끼리는 불이 붙지 않습니다. 황철석 스파크를 마른 말굽버섯에 받아 불을 켭니다.'
          : 'Barnham (400 ka): Flint alone cannot light fires. Strike iron pyrite onto dry amadou fungus to catch an ember.';
    } else if (b.type === 'pit_kiln') {
      const moist = getKilnMoisturePercent(this.state);
      statusMain = !this.state.kiln
        ? L === 'ko'
          ? '가마 비어 있음'
          : 'KILN EMPTY'
        : this.state.kiln.firingState === 'firing'
          ? L === 'ko'
            ? `소성 온도: ${this.state.kiln.firingTempC}°C`
            : `KILN: ${this.state.kiln.firingTempC}°C`
          : L === 'ko'
            ? `토기 수분: ${moist}%`
            : `CLAY MOISTURE: ${moist}%`;
      statusSub = !this.state.kiln
        ? L === 'ko'
          ? '점토 2 + 강모래 1로 비짐 성형'
          : 'Needs 2 Clay + 1 Sand'
        : moist > 15 && this.state.kiln.firingState === 'drying'
          ? L === 'ko'
            ? '주의: 수분 15% 초과 점화 시 수증기 폭파!'
            : 'WARNING: >15% Moisture explodes on firing!'
          : L === 'ko'
            ? '완전 건조 안전 구간 (800~950°C 소성)'
            : 'BONE DRY SAFE (Target 800–950°C)';
      actions = [
        {
          id: 'kiln_temper',
          label: L === 'ko' ? '모래 비짐 성형 (75:25)' : 'SAND TEMPER (75:25)',
          disabled: !!this.state.kiln,
          accent: !this.state.kiln,
        },
        {
          id: 'kiln_burnish',
          label: L === 'ko' ? '조약돌 마연 · 건조 개시' : 'PEBBLE BURNISH & DRY',
          disabled: !this.state.kiln || this.state.kiln.firingState !== 'prep',
        },
        {
          id: 'kiln_fire',
          label: L === 'ko' ? '880°C 가마 점화 (장작 2)' : 'FIRE PIT KILN (880°C)',
          disabled: !this.state.kiln || this.state.kiln.firingState !== 'drying',
          accent: !!this.state.kiln && this.state.kiln.firingState === 'drying' && moist <= 15,
        },
        {
          id: 'kiln_seal',
          label: L === 'ko' ? '고온 송진 방수 · 인출' : 'RESIN SEAL & COLLECT',
          disabled: !this.state.kiln || this.state.kiln.firingState !== 'firing',
          accent: !!this.state.kiln && this.state.kiln.firingState === 'firing',
        },
      ];
      note =
        L === 'ko'
          ? '젖은 토기(수분 15% 초과)를 성급히 구우면 내부 수증기 팽창으로 토기가 폭발해 영구 소실됩니다.'
          : 'Firing clay above 15% moisture triggers steam explosion, permanently destroying the vessel.';
    } else if (b.type === 'pit_house') {
      statusMain = L === 'ko' ? '초벽토 반지하 움집' : 'DAUB PIT-HOUSE';
      statusSub = L === 'ko' ? '지열 단열 · 우천/서리 방호' : 'Insulated Thermal Shelter';
      actions = [
        { id: 'house_rest', label: L === 'ko' ? '온돌 휴식 (체력·체온 회복)' : 'REST BY FLUE', accent: true },
        { id: 'house_drink', label: L === 'ko' ? '강물 끓여 마시기 (수분)' : 'BOIL & DRINK WATER' },
      ];
      note =
        L === 'ko'
          ? '반지하 굴착과 짚·점토 초벽토 벽면이 겨울 한파와 강풍으로부터 체온을 지켜줍니다.'
          : 'Sunken earth insulation and wattle-and-daub walls shield warmth against autumn rain and winter frost.';
    } else if (b.type === 'root_cellar') {
      statusMain = this.state.cellar.claySealed
        ? L === 'ko'
          ? '산소 1% · CO₂ 동면 밀봉'
          : 'O₂ 1% · CO₂ DORMANT SEAL'
        : L === 'ko'
          ? `저장 식량: ${this.state.cellar.storedMeals}식`
          : `STORED MEALS: ${this.state.cellar.storedMeals}`;
      statusSub = this.state.cellar.wallsCharred
        ? L === 'ko'
          ? '벽면 탄화 살균 완료'
          : 'Pit Walls Charred & Dry'
        : L === 'ko'
          ? '벽면 불 살균 먼저 필요'
          : 'Char pit walls before storing';
      actions = [
        { id: 'cel_char', label: L === 'ko' ? '벽면 불 탄화 살균' : 'CHAR PIT WALLS', disabled: this.state.cellar.wallsCharred },
        { id: 'cel_store', label: L === 'ko' ? '도토리 죽 저장 (+1)' : 'STORE ACORN MUSH', disabled: !this.state.cellar.wallsCharred || this.state.cellar.claySealed },
        { id: 'cel_seal', label: L === 'ko' ? '점토+짚 혐기 밀봉' : 'HERMETIC CLAY PLUG', disabled: !this.state.cellar.wallsCharred || this.state.cellar.storedMeals === 0 || this.state.cellar.claySealed, accent: this.state.cellar.storedMeals > 0 && !this.state.cellar.claySealed },
        { id: 'cel_take', label: L === 'ko' ? '밀봉 해제 · 비축식 인출' : 'UNSEAL & RETRIEVE', disabled: this.state.cellar.storedMeals === 0 },
      ];
      note =
        L === 'ko'
          ? 'Butser 고증: 점토 마개로 밀폐하면 외벽 2% 호흡으로 CO₂가 차올라 해충·곰팡이가 질식합니다.'
          : 'Butser Farm record: Hermetic clay sealing traps CO₂, keeping winter reserves dormant and pest-free.';
    } else if (b.type === 'copper_furnace') {
      const ch = getCharcoalStatus(this.state);
      statusMain = L === 'ko' ? `노즐 용광로: ${this.state.furnace.tempC}°C` : `FURNACE: ${this.state.furnace.tempC}°C`;
      statusSub =
        ch.phase === 'none'
          ? L === 'ko'
            ? '숯가마 대기 (참나무 통나무 2)'
            : 'Clamp idle (2 Hardwood Logs)'
          : ch.phase === 'ready'
            ? L === 'ko'
              ? '숯 냉각 완료! 안전 개봉 가능'
              : 'Charcoal cooled! Safe to open'
            : L === 'ko'
              ? `숯가마 ${ch.phase === 'carbonizing' ? '탄화 중' : '서냉 중'} (${ch.hours}h/18h · 조기 개봉 시 재 소실!)`
              : `Clamp ${ch.phase} (${ch.hours}h/18h — early open turns to ash!)`;
      actions = [
        {
          id: 'cu_clamp',
          label:
            ch.phase === 'none'
              ? L === 'ko'
                ? '밀폐 숯가마 점화 (통나무 2)'
                : 'SEAL CHARCOAL CLAMP'
              : L === 'ko'
                ? `숯가마 개봉 (${ch.phase === 'ready' ? '안전' : '위험!'})`
                : `OPEN CLAMP (${ch.phase === 'ready' ? 'SAFE' : 'RISK!'})`,
          accent: ch.phase === 'ready',
        },
        {
          id: 'cu_pump',
          label: L === 'ko' ? '점토 노즐 송풍 (+숯 → 1085°C)' : 'PUMP TUYÈRE (1085°C)',
          disabled: !this.state.techs.copper_smelt?.completed,
        },
        {
          id: 'cu_smelt',
          label: L === 'ko' ? '공작석 CO 환원 (순구리 괴)' : 'CO REDUCE MALACHITE',
          disabled: this.state.furnace.tempC < 1085,
          accent: this.state.furnace.tempC >= 1085,
        },
        {
          id: 'cu_cast',
          label: L === 'ko' ? '구리 도끼 주조 (네모로직 7×7)' : 'BIVALVE CAST AXE (7×7)',
          disabled: (this.state.inventory.copper_ingot ?? 0) < 1,
          accent: (this.state.inventory.copper_ingot ?? 0) >= 1,
        },
      ];
      note =
        L === 'ko'
          ? '숯가마는 18시간 완전 냉각 전에 열면 산소 유입으로 전량 재로 타버립니다. 1,085°C CO 환원 분위기에서 공작석을 순구리로 뽑아냅니다.'
          : 'Opening a hot charcoal clamp burns the entire batch to ash. Reach 1,085°C CO reducing heat to smelt malachite.';
    }

    return `
      <div class="ci-panel station-right-panel">
        <div class="station-status-box">
          <div class="station-status-main">${statusMain}</div>
          <div class="station-status-sub">${statusSub}</div>
        </div>
        <div class="station-action-stack">
          ${actions
            .map(
              (a) => `
              <button class="ci-btn station-action-btn ${a.accent ? 'ci-btn-accent' : ''}" data-station-act="${a.id}" ${a.disabled ? 'disabled' : ''}>
                <span>${a.label}</span>
                ${a.sub ? `<small style="color:var(--amber)">${a.sub}</small>` : ''}
              </button>
            `
            )
            .join('')}
        </div>
        <div class="station-note">${note}</div>
      </div>
    `;
  }

  private renderModal(): string {
    if (this.activeModal === 'gather') return this.renderGatherModal();
    if (this.activeModal === 'nonogram') return this.renderNonogramModal();
    if (this.activeModal === 'tech') return this.renderTechModal();
    if (this.activeModal === 'codex') return this.renderCodexModal();
    if (this.activeModal === 'bag') return this.renderBagModal();
    if (this.activeModal === 'menu') return this.renderMenuModal();
    return '';
  }

  private renderGatherModal(): string {
    const L = this.lang();
    const b = this.gatherBoard;
    const hazardName =
      b.zone === 'river'
        ? t(L, 'zoneRiverHazard')
        : b.zone === 'forest'
          ? t(L, 'zoneForestHazard')
          : t(L, 'zoneMineHazard');
    const haulEntries = Object.entries(b.unbankedLoot).filter(([, q]) => q > 0);
    const weight = getCurrentWeightKg(this.state);
    const unbankedWeight =
      Math.round(
        haulEntries.reduce((acc, [id, qty]) => acc + (ITEMS[id]?.weightKg ?? 0) * qty, 0) * 10
      ) / 10;
    const cap = getCarryCapacityKg(this.state);
    const props = this.state.inventory.hardwood_log ?? 0;

    return `
      <div class="modal-backdrop">
        <div class="ci-panel modal-card">
          <div class="modal-header">
            <span class="modal-title">${t(L, 'gatherTitle')}</span>
            <button class="ci-btn" data-action="close-modal">✕ ${t(L, 'close')}</button>
          </div>
          <div class="modal-body">
            <div class="zone-tabs">
              <button class="ci-btn ${this.gatherZone === 'river' ? 'ci-btn-accent' : ''}" data-zone="river">🌊 ${t(L, 'zoneRiver')}</button>
              <button class="ci-btn ${this.gatherZone === 'forest' ? 'ci-btn-accent' : ''}" data-zone="forest">🌲 ${t(L, 'zoneForest')}</button>
              <button class="ci-btn ${this.gatherZone === 'mine' ? 'ci-btn-accent' : ''}" data-zone="mine">⛏️ ${t(L, 'zoneMine')}</button>
              <div style="flex:1"></div>
              <button class="ci-btn ${!this.gatherFlagMode ? 'ci-btn-accent' : ''}" data-ms-mode="dig">${t(L, 'msDigMode')}</button>
              <button class="ci-btn ${this.gatherFlagMode ? 'ci-btn-accent' : ''}" data-ms-mode="flag">🚩 ${t(L, 'msFlagMode')}</button>
            </div>

            <div class="gather-layout">
              <div>
                <div class="ms-grid" style="grid-template-columns: repeat(${b.cols}, 48px);">
                  ${b.cells
                    .flat()
                    .map((cell) => {
                      const cls = [
                        'ms-cell',
                        cell.revealed ? 'revealed' : '',
                        cell.flagged ? 'flagged' : '',
                        cell.revealed && cell.isHazard ? 'hazard' : '',
                      ].join(' ');
                      let content = '';
                      if (cell.flagged) {
                        content = b.zone === 'mine' ? '🪵' : '🚩';
                      } else if (cell.revealed) {
                        if (cell.isHazard) {
                          content = '💥';
                        } else {
                          const num = cell.adjacentHazards > 0 ? `<span class="ms-num-${Math.min(4, cell.adjacentHazards)}">${cell.adjacentHazards}</span>` : '';
                          const lootTag = cell.lootItemId ? `<span class="ms-cell-sub">${pick(L, ITEMS[cell.lootItemId].name)}</span>` : '';
                          content = `${num}${lootTag}`;
                        }
                      }
                      return `<button class="${cls}" data-ms-r="${cell.row}" data-ms-c="${cell.col}">${content}</button>`;
                    })
                    .join('')}
                </div>
                <div class="station-note" style="margin-top:8px">
                  ${t(L, 'msRuleHint')} · ${L === 'ko' ? '위험 요소' : 'Hazard'}: <strong>${hazardName}</strong>
                  ${b.zone === 'mine' ? `<br/><span style="color:var(--amber)">${t(L, 'msMinePropNote')}</span>` : ''}
                </div>
              </div>

              <div class="settings-box">
                <div style="font-size:13px;font-weight:800;color:var(--amber)">${t(L, 'msUnbanked')}</div>
                <div style="font-size:12px;color:var(--muted)">
                  ${t(L, 'msCarryWeight')}: <strong>${weight}${unbankedWeight > 0 ? ` (+${unbankedWeight})` : ''} / ${cap} kg</strong>
                </div>
                ${b.zone === 'mine' ? `<div style="font-size:12px;color:var(--muted)">${t(L, 'msPropsLeft')}: <strong>${props}</strong></div>` : ''}
                <div style="min-height:90px;display:flex;flex-direction:column;gap:4px">
                  ${
                    haulEntries.length === 0
                      ? `<span style="font-size:12px;color:var(--muted)">${L === 'ko' ? '칸을 파서 자원을 모은 뒤 안전 귀환하세요.' : 'Dig safe cells then click Safe Return.'}</span>`
                      : haulEntries
                          .map(
                            ([id, qty]) =>
                              `<div style="font-size:12.5px"><span class="bag-swatch" style="background:${ITEMS[id].color}"></span>${pick(L, ITEMS[id].name)} × ${qty}</div>`
                          )
                          .join('')
                  }
                </div>
                <button class="ci-btn ci-btn-accent" data-action="ms-bank" ${haulEntries.length === 0 || b.status !== 'active' ? 'disabled' : ''}>
                  ${t(L, 'msSafeReturn')}
                </button>
                <button class="ci-btn" data-action="ms-reset">${t(L, 'msNewExpedition')}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderNonogramModal(): string {
    if (!this.nonogram) return '';
    const L = this.lang();
    const n = this.nonogram;
    const pat = NONOGRAM_PATTERNS[n.recipeId];
    const leftTries = Math.max(0, n.maxMistakes - n.mistakes);

    return `
      <div class="modal-backdrop">
        <div class="ci-panel modal-card">
          <div class="modal-header">
            <span class="modal-title">${t(L, 'nonoTitle')} — ${pick(L, pat.name)}</span>
            <button class="ci-btn" data-action="close-modal">✕ ${t(L, 'close')}</button>
          </div>
          <div class="modal-body">
            <div class="nono-wrap">
              <div>
                <table class="nono-table">
                  <thead>
                    <tr>
                      <th></th>
                      ${n.colClues.map((cl) => `<th class="nono-clue">${cl.join('<br/>')}</th>`).join('')}
                    </tr>
                  </thead>
                  <tbody>
                    ${n.marks
                      .map(
                        (rowArr, r) => `
                        <tr>
                          <td class="nono-clue">${n.rowClues[r].join(' ')}</td>
                          ${rowArr
                            .map((mark, c) => {
                              const cls = mark === 'core' ? 'nono-cell core' : mark === 'chipped' ? 'nono-cell chipped' : 'nono-cell';
                              return `<td><button class="${cls}" data-nono-r="${r}" data-nono-c="${c}">${mark === 'chipped' ? '×' : ''}</button></td>`;
                            })
                            .join('')}
                        </tr>
                      `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>

              <div class="settings-box">
                <div style="font-size:13px;font-weight:800;color:var(--amber)">${t(L, 'nonoIntegrity')}: ${leftTries} / ${n.maxMistakes}</div>
                <div style="font-size:12px;color:${n.heatTreated ? 'var(--food)' : 'var(--amber)'}">
                  ${n.heatTreated ? t(L, 'nonoHeatBonus') : t(L, 'nonoColdWarn')}
                </div>
                <div style="display:flex;gap:6px">
                  <button class="ci-btn ${this.nonogramMode === 'core' ? 'ci-btn-accent' : ''}" style="flex:1" data-nono-mode="core">${t(L, 'nonoModeKeep')}</button>
                  <button class="ci-btn ${this.nonogramMode === 'chip' ? 'ci-btn-accent' : ''}" style="flex:1" data-nono-mode="chip">${t(L, 'nonoModeChip')}</button>
                </div>
                <div class="station-note">${t(L, 'nonoRuleHint')}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderTechModal(): string {
    const L = this.lang();
    const eras: Array<{ era: EraId; title: string; sub: string }> = [
      { era: 1, title: t(L, 'era1'), sub: t(L, 'era1Sub') },
      { era: 2, title: t(L, 'era2'), sub: t(L, 'era2Sub') },
      { era: 3, title: t(L, 'era3'), sub: t(L, 'era3Sub') },
      { era: 4, title: t(L, 'era4'), sub: t(L, 'era4Sub') },
    ];

    return `
      <div class="modal-backdrop">
        <div class="ci-panel modal-card">
          <div class="modal-header">
            <span class="modal-title">${t(L, 'techTitle')}</span>
            <button class="ci-btn" data-action="close-modal">✕ ${t(L, 'close')}</button>
          </div>
          <div class="modal-body">
            <div class="era-grid">
              ${eras
                .map((e) => {
                  const nodes = TECH_NODES.filter((n) => n.era === e.era);
                  return `
                    <div class="era-col">
                      <div class="era-col-title">${e.title}</div>
                      <div class="era-col-sub">${e.sub}</div>
                      ${nodes
                        .map((node) => {
                          const prog = this.state.techs[node.id];
                          const canResearch = isTechUnlockedPrereqs(this.state, node.id);
                          const isActive = this.state.activeTechId === node.id && !prog.completed;
                          const cls = prog.completed ? 'done' : isActive ? 'active' : !canResearch ? 'locked' : '';
                          const eurekaPart = prog.eurekaTriggered ? 50 : 0;
                          const studyPart = Math.max(0, prog.progress - eurekaPart);
                          return `
                            <div class="tech-card ${cls}">
                              <div class="tech-card-head">
                                <span>${node.icon} ${pick(L, node.name)}</span>
                                <span style="font-size:11px;color:${prog.completed ? 'var(--copper-bright)' : 'var(--amber)'}">
                                  ${prog.completed ? '✓' : `${prog.progress}%`}
                                </span>
                              </div>
                              <div class="tech-bar">
                                <div class="tech-bar-study" style="width:${studyPart}%"></div>
                                <div class="tech-bar-eureka" style="width:${eurekaPart}%"></div>
                              </div>
                              <div class="tech-meta">
                                <div class="${prog.eurekaTriggered ? 'tech-eureka-badge' : ''}">
                                  ${prog.eurekaTriggered ? `★ ${t(L, 'techEurekaTriggered')} ` : ''}${pick(L, node.eurekaHint)}
                                </div>
                                <div>${t(L, 'techUnlocks')}: ${pick(L, node.unlocksSummary)}</div>
                              </div>
                              ${
                                prog.completed
                                  ? `<button class="ci-btn" style="padding:4px 8px;font-size:11px" data-open-codex="${node.id}">${t(L, 'navCodex')}</button>`
                                  : canResearch
                                    ? `<button class="ci-btn ci-btn-accent" style="padding:5px 8px;font-size:11px" data-study-tech="${node.id}">${t(L, 'techStudyAction')}</button>`
                                    : `<div style="font-size:10.5px;color:var(--muted)">🔒 ${t(L, 'techLocked')}</div>`
                              }
                            </div>
                          `;
                        })
                        .join('')}
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderCodexModal(): string {
    const L = this.lang();
    const sel = getTechById(this.selectedCodexId) ?? TECH_NODES[0];
    return `
      <div class="modal-backdrop">
        <div class="ci-panel modal-card">
          <div class="modal-header">
            <span class="modal-title">${t(L, 'codexTitle')}</span>
            <button class="ci-btn" data-action="close-modal">✕ ${t(L, 'close')}</button>
          </div>
          <div class="modal-body">
            <div class="codex-grid">
              <div class="codex-list">
                ${TECH_NODES.map((n) => {
                  const done = this.state.techs[n.id]?.completed;
                  return `
                    <button class="ci-btn ${n.id === sel.id ? 'ci-btn-accent' : ''}" style="text-align:left;font-size:12px" data-codex-select="${n.id}">
                      ${n.icon} ${pick(L, n.name)} ${done ? '✓' : ''}
                    </button>
                  `;
                }).join('')}
              </div>
              <div class="codex-entry">
                <div style="font-size:18px;font-weight:800;color:var(--copper-bright)">${sel.icon} ${pick(L, sel.name)}</div>
                <div class="codex-box">
                  <div class="codex-box-title">${t(L, 'codexRecord')}</div>
                  <div class="codex-box-text">${pick(L, sel.codexRecord)}</div>
                </div>
                <div class="codex-box">
                  <div class="codex-box-title">${t(L, 'codexPrinciple')}</div>
                  <div class="codex-box-text">${pick(L, sel.codexPrinciple)}</div>
                </div>
                <div class="codex-box" style="border-color:#8a3b3b">
                  <div class="codex-box-title" style="color:#eb7373">${t(L, 'codexFailure')}</div>
                  <div class="codex-box-text">${pick(L, sel.codexFailure)}</div>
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
    const entries = Object.entries(this.state.inventory).filter(([, q]) => q > 0);
    const weight = getCurrentWeightKg(this.state);
    const cap = getCarryCapacityKg(this.state);

    return `
      <div class="modal-backdrop">
        <div class="ci-panel modal-card">
          <div class="modal-header">
            <span class="modal-title">${t(L, 'bagTitle')} · ${weight} / ${cap} kg</span>
            <div style="display:flex;gap:8px">
              <button class="ci-btn" data-action="bag-drink">💧 ${t(L, 'bagDrink')}</button>
              <button class="ci-btn" data-action="close-modal">✕ ${t(L, 'close')}</button>
            </div>
          </div>
          <div class="modal-body">
            ${
              entries.length === 0
                ? `<div class="station-note">${t(L, 'bagEmpty')}</div>`
                : `<div class="bag-grid">
                    ${entries
                      .map(([id, qty]) => {
                        const it = ITEMS[id];
                        if (!it) return '';
                        return `
                          <div class="bag-item">
                            <div style="display:flex;justify-content:space-between;font-weight:800;font-size:13px">
                              <span><span class="bag-swatch" style="background:${it.color}"></span>${pick(L, it.name)}</span>
                              <span style="color:var(--amber)">× ${qty}</span>
                            </div>
                            <div style="font-size:11px;color:var(--muted);line-height:1.4">${pick(L, it.desc)}</div>
                            ${
                              it.edible
                                ? `<button class="ci-btn ci-btn-accent" style="padding:5px 8px;font-size:11px" data-eat-item="${id}">${t(L, 'bagEat')}</button>`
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
    `;
  }

  private renderMenuModal(): string {
    const L = this.lang();
    return `
      <div class="modal-backdrop">
        <div class="ci-panel modal-card" style="max-width:780px">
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

                <label style="font-size:12px;font-weight:700;margin-top:6px">${t(L, 'menuMasterVol')}: ${this.state.masterVolume}%</label>
                <input type="range" min="0" max="100" value="${this.state.masterVolume}" class="ci-range" id="vol-master" />

                <label style="font-size:12px;font-weight:700">${t(L, 'menuSfxVol')}: ${this.state.sfxVolume}%</label>
                <input type="range" min="0" max="100" value="${this.state.sfxVolume}" class="ci-range" id="vol-sfx" />
              </div>

              <div class="settings-box">
                <div style="font-size:12.5px;font-weight:800;color:var(--amber)">${t(L, 'menuTimeSimTitle')}</div>
                <div style="font-size:11.5px;color:var(--muted);line-height:1.45">${t(L, 'menuTimeSimDesc')}</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  <button class="ci-btn ci-btn-accent" data-action="skip-6h">⏩ ${t(L, 'menuSkip6h')}</button>
                  <button class="ci-btn ci-btn-accent" data-action="skip-1d">⏩ ${t(L, 'menuSkip1d')}</button>
                  <button class="ci-btn" data-action="toggle-rain">🌧️ ${t(L, 'menuToggleRain')}</button>
                </div>
                <div style="display:flex;gap:8px;margin-top:8px">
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

    if (act === 'ret_soak') {
      if (this.state.retting && getRettingPercent(this.state) > 100) {
        this.state.retting = null;
        sfx.playFail();
        this.pushToast(L === 'ko' ? '썩은 속껍질을 비웠습니다.' : 'Cleared rotted bark.', true);
        this.commitState();
        return;
      }
      if (!consumeItems(this.state, { bast_raw: 2 })) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '생나무 속껍질 2개가 필요합니다.' : 'Requires 2 Raw Inner Bark.', true);
        return;
      }
      this.state.retting = { startedAtMs: now, durationOptimalMs: 12 * MS_PER_HOUR, scraped: false, sTwisted: false, zPlied: false };
      sfx.playWaterSplash();
      this.pushToast(L === 'ko' ? '속껍질을 강물 수침조에 담갔습니다. (12시간 최적 · 15시간 초과 시 부패)' : 'Submerged bark for water retting.');
      this.commitState();
      return;
    }

    if (act === 'ret_scrape' && this.state.retting) {
      if ((this.state.inventory.flint_scraper ?? 0) < 1) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '부싯돌 박편 긁개가 필요합니다.' : 'Requires Flint Flake Scraper.', true);
        return;
      }
      this.state.retting.scraped = true;
      sfx.playStoneHit();
      this.pushToast(L === 'ko' ? '부드러워진 인피의 겉표피를 말끔히 긁어냈습니다.' : 'Scraped softened bast epidermis.');
      this.commitState();
      return;
    }

    if (act === 'ret_twist' && this.state.retting) {
      this.state.retting = null;
      addItem(this.state, 'bast_cordage', 2);
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '3합 ssZ 역방향 합사 노끈 2개를 완성했습니다!' : 'Completed 2× 3-Ply ssZ Bast Cordage!');
      this.commitState();
      return;
    }

    if (act === 'ret_basket') {
      if (!consumeItems(this.state, { bast_cordage: 3 })) return;
      addItem(this.state, 'reed_basket', 1);
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '인피 코일 바구니 완성! 가방 하중이 12kg으로 확장되었습니다.' : 'Crafted Bast Basket! Carry capacity is now 12 kg.');
      this.commitState();
      return;
    }

    if (act === 'wb_sand_heat') {
      if (!consumeItems(this.state, { flint_raw: 1, sand: 1 })) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '부싯돌 원석 1개 + 강모래 1개가 필요합니다.' : 'Needs 1 Raw Flint + 1 River Sand.', true);
        return;
      }
      addItem(this.state, 'flint_heated', 1);
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '310°C 모래욕 열처리 완료! 네모로직 오타 허용이 +1 늘어납니다.' : '310°C Sand Bath complete! +1 Nonogram tolerance.');
      this.commitState();
      return;
    }

    if (act === 'wb_knap_scraper') {
      this.openNonogram('flint_scraper');
      return;
    }

    if (act === 'wb_knap_axe') {
      this.openNonogram('flint_axe_blade');
      return;
    }

    if (act === 'wb_haft_or_grind') {
      if ((this.state.inventory.stone_axe ?? 0) > 0 && this.state.techs.wet_grinding?.completed) {
        if (!consumeItems(this.state, { stone_axe: 1, sandstone: 1, sand: 1 })) {
          sfx.playFail();
          this.pushToast(L === 'ko' ? '결속 돌도끼 1 + 사암 판석 1 + 강모래 1이 필요합니다.' : 'Needs Stone Axe + Sandstone + Sand.', true);
          return;
        }
        addItem(this.state, 'ground_stone_axe', 1);
        sfx.playEureka();
        this.pushToast(L === 'ko' ? '습식 사암 연마 완료! 신석기 마제 돌도끼를 획득했습니다.' : 'Wet grinding complete! Crafted Ground Stone Axe.');
        this.commitState();
        return;
      }
      if (!consumeItems(this.state, { flint_axe_blade: 1, bast_cordage: 1, compound_pitch: 1, sticks: 1 })) {
        sfx.playFail();
        this.pushToast(
          L === 'ko' ? '도끼날 1 + 3합 노끈 1 + 복합 송진 피치 1 + 잔가지 1이 필요합니다.' : 'Needs Flint Blade + Cordage + Compound Pitch + Stick.',
          true
        );
        return;
      }
      addItem(this.state, 'stone_axe', 1);
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '결속 돌도끼 완성! 이제 숲에서 참나무 통나무를 벌목할 수 있습니다.' : 'Hafted Stone Axe crafted! Hardwood logging unlocked.');
      this.commitState();
      return;
    }

    if (act === 'hr_ignite') {
      if (!hasItems(this.state, { pyrite: 1, tinder_fungus: 1 })) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '황철석 1개와 말굽버섯 부싯깃 1개가 필요합니다.' : 'Requires Iron Pyrite and Tinder Fungus.', true);
        return;
      }
      consumeItems(this.state, { tinder_fungus: 1 });
      this.state.hearthLit = true;
      this.state.warmth = Math.min(100, this.state.warmth + 22);
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '황철석 스파크가 말굽버섯에 옮겨붙어 화덕이 점화되었습니다!' : 'Pyrite sparks caught the amadou tinder! Hearth lit.');
      this.commitState();
      return;
    }

    if (act === 'hr_pitch') {
      if (!consumeItems(this.state, { pine_resin: 2, sticks: 1 })) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '소나무 송진 2개 + 잔가지(숯가루용) 1개가 필요합니다.' : 'Needs 2 Pine Resin + 1 Stick.', true);
        return;
      }
      addItem(this.state, 'compound_pitch', 1);
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '3:1:1 저온 복합 송진 피치 완성! 충격에도 깨지지 않습니다.' : 'Mixed 3:1:1 Compound Pitch!');
      this.commitState();
      return;
    }

    if (act === 'hr_acorn') {
      if (!consumeItems(this.state, { acorn_raw: 2 })) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '생도토리 2개가 필요합니다.' : 'Needs 2 Raw Acorns.', true);
        return;
      }
      addItem(this.state, 'acorn_mush', 1);
      sfx.playWaterSplash();
      this.pushToast(L === 'ko' ? '계류 타닌 용탈 & 규암 돌끓이기로 해독 도토리 죽을 조리했습니다!' : 'Cooked Leached Acorn Mush via stone-boiling!');
      this.commitState();
      return;
    }

    if (act === 'hr_warm') {
      if (!consumeItems(this.state, { sticks: 1 })) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '마른 잔가지 1개가 필요합니다.' : 'Needs 1 Dry Stick.', true);
        return;
      }
      this.state.warmth = Math.min(100, this.state.warmth + 25);
      sfx.playUiClick();
      this.commitState();
      return;
    }

    if (act === 'kiln_temper') {
      const hasFine = (this.state.inventory.clay_fine ?? 0) >= 2 && (this.state.inventory.sand ?? 0) >= 1;
      const hasSandy = (this.state.inventory.clay_sandy ?? 0) >= 2;
      if (hasSandy) {
        consumeItems(this.state, { clay_sandy: 2 });
        this.state.kiln = { clayType: 'sandy', temperAdded: true, burnished: false, dryingStartedAtMs: now, firingTempC: 25, firingState: 'prep' };
      } else if (hasFine) {
        consumeItems(this.state, { clay_fine: 2, sand: 1 });
        this.state.kiln = { clayType: 'fine', temperAdded: true, burnished: false, dryingStartedAtMs: now, firingTempC: 25, firingState: 'prep' };
      } else {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '고운 점토 2 + 강모래 1 (또는 모래 점토 2)이 필요합니다.' : 'Needs 2 Fine Clay + 1 Sand (or 2 Sandy Clay).', true);
        return;
      }
      sfx.playWaterSplash();
      this.pushToast(L === 'ko' ? '75:25 모래 비짐 반죽으로 토기를 빚었습니다.' : 'Coiled vessel with 75:25 sand temper.');
      this.commitState();
      return;
    }

    if (act === 'kiln_burnish' && this.state.kiln) {
      this.state.kiln.burnished = true;
      this.state.kiln.dryingStartedAtMs = now;
      this.state.kiln.firingState = 'drying';
      sfx.playStoneHit();
      this.pushToast(L === 'ko' ? '조약돌 마연 후 그늘 건조를 시작했습니다. (수분 15% 이하 대기)' : 'Pebble burnished! Shade-drying started (wait until ≤15%).');
      this.commitState();
      return;
    }

    if (act === 'kiln_fire' && this.state.kiln) {
      const moist = getKilnMoisturePercent(this.state);
      if (!consumeItems(this.state, { sticks: 2 })) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '장작(잔가지) 2개가 필요합니다.' : 'Needs 2 Sticks.', true);
        return;
      }
      if (moist > 15) {
        this.state.kiln = null;
        sfx.playFail();
        this.pushToast(
          L === 'ko'
            ? `수증기 폭발! 수분 ${moist}% 상태에서 점화해 토기가 산산조각 났습니다.`
            : `STEAM EXPLOSION! Fired at ${moist}% moisture — vessel shattered!`,
          true
        );
        this.commitState();
        return;
      }
      this.state.kiln.firingState = 'firing';
      this.state.kiln.firingTempC = 885;
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '완전 건조 토기가 885°C에서 균열 없이 소성되었습니다!' : 'Bone-dry pot fired cleanly at 885°C!');
      this.commitState();
      return;
    }

    if (act === 'kiln_seal' && this.state.kiln) {
      this.state.kiln = null;
      addItem(this.state, 'clay_pot', 1);
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '방수 마연 토기를 완성해 가방에 보관했습니다!' : 'Collected Sealed Burnished Pottery!');
      this.commitState();
      return;
    }

    if (act === 'house_rest') {
      this.state.hp = Math.min(100, this.state.hp + 25);
      this.state.warmth = Math.min(100, this.state.warmth + 30);
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '초벽토 움집에서 온기를 회복했습니다.' : 'Rested warmly inside the pit-house.');
      this.commitState();
      return;
    }

    if (act === 'house_drink') {
      this.state.water = 100;
      sfx.playWaterSplash();
      this.pushToast(L === 'ko' ? '끓인 강물로 수분을 채웠습니다.' : 'Rehydrated with boiled river water.');
      this.commitState();
      return;
    }

    if (act === 'cel_char') {
      if (!consumeItems(this.state, { sticks: 1 })) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '잔가지 1개가 필요합니다.' : 'Needs 1 Stick.', true);
        return;
      }
      this.state.cellar.wallsCharred = true;
      sfx.playUiClick();
      this.commitState();
      return;
    }

    if (act === 'cel_store') {
      if (!consumeItems(this.state, { acorn_mush: 1 })) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '해독 도토리 죽 1개가 필요합니다.' : 'Needs 1 Leached Acorn Mush.', true);
        return;
      }
      this.state.cellar.storedMeals++;
      sfx.playUiClick();
      this.commitState();
      return;
    }

    if (act === 'cel_seal') {
      this.state.cellar.claySealed = true;
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '점토+짚 마개 밀폐 완료! 내부 CO₂ 동면 보존이 시작되었습니다.' : 'Hermetic clay plug sealed! CO₂ dormant storage active.');
      this.commitState();
      return;
    }

    if (act === 'cel_take' && this.state.cellar.storedMeals > 0) {
      this.state.cellar.claySealed = false;
      this.state.cellar.storedMeals--;
      addItem(this.state, 'acorn_mush', 1);
      sfx.playUiClick();
      this.commitState();
      return;
    }

    if (act === 'cu_clamp') {
      const ch = getCharcoalStatus(this.state);
      if (ch.phase === 'none') {
        if (!consumeItems(this.state, { hardwood_log: 2 })) {
          sfx.playFail();
          this.pushToast(L === 'ko' ? '참나무 통나무 2개가 필요합니다.' : 'Needs 2 Hardwood Logs.', true);
          return;
        }
        this.state.charcoal = { startedAtMs: now, phase: 'sealed' };
        sfx.playUiClick();
        this.pushToast(L === 'ko' ? '밀폐 구덩이 숯가마 점화! 18시간 완전 냉각 후 개봉하세요.' : 'Charcoal clamp sealed! Wait 18h for full cooling.');
        this.commitState();
        return;
      }
      if (ch.phase !== 'ready') {
        this.state.charcoal = null;
        sfx.playFail();
        this.pushToast(
          L === 'ko' ? '조기 개봉! 산소가 유입되어 숯 전량이 하얀 재로 타버렸습니다.' : 'OPENED TOO EARLY! Oxygen burned the entire batch to white ash!',
          true
        );
        this.commitState();
        return;
      }
      this.state.charcoal = null;
      addItem(this.state, 'charcoal', 4);
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '완전 서냉된 참나무 목탄(숯) 4개를 확보했습니다!' : 'Harvested 4 Hardwood Charcoal!');
      this.commitState();
      return;
    }

    if (act === 'cu_pump') {
      if (!consumeItems(this.state, { charcoal: 1 })) {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '참나무 목탄(숯) 1개가 필요합니다.' : 'Needs 1 Hardwood Charcoal.', true);
        return;
      }
      this.state.furnace.tempC = Math.min(1120, this.state.furnace.tempC + 380);
      this.state.furnace.coReducing = this.state.furnace.tempC >= 1085;
      sfx.playWaterSplash();
      this.commitState();
      return;
    }

    if (act === 'cu_smelt') {
      const hasMal = (this.state.inventory.malachite ?? 0) >= 1;
      const hasNat = (this.state.inventory.native_copper ?? 0) >= 1;
      if (hasMal) consumeItems(this.state, { malachite: 1 });
      else if (hasNat) consumeItems(this.state, { native_copper: 1 });
      else {
        sfx.playFail();
        this.pushToast(L === 'ko' ? '공작석 원광 또는 자연동 1개가 필요합니다.' : 'Needs Malachite Ore or Native Copper.', true);
        return;
      }
      addItem(this.state, 'copper_ingot', 1);
      this.state.furnace.tempC = 650;
      sfx.playEureka();
      this.pushToast(L === 'ko' ? '1,085°C CO 환원 성공! 정련 순구리 괴를 얻었습니다.' : '1,085°C CO reduction succeeded! Smelted Copper Ingot.');
      this.commitState();
      return;
    }

    if (act === 'cu_cast') {
      this.openNonogram('copper_axe_mold');
      return;
    }
  }

  private bindEvents(): void {
    // Top-right unified dock
    this.hudRoot.querySelectorAll<HTMLElement>('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playUiClick();
        const nav = btn.dataset.nav!;
        this.tilePopup = null;
        this.resetArmed = false;

        if (nav === 'build') {
          this.activeModal = 'none';
          this.activeStation = null;
          this.voxel.focusStation(null);
          this.buildMode = !this.buildMode;
          this.voxel.setBuildMode(this.buildMode);
          this.render();
          return;
        }
        this.buildMode = false;
        this.voxel.setBuildMode(false);
        if (nav === 'gather') {
          this.openGather(this.gatherZone);
        } else {
          this.activeModal = this.activeModal === nav ? 'none' : (nav as ActiveModal);
          this.render();
        }
      });
    });

    // Global BACK & close modal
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
        } else if (act === 'ms-bank') {
          const L = this.lang();
          for (const [id, qty] of Object.entries(this.gatherBoard.unbankedLoot)) {
            addItem(this.state, id, qty);
          }
          this.gatherBoard.status = 'banked';
          this.gatherBoard.unbankedLoot = {};
          this.state.food = Math.max(15, this.state.food - 4);
          this.state.water = Math.max(15, this.state.water - 5);
          sfx.playEureka();
          this.pushToast(t(L, 'msBankedOk'));
          this.activeModal = 'none';
          this.commitState();
        } else if (act === 'ms-reset') {
          this.gatherBoard = createGatherBoard(this.gatherZone);
          this.render();
        } else if (act === 'bag-drink') {
          this.state.water = 100;
          sfx.playWaterSplash();
          this.commitState();
        } else if (act === 'skip-6h') {
          this.state.timeOffsetMs += 6 * MS_PER_HOUR;
          this.pushToast(this.lang() === 'ko' ? '+6시간 경과했습니다.' : 'Advanced +6 hours.');
          this.commitState();
        } else if (act === 'skip-1d') {
          this.state.timeOffsetMs += MS_PER_DAY;
          this.pushToast(this.lang() === 'ko' ? '+1일 경과했습니다.' : 'Advanced +1 day.');
          this.commitState();
        } else if (act === 'toggle-rain') {
          this.state.weather =
            this.state.weather === 'clear' ? 'rain' : this.state.weather === 'rain' ? 'after_rain' : 'clear';
          this.commitState();
        } else if (act === 'save-now') {
          saveState(this.state);
          this.pushToast(this.lang() === 'ko' ? '저장되었습니다.' : 'World saved.');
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

    // Tile Build Popup placement
    this.hudRoot.querySelectorAll<HTMLElement>('[data-place-building]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.tilePopup) return;
        const type = btn.dataset.placeBuilding as StationType;
        if (placeBuilding(this.state, type, this.tilePopup.tx, this.tilePopup.tz)) {
          sfx.playEureka();
          this.pushToast(
            this.lang() === 'ko'
              ? `${BUILDINGS[type].name.ko}을(를) 복셀 터에 배치했습니다!`
              : `Placed ${BUILDINGS[type].name.en} on the plot!`
          );
          this.tilePopup = null;
          this.buildMode = false;
          this.voxel.setBuildMode(false);
          this.commitState();
        }
      });
    });

    // Right-side Station actions
    this.hudRoot.querySelectorAll<HTMLElement>('[data-station-act]').forEach((btn) => {
      btn.addEventListener('click', () => this.handleStationAction(btn.dataset.stationAct!));
    });

    // Minesweeper zone & cell events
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
        const avail = this.state.inventory.hardwood_log ?? 0;
        const res = toggleFlag(this.gatherBoard, r, c, avail);
        if (res.reason === 'no_props') {
          sfx.playFail();
          this.pushToast(this.lang() === 'ko' ? '동바리로 쓸 참나무 통나무가 부족합니다!' : 'No Hardwood Logs left for timber props!', true);
          return;
        }
        if (res.propDelta < 0) consumeItems(this.state, { hardwood_log: 1 });
        else if (res.propDelta > 0) addItem(this.state, 'hardwood_log', 1);
        sfx.playUiClick();
        this.commitState();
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
        const res = revealCell(this.gatherBoard, r, c, this.getGatherContext());
        if (res.hitHazard) {
          sfx.playFail();
          this.state.hp = Math.max(10, this.state.hp - 15);
          this.pushToast(t(this.lang(), 'msHazardHit'), true);
          this.commitState();
        } else if (res.newlyRevealed > 0) {
          sfx.playStoneHit();
          this.render();
        }
      });
    });

    // Nonogram events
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
          if (this.nonogram.recipeId === 'copper_axe_mold') {
            consumeItems(this.state, { copper_ingot: 1 });
          }
          addItem(this.state, pat.outputItemId, 1);
          sfx.playEureka();
          this.pushToast(t(this.lang(), 'nonoSuccess'));
          this.nonogram = null;
          this.activeModal = 'none';
          this.commitState();
        } else if (res.shattered) {
          sfx.playFail();
          this.pushToast(t(this.lang(), 'nonoFail'), true);
          this.nonogram = null;
          this.activeModal = 'none';
          this.commitState();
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

    // Tech tree research & codex jump
    this.hudRoot.querySelectorAll<HTMLElement>('[data-study-tech]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.studyTech!;
        this.state.activeTechId = id;
        const done = advanceResearch(this.state, id, 25);
        if (done) {
          sfx.playEureka();
          const node = getTechById(id)!;
          this.pushToast(
            this.lang() === 'ko' ? `기술 발견 완료! [${node.name.ko}]` : `Technology Discovered! [${node.name.en}]`
          );
        } else {
          sfx.playUiClick();
        }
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

    // Bag eat
    this.hudRoot.querySelectorAll<HTMLElement>('[data-eat-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.eatItem!;
        const it = ITEMS[id];
        if (!it?.edible || !consumeItems(this.state, { [id]: 1 })) return;
        this.state.food = Math.min(100, this.state.food + it.edible.food);
        if (it.edible.water) this.state.water = Math.min(100, this.state.water + it.edible.water);
        if (it.edible.hp) this.state.hp = Math.max(10, Math.min(100, this.state.hp + it.edible.hp));
        if (it.edible.warning) {
          sfx.playFail();
          this.pushToast(pick(this.lang(), it.edible.warning), true);
        } else {
          sfx.playUiClick();
        }
        this.commitState();
      });
    });

    // Settings controls
    const langSel = this.hudRoot.querySelector<HTMLSelectElement>('#lang-select');
    if (langSel) {
      langSel.addEventListener('change', () => {
        this.state.lang = langSel.value === 'en' ? 'en' : 'ko';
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
