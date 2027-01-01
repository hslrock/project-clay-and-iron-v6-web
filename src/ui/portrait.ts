/** Renders a crisp shaded 32x32 voxel-art bust portrait matching image.png quality across eras & seasons. */
export function renderPioneerPortraitSvg(stage: 0 | 1 | 2 | 3, winter: boolean): string {
  const bgTop = winter ? '#3c4e5c' : '#3d4c4d';
  const bgBot = winter ? '#2a3742' : '#2d393a';
  const tunic = winter ? '#6c5440' : stage === 0 ? '#bda17b' : stage === 1 ? '#8c5c36' : stage === 2 ? '#9c6535' : '#503728';
  const tunicHi = winter ? '#856a52' : stage === 0 ? '#d2b892' : stage === 1 ? '#a87246' : stage === 2 ? '#b87b46' : '#6b4c39';
  const tunicDk = winter ? '#4d3a2c' : stage === 0 ? '#8c7252' : stage === 1 ? '#613c21' : stage === 2 ? '#6d4420' : '#332218';

  const hatSvg = winter
    ? `
      <rect x="6" y="4" width="20" height="17" fill="#d4cab5"/>
      <rect x="8" y="6" width="16" height="14" fill="#594333"/>
      <rect x="6" y="4" width="20" height="2" fill="#ece4d3"/>
    `
    : stage >= 2
      ? `
        <rect x="2" y="8" width="28" height="3" fill="#d8b86a"/>
        <rect x="2" y="10" width="28" height="1" fill="#a88642"/>
        <rect x="7" y="4" width="18" height="4" fill="#c7a150"/>
        <rect x="7" y="4" width="18" height="1" fill="#ebd28c"/>
        <rect x="7" y="7" width="18" height="1" fill="#875d2b"/>
      `
      : '';

  const gearSvg =
    stage === 1
      ? `<rect x="9" y="22" width="3" height="10" fill="#573922"/><rect x="11" y="25" width="2" height="2" fill="#d6be86"/>`
      : stage === 3
        ? `<rect x="10" y="23" width="12" height="9" fill="#3a271c"/><rect x="15" y="24" width="2" height="3" fill="#d97b43"/>`
        : '';

  return `
    <svg viewBox="0 0 32 32" class="portrait-svg" shape-rendering="crispEdges" aria-hidden="true">
      <rect width="32" height="18" fill="${bgTop}"/>
      <rect y="18" width="32" height="14" fill="${bgBot}"/>
      <!-- Shoulders / Tunic with voxel left-light / right-shade -->
      <rect x="6" y="22" width="20" height="10" fill="${tunic}"/>
      <rect x="6" y="22" width="5" height="10" fill="${tunicHi}"/>
      <rect x="22" y="22" width="4" height="10" fill="${tunicDk}"/>
      <rect x="12" y="20" width="8" height="4" fill="#d6a074"/>
      <rect x="12" y="20" width="8" height="1" fill="#b57d54"/>
      ${gearSvg}
      <!-- Sculpted Head with 3D side shading -->
      <rect x="9" y="8" width="14" height="13" fill="#eab98e"/>
      <rect x="9" y="8" width="3" height="13" fill="#f5cc9f"/>
      <rect x="20" y="9" width="3" height="12" fill="#d49c70"/>
      <rect x="9" y="20" width="14" height="1" fill="#c28a60"/>
      <!-- Sculpted Hair with bangs & rim highlight -->
      <rect x="8" y="6" width="16" height="5" fill="#523622"/>
      <rect x="9" y="6" width="12" height="2" fill="#6b4930"/>
      <rect x="8" y="9" width="2" height="7" fill="#523622"/>
      <rect x="22" y="9" width="2" height="7" fill="#3a2415"/>
      <rect x="10" y="10" width="3" height="2" fill="#523622"/>
      <rect x="17" y="10" width="4" height="2" fill="#523622"/>
      <!-- Crisp Eyes & Nose voxel -->
      <rect x="12" y="13" width="2" height="3" fill="#1e1714"/>
      <rect x="18" y="13" width="2" height="3" fill="#1e1714"/>
      <rect x="15" y="16" width="2" height="1" fill="#cc9366"/>
      ${stage >= 3 ? '<rect x="10" y="17" width="12" height="4" fill="#4f3420"/>' : ''}
      ${hatSvg}
    </svg>
  `;
}
