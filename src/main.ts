import './styles.css';
import { loadState } from './state/gameState';
import { VoxelScene } from './voxel/VoxelScene';
import { AppUI } from './ui/AppUI';

const viewport = document.getElementById('voxel-viewport');
const hudRoot = document.getElementById('hud-root');

if (!viewport || !hudRoot) {
  throw new Error('Missing #voxel-viewport or #hud-root mount elements');
}

const state = loadState();
let ui: AppUI | null = null;

const voxel = new VoxelScene(viewport, (ev) => {
  ui?.handleVoxelClick(ev);
});

ui = new AppUI(hudRoot, state, voxel);
