import * as THREE from 'three';
import { VoxelMaterialSet } from './voxelTextures';
import { StationType } from '../data/buildings';
import { GameState } from '../state/gameState';

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

function box(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material | THREE.Material[],
  x = 0,
  y = 0,
  z = 0
): THREE.Mesh {
  const m = new THREE.Mesh(UNIT_BOX, mat);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Organic handcrafted micro-voxel conifer tree built from 35+ stepped sub-voxels */
export function buildMicroVoxelPineTree(mats: VoxelMaterialSet, scale: number, seed: number): THREE.Group {
  const g = new THREE.Group();
  const s = 0.22; // micro-voxel unit

  // Flared root trunk with wood bark texture
  g.add(box(s * 2.2, s * 1.4, s * 2.2, mats.bark, 0, s * 0.7, 0));
  g.add(box(s * 1.6, s * 4.2, s * 1.6, mats.bark, 0, s * 2.4, 0));
  g.add(box(s * 1.0, s * 0.8, s * 1.0, mats.bark, s * 1.0, s * 0.4, 0));
  g.add(box(s * 1.0, s * 0.8, s * 1.0, mats.bark, -s * 0.9, s * 0.4, s * 0.6));

  // Multi-layered stepped irregular bough canopy (authentic MagicaVoxel conifer silhouette)
  const layers: Array<{ y: number; r: number; h: number }> = [
    { y: 3.6, r: 3, h: 1.3 },
    { y: 4.8, r: 2.5, h: 1.2 },
    { y: 6.0, r: 2, h: 1.2 },
    { y: 7.2, r: 1.6, h: 1.1 },
    { y: 8.3, r: 1.1, h: 1.1 },
    { y: 9.4, r: 0.6, h: 1.0 },
  ];

  layers.forEach((layer, li) => {
    const rad = Math.ceil(layer.r);
    for (let dx = -rad; dx <= rad; dx++) {
      for (let dz = -rad; dz <= rad; dz++) {
        const dist = Math.hypot(dx, dz);
        const jitter = Math.sin(dx * 3.1 + dz * 5.7 + seed + li) * 0.35;
        if (dist > layer.r + jitter) continue;
        // Skip extreme corners for organic clustered look
        if (Math.abs(dx) === rad && Math.abs(dz) === rad && rad >= 2) continue;

        const isTop = li >= layers.length - 2 || (dx + dz + li) % 3 === 0;
        const isDeep = dist < layer.r - 1.1;
        const mat = isDeep ? mats.pineLeafDark : isTop ? mats.pineLeafB : mats.pineLeafA;
        const voxH = s * (layer.h + ((dx * 7 + dz * 11 + seed) % 2 === 0 ? 0.25 : 0));
        g.add(box(s * 1.04, voxH, s * 1.04, mat, dx * s, layer.y * s, dz * s));
      }
    }
  });

  // Crisp spire tip
  g.add(box(s * 0.9, s * 1.4, s * 0.9, mats.pineLeafB, 0, 10.4 * s, 0));

  g.scale.setScalar(scale);
  return g;
}

/** Sculpted micro-voxel flint & iron pyrite quarry outcrop */
export function buildMicroVoxelFlintBoulder(mats: VoxelMaterialSet): THREE.Group {
  const g = new THREE.Group();
  const s = 0.2;
  const blocks: Array<[number, number, number, number, number, number, THREE.Material]> = [
    // Layered chert boulder core
    [0, 1.5, 0, 4.6, 3.0, 4.2, mats.stone],
    [-1.4, 2.5, -0.8, 2.4, 2.6, 2.6, mats.stoneDark],
    [1.2, 2.8, 0.5, 2.6, 2.8, 2.4, mats.stone],
    [0.2, 3.8, -0.2, 2.8, 1.8, 2.5, mats.stone],
    [-0.5, 4.5, 0.1, 1.6, 1.1, 1.5, mats.flint],
    // Sharp exposed dark flint vein & glinting golden iron pyrite cubes!
    [2.1, 1.8, 1.3, 0.9, 1.1, 0.9, mats.flint],
    [2.4, 1.3, 1.6, 0.55, 0.55, 0.55, mats.pyrite],
    [1.7, 2.2, 1.8, 0.5, 0.5, 0.5, mats.pyrite],
    [-2.1, 0.6, 1.4, 1.0, 1.0, 0.9, mats.stoneDark],
    [0.9, 0.4, 2.4, 0.8, 0.6, 0.7, mats.flint],
    [-1.5, 0.35, 2.5, 0.65, 0.5, 0.65, mats.stone],
  ];
  for (const [x, y, z, w, h, d, mat] of blocks) {
    g.add(box(w * s, h * s, d * s, mat, x * s, y * s, z * s));
  }
  return g;
}

/** Micro-voxel wild berry bush with clustered foliage & red berries */
export function buildMicroVoxelBerryBush(mats: VoxelMaterialSet): THREE.Group {
  const g = new THREE.Group();
  const s = 0.16;
  const leafCoords: Array<[number, number, number, number]> = [
    [0, 1.5, 0, 3.6],
    [-1.2, 1.2, 0.8, 2.2],
    [1.2, 1.3, -0.7, 2.3],
    [0.6, 2.6, 0.4, 2.2],
    [-0.7, 2.4, -0.6, 2.0],
  ];
  for (const [x, y, z, sz] of leafCoords) {
    g.add(box(sz * s, sz * 0.78 * s, sz * s, (x + z) > 0 ? mats.pineLeafB : mats.pineLeafA, x * s, y * s, z * s));
  }
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xd13838, roughness: 0.45 });
  const berries: Array<[number, number, number]> = [
    [1.9, 1.7, 0.6],
    [-1.8, 1.5, 1.2],
    [0.7, 3.2, 0.9],
    [-0.6, 2.1, 1.8],
    [1.4, 2.2, -1.6],
    [0.1, 1.4, 2.1],
  ];
  for (const [bx, by, bz] of berries) {
    g.add(box(0.11, 0.11, 0.11, berryMat, bx * s, by * s, bz * s));
  }
  return g;
}

