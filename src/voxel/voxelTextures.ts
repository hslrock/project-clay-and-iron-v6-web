import * as THREE from 'three';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvasTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, rng: () => number) => void,
  seed: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, mulberry32(seed));

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function hexShift(base: [number, number, number], delta: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(base[0] + delta)}, ${clamp(base[1] + delta)}, ${clamp(base[2] + delta)})`;
}

function drawNoisyFace(
  ctx: CanvasRenderingContext2D,
  rng: () => number,
  base: [number, number, number],
  spread: number,
  borderDarken = -14
): void {
  const S = ctx.canvas.width;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let d = (rng() - 0.5) * 2 * spread;
      if (x === 0 || y === 0 || x === S - 1 || y === S - 1) d += borderDarken;
      else if (x === 1 || y === 1) d += 6;
      ctx.fillStyle = hexShift(base, d);
      ctx.fillRect(x, y, 1, 1);
    }
  }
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

function stdMat(
  map: THREE.CanvasTexture,
  extra: THREE.MeshStandardMaterialParameters = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.92,
    metalness: 0.03,
    ...extra,
  });
}

export function createVoxelMaterialSet(season: string): VoxelMaterialSet {
  const isWinter = season === 'winter';
  const isAutumn = season === 'autumn';

  const gBaseA: [number, number, number] = isWinter
    ? [226, 235, 242]
    : isAutumn
      ? [184, 146, 74]
      : [132, 168, 82];
  const gBaseB: [number, number, number] = isWinter
    ? [214, 226, 236]
    : isAutumn
      ? [170, 132, 64]
      : [122, 156, 74];
  const dirtRgb: [number, number, number] = [138, 92, 60];
  const clayRgb: [number, number, number] = isWinter ? [146, 126, 108] : [168, 108, 68];

  const grassTopTexA = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, gBaseA, 11, -2);
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = hexShift(gBaseA, 16);
        ctx.fillRect(Math.floor(rng() * 16), Math.floor(rng() * 16), 1, 1);
      }
    },
    101
  );

  const grassTopTexB = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, gBaseB, 11, -2);
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = hexShift(gBaseB, -14);
        ctx.fillRect(Math.floor(rng() * 16), Math.floor(rng() * 16), 1, 1);
      }
    },
    102
  );

  // Grass overhang dripping onto earthy soil (iconic voxel look!)
  const grassSideTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, dirtRgb, 12, -5);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = hexShift([120, 114, 106], (rng() - 0.5) * 18);
        ctx.fillRect(1 + Math.floor(rng() * 13), 5 + Math.floor(rng() * 9), 2, 1);
      }
      for (let x = 0; x < 16; x++) {
        const drop = 3 + Math.floor(rng() * 3);
        for (let y = 0; y < drop; y++) {
          const shade = y === drop - 1 ? -16 : (rng() - 0.5) * 12;
          ctx.fillStyle = hexShift(gBaseA, shade);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    103
  );

  // Stratified earth cutaway variants (no repeating root tiling!)
  const dirtCutawayTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, [132, 86, 56], 13, -5);
      for (let y = 0; y < 16; y++) {
        if (y % 5 === 0) {
          ctx.fillStyle = 'rgba(55, 32, 18, 0.18)';
          ctx.fillRect(0, y, 16, 1);
        }
      }
      ctx.fillStyle = '#c4a47c';
      ctx.fillRect(4, 1, 1, 5);
      ctx.fillRect(5, 5, 1, 3);
      ctx.fillStyle = '#8b8e91';
      ctx.fillRect(10, 10, 2, 2);
    },
    104
  );

  const dirtCutawayTexB = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, [126, 82, 53], 14, -5);
      for (let y = 0; y < 16; y++) {
        if (y % 4 === 2) {
          ctx.fillStyle = 'rgba(55, 32, 18, 0.16)';
          ctx.fillRect(0, y, 16, 1);
        }
      }
      ctx.fillStyle = '#929598';
      ctx.fillRect(3, 8, 2, 1);
      ctx.fillRect(11, 5, 2, 2);
      ctx.fillRect(7, 12, 2, 1);
    },
    144
  );

  const dirtCutawayTexC = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, [136, 90, 60], 13, -5);
      ctx.fillStyle = '#bda078';
      ctx.fillRect(11, 2, 1, 4);
      ctx.fillRect(10, 6, 1, 2);
      ctx.fillStyle = '#7e8388';
      ctx.fillRect(4, 11, 2, 2);
    },
    145
  );

  // Stratified grey bedrock blocks with cracks
  const bedrockTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, [112, 118, 124], 14, -18);
      ctx.fillStyle = 'rgba(42, 46, 52, 0.45)';
      ctx.fillRect(0, 7, 16, 1);
      ctx.fillRect(8, 0, 1, 7);
      ctx.fillRect(4, 8, 1, 8);
      ctx.fillRect(12, 8, 1, 8);
    },
    105
  );

  const clayTopTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, clayRgb, 13, -12);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = hexShift(clayRgb, 22);
        ctx.fillRect(2 + Math.floor(rng() * 12), 2 + Math.floor(rng() * 12), 2, 1);
      }
    },
    106
  );

  const claySideTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, [142, 92, 58], 13, -14);
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = hexShift(clayRgb, (rng() - 0.5) * 12);
        ctx.fillRect(x, 0, 1, 3);
      }
    },
    107
  );

  const pathDirtTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, [166, 128, 86], 15, -10);
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = hexShift([194, 164, 124], (rng() - 0.5) * 16);
        ctx.fillRect(1 + Math.floor(rng() * 14), 1 + Math.floor(rng() * 14), 1, 1);
      }
    },
    108
  );

  const waterTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      const wRgb: [number, number, number] = isWinter ? [168, 206, 224] : [96, 158, 188];
      drawNoisyFace(ctx, rng, wRgb, 8, 0);
      ctx.fillStyle = isWinter ? 'rgba(245, 252, 255, 0.7)' : 'rgba(220, 244, 255, 0.52)';
      ctx.fillRect(2, 3, 5, 1);
      ctx.fillRect(9, 8, 4, 1);
      ctx.fillRect(4, 13, 6, 1);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.fillRect(3, 3, 2, 1);
      ctx.fillRect(10, 8, 2, 1);
    },
    109
  );

  const waterFoamTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, [215, 238, 248], 12, -6);
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.floor(rng() * 15), Math.floor(rng() * 15), 2, 1);
      }
    },
    110
  );

  const barkTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, [104, 68, 42], 12, -16);
      for (let x = 0; x < 16; x += 3) {
        ctx.fillStyle = 'rgba(42, 24, 12, 0.42)';
        ctx.fillRect(x, 0, 1, 16);
      }
    },
    111
  );

  const woodEndTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, [186, 146, 98], 10, -24);
      ctx.strokeStyle = '#6e4729';
      ctx.lineWidth = 1;
      ctx.strokeRect(2.5, 2.5, 11, 11);
      ctx.strokeRect(5.5, 5.5, 5, 5);
    },
    112
  );

  const woodPlankTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, [154, 108, 66], 12, -14);
      ctx.fillStyle = 'rgba(54, 32, 16, 0.5)';
      ctx.fillRect(0, 4, 16, 1);
      ctx.fillRect(0, 10, 16, 1);
      ctx.fillStyle = 'rgba(220, 180, 130, 0.25)';
      ctx.fillRect(0, 5, 16, 1);
      ctx.fillRect(0, 11, 16, 1);
    },
    113
  );

  const pRgbA: [number, number, number] = isWinter
    ? [84, 116, 78]
    : isAutumn
      ? [196, 132, 54]
      : [86, 134, 64];
  const pRgbB: [number, number, number] = isWinter
    ? [228, 238, 246]
    : isAutumn
      ? [214, 158, 64]
      : [104, 152, 74];
  const pRgbDark: [number, number, number] = isAutumn ? [146, 88, 38] : [62, 100, 48];

  const pineLeafTexA = makeCanvasTex(16, (ctx, rng) => drawNoisyFace(ctx, rng, pRgbA, 18, -16), 114);
  const pineLeafTexB = makeCanvasTex(16, (ctx, rng) => drawNoisyFace(ctx, rng, pRgbB, 16, -14), 115);
  const pineLeafDarkTex = makeCanvasTex(16, (ctx, rng) => drawNoisyFace(ctx, rng, pRgbDark, 14, -18), 116);

  const stoneTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, [136, 142, 148], 16, -18);
      ctx.fillStyle = 'rgba(220, 226, 232, 0.28)';
      ctx.fillRect(1, 1, 14, 1);
      ctx.fillStyle = 'rgba(40, 44, 50, 0.35)';
      ctx.fillRect(4, 6, 5, 1);
      ctx.fillRect(10, 11, 4, 1);
    },
    117
  );

  const stoneDarkTex = makeCanvasTex(16, (ctx, rng) => drawNoisyFace(ctx, rng, [92, 98, 106], 16, -18), 118);
  const flintTex = makeCanvasTex(16, (ctx, rng) => drawNoisyFace(ctx, rng, [76, 82, 92], 14, -16), 119);
  const pyriteTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, [208, 174, 72], 22, -18);
      ctx.fillStyle = '#fff3b8';
      ctx.fillRect(3, 3, 3, 3);
      ctx.fillRect(10, 8, 2, 2);
    },
    120
  );

  const terracottaTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, [196, 122, 76], 14, -16);
      ctx.fillStyle = 'rgba(84, 42, 22, 0.32)';
      ctx.fillRect(0, 5, 16, 1);
      ctx.fillRect(0, 11, 16, 1);
    },
    121
  );

  const thatchTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, [168, 142, 86], 18, -14);
      for (let x = 0; x < 16; x += 2) {
        ctx.fillStyle = 'rgba(92, 70, 34, 0.35)';
        ctx.fillRect(x, 0, 1, 16);
      }
    },
    122
  );

  const cordageTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, [212, 182, 112], 14, -14);
      ctx.fillStyle = 'rgba(116, 88, 38, 0.55)';
      for (let i = -8; i < 16; i += 4) {
        for (let k = 0; k < 16; k++) {
          ctx.fillRect(i + k, k, 1, 1);
        }
      }
    },
    123
  );

  const resinTex = makeCanvasTex(16, (ctx, rng) => drawNoisyFace(ctx, rng, [232, 162, 42], 18, -12), 124);
  const emberTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, [252, 126, 26], 30, -20);
      ctx.fillStyle = '#fff08a';
      ctx.fillRect(4, 4, 4, 4);
      ctx.fillRect(10, 9, 3, 3);
    },
    125
  );

  const malachiteTex = makeCanvasTex(
    16,
    (ctx, rng) => {
      drawNoisyFace(ctx, rng, [44, 158, 112], 24, -16);
      ctx.fillStyle = '#7bf0bd';
      ctx.fillRect(3, 4, 3, 2);
      ctx.fillRect(9, 10, 3, 2);
    },
    126
  );

  const copperTex = makeCanvasTex(16, (ctx, rng) => drawNoisyFace(ctx, rng, [216, 118, 66], 18, -14), 127);
  const boneTex = makeCanvasTex(16, (ctx, rng) => drawNoisyFace(ctx, rng, [224, 212, 188], 10, -12), 128);
  const sandstoneTex = makeCanvasTex(16, (ctx, rng) => drawNoisyFace(ctx, rng, [202, 174, 126], 14, -14), 129);

  const grassTopA = stdMat(grassTopTexA);
  const grassTopB = stdMat(grassTopTexB);
  const grassSide = stdMat(grassSideTex);
  const dirtCutaway = stdMat(dirtCutawayTex);
  const dirtCutawayVariants = [dirtCutaway, stdMat(dirtCutawayTexB), stdMat(dirtCutawayTexC)];
  const clayBankTop = stdMat(clayTopTex, { roughness: 0.78 });
  const clayBankSide = stdMat(claySideTex);

  // BoxGeometry material order: [+x, -x, +y, -y, +z, -z]
  const grassBlockMatsA = [grassSide, grassSide, grassTopA, dirtCutaway, grassSide, grassSide];
  const grassBlockMatsB = [grassSide, grassSide, grassTopB, dirtCutaway, grassSide, grassSide];
  const clayBlockMats = [clayBankSide, clayBankSide, clayBankTop, dirtCutaway, clayBankSide, clayBankSide];

  return {
    grassTopA,
    grassTopB,
    grassSide,
    grassBlockMatsA,
    grassBlockMatsB,
    dirtCutaway,
    dirtCutawayVariants,
    bedrockCutaway: stdMat(bedrockTex),
    clayBankTop,
    clayBankSide,
    clayBlockMats,
    pathDirt: stdMat(pathDirtTex),
    water: stdMat(waterTex, { transparent: true, opacity: isWinter ? 0.88 : 0.74, roughness: 0.25, metalness: 0.08 }),
    waterFoam: stdMat(waterFoamTex, { transparent: true, opacity: 0.85, roughness: 0.4 }),
    bark: stdMat(barkTex),
    woodEnd: stdMat(woodEndTex),
    woodPlank: stdMat(woodPlankTex),
    pineLeafA: stdMat(pineLeafTexA),
    pineLeafB: stdMat(pineLeafTexB),
    pineLeafDark: stdMat(pineLeafDarkTex),
    stone: stdMat(stoneTex),
    stoneDark: stdMat(stoneDarkTex),
    flint: stdMat(flintTex, { roughness: 0.65 }),
    pyrite: stdMat(pyriteTex, { roughness: 0.35, metalness: 0.45 }),
    terracotta: stdMat(terracottaTex),
    thatch: stdMat(thatchTex),
    cordage: stdMat(cordageTex),
    resin: stdMat(resinTex, { roughness: 0.3, emissive: new THREE.Color(0x522e06), emissiveIntensity: 0.45 }),
    ember: stdMat(emberTex, { emissive: new THREE.Color(0xff5e00), emissiveIntensity: 0.95 }),
    malachite: stdMat(malachiteTex, { roughness: 0.55, emissive: new THREE.Color(0x0c4a30), emissiveIntensity: 0.35 }),
    copper: stdMat(copperTex, { roughness: 0.38, metalness: 0.48 }),
    bone: stdMat(boneTex),
    sandstone: stdMat(sandstoneTex),
  };
}
