/** Renders a crisp voxel-pixel bust portrait matching the pioneer's current era & season. */
export function renderPioneerPortraitSvg(stage: 0 | 1 | 2 | 3, winter: boolean): string {
  const bg = winter ? '#3b4b59' : '#3a4648';
  const tunic = winter ? '#6e5742' : stage === 0 ? '#b89d7a' : stage === 1 ? '#8c5d37' : stage === 2 ? '#9a6434' : '#523828';
  const hatSvg =
    winter
      ? `<rect x="4" y="3" width="16" height="13" fill="#cfc5b0"/><rect x="6" y="5" width="12" height="10" fill="#5b4636"/>`
      : stage >= 2
        ? `<rect x="2" y="6" width="20" height="2" fill="#d8b86b"/><rect x="5" y="3" width="14" height="3" fill="#c7a252"/>`
        : '';
  const strapSvg =
    stage === 1
      ? `<rect x="7" y="16" width="2" height="6" fill="#5b3d24"/>`
      : stage === 3
        ? `<rect x="7" y="16" width="10" height="6" fill="#3e2a1e"/><rect x="11" y="17" width="2" height="2" fill="#d97b43"/>`
        : '';

  return `
    <svg viewBox="0 0 24 24" class="portrait-svg" shape-rendering="crispEdges" aria-hidden="true">
      <rect width="24" height="24" fill="${bg}"/>
      <!-- Shoulders / Tunic -->
      <rect x="5" y="16" width="14" height="8" fill="${tunic}"/>
      <rect x="9" y="15" width="6" height="3" fill="#d9a679"/>
      ${strapSvg}
      <!-- Head & Hair -->
      <rect x="7" y="6" width="10" height="10" fill="#e8ba90"/>
      <rect x="7" y="5" width="10" height="4" fill="#543824"/>
      <rect x="6" y="7" width="2" height="4" fill="#543824"/>
      <rect x="16" y="7" width="2" height="4" fill="#543824"/>
      <!-- Eyes -->
      <rect x="9" y="10" width="2" height="2" fill="#231c18"/>
      <rect x="14" y="10" width="2" height="2" fill="#231c18"/>
      <!-- Cheek shade -->
      <rect x="7" y="13" width="2" height="2" fill="#d49e72"/>
      ${stage >= 3 ? '<rect x="8" y="13" width="8" height="3" fill="#543824"/>' : ''}
      ${hatSvg}
    </svg>
  `;
}
