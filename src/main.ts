import './styles.css';
import { createShowcaseHomesteadState, IslandId, loadState, TimeOfDayMode } from './state/gameState';
import { VoxelScene } from './voxel/VoxelScene';
import { AppUI } from './ui/AppUI';

const viewport = document.getElementById('voxel-viewport');
const hudRoot = document.getElementById('hud-root');

if (!viewport || !hudRoot) {
  throw new Error('Missing #voxel-viewport or #hud-root mount elements');
}

const params = new URLSearchParams(window.location.search);
const preset = params.get('preset');
const islandParam = (params.get('island') === 'tundra' ? 'tundra' : 'riverbank') as IslandId;
const todParam = (['day', 'dusk', 'night'].includes(params.get('time') ?? '')
  ? params.get('time')
  : 'day') as TimeOfDayMode;

const state =
  preset === 'homestead'
    ? createShowcaseHomesteadState(Date.now(), islandParam, todParam)
    : loadState();

let ui: AppUI | null = null;

const voxel = new VoxelScene(viewport, (ev) => {
  ui?.handleVoxelClick(ev);
});

ui = new AppUI(hudRoot, state, voxel);

const focusType = params.get('focus');
if (focusType) {
  const target = state.islands[state.activeIsland].find((b) => b.type === focusType);
  if (target) {
    ui.handleVoxelClick({ kind: 'station', building: target });
  }
}

const modalParam = params.get('modal');
if (modalParam === 'tech' || modalParam === 'gather' || modalParam === 'bag' || modalParam === 'codex') {
  ui.openModalByName(modalParam);
}