/** Rich multi-voxel Pioneer figurine with sculpted hair, tunic, belt, boots, and evolving gear */
export function buildMicroVoxelPioneer(
  stage: 0 | 1 | 2 | 3,
  winter: boolean,
  mats: VoxelMaterialSet
): {
  root: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
} {
  const root = new THREE.Group();

  const skin = new THREE.MeshStandardMaterial({ color: 0xeab98e, roughness: 0.85 });
  const skinShade = new THREE.MeshStandardMaterial({ color: 0xd69f74, roughness: 0.85 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x4f3420, roughness: 0.9 });
  const eye = new THREE.MeshStandardMaterial({ color: 0x1d1714, roughness: 0.5 });
  const tunicHex = winter ? 0x6b5440 : stage === 0 ? 0xbfa37e : stage === 1 ? 0x8e5e38 : stage === 2 ? 0x9c6434 : 0x523929;
  const tunic = new THREE.MeshStandardMaterial({ color: tunicHex, roughness: 0.92 });
  const belt = new THREE.MeshStandardMaterial({ color: 0x4a2f1c, roughness: 0.88 });
  const boot = new THREE.MeshStandardMaterial({ color: stage >= 1 ? 0x523722 : 0xd6a076, roughness: 0.9 });

  // Ground contact shadow disc
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x14171a, transparent: true, opacity: 0.28, depthWrite: false });
  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.36, 16), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  root.add(shadowDisc);

  // Legs with boots
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.11, 0.34, 0);
  leftLeg.add(box(0.16, 0.22, 0.17, tunic, 0, -0.1, 0));
  leftLeg.add(box(0.17, 0.14, 0.2, boot, 0, -0.26, 0.02));

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.11, 0.34, 0);
  rightLeg.add(box(0.16, 0.22, 0.17, tunic, 0, -0.1, 0));
  rightLeg.add(box(0.17, 0.14, 0.2, boot, 0, -0.26, 0.02));

  // Torso + belt + collar
  const torso = new THREE.Group();
  torso.add(box(0.42, 0.42, 0.26, tunic, 0, 0.54, 0));
  torso.add(box(0.44, 0.08, 0.28, belt, 0, 0.38, 0));
  torso.add(box(0.1, 0.08, 0.04, mats.copper, 0, 0.38, 0.14)); // buckle / clasp
  if (stage === 0) {
    torso.add(box(0.16, 0.1, 0.27, skin, 0.13, 0.7, 0)); // asymmetrical primitive rag shoulder
  }

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.28, 0.68, 0);
  leftArm.add(box(0.13, 0.18, 0.14, stage >= 1 ? tunic : skin, 0, -0.09, 0));
  leftArm.add(box(0.12, 0.16, 0.13, skin, 0, -0.24, 0));

  const rightArm = new THREE.Group();
  rightArm.position.set(0.28, 0.68, 0);
  rightArm.add(box(0.13, 0.18, 0.14, stage >= 1 ? tunic : skin, 0, -0.09, 0));
  rightArm.add(box(0.12, 0.16, 0.13, skin, 0, -0.24, 0));

  // Detailed micro-voxel Head
  const head = new THREE.Group();
  head.position.set(0, 0.96, 0);
  head.add(box(0.46, 0.44, 0.44, skin, 0, 0, 0));
  head.add(box(0.08, 0.06, 0.04, skinShade, 0, -0.04, 0.22)); // tiny nose voxel
  head.add(box(0.06, 0.09, 0.03, eye, -0.1, 0.01, 0.22));
  head.add(box(0.06, 0.09, 0.03, eye, 0.1, 0.01, 0.22));
  // Layered sculpted hair bangs + back + sideburns
  head.add(box(0.5, 0.16, 0.48, hair, 0, 0.19, -0.01));
  head.add(box(0.5, 0.34, 0.14, hair, 0, 0.02, -0.19));
  head.add(box(0.08, 0.22, 0.2, hair, -0.22, 0.06, -0.06));
  head.add(box(0.08, 0.22, 0.2, hair, 0.22, 0.06, -0.06));
  head.add(box(0.12, 0.08, 0.06, hair, -0.14, 0.13, 0.22));
  head.add(box(0.14, 0.07, 0.06, hair, 0.08, 0.14, 0.22));

  // Stage-specific visual evolution
  if (stage >= 1) {
    // Diagonal fiber strap & flint scraper on belt
    torso.add(box(0.45, 0.06, 0.29, mats.cordage, 0, 0.56, 0));
    torso.add(box(0.07, 0.16, 0.07, mats.flint, -0.22, 0.34, 0.13));
  }
  if (stage >= 2 && !winter) {
    // Detailed stepped woven straw hat!
    head.add(box(0.84, 0.07, 0.84, mats.cordage, 0, 0.25, 0));
    head.add(box(0.56, 0.14, 0.56, mats.thatch, 0, 0.35, 0));
    head.add(box(0.42, 0.08, 0.42, mats.cordage, 0, 0.44, 0));
    // Woven reed back basket
    torso.add(box(0.36, 0.38, 0.22, mats.cordage, 0, 0.56, -0.22));
    torso.add(box(0.3, 0.06, 0.16, mats.thatch, 0, 0.76, -0.22));
  }
  if (winter) {
    const fur = new THREE.MeshStandardMaterial({ color: 0xd6ccb8, roughness: 0.95 });
    head.add(box(0.56, 0.5, 0.5, fur, 0, 0.03, -0.04));
    torso.add(box(0.48, 0.12, 0.32, fur, 0, 0.72, 0));
  }
  if (stage === 3) {
    // Blacksmith leather apron + copper pendant + held copper axe!
    torso.add(box(0.36, 0.46, 0.05, belt, 0, 0.46, 0.14));
    torso.add(box(0.08, 0.08, 0.04, mats.copper, 0, 0.64, 0.16));
    rightArm.add(box(0.06, 0.48, 0.06, mats.bark, 0.02, -0.26, 0.16));
    rightArm.add(box(0.07, 0.18, 0.24, mats.copper, 0.02, -0.1, 0.26));
  }

  root.add(leftLeg, rightLeg, torso, leftArm, rightArm, head);
  return { root, leftLeg, rightLeg, leftArm, rightArm };
}

