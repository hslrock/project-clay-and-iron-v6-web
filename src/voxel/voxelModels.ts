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

/** Clean, cute, symmetric stepped voxel conifer tree (zero messy jitter). */
export function buildMicroVoxelPineTree(mats: VoxelMaterialSet, scale: number, _seed: number): THREE.Group {
  const g = new THREE.Group();
  const s = 0.24;

  // Clean smooth trunk
  g.add(box(s * 1.5, s * 3.6, s * 1.5, mats.bark, 0, s * 1.8, 0));

  // Tier 1: neat 5x5 grid skipping the 4 outer corners and |dx|+|dz| > 3
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
      if (Math.abs(dx) + Math.abs(dz) > 3) continue;
      const isOuter = Math.abs(dx) === 2 || Math.abs(dz) === 2;
      const mat = isOuter ? mats.pineLeafA : mats.pineLeafB;
      g.add(box(s, s * 1.35, s, mat, dx * s, s * 2.8, dz * s));
    }
  }

  // Tier 2: neat 3x3 solid block + 4 cardinal '+' tips
  g.add(box(s * 3.0, s * 1.3, s * 3.0, mats.pineLeafA, 0, s * 4.1, 0));
  g.add(box(s * 0.85, s * 1.25, s * 0.9, mats.pineLeafB, s * 1.85, s * 4.05, 0));
  g.add(box(s * 0.85, s * 1.25, s * 0.9, mats.pineLeafB, -s * 1.85, s * 4.05, 0));
  g.add(box(s * 0.9, s * 1.25, s * 0.85, mats.pineLeafB, 0, s * 4.05, s * 1.85));
  g.add(box(s * 0.9, s * 1.25, s * 0.85, mats.pineLeafB, 0, s * 4.05, -s * 1.85));

  // Tier 3: neat 3x3 core + '+' cross accent
  g.add(box(s * 2.0, s * 1.25, s * 2.0, mats.pineLeafB, 0, s * 5.3, 0));
  g.add(box(s * 3.0, s * 0.95, s * 1.0, mats.pineLeafB, 0, s * 5.2, 0));
  g.add(box(s * 1.0, s * 0.95, s * 3.0, mats.pineLeafB, 0, s * 5.2, 0));

  // Tier 4: clean apex spire
  g.add(box(s * 1.0, s * 1.25, s * 1.0, mats.pineLeafB, 0, s * 6.4, 0));
  g.add(box(s * 0.75, s * 1.3, s * 0.75, mats.pineLeafB, 0, s * 7.5, 0));

  g.scale.setScalar(scale);
  return g;
}

/** Clean rounded stepped flint & pyrite stone cluster with tidy smooth pebbles. */
export function buildMicroVoxelFlintBoulder(mats: VoxelMaterialSet): THREE.Group {
  const g = new THREE.Group();
  const s = 0.22;
  const blocks: Array<[number, number, number, number, number, number, THREE.Material]> = [
    [0, 1.2, 0, 4.4, 2.4, 4.0, mats.stone],
    [0, 2.6, -0.1, 3.3, 1.4, 3.1, mats.stone],
    [0, 3.55, -0.1, 2.0, 0.9, 1.9, mats.stoneDark],
    [-1.15, 2.1, 0.55, 2.1, 1.8, 2.0, mats.stoneDark],
    [1.3, 1.9, 0.4, 1.8, 1.6, 1.9, mats.stone],
    // Neat exposed flint facet & glinting golden pyrite cubes
    [1.95, 1.35, 1.15, 0.95, 1.0, 0.95, mats.flint],
    [2.15, 0.95, 1.5, 0.52, 0.52, 0.52, mats.pyrite],
    [1.65, 1.8, 1.55, 0.46, 0.46, 0.46, mats.pyrite],
    // Two tidy small smooth pebbles resting nearby
    [-2.25, 0.35, 1.5, 0.78, 0.55, 0.72, mats.stone],
    [1.1, 0.28, 2.35, 0.62, 0.44, 0.58, mats.stoneDark],
  ];
  for (const [x, y, z, w, h, d, mat] of blocks) {
    g.add(box(w * s, h * s, d * s, mat, x * s, y * s, z * s));
  }
  return g;
}

