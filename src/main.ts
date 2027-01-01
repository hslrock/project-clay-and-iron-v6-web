import './styles.css';
import { createShowcaseHomesteadState, loadState } from './state/gameState';
import { VoxelScene } from './voxel/VoxelScene';
import { AppUI } from './ui/AppUI';

const viewport = document.getElementById('voxel-viewport');
const hudRoot = document.getElementById('hud-root');

if (!viewport || !hudRoot) {
  throw new Error('Missing #voxel-viewport or #hud-root mount elements');
}

const params = new URLSearchParams(window.location.search);
const state = params.get('preset') === 'homestead' ? createShowcaseHomesteadState() : loadState();
let ui: AppUI | null = null;

const voxel = new VoxelScene(viewport, (ev) => {
  ui?.handleVoxelClick(ev);
});

ui = new AppUI(hudRoot, state, voxel);

const focusType = params.get('focus');
if (focusType) {
  const target = state.buildings.find((b) => b.type === focusType);
  if (target) {
    ui.handleVoxelClick({ kind: 'station', building: target });
  }
}
