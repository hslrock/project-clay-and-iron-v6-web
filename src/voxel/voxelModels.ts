import * as THREE from 'three';
import { VoxelMaterialSet } from './voxelTextures';
import { StationType } from '../data/buildings';
import { GameState, OutfitId } from '../state/gameState';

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

  g.add(box(s * 1.5, s * 3.6, s * 1.5, mats.bark, 0, s * 1.8, 0));

  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
      if (Math.abs(dx) + Math.abs(dz) > 3) continue;
      const isOuter = Math.abs(dx) === 2 || Math.abs(dz) === 2;
      g.add(box(s, s * 1.35, s, isOuter ? mats.pineLeafA : mats.pineLeafB, dx * s, s * 2.8, dz * s));
    }
  }

  g.add(box(s * 3.0, s * 1.3, s * 3.0, mats.pineLeafA, 0, s * 4.1, 0));
  g.add(box(s * 0.85, s * 1.25, s * 0.9, mats.pineLeafB, s * 1.85, s * 4.05, 0));
  g.add(box(s * 0.85, s * 1.25, s * 0.9, mats.pineLeafB, -s * 1.85, s * 4.05, 0));
  g.add(box(s * 0.9, s * 1.25, s * 0.85, mats.pineLeafB, 0, s * 4.05, s * 1.85));
  g.add(box(s * 0.9, s * 1.25, s * 0.85, mats.pineLeafB, 0, s * 4.05, -s * 1.85));

  g.add(box(s * 2.0, s * 1.25, s * 2.0, mats.pineLeafB, 0, s * 5.3, 0));
  g.add(box(s * 3.0, s * 0.95, s * 1.0, mats.pineLeafB, 0, s * 5.2, 0));
  g.add(box(s * 1.0, s * 0.95, s * 3.0, mats.pineLeafB, 0, s * 5.2, 0));

  g.add(box(s * 1.0, s * 1.25, s * 1.0, mats.pineLeafB, 0, s * 6.4, 0));
  g.add(box(s * 0.75, s * 1.3, s * 0.75, mats.pineLeafB, 0, s * 7.5, 0));

  g.scale.setScalar(scale);
  return g;
}

