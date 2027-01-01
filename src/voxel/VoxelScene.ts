import * as THREE from 'three';
import { GameState, getCalendar, getPioneerStage, PlacedBuilding } from '../state/gameState';
import { GatherZone } from '../puzzles/minesweeper';
import { createVoxelMaterialSet, VoxelMaterialSet } from './voxelTextures';
import {
  buildMicroVoxelBerryBush,
  buildMicroVoxelFlintBoulder,
  buildMicroVoxelPineTree,
  buildMicroVoxelPioneer,
  buildMicroVoxelStation,
} from './voxelModels';

export type VoxelClickEvent =
  | { kind: 'empty_tile'; tx: number; tz: number; screenX: number; screenY: number }
  | { kind: 'station'; building: PlacedBuilding }
  | { kind: 'natural'; zone: GatherZone };

const GRID = 16;
const HALF = GRID / 2;

interface TileMeta {
  tx: number;
  tz: number;
  surface: 'grass' | 'water' | 'waterfall' | 'clay_bank' | 'path' | 'rock';
  yTop: number;
  waterLevel: number;
}

export class VoxelScene {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private renderer: THREE.WebGLRenderer;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();

  private rootGroup = new THREE.Group();
  private terrainGroup = new THREE.Group();
  private naturalGroup = new THREE.Group();
  private buildingGroup = new THREE.Group();
  private particleGroup = new THREE.Group();
  private pioneerGroup = new THREE.Group();

