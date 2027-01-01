import { OutfitId } from '../state/gameState';

/** Renders a clean 3/4 isometric cute voxel bust portrait matching the smooth matte-clay diorama & wardrobe outfit. */
export function renderPioneerPortraitSvg(outfit: OutfitId, isTundra: boolean): string {
  const bgTop = isTundra ? '#344654' : '#2f3640';
  const bgBot = isTundra ? '#263440' : '#262c34';

  const tunic =
    outfit === 'parka'
      ? '#6e5844'
      : outfit === 'tunic'
        ? '#bfa47e'
        : outfit === 'poncho'
          ? '#9c6a42'
          : outfit === 'straw'
            ? '#8f6239'
            : '#6b4738';
  const tunicShade =
    outfit === 'parka'
      ? '#544132'
      : outfit === 'tunic'
        ? '#a18663'
        : outfit === 'poncho'
          ? '#7d5230'
          : outfit === 'straw'
            ? '#734d2c'
            : '#523428';

  const hatSvg =
    outfit === 'parka'
      ? `
      <rect x="6" y="4" width="20" height="4" fill="#ece5d6"/>
      <rect x="6" y="8" width="5" height="12" fill="#d6ccba"/>
      <rect x="21" y="8" width="4" height="12" fill="#ece5d6"/>
      <rect x="11" y="8" width="10" height="1" fill="#c7bc9f"/>
    `
      : outfit === 'straw'
        ? `
        <rect x="3" y="8" width="26" height="3" fill="#e6ca7e"/>
        <rect x="3" y="10" width="26" height="1" fill="#c7aa62"/>
        <rect x="7" y="4" width="18" height="4" fill="#d9b96e"/>
        <rect x="7" y="4" width="18" height="1" fill="#f0d998"/>
        <rect x="7" y="7" width="4" height="1" fill="#bfa058"/>
      `
        : '';

  const gearSvg =
    outfit === 'poncho'
      ? `<rect x="12" y="23" width="3" height="9" fill="#5c3d26"/><rect x="12" y="25" width="3" height="2" fill="#e6ca7e"/>`
      : outfit === 'shell'
        ? `
          <rect x="12" y="23" width="11" height="2" fill="#cc5d3b"/>
          <rect x="14" y="25" width="2" height="2" fill="#f5ecd9"/>
          <rect x="17" y="26" width="2" height="2" fill="#e5c158"/>
          <rect x="20" y="25" width="2" height="2" fill="#f5ecd9"/>
        `
        : '';

  return `
    <svg viewBox="0 0 32 32" class="portrait-svg" shape-rendering="crispEdges" aria-hidden="true">
      <rect width="32" height="17" fill="${bgTop}"/>
      <rect y="17" width="32" height="15" fill="${bgBot}"/>

      <!-- Clean 3/4 Isometric Shoulders & Cream Collar -->
      <rect x="7" y="23" width="5" height="9" fill="${tunicShade}"/>
      <rect x="12" y="23" width="13" height="9" fill="${tunic}"/>
      <rect x="12" y="21" width="9" height="3" fill="#e8dec8"/>
      <rect x="12" y="21" width="3" height="3" fill="#d1c6ad"/>
      <rect x="14" y="20" width="6" height="2" fill="#dba67b"/>
      ${gearSvg}

      <!-- 3/4 Isometric Chibi Voxel Head (Left shade plane + Bright front face, no nose clutter) -->
      <rect x="7" y="9" width="4" height="12" fill="#dba67b"/>
      <rect x="11" y="9" width="12" height="12" fill="#f3c59b"/>
      <rect x="11" y="20" width="12" height="1" fill="#e3b186"/>

      <!-- Crisp Espresso Vertical Eyes -->
      <rect x="14" y="13" width="2" height="3" fill="#231a16"/>
      <rect x="19" y="13" width="2" height="3" fill="#231a16"/>

      <!-- Neat Layered Chestnut Voxel Hair -->
      <rect x="7" y="6" width="16" height="4" fill="#5c3d26"/>
      <rect x="11" y="6" width="12" height="2" fill="#704c32"/>
      <rect x="7" y="9" width="3" height="7" fill="#472e1c"/>
      <rect x="10" y="9" width="2" height="3" fill="#5c3d26"/>
      <rect x="22" y="9" width="2" height="5" fill="#5c3d26"/>
      <rect x="12" y="10" width="4" height="1" fill="#5c3d26"/>
      <rect x="18" y="10" width="4" height="1" fill="#5c3d26"/>

      ${outfit === 'shell' ? '<rect x="12" y="8" width="10" height="1" fill="#cc5d3b"/>' : ''}
      ${hatSvg}
    </svg>
  `;
}