/** Clean rounded stepped flint & pyrite stone outcrop with ochre vein and smooth pebbles. */
export function buildMicroVoxelFlintBoulder(mats: VoxelMaterialSet): THREE.Group {
  const g = new THREE.Group();
  const s = 0.22;
  const ochreMat = new THREE.MeshStandardMaterial({ color: 0xcc5d3b, roughness: 0.82 });
  const blocks: Array<[number, number, number, number, number, number, THREE.Material]> = [
    [0, 1.2, 0, 4.4, 2.4, 4.0, mats.stone],
    [0, 2.6, -0.1, 3.3, 1.4, 3.1, mats.stone],
    [0, 3.55, -0.1, 2.0, 0.9, 1.9, mats.stoneDark],
    [-1.15, 2.1, 0.55, 2.1, 1.8, 2.0, mats.stoneDark],
    [1.3, 1.9, 0.4, 1.8, 1.6, 1.9, mats.stone],
    [1.95, 1.35, 1.15, 0.95, 1.0, 0.95, mats.flint],
    [2.15, 0.95, 1.5, 0.52, 0.52, 0.52, mats.pyrite],
    [1.65, 1.8, 1.55, 0.46, 0.46, 0.46, ochreMat],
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

/** Cute chibi-proportioned smooth voxel Pioneer figurine supporting all 5 wardrobe outfits. */
export function buildMicroVoxelPioneer(
  outfit: OutfitId,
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
  const tunicHex =
    outfit === 'parka'
      ? 0x6e5844
      : outfit === 'tunic'
        ? 0xbfa47e
        : outfit === 'poncho'
          ? 0x9c6a42
          : outfit === 'straw'
            ? 0x8f6239
            : 0x6b4738;
  const tunic = new THREE.MeshStandardMaterial({ color: tunicHex, roughness: 0.85 });
  const belt = new THREE.MeshStandardMaterial({ color: 0x4d3320, roughness: 0.84 });
  const boot = new THREE.MeshStandardMaterial({ color: outfit === 'tunic' ? 0xdba87e : 0x543822, roughness: 0.86 });

  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x2a2620, transparent: true, opacity: 0.16, depthWrite: false });
  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.38, 16), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  root.add(shadowDisc);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.11, 0.3, 0);
  leftLeg.add(box(0.16, 0.18, 0.17, tunic, 0, -0.09, 0));
  leftLeg.add(box(0.18, 0.13, 0.21, boot, 0, -0.23, 0.02));

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.11, 0.3, 0);
  rightLeg.add(box(0.16, 0.18, 0.17, tunic, 0, -0.09, 0));
  rightLeg.add(box(0.18, 0.13, 0.21, boot, 0, -0.23, 0.02));

  const torso = new THREE.Group();
  torso.add(box(0.42, 0.4, 0.28, tunic, 0, 0.5, 0));
  torso.add(box(0.44, 0.08, 0.3, belt, 0, 0.36, 0));
  torso.add(box(0.1, 0.08, 0.04, mats.copper, 0, 0.36, 0.15));
  if (outfit !== 'tunic') {
    torso.add(box(0.28, 0.07, 0.29, sleeve, 0, 0.7, 0));
  } else {
    torso.add(box(0.16, 0.08, 0.29, skin, 0.12, 0.67, 0));
  }

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.28, 0.63, 0);
  leftArm.add(box(0.14, 0.16, 0.16, outfit !== 'tunic' ? sleeve : skin, 0, -0.08, 0));
  leftArm.add(box(0.13, 0.14, 0.14, skin, 0, -0.22, 0));

  const rightArm = new THREE.Group();
  rightArm.position.set(0.28, 0.63, 0);
  rightArm.add(box(0.14, 0.16, 0.16, outfit !== 'tunic' ? sleeve : skin, 0, -0.08, 0));
  rightArm.add(box(0.13, 0.14, 0.14, skin, 0, -0.22, 0));

  const head = new THREE.Group();
  head.position.set(0, 0.98, 0);
  head.add(box(0.54, 0.48, 0.48, skin, 0, 0, 0));
  head.add(box(0.065, 0.11, 0.03, eye, -0.11, -0.01, 0.24));
  head.add(box(0.065, 0.11, 0.03, eye, 0.11, -0.01, 0.24));

  head.add(box(0.58, 0.16, 0.52, hair, 0, 0.2, -0.01));
  head.add(box(0.58, 0.36, 0.14, hair, 0, 0.04, -0.2));
  head.add(box(0.08, 0.24, 0.22, hair, -0.25, 0.06, -0.06));
  head.add(box(0.08, 0.24, 0.22, hair, 0.25, 0.06, -0.06));
  head.add(box(0.15, 0.07, 0.05, hair, -0.15, 0.13, 0.24));
  head.add(box(0.15, 0.07, 0.05, hair, 0.14, 0.13, 0.24));

  if (outfit === 'poncho' || outfit === 'straw' || outfit === 'shell') {
    torso.add(box(0.45, 0.055, 0.31, mats.cordage, 0, 0.53, 0));
    torso.add(box(0.07, 0.15, 0.07, mats.flint, -0.23, 0.33, 0.14));
  }
  if (outfit === 'straw') {
    head.add(box(0.86, 0.07, 0.86, mats.cordage, 0, 0.26, 0));
    head.add(box(0.58, 0.15, 0.58, mats.thatch, 0, 0.36, 0));
    torso.add(box(0.36, 0.36, 0.22, mats.cordage, 0, 0.52, -0.23));
    torso.add(box(0.32, 0.06, 0.18, mats.thatch, 0, 0.72, -0.23));
  }
  if (outfit === 'parka') {
    const fur = new THREE.MeshStandardMaterial({ color: 0xece5d6, roughness: 0.88 });
    head.add(box(0.62, 0.52, 0.54, fur, 0, 0.04, -0.04));
    torso.add(box(0.5, 0.12, 0.34, fur, 0, 0.69, 0));
  }
  if (outfit === 'shell') {
    const ochre = new THREE.MeshStandardMaterial({ color: 0xcc5d3b, roughness: 0.8 });
    head.add(box(0.58, 0.06, 0.52, ochre, 0, 0.14, 0));
    torso.add(box(0.1, 0.1, 0.05, mats.bone, -0.1, 0.61, 0.15));
    torso.add(box(0.1, 0.1, 0.05, mats.pyrite, 0, 0.58, 0.15));
    torso.add(box(0.1, 0.1, 0.05, mats.bone, 0.1, 0.61, 0.15));
    // Carved bone flute held gently in right hand
    rightArm.add(box(0.055, 0.055, 0.34, mats.bone, 0, -0.22, 0.16));
  }

  root.add(leftLeg, rightLeg, torso, leftArm, rightArm, head);
  return { root, leftLeg, rightLeg, leftArm, rightArm };
}

