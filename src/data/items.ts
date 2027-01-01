import { Bilingual } from '../i18n';

export type ItemCategory = 'raw' | 'processed' | 'tool' | 'food';

export interface ItemDef {
  id: string;
  name: Bilingual;
  category: ItemCategory;
  weightKg: number;
  color: string;
  edible?: { food: number; water?: number; hp?: number; warning?: Bilingual };
  desc: Bilingual;
}

export const ITEMS: Record<string, ItemDef> = {
  // Raw materials
  flint_raw: {
    id: 'flint_raw',
    name: { ko: '부싯돌 원석', en: 'Raw Flint' },
    category: 'raw',
    weightKg: 0.8,
    color: '#6e7681',
    desc: { ko: '석회 겉껍질이 덮인 부싯돌. 결을 따라 냅핑해 날을 떼어냅니다.', en: 'Cortex-covered flint nodule for cleavage knapping.' },
  },
  quartzite: {
    id: 'quartzite',
    name: { ko: '규암 자갈', en: 'Quartzite Cobble' },
    category: 'raw',
    weightKg: 0.9,
    color: '#a9a295',
    desc: { ko: '열충격에 강한 단단한 강돌. 망치돌과 돌끓이기에 쓰입니다.', en: 'Thermal-shock resistant cobble for hammerstones and stone boiling.' },
  },
  pyrite: {
    id: 'pyrite',
    name: { ko: '황철석', en: 'Iron Pyrite' },
    category: 'raw',
    weightKg: 0.6,
    color: '#d4af37',
    desc: { ko: '부싯돌과 부딪치면 고온 철 산화 불꽃이 튀는 광물입니다.', en: 'Strikes hot iron-oxide sparks against flint for ignition.' },
  },
  clay_fine: {
    id: 'clay_fine',
    name: { ko: '고운 점토', en: 'Fine Clay' },
    category: 'raw',
    weightKg: 1.0,
    color: '#a86544',
    desc: { ko: '강변 안쪽 굽이의 고운 점토. 소성 시 모래 비짐이 필수입니다.', en: 'Silky inner-bend river clay. Needs sand temper before firing.' },
  },
  clay_sandy: {
    id: 'clay_sandy',
    name: { ko: '모래 점토', en: 'Sandy Clay' },
    category: 'raw',
    weightKg: 1.1,
    color: '#b8855c',
    desc: { ko: '자연 모래가 섞여 균열 위험이 낮은 강변 점토입니다.', en: 'Naturally sand-tempered river clay with lower crack risk.' },
  },
  sand: {
    id: 'sand',
    name: { ko: '강모래', en: 'River Sand' },
    category: 'raw',
    weightKg: 0.5,
    color: '#d8c39e',
    desc: { ko: '토기 비짐(25%)과 모래욕 열처리·습식 연마에 쓰입니다.', en: 'Used for 25% pottery temper, sand-bath heating, and wet grinding.' },
  },
  sandstone: {
    id: 'sandstone',
    name: { ko: '사암 판석', en: 'Sandstone Slab' },
    category: 'raw',
    weightKg: 1.5,
    color: '#c4a678',
    desc: { ko: '물과 모래를 묻혀 타제석기 능선을 갈아내는 마제 숫돌입니다.', en: 'Abrasive sandstone for wet-grinding stone axe ridges.' },
  },
  sticks: {
    id: 'sticks',
    name: { ko: '마른 잔가지', en: 'Dry Sticks' },
    category: 'raw',
    weightKg: 0.4,
    color: '#8c6239',
    desc: { ko: '불쏘시개와 간이 바람막이, 도구 자루에 쓰입니다.', en: 'Kindling, lean-to frame, and early tool shafts.' },
  },
  hardwood_log: {
    id: 'hardwood_log',
    name: { ko: '참나무 통나무', en: 'Hardwood Log' },
    category: 'raw',
    weightKg: 2.0,
    color: '#6b4423',
    desc: { ko: '광산 나무 동바리, 건축 기둥, 밀폐 숯가마 원목입니다.', en: 'Used as quarry timber props, pit-house posts, and charcoal wood.' },
  },
  bast_raw: {
    id: 'bast_raw',
    name: { ko: '생나무 속껍질', en: 'Raw Inner Bark' },
    category: 'raw',
    weightKg: 0.4,
    color: '#b89f6d',
    desc: { ko: '펙틴이 굳어 있어 강물 수침조에 불려야 노끈으로 꼴 수 있습니다.', en: 'Stiff with pectin; must be water-retted before twisting into cordage.' },
  },
  pine_resin: {
    id: 'pine_resin',
    name: { ko: '소나무 송진', en: 'Pine Resin' },
    category: 'raw',
    weightKg: 0.3,
    color: '#e09f3e',
    desc: { ko: '단독 사용 시 깨지므로 숯가루·유지와 3:1:1로 배합해 피치를 만듭니다.', en: 'Brittle alone; mix 3:1:1 with charcoal and fat/wax for compound pitch.' },
  },
  tinder_fungus: {
    id: 'tinder_fungus',
    name: { ko: '말굽버섯 부싯깃', en: 'Tinder Fungus' },
    category: 'raw',
    weightKg: 0.2,
    color: '#7a5c43',
    desc: { ko: '고목에서 채취해 말린 아마두 부싯깃. 황철석 불꽃을 머금습니다.', en: 'Dried amadou tinder that catches iron pyrite sparks.' },
  },
  limestone: {
    id: 'limestone',
    name: { ko: '석회석', en: 'Limestone' },
    category: 'raw',
    weightKg: 1.2,
    color: '#c7ccd1',
    desc: { ko: '850°C 소성 시 생석회와 CO₂를 방출해 환원 야금의 실마리가 됩니다.', en: 'Calcinates at 850°C, historically linked to malachite reduction.' },
  },
  malachite: {
    id: 'malachite',
    name: { ko: '공작석 원광', en: 'Malachite Ore' },
    category: 'raw',
    weightKg: 1.1,
    color: '#2e9e73',
    desc: { ko: '산화구리 광석. 숯의 CO 환원 분위기(1,085°C)에서 순동으로 환원됩니다.', en: 'Green copper carbonate ore reduced in a 1,085°C CO charcoal furnace.' },
  },
  native_copper: {
    id: 'native_copper',
    name: { ko: '자연동 덩어리', en: 'Native Copper' },
    category: 'raw',
    weightKg: 1.0,
    color: '#c96f44',
    desc: { ko: '자연 상태의 순구리. 냉간 단조와 600°C 풀림을 번갈아 성형합니다.', en: 'Pure natural copper shaped via cold hammering and 600°C annealing.' },
  },

  // Food
  berries: {
    id: 'berries',
    name: { ko: '야생 베리', en: 'Wild Berries' },
    category: 'food',
    weightKg: 0.2,
    color: '#c94a4a',
    edible: { food: 14, water: 6 },
    desc: { ko: '즉시 먹을 수 있는 숲 열매. 장기 저장에는 불리합니다.', en: 'Fresh forest berries for immediate foraging energy.' },
  },
  acorn_raw: {
    id: 'acorn_raw',
    name: { ko: '생도토리', en: 'Raw Acorns' },
    category: 'food',
    weightKg: 0.3,
    color: '#8f5b34',
    edible: {
      food: 4,
      hp: -6,
      warning: { ko: '타닌 독성 때문에 생으로 먹으면 체력이 감소합니다!', en: 'Bitter tannins harm health if eaten raw!' },
    },
    desc: { ko: '타닌산이 강해 분쇄 후 계류 용탈로 해독해야 겨울 주식이 됩니다.', en: 'Bitter with tannins; crush and stream-leach into staple meal.' },
  },
  acorn_mush: {
    id: 'acorn_mush',
    name: { ko: '해독 도토리 죽', en: 'Leached Acorn Mush' },
    category: 'food',
    weightKg: 0.4,
    color: '#d4b483',
    edible: { food: 38, water: 12, hp: 8 },
    desc: { ko: '타닌을 빼고 규암 돌끓이기로 익힌 고열량 선사 주식입니다.', en: 'Tannin-free acorn meal cooked via quartzite stone-boiling.' },
  },

  // Processed materials
  flint_heated: {
    id: 'flint_heated',
    name: { ko: '열처리 부싯돌', en: 'Heat-Treated Flint' },
    category: 'processed',
    weightKg: 0.8,
    color: '#917a74',
    desc: { ko: '310°C 모래욕으로 박리성을 높여 네모로직 오타 허용이 +1 늘어납니다.', en: 'Sand-bath annealed at 310°C; grants +1 tolerance in Nonogram knapping.' },
  },
  bast_cordage: {
    id: 'bast_cordage',
    name: { ko: '3합 ssZ 인피 노끈', en: '3-Ply ssZ Cordage' },
    category: 'processed',
    weightKg: 0.25,
    color: '#d6be86',
    desc: { ko: '수침 발효 후 역방향 합사로 꼬아 풀리지 않는 강인한 노끈입니다.', en: 'Water-retted, reverse-wrapped inner-bark cordage that never unravels.' },
  },
  compound_pitch: {
    id: 'compound_pitch',
    name: { ko: '복합 송진 피치', en: 'Compound Pitch' },
    category: 'processed',
    weightKg: 0.3,
    color: '#2c2623',
    desc: { ko: '송진·숯가루·유지 3:1:1 저온 배합. 충격에도 깨지지 않는 결속 접착제.', en: '3:1:1 resin-charcoal-fat binder resilient to axe impact.' },
  },
  flint_axe_blade: {
    id: 'flint_axe_blade',
    name: { ko: '타제 부싯돌 도끼날', en: 'Flaked Flint Blade' },
    category: 'processed',
    weightKg: 0.6,
    color: '#88929e',
    desc: { ko: '네모로직 냅핑으로 완성한 날. 자루·노끈·피치와 결속하거나 사암 연마 가능.', en: 'Knapped flint blade ready for hafting or wet sandstone grinding.' },
  },
  clay_pot: {
    id: 'clay_pot',
    name: { ko: '방수 마연 토기', en: 'Sealed Burnished Pot' },
    category: 'processed',
    weightKg: 1.2,
    color: '#b85d38',
    desc: { ko: '25% 비짐·조약돌 마연·880°C 소성·송진 방수를 마친 원시 토기.', en: 'Tempered, burnished, 880°C fired, resin-sealed earthenware pot.' },
  },
  charcoal: {
    id: 'charcoal',
    name: { ko: '참나무 목탄 (숯)', en: 'Hardwood Charcoal' },
    category: 'processed',
    weightKg: 0.5,
    color: '#22252a',
    desc: { ko: '산소 차단 탄화 연료. 구리 융점(1,085°C)과 CO 환원 분위기의 핵심.', en: 'Pyrolyzed pure carbon fuel needed for 1,085°C CO copper reduction.' },
  },
  copper_ingot: {
    id: 'copper_ingot',
    name: { ko: '정련 순구리 괴', en: 'Smelted Copper Ingot' },
    category: 'processed',
    weightKg: 1.0,
    color: '#d97b43',
    desc: { ko: '공작석 CO 환원 또는 자연동 풀림으로 얻은 순구리.', en: 'Pure metallic copper from malachite reduction or annealed native copper.' },
  },

  // Tools & Gear
  flint_scraper: {
    id: 'flint_scraper',
    name: { ko: '부싯돌 박편 긁개', en: 'Flint Flake Scraper' },
    category: 'tool',
    weightKg: 0.3,
    color: '#9aa4b0',
    desc: { ko: '숲에서 소나무 송진과 속껍질을 채취하고 수침 인피 표피를 긁어냅니다.', en: 'Unlocks pine resin & inner bark harvesting and bast scraping.' },
  },
  reed_basket: {
    id: 'reed_basket',
    name: { ko: '인피 코일 바구니', en: 'Coiled Bast Basket' },
    category: 'tool',
    weightKg: 0.5,
    color: '#c9a96e',
    desc: { ko: '최대 휴대 하중을 4kg → 12kg으로 늘려 채집 효율을 크게 높입니다.', en: 'Expands carry capacity from 4 kg to 12 kg.' },
  },
  stone_axe: {
    id: 'stone_axe',
    name: { ko: '결속 돌도끼', en: 'Hafted Stone Axe' },
    category: 'tool',
    weightKg: 1.2,
    color: '#828b96',
    desc: { ko: '숲에서 참나무 통나무(광산 동바리·건축재)를 벌목할 수 있습니다.', en: 'Unlocks Hardwood Log felling for quarry props and pit-house beams.' },
  },
  ground_stone_axe: {
    id: 'ground_stone_axe',
    name: { ko: '습식 마제 돌도끼', en: 'Ground Stone Axe' },
    category: 'tool',
    weightKg: 1.1,
    color: '#a3adb8',
    desc: { ko: '박리 능선을 사암에 갈아내 충격 파손에 강한 신석기 간석기입니다.', en: 'Sandstone-polished Neolithic axe that resists impact fracture.' },
  },
  copper_axe: {
    id: 'copper_axe',
    name: { ko: '주조 구리 도끼', en: 'Cast Copper Axe' },
    category: 'tool',
    weightKg: 1.3,
    color: '#d97642',
    desc: { ko: '1,085°C 쌍합 주조 + 냉간 경화를 거친 초기 금속 시대의 정점입니다.', en: '1,085°C bivalve-cast and cold-hardened Chalcolithic copper axe.' },
  },
};