/** High-detail MagicaVoxel-style placed stations (matching image_2.png detail density!) */
export function buildMicroVoxelStation(type: StationType, state: GameState, mats: VoxelMaterialSet): THREE.Group {
  const g = new THREE.Group();

  if (type === 'workbench') {
    // Heavy plank workbench with cross braces
    g.add(box(1.18, 0.14, 0.88, mats.woodPlank, 0, 0.62, 0));
    g.add(box(1.06, 0.08, 0.08, mats.bark, 0, 0.22, 0.32));
    g.add(box(1.06, 0.08, 0.08, mats.bark, 0, 0.22, -0.32));
    for (const lx of [-0.46, 0.46]) {
      for (const lz of [-0.32, 0.32]) {
        g.add(box(0.14, 0.58, 0.14, mats.bark, lx, 0.29, lz));
      }
    }
    // 5x5 mini flint nodule grid right on the center of the bench!
    for (let ix = -1; ix <= 1; ix++) {
      for (let iz = -1; iz <= 1; iz++) {
        g.add(box(0.12, 0.11, 0.12, (ix + iz) % 2 === 0 ? mats.flint : mats.stoneDark, ix * 0.13, 0.74, iz * 0.13));
      }
    }
    // Sculpted bone antler hammer beside it
    g.add(box(0.32, 0.07, 0.07, mats.bone, -0.38, 0.73, 0.12));
    g.add(box(0.1, 0.12, 0.2, mats.bone, -0.48, 0.74, 0.08));
    // Coiled golden rope + wooden bowl of glowing amber pine resin!
    g.add(box(0.24, 0.09, 0.24, mats.cordage, 0.36, 0.73, -0.2));
    g.add(box(0.22, 0.12, 0.22, mats.woodPlank, 0.38, 0.74, 0.18));
    g.add(box(0.16, 0.06, 0.16, mats.resin, 0.38, 0.8, 0.18));
  } else if (type === 'retting_pool') {
    // Directly modeled after image_2.png: stone-bordered water basin + soaking bark bundles + side slab with twisted cordage!
    const stoneSize = 0.24;
    for (let i = -2; i <= 2; i++) {
      g.add(box(stoneSize, 0.24, stoneSize, i % 2 === 0 ? mats.stone : mats.stoneDark, i * stoneSize, 0.12, -0.48));
      g.add(box(stoneSize, 0.24, stoneSize, i % 2 === 0 ? mats.stoneDark : mats.stone, i * stoneSize, 0.12, 0.48));
    }
    for (let j = -1; j <= 1; j++) {
      g.add(box(stoneSize, 0.24, stoneSize, mats.stone, -0.48, 0.12, j * stoneSize));
      g.add(box(stoneSize, 0.24, stoneSize, mats.stoneDark, 0.48, 0.12, j * stoneSize));
    }
    // Translucent retting water + soaking bark bundles
    g.add(box(0.76, 0.14, 0.76, mats.water, 0, 0.11, 0));
    g.add(box(0.58, 0.14, 0.18, mats.thatch, 0, 0.18, -0.14));
    g.add(box(0.58, 0.14, 0.18, mats.thatch, 0, 0.18, 0.14));
    g.add(box(0.08, 0.16, 0.22, mats.cordage, 0, 0.19, -0.14));
    g.add(box(0.08, 0.16, 0.22, mats.cordage, 0, 0.19, 0.14));
    // Side flat stone work slab with coiled golden ssZ rope
    g.add(box(0.46, 0.16, 0.46, mats.stone, 0.72, 0.08, 0.18));
    g.add(box(0.32, 0.08, 0.1, mats.cordage, 0.72, 0.2, 0.18));
    g.add(box(0.14, 0.06, 0.1, mats.flint, 0.64, 0.19, 0.34));
  } else if (type === 'hearth') {
    // Detailed 8-stone cobble ring + charred logs + glowing ember core
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.add(box(0.24, 0.18 + (i % 2) * 0.05, 0.22, i % 2 === 0 ? mats.stone : mats.stoneDark, Math.cos(a) * 0.42, 0.1, Math.sin(a) * 0.42));
    }
    const log1 = box(0.62, 0.12, 0.12, mats.bark, 0, 0.12, 0);
    log1.rotation.y = 0.55;
    const log2 = box(0.62, 0.12, 0.12, mats.bark, 0, 0.16, 0);
    log2.rotation.y = -0.65;
    const log3 = box(0.54, 0.11, 0.11, mats.bark, 0.04, 0.2, 0.04);
    log3.rotation.y = 1.4;
    g.add(log1, log2, log3);
    if (state.hearthLit) {
      g.add(box(0.34, 0.14, 0.34, mats.ember, 0, 0.14, 0));
      g.add(box(0.22, 0.26, 0.22, mats.ember, 0, 0.28, 0));
      g.add(box(0.14, 0.18, 0.14, mats.resin, 0.04, 0.42, -0.02));
    }
  } else if (type === 'pit_house') {
    // Authentic semi-subterranean log cabin + interlocking log ends + mossy turf roof + stone chimney!
    g.add(box(1.56, 0.78, 1.42, mats.bark, 0, 0.39, 0));
    // Interlocking protruding log ends at corners
    for (const y of [0.18, 0.38, 0.58]) {
      g.add(box(1.74, 0.15, 0.15, mats.woodEnd, 0, y, 0.66));
      g.add(box(1.74, 0.15, 0.15, mats.woodEnd, 0, y, -0.66));
    }
    // Recessed wooden plank door + lintel
    g.add(box(0.46, 0.56, 0.12, mats.woodPlank, 0, 0.28, 0.7));
    g.add(box(0.58, 0.1, 0.18, mats.bark, 0, 0.6, 0.72));
    // Stepped turf-and-thatch sloped roof
    g.add(box(1.78, 0.24, 1.66, mats.grassBlockMatsA, 0, 0.88, 0));
    g.add(box(1.36, 0.24, 1.36, mats.grassBlockMatsB, 0, 1.12, 0));
    g.add(box(0.84, 0.2, 1.16, mats.grassBlockMatsA, 0, 1.32, 0));
    // Stone chimney
    g.add(box(0.36, 0.76, 0.36, mats.stone, -0.48, 1.48, -0.26));
    g.add(box(0.42, 0.12, 0.42, mats.stoneDark, -0.48, 1.88, -0.26));
    // Stacked firewood pile by entrance
    g.add(box(0.38, 0.12, 0.12, mats.woodEnd, 0.94, 0.08, 0.38));
    g.add(box(0.38, 0.12, 0.12, mats.woodEnd, 0.94, 0.08, 0.52));
    g.add(box(0.38, 0.12, 0.12, mats.woodEnd, 0.94, 0.2, 0.45));
  } else if (type === 'pit_kiln') {
    // Stepped terracotta dome pit kiln with glowing charcoal firebox & visible clay pots!
    g.add(box(1.22, 0.34, 1.22, mats.terracotta, 0, 0.17, 0));
    g.add(box(1.0, 0.34, 1.0, mats.terracotta, 0, 0.51, 0));
    g.add(box(0.72, 0.3, 0.72, mats.terracotta, 0, 0.83, 0));
    g.add(box(0.44, 0.22, 0.44, mats.terracotta, 0, 1.08, 0));
    // Stone firebox arch + glowing embers
    g.add(box(0.56, 0.4, 0.16, mats.stone, 0, 0.22, 0.6));
    g.add(box(0.34, 0.26, 0.18, mats.ember, 0, 0.16, 0.61));
    // Dried pots sitting beside kiln
    g.add(box(0.24, 0.28, 0.24, mats.terracotta, 0.78, 0.14, 0.32));
    g.add(box(0.18, 0.22, 0.18, mats.terracotta, 0.74, 0.11, -0.05));
  } else if (type === 'root_cellar') {
    // Mounded earth cellar + wooden plank trapdoor + terracotta jars
    g.add(box(1.24, 0.26, 1.24, mats.grassBlockMatsB, 0, 0.13, 0));
    g.add(box(0.84, 0.14, 0.84, mats.woodPlank, 0, 0.32, 0));
    g.add(box(0.22, 0.08, 0.08, mats.stoneDark, 0.22, 0.42, 0));
    g.add(box(0.22, 0.26, 0.22, mats.terracotta, -0.68, 0.13, 0.42));
  } else if (type === 'copper_furnace') {
    // Stone tuyere furnace + green malachite ore + pleated bellows + bivalve clay mold!
    g.add(box(0.96, 0.86, 0.96, mats.stone, 0, 0.43, 0));
    g.add(box(0.64, 0.18, 0.64, mats.ember, 0, 0.88, 0));
    // Green malachite & charcoal chunks glowing on top
    g.add(box(0.2, 0.2, 0.2, mats.malachite, -0.14, 1.0, -0.1));
    g.add(box(0.18, 0.18, 0.18, mats.malachite, 0.16, 1.0, 0.12));
    g.add(box(0.18, 0.18, 0.18, mats.flint, 0.12, 0.98, -0.16));
    // Ceramic tuyere pipe + leather bellows
    g.add(box(0.32, 0.14, 0.14, mats.terracotta, -0.62, 0.26, 0));
    g.add(box(0.46, 0.28, 0.34, mats.bark, -0.96, 0.26, 0));
    // Clay bivalve axe mold catching molten copper
    g.add(box(0.46, 0.14, 0.34, mats.terracotta, 0.68, 0.08, 0.22));
    g.add(box(0.26, 0.06, 0.14, mats.ember, 0.68, 0.16, 0.22));
    // Stone anvil + copper bar
    g.add(box(0.46, 0.32, 0.32, mats.stoneDark, 0.12, 0.16, 0.78));
    g.add(box(0.26, 0.08, 0.12, mats.copper, 0.12, 0.36, 0.78));
  }

  return g;
}