  private tileMeshes: THREE.Mesh[] = [];
  private interactableMeshes: THREE.Object3D[] = [];
  private hoverOutline: THREE.LineSegments;
  private fireParticles: Array<{ mesh: THREE.Mesh; baseY: number; speed: number; phase: number; isSmoke: boolean }> = [];
  private waterfallParticles: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; phase: number }> = [];
  private waterMeshes: Array<{ mesh: THREE.Mesh; baseY: number }> = [];
  private dustParticles: Array<{ mesh: THREE.Mesh; life: number }> = [];

  private mats: VoxelMaterialSet;
  private tiles: TileMeta[][] = [];
  private pioneerPos = new THREE.Vector3(1.5, 0.9, 2.5);
  private pioneerTarget = new THREE.Vector3(1.5, 0.9, 2.5);
  private pioneerYaw = -0.6;
  private wanderTimer = 2.4;
  private walkClock = 0;
  private pioneerLeftLeg: THREE.Object3D | null = null;
  private pioneerRightLeg: THREE.Object3D | null = null;
  private pioneerLeftArm: THREE.Object3D | null = null;
  private pioneerRightArm: THREE.Object3D | null = null;

  private camTarget = new THREE.Vector3(0, 0.35, 0);
  private camDesiredTarget = new THREE.Vector3(0, 0.35, 0);
  private camZoom = 1.0;
  private camDesiredZoom = 1.0;
  private frustumSize = 18.8;

  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fireLight: THREE.PointLight;

  private onClickCallback: (ev: VoxelClickEvent) => void;
  private lastSeason = '';
  private lastStage = -1;
  private lastBuildingsSig = '';
  private lastHearthLit = false;
  private rafId = 0;
  private lastFrameTime = performance.now();
  private isZoomedDetail = false;
  private focusLookAt: THREE.Vector3 | null = null;
  private buildMode = false;

  constructor(container: HTMLElement, onClick: (ev: VoxelClickEvent) => void) {
    this.container = container;
    this.onClickCallback = onClick;

    this.scene = new THREE.Scene();
    const aspect = Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight);
    this.camera = new THREE.OrthographicCamera(
      (-this.frustumSize * aspect) / 2,
      (this.frustumSize * aspect) / 2,
      this.frustumSize / 2,
      -this.frustumSize / 2,
      0.1,
      140
    );
    this.camera.position.set(22, 20, 22);
    this.camera.lookAt(this.camTarget);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // Rich 3-point sunlit diorama lighting matching the canonical voxel art anchor
    this.hemiLight = new THREE.HemisphereLight(0xdff1ff, 0x6c5742, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.55);
    this.sunLight.position.set(16, 28, 10);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 65;
    const d = 14.5;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0xaad2f2, 0.42);
    this.rimLight.position.set(-16, 12, -14);
    this.scene.add(this.rimLight);

    this.fireLight = new THREE.PointLight(0xff8c2b, 0, 8, 1.5);
    this.fireLight.position.set(0, 1.8, 0);
    this.scene.add(this.fireLight);

    this.scene.add(this.rootGroup);
    this.rootGroup.add(this.terrainGroup, this.naturalGroup, this.buildingGroup, this.particleGroup, this.pioneerGroup);

    // Crisp glowing amber cubic tile highlight
    const boxGeo = new THREE.BoxGeometry(1.04, 0.28, 1.04);
    const edges = new THREE.EdgesGeometry(boxGeo);
    this.hoverOutline = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0xf4b94c, transparent: true, opacity: 0.96 })
    );
    this.hoverOutline.visible = false;
    this.rootGroup.add(this.hoverOutline);

    this.mats = createVoxelMaterialSet('spring');
    this.initTileLayout();
    this.buildTerrain('spring');
    this.buildNaturalProps();
    this.buildPioneer(0, false);

    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);

    this.animate();
  }

  public setBuildMode(enabled: boolean): void {
    this.buildMode = enabled;
    this.renderer.domElement.style.cursor = enabled ? 'crosshair' : 'default';
  }

  public focusStation(building: PlacedBuilding | null): void {
    if (!building) {
      this.isZoomedDetail = false;
      this.focusLookAt = null;
      this.camDesiredTarget.set(0, 0.35, 0);
      this.camDesiredZoom = 1.0;
      return;
    }
    this.isZoomedDetail = true;
    const wx = building.tx - HALF + 0.5;
    const wz = building.tz - HALF + 0.5;
    const ty = this.tiles[building.tx]?.[building.tz]?.yTop ?? 0.9;
    // Offset slightly so the right-side dark-slate panel sits cleanly beside the zoomed 3D station!
    this.camDesiredTarget.set(wx + 1.15, ty + 0.35, wz - 0.75);
    this.camDesiredZoom = 2.35;
    this.focusLookAt = new THREE.Vector3(wx, ty, wz);
    this.movePioneerNear(wx, wz);
  }

  public syncState(state: GameState): void {
    const cal = getCalendar(state);
    const stage = getPioneerStage(state);
    const bSig =
      state.buildings.map((b) => `${b.type}@${b.tx},${b.tz}`).join('|') +
      `|r:${!!state.retting}|k:${state.kiln?.firingState ?? 'n'}|c:${state.charcoal?.phase ?? 'n'}`;

    const seasonChanged = this.lastSeason !== cal.season;
    if (seasonChanged) {
      this.lastSeason = cal.season;
      this.mats = createVoxelMaterialSet(cal.season);
      this.buildTerrain(cal.season);
      this.buildNaturalProps();
      this.buildPioneer(stage, cal.season === 'winter');
      this.rebuildBuildings(state);
    } else if (this.lastStage !== stage) {
      this.lastStage = stage;
      this.buildPioneer(stage, cal.season === 'winter');
    }

    this.updateAtmosphere(cal.season, state.weather);

    if (!seasonChanged && (this.lastBuildingsSig !== bSig || this.lastHearthLit !== state.hearthLit)) {
      this.lastBuildingsSig = bSig;
      this.lastHearthLit = state.hearthLit;
      this.rebuildBuildings(state);
    } else if (seasonChanged) {
      this.lastStage = stage;
      this.lastBuildingsSig = bSig;
      this.lastHearthLit = state.hearthLit;
    }
  }

  private updateAtmosphere(season: string, weather: string): void {
    const el = this.container;
    if (weather === 'rain') {
      el.style.background = 'linear-gradient(155deg, #748794 0%, #92a0a8 52%, #b0b8b5 100%)';
      this.sunLight.intensity = 0.92;
      this.hemiLight.intensity = 0.98;
    } else if (season === 'winter') {
      el.style.background = 'linear-gradient(155deg, #98adc2 0%, #c0d0de 52%, #e0e8ef 100%)';
      this.sunLight.intensity = 1.28;
      this.sunLight.color.setHex(0xedf5ff);
    } else if (season === 'autumn') {
      el.style.background = 'linear-gradient(155deg, #d7ceba 0%, #e8dcc4 52%, #f2e8d4 100%)';
      this.sunLight.intensity = 1.52;
      this.sunLight.color.setHex(0xffe5bd);
    } else {
      el.style.background = 'linear-gradient(155deg, #c6dde5 0%, #dfe9e5 50%, #f0ede0 100%)';
      this.sunLight.intensity = 1.55;
      this.sunLight.color.setHex(0xfff1d6);
    }
  }

  /** Organic 16x16 floating riverbank layout matching image.png: curved S-bend river, 1-step waterfall, terraced hill & clay banks */
  private initTileLayout(): void {
    this.tiles = [];
    for (let tx = 0; tx < GRID; tx++) {
      const col: TileMeta[] = [];
      for (let tz = 0; tz < GRID; tz++) {
        // Gentle curved diagonal/horizontal river center
        const riverCenter = 7.4 + Math.sin((tx / GRID) * Math.PI * 1.15) * 1.15;
        const distFromRiver = Math.abs(tz - riverCenter);

        let surface: TileMeta['surface'] = 'grass';
        let yTop = 0.95;
        let waterLevel = 0.52;

        if (distFromRiver <= 1.28) {
          surface = tx === 7 ? 'waterfall' : 'water';
          waterLevel = tx <= 7 ? 0.68 : 0.42;
          yTop = waterLevel;
        } else if (distFromRiver <= 2.2) {
          surface = 'clay_bank';
          yTop = tx <= 7 ? 0.92 : 0.84;
        } else if (tx <= 5 && tz <= 4 && tx + tz <= 7) {
          // Elevated back-left forested rocky terrace (matches image.png!)
          yTop = tx <= 3 && tz <= 2 ? 1.65 : 1.3;
          surface = tx === 3 && tz === 2 ? 'rock' : 'grass';
        } else if (tx >= 11 && tz <= 4) {
          yTop = 1.22;
        } else if (tz === 10 && tx >= 4 && tx <= 11) {
          // Subtle worn footpath along the camp clearing
          surface = 'path';
          yTop = 0.93;
        }

        col.push({ tx, tz, surface, yTop, waterLevel });
      }
      this.tiles.push(col);
    }
  }

  private clearGroup(g: THREE.Group): void {
    while (g.children.length > 0) {
      g.remove(g.children[0]);
    }
  }

  private buildTerrain(season: string): void {
    this.clearGroup(this.terrainGroup);
    this.tileMeshes = [];
    this.waterMeshes = [];
    this.waterfallParticles = [];

    const unitBox = new THREE.BoxGeometry(1, 1, 1);

    for (let tx = 0; tx < GRID; tx++) {
      for (let tz = 0; tz < GRID; tz++) {
        const meta = this.tiles[tx][tz];
        const wx = tx - HALF + 0.5;
        const wz = tz - HALF + 0.5;

        // Bottom stratified grey bedrock slab
        const rock = new THREE.Mesh(unitBox, this.mats.bedrockCutaway);
        rock.scale.set(1, 0.85, 1);
        rock.position.set(wx, -1.05, wz);
        rock.receiveShadow = true;
        this.terrainGroup.add(rock);

        // Middle stratified earth cutaway with varied roots & pebbles (no repetitive tiling)
        const dirtMat = this.mats.dirtCutawayVariants[(tx * 3 + tz * 7) % this.mats.dirtCutawayVariants.length];
        const dirt = new THREE.Mesh(unitBox, dirtMat);
        dirt.scale.set(1, 0.95, 1);
        dirt.position.set(wx, -0.15, wz);
        dirt.receiveShadow = true;
        this.terrainGroup.add(dirt);

        if (meta.surface === 'water' || meta.surface === 'waterfall') {
          // Cobble riverbed
          const bed = new THREE.Mesh(unitBox, this.mats.stoneDark);
          bed.scale.set(1, 0.16, 1);
          bed.position.set(wx, 0.16, wz);
          bed.receiveShadow = true;
          this.terrainGroup.add(bed);

          const isFall = meta.surface === 'waterfall';
          const waterH = Math.max(0.24, meta.waterLevel - 0.16);
          const water = new THREE.Mesh(unitBox, isFall ? this.mats.waterFoam : this.mats.water);
          water.scale.set(1, waterH, 1);
          water.position.set(wx, 0.16 + waterH / 2, wz);
          water.receiveShadow = true;
          water.userData = { clickKind: 'natural', zone: 'river' as GatherZone };
          this.terrainGroup.add(water);
          this.waterMeshes.push({ mesh: water, baseY: water.position.y });
          this.tileMeshes.push(water);

          // Waterfall cascade foam blocks & animated spray cubes!
          if (isFall) {
            const drop = new THREE.Mesh(unitBox, this.mats.waterFoam);
            drop.scale.set(0.28, 0.36, 0.98);
            drop.position.set(wx + 0.44, 0.52, wz);
            this.terrainGroup.add(drop);

            for (let k = 0; k < 2; k++) {
              const spray = new THREE.Mesh(unitBox, this.mats.waterFoam);
              spray.scale.set(0.14, 0.14, 0.14);
              const sx = wx + 0.56 + (k - 0.5) * 0.18;
              const sz = wz + (k - 0.5) * 0.35;
              spray.position.set(sx, 0.45, sz);
              this.terrainGroup.add(spray);
              this.waterfallParticles.push({ mesh: spray, baseX: sx, baseY: 0.45, baseZ: sz, phase: k * 2.1 + tz });
            }
          }
        } else {
          const checker = (tx + tz) % 2;
          const mats =
            meta.surface === 'clay_bank'
              ? this.mats.clayBlockMats
              : meta.surface === 'path'
                ? this.mats.pathDirt
                : checker === 0
                  ? this.mats.grassBlockMatsA
                  : this.mats.grassBlockMatsB;

          const topH = Math.max(0.35, meta.yTop - 0.32);
          const top = new THREE.Mesh(unitBox, mats);
          top.scale.set(1, topH, 1);
          top.position.set(wx, 0.32 + topH / 2, wz);
          top.receiveShadow = true;
          top.castShadow = true;
          top.userData = { clickKind: 'tile', tx, tz, surface: meta.surface, yTop: meta.yTop };
          this.terrainGroup.add(top);
          this.tileMeshes.push(top);

          // Scatter tiny micro-voxel grass blades, wildflowers, or riverbank pebbles for organic richness!
          const hash = Math.sin(tx * 12.9898 + tz * 78.233) * 43758.5453;
          const frac = hash - Math.floor(hash);
          if (meta.surface === 'grass' && frac > 0.72 && !(tx <= 3 && tz <= 3)) {
            const blade = new THREE.Mesh(unitBox, frac > 0.88 ? this.mats.pineLeafB : this.mats.pineLeafA);
            blade.scale.set(0.12, 0.2, 0.12);
            blade.position.set(wx + (frac - 0.8) * 1.4, meta.yTop + 0.1, wz - (frac - 0.75) * 1.2);
            blade.castShadow = true;
            this.terrainGroup.add(blade);
            if (frac > 0.93 && season !== 'winter') {
              const flw = new THREE.Mesh(unitBox, this.mats.resin);
              flw.scale.set(0.09, 0.09, 0.09);
              flw.position.set(blade.position.x, meta.yTop + 0.22, blade.position.z);
              this.terrainGroup.add(flw);
            }
          } else if (meta.surface === 'clay_bank' && frac > 0.65) {
            const peb = new THREE.Mesh(unitBox, frac > 0.82 ? this.mats.stone : this.mats.sandstone);
            peb.scale.set(0.18, 0.1, 0.16);
            peb.position.set(wx + (frac - 0.75) * 1.5, meta.yTop + 0.05, wz + (frac - 0.7) * 1.2);
            peb.castShadow = true;
            this.terrainGroup.add(peb);
          }
        }
      }
    }
  }

  private buildNaturalProps(): void {
    this.clearGroup(this.naturalGroup);
    this.interactableMeshes = [];

    // Handcrafted micro-voxel pine trees around back terrace & edges (clicking opens Forest!)
    const trees: Array<[number, number, number, number]> = [
      [1, 1, 1.15, 11],
      [3, 0, 0.92, 23],
      [0, 3, 0.88, 37],
      [13, 2, 1.02, 53],
      [14, 11, 0.96, 71],
      [1, 12, 0.92, 89],
    ];
    for (const [tx, tz, sc, seed] of trees) {
      const meta = this.tiles[tx][tz];
      const tree = buildMicroVoxelPineTree(this.mats, sc, seed);
      tree.position.set(tx - HALF + 0.5, meta.yTop, tz - HALF + 0.5);
      tree.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.userData = { clickKind: 'natural', zone: 'forest' as GatherZone };
          this.interactableMeshes.push(obj);
        }
      });
      this.naturalGroup.add(tree);
    }

    // Sculpted Flint & Pyrite quarry outcrop on upper terrace (clicking opens Mine / Quarry!)
    const rockMeta = this.tiles[3][2];
    const boulder = buildMicroVoxelFlintBoulder(this.mats);
    boulder.position.set(3 - HALF + 0.5, rockMeta.yTop, 2 - HALF + 0.5);
    boulder.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.userData = { clickKind: 'natural', zone: 'mine' as GatherZone };
        this.interactableMeshes.push(obj);
      }
    });
    this.naturalGroup.add(boulder);

    // Wild berry bush (clicking opens Forest!)
    const bushMeta = this.tiles[11][12];
    const bush = buildMicroVoxelBerryBush(this.mats);
    bush.position.set(11 - HALF + 0.5, bushMeta.yTop, 12 - HALF + 0.5);
    bush.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.userData = { clickKind: 'natural', zone: 'forest' as GatherZone };
        this.interactableMeshes.push(obj);
      }
    });
    this.naturalGroup.add(bush);

    // Stepping stones across shallow river ford + cattail reeds
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    for (const [sx, sz] of [
      [5, 8],
      [6, 7],
      [10, 7],
    ]) {
      const st = new THREE.Mesh(unitBox, this.mats.stone);
      st.scale.set(0.54, 0.22, 0.48);
      st.position.set(sx - HALF + 0.5, 0.62, sz - HALF + 0.5);
      st.castShadow = true;
      st.receiveShadow = true;
      st.userData = { clickKind: 'natural', zone: 'river' as GatherZone };
      this.naturalGroup.add(st);
      this.interactableMeshes.push(st);
    }

    const reedCoords: Array<[number, number]> = [
      [2, 6],
      [4, 10],
      [9, 6],
      [12, 9],
      [13, 6],
    ];
    for (const [rx, rz] of reedCoords) {
      const wx = rx - HALF + 0.5;
      const wz = rz - HALF + 0.5;
      const baseY = this.tiles[rx][rz].yTop;
      for (let i = 0; i < 3; i++) {
        const stem = new THREE.Mesh(unitBox, this.mats.pineLeafA);
        stem.scale.set(0.08, 0.72 + (i % 2) * 0.16, 0.08);
        stem.position.set(wx + (i - 1) * 0.22, baseY + 0.36, wz + (i % 2 === 0 ? 0.14 : -0.14));
        stem.castShadow = true;
        stem.userData = { clickKind: 'natural', zone: 'river' as GatherZone };
        const tip = new THREE.Mesh(unitBox, this.mats.bark);
        tip.scale.set(0.13, 0.22, 0.13);
        tip.position.set(stem.position.x, stem.position.y + 0.34, stem.position.z);
        this.naturalGroup.add(stem, tip);
        this.interactableMeshes.push(stem);
      }
    }

    // Scattered dry sticks & mossy fallen branch on grass
    const stickPositions: Array<[number, number, number]> = [
      [6, 4, 0.45],
      [8, 12, -0.65],
      [3, 11, 0.88],
    ];
    for (const [sx, sz, rot] of stickPositions) {
      const st = new THREE.Mesh(unitBox, this.mats.bark);
      st.scale.set(0.68, 0.11, 0.12);
      st.position.set(sx - HALF + 0.5, this.tiles[sx][sz].yTop + 0.055, sz - HALF + 0.5);
      st.rotation.y = rot;
      st.castShadow = true;
      st.userData = { clickKind: 'natural', zone: 'forest' as GatherZone };
      this.naturalGroup.add(st);
      this.interactableMeshes.push(st);
    }
  }

  private buildPioneer(stage: 0 | 1 | 2 | 3, winter: boolean): void {
    this.clearGroup(this.pioneerGroup);
    const built = buildMicroVoxelPioneer(stage, winter, this.mats);
    this.pioneerLeftLeg = built.leftLeg;
    this.pioneerRightLeg = built.rightLeg;
    this.pioneerLeftArm = built.leftArm;
    this.pioneerRightArm = built.rightArm;
    this.pioneerGroup.add(built.root);
    this.pioneerGroup.position.copy(this.pioneerPos);
  }

  private rebuildBuildings(state: GameState): void {
    this.clearGroup(this.buildingGroup);
    this.clearGroup(this.particleGroup);
    this.fireParticles = [];
    this.fireLight.intensity = 0;

    const unitBox = new THREE.BoxGeometry(1, 1, 1);

    for (const b of state.buildings) {
      const meta = this.tiles[b.tx]?.[b.tz];
      const baseY = meta ? meta.yTop : 0.95;
      const wx = b.tx - HALF + 0.5;
      const wz = b.tz - HALF + 0.5;
      const g = buildMicroVoxelStation(b.type, state, this.mats);
      g.position.set(wx, baseY, wz);
      g.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.userData = { clickKind: 'station', building: b };
        }
      });
      this.buildingGroup.add(g);

      if ((b.type === 'hearth' && state.hearthLit) || b.type === 'pit_kiln' || b.type === 'copper_furnace' || b.type === 'pit_house') {
        if (b.type !== 'pit_house') {
          this.fireLight.position.set(wx, baseY + 1.35, wz);
          this.fireLight.intensity = 2.6;
        }
        const count = b.type === 'pit_house' ? 4 : 7;
        for (let i = 0; i < count; i++) {
          const isSmoke = b.type === 'pit_house' || i >= 3;
          const mat = isSmoke
            ? new THREE.MeshStandardMaterial({ color: 0xd4dae0, transparent: true, opacity: 0.65, roughness: 1 })
            : i % 2 === 0
              ? this.mats.ember
              : this.mats.resin;
          const p = new THREE.Mesh(unitBox, mat);
          const sz = isSmoke ? 0.2 : 0.14;
          p.scale.set(sz, sz, sz);
          const py = baseY + (b.type === 'pit_house' ? 1.95 : b.type === 'pit_kiln' ? 1.2 : 0.42);
          const ox = b.type === 'pit_house' ? -0.48 : (Math.random() - 0.5) * 0.24;
          const oz = b.type === 'pit_house' ? -0.26 : (Math.random() - 0.5) * 0.24;
          p.position.set(wx + ox, py, wz + oz);
          this.particleGroup.add(p);
          this.fireParticles.push({
            mesh: p,
            baseY: py,
            speed: isSmoke ? 0.5 + Math.random() * 0.3 : 0.95 + Math.random() * 0.45,
            phase: Math.random() * Math.PI * 2,
            isSmoke,
          });
        }
      }
    }
  }

  private getSurfaceYAtWorld(wx: number, wz: number): number {
    const tx = Math.max(0, Math.min(GRID - 1, Math.floor(wx + HALF)));
    const tz = Math.max(0, Math.min(GRID - 1, Math.floor(wz + HALF)));
    return this.tiles[tx]?.[tz]?.yTop ?? 0.95;
  }

  private movePioneerNear(wx: number, wz: number): void {
    const candidates: Array<[number, number]> = [
      [wx - 0.9, wz + 0.85],  // screen-left (south-west)
      [wx - 1.05, wz - 0.25], // screen-upper-left (north-west)
      [wx + 0.85, wz - 0.9],  // screen-right (north-east)
    ];
    let chosenX = candidates[0][0];
    let chosenZ = candidates[0][1];
    for (const [cx, cz] of candidates) {
      const clampedX = Math.max(-HALF + 1.2, Math.min(HALF - 1.2, cx));
      const clampedZ = Math.max(-HALF + 1.2, Math.min(HALF - 1.2, cz));
      const tx = Math.max(0, Math.min(GRID - 1, Math.floor(clampedX + HALF)));
      const tz = Math.max(0, Math.min(GRID - 1, Math.floor(clampedZ + HALF)));
      const surf = this.tiles[tx]?.[tz]?.surface;
      if (surf && surf !== 'water' && surf !== 'waterfall') {
        chosenX = clampedX;
        chosenZ = clampedZ;
        break;
      }
    }
    this.pioneerTarget.set(chosenX, this.getSurfaceYAtWorld(chosenX, chosenZ), chosenZ);
  }

  private getRaycastHit(clientX: number, clientY: number): THREE.Intersection | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const targets: THREE.Object3D[] = [];
    this.buildingGroup.traverse((o) => {
      if (o instanceof THREE.Mesh) targets.push(o);
    });
    targets.push(...this.interactableMeshes, ...this.tileMeshes);
    const hits = this.raycaster.intersectObjects(targets, false);
    return hits.length > 0 ? hits[0] : null;
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.isZoomedDetail) {
      this.hoverOutline.visible = false;
      return;
    }
    const hit = this.getRaycastHit(e.clientX, e.clientY);
    if (!hit) {
      this.hoverOutline.visible = false;
      return;
    }
    const data = hit.object.userData;
    if (data.clickKind === 'tile' && data.surface !== 'water' && data.surface !== 'waterfall') {
      const wx = data.tx - HALF + 0.5;
      const wz = data.tz - HALF + 0.5;
      this.hoverOutline.position.set(wx, data.yTop + 0.14, wz);
      this.hoverOutline.visible = true;
      this.renderer.domElement.style.cursor = this.buildMode ? 'crosshair' : 'pointer';
    } else if (data.clickKind === 'station' || data.clickKind === 'natural') {
      this.hoverOutline.visible = false;
      this.renderer.domElement.style.cursor = 'pointer';
    } else {
      this.hoverOutline.visible = false;
      this.renderer.domElement.style.cursor = 'default';
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 || this.isZoomedDetail) return;
    const hit = this.getRaycastHit(e.clientX, e.clientY);
    if (!hit) return;
    const data = hit.object.userData;
    if (data.clickKind === 'station') {
      this.onClickCallback({ kind: 'station', building: data.building as PlacedBuilding });
    } else if (data.clickKind === 'natural') {
      this.onClickCallback({ kind: 'natural', zone: data.zone as GatherZone });
    } else if (data.clickKind === 'tile' && data.surface !== 'water' && data.surface !== 'waterfall') {
      const wx = data.tx - HALF + 0.5;
      const wz = data.tz - HALF + 0.5;
      this.movePioneerNear(wx, wz);
      this.onClickCallback({
        kind: 'empty_tile',
        tx: data.tx as number,
        tz: data.tz as number,
        screenX: e.clientX,
        screenY: e.clientY,
      });
    }
  };

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / Math.max(1, h);
    this.camera.left = (-this.frustumSize * aspect) / 2;
    this.camera.right = (this.frustumSize * aspect) / 2;
    this.camera.top = this.frustumSize / 2;
    this.camera.bottom = -this.frustumSize / 2;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private spawnDust(x: number, y: number, z: number): void {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.12, 0.12),
      new THREE.MeshBasicMaterial({ color: 0xe3dac6, transparent: true, opacity: 0.72 })
    );
    m.position.set(x, y + 0.08, z);
    this.rootGroup.add(m);
    this.dustParticles.push({ mesh: m, life: 0.5 });
  }

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    const sec = now * 0.001;

    // Smooth camera lerp
    this.camTarget.lerp(this.camDesiredTarget, Math.min(1, dt * 6));
    this.camZoom += (this.camDesiredZoom - this.camZoom) * Math.min(1, dt * 6);
    this.camera.zoom = this.camZoom;
    this.camera.position.set(this.camTarget.x + 22, this.camTarget.y + 20, this.camTarget.z + 22);
    this.camera.lookAt(this.camTarget);
    this.camera.updateProjectionMatrix();

    // Autonomous hopping pioneer
    const dx = this.pioneerTarget.x - this.pioneerPos.x;
    const dz = this.pioneerTarget.z - this.pioneerPos.z;
    const dist = Math.hypot(dx, dz);
    const groundY = this.getSurfaceYAtWorld(this.pioneerPos.x, this.pioneerPos.z);

    if (dist > 0.08) {
      const speed = 2.2;
      const step = Math.min(dist, speed * dt);
      this.pioneerPos.x += (dx / dist) * step;
      this.pioneerPos.z += (dz / dist) * step;
      this.pioneerYaw = Math.atan2(dx, dz);
      this.walkClock += dt * 11;
      const hop = Math.abs(Math.sin(this.walkClock)) * 0.14;
      this.pioneerGroup.position.set(this.pioneerPos.x, groundY + hop, this.pioneerPos.z);
      this.pioneerGroup.rotation.y = this.pioneerYaw;
      if (this.pioneerLeftLeg && this.pioneerRightLeg && this.pioneerLeftArm && this.pioneerRightArm) {
        const swing = Math.sin(this.walkClock) * 0.48;
        this.pioneerLeftLeg.rotation.x = swing;
        this.pioneerRightLeg.rotation.x = -swing;
        this.pioneerLeftArm.rotation.x = -swing * 0.72;
        this.pioneerRightArm.rotation.x = swing * 0.72;
      }
      if (Math.random() < dt * 7) {
        this.spawnDust(this.pioneerPos.x, groundY, this.pioneerPos.z);
      }
    } else {
      this.pioneerGroup.position.set(this.pioneerPos.x, groundY + Math.sin(sec * 2.5) * 0.018, this.pioneerPos.z);
      if (this.focusLookAt) {
        this.pioneerYaw = Math.atan2(
          this.focusLookAt.x - this.pioneerPos.x,
          this.focusLookAt.z - this.pioneerPos.z
        );
        this.pioneerGroup.rotation.y = this.pioneerYaw;
      }
      this.wanderTimer -= dt;
      if (this.wanderTimer <= 0 && !this.isZoomedDetail) {
        this.wanderTimer = 3.2 + Math.random() * 3.5;
        const safeZ = Math.random() < 0.45 ? 3 + Math.random() * 2.2 : 10.2 + Math.random() * 3.2;
        const safeX = 3 + Math.random() * 9.5;
        const wx = safeX - HALF + 0.5;
        const wz = safeZ - HALF + 0.5;
        this.pioneerTarget.set(wx, this.getSurfaceYAtWorld(wx, wz), wz);
      }
    }

    // Foot dust fade
    for (let i = this.dustParticles.length - 1; i >= 0; i--) {
      const dp = this.dustParticles[i];
      dp.life -= dt;
      dp.mesh.position.y += dt * 0.35;
      dp.mesh.scale.setScalar(Math.max(0.01, dp.life * 1.6));
      if (dp.life <= 0) {
        this.rootGroup.remove(dp.mesh);
        this.dustParticles.splice(i, 1);
      }
    }

    // Water ripples & waterfall spray
    for (const wm of this.waterMeshes) {
      wm.mesh.position.y = wm.baseY + Math.sin(sec * 2.4 + wm.mesh.position.x * 0.75 + wm.mesh.position.z * 0.5) * 0.022;
    }
    for (const wp of this.waterfallParticles) {
      const t = (sec * 1.8 + wp.phase) % 1;
      wp.mesh.position.set(wp.baseX + t * 0.25, wp.baseY + Math.sin(t * Math.PI) * 0.24, wp.baseZ);
      wp.mesh.scale.setScalar(0.14 * (1 - t * 0.6));
    }

    // Fire & smoke
    for (const fp of this.fireParticles) {
      const cycle = ((sec * fp.speed + fp.phase) % 1.4) / 1.4;
      fp.mesh.position.y = fp.baseY + cycle * (fp.isSmoke ? 1.55 : 0.6);
      fp.mesh.scale.setScalar(fp.isSmoke ? 0.16 + cycle * 0.18 : 0.16 * (1 - cycle * 0.55));
    }
    if (this.fireLight.intensity > 0) {
      this.fireLight.intensity = 2.5 + Math.sin(sec * 15) * 0.3;
    }

    this.renderer.render(this.scene, this.camera);
  };

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.dispose();
  }
}