/** Plump symmetric rounded voxel berry bush studded with coral-red berries. */
export function buildMicroVoxelBerryBush(mats: VoxelMaterialSet): THREE.Group {
  const g = new THREE.Group();
  g.add(box(0.72, 0.56, 0.72, mats.pineLeafA, 0, 0.28, 0));
  g.add(box(0.54, 0.16, 0.54, mats.pineLeafB, 0, 0.62, 0));
  g.add(box(0.54, 0.4, 0.78, mats.pineLeafA, 0, 0.26, 0));
  g.add(box(0.78, 0.4, 0.54, mats.pineLeafA, 0, 0.26, 0));

  const berryMat = new THREE.MeshStandardMaterial({ color: 0xe24a4a, roughness: 0.4 });
  const berries: Array<[number, number, number]> = [
    [0.37, 0.34, 0.12],
    [-0.37, 0.28, 0.15],
    [0.14, 0.66, 0.16],
    [-0.12, 0.4, 0.38],
    [0.18, 0.22, 0.38],
    [0.16, 0.42, -0.37],
    [-0.18, 0.24, -0.37],
  ];
  for (const [bx, by, bz] of berries) {
    g.add(box(0.11, 0.11, 0.11, berryMat, bx, by, bz));
  }
  return g;
}

/** Cute chibi-proportioned smooth voxel Pioneer figurine evolving across Stages 0-3. */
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

  const skin = new THREE.MeshStandardMaterial({ color: 0xf3c59b, roughness: 0.78 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x5c3d26, roughness: 0.85 });
  const eye = new THREE.MeshStandardMaterial({ color: 0x241b17, roughness: 0.45 });
  const sleeve = new THREE.MeshStandardMaterial({ color: 0xe8dec8, roughness: 0.82 });
  const tunicHex = winter ? 0x6e5844 : stage === 0 ? 0xbfa47e : stage === 1 ? 0x9c6a42 : stage === 2 ? 0x8f6239 : 0x5c402e;
  const tunic = new THREE.MeshStandardMaterial({ color: tunicHex, roughness: 0.85 });
  const belt = new THREE.MeshStandardMaterial({ color: 0x4d3320, roughness: 0.84 });
  const boot = new THREE.MeshStandardMaterial({ color: stage >= 1 ? 0x543822 : 0xdba87e, roughness: 0.86 });

  // Soft subtle ground contact shadow disc
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x2a2620, transparent: true, opacity: 0.16, depthWrite: false });
  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.38, 16), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  root.add(shadowDisc);

  // Cute stubby legs with neat boots
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.11, 0.3, 0);
  leftLeg.add(box(0.16, 0.18, 0.17, tunic, 0, -0.09, 0));
  leftLeg.add(box(0.18, 0.13, 0.21, boot, 0, -0.23, 0.02));

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.11, 0.3, 0);
  rightLeg.add(box(0.16, 0.18, 0.17, tunic, 0, -0.09, 0));
  rightLeg.add(box(0.18, 0.13, 0.21, boot, 0, -0.23, 0.02));

  // Clean smooth torso + leather belt + copper buckle
  const torso = new THREE.Group();
  torso.add(box(0.42, 0.4, 0.28, tunic, 0, 0.5, 0));
  torso.add(box(0.44, 0.08, 0.3, belt, 0, 0.36, 0));
  torso.add(box(0.1, 0.08, 0.04, mats.copper, 0, 0.36, 0.15));
  if (stage >= 1 || winter) {
    // Neat cream shirt collar trim
    torso.add(box(0.28, 0.07, 0.29, sleeve, 0, 0.7, 0));
  } else {
    torso.add(box(0.16, 0.08, 0.29, skin, 0.12, 0.67, 0));
  }

  // Arms with crisp cream rolled sleeves
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.28, 0.63, 0);
  leftArm.add(box(0.14, 0.16, 0.16, stage >= 1 || winter ? sleeve : skin, 0, -0.08, 0));
  leftArm.add(box(0.13, 0.14, 0.14, skin, 0, -0.22, 0));

  const rightArm = new THREE.Group();
  rightArm.position.set(0.28, 0.63, 0);
  rightArm.add(box(0.14, 0.16, 0.16, stage >= 1 || winter ? sleeve : skin, 0, -0.08, 0));
  rightArm.add(box(0.13, 0.14, 0.14, skin, 0, -0.22, 0));

  // Cute larger chibi head (clean flat face, no protruding nose cube, crisp vertical eyes)
  const head = new THREE.Group();
  head.position.set(0, 0.98, 0);
  head.add(box(0.54, 0.48, 0.48, skin, 0, 0, 0));
  head.add(box(0.065, 0.11, 0.03, eye, -0.11, -0.01, 0.24));
  head.add(box(0.065, 0.11, 0.03, eye, 0.11, -0.01, 0.24));

  // Neat rounded chestnut hair cap with bangs & sidelocks
  head.add(box(0.58, 0.16, 0.52, hair, 0, 0.2, -0.01));
  head.add(box(0.58, 0.36, 0.14, hair, 0, 0.04, -0.2));
  head.add(box(0.08, 0.24, 0.22, hair, -0.25, 0.06, -0.06));
  head.add(box(0.08, 0.24, 0.22, hair, 0.25, 0.06, -0.06));
  head.add(box(0.15, 0.07, 0.05, hair, -0.15, 0.13, 0.24));
  head.add(box(0.15, 0.07, 0.05, hair, 0.14, 0.13, 0.24));

  // Stage evolution
  if (stage >= 1) {
    torso.add(box(0.45, 0.055, 0.31, mats.cordage, 0, 0.53, 0));
    torso.add(box(0.07, 0.15, 0.07, mats.flint, -0.23, 0.33, 0.14));
  }
  if (stage >= 2 && !winter) {
    // Clean stepped golden-straw sun hat
    head.add(box(0.86, 0.07, 0.86, mats.cordage, 0, 0.26, 0));
    head.add(box(0.58, 0.15, 0.58, mats.thatch, 0, 0.36, 0));
    // Neat rounded back reed basket
    torso.add(box(0.36, 0.36, 0.22, mats.cordage, 0, 0.52, -0.23));
    torso.add(box(0.32, 0.06, 0.18, mats.thatch, 0, 0.72, -0.23));
  }
  if (winter) {
    const fur = new THREE.MeshStandardMaterial({ color: 0xece5d6, roughness: 0.88 });
    head.add(box(0.62, 0.52, 0.54, fur, 0, 0.04, -0.04));
    torso.add(box(0.5, 0.12, 0.34, fur, 0, 0.69, 0));
  }
  if (stage === 3) {
    torso.add(box(0.36, 0.44, 0.05, belt, 0, 0.44, 0.15));
    torso.add(box(0.08, 0.08, 0.04, mats.copper, 0, 0.6, 0.17));
    rightArm.add(box(0.06, 0.48, 0.06, mats.bark, 0.02, -0.24, 0.16));
    rightArm.add(box(0.07, 0.18, 0.24, mats.copper, 0.02, -0.08, 0.26));
  }

  root.add(leftLeg, rightLeg, torso, leftArm, rightArm, head);
  return { root, leftLeg, rightLeg, leftArm, rightArm };
}

