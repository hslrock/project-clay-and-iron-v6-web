import * as THREE from 'three';

function makeCleanTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface VoxelMaterialSet {
  grassTopA: THREE.MeshStandardMaterial;
  grassTopB: THREE.MeshStandardMaterial;
  grassSide: THREE.MeshStandardMaterial;
  grassBlockMatsA: THREE.MeshStandardMaterial[];
  grassBlockMatsB: THREE.MeshStandardMaterial[];
  dirtCutaway: THREE.MeshStandardMaterial;
  dirtCutawayVariants: THREE.MeshStandardMaterial[];
  bedrockCutaway: THREE.MeshStandardMaterial;
  clayBankTop: THREE.MeshStandardMaterial;
  clayBankSide: THREE.MeshStandardMaterial;
  clayBlockMats: THREE.MeshStandardMaterial[];
  pathDirt: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  waterFoam: THREE.MeshStandardMaterial;
  invisible: THREE.MeshBasicMaterial;
  bark: THREE.MeshStandardMaterial;
  woodEnd: THREE.MeshStandardMaterial;
  woodPlank: THREE.MeshStandardMaterial;
  pineLeafA: THREE.MeshStandardMaterial;
  pineLeafB: THREE.MeshStandardMaterial;
  pineLeafDark: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  stoneDark: THREE.MeshStandardMaterial;
  flint: THREE.MeshStandardMaterial;
  pyrite: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  thatch: THREE.MeshStandardMaterial;
  cordage: THREE.MeshStandardMaterial;
  resin: THREE.MeshStandardMaterial;
  ember: THREE.MeshStandardMaterial;
  malachite: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  bone: THREE.MeshStandardMaterial;
  sandstone: THREE.MeshStandardMaterial;
}

function solidMat(
  color: number,
  extra: THREE.MeshStandardMaterialParameters = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.84,
    metalness: 0.02,
    ...extra,
  });
}

function texMat(
  map: THREE.CanvasTexture,
  extra: THREE.MeshStandardMaterialParameters = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.84,
    metalness: 0.02,
    ...extra,
  });
}

