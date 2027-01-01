export type Lang = 'ko' | 'en';

export interface Bilingual {
  ko: string;
  en: string;
}

export function pick(lang: Lang, text: Bilingual): string {
  return lang === 'ko' ? text.ko : text.en;
}

export const UI_TEXT = {
  title: { ko: '점토와 철', en: 'Clay & Iron' },
  navBuild: { ko: '건축', en: 'BUILD' },
  navGather: { ko: '채집', en: 'GATHER' },
  navTech: { ko: '기술', en: 'TECH' },
  navBag: { ko: '가방', en: 'BAG' },
  navCodex: { ko: '도감', en: 'CODEX' },
  navMenu: { ko: '설정', en: 'MENU' },
  back: { ko: '돌아가기', en: 'BACK' },
  close: { ko: '닫기', en: 'CLOSE' },

  // Vitals
  hp: { ko: '체력', en: 'HP' },
  warmth: { ko: '체온', en: 'Warmth' },
  food: { ko: '포만', en: 'Food' },
  water: { ko: '수분', en: 'Water' },

  // Seasons & Weather
  seasonSpring: { ko: '봄', en: 'SPRING' },
  seasonSummer: { ko: '여름', en: 'SUMMER' },
  seasonAutumn: { ko: '가을', en: 'AUTUMN' },
  seasonWinter: { ko: '겨울', en: 'WINTER' },
  dayUnit: { ko: '일차', en: 'DAY' },
  weatherClear: { ko: '맑음', en: 'Clear' },
  weatherRain: { ko: '비', en: 'Rain' },
  weatherAfterRain: { ko: '비 온 뒤', en: 'After Rain' },
  weatherFrost: { ko: '서리', en: 'Frost' },

  // Camp & Build
  campHintEmpty: {
    ko: '빈 땅 클릭: 건축 · 자연물/시설 클릭: 공정 진입',
    en: 'Click empty tile: Build · Click station: Open process',
  },
  buildPopupTitle: { ko: '이 타일에 건축', en: 'BUILD HERE' },
  buildModeBanner: {
    ko: '거점의 빈 초원 타일을 클릭해 시설을 배치하세요',
    en: 'Click an empty grass tile on the plot to place a structure',
  },
  buildLocked: { ko: '기술 해금 필요', en: 'Tech Required' },
  buildNeedRes: { ko: '재료 부족', en: 'Missing Materials' },
  buildPlace: { ko: '배치', en: 'Place' },
  buildAlready: { ko: '이미 배치됨', en: 'Placed' },
  buildNoneUnlocked: {
    ko: '아직 해금된 시설이 없습니다. 채집과 기술 연구를 먼저 진행하세요.',
    en: 'No structures unlocked yet. Gather resources and advance Tech first.',
  },

  // Gathering (Minesweeper)
  gatherTitle: { ko: '주제별 지층 · 생태 채집 (지뢰찾기)', en: 'Zone Gathering (Minesweeper)' },
  zoneRiver: { ko: '강변', en: 'Riverbank' },
  zoneForest: { ko: '숲', en: 'Forest' },
  zoneMine: { ko: '광산', en: 'Quarry' },
  zoneRiverHazard: { ko: '급류 · 진흙', en: 'Mudslide' },
  zoneForestHazard: { ko: '독초 · 벌집', en: 'Thorns / Hive' },
  zoneMineHazard: { ko: '암반 균열 (낙반)', en: 'Rock Fracture' },
  msDigMode: { ko: '파기', en: 'DIG' },
  msFlagMode: { ko: '표식 / 동바리', en: 'MARK / PROP' },
  msSafeReturn: { ko: '안전 귀환 (자원 확보)', en: 'SAFE RETURN (BANK)' },
  msNewExpedition: { ko: '새 탐사 시작', en: 'NEW EXPEDITION' },
  msUnbanked: { ko: '미확보 전리품', en: 'Unbanked Haul' },
  msCarryWeight: { ko: '가방 하중', en: 'Carry Load' },
  msPropsLeft: { ko: '동바리(통나무)', en: 'Timber Props' },
  msHazardHit: {
    ko: '위험 적중! 미확보 자원이 소실되고 도구/체력이 손상되었습니다.',
    en: 'Hazard triggered! Unbanked haul lost and stamina/tool damaged.',
  },
  msBankedOk: {
    ko: '채집한 자원을 거점 가방에 안전하게 옮겼습니다.',
    en: 'Safely returned to camp with gathered haul.',
  },
  msRuleHint: {
    ko: '숫자 = 인접 위험 칸 수 · 우클릭(또는 표식 버튼)으로 표시 · 언제든 안전 귀환 가능',
    en: 'Number = adjacent hazards · Right-click to mark · Safe Return anytime',
  },
  msMinePropNote: {
    ko: '광산에서는 표식마다 가방의 통나무(동바리) 1개를 실제로 소비합니다.',
    en: 'In Quarry, each mark consumes 1 real Hardwood Log as a timber prop.',
  },
  quickGather: { ko: '빠른 겉층 채집', en: 'Quick Surface Gather' },

  // Nonogram (Lithic Knapping)
  nonoTitle: { ko: '부싯돌 결 추론 냅핑 (네모로직)', en: 'Flint Cleavage Knapping (Nonogram)' },
  nonoRuleHint: {
    ko: '좌클릭: 코어(남길 날) 확정 · 우클릭: 겉껍질 깨뜨리기 · 코어 오타 시 원석 균열',
    en: 'Left-click: Keep Blade Core · Right-click: Chip Cortex · Wrong strike cracks flint',
  },
  nonoModeKeep: { ko: '날 코어 지정', en: 'MARK CORE' },
  nonoModeChip: { ko: '겉껍질 타격', en: 'CHIP CORTEX' },
  nonoIntegrity: { ko: '원석 건전도', en: 'Flint Integrity' },
  nonoHeatBonus: { ko: '310°C 모래욕 열처리 적용 (+1 허용)', en: '310°C Sand Bath Active (+1 Tolerance)' },
  nonoColdWarn: { ko: '냉간 원석 (오타 1회 즉시 파절 위험)', en: 'Cold Nodule (High Fracture Risk)' },
  nonoSuccess: { ko: '결을 따라 깔끔한 석기 날을 떼어냈습니다!', en: 'Cleanly knapped blade along cleavage planes!' },
  nonoFail: {
    ko: '원석 내부에 관통 균열이 생겨 영구 파손되었습니다. (부싯돌 1개 소실)',
    en: 'Perverse fracture shattered the flint permanently. (1 Raw Flint lost)',
  },

  // Tech Tree
  techTitle: { ko: '4대 시대 역사 발견 & 기술 트리', en: '4-ERA HISTORICAL DISCOVERY TREE' },
  techActive: { ko: '연구 중', en: 'RESEARCHING' },
  techDone: { ko: '발견 완료', en: 'DISCOVERED' },
  techLocked: { ko: '선행 기술 필요', en: 'PREREQUISITE REQUIRED' },
  techEurekaLabel: { ko: '영감 (+50%)', en: 'Eureka (+50%)' },
  techEurekaTriggered: { ko: '영감 달성!', en: 'EUREKA!' },
  techSelectResearch: { ko: '우선 연구 지정', en: 'SET PRIORITY' },
  techStudyAction: { ko: '현장 실험 (+25%)', en: 'FIELD TRIAL (+25%)' },
  techUnlocks: { ko: '해금', en: 'Unlocks' },
  era1: { ko: '제1시대 · 구석기', en: 'ERA I · PALEOLITHIC' },
  era2: { ko: '제2시대 · 중석기', en: 'ERA II · MESOLITHIC' },
  era3: { ko: '제3시대 · 신석기', en: 'ERA III · NEOLITHIC' },
  era4: { ko: '제4시대 · 초기 구리', en: 'ERA IV · EARLY COPPER' },
  era1Sub: { ko: '타격 · 발화 · 채집', en: 'Stone & Fire' },
  era2Sub: { ko: '수침 · 피치 · 해독', en: 'Fiber & Pitch' },
  era3Sub: { ko: '마제 · 토기 · 저장', en: 'Grinding & Clay' },
  era4Sub: { ko: '탄화 · 노즐 · 환원', en: 'Charcoal & Copper' },

  // Codex
  codexTitle: { ko: '현장 고고학 백과사전', en: 'ARCHAEOLOGICAL CODEX' },
  codexRecord: { ko: '실제 고고학 유적 기록', en: 'ARCHAEOLOGICAL RECORD' },
  codexPrinciple: { ko: '물리 · 화학 원리', en: 'PHYSICAL PRINCIPLE' },
  codexFailure: { ko: '하드코어 실패 위험', en: 'FAILURE RISK' },

  // Bag
  bagTitle: { ko: '개척자 가방 & 장비', en: 'PIONEER BAG & GEAR' },
  bagEat: { ko: '섭취', en: 'Eat' },
  bagDrink: { ko: '강물 마시기', en: 'Drink Water' },
  bagEmpty: { ko: '가방이 비어 있습니다. 채집 구역으로 나가 자연물을 모으세요.', en: 'Bag is empty. Visit a gathering zone first.' },
  bagEquipped: { ko: '보유 도구 · 장비', en: 'Tools & Gear' },
  bagMaterials: { ko: '보유 재료', en: 'Materials' },

  // Settings Menu
  menuTitle: { ko: '설정 및 시간 · 저장', en: 'SETTINGS & WORLD' },
  menuLanguage: { ko: '언어 (Language)', en: 'Language' },
  menuMasterVol: { ko: '전체 음량', en: 'Master Volume' },
  menuSfxVol: { ko: '효과음 음량', en: 'SFX Volume' },
  menuTimeSimTitle: { ko: '현실 시간 동기화 (1계절 = 7일)', en: 'Real-Time Sync (1 Season = 7 Days)' },
  menuTimeSimDesc: {
    ko: '실제 시계와 동기화됩니다. 프로토타입 테스트를 위해 시간을 앞으로 감아 수침·건조·숯가마·계절 변화를 바로 확인할 수 있습니다.',
    en: 'Synced to real wall-clock time. Use prototype fast-forward buttons to test retting, clay drying, charcoal cooling, and seasons immediately.',
  },
  menuSkip6h: { ko: '+6시간 경과', en: '+6 Hours' },
  menuSkip1d: { ko: '+1일 경과', en: '+1 Day' },
  menuToggleRain: { ko: '비 내리기 / 그치기', en: 'Toggle Rain' },
  menuSaveNow: { ko: '지금 저장', en: 'Save Now' },
  menuReset1: { ko: '새 월드 초기화', en: 'Reset New World' },
  menuResetConfirm: { ko: '정말 모든 진행을 초기화할까요? (다시 클릭)', en: 'Really wipe all progress? (Click again)' },
} as const;

export type UiKey = keyof typeof UI_TEXT;

export function t(lang: Lang, key: UiKey): string {
  return UI_TEXT[key][lang];
}