/** Clean, bright toy-diorama voxel stations matching the smooth matte-clay aesthetic. */
export function buildMicroVoxelStation(type: StationType, state: GameState, mats: VoxelMaterialSet): THREE.Group {
  const g = new THREE.Group();

  if (type === 'workbench') {
    g.add(box(1.18, 0.14, 0.88, mats.woodPlank, 0, 0.62, 0));
    g.add(box(1.06, 0.08, 0.08, mats.bark, 0, 0.22, 0.32));
    g.add(box(1.06, 0.08, 0.08, mats.bark, 0, 0.22, -0.32));
    for (const lx of [-0.46, 0.46]) {
      for (const lz of [-0.32, 0.32]) {
        g.add(box(0.14, 0.58, 0.14, mats.bark, lx, 0.29, lz));
      }
    }
    // Neat 3x3 flint nodule grid
    for (let ix = -1; ix <= 1; ix++) {
      for (let iz = -1; iz <= 1; iz++) {
        g.add(box(0.11, 0.1, 0.11, (ix + iz) % 2 === 0 ? mats.flint : mats.stoneDark, ix * 0.13, 0.74, iz * 0.13));
      }
    }
    // Bone antler hammer + golden cordage + amber resin bowl
    g.add(box(0.32, 0.07, 0.07, mats.bone, -0.38, 0.73, 0.12));
    g.add(box(0.1, 0.12, 0.2, mats.bone, -0.48, 0.74, 0.08));
    g.add(box(0.24, 0.09, 0.24, mats.cordage, 0.36, 0.73, -0.2));
    g.add(box(0.22, 0.12, 0.22, mats.woodPlank, 0.38, 0.74, 0.18));
    g.add(box(0.16, 0.06, 0.16, mats.resin, 0.38, 0.8, 0.18));
  } else if (type === 'retting_pool') {
    // Clean alternating smooth stone rim blocks around crystal-clear water basin
    const stoneSize = 0.24;
    for (let i = -2; i <= 2; i++) {
      g.add(box(stoneSize, 0.22, stoneSize, i % 2 === 0 ? mats.stone : mats.stoneDark, i * stoneSize, 0.11, -0.48));
      g.add(box(stoneSize, 0.22, stoneSize, i % 2 === 0 ? mats.stoneDark : mats.stone, i * stoneSize, 0.11, 0.48));
    }
    for (let j = -1; j <= 1; j++) {
      g.add(box(stoneSize, 0.22, stoneSize, mats.stone, -0.48, 0.11, j * stoneSize));
      g.add(box(stoneSize, 0.22, stoneSize, mats.stoneDark, 0.48, 0.11, j * stoneSize));
    }
    // Bright crystal-clear retting water basin
    g.add(box(0.8, 0.16, 0.8, mats.water, 0, 0.09, 0));
    // Two neat tied golden-straw bast bundles submerged inside
    g.add(box(0.58, 0.13, 0.18, mats.thatch, 0, 0.15, -0.16));
    g.add(box(0.58, 0.13, 0.18, mats.thatch, 0, 0.15, 0.16));
    g.add(box(0.08, 0.15, 0.22, mats.cordage, 0, 0.16, -0.16));
    g.add(box(0.08, 0.15, 0.22, mats.cordage, 0, 0.16, 0.16));
    // Cute tiny white bubble cubes floating at water surface
    g.add(box(0.06, 0.06, 0.06, mats.waterFoam, -0.22, 0.2, 0.02));
    g.add(box(0.06, 0.06, 0.06, mats.waterFoam, 0.24, 0.2, -0.02));
    g.add(box(0.06, 0.06, 0.06, mats.waterFoam, 0.18, 0.21, 0.28));
    // Neat smooth stone work slab beside basin with bright golden cordage coil
    g.add(box(0.52, 0.16, 0.52, mats.stone, 0.78, 0.08, 0.18));
    g.add(box(0.32, 0.09, 0.12, mats.cordage, 0.78, 0.2, 0.18));
    g.add(box(0.14, 0.06, 0.1, mats.flint, 0.7, 0.19, 0.34));
  } else if (type === 'hearth') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.add(box(0.24, 0.18 + (i % 2) * 0.04, 0.22, i % 2 === 0 ? mats.stone : mats.stoneDark, Math.cos(a) * 0.42, 0.09, Math.sin(a) * 0.42));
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
    // Smooth honey-oak cabin walls with dark bark framing & crisp woodEnd log corners
    g.add(box(1.56, 0.78, 1.42, mats.woodPlank, 0, 0.39, 0));
    for (const y of [0.18, 0.38, 0.58]) {
      g.add(box(1.74, 0.14, 0.15, mats.woodEnd, 0, y, 0.66));
      g.add(box(1.74, 0.14, 0.15, mats.woodEnd, 0, y, -0.66));
    }
    // Recessed door & warm lintel
    g.add(box(0.46, 0.56, 0.12, mats.bark, 0, 0.28, 0.7));
    g.add(box(0.58, 0.1, 0.18, mats.bark, 0, 0.6, 0.72));
    // Solid smooth meadow-green stepped turf roof (no striped edge clutter!)
    g.add(box(1.78, 0.24, 1.66, mats.grassTopA, 0, 0.88, 0));
    g.add(box(1.36, 0.24, 1.36, mats.grassTopB, 0, 1.12, 0));
    g.add(box(0.84, 0.2, 1.16, mats.grassTopA, 0, 1.32, 0));
    // Clean stone chimney
    g.add(box(0.36, 0.76, 0.36, mats.stone, -0.48, 1.48, -0.26));
    g.add(box(0.42, 0.12, 0.42, mats.stoneDark, -0.48, 1.88, -0.26));
    // Neat stacked firewood pile by entrance
    g.add(box(0.38, 0.12, 0.12, mats.woodEnd, 0.94, 0.08, 0.38));
    g.add(box(0.38, 0.12, 0.12, mats.woodEnd, 0.94, 0.08, 0.52));
    g.add(box(0.38, 0.12, 0.12, mats.woodEnd, 0.94, 0.2, 0.45));
  } else if (type === 'pit_kiln') {
    g.add(box(1.22, 0.34, 1.22, mats.terracotta, 0, 0.17, 0));
    g.add(box(1.0, 0.34, 1.0, mats.terracotta, 0, 0.51, 0));
    g.add(box(0.72, 0.3, 0.72, mats.terracotta, 0, 0.83, 0));
    g.add(box(0.44, 0.22, 0.44, mats.terracotta, 0, 1.08, 0));
    g.add(box(0.56, 0.4, 0.16, mats.stone, 0, 0.22, 0.6));
    g.add(box(0.34, 0.26, 0.18, mats.ember, 0, 0.16, 0.61));
    g.add(box(0.24, 0.28, 0.24, mats.terracotta, 0.78, 0.14, 0.32));
    g.add(box(0.18, 0.22, 0.18, mats.terracotta, 0.74, 0.11, -0.05));
  } else if (type === 'root_cellar') {
    g.add(box(1.24, 0.26, 1.24, mats.grassTopB, 0, 0.13, 0));
    g.add(box(0.84, 0.14, 0.84, mats.woodPlank, 0, 0.32, 0));
    g.add(box(0.22, 0.08, 0.08, mats.stoneDark, 0.22, 0.42, 0));
    g.add(box(0.22, 0.26, 0.22, mats.terracotta, -0.68, 0.13, 0.42));
  } else if (type === 'copper_furnace') {
    g.add(box(1.08, 0.2, 1.08, mats.stoneDark, 0, 0.1, 0));
    g.add(box(0.96, 0.86, 0.96, mats.stone, 0, 0.43, 0));
    g.add(box(0.86, 0.1, 0.86, mats.stoneDark, 0, 0.87, 0));
    g.add(box(0.3, 0.26, 0.08, mats.ember, 0, 0.24, 0.48));
    g.add(box(0.64, 0.18, 0.64, mats.ember, 0, 0.88, 0));
    g.add(box(0.2, 0.2, 0.2, mats.malachite, -0.14, 1.0, -0.1));
    g.add(box(0.18, 0.18, 0.18, mats.malachite, 0.16, 1.0, 0.12));
    g.add(box(0.18, 0.18, 0.18, mats.flint, 0.12, 0.98, -0.16));
    g.add(box(0.32, 0.14, 0.14, mats.terracotta, -0.62, 0.26, 0));
    g.add(box(0.46, 0.28, 0.34, mats.bark, -0.96, 0.26, 0));
    g.add(box(0.46, 0.14, 0.34, mats.terracotta, 0.68, 0.08, 0.22));
    g.add(box(0.26, 0.06, 0.14, mats.ember, 0.68, 0.16, 0.22));
    g.add(box(0.46, 0.32, 0.32, mats.stoneDark, 0.12, 0.16, 0.78));
    g.add(box(0.26, 0.08, 0.12, mats.copper, 0.12, 0.36, 0.78));
  }

  return g;
}