/** Clean, smooth, zero-noise matte-clay voxel material set matching the cute miniature diorama style. */
export function createVoxelMaterialSet(season: string): VoxelMaterialSet {
  const isWinter = season === 'winter';
  const isAutumn = season === 'autumn';

  const gHexA = isWinter ? 0xe7eff5 : isAutumn ? 0xd0a457 : 0x9bb662;
  const gHexB = isWinter ? 0xe2ebf2 : isAutumn ? 0xcba054 : 0x98b35f;
  const gCssA = isWinter ? '#e7eff5' : isAutumn ? '#d0a457' : '#9bb662';
  const gCssLip = isWinter ? '#d5e2ec' : isAutumn ? '#bd9146' : '#8da855';

  const clayHex = isWinter ? 0xc2b29f : 0xc78d60;
  const clayCssTop = isWinter ? '#c2b29f' : '#c78d60';
  const clayCssLow = isWinter ? '#a89682' : '#ab7249';

  // Clean 32x32 geometric grass side overhang (NO noise, NO dark border)
  const grassSideTex = makeCleanTex(32, (ctx) => {
    ctx.fillStyle = '#b67b50';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#a87047';
    ctx.fillRect(0, 22, 32, 10);
    // Top meadow band with two neat 8px stepped voxel overhangs
    ctx.fillStyle = gCssA;
    ctx.fillRect(0, 0, 32, 9);
    ctx.fillRect(4, 9, 8, 3);
    ctx.fillRect(20, 9, 8, 3);
    // Subtle soft bottom edge shadow under grass lip
    ctx.fillStyle = gCssLip;
    ctx.fillRect(0, 8, 4, 1);
    ctx.fillRect(12, 8, 8, 1);
    ctx.fillRect(28, 8, 4, 1);
    ctx.fillRect(4, 11, 8, 1);
    ctx.fillRect(20, 11, 8, 1);
  });

  // 3 clean subtle stepped geometric earth cutaway variants (NO speckle noise, NO grid lines)
  const dirtCutawayTexA = makeCleanTex(32, (ctx) => {
    ctx.fillStyle = '#b67b50';
    ctx.fillRect(0, 0, 32, 16);
    ctx.fillStyle = '#9c6641';
    ctx.fillRect(0, 16, 32, 16);
    ctx.fillRect(8, 12, 8, 4);
    ctx.fillStyle = '#b67b50';
    ctx.fillRect(20, 16, 8, 4);
  });

  const dirtCutawayTexB = makeCleanTex(32, (ctx) => {
    ctx.fillStyle = '#b67b50';
    ctx.fillRect(0, 0, 32, 18);
    ctx.fillStyle = '#9c6641';
    ctx.fillRect(0, 18, 32, 14);
    ctx.fillRect(0, 14, 12, 4);
    ctx.fillStyle = '#b67b50';
    ctx.fillRect(16, 18, 8, 4);
  });

  const dirtCutawayTexC = makeCleanTex(32, (ctx) => {
    ctx.fillStyle = '#b67b50';
    ctx.fillRect(0, 0, 32, 14);
    ctx.fillStyle = '#9c6641';
    ctx.fillRect(0, 14, 32, 18);
    ctx.fillStyle = '#b67b50';
    ctx.fillRect(4, 14, 12, 4);
    ctx.fillRect(24, 14, 8, 4);
  });

  // Clean 2-tone stepped stone bedrock strata (NO black mortar lines, NO noise)
  const bedrockTex = makeCleanTex(32, (ctx) => {
    ctx.fillStyle = '#969188';
    ctx.fillRect(0, 0, 32, 16);
    ctx.fillStyle = '#858078';
    ctx.fillRect(0, 16, 32, 16);
    ctx.fillRect(8, 12, 8, 4);
    ctx.fillStyle = '#969188';
    ctx.fillRect(20, 16, 8, 4);
  });

  // Clean 2-band riverbank cutaway side
  const claySideTex = makeCleanTex(32, (ctx) => {
    ctx.fillStyle = clayCssTop;
    ctx.fillRect(0, 0, 32, 12);
    ctx.fillStyle = clayCssLow;
    ctx.fillRect(0, 12, 32, 20);
  });

  // Crisp concentric square wood end-grain (cute cut log face)
  const woodEndTex = makeCleanTex(32, (ctx) => {
    ctx.fillStyle = '#785035';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#c7a270';
    ctx.fillRect(3, 3, 26, 26);
    ctx.fillStyle = '#dfc295';
    ctx.fillRect(7, 7, 18, 18);
    ctx.fillStyle = '#c7a270';
    ctx.fillRect(12, 12, 8, 8);
  });

  const grassTopA = solidMat(gHexA, { roughness: 0.86 });
  const grassTopB = solidMat(gHexB, { roughness: 0.86 });
  const grassSide = texMat(grassSideTex, { roughness: 0.88 });
  const dirtCutaway = texMat(dirtCutawayTexA, { roughness: 0.88 });
  const dirtCutawayVariants = [
    dirtCutaway,
    texMat(dirtCutawayTexB, { roughness: 0.88 }),
    texMat(dirtCutawayTexC, { roughness: 0.88 }),
  ];
  const clayBankTop = solidMat(clayHex, { roughness: 0.76 });
  const clayBankSide = texMat(claySideTex, { roughness: 0.84 });

  // BoxGeometry material order: [+x, -x, +y, -y, +z, -z]
  const grassBlockMatsA = [grassSide, grassSide, grassTopA, dirtCutaway, grassSide, grassSide];
  const grassBlockMatsB = [grassSide, grassSide, grassTopB, dirtCutaway, grassSide, grassSide];
  const clayBlockMats = [clayBankSide, clayBankSide, clayBankTop, dirtCutaway, clayBankSide, clayBankSide];

  const pHexA = isWinter ? 0x577b52 : isAutumn ? 0xd48c3e : 0x5d8547;
  const pHexB = isWinter ? 0xf0f6fa : isAutumn ? 0xe3a84b : 0x709a56;
  const pHexDark = isAutumn ? 0xb56d2c : 0x4c7039;

  return {
    grassTopA,
    grassTopB,
    grassSide,
    grassBlockMatsA,
    grassBlockMatsB,
    dirtCutaway,
    dirtCutawayVariants,
    bedrockCutaway: texMat(bedrockTex, { roughness: 0.88 }),
    clayBankTop,
    clayBankSide,
    clayBlockMats,
    pathDirt: solidMat(0xc2986b, { roughness: 0.86 }),
    water: solidMat(isWinter ? 0xaed6ea : 0x64bedc, {
      transparent: true,
      opacity: isWinter ? 0.82 : 0.66,
      roughness: 0.12,
      metalness: 0.05,
    }),
    waterFoam: solidMat(0xeaf7fc, {
      transparent: true,
      opacity: 0.88,
      roughness: 0.25,
    }),
    invisible: new THREE.MeshBasicMaterial({ visible: false }),
    bark: solidMat(0x785035, { roughness: 0.86 }),
    woodEnd: texMat(woodEndTex, { roughness: 0.82 }),
    woodPlank: solidMat(0xc4905c, { roughness: 0.8 }),
    pineLeafA: solidMat(pHexA, { roughness: 0.82 }),
    pineLeafB: solidMat(pHexB, { roughness: 0.8 }),
    pineLeafDark: solidMat(pHexDark, { roughness: 0.85 }),
    stone: solidMat(0xa6a39b, { roughness: 0.82 }),
    stoneDark: solidMat(0x8c8982, { roughness: 0.84 }),
    flint: solidMat(0x5c6470, { roughness: 0.55 }),
    pyrite: solidMat(0xe5c158, { roughness: 0.3, metalness: 0.45 }),
    terracotta: solidMat(0xcc774e, { roughness: 0.78 }),
    thatch: solidMat(0xd9b96e, { roughness: 0.85 }),
    cordage: solidMat(0xe6ca7e, { roughness: 0.82 }),
    resin: solidMat(0xf0a830, {
      roughness: 0.25,
      emissive: new THREE.Color(0x5c3404),
      emissiveIntensity: 0.35,
    }),
    ember: solidMat(0xff9429, {
      roughness: 0.3,
      emissive: new THREE.Color(0xff6a00),
      emissiveIntensity: 0.85,
    }),
    malachite: solidMat(0x3eb886, {
      roughness: 0.45,
      emissive: new THREE.Color(0x0d422b),
      emissiveIntensity: 0.25,
    }),
    copper: solidMat(0xde824e, { roughness: 0.32, metalness: 0.45 }),
    bone: solidMat(0xf0e6d2, { roughness: 0.75 }),
    sandstone: solidMat(0xd8be92, { roughness: 0.84 }),
  };
}