/** Clean, bright smooth matte-clay 3D voxel models for all 7 Paleolithic stations + 10 camp decorations! */
export function buildMicroVoxelStation(
  type: StationType,
  state: GameState,
  mats: VoxelMaterialSet,
  isDarkTime: boolean
): THREE.Group {
  const g = new THREE.Group();
  const isTundra = state.activeIsland === 'tundra';
  const ochreMat = new THREE.MeshStandardMaterial({ color: 0xcc5d3b, roughness: 0.8 });
  const hideMat = new THREE.MeshStandardMaterial({ color: 0xc29166, roughness: 0.86 });
  const fishMat = new THREE.MeshStandardMaterial({ color: 0x76b2d0, roughness: 0.65 });
  const flowerYellow = new THREE.MeshStandardMaterial({ color: 0xf4cf4d, roughness: 0.7 });
  const flowerCoral = new THREE.MeshStandardMaterial({ color: 0xeb6b6b, roughness: 0.7 });
  const flowerWhite = new THREE.MeshStandardMaterial({ color: 0xf9f7f0, roughness: 0.7 });

  if (type === 'workbench') {
    g.add(box(1.18, 0.14, 0.88, mats.woodPlank, 0, 0.62, 0));
    g.add(box(1.06, 0.08, 0.08, mats.bark, 0, 0.22, 0.32));
    g.add(box(1.06, 0.08, 0.08, mats.bark, 0, 0.22, -0.32));
    for (const lx of [-0.46, 0.46]) {
      for (const lz of [-0.32, 0.32]) {
        g.add(box(0.14, 0.58, 0.14, mats.bark, lx, 0.29, lz));
      }
    }
    for (let ix = -1; ix <= 1; ix++) {
      for (let iz = -1; iz <= 1; iz++) {
        g.add(box(0.11, 0.1, 0.11, (ix + iz) % 2 === 0 ? mats.flint : mats.stoneDark, ix * 0.13, 0.74, iz * 0.13));
      }
    }
    g.add(box(0.32, 0.07, 0.07, mats.bone, -0.38, 0.73, 0.12));
    g.add(box(0.1, 0.12, 0.2, mats.bone, -0.48, 0.74, 0.08));
    g.add(box(0.24, 0.09, 0.24, mats.cordage, 0.36, 0.73, -0.2));
    g.add(box(0.22, 0.12, 0.22, mats.woodPlank, 0.38, 0.74, 0.18));
    g.add(box(0.16, 0.06, 0.16, mats.resin, 0.38, 0.8, 0.18));
  } else if (type === 'retting_pool') {
    const stoneSize = 0.24;
    for (let i = -2; i <= 2; i++) {
      g.add(box(stoneSize, 0.22, stoneSize, i % 2 === 0 ? mats.stone : mats.stoneDark, i * stoneSize, 0.11, -0.48));
      g.add(box(stoneSize, 0.22, stoneSize, i % 2 === 0 ? mats.stoneDark : mats.stone, i * stoneSize, 0.11, 0.48));
    }
    for (let j = -1; j <= 1; j++) {
      g.add(box(stoneSize, 0.22, stoneSize, mats.stone, -0.48, 0.11, j * stoneSize));
      g.add(box(stoneSize, 0.22, stoneSize, mats.stoneDark, 0.48, 0.11, j * stoneSize));
    }
    g.add(box(0.8, 0.16, 0.8, mats.water, 0, 0.09, 0));
    g.add(box(0.58, 0.13, 0.18, mats.thatch, 0, 0.15, -0.16));
    g.add(box(0.58, 0.13, 0.18, mats.thatch, 0, 0.15, 0.16));
    g.add(box(0.08, 0.15, 0.22, mats.cordage, 0, 0.16, -0.16));
    g.add(box(0.08, 0.15, 0.22, mats.cordage, 0, 0.16, 0.16));
    g.add(box(0.06, 0.06, 0.06, mats.waterFoam, -0.22, 0.2, 0.02));
    g.add(box(0.06, 0.06, 0.06, mats.waterFoam, 0.24, 0.2, -0.02));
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
    g.add(log1, log2);
    if (state.hearthLit) {
      g.add(box(0.34, 0.14, 0.34, mats.ember, 0, 0.14, 0));
      g.add(box(0.22, 0.26, 0.22, mats.ember, 0, 0.28, 0));
      g.add(box(0.14, 0.18, 0.14, mats.resin, 0.04, 0.42, -0.02));
    }
  } else if (type === 'tar_pit') {
    // Cozy stepped terracotta-earth birch tar distillation dome + birch bark rolls
    g.add(box(1.16, 0.3, 1.16, mats.terracotta, 0, 0.15, 0));
    g.add(box(0.92, 0.3, 0.92, mats.terracotta, 0, 0.45, 0));
    g.add(box(0.62, 0.24, 0.62, mats.terracotta, 0, 0.72, 0));
    g.add(box(0.46, 0.3, 0.16, mats.stone, 0, 0.18, 0.56));
    g.add(box(0.26, 0.2, 0.18, mats.ember, 0, 0.14, 0.57));
    // White birch bark rolls + small dark tar bowl beside dome
    g.add(box(0.32, 0.12, 0.12, mats.bone, 0.72, 0.06, 0.22));
    g.add(box(0.32, 0.12, 0.12, mats.bone, 0.72, 0.06, 0.06));
    g.add(box(0.22, 0.14, 0.22, mats.stoneDark, -0.68, 0.07, 0.32));
    g.add(box(0.16, 0.06, 0.16, mats.flint, -0.68, 0.15, 0.32));
  } else if (type === 'hide_rack') {
    // A-frame wooden drying rack with stretched hide + small smoke ember pan
    g.add(box(0.12, 1.05, 0.12, mats.bark, -0.45, 0.52, 0));
    g.add(box(0.12, 1.05, 0.12, mats.bark, 0.45, 0.52, 0));
    g.add(box(1.12, 0.1, 0.1, mats.bark, 0, 0.98, 0));
    g.add(box(1.06, 0.08, 0.08, mats.bark, 0, 0.2, 0));
    g.add(box(0.76, 0.64, 0.06, hideMat, 0, 0.58, 0));
    g.add(box(0.84, 0.05, 0.08, mats.cordage, 0, 0.88, 0));
    g.add(box(0.84, 0.05, 0.08, mats.cordage, 0, 0.28, 0));
    // Gentle smoke dish beneath
    g.add(box(0.28, 0.1, 0.28, mats.stoneDark, 0, 0.05, 0.34));
    g.add(box(0.16, 0.06, 0.16, mats.ember, 0, 0.11, 0.34));
  } else if (type === 'shelter') {
    if (isTundra) {
      // Mezhyrich Ice-Age Mammoth-Bone & Fur Dome Shelter!
      g.add(box(1.56, 0.72, 1.44, hideMat, 0, 0.36, 0));
      g.add(box(1.26, 0.42, 1.18, hideMat, 0, 0.92, 0));
      g.add(box(0.84, 0.24, 0.84, mats.grassTopA, 0, 1.24, 0));
      // White curved mammoth tusks framing entrance
      g.add(box(0.16, 0.78, 0.16, mats.bone, -0.44, 0.4, 0.74));
      g.add(box(0.16, 0.78, 0.16, mats.bone, 0.44, 0.4, 0.74));
      g.add(box(1.04, 0.16, 0.16, mats.bone, 0, 0.82, 0.74));
      g.add(box(0.48, 0.58, 0.1, mats.bark, 0, 0.29, 0.71));
      g.add(box(0.32, 0.54, 0.32, mats.stone, -0.48, 1.26, -0.26));
    } else {
      // Warm smooth honey-oak turf-roof cabin with stone chimney!
      g.add(box(1.56, 0.78, 1.42, mats.woodPlank, 0, 0.39, 0));
      for (const y of [0.18, 0.38, 0.58]) {
        g.add(box(1.74, 0.14, 0.15, mats.woodEnd, 0, y, 0.66));
        g.add(box(1.74, 0.14, 0.15, mats.woodEnd, 0, y, -0.66));
      }
      g.add(box(0.46, 0.56, 0.12, mats.bark, 0, 0.28, 0.7));
      g.add(box(0.58, 0.1, 0.18, mats.bark, 0, 0.6, 0.72));
      g.add(box(1.78, 0.24, 1.66, mats.grassTopA, 0, 0.88, 0));
      g.add(box(1.36, 0.24, 1.36, mats.grassTopB, 0, 1.12, 0));
      g.add(box(0.84, 0.2, 1.16, mats.grassTopA, 0, 1.32, 0));
      g.add(box(0.36, 0.76, 0.36, mats.stone, -0.48, 1.48, -0.26));
      g.add(box(0.42, 0.12, 0.42, mats.stoneDark, -0.48, 1.88, -0.26));
    }
  } else if (type === 'ochre_gallery') {
    // Paleolithic rock-art boulder + ochre deer motif + wooden artifact display table!
    g.add(box(1.24, 0.96, 0.58, mats.stone, 0, 0.48, -0.22));
    g.add(box(0.96, 0.32, 0.46, mats.stoneDark, 0, 1.08, -0.22));
    // Red ochre cave-art motif on front rock face
    g.add(box(0.36, 0.16, 0.04, ochreMat, -0.14, 0.58, 0.08));
    g.add(box(0.12, 0.22, 0.04, ochreMat, 0.06, 0.7, 0.08));
    g.add(box(0.06, 0.18, 0.04, ochreMat, -0.26, 0.44, 0.08));
    g.add(box(0.06, 0.18, 0.04, ochreMat, -0.02, 0.44, 0.08));
    g.add(box(0.12, 0.12, 0.04, mats.pyrite, 0.34, 0.76, 0.08));
    // Front wooden display stand holding crafted miniature artifacts!
    g.add(box(1.1, 0.32, 0.38, mats.woodPlank, 0, 0.16, 0.34));
    const count = Math.max(1, state.craftedArtifacts.length);
    for (let i = 0; i < Math.min(4, count); i++) {
      const m = i % 2 === 0 ? mats.bone : mats.flint;
      g.add(box(0.14, 0.16, 0.12, m, -0.34 + i * 0.22, 0.4, 0.34));
    }
  } else if (type === 'oil_lamp') {
    // Lascaux carved sandstone tallow lamp on neat stone pedestal (glows warm amber!)
    g.add(box(0.36, 0.32, 0.36, mats.stone, 0, 0.16, 0));
    g.add(box(0.42, 0.14, 0.42, mats.sandstone, 0, 0.39, 0));
    g.add(box(0.24, 0.06, 0.24, mats.bone, 0, 0.47, 0));
    g.add(box(0.12, 0.18, 0.12, mats.ember, 0, 0.56, 0));
    if (isDarkTime) {
      const glow = new THREE.PointLight(0xffa63d, 2.2, 5.2, 1.6);
      glow.position.set(0, 0.72, 0);
      g.add(glow);
    }
  } else if (type === 'log_bridge') {
    // Full bank-to-bank lashed 3-log footbridge spanning across all 3 river tiles!
    g.add(box(0.24, 0.16, 3.26, mats.woodEnd, -0.28, 0.14, 0));
    g.add(box(0.24, 0.16, 3.26, mats.woodEnd, 0, 0.14, 0));
    g.add(box(0.24, 0.16, 3.26, mats.woodEnd, 0.28, 0.14, 0));
    for (const lz of [-1.2, -0.4, 0.4, 1.2]) {
      g.add(box(0.92, 0.07, 0.12, mats.cordage, 0, 0.22, lz));
    }
    // Cute side posts & rope handrail
    for (const pz of [-1.35, 0, 1.35]) {
      g.add(box(0.1, 0.46, 0.1, mats.bark, -0.44, 0.28, pz));
      g.add(box(0.1, 0.46, 0.1, mats.bark, 0.44, 0.28, pz));
    }
    g.add(box(0.06, 0.06, 2.74, mats.cordage, -0.44, 0.44, 0));
    g.add(box(0.06, 0.06, 2.74, mats.cordage, 0.44, 0.44, 0));
  } else if (type === 'pebble_path') {
    // Smooth stepping stones arranged naturally on a grass tile
    g.add(box(0.42, 0.07, 0.38, mats.stone, -0.2, 0.035, -0.18));
    g.add(box(0.36, 0.07, 0.36, mats.sandstone, 0.22, 0.035, 0.16));
    g.add(box(0.24, 0.06, 0.22, mats.stoneDark, 0.22, 0.03, -0.26));
    g.add(box(0.24, 0.06, 0.24, mats.stone, -0.24, 0.03, 0.26));
  } else if (type === 'log_bench') {
    // Cozy smooth log seat + carved bone flute resting on top
    g.add(box(0.92, 0.26, 0.32, mats.woodPlank, 0, 0.24, 0));
    g.add(box(0.96, 0.22, 0.26, mats.woodEnd, 0, 0.24, 0));
    g.add(box(0.22, 0.14, 0.24, mats.stone, -0.34, 0.07, 0));
    g.add(box(0.22, 0.14, 0.24, mats.stone, 0.34, 0.07, 0));
    g.add(box(0.32, 0.06, 0.06, mats.bone, 0.18, 0.4, 0.02));
  } else if (type === 'branch_fence') {
    // Cozy woven Paleolithic branch fence
    g.add(box(0.12, 0.62, 0.12, mats.bark, -0.4, 0.31, 0));
    g.add(box(0.12, 0.62, 0.12, mats.bark, 0, 0.31, 0));
    g.add(box(0.12, 0.62, 0.12, mats.bark, 0.4, 0.31, 0));
    g.add(box(0.98, 0.09, 0.08, mats.woodPlank, 0, 0.46, 0));
    g.add(box(0.98, 0.09, 0.08, mats.woodPlank, 0, 0.24, 0));
  } else if (type === 'stone_cairn') {
    // Cute 4-tier balanced smooth river pebble cairn
    g.add(box(0.56, 0.18, 0.52, mats.stone, 0, 0.09, 0));
    g.add(box(0.42, 0.16, 0.4, mats.stoneDark, 0.02, 0.26, -0.02));
    g.add(box(0.28, 0.14, 0.28, mats.stone, -0.02, 0.41, 0.02));
    g.add(box(0.16, 0.12, 0.16, mats.sandstone, 0, 0.54, 0));
  } else if (type === 'fish_rack') {
    // Cute wooden rack with 3 voxel river fish drying
    g.add(box(0.1, 0.88, 0.1, mats.bark, -0.42, 0.44, 0));
    g.add(box(0.1, 0.88, 0.1, mats.bark, 0.42, 0.44, 0));
    g.add(box(0.98, 0.08, 0.08, mats.bark, 0, 0.82, 0));
    for (const fx of [-0.24, 0, 0.24]) {
      g.add(box(0.04, 0.18, 0.04, mats.cordage, fx, 0.72, 0));
      g.add(box(0.13, 0.3, 0.08, fishMat, fx, 0.5, 0));
      g.add(box(0.16, 0.08, 0.06, mats.waterFoam, fx, 0.34, 0));
    }
  } else if (type === 'firewood_stack') {
    // Neat ringed firewood log stack
    for (const z of [-0.24, 0, 0.24]) {
      g.add(box(0.68, 0.18, 0.18, mats.woodEnd, 0, 0.09, z));
    }
    for (const z of [-0.12, 0.12]) {
      g.add(box(0.68, 0.18, 0.18, mats.woodEnd, 0, 0.26, z));
    }
    g.add(box(0.68, 0.18, 0.18, mats.woodEnd, 0, 0.43, 0));
  } else if (type === 'wildflower_bed') {
    // Cheerful yellow, coral, and white voxel wildflower garden patch
    g.add(box(0.76, 0.08, 0.76, mats.pineLeafB, 0, 0.04, 0));
    const blooms: Array<[number, number, number, THREE.Material]> = [
      [-0.22, 0.2, -0.18, flowerYellow],
      [0.18, 0.24, -0.2, flowerCoral],
      [0, 0.22, 0.04, flowerWhite],
      [-0.2, 0.18, 0.22, flowerCoral],
      [0.24, 0.2, 0.2, flowerYellow],
    ];
    for (const [fx, fy, fz, fm] of blooms) {
      g.add(box(0.06, fy, 0.06, mats.pineLeafA, fx, fy / 2 + 0.04, fz));
      g.add(box(0.13, 0.11, 0.13, fm, fx, fy + 0.08, fz));
    }
  } else if (type === 'tally_monolith') {
    // Danyang & Wolf-Bone inspired notched calendar monolith
    g.add(box(0.64, 0.18, 0.56, mats.stoneDark, 0, 0.09, 0));
    g.add(box(0.42, 1.12, 0.3, mats.stone, 0, 0.74, 0));
    g.add(box(0.32, 0.16, 0.24, mats.stone, 0, 1.36, 0));
    // Crisp ochre & bone tally notches along the face!
    for (let i = 0; i < 4; i++) {
      g.add(box(0.24, 0.045, 0.04, i % 2 === 0 ? ochreMat : mats.bone, 0, 0.44 + i * 0.22, 0.16));
    }
  }

  return g;
}
