import { Bilingual } from '../i18n';

export type StationType =
  // 7 Functional Paleolithic Craft & Shelter Stations
  | 'workbench'
  | 'hearth'
  | 'retting_pool'
  | 'tar_pit'
  | 'hide_rack'
  | 'shelter'
  | 'ochre_gallery'
  // 10 Cozy Paleolithic Camp Decorations & Landscaping
  | 'oil_lamp'
  | 'log_bridge'
  | 'pebble_path'
  | 'log_bench'
  | 'branch_fence'
  | 'stone_cairn'
  | 'fish_rack'
  | 'firewood_stack'
  | 'wildflower_bed'
  | 'tally_monolith';

export interface BuildingDef {
  id: StationType;
  category: 'station' | 'decor';
  name: Bilingual;
  pillTitle: Bilingual;
  icon: string;
  requiredTech: string | null;
  insightBonus: number; // +⚡/hour while placed on camp!
  cost: Record<string, number>;
  unique?: boolean; // Stations are 1 per island; decorations can be placed freely!
  nearWaterOnly?: boolean;
  onWaterOnly?: boolean;
  desc: Bilingual;
}

export const BUILDINGS: Record<StationType, BuildingDef> = {
  // --- 7 Core Paleolithic Stations ---
  workbench: {
    id: 'workbench',
    category: 'station',
    name: { ko: '석기 · 유물 작업대', en: 'Lithic & Artifact Bench' },
    pillTitle: { ko: '공방 · 유물 성형', en: 'BENCH · ARTIFACTS' },
    icon: '🪨',
    requiredTech: 'oldowan_knapping',
    insightBonus: 1,
    unique: true,
    cost: { sticks: 1, quartzite: 1 },
    desc: { ko: '5×5 네모로직 6종 유물 성형 · 310°C 모래욕 열처리 · 결속 돌도끼 제작', en: '5×5 Nonogram for 6 Paleolithic artifacts · 310°C heat-treat · Hafted axe' },
  },
  hearth: {
    id: 'hearth',
    category: 'station',
    name: { ko: '8돌 모닥불 화덕', en: 'Stone Hearth' },
    pillTitle: { ko: '공방 · 불꽃 · 요리', en: 'HEARTH · BOILING' },
    icon: '🔥',
    requiredTech: 'pyrite_fire',
    insightBonus: 1,
    unique: true,
    cost: { sticks: 2, quartzite: 2 },
    desc: { ko: '황철석 점화 · 도토리 돌끓이기(1h) · 따뜻한 야간 모닥불 조명', en: 'Pyrite spark fire · Stone-boiled acorn stew (1h) · Cozy night glow' },
  },
  retting_pool: {
    id: 'retting_pool',
    category: 'station',
    name: { ko: '강물 수침조', en: 'Bast Retting Pool' },
    pillTitle: { ko: '공방 · 노끈 · 인피', en: 'CORDAGE · RETTING' },
    icon: '🪢',
    requiredTech: 'bast_retting',
    insightBonus: 1,
    unique: true,
    nearWaterOnly: true,
    cost: { quartzite: 2, sticks: 1 },
    desc: { ko: '속껍질 강물 수침(2h, 부패 없음) · 3합 ssZ 노끈 · 8칸 코일 바구니', en: 'Stress-free 2h water retting · 3-ply ssZ cordage · 8-slot basket' },
  },
  tar_pit: {
    id: 'tar_pit',
    category: 'station',
    name: { ko: '자작나무 타르 화덕', en: 'Birch Tar Pit' },
    pillTitle: { ko: '공방 · 타르 건류', en: 'BIRCH TAR · DISTILL' },
    icon: '🍯',
    requiredTech: 'birch_tar_hafting',
    insightBonus: 1,
    unique: true,
    cost: { quartzite: 1, sticks: 2 },
    desc: { ko: '자작나무 껍질 산소차단 건류(2h) → 방수 천연 접착제 추출', en: 'Oxygen-free 2h dry distillation for waterproof birch bark tar' },
  },
  hide_rack: {
    id: 'hide_rack',
    category: 'station',
    name: { ko: '가죽 건조대 · 훈연기', en: 'Hide Drying & Smoke Rack' },
    pillTitle: { ko: '공방 · 가죽 · 의복', en: 'LEATHER · PARKA' },
    icon: '🧥',
    requiredTech: 'eyed_needle_parka',
    insightBonus: 1,
    unique: true,
    cost: { sticks: 2, bast_cordage: 1 },
    desc: { ko: '천연 가죽 훈연 숙성(3h) → 방수 가죽 · 뼈바늘 겨울 모피 파카 제작', en: '3h smoke-curing into supple leather · Stitch winter parka & outfits' },
  },
  shelter: {
    id: 'shelter',
    category: 'station',
    name: { ko: '잔디지붕 움막 쉼터', en: 'Turf-Roof Shelter' },
    pillTitle: { ko: '주거 · 쉼터 · 옷장', en: 'SHELTER · WARDROBE' },
    icon: '⛺',
    requiredTech: 'hide_shelter',
    insightBonus: 2,
    unique: true,
    cost: { sticks: 3, bast_cordage: 2 },
    desc: { ko: '포근한 구석기 주거(+2⚡/시간) · 개척자 옷장 · 설원 섬에서는 매머드뼈 쉼터로 변신!', en: 'Cozy Paleolithic home (+2⚡/h) · Wardrobe · Mammoth-bone dome on Tundra!' },
  },
  ochre_gallery: {
    id: 'ochre_gallery',
    category: 'station',
    name: { ko: '황토 벽화 · 유물 진열대', en: 'Ochre Art & Artifact Stand' },
    pillTitle: { ko: '문화 · 벽화 · 전시', en: 'GALLERY · MUSEUM' },
    icon: '🎨',
    requiredTech: 'ochre_tally_art',
    insightBonus: 3,
    unique: true,
    cost: { quartzite: 2, ochre: 1, sticks: 1 },
    desc: { ko: '직접 깎은 6종 유물과 황토 사슴 벽화를 전시하는 나만의 박물관(+3⚡/시간)', en: 'Displays your 6 crafted artifacts & ochre deer paintings (+3⚡/h)' },
  },

  // --- 10 Cozy Paleolithic Decorations & Landscaping (Unlimited, Rotatable!) ---
  pebble_path: {
    id: 'pebble_path',
    category: 'decor',
    name: { ko: '조약돌 디딤길', en: 'Pebble Stepping Path' },
    pillTitle: { ko: '꾸미기 · 디딤길', en: 'DECOR · PATH' },
    icon: '〰️',
    requiredTech: null,
    insightBonus: 0,
    cost: { quartzite: 1 },
    desc: { ko: '집과 공방, 강변을 아기자기하게 이어주는 동글동글 조약돌 오솔길', en: 'Smooth stepping-stone garden path linking your camp zones' },
  },
  firewood_stack: {
    id: 'firewood_stack',
    category: 'decor',
    name: { ko: '나이테 장작 더미', en: 'Ringed Firewood Stack' },
    pillTitle: { ko: '꾸미기 · 장작 더미', en: 'DECOR · FIREWOOD' },
    icon: '🪵',
    requiredTech: null,
    insightBonus: 0,
    cost: { sticks: 1 },
    desc: { ko: '화덕이나 집 옆에 차곡차곡 쌓아두는 귀여운 나이테 통나무 더미', en: 'Tidy stack of ringed logs for cozy hearthside atmosphere' },
  },
  stone_cairn: {
    id: 'stone_cairn',
    category: 'decor',
    name: { ko: '강변 돌탑 (케언)', en: 'River Pebble Cairn' },
    pillTitle: { ko: '꾸미기 · 돌탑', en: 'DECOR · CAIRN' },
    icon: '🪨',
    requiredTech: null,
    insightBonus: 0,
    cost: { quartzite: 1 },
    desc: { ko: '동글동글한 강돌을 4층으로 차곡차곡 쌓아올린 선사시대 표지석', en: 'Four-tier stacked smooth river stones marking scenic spots' },
  },
  wildflower_bed: {
    id: 'wildflower_bed',
    category: 'decor',
    name: { ko: '야생화 꽃밭', en: 'Wildflower Patch' },
    pillTitle: { ko: '꾸미기 · 꽃밭', en: 'DECOR · FLOWERS' },
    icon: '🌼',
    requiredTech: null,
    insightBonus: 0,
    cost: { berries: 1 },
    desc: { ko: '노랑·하양·산호빛 복셀 들꽃이 옹기종기 피어난 아기자기한 꽃밭', en: 'Cheerful cluster of yellow, white, and coral voxel wildflowers' },
  },
  branch_fence: {
    id: 'branch_fence',
    category: 'decor',
    name: { ko: '나뭇가지 울타리', en: 'Woven Branch Fence' },
    pillTitle: { ko: '꾸미기 · 울타리', en: 'DECOR · FENCE' },
    icon: '🚧',
    requiredTech: 'hide_shelter',
    insightBonus: 0,
    cost: { sticks: 1 },
    desc: { ko: '마당과 공방 구역을 아담하게 나누는 구석기 나뭇가지 울타리 (90° 회전)', en: 'Cozy woven branch fence for framing garden & workshop zones' },
  },
  log_bridge: {
    id: 'log_bridge',
    category: 'decor',
    name: { ko: '통나무 다리 (강 위 배치)', en: 'Log Footbridge (On River)' },
    pillTitle: { ko: '꾸미기 · 통나무 다리', en: 'DECOR · BRIDGE' },
    icon: '🌉',
    requiredTech: 'birch_tar_hafting',
    insightBonus: 0,
    onWaterOnly: true,
    cost: { sticks: 2, bast_cordage: 1 },
    desc: { ko: '강물 위에 놓으면 치비 개척자가 다리를 건너 양쪽 초원을 산책합니다!', en: 'Place across the river so your chibi pioneer strolls across both banks!' },
  },
  oil_lamp: {
    id: 'oil_lamp',
    category: 'decor',
    name: { ko: '사암 지방 등잔 (+1⚡)', en: 'Sandstone Oil Lamp (+1⚡)' },
    pillTitle: { ko: '꾸미기 · 야간 등잔', en: 'DECOR · OIL LAMP' },
    icon: '🪔',
    requiredTech: 'bone_harpoon_lamp',
    insightBonus: 1,
    cost: { sandstone: 1 },
    desc: { ko: '황혼과 밤에 따뜻한 주황 불빛이 켜지며 거점 통찰력을 +1⚡ 올려줍니다.', en: 'Glows with warm amber light at dusk & night while adding +1⚡/h.' },
  },
  fish_rack: {
    id: 'fish_rack',
    category: 'decor',
    name: { ko: '강변 물고기 건조대', en: 'Fish Drying Rack' },
    pillTitle: { ko: '꾸미기 · 물고기 랙', en: 'DECOR · FISH RACK' },
    icon: '🐟',
    requiredTech: 'bone_harpoon_lamp',
    insightBonus: 0,
    cost: { sticks: 1, bast_cordage: 1 },
    desc: { ko: '강변에서 잡은 물고기를 나란히 걸어 말리는 생활감 넘치는 소품', en: 'Charming wooden frame drying fresh river fish in the breeze' },
  },
  log_bench: {
    id: 'log_bench',
    category: 'decor',
    name: { ko: '통나무 의자 & 뼈 피리 (+1⚡)', en: 'Log Bench & Bone Flute (+1⚡)' },
    pillTitle: { ko: '꾸미기 · 휴식 의자', en: 'DECOR · BENCH' },
    icon: '🪑',
    requiredTech: 'ochre_tally_art',
    insightBonus: 1,
    cost: { sticks: 2, animal_bone: 1 },
    desc: { ko: '개척자가 산책하다 앉아서 쉬며 뼈 피리를 감상하는 힐링 스팟 (+1⚡)', en: 'Cozy log seat with a carved bone flute where your pioneer rests (+1⚡)' },
  },
  tally_monolith: {
    id: 'tally_monolith',
    category: 'decor',
    name: { ko: '눈금 달력 돌기둥 (+2⚡)', en: 'Tally Calendar Stone (+2⚡)' },
    pillTitle: { ko: '문화 · 눈금 달력', en: 'DECOR · TALLY STONE' },
    icon: '🗿',
    requiredTech: 'ochre_tally_art',
    insightBonus: 2,
    cost: { quartzite: 2, animal_bone: 1 },
    desc: { ko: '단양 눈금석기·늑대뼈 기록에서 착안한 계절 달력 돌기둥 (+2⚡/시간)', en: 'Paleolithic notched calendar stone inspired by Danyang & Wolf-Bone relics (+2⚡/h)' },
  },
};

export const BUILDING_LIST: BuildingDef[] = Object.values(BUILDINGS);
