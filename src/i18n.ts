export type Lang = 'ko' | 'en';

export interface Bilingual {
  ko: string;
  en: string;
}

export function pick(lang: Lang, text: Bilingual): string {
  return lang === 'ko' ? text.ko : text.en;
}

export const UI_TEXT = {
  navBuild: { ko: '꾸미기', en: 'Decorate' },
  navGather: { ko: '채집', en: 'Gather' },
  navTech: { ko: '기술', en: 'Tech' },
  navBag: { ko: '가방', en: 'Bag' },
  navCodex: { ko: '도감', en: 'Codex' },
  navMenu: { ko: '설정', en: 'Menu' },

  insightUnit: { ko: '/시간', en: '/h' },
  insightLabel: { ko: '거점 통찰', en: 'Insight' },
  studyingNone: { ko: '연구 선택', en: 'Pick Tech' },
  allMastered: { ko: '구석기 완수', en: 'Paleolithic Done' },

  islandRiverbank: { ko: '온대 강변 섬', en: 'Riverbank Island' },
  islandTundra: { ko: '빙하기 설원 섬', en: 'Ice Age Tundra' },

  seasonSpring: { ko: '봄', en: 'Spring' },
  seasonSummer: { ko: '여름', en: 'Summer' },
  seasonAutumn: { ko: '가을', en: 'Autumn' },
  seasonWinter: { ko: '겨울', en: 'Winter' },

  todDay: { ko: '낮', en: 'Day' },
  todDusk: { ko: '황혼', en: 'Dusk' },
  todNight: { ko: '밤', en: 'Night' },

  back: { ko: '돌아가기', en: 'Back' },
  close: { ko: '닫기', en: 'Close' },
  buildHint: { ko: '빈 땅 클릭: 공방·꾸미기 배치 · 강/숲/바위 클릭: 5×5 채집', en: 'Click empty tile: Place · Click river/forest/rock: 5×5 Gather' },
  buildModeActive: { ko: '배치 모드: 빈 초원이나 강물(다리)을 클릭해 꾸며보세요', en: 'Decorate Mode: Click meadow or river (bridge) to place' },
  moveModeActive: { ko: '이동 모드: 옮길 빈 타일을 클릭하세요', en: 'Move Mode: Click a destination tile' },

  tilePopupTitle: { ko: '캠프 배치 · 꾸미기', en: 'Place Craft & Decor' },
  tabStations: { ko: '공방 · 주거', en: 'Stations' },
  tabDecor: { ko: '꾸미기 · 조경', en: 'Decor & Paths' },
  rotateBtn: { ko: '90° 회전', en: 'Rotate 90°' },
  moveBtn: { ko: '위치 이동', en: 'Move' },
  removeBtn: { ko: '철거 (100% 환급)', en: 'Remove (100% Refund)' },
  placeBtn: { ko: '배치', en: 'Place' },
  lockedByTech: { ko: '기술 필요', en: 'Tech Locked' },
  insufficientRes: { ko: '재료 부족', en: 'Need Items' },
  alreadyBuilt: { ko: '배치됨', en: 'Placed' },

  gatherTitle: { ko: '5×5 자연 채집 (지뢰찾기)', en: '5×5 Nature Gather (Minesweeper)' },
  zoneRiver: { ko: '강변', en: 'Riverbank' },
  zoneForest: { ko: '숲', en: 'Woodland' },
  zoneCliff: { ko: '절벽 · 동굴', en: 'Cliff & Cave' },
  msHint: { ko: '숫자 = 인접 미끄럼/가시 수 · 좌클릭: 채집 / 우클릭: 깃발 · 실패해도 안전합니다!', en: 'Numbers = adjacent slips/thorns · Left: Gather / Right: Flag · Stress-free!' },
  msDigMode: { ko: '채집', en: 'Gather' },
  msFlagMode: { ko: '깃발', en: 'Flag' },
  msSafeReturn: { ko: '안전 귀환', en: 'Safe Return' },
  msNewTrip: { ko: '새 탐사', en: 'New Trip' },
  msSlots: { ko: '가방 슬롯', en: 'Bag Slots' },
  msSlipMsg: { ko: '앗, 발이 살짝 미끄러졌습니다! 다친 곳 없이 탐사를 마칩니다.', en: 'Oops, a gentle slip! Trip ended safely with zero harm.' },
  msBankedOk: { ko: '채집한 재료를 거점 창고에 챙겨왔습니다!', en: 'Safely stored gathered materials at camp!' },

  nonoTitle: { ko: '5×5 구석기 유물 공방 (네모로직)', en: '5×5 Paleolithic Craft (Nonogram)' },
  nonoHint: { ko: '행·열 숫자를 보고 좌클릭: 유물 코어 / 우클릭: 바깥 덜어내기 (실패해도 재도전 무료!)', en: 'Left: Keep artifact core / Right: Chip outer cortex (Free retry!)' },
  nonoCoreMode: { ko: '코어 남기기', en: 'Keep Core' },
  nonoChipMode: { ko: '바깥 덜어내기', en: 'Chip Outer' },
  nonoTolerance: { ko: '남은 여유', en: 'Tolerance' },
  nonoSuccess: { ko: '구석기 유물을 정교하게 완성했습니다!', en: 'Crafted a Paleolithic artifact!' },
  nonoRetry: { ko: '결이 조금 어긋났습니다. 원석 손실 없이 다시 다듬어 보세요!', en: 'Slight slip — no stone lost! Try shaping again.' },

  techTitle: { ko: '구석기 12대 기술 계보 · 거점 통찰력 연구', en: '12 Paleolithic Technologies · Insight Study' },
  techSub: { ko: '카드를 클릭해 연구 대상으로 지정하면 거점 통찰력(⚡/시간)으로 자동 진행되며, 상승 요건을 달성하면 50%가 즉시 점프합니다.', en: 'Select a card to study automatically via Camp Insight (⚡/h). Completing its Boost Condition jumps +50% instantly.' },
  eraEarly: { ko: '전기 구석기 (맨손 탈출 · 불)', en: 'Lower Paleolithic' },
  eraMid: { ko: '중기 구석기 (결속 · 야영지)', en: 'Middle Paleolithic' },
  eraLate: { ko: '후기 구석기 (조명 · 바느질 · 예술)', en: 'Upper Paleolithic' },
  techStudying: { ko: '연구 중', en: 'Studying' },
  techSelect: { ko: '연구 지정', en: 'Study' },
  techDone: { ko: '완료', en: 'Mastered' },
  techLocked: { ko: '선행 필요', en: 'Locked' },
  boostLabel: { ko: '상승 요건 (+50%)', en: 'Boost (+50%)' },
  boostDone: { ko: '상승 요건 달성 (+50% 적용됨)', en: 'Boost Achieved (+50% Applied)' },
  viewCodex: { ko: '도감', en: 'Codex' },

  bagTitle: { ko: '가방 · 유물 진열대 · 개척자 옷장', en: 'Bag · Artifacts · Wardrobe' },
  bagEmpty: { ko: '아직 모은 재료가 없습니다. 강물이나 소나무를 클릭해 5×5 채집을 시작해 보세요!', en: 'Empty bag. Click the river or pine trees for a quick 5×5 gather!' },
  wardrobeTitle: { ko: '개척자 옷장 (3D & 초상화 즉시 반영)', en: 'Pioneer Wardrobe (Live 3D & Portrait)' },
  artifactsTitle: { ko: '구석기 유물 컬렉션', en: 'Paleolithic Artifact Collection' },

  codexTitle: { ko: '구석기 고고학 현장 도감', en: 'Paleolithic Archaeological Codex' },
  codexRecord: { ko: '실제 고고학 유적 · 연대', en: 'Archaeological Site & Date' },
  codexPrinciple: { ko: '물리 · 공학 원리', en: 'Engineering Principle' },
  codexBoost: { ko: '영감(+50%) 발견 조건', en: 'Eureka (+50%) Discovery' },

  menuTitle: { ko: '설정 · 섬 전환 · 시간 체험', en: 'Settings · Islands · Time Preview' },
  menuLanguage: { ko: '언어 / Language', en: 'Language / 언어' },
  menuIsland: { ko: '멀티 복셀 섬 선택 (리셋 없이 보존)', en: 'Voxel Island Collection (Both Saved)' },
  menuTimeOfDay: { ko: '시간대 조명 (낮 · 황혼 · 밤)', en: 'Lighting (Day · Dusk · Night)' },
  menuMasterVol: { ko: '전체 음량', en: 'Master Volume' },
  menuSfxVol: { ko: '효과음', en: 'SFX Volume' },
  menuTimeSimTitle: { ko: '현실 시간 빠른 체험', en: 'Real-Time Preview Controls' },
  menuTimeSimDesc: { ko: '자연 숙성(1~3시간)과 통찰력 자동 연구를 즉시 확인해 볼 수 있습니다.', en: 'Advance real-time ripening and Insight study instantly.' },
  menuSkip1h: { ko: '+1시간 경과', en: '+1 Hour' },
  menuSkip3h: { ko: '+3시간 경과', en: '+3 Hours' },
  menuSkip1d: { ko: '+1일 (계절 변화)', en: '+1 Day' },
  menuSaveNow: { ko: '지금 저장', en: 'Save Now' },
  menuReset1: { ko: '새 섬으로 초기화', en: 'Reset Save' },
  menuResetConfirm: { ko: '정말 초기화할까요? (다시 클릭)', en: 'Confirm Reset? (Click Again)' },
} as const;

export type UiKey = keyof typeof UI_TEXT;

export function t(lang: Lang, key: UiKey): string {
  return UI_TEXT[key][lang];
}
