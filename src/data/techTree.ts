import { Bilingual } from '../i18n';

export type EraId = 1 | 2 | 3 | 4;

export interface TechNode {
  id: string;
  era: EraId;
  name: Bilingual;
  icon: string;
  prereqs: string[];
  eurekaHint: Bilingual;
  unlocksSummary: Bilingual;
  codexRecord: Bilingual;
  codexPrinciple: Bilingual;
  codexFailure: Bilingual;
}

export const TECH_NODES: TechNode[] = [
  // ERA I — Paleolithic
  {
    id: 'lithic_percussion',
    era: 1,
    name: { ko: '경성 타격 박리', en: 'Hard-Hammer Flaking' },
    icon: '🪨',
    prereqs: [],
    eurekaHint: { ko: '영감: 강변에서 부싯돌 원석 채집', en: 'Boost: Gather Raw Flint at Riverbank' },
    unlocksSummary: { ko: '석기 작업대 · 부싯돌 박편 긁개(네모로직)', en: 'Workbench · Flint Scraper (Nonogram)' },
    codexRecord: {
      ko: '케냐 Nyayanga(약 290만 년 전) ~ Oldowan 유적. 규암 망치돌로 부싯돌의 무른 석회 겉껍질을 벗기고 예리한 박편을 분리했습니다.',
      en: 'Oldowan sites (~2.9 Ma). Quartzite hammerstones struck flint cores under 90° to detach sharp conchoidal flakes.',
    },
    codexPrinciple: {
      ko: '충격파가 규산질 암석 내부로 원뿔형(패각상 단구)으로 전파되며 면도날보다 얇은 절단면을 형성합니다.',
      en: 'Impact force propagates in a Hertzian cone through cryptocrystalline silica, producing razor-thin feather edges.',
    },
    codexFailure: {
      ko: '코어(남길 날) 중심부를 잘못 타격하면 내부 관통 균열이 발생해 원석이 영구 파손됩니다.',
      en: 'Striking into the core triggers perverse fracture, permanently shattering the flint nodule.',
    },
  },
  {
    id: 'pyrite_fire',
    era: 1,
    name: { ko: '황철석 타격 발화', en: 'Pyrite Percussion Fire' },
    icon: '🔥',
    prereqs: ['lithic_percussion'],
    eurekaHint: { ko: '영감: 강변/광산에서 황철석 확보', en: 'Boost: Find Iron Pyrite at River or Quarry' },
    unlocksSummary: { ko: '돌 화덕 · 모닥불 배치 & 점화', en: 'Stone Hearth placement & ignition' },
    codexRecord: {
      ko: '영국 Barnham(East Farm) 유적(약 40만 년 전, Nature 2025). 가열된 흙과 부싯돌 옆에서 황철석 조각이 출토된 가장 오래된 의도적 점화 증거입니다.',
      en: 'Barnham, England (~400,000 BP, Nature 2025). Earliest deliberate fire-making evidence pairing flint with iron pyrite fragments.',
    },
    codexPrinciple: {
      ko: '부싯돌끼리 치면 차가운 발광만 나지만, 황철석(FeS₂)을 치면 고온 철 산화 불꽃이 튀어 마른 말굽버섯(아마두)에 잉걸불을 만듭니다.',
      en: 'Flint-on-flint cannot ignite tinder; striking iron pyrite shears incandescent iron-oxide sparks onto dry amadou fungus.',
    },
    codexFailure: {
      ko: '황철석 없이 시도하거나 젖은 부싯깃을 쓰면 점화 확률이 0%이며 부싯돌만 마모됩니다.',
      en: 'Without pyrite or dry tinder fungus, ignition fails completely while wearing down flint.',
    },
  },
  {
    id: 'stone_boiling',
    era: 1,
    name: { ko: '화쇄암 돌끓이기', en: 'Quartzite Stone-Boiling' },
    icon: '♨️',
    prereqs: ['pyrite_fire'],
    eurekaHint: { ko: '영감: 규암 자갈 확보 후 화덕 점화', en: 'Boost: Gather Quartzite & light Hearth' },
    unlocksSummary: { ko: '도토리 타닌 용탈 · 해독 도토리 죽 조리', en: 'Acorn leaching & hot-rock stew' },
    codexRecord: {
      ko: '토기 발명 이전 전 세계 구석기~중석기 유적의 화쇄암(FCR) 군집. 규암은 평균 7회 가열·침수를 버텨 끓이기 돌로 선호되었습니다.',
      en: 'Pre-ceramic Fire-Cracked Rock sites worldwide. Quartzite cobbles survived ~7 fire-to-water boiling cycles.',
    },
    codexPrinciple: {
      ko: '불에 달군 규암을 물이 담긴 구덩이에 넣어 비등 열전달을 일으키고, 가을 도토리의 쓴 타닌을 우려낸 전분을 익혀 열량을 극대화합니다.',
      en: 'Glowing quartzite transfers heat directly to water pits, gelatinizing leached acorn starch before ceramic pots existed.',
    },
    codexFailure: {
      ko: '생도토리를 용탈 없이 먹으면 타닌 독성으로 체력이 떨어지고, 젖은 일반 돌을 불에 넣으면 열충격으로 파열됩니다.',
      en: 'Eating unleached acorns harms health; heating wet river stones causes thermal shattering.',
    },
  },

  // ERA II — Mesolithic
  {
    id: 'bast_retting',
    era: 2,
    name: { ko: '인피 수침 & ssZ 합사', en: 'Bast Retting & ssZ Ply' },
    icon: '🪢',
    prereqs: ['lithic_percussion'],
    eurekaHint: { ko: '영감: 긁개로 숲 속껍질 채취', en: 'Boost: Harvest Inner Bark with Scraper' },
    unlocksSummary: { ko: '강물 수침조 · 3합 노끈 · 코일 바구니(12kg)', en: 'Retting Pool · 3-Ply Cordage · Basket (12kg)' },
    codexRecord: {
      ko: '프랑스 Abri du Maras(약 5만 년 전) 네안데르탈 유적에서 침엽수 속껍질을 시계(S) 꼬임 후 반시계(Z) 3합으로 꼰 실물이 출토되었습니다.',
      en: 'Abri du Maras, France (~50,000 BP). Direct archaeological proof of 3-ply sssZ twisted inner-bark cordage.',
    },
    codexPrinciple: {
      ko: '강물에 수일간 담가 미생물로 펙틴을 삭힌 뒤(수침), 각 가닥과 합사 방향을 반대로 꼬아 마찰 잠금으로 풀림을 막습니다.',
      en: 'Microbial water retting dissolves stiff pectin; opposite S-twist and Z-ply torque locks fibers permanently.',
    },
    codexFailure: {
      ko: '수침 100%를 넘겨 방치하면 섬유 셀룰로스까지 썩어 전량 영구 손실됩니다.',
      en: 'Over-retting past 100% rots the cellulose fibers into unusable mush.',
    },
  },
  {
    id: 'compound_pitch',
    era: 2,
    name: { ko: '복합 송진 피치 (3:1:1)', en: 'Compound Pitch (3:1:1)' },
    icon: '🍯',
    prereqs: ['pyrite_fire', 'bast_retting'],
    eurekaHint: { ko: '영감: 긁개로 숲 소나무 송진 채취', en: 'Boost: Harvest Pine Resin with Scraper' },
    unlocksSummary: { ko: '결속 돌도끼 제작 · 참나무 통나무 벌목', en: 'Hafted Stone Axe · Hardwood Logging' },
    codexRecord: {
      ko: '독일 Bergkamen 유적 및 EXARC(2015, 2021) 실험고고학. 순수 송진은 유리처럼 깨지므로 숯가루와 유지/밀랍을 혼합해 결속했습니다.',
      en: 'Bergkamen & EXARC (2015/2021). Pure resin shatters on impact; mixing charcoal filler + wax/fat creates tough pitch.',
    },
    codexPrinciple: {
      ko: '송진 3에 고운 숯가루(골재) 1, 유지/밀랍(가소제) 1을 저온 혼합하면 충격에 탄성 있게 버티는 검은 접착제가 됩니다.',
      en: 'Low-heat 3:1:1 resin, charcoal, and wax blends elasticity with structural stiffness for axe hafting.',
    },
    codexFailure: {
      ko: '강불에 끓이면 휘발 유분이 타버려 접착력이 사라지고 재료가 소실됩니다.',
      en: 'Boiling resin over direct high flame burns volatiles into brittle useless char.',
    },
  },
  {
    id: 'sand_heat_treat',
    era: 2,
    name: { ko: '모래욕 부싯돌 열처리', en: 'Sand-Bath Lithic Heating' },
    icon: '⏳',
    prereqs: ['pyrite_fire'],
    eurekaHint: { ko: '영감: 강모래와 부싯돌 함께 보유', en: 'Boost: Hold River Sand & Raw Flint' },
    unlocksSummary: { ko: '310°C 모래욕 열처리(네모로직 +1 허용)', en: '310°C Sand Bath (Nonogram +1 Tolerance)' },
    codexRecord: {
      ko: '남아공 Blombos 동굴(~7.5만 년 전) 및 석기 열처리 실험. 모래 3~5cm 아래 묻어 서서히 가열해 박리성을 극대화했습니다.',
      en: 'Blombos Cave (~75 ka). Burying siliceous stone beneath 3–5 cm of sand prevents thermal shock during annealing.',
    },
    codexPrinciple: {
      ko: '250~350°C에서 수 시간 서열·서냉하면 실리카 미세 결정이 재정렬되어 긴 박편이 매끈하게 떨어집니다.',
      en: 'Slow heating at 250–350°C recrystallizes silica micro-structure, making flaking predictable and glossy.',
    },
    codexFailure: {
      ko: '400°C를 넘기거나 직화에 노출하면 냄비뚜껑 파열(Pot-lid fracture)로 원석이 터집니다.',
      en: 'Direct flame or >400°C causes explosive pot-lid fractures.',
    },
  },

  // ERA III — Neolithic
  {
    id: 'wet_grinding',
    era: 3,
    name: { ko: '습식 사암 마제석기', en: 'Wet Sandstone Grinding' },
    icon: '🪓',
    prereqs: ['compound_pitch', 'sand_heat_treat'],
    eurekaHint: { ko: '영감: 강변에서 사암 판석 확보', en: 'Boost: Find Sandstone Slab at Riverbank' },
    unlocksSummary: { ko: '습식 마제 돌도끼(파손 저항↑) · 반지하 움집', en: 'Ground Stone Axe · Pit-House Shelter' },
    codexRecord: {
      ko: '신석기 간석기 실험(Current Archaeology 2025). 타제 도끼의 박리 능선을 사암+물+모래로 갈아내야 벌목 충격에 부러지지 않습니다.',
      en: 'Neolithic experimental studies (2025). Grinding flake scar ridges away on wet sandstone distributes chopping shock evenly.',
    },
    codexPrinciple: {
      ko: '날카로운 박리 능선에 집중되던 응력을 매끈한 곡면으로 분산시켜 도구 수명을 수 배로 늘립니다.',
      en: 'Removing sharp stress-concentrating ridges prevents brittle snapping during heavy hardwood felling.',
    },
    codexFailure: {
      ko: '물 없이 건식 연마하면 과열 미세균열이 생겨 날이 이 빠집니다.',
      en: 'Dry grinding overheats the flint edge and creates micro-cracks.',
    },
  },
  {
    id: 'pit_kiln_pottery',
    era: 3,
    name: { ko: '마연 토기 & 구덩이 가마', en: 'Burnished Pottery & Kiln' },
    icon: '🏺',
    prereqs: ['stone_boiling', 'compound_pitch'],
    eurekaHint: { ko: '영감: 강변 점토와 강모래 확보', en: 'Boost: Gather River Clay & Sand' },
    unlocksSummary: { ko: '구덩이 가마 배치 · 방수 마연 토기 소성', en: 'Pit Kiln placement · Sealed Pottery' },
    codexRecord: {
      ko: '중국 선인동(Xianrendong) 동굴(약 2만 년 전, Science 2012). 농경보다 1만 년 앞서 조리용 점토 토기가 출현했습니다.',
      en: 'Xianrendong Cave, China (~20,000 BP, Science 2012). Earliest known cooking pottery predating farming by 10,000 years.',
    },
    codexPrinciple: {
      ko: '75% 점토 + 25% 모래 비짐으로 수축을 막고, 조약돌 마연 후 수분 15% 미만 완전 건조 뒤 800~950°C 소성·송진 코팅으로 방수합니다.',
      en: '25% sand temper prevents shrinkage cracks; bone-dry firing at 800–950°C plus hot resin coating waterproofs porous clay.',
    },
    codexFailure: {
      ko: '수분 15% 초과 상태에서 점화하면 갇힌 수증기가 팽창해 토기가 폭발·영구 소실됩니다.',
      en: 'Firing clay above 15% moisture causes steam explosion, destroying the vessel.',
    },
  },
  {
    id: 'anaerobic_pit',
    era: 3,
    name: { ko: '혐기성 지하 곡물 저장고', en: 'Anaerobic Storage Pit' },
    icon: '🕳️',
    prereqs: ['pit_kiln_pottery', 'wet_grinding'],
    eurekaHint: { ko: '영감: 도토리 죽 조리 또는 가을 도달', en: 'Boost: Cook Acorn Mush or reach Autumn' },
    unlocksSummary: { ko: '지하 저장고 배치 · 겨울 식량 영구 보존', en: 'Root Cellar placement · Winter preservation' },
    codexRecord: {
      ko: '영국 Butser Ancient Farm 장기 실험고고학. 점토+짚 마개로 밀폐한 지하 구덩이는 겨울 내내 곡물을 98% 발아 상태로 보존합니다.',
      en: 'Butser Ancient Farm experiments. Clay-sealed subterranean pits preserve grain over winter via self-generated CO₂.',
    },
    codexPrinciple: {
      ko: '벽면과 맞닿은 2% 곡물이 호흡하며 내부 산소(O₂)를 소진하고 이산화탄소(CO₂)를 채워 해충과 곰팡이를 질식시킵니다.',
      en: 'Outer-wall grain consumes trapped O₂ and releases CO₂, placing the core harvest in dormant stasis.',
    },
    codexFailure: {
      ko: '밀봉 전 벽면 습기 살균을 빼먹거나 겨울 중 잦은 개봉 시 산소가 유입되어 부패합니다.',
      en: 'Skipping wall charring or breaking the clay seal lets O₂ trigger rapid spoilage.',
    },
  },

  // ERA IV — Early Copper
  {
    id: 'charcoal_clamp',
    era: 4,
    name: { ko: '밀폐 구덩이 숯가마', en: 'Sealed Charcoal Clamp' },
    icon: '⬛',
    prereqs: ['pit_kiln_pottery', 'wet_grinding'],
    eurekaHint: { ko: '영감: 참나무 통나무 3개 이상 확보', en: 'Boost: Stockpile 3+ Hardwood Logs' },
    unlocksSummary: { ko: '구덩이 숯가마 · 고화력 참나무 목탄(숯)', en: 'Charcoal Clamp · Pure Carbon Fuel' },
    codexRecord: {
      ko: '선사 구덩이 탄화(Pit Clamp) 실험고고학. 일반 생장작은 850°C 안팎이 한계지만, 산소 차단 탄화로 얻은 숯은 1,100°C 이상을 냅니다.',
      en: 'Prehistoric pit clamps. Raw wood peaks near 850°C, whereas oxygen-starved charcoal easily exceeds 1,100°C.',
    },
    codexPrinciple: {
      ko: '흙과 떼장으로 산소를 차단해 수분·휘발성분만 날려 순수 탄소 덩어리를 만든 뒤 완전히 식혀 꺼냅니다.',
      en: 'Turf sealing pyrolyzes wood into pure carbon without burning it to ash—requiring full cooling before opening.',
    },
    codexFailure: {
      ko: '완전히 식기 전에 구덩이를 열면 산소가 쏟아져 들어가 숯 전량이 하얀 재로 소실됩니다.',
      en: 'Opening the clamp before cooling ignites oxygen combustion, turning the entire batch into ash.',
    },
  },
  {
    id: 'copper_smelt',
    era: 4,
    name: { ko: '노즐 공작석 CO 환원', en: 'Tuyère Malachite Smelt' },
    icon: '🔥',
    prereqs: ['charcoal_clamp'],
    eurekaHint: { ko: '영감: 광산에서 공작석 또는 자연동 발굴', en: 'Boost: Excavate Malachite or Native Copper' },
    unlocksSummary: { ko: '점토 노즐 구리 용광로 · 주조 구리 도끼', en: 'Tuyère Copper Furnace · Cast Copper Axe' },
    codexRecord: {
      ko: '튀르키예 Çayönü(기원전 6900년 자연동 풀림) 및 세르비아 Belovode(기원전 5000년 제련), EXARC(2022) 공작석 CO 환원 실험.',
      en: 'Çayönü (6900 BC annealing), Belovode (5000 BC smelting), and EXARC (2022) CO-reduction trials.',
    },
    codexPrinciple: {
      ko: '자연동은 냉간 단조 ↔ 600°C 풀림을 반복하고, 공작석은 고내열 점토 노즐(Tuyère) 송풍과 숯 CO 환원 분위기(1,085°C)로 녹여 주조합니다.',
      en: 'Annealing restores copper ductility; ceramic tuyères drive charcoal CO gas to 1,085°C to reduce green malachite.',
    },
    codexFailure: {
      ko: '1,085°C 미달이나 산소 과다 시 구리가 환원되지 않고 슬래그로 굳어 원광이 소실됩니다.',
      en: 'Below 1,085°C or in excess oxygen, malachite fails to reduce and locks into waste slag.',
    },
  },
];

export function getTechById(id: string): TechNode | undefined {
  return TECH_NODES.find((n) => n.id === id);
}
