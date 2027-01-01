import { Bilingual } from '../i18n';

export type StationType =
  | 'hearth'
  | 'workbench'
  | 'retting_pool'
  | 'pit_house'
  | 'pit_kiln'
  | 'root_cellar'
  | 'copper_furnace';

export interface BuildingDef {
  id: StationType;
  name: Bilingual;
  pillTitle: Bilingual;
  requiredTech: string;
  cost: Record<string, number>;
  nearWaterOnly?: boolean;
  desc: Bilingual;
}

export const BUILDINGS: Record<StationType, BuildingDef> = {
  workbench: {
    id: 'workbench',
    name: { ko: '석기 작업대', en: 'Lithic Bench' },
    pillTitle: { ko: '공정 · 석기 · 숫돌', en: 'LITHICS · BENCH' },
    requiredTech: 'lithic_percussion',
    cost: { sticks: 2, quartzite: 1 },
    desc: { ko: '모래욕 열처리 · 네모로직 냅핑 · 사암 마제 · 피치 결속', en: 'Sand heating · Nonogram knapping · Wet grinding · Pitch hafting' },
  },
  hearth: {
    id: 'hearth',
    name: { ko: '돌 화덕 · 모닥불', en: 'Stone Hearth' },
    pillTitle: { ko: '공정 · 발화 · 조리', en: 'HEARTH · BOILING' },
    requiredTech: 'pyrite_fire',
    cost: { sticks: 3, quartzite: 2 },
    desc: { ko: '황철석 타격 발화 · 복합 송진 피치 배합 · 규암 돌끓이기', en: 'Pyrite spark fire · 3:1:1 pitch · Quartzite stone boiling' },
  },
  retting_pool: {
    id: 'retting_pool',
    name: { ko: '강물 수침조', en: 'Bast Retting Pool' },
    pillTitle: { ko: '공정 · 노끈 · 인피', en: 'CORDAGE · BAST' },
    requiredTech: 'bast_retting',
    cost: { quartzite: 2, sticks: 1 },
    nearWaterOnly: true,
    desc: { ko: '속껍질 실시간 수침 발효 · 긁기 · ssZ 역방향 합사 · 바구니 제작', en: 'Real-time water retting · Scraping · ssZ cordage · Basket' },
  },
  pit_house: {
    id: 'pit_house',
    name: { ko: '초벽토 반지하 움집', en: 'Daub Pit-House' },
    pillTitle: { ko: '주거 · 온돌 · 휴식', en: 'SHELTER · HEARTH' },
    requiredTech: 'wet_grinding',
    cost: { hardwood_log: 3, clay_sandy: 2, bast_cordage: 2 },
    desc: { ko: '우천·겨울 한파 체온 보호, 휴식으로 체력·기력 회복', en: 'Insulated shelter protecting warmth & restoring stamina' },
  },
  pit_kiln: {
    id: 'pit_kiln',
    name: { ko: '구덩이 가마', en: 'Clay Pit Kiln' },
    pillTitle: { ko: '공정 · 토기 · 가마', en: 'CERAMICS · PIT KILN' },
    requiredTech: 'pit_kiln_pottery',
    cost: { clay_fine: 2, sand: 2, sticks: 2 },
    desc: { ko: '모래 비짐 · 조약돌 마연 · 실시간 건조 · 880°C 소성 · 송진 방수', en: 'Sand temper · Burnishing · Real-time drying · 880°C firing' },
  },
  root_cellar: {
    id: 'root_cellar',
    name: { ko: '혐기성 지하 저장고', en: 'Anaerobic Cellar' },
    pillTitle: { ko: '공정 · 저장 · 혐기', en: 'STORAGE · ANAEROBIC' },
    requiredTech: 'anaerobic_pit',
    cost: { hardwood_log: 2, clay_pot: 1, clay_fine: 1 },
    desc: { ko: '벽면 살균 · 점토 밀봉 CO₂ 동면으로 겨울 비축식 보존', en: 'Charred clay-sealed CO₂ pit preserving winter food' },
  },
  copper_furnace: {
    id: 'copper_furnace',
    name: { ko: '숯가마 · 노즐 용광로', en: 'Charcoal & Tuyère Furnace' },
    pillTitle: { ko: '공정 · 야금 · 노즐', en: 'METALLURGY · TUYERE' },
    requiredTech: 'charcoal_clamp',
    cost: { hardwood_log: 3, clay_fine: 3, quartzite: 2 },
    desc: { ko: '밀폐 숯가마 탄화/서냉 · 자연동 풀림 · 1,085°C 공작석 환원 주조', en: 'Sealed charcoal clamp · Copper annealing · 1,085°C malachite smelt' },
  },
};

export const BUILDING_LIST: BuildingDef[] = Object.values(BUILDINGS);
