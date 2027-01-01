import * as THREE from 'three';
import { GameState, getCalendar, getPioneerStage, PlacedBuilding } from '../state/gameState';
import { StationType } from '../data/buildings';
import { GatherZone } from '../puzzles/minesweeper';

export type VoxelClickEvent =
  | { kind: 'empty_tile'; tx: number; tz: number; screenX: number; screenY: number }
  | { kind: 'station'; building: PlacedBuilding }
  | { kind: 'natural'; zone: GatherZone };

const GRID = 12;
const HALF = GRID / 2;

interface TileMeta {
  tx: number;
  tz: number;
  surface: 'grass' | 'water' | 'clay_bank' | 'rock' | 'forest_edge';
  yTop: number;
}

function makeMat(hex: number, extra: THREE.MeshLambertMaterialParameters = {}): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({ color: hex, ...extra });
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
  private waterMeshes: THREE.Mesh[] = [];
  private dustParticles: Array<{ mesh: THREE.Mesh; life: number }> = [];

  private tiles: TileMeta[][] = [];
  private pioneerPos = new THREE.Vector3(-1.5, 1.0, 0.5);
  private pioneerTarget = new THREE.Vector3(-1.5, 1.0, 0.5);
  private pioneerYaw = 0.6;
  private wanderTimer = 2.5;
  private walkClock = 0;
  private pioneerLeftLeg: THREE.Object3D | null = null;
  private pioneerRightLeg: THREE.Object3D | null = null;
  private pioneerLeftArm: THREE.Object3D | null = null;
  private pioneerRightArm: THREE.Object3D | null = null;

  private camTarget = new THREE.Vector3(0, 0.4, 0);
  private camDesiredTarget = new THREE.Vector3(0, 0.4, 0);
  private camZoom = 1.0;
  private camDesiredZoom = 1.0;
  private frustumSize = 15.5;

  private sunLight: THREE.DirectionalLight;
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
      120
    );
    this.camera.position.set(18, 17, 18);
    this.camera.lookAt(this.camTarget);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // Lighting — soft matte warm daylight matching canonical voxel anchor
    this.hemiLight = new THREE.HemisphereLight(0xd9ecf7, 0x6f5a44, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff2dc, 1.3);
    this.sunLight.position.set(12, 22, 8);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 50;
    const d = 12;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    this.fireLight = new THREE.PointLight(0xff8c2b, 0, 7, 1.6);
    this.fireLight.position.set(0, 1.6, 0);
    this.scene.add(this.fireLight);

    this.scene.add(this.rootGroup);
    this.rootGroup.add(this.terrainGroup, this.naturalGroup, this.buildingGroup, this.particleGroup, this.pioneerGroup);

    // Glowing amber selection wireframe cube
    const boxGeo = new THREE.BoxGeometry(1.02, 0.25, 1.02);
    const edges = new THREE.EdgesGeometry(boxGeo);
    this.hoverOutline = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0xf0b24a, transparent: true, opacity: 0.95 })
    );
    this.hoverOutline.visible = false;
    this.rootGroup.add(this.hoverOutline);

    this.initTileLayout();
    this.buildTerrain('spring');
    this.buildNaturalProps('spring');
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
      this.camDesiredTarget.set(0, 0.4, 0);
      this.camDesiredZoom = 1.0;
      return;
    }
    this.isZoomedDetail = true;
    const wx = building.tx - HALF + 0.5;
    const wz = building.tz - HALF + 0.5;
    // Offset slightly left so the right-side control panel never overlaps the zoomed voxel station!
    this.camDesiredTarget.set(wx + 0.9, 0.9, wz - 0.6);
    this.camDesiredZoom = 2.05;
    this.movePioneerNear(wx, wz);
  }

  public syncState(state: GameState): void {
    const cal = getCalendar(state);
    const stage = getPioneerStage(state);
    const bSig = state.buildings.map((b) => `${b.type}@${b.tx},${b.tz}`).join('|') + `|r:${!!state.retting}|k:${state.kiln?.firingState ?? 'n'}|c:${state.charcoal?.phase ?? 'n'}`;

    if (this.lastSeason !== cal.season) {
      this.lastSeason = cal.season;
      this.buildTerrain(cal.season);
      this.buildNaturalProps(cal.season);
      this.updateAtmosphere(cal.season, state.weather);
    } else {
      this.updateAtmosphere(cal.season, state.weather);
    }

    if (this.lastStage !== stage || this.lastSeason === 'winter') {
      this.lastStage = stage;
      this.buildPioneer(stage, cal.season === 'winter');
    }

    if (this.lastBuildingsSig !== bSig || this.lastHearthLit !== state.hearthLit) {
      this.lastBuildingsSig = bSig;
      this.lastHearthLit = state.hearthLit;
      this.rebuildBuildings(state);
    }
  }

  private updateAtmosphere(season: string, weather: string): void {
    const el = this.container;
    if (weather === 'rain') {
      el.style.background = 'linear-gradient(160deg, #7d8e99 0%, #99a6ad 55%, #b2b8b5 100%)';
      this.sunLight.intensity = 0.85;
      this.hemiLight.intensity = 0.95;
    } else if (season === 'winter') {
      el.style.background = 'linear-gradient(160deg, #9fb2c4 0%, #c4d2de 55%, #dfe7ee 100%)';
      this.sunLight.intensity = 1.15;
      this.sunLight.color.setHex(0xeef6ff);
    } else if (season === 'autumn') {
      el.style.background = 'linear-gradient(160deg, #d7d0be 0%, #e7dcc6 55%, #f0e6d2 100%)';
      this.sunLight.intensity = 1.32;
      this.sunLight.color.setHex(0xffe7c2);
    } else {
      el.style.background = 'linear-gradient(160deg, #cde0e6 0%, #e2ece8 52%, #f1efe4 100%)';
      this.sunLight.intensity = 1.32;
      this.sunLight.color.setHex(0xfff2dc);
    }
  }

  private initTileLayout(): void {
    this.tiles = [];
    for (let tx = 0; tx < GRID; tx++) {
      const col: TileMeta[] = [];
      for (let tz = 0; tz < GRID; tz++) {
        // River flows cleanly through tz = 5..7 (matching the canonical Day 1 floating riverbank!)
        let surface: TileMeta['surface'] = 'grass';
        let yTop = 0.9;
        if (tz >= 5 && tz <= 6) {
          surface = 'water';
          yTop = 0.45;
        } else if (tz === 4 || tz === 7) {
          surface = 'clay_bank';
          yTop = 0.82;
        } else if (tx <= 3 && tz <= 2) {
          // Slight terraced hill on back-left for flint rock & pines
          yTop = 1.25;
          surface = tx === 2 && tz === 1 ? 'rock' : 'grass';
        }
        col.push({ tx, tz, surface, yTop });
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

    const grassColors =
      season === 'winter'
        ? [0xdbe5ec, 0xcfdbe4]
        : season === 'autumn'
          ? [0xb58e48, 0xa87e3c]
          : [0x82a653, 0x769948];
    const clayColor = season === 'winter' ? 0x8f7c6b : 0xa56d48;
    const soilColor = 0x85583a;
    const bedrockColor = 0x717880;
    const waterColor = season === 'winter' ? 0x9fc6da : 0x5c94b3;

    const unitBox = new THREE.BoxGeometry(1, 1, 1);

    for (let tx = 0; tx < GRID; tx++) {
      for (let tz = 0; tz < GRID; tz++) {
        const meta = this.tiles[tx][tz];
        const wx = tx - HALF + 0.5;
        const wz = tz - HALF + 0.5;

        // Bedrock bottom layer
        const rock = new THREE.Mesh(unitBox, makeMat(bedrockColor));
        rock.scale.set(1, 0.7, 1);
        rock.position.set(wx, -0.85, wz);
        rock.receiveShadow = true;
        this.terrainGroup.add(rock);

        // Earth cutaway middle layer
        const dirt = new THREE.Mesh(unitBox, makeMat(soilColor));
        dirt.scale.set(1, 0.85, 1);
        dirt.position.set(wx, -0.075, wz);
        dirt.receiveShadow = true;
        this.terrainGroup.add(dirt);

        if (meta.surface === 'water') {
          // Riverbed gravel + translucent water cube
          const bed = new THREE.Mesh(unitBox, makeMat(0x6c655a));
          bed.scale.set(1, 0.2, 1);
          bed.position.set(wx, 0.2, wz);
          this.terrainGroup.add(bed);

          const water = new THREE.Mesh(
            unitBox,
            new THREE.MeshLambertMaterial({
              color: waterColor,
              transparent: true,
              opacity: season === 'winter' ? 0.86 : 0.72,
            })
          );
          water.scale.set(1, 0.36, 1);
          water.position.set(wx, 0.45, wz);
          water.receiveShadow = true;
          water.userData = { clickKind: 'natural', zone: 'river' as GatherZone };
          this.terrainGroup.add(water);
          this.waterMeshes.push(water);
          this.tileMeshes.push(water);
        } else {
          const checker = (tx + tz) % 2;
          const topColor = meta.surface === 'clay_bank' ? clayColor : grassColors[checker];
          const topH = meta.yTop - 0.35;
          const top = new THREE.Mesh(unitBox, makeMat(topColor));
          top.scale.set(1, topH, 1);
          top.position.set(wx, 0.35 + topH / 2, wz);
          top.receiveShadow = true;
          top.castShadow = true;
          top.userData = { clickKind: 'tile', tx, tz, surface: meta.surface, yTop: meta.yTop };
          this.terrainGroup.add(top);
          this.tileMeshes.push(top);
        }
      }
    }
  }

  private addVoxelTree(parent: THREE.Group, wx: number, baseY: number, wz: number, scale: number, season: string): void {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.9, 0.36), makeMat(0x634025));
    trunk.position.y = 0.45;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);

    const leafPalette =
      season === 'winter'
        ? [0x53734a, 0xdde7ef]
        : season === 'autumn'
          ? [0xba7932, 0xd1943b]
          : [0x4c783b, 0x5c8c46];

    const tiers = [
      { y: 1.05, s: 1.25, h: 0.45 },
      { y: 1.48, s: 0.95, h: 0.45 },
      { y: 1.9, s: 0.62, h: 0.42 },
      { y: 2.25, s: 0.32, h: 0.34 },
    ];
    tiers.forEach((tier, idx) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(tier.s, tier.h, tier.s),
        makeMat(leafPalette[idx % leafPalette.length])
      );
      m.position.y = tier.y;
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData = { clickKind: 'natural', zone: 'forest' as GatherZone };
      g.add(m);
      this.interactableMeshes.push(m);
    });

    g.scale.setScalar(scale);
    g.position.set(wx, baseY, wz);
    parent.add(g);
  }

  private buildNaturalProps(season: string): void {
    this.clearGroup(this.naturalGroup);
    this.interactableMeshes = [];

    // Pine trees around perimeter (clicking opens Forest gathering!)
    const trees: Array<[number, number, number]> = [
      [0, 1, 0.95],
      [1, 0, 1.15],
      [3, 0, 0.88],
      [10, 1, 0.92],
      [11, 8, 1.0],
      [0, 9, 0.9],
    ];
    for (const [tx, tz, sc] of trees) {
      const meta = this.tiles[tx][tz];
      this.addVoxelTree(this.naturalGroup, tx - HALF + 0.5, meta.yTop, tz - HALF + 0.5, sc, season);
    }

    // Flint / Quarry boulder on upper terrace (clicking opens Mine / Quarry!)
    const rockMeta = this.tiles[2][1];
    const rockGroup = new THREE.Group();
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.85), makeMat(0x7c838a));
    b1.position.y = 0.36;
    b1.castShadow = true;
    b1.receiveShadow = true;
    b1.userData = { clickKind: 'natural', zone: 'mine' as GatherZone };
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.58), makeMat(0x636a71));
    b2.position.set(0.22, 0.58, -0.15);
    b2.castShadow = true;
    b2.userData = { clickKind: 'natural', zone: 'mine' as GatherZone };
    // Tiny glinting pyrite speck on the boulder
    const speck = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), makeMat(0xd4af37));
    speck.position.set(0.45, 0.42, 0.36);
    rockGroup.add(b1, b2, speck);
    rockGroup.position.set(2 - HALF + 0.5, rockMeta.yTop, 1 - HALF + 0.5);
    this.naturalGroup.add(rockGroup);
    this.interactableMeshes.push(b1, b2);

    // Wild berry bush (clicking opens Forest!)
    const bushMeta = this.tiles[8][9];
    const bush = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.58, 0.75), makeMat(0x477336));
    bush.position.set(8 - HALF + 0.5, bushMeta.yTop + 0.29, 9 - HALF + 0.5);
    bush.castShadow = true;
    bush.userData = { clickKind: 'natural', zone: 'forest' as GatherZone };
    this.naturalGroup.add(bush);
    this.interactableMeshes.push(bush);

    const berryOffsets = [
      [0.39, 0.1, 0.12],
      [-0.39, 0.05, -0.1],
      [0.1, 0.31, 0.15],
      [-0.12, 0.12, 0.39],
    ];
    for (const [bx, by, bz] of berryOffsets) {
      const berry = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), makeMat(0xc93b3b));
      berry.position.set(bush.position.x + bx, bush.position.y + by, bush.position.z + bz);
      this.naturalGroup.add(berry);
    }

    // Cattail reeds along riverbank
    const reedCoords: Array<[number, number]> = [
      [2, 4],
      [3, 7],
      [8, 4],
      [9, 7],
    ];
    for (const [rx, rz] of reedCoords) {
      const wx = rx - HALF + 0.5;
      const wz = rz - HALF + 0.5;
      for (let i = 0; i < 3; i++) {
        const stem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.08), makeMat(0x557537));
        stem.position.set(wx + (i - 1) * 0.18, 0.98, wz + (i % 2 === 0 ? 0.12 : -0.12));
        stem.castShadow = true;
        stem.userData = { clickKind: 'natural', zone: 'river' as GatherZone };
        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.12), makeMat(0x6b4328));
        tip.position.set(stem.position.x, stem.position.y + 0.3, stem.position.z);
        this.naturalGroup.add(stem, tip);
        this.interactableMeshes.push(stem);
      }
    }

    // Scattered dry sticks on grass
    const stickPositions: Array<[number, number, number]> = [
      [5, 3, 0.4],
      [6, 9, -0.7],
      [2, 8, 0.9],
    ];
    for (const [sx, sz, rot] of stickPositions) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.09, 0.1), makeMat(0x7a5130));
      st.position.set(sx - HALF + 0.5, this.tiles[sx][sz].yTop + 0.05, sz - HALF + 0.5);
      st.rotation.y = rot;
      st.castShadow = true;
      st.userData = { clickKind: 'natural', zone: 'forest' as GatherZone };
      this.naturalGroup.add(st);
      this.interactableMeshes.push(st);
    }
  }

  private buildPioneer(stage: 0 | 1 | 2 | 3, winter: boolean): void {
    this.clearGroup(this.pioneerGroup);

    const skinColor = 0xe8b98f;
    const hairColor = 0x523622;
    const tunicColor = winter ? 0x6f5843 : stage === 0 ? 0xb59b78 : stage === 1 ? 0x8f623d : stage === 2 ? 0x9c6536 : 0x543a29;

    const bodyRoot = new THREE.Group();

    // Legs
    const legGeo = new THREE.BoxGeometry(0.16, 0.28, 0.16);
    const legMat = makeMat(stage >= 2 ? 0x573b26 : 0x9a7b58);
    const lLeg = new THREE.Mesh(legGeo, legMat);
    lLeg.position.set(-0.1, 0.14, 0);
    lLeg.castShadow = true;
    const rLeg = new THREE.Mesh(legGeo, legMat);
    rLeg.position.set(0.1, 0.14, 0);
    rLeg.castShadow = true;
    this.pioneerLeftLeg = lLeg;
    this.pioneerRightLeg = rLeg;

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.38, 0.24), makeMat(tunicColor));
    torso.position.y = 0.46;
    torso.castShadow = true;

    // Arms
    const armGeo = new THREE.BoxGeometry(0.13, 0.32, 0.13);
    const armMat = makeMat(stage >= 1 ? tunicColor : skinColor);
    const lArm = new THREE.Mesh(armGeo, armMat);
    lArm.position.set(-0.27, 0.46, 0);
    lArm.castShadow = true;
    const rArm = new THREE.Mesh(armGeo, armMat);
    rArm.position.set(0.27, 0.46, 0);
    rArm.castShadow = true;
    this.pioneerLeftArm = lArm;
    this.pioneerRightArm = rArm;

    // Head
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.42), makeMat(skinColor));
    head.position.y = 0.86;
    head.castShadow = true;

    // Hair cap
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.45), makeMat(hairColor));
    hair.position.y = 1.02;
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 0.12), makeMat(hairColor));
    hairBack.position.set(0, 0.88, -0.18);

    // Eyes
    const eyeMat = makeMat(0x231d19);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.04), eyeMat);
    eyeL.position.set(-0.1, 0.86, 0.21);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.04), eyeMat);
    eyeR.position.set(0.1, 0.86, 0.21);

    bodyRoot.add(lLeg, rLeg, torso, lArm, rArm, head, hair, hairBack, eyeL, eyeR);

    // Stage evolution accessories
    if (stage >= 2 && !winter) {
      // Woven straw hat
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.72), makeMat(0xd6b76c));
      brim.position.y = 1.08;
      brim.castShadow = true;
      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.42), makeMat(0xc7a356));
      crown.position.y = 1.18;
      bodyRoot.add(brim, crown);

      // Reed back basket
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.18), makeMat(0xb89658));
      pack.position.set(0, 0.5, -0.2);
      pack.castShadow = true;
      bodyRoot.add(pack);
    }

    if (winter) {
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.46, 0.48), makeMat(0xc9bfa9));
      hood.position.set(0, 0.89, -0.02);
      bodyRoot.add(hood);
    }

    if (stage === 3) {
      // Copper axe in right hand!
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.06), makeMat(0x694224));
      handle.position.set(0.32, 0.42, 0.16);
      handle.rotation.x = 0.6;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.22), makeMat(0xd97642));
      blade.position.set(0.32, 0.56, 0.28);
      bodyRoot.add(handle, blade);
    }

    this.pioneerGroup.add(bodyRoot);
    this.pioneerGroup.position.copy(this.pioneerPos);
  }

  private rebuildBuildings(state: GameState): void {
    this.clearGroup(this.buildingGroup);
    this.clearGroup(this.particleGroup);
    this.fireParticles = [];
    this.fireLight.intensity = 0;

    for (const b of state.buildings) {
      const meta = this.tiles[b.tx]?.[b.tz];
      const baseY = meta ? meta.yTop : 0.9;
      const wx = b.tx - HALF + 0.5;
      const wz = b.tz - HALF + 0.5;
      const g = this.createStationMesh(b.type, state);
      g.position.set(wx, baseY, wz);
      g.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          obj.userData = { clickKind: 'station', building: b };
        }
      });
      this.buildingGroup.add(g);

      // Add live voxel fire/smoke particles for active thermal stations
      if ((b.type === 'hearth' && state.hearthLit) || b.type === 'pit_kiln' || b.type === 'copper_furnace') {
        this.fireLight.position.set(wx, baseY + 1.2, wz);
        this.fireLight.intensity = 2.4;
        for (let i = 0; i < 6; i++) {
          const isSmoke = i >= 3;
          const p = new THREE.Mesh(
            new THREE.BoxGeometry(isSmoke ? 0.18 : 0.14, isSmoke ? 0.18 : 0.18, isSmoke ? 0.18 : 0.14),
            makeMat(isSmoke ? 0xcbd1d6 : i % 2 === 0 ? 0xff7b1c : 0xffcc33, {
              transparent: true,
              opacity: isSmoke ? 0.65 : 0.95,
            })
          );
          const py = baseY + (b.type === 'pit_kiln' ? 1.15 : 0.45);
          p.position.set(wx + (Math.random() - 0.5) * 0.25, py, wz + (Math.random() - 0.5) * 0.25);
          this.particleGroup.add(p);
          this.fireParticles.push({
            mesh: p,
            baseY: py,
            speed: isSmoke ? 0.55 + Math.random() * 0.35 : 0.9 + Math.random() * 0.5,
            phase: Math.random() * Math.PI * 2,
            isSmoke,
          });
        }
      }
    }
  }

  private createStationMesh(type: StationType, state: GameState): THREE.Group {
    const g = new THREE.Group();
    if (type === 'hearth') {
      // Stone ring + crossed logs
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.22), makeMat(0x7c8288));
        st.position.set(Math.cos(ang) * 0.36, 0.09, Math.sin(ang) * 0.36);
        g.add(st);
      }
      const log1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.12), makeMat(0x5c3a21));
      log1.position.y = 0.12;
      log1.rotation.y = 0.6;
      const log2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.12), makeMat(0x4e301b));
      log2.position.y = 0.16;
      log2.rotation.y = -0.6;
      g.add(log1, log2);
      if (state.hearthLit) {
        const ember = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.26), makeMat(0xff7711));
        ember.position.y = 0.26;
        g.add(ember);
      }
    } else if (type === 'workbench') {
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.72), makeMat(0x8c5e35));
      top.position.y = 0.56;
      g.add(top);
      for (const lx of [-0.36, 0.36]) {
        for (const lz of [-0.25, 0.25]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.14), makeMat(0x6b4525));
          leg.position.set(lx, 0.26, lz);
          g.add(leg);
        }
      }
      // Flint core block on top
      const flint = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.32), makeMat(0x5f666f));
      flint.position.set(0, 0.72, 0);
      const resinBowl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.18), makeMat(0xd9962b));
      resinBowl.position.set(0.3, 0.69, -0.14);
      g.add(flint, resinBowl);
    } else if (type === 'retting_pool') {
      // Stone-lined basin matching reference image_2!
      const frameN = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.16), makeMat(0x8c9299));
      frameN.position.set(0, 0.12, -0.47);
      const frameS = frameN.clone();
      frameS.position.z = 0.47;
      const frameW = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.8), makeMat(0x8c9299));
      frameW.position.set(-0.47, 0.12, 0);
      const frameE = frameW.clone();
      frameE.position.x = 0.47;
      const poolWater = new THREE.Mesh(
        new THREE.BoxGeometry(0.78, 0.16, 0.78),
        makeMat(0x689eb5, { transparent: true, opacity: 0.82 })
      );
      poolWater.position.y = 0.1;
      g.add(frameN, frameS, frameW, frameE, poolWater);
      // Soaking bast bark bundles
      const bundle = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.22), makeMat(state.retting ? 0xd2b372 : 0x997949));
      bundle.position.set(0, 0.18, 0);
      g.add(bundle);
    } else if (type === 'pit_house') {
      // Semi-subterranean timber + turf roof + stone chimney
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.8, 1.35), makeMat(0x70492b));
      wall.position.y = 0.4;
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.08), makeMat(0x4a2f1a));
      door.position.set(0, 0.28, 0.68);
      const roof1 = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.28, 1.52), makeMat(0x65853d));
      roof1.position.y = 0.92;
      const roof2 = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.26, 1.12), makeMat(0x779948));
      roof2.position.y = 1.18;
      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.65, 0.32), makeMat(0x888f96));
      chimney.position.set(-0.42, 1.35, -0.25);
      g.add(wall, door, roof1, roof2, chimney);
    } else if (type === 'pit_kiln') {
      // Stepped terracotta dome pit-kiln
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.36, 1.05), makeMat(0xb8744a));
      base.position.y = 0.18;
      const mid = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.36, 0.84), makeMat(0xc47e52));
      mid.position.y = 0.54;
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.28, 0.52), makeMat(0xb56e43));
      top.position.y = 0.86;
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.14), makeMat(0xff8022));
      glow.position.set(0, 0.2, 0.48);
      g.add(base, mid, top, glow);
    } else if (type === 'root_cellar') {
      const mound = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 1.1), makeMat(0x7a5738));
      mound.position.y = 0.11;
      const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.75), makeMat(0x8c5e35));
      hatch.position.y = 0.26;
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.08), makeMat(0x4b5159));
      latch.position.set(0.2, 0.34, 0);
      g.add(mound, hatch, latch);
    } else if (type === 'copper_furnace') {
      // Stone tuyere furnace + green malachite ore glow + bellows
      const furnace = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.82, 0.88), makeMat(0x7d848c));
      furnace.position.y = 0.41;
      const molten = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.54), makeMat(0xff7718));
      molten.position.y = 0.82;
      const ore = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), makeMat(0x2e9e73));
      ore.position.set(0.1, 0.96, -0.05);
      const bellows = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.26, 0.32), makeMat(0x7d4c2a));
      bellows.position.set(-0.66, 0.22, 0);
      g.add(furnace, molten, ore, bellows);
    }
    return g;
  }

  private movePioneerNear(wx: number, wz: number): void {
    const clampedX = Math.max(-HALF + 1, Math.min(HALF - 1, wx + 0.6));
    const clampedZ = Math.max(-HALF + 1, Math.min(HALF - 1, wz + 0.6));
    this.pioneerTarget.set(clampedX, 0.9, clampedZ);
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
    if (data.clickKind === 'tile' && data.surface !== 'water') {
      const wx = data.tx - HALF + 0.5;
      const wz = data.tz - HALF + 0.5;
      this.hoverOutline.position.set(wx, data.yTop + 0.12, wz);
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
    } else if (data.clickKind === 'tile' && data.surface !== 'water') {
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
      new THREE.BoxGeometry(0.11, 0.11, 0.11),
      makeMat(0xdcd4c0, { transparent: true, opacity: 0.7 })
    );
    m.position.set(x, y + 0.08, z);
    this.rootGroup.add(m);
    this.dustParticles.push({ mesh: m, life: 0.55 });
  }

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    const sec = now * 0.001;

    // Smooth camera lerp for main camp <-> zoomed station detail
    this.camTarget.lerp(this.camDesiredTarget, Math.min(1, dt * 6));
    this.camZoom += (this.camDesiredZoom - this.camZoom) * Math.min(1, dt * 6);
    this.camera.zoom = this.camZoom;
    this.camera.position.set(this.camTarget.x + 18, this.camTarget.y + 16.5, this.camTarget.z + 18);
    this.camera.lookAt(this.camTarget);
    this.camera.updateProjectionMatrix();

    // Autonomous hopping voxel pioneer
    const dx = this.pioneerTarget.x - this.pioneerPos.x;
    const dz = this.pioneerTarget.z - this.pioneerPos.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.08) {
      const speed = 2.0;
      const step = Math.min(dist, speed * dt);
      this.pioneerPos.x += (dx / dist) * step;
      this.pioneerPos.z += (dz / dist) * step;
      this.pioneerYaw = Math.atan2(dx, dz);
      this.walkClock += dt * 11;
      const hop = Math.abs(Math.sin(this.walkClock)) * 0.14;
      this.pioneerGroup.position.set(this.pioneerPos.x, 0.9 + hop, this.pioneerPos.z);
      this.pioneerGroup.rotation.y = this.pioneerYaw;
      if (this.pioneerLeftLeg && this.pioneerRightLeg && this.pioneerLeftArm && this.pioneerRightArm) {
        const swing = Math.sin(this.walkClock) * 0.45;
        this.pioneerLeftLeg.rotation.x = swing;
        this.pioneerRightLeg.rotation.x = -swing;
        this.pioneerLeftArm.rotation.x = -swing * 0.7;
        this.pioneerRightArm.rotation.x = swing * 0.7;
      }
      if (Math.random() < dt * 7) {
        this.spawnDust(this.pioneerPos.x, 0.9, this.pioneerPos.z);
      }
    } else {
      // Gentle idle breathing bob
      this.pioneerGroup.position.set(this.pioneerPos.x, 0.9 + Math.sin(sec * 2.4) * 0.02, this.pioneerPos.z);
      this.wanderTimer -= dt;
      if (this.wanderTimer <= 0 && !this.isZoomedDetail) {
        this.wanderTimer = 3.2 + Math.random() * 3.5;
        // Pick a safe non-water tile to stroll to
        const safeZ = Math.random() < 0.5 ? 2 + Math.random() * 2.1 : 7.5 + Math.random() * 2.5;
        const safeX = 2 + Math.random() * 7.5;
        this.pioneerTarget.set(safeX - HALF + 0.5, 0.9, safeZ - HALF + 0.5);
      }
    }

    // Update foot dust particles
    for (let i = this.dustParticles.length - 1; i >= 0; i--) {
      const dp = this.dustParticles[i];
      dp.life -= dt;
      dp.mesh.position.y += dt * 0.35;
      dp.mesh.scale.setScalar(Math.max(0.01, dp.life * 1.5));
      if (dp.life <= 0) {
        this.rootGroup.remove(dp.mesh);
        this.dustParticles.splice(i, 1);
      }
    }

    // Water gentle ripple bob
    for (let i = 0; i < this.waterMeshes.length; i++) {
      const wm = this.waterMeshes[i];
      wm.position.y = 0.44 + Math.sin(sec * 2.2 + wm.position.x * 0.8 + wm.position.z * 0.5) * 0.025;
    }

    // Fire & smoke particles
    for (const fp of this.fireParticles) {
      const cycle = ((sec * fp.speed + fp.phase) % 1.4) / 1.4;
      fp.mesh.position.y = fp.baseY + cycle * (fp.isSmoke ? 1.35 : 0.55);
      fp.mesh.scale.setScalar(fp.isSmoke ? 0.6 + cycle * 0.7 : 1.0 - cycle * 0.6);
    }
    if (this.fireLight.intensity > 0) {
      this.fireLight.intensity = 2.2 + Math.sin(sec * 14) * 0.25;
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
