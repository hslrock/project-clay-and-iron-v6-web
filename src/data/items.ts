import { Bilingual } from '../i18n';

export type ItemCategory = 'raw' | 'processed' | 'artifact' | 'food';

export interface ItemDef {
  id: string;
  name: Bilingual;
  category: ItemCategory;
  color: string;
  desc: Bilingual;
}

export const ITEMS: Record<string, ItemDef> = {
  // Raw materials (Riverbank, Woodland, Cliff/Cave)
  flint_raw: {
    id: 'flint_raw',
    name: { ko: '부싯돌 원석', en: 'Raw Flint' },
    category: 'raw',
    color: '#5c6470',
    desc: { ko: '강변과 절벽에서 줍는 규산질 원석. 5×5 네모로직 석기 성형의 재료입니다.', en: 'Siliceous river nodule used in 5×5 Nonogram lithic crafting.' },
  },
  quartzite: {
    id: 'quartzite',
    name: { ko: '규암 자갈', en: 'Quartzite Cobble' },
    category: 'raw',
    color: '#a6a39b',
    desc: { ko: '단단하고 열에 강한 강돌. 작업대, 화덕, 디딤길, 돌끓이기에 쓰입니다.', en: 'Tough river cobble for benches, hearths, paths, and stone-boiling.' },
  },
  sand: {
    id: 'sand',
    name: { ko: '강모래', en: 'River Sand' },
    category: 'raw',
    color: '#d8be92',
    desc: { ko: '310°C 모래욕 부싯돌 열처리에 쓰이는 고운 강변 모래입니다.', en: 'Fine river sand for 310°C sand-bath flint heat treatment.' },
  },
  sandstone: {
    id: 'sandstone',
    name: { ko: '사암 판석', en: 'Sandstone Slab' },
    category: 'raw',
    color: '#c8a678',
    desc: { ko: '부드럽게 파낼 수 있어 라스코 스타일 지방 등잔을 만드는 돌입니다.', en: 'Carvable warm sandstone for Paleolithic tallow oil lamps.' },
  },
  river_fish: {
    id: 'river_fish',
    name: { ko: '강물고기', en: 'River Fish' },
    category: 'food',
    color: '#6ca9c9',
    desc: { ko: '미늘 뼈 작살로 강변에서 잡는 신선한 물고기. 물고기 건조대에 걸어 꾸밀 수 있습니다.', en: 'Fresh river fish caught with a barbed bone harpoon.' },
  },
  sticks: {
    id: 'sticks',
    name: { ko: '나뭇가지', en: 'Wood Sticks' },
    category: 'raw',
    color: '#8c6239',
    desc: { ko: '작업대, 화덕, 울타리, 통나무 다리 등 캠프 꾸미기의 기본 목재입니다.', en: 'Versatile woodland branches for stations, fences, and bridges.' },
  },
  bast_raw: {
    id: 'bast_raw',
    name: { ko: '생나무 속껍질', en: 'Raw Inner Bark' },
    category: 'raw',
    color: '#cbb07a',
    desc: { ko: '강물 수침조에서 2시간 불리면 부드러운 3합 노끈으로 꼴 수 있습니다.', en: 'Soak in the Retting Pool (2h) to twist into strong 3-ply cordage.' },
  },
  birch_bark: {
    id: 'birch_bark',
    name: { ko: '자작나무 껍질 · 송진', en: 'Birch Bark & Resin' },
    category: 'raw',
    color: '#e6d8c3',
    desc: { ko: '자작나무 타르 화덕에서 2시간 건류하면 강력한 구석기 천연 접착제가 됩니다.', en: 'Dry-distill for 2h to create waterproof Paleolithic birch tar.' },
  },
  tinder_fungus: {
    id: 'tinder_fungus',
    name: { ko: '말굽버섯 부싯깃', en: 'Tinder Fungus' },
    category: 'raw',
    color: '#785035',
    desc: { ko: '황철석 불꽃을 부드럽게 머금는 천연 아마두 부싯깃입니다.', en: 'Dried amadou tinder that catches iron pyrite sparks.' },
  },
  acorn_raw: {
    id: 'acorn_raw',
    name: { ko: '가을 도토리', en: 'Wild Acorns' },
    category: 'raw',
    color: '#9c6641',
    desc: { ko: '화덕 돌끓이기로 1시간 우려내면 구수한 도토리 죽이 됩니다.', en: 'Leach and stone-boil at the hearth (1h) into warm acorn porridge.' },
  },
  berries: {
    id: 'berries',
    name: { ko: '야생 베리 · 꽃씨', en: 'Wild Berries & Seeds' },
    category: 'food',
    color: '#e24a4a',
    desc: { ko: '상큼한 숲 열매. 야생화 꽃밭 꾸미기에도 쓰입니다.', en: 'Sweet forest berries and seeds for wildflower beds.' },
  },
  pyrite: {
    id: 'pyrite',
    name: { ko: '황철석', en: 'Iron Pyrite' },
    category: 'raw',
    color: '#e5c158',
    desc: { ko: '부싯돌과 부딪치면 황금빛 스파크가 튀는 구석기 발화 광물입니다.', en: 'Strikes hot sparks against flint to light the stone hearth.' },
  },
  ochre: {
    id: 'ochre',
    name: { ko: '황토 안료 (적철석)', en: 'Red Ochre Pigment' },
    category: 'raw',
    color: '#cc5d3b',
    desc: { ko: '동굴 벽화와 바위 그림, 유물 장식에 쓰이는 붉은 선사 안료입니다.', en: 'Warm iron-oxide pigment for Paleolithic rock art and decoration.' },
  },
  animal_bone: {
    id: 'animal_bone',
    name: { ko: '동물 뼈 · 사슴뿔', en: 'Bone & Antler' },
    category: 'raw',
    color: '#f0e6d2',
    desc: { ko: '바늘귀 뼈바늘, 미늘 작살, 눈금 달력, 뼈 피리의 재료입니다.', en: 'Carved into eyed needles, barbed harpoons, tally sticks, and flutes.' },
  },
  raw_hide: {
    id: 'raw_hide',
    name: { ko: '천연 가죽 · 지방', en: 'Raw Hide & Tallow' },
    category: 'raw',
    color: '#b88b62',
    desc: { ko: '가죽 건조대에서 3시간 훈연 숙성하면 부드러운 방수 가죽이 됩니다.', en: 'Smoke-cure on the Hide Rack (3h) for supple waterproof leather.' },
  },

  // Processed materials
  flint_heated: {
    id: 'flint_heated',
    name: { ko: '310°C 열처리 부싯돌', en: '310°C Heated Flint' },
    category: 'processed',
    color: '#91746e',
    desc: { ko: '모래욕으로 결을 다듬어 네모로직 허용 오차를 +1 늘려줍니다.', en: 'Sand-bath annealed stone granting +1 mistake tolerance in Nonogram.' },
  },
  bast_cordage: {
    id: 'bast_cordage',
    name: { ko: '3합 ssZ 인피 노끈', en: '3-Ply ssZ Cordage' },
    category: 'processed',
    color: '#e6ca7e',
    desc: { ko: '강물 수침 후 역방향 합사로 꼰 풀리지 않는 구석기 노끈입니다.', en: 'Water-retted, reverse-twisted inner-bark cordage.' },
  },
  birch_tar: {
    id: 'birch_tar',
    name: { ko: '자작나무 타르 접착제', en: 'Birch Bark Tar' },
    category: 'processed',
    color: '#342c29',
    desc: { ko: '네안데르탈 유적에서 출토된 최강 방수 천연 접착제입니다.', en: 'Waterproof natural pitch distilled from birch bark.' },
  },
  smoked_leather: {
    id: 'smoked_leather',
    name: { ko: '훈연 방수 가죽', en: 'Smoked Leather' },
    category: 'processed',
    color: '#9c6a42',
    desc: { ko: '알데히드 훈연으로 비에 젖어도 부드러움을 유지하는 가죽입니다.', en: 'Smoke-tanned supple leather for tents and winter parkas.' },
  },
  acorn_mush: {
    id: 'acorn_mush',
    name: { ko: '구수한 도토리 죽', en: 'Warm Acorn Porridge' },
    category: 'food',
    color: '#d9b96e',
    desc: { ko: '화쇄암 돌끓이기로 떫은맛을 뺀 따뜻한 요리. 먹으면 2시간 동안 통찰력 +1!', en: 'Tannin-free stone-boiled porridge. Grants +1⚡ Insight for 2 hours!' },
  },
  reed_basket: {
    id: 'reed_basket',
    name: { ko: '인피 코일 바구니', en: 'Coiled Bast Basket' },
    category: 'processed',
    color: '#d4b46a',
    desc: { ko: '채집 가방 슬롯을 4칸 → 8칸으로 넓혀줍니다.', en: 'Expands 5×5 gathering bag capacity from 4 to 8 slots.' },
  },
  stone_axe: {
    id: 'stone_axe',
    name: { ko: '자루 결속 돌도끼', en: 'Hafted Stone Axe' },
    category: 'processed',
    color: '#788492',
    desc: { ko: '도끼날·노끈·자작나무 타르로 결속한 중기 구석기 복합 도구입니다.', en: 'Composite hafted axe bound with ssZ cordage and birch tar.' },
  },

  // 6 Craftable Paleolithic Artifacts (5x5 Nonogram showcase collection!)
  flint_scraper: {
    id: 'flint_scraper',
    name: { ko: '부싯돌 박편 긁개', en: 'Flint Flake Scraper' },
    category: 'artifact',
    color: '#8894a2',
    desc: { ko: '올도완 타격으로 떼어낸 첫 절단 도구. 숲 속껍질·자작나무 껍질 채취 개방!', en: 'Oldowan flake scraper unlocking inner bark and birch bark gathering.' },
  },
  acheulean_handaxe: {
    id: 'acheulean_handaxe',
    name: { ko: '양면 주먹도끼', en: 'Acheulean Handaxe' },
    category: 'artifact',
    color: '#727c88',
    desc: { ko: '아슐리안 대칭 가공의 걸작. 거점 유물 진열대의 핵심 소장품입니다.', en: 'Symmetrical Acheulean biface — centerpiece of your artifact display.' },
  },
  flint_axe_blade: {
    id: 'flint_axe_blade',
    name: { ko: '르발루아 돌도끼날', en: 'Levallois Axe Blade' },
    category: 'artifact',
    color: '#636d7a',
    desc: { ko: '예비 몸돌 박리로 정교하게 뽑아낸 날. 타르·노끈과 결합해 결속 돌도끼를 만듭니다.', en: 'Prepared-core flint blade ready to haft with cordage and birch tar.' },
  },
  bone_harpoon: {
    id: 'bone_harpoon',
    name: { ko: '미늘 뼈 작살', en: 'Barbed Bone Harpoon' },
    category: 'artifact',
    color: '#ebe0c8',
    desc: { ko: '카탄다 유적(9만 년 전) 양식의 뼈 작살. 강변에서 강물고기 채집 개방!', en: 'Katanda-style barbed bone harpoon unlocking river fish gathering.' },
  },
  sandstone_lamp: {
    id: 'sandstone_lamp',
    name: { ko: '사암 동물지방 등잔', en: 'Sandstone Oil Lamp' },
    category: 'artifact',
    color: '#d99a52',
    desc: { ko: '라스코 동굴(1.7만 년 전) 양식의 등잔. 캠프에 놓으면 밤에 따뜻하게 빛납니다!', en: 'Lascaux-style carved fat lamp — glows warmly on your camp at night!' },
  },
  eyed_needle: {
    id: 'eyed_needle',
    name: { ko: '바늘귀 뼈바늘', en: 'Eyed Bone Needle' },
    category: 'artifact',
    color: '#f5ecd9',
    desc: { ko: '시베리아 야나 유적(3.3만 년 전) 미세 뼈바늘. 방한 모피 파카·예복 옷장 해금!', en: 'Delicate eyed bone needle unlocking winter parka & shell wardrobe!' },
  },
};

export const ARTIFACT_IDS = [
  'flint_scraper',
  'acheulean_handaxe',
  'flint_axe_blade',
  'bone_harpoon',
  'sandstone_lamp',
  'eyed_needle',
] as const;
