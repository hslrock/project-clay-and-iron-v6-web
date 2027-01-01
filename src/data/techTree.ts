import { Bilingual } from '../i18n';

export type PaleolithicStage = 1 | 2 | 3;

export interface TechNode {
  id: string;
  stage: PaleolithicStage;
  name: Bilingual;
  icon: string;
  insightCost: number; // total ⚡ required; advances automatically via Base Insight/hour!
  prereqs: string[];
  unlockBadges: Bilingual[];
  eurekaHint: Bilingual;
  codexRecord: Bilingual;
  codexPrinciple: Bilingual;
}

export const TECH_NODES: TechNode[] = [
  // Stage 1 — Lower Paleolithic (전기 구석기)
  {
    id: 'oldowan_knapping',
    stage: 1,
    name: { ko: '찍개 & 모루 박리', en: 'Oldowan Flaking' },
    icon: '🪨',
    insightCost: 4,
    prereqs: [],
    unlockBadges: [
      { ko: '석기 작업대', en: 'Bench' },
      { ko: '5×5 긁개', en: '5×5 Scraper' },
    ],
    eurekaHint: { ko: '강변에서 부싯돌·규암 각 1개 채집', en: 'Gather 1 Flint & 1 Quartzite at Riverbank' },
    codexRecord: {
      ko: '케냐 Lomekwi(330만 년 전) ~ Oldowan(260만 년 전). 규암 망치돌로 부싯돌 가장자리를 쳐 첫 절단 박편을 분리했습니다.',
      en: 'Lomekwi (3.3 Ma) & Oldowan (2.6 Ma), Kenya. Hammerstones struck flint cores to detach humanity’s first cutting flakes.',
    },
    codexPrinciple: {
      ko: '90° 미만 각도로 타격하면 규산질 암석 내부에 패각상 단구가 전파되며 면도날처럼 예리한 날이 형성됩니다.',
      en: 'Striking below 90° sends a Hertzian fracture cone through silica, creating a razor-sharp feather edge.',
    },
  },
  {
    id: 'acheulean_handaxe',
    stage: 1,
    name: { ko: '양면 주먹도끼', en: 'Acheulean Handaxe' },
    icon: '⛏️',
    insightCost: 6,
    prereqs: ['oldowan_knapping'],
    unlockBadges: [
      { ko: '주먹도끼 유물', en: 'Handaxe' },
      { ko: '숲 껍질 채집', en: 'Bark Gather' },
    ],
    eurekaHint: { ko: '네모로직으로 박편 긁개 1개 완성', en: 'Craft 1 Flint Flake Scraper via Nonogram' },
    codexRecord: {
      ko: '아슐리안 문화(170만 ~ 30만 년 전) 및 독일 Schöningen(30만 년 전) 목공 유적. 양면을 대칭으로 깎은 다목적 도구입니다.',
      en: 'Acheulean (1.7 Ma–300 ka) & Schöningen (300 ka). Symmetrical bifacial handaxes enabled heavy woodworking.',
    },
    codexPrinciple: {
      ko: '돌의 양면을 번갈아 박리해 무게중심과 대칭 날을 맞추면 손에 쥐고 나무를 쪼개거나 깎을 수 있습니다.',
      en: 'Alternating bifacial flaking balances weight and strengthens edges for splitting timber and shaping shafts.',
    },
  },
  {
    id: 'pyrite_fire',
    stage: 1,
    name: { ko: '황철석 타격 발화', en: 'Pyrite Percussion Fire' },
    icon: '🔥',
    insightCost: 8,
    prereqs: ['oldowan_knapping'],
    unlockBadges: [
      { ko: '돌 화덕 (+1⚡)', en: 'Hearth (+1⚡)' },
      { ko: '장작 더미', en: 'Wood Stack' },
    ],
    eurekaHint: { ko: '황철석과 말굽버섯 부싯깃 확보', en: 'Hold Iron Pyrite & Tinder Fungus' },
    codexRecord: {
      ko: '영국 Barnham 유적(약 40만 년 전, Nature 2025). 가열된 흙과 부싯돌 옆에서 황철석 조각이 출토된 최고(最古) 발화 증거입니다.',
      en: 'Barnham, England (~400,000 BP, Nature 2025). Earliest deliberate fire-making pairing flint with iron pyrite.',
    },
    codexPrinciple: {
      ko: '부싯돌로 황철석(FeS₂)을 긁어 치면 고온 철 산화 불꽃이 튀어 마른 말굽버섯(아마두)에 은은한 잉걸불을 피웁니다.',
      en: 'Shearing iron pyrite creates incandescent iron-oxide sparks that catch instantly on dry amadou fungus.',
    },
  },
  {
    id: 'stone_boiling',
    stage: 1,
    name: { ko: '화쇄암 돌끓이기', en: 'Quartzite Stone-Boiling' },
    icon: '🍲',
    insightCost: 8,
    prereqs: ['pyrite_fire'],
    unlockBadges: [
      { ko: '도토리 죽 (1h)', en: 'Acorn Stew' },
      { ko: '강변 돌탑', en: 'Stone Cairn' },
    ],
    eurekaHint: { ko: '돌 화덕 배치 후 점화 완료', en: 'Place and ignite your Stone Hearth' },
    codexRecord: {
      ko: '토기 발명 훨씬 이전 구석기 유적의 화쇄암(FCR) 군집. 규암은 열충격에 강해 달궈서 물에 넣는 조리 돌로 애용되었습니다.',
      en: 'Pre-ceramic Fire-Cracked Rock sites. Thermal-shock-resistant quartzite cobbles boiled water before pottery existed.',
    },
    codexPrinciple: {
      ko: '불에 달군 규암을 물 구덩이에 넣어 끓이고, 가을 도토리의 쓴 타닌을 우려내 구수하고 영양이 풍부한 죽을 만듭니다.',
      en: 'Glowing quartzite transfers heat directly to water pits, leaching bitter tannins and gelatinizing acorn starch.',
    },
  },

  // Stage 2 — Middle Paleolithic (중기 구석기)
  {
    id: 'levallois_blade',
    stage: 2,
    name: { ko: '예비 박리 (르발루아)', en: 'Levallois Prepared Core' },
    icon: '🔪',
    insightCost: 12,
    prereqs: ['acheulean_handaxe'],
    unlockBadges: [
      { ko: '도끼날 유물', en: 'Axe Blade' },
      { ko: '조약돌 디딤길', en: 'Stone Path' },
    ],
    eurekaHint: { ko: '네모로직 석기 유물 2종 완성', en: 'Craft 2 different lithic artifacts' },
    codexRecord: {
      ko: '르발루아 기법(31.5만 ~ 25만 년 전). 몸돌을 거북 등딱지 모양으로 미리 다듬어 원하는 크기·형태의 박편을 한 번에 떼어냈습니다.',
      en: 'Levallois technique (315–250 ka). Cores were pre-shaped like tortoise shells to detach a planned blade in one strike.',
    },
    codexPrinciple: {
      ko: '사전 설계를 통해 박편의 두께와 윤곽을 예측함으로써 자루에 꼭 맞는 정밀한 도끼날을 대량 생산할 수 있습니다.',
      en: 'Pre-shaping surface ridges guides the fracture wave to yield predictable, symmetrical blades for hafting.',
    },
  },
  {
    id: 'bast_retting',
    stage: 2,
    name: { ko: '인피 수침 & ssZ 노끈', en: 'Bast Retting & ssZ Ply' },
    icon: '🪢',
    insightCost: 12,
    prereqs: ['acheulean_handaxe'],
    unlockBadges: [
      { ko: '강물 수침조 (2h)', en: 'Retting Pool' },
      { ko: '8칸 코일 바구니', en: '8-Slot Basket' },
    ],
    eurekaHint: { ko: '긁개로 숲 생나무 속껍질 2개 채취', en: 'Gather 2 Raw Inner Bark in Woodland' },
    codexRecord: {
      ko: '프랑스 Abri du Maras(약 5만 년 전) 유적에서 침엽수 속껍질을 S-꼬임 후 Z-합사로 꼰 3합 노끈 실물이 발견되었습니다.',
      en: 'Abri du Maras, France (~50,000 BP). Direct proof of 3-ply sssZ twisted inner-bark cordage.',
    },
    codexPrinciple: {
      ko: '강물에 속껍질을 담가 미생물로 펙틴을 부드럽게 삭힌 뒤, 각 가닥과 합사 방향을 반대로 꼬아 풀림을 영구히 막습니다.',
      en: 'Gentle water retting dissolves stiff pectin; counter-twisting individual plies locks fibers by opposing torque.',
    },
  },
  {
    id: 'birch_tar_hafting',
    stage: 2,
    name: { ko: '자작나무 타르 & 결속', en: 'Birch Tar & Hafting' },
    icon: '🪓',
    insightCost: 14,
    prereqs: ['pyrite_fire', 'bast_retting'],
    unlockBadges: [
      { ko: '타르 화덕 (2h)', en: 'Tar Pit' },
      { ko: '결속 돌도끼 · 다리', en: 'Axe & Bridge' },
    ],
    eurekaHint: { ko: '숲에서 자작나무 껍질·송진 확보', en: 'Gather Birch Bark & Resin in Woodland' },
    codexRecord: {
      ko: '이탈리아 Campitello(19.1만 년 전) · 독일 Königsaue(4.8만 년 전). 토기·야금보다 훨씬 먼저 등장한 인류 최초의 열화학 건류 접착제입니다.',
      en: 'Campitello (191 ka) & Königsaue (48 ka). Humanity’s first oxygen-free thermal distillation creating waterproof pitch.',
    },
    codexPrinciple: {
      ko: '흙으로 산소를 차단해 자작나무 껍질을 은근히 가열하면 검은 타르가 추출되며, 노끈과 함께 돌날을 나무 자루에 완벽히 고정합니다.',
      en: 'Heating birch bark under sealed earth distills tough waterproof tar that binds stone blades securely to shafts.',
    },
  },
  {
    id: 'hide_shelter',
    stage: 2,
    name: { ko: '바람막이 & 가죽 천막', en: 'Windbreak & Shelter' },
    icon: '⛺',
    insightCost: 14,
    prereqs: ['bast_retting', 'stone_boiling'],
    unlockBadges: [
      { ko: '움막 쉼터 (+2⚡)', en: 'Shelter (+2⚡)' },
      { ko: '울타리 · 꽃밭', en: 'Fence & Flowers' },
    ],
    eurekaHint: { ko: '캠프에 시설 또는 꾸미기 3개 이상 배치', en: 'Place 3+ stations or decorations at camp' },
    codexRecord: {
      ko: '프랑스 Terra Amata(40만 년 전) 나뭇가지 오두막부터 중기 구석기 가죽 천막·잔디지붕 쉼터로 이어진 주거 건축의 시작입니다.',
      en: 'From Terra Amata (400 ka) branch huts to Middle Paleolithic hide tents and turf-roofed shelters.',
    },
    codexPrinciple: {
      ko: '나뭇가지 골격과 가죽·이끼 지붕으로 비바람을 막아 아늑한 휴식처와 안정적인 연구 공간을 만듭니다.',
      en: 'Framed branch structures insulated with hide and mossy turf shelter the hearth and boost steady camp Insight.',
    },
  },

  // Stage 3 — Upper Paleolithic (후기 구석기)
  {
    id: 'sand_heat_treat',
    stage: 3,
    name: { ko: '모래욕 열처리 & 뿔 압박', en: 'Sand-Bath & Pressure' },
    icon: '⏳',
    insightCost: 18,
    prereqs: ['levallois_blade', 'birch_tar_hafting'],
    unlockBadges: [
      { ko: '310°C 열처리 (+1여유)', en: '310°C Flint (+1)' },
      { ko: '정밀 뼈 공예', en: 'Bone Craft' },
    ],
    eurekaHint: { ko: '강모래와 부싯돌 원석 동시 보유', en: 'Hold River Sand & Raw Flint together' },
    codexRecord: {
      ko: '남아공 Blombos 동굴(7.5만 년 전) 모래욕 열처리와 솔류트레(2.2만 년 전) 사슴뿔 압박 박리 기법입니다.',
      en: 'Blombos Cave (75 ka) sand-bath heat treatment paired with Solutrean (22 ka) antler pressure flaking.',
    },
    codexPrinciple: {
      ko: '모래 아래 310°C로 서서히 달군 뒤 식히면 실리카 결정이 고르게 정렬되어 사슴뿔로 눌러도 매끈하게 성형됩니다.',
      en: 'Gentle 310°C annealing beneath sand recrystallizes silica so delicate pressure flakes detach predictably.',
    },
  },
  {
    id: 'bone_harpoon_lamp',
    stage: 3,
    name: { ko: '미늘 뼈 작살 & 사암 등잔', en: 'Harpoon & Oil Lamp' },
    icon: '🪔',
    insightCost: 20,
    prereqs: ['sand_heat_treat', 'hide_shelter'],
    unlockBadges: [
      { ko: '뼈 작살 · 어로', en: 'Harpoon Fishing' },
      { ko: '사암 등잔 (+1⚡)', en: 'Oil Lamp (+1⚡)' },
      { ko: '물고기 건조대', en: 'Fish Rack' },
    ],
    eurekaHint: { ko: '사암 판석과 동물 뼈·사슴뿔 확보', en: 'Gather Sandstone Slab & Bone/Antler' },
    codexRecord: {
      ko: '콩고 Katanda(9만 년 전) 미늘 뼈 작살과 프랑스 Lascaux 동굴(1.7만 년 전) 붉은 사암 동물지방 등잔입니다.',
      en: 'Katanda (90 ka) barbed bone harpoons and Lascaux Cave (17 ka) red sandstone deer-tallow lamps.',
    },
    codexPrinciple: {
      ko: '오목하게 판 사암 그릇에 동물 지방과 이끼 심지를 얹으면 그을음 없이 은은한 야간 조명을 오래 밝힐 수 있습니다.',
      en: 'Carved sandstone bowls burning tallow on a moss wick provide clean, warm night illumination without heavy smoke.',
    },
  },
  {
    id: 'eyed_needle_parka',
    stage: 3,
    name: { ko: '훈연 가죽 & 바늘귀 뼈바늘', en: 'Smoked Hide & Needle' },
    icon: '🪡',
    insightCost: 22,
    prereqs: ['hide_shelter', 'sand_heat_treat'],
    unlockBadges: [
      { ko: '가죽 건조대 (3h)', en: 'Hide Rack (3h)' },
      { ko: '뼈바늘 유물', en: 'Eyed Needle' },
      { ko: '겨울 파카 옷장', en: 'Winter Parka' },
    ],
    eurekaHint: { ko: '천연 가죽 확보 후 가죽 건조대 숙성 완료', en: 'Cure Smoked Leather on the Hide Rack' },
    codexRecord: {
      ko: '시베리아 Denisova/Yana(4만~3.3만 년 전) 및 동아시아(3.2만 년 전) 바늘귀 뼈바늘. 맞춤형 다층 방한 의복의 혁명을 열었습니다.',
      en: 'Yana RHS (33 ka) & Denisova (~40 ka) eyed bone needles enabled fitted multi-layer tailored clothing.',
    },
    codexPrinciple: {
      ko: '알데히드 훈연으로 방수 처리한 가죽을 미세한 구멍이 뚫린 뼈바늘로 촘촘히 꿰매 포근한 겨울 파카를 완성합니다.',
      en: 'Aldehyde smoke keeps leather supple when wet, while eyed needles stitch windproof tailored garments.',
    },
  },
  {
    id: 'ochre_tally_art',
    stage: 3,
    name: { ko: '황토 벽화 · 눈금 달력 · 피리', en: 'Ochre Art, Tally & Flute' },
    icon: '🎨',
    insightCost: 26,
    prereqs: ['bone_harpoon_lamp', 'eyed_needle_parka'],
    unlockBadges: [
      { ko: '벽화·진열대 (+3⚡)', en: 'Gallery (+3⚡)' },
      { ko: '눈금 돌기둥 (+2⚡)', en: 'Tally (+2⚡)' },
      { ko: '통나무 의자 · 설원 섬', en: 'Bench & Tundra' },
    ],
    eurekaHint: { ko: '황토 안료 확보 & 구석기 유물 3종 이상 완성', en: 'Hold Red Ochre & craft 3+ Paleolithic artifacts' },
    codexRecord: {
      ko: '남아공 Blombos 황토 공방(10만 년), 체코 늑대뼈 눈금(3만 년), 한국 단양 남한강 눈금석기(22눈금), 독일 Hohle Fels 뼈 피리(4만 년).',
      en: 'Blombos ochre workshop (100 ka), Dolní Věstonice & Danyang tally markers, and Hohle Fels bone flute (40 ka).',
    },
    codexPrinciple: {
      ko: '계절의 주기를 뼈와 돌에 새기고 벽화와 음악으로 지식을 기록해 다음 세대와 새로운 땅(빙하기 설원 섬)으로 나아갑니다.',
      en: 'Recording seasons in tally notches, pigment art, and music crowns Paleolithic culture and opens the Ice Age Tundra island.',
    },
  },
];

export function getTechById(id: string): TechNode | undefined {
  return TECH_NODES.find((n) => n.id === id);
}
