// Stylized SVG landmark illustrations (local coords, origin at base centre).
// Returns markup strings usable in both the client and the preview renderer.

const G = {
  gateway: `
    <g stroke="#4a3b24" stroke-width="1.1">
      <rect x="-46" y="-6" width="92" height="36" fill="#d9c49a"/>
      <rect x="-46" y="-13" width="92" height="8" fill="#c8b184"/>
      <path d="M -16 30 L -16 -2 A 16 18 0 0 1 16 -2 L 16 30" fill="#8a6f45"/>
      <path d="M -38 30 L -38 8 A 8 9 0 0 1 -22 8 L -22 30" fill="#b89a66"/>
      <path d="M 22 30 L 22 8 A 8 9 0 0 1 38 8 L 38 30" fill="#b89a66"/>
      <circle cx="-40" cy="-17" r="5.5" fill="#c8b184"/>
      <circle cx="40" cy="-17" r="5.5" fill="#c8b184"/>
      <path d="M -9 -13 A 9 9 0 0 1 9 -13 L 9 -12 L -9 -12 Z" fill="#c8b184"/>
      <rect x="-2" y="-26" width="4" height="10" fill="#c8b184"/>
    </g>`,
  sealink: `
    <g fill="none">
      <path d="M -85 16 Q 0 2 85 16" stroke="#e3ddcc" stroke-width="5"/>
      <path d="M -85 16 Q 0 2 85 16" stroke="#9a8f76" stroke-width="5" stroke-dasharray="1 10" opacity=".5"/>
      <line x1="-30" y1="18" x2="-30" y2="-38" stroke="#e3ddcc" stroke-width="4"/>
      <line x1="30" y1="18" x2="30" y2="-38" stroke="#e3ddcc" stroke-width="4"/>
      <g stroke="#d5cdb8" stroke-width="1">
        <line x1="-30" y1="-34" x2="-72" y2="13"/><line x1="-30" y1="-26" x2="-58" y2="12"/><line x1="-30" y1="-18" x2="-44" y2="11"/>
        <line x1="-30" y1="-34" x2="12" y2="10"/><line x1="-30" y1="-26" x2="0" y2="10"/><line x1="-30" y1="-18" x2="-14" y2="11"/>
        <line x1="30" y1="-34" x2="72" y2="13"/><line x1="30" y1="-26" x2="58" y2="12"/><line x1="30" y1="-18" x2="44" y2="11"/>
        <line x1="30" y1="-34" x2="-12" y2="10"/><line x1="30" y1="-26" x2="0" y2="10"/><line x1="30" y1="-18" x2="14" y2="11"/>
      </g>
    </g>`,
  towers: `
    <g stroke="#3d4654" stroke-width="1">
      <rect x="-30" y="-26" width="12" height="26" fill="#5d6b80"/>
      <rect x="-15" y="-40" width="14" height="40" fill="#6e7d94"/>
      <rect x="2" y="-32" width="11" height="32" fill="#566378"/>
      <rect x="16" y="-20" width="12" height="20" fill="#66748a"/>
      <g fill="#cfd8e6">
        <rect x="-27" y="-22" width="2.5" height="2.5"/><rect x="-22" y="-16" width="2.5" height="2.5"/>
        <rect x="-11" y="-35" width="2.5" height="2.5"/><rect x="-6" y="-28" width="2.5" height="2.5"/><rect x="-11" y="-20" width="2.5" height="2.5"/>
        <rect x="5" y="-27" width="2.5" height="2.5"/><rect x="9" y="-18" width="2.5" height="2.5"/>
        <rect x="19" y="-15" width="2.5" height="2.5"/>
      </g>
    </g>`,
  palms: `
    <g>
      <path d="M 0 0 C -2 -8 -1 -16 2 -22" stroke="#7a5c34" stroke-width="2.4" fill="none"/>
      <g stroke="#4e8a3e" stroke-width="2" fill="none">
        <path d="M 2 -22 C -6 -26 -12 -24 -16 -19"/><path d="M 2 -22 C 10 -26 16 -24 20 -19"/>
        <path d="M 2 -22 C -2 -30 -8 -32 -13 -30"/><path d="M 2 -22 C 6 -30 12 -32 17 -30"/>
        <path d="M 2 -22 C 2 -30 3 -33 4 -35"/>
      </g>
      <path d="M 14 2 C 12 -5 13 -11 15 -15" stroke="#7a5c34" stroke-width="2" fill="none"/>
      <g stroke="#5a9a48" stroke-width="1.7" fill="none">
        <path d="M 15 -15 C 9 -18 5 -17 2 -13"/><path d="M 15 -15 C 21 -18 25 -17 28 -13"/>
        <path d="M 15 -15 C 13 -21 9 -23 5 -22"/><path d="M 15 -15 C 17 -21 21 -23 25 -22"/>
      </g>
    </g>`,
  flamingos: `
    <g fill="#f191b2" stroke="#d16f92" stroke-width=".6">
      <circle cx="-14" cy="0" r="3"/><circle cx="-6" cy="4" r="2.6"/><circle cx="2" cy="-1" r="3"/>
      <circle cx="10" cy="3" r="2.4"/><circle cx="17" cy="-2" r="2.8"/><circle cx="-2" cy="-6" r="2.2"/>
      <circle cx="8" cy="-7" r="2"/>
    </g>`,
  ferryboat: `
    <g>
      <path d="M -16 0 L 16 0 L 11 6 L -11 6 Z" fill="#3f4a58" stroke="#242c36" stroke-width="1"/>
      <rect x="-10" y="-7" width="20" height="7" rx="1.5" fill="#e9e4d8" stroke="#5b5142" stroke-width="1"/>
      <rect x="-3" y="-12" width="4" height="5" fill="#c0574f"/>
      <line x1="-22" y1="4" x2="-17" y2="4" stroke="rgba(255,255,255,.6)" stroke-width="1.5"/>
      <line x1="17" y1="5" x2="23" y2="5" stroke="rgba(255,255,255,.4)" stroke-width="1.5"/>
    </g>`,
  bigben: `
    <g stroke="#4a3b24" stroke-width="1">
      <rect x="-6" y="-42" width="12" height="42" fill="#c8b184"/>
      <rect x="-7.5" y="-50" width="15" height="9" fill="#b89a66"/>
      <circle cx="0" cy="-45.5" r="4.2" fill="#f4efdf"/>
      <line x1="0" y1="-45.5" x2="0" y2="-48.5" stroke="#4a3b24" stroke-width="1"/>
      <line x1="0" y1="-45.5" x2="2.4" y2="-45.5" stroke="#4a3b24" stroke-width="1"/>
      <path d="M -7.5 -50 L 0 -62 L 7.5 -50 Z" fill="#8a7048"/>
      <rect x="-2" y="-66" width="4" height="5" fill="#8a7048"/>
    </g>`,
  stpauls: `
    <g stroke="#4a3b24" stroke-width="1">
      <rect x="-26" y="-10" width="52" height="14" fill="#d9c49a"/>
      <rect x="-30" y="-13" width="8" height="17" fill="#c8b184"/>
      <rect x="22" y="-13" width="8" height="17" fill="#c8b184"/>
      <rect x="-13" y="-16" width="26" height="7" fill="#c8b184"/>
      <path d="M -12 -16 A 12 13 0 0 1 12 -16 Z" fill="#7d94a8"/>
      <rect x="-3.5" y="-33" width="7" height="5" fill="#c8b184"/>
      <path d="M -3.5 -33 L 0 -40 L 3.5 -33 Z" fill="#7d94a8"/>
      <g fill="#8a7048"><rect x="-22" y="-7" width="2.5" height="9"/><rect x="-15" y="-7" width="2.5" height="9"/><rect x="-8" y="-7" width="2.5" height="9"/><rect x="5.5" y="-7" width="2.5" height="9"/><rect x="12.5" y="-7" width="2.5" height="9"/><rect x="19.5" y="-7" width="2.5" height="9"/></g>
    </g>`,
  eye: `
    <g fill="none" stroke="#8a94a2" stroke-width="1.6">
      <circle cx="0" cy="-26" r="20"/>
      <circle cx="0" cy="-26" r="2.5" fill="#8a94a2"/>
      <g stroke-width="1">
        <line x1="0" y1="-46" x2="0" y2="-6"/><line x1="-20" y1="-26" x2="20" y2="-26"/>
        <line x1="-14" y1="-40" x2="14" y2="-12"/><line x1="14" y1="-40" x2="-14" y2="-12"/>
      </g>
      <path d="M -8 0 L 0 -26 L 8 0" stroke="#6d7684" stroke-width="2"/>
      <g fill="#e9e4d8" stroke="#6d7684" stroke-width=".8">
        <circle cx="0" cy="-46" r="2.2"/><circle cx="20" cy="-26" r="2.2"/><circle cx="-20" cy="-26" r="2.2"/>
        <circle cx="14" cy="-40" r="2.2"/><circle cx="-14" cy="-40" r="2.2"/><circle cx="14" cy="-12" r="2.2"/><circle cx="-14" cy="-12" r="2.2"/><circle cx="0" cy="-6" r="2.2"/>
      </g>
    </g>`,
  towerbridge: `
    <g stroke="#4a3b24" stroke-width="1">
      <line x1="-52" y1="2" x2="52" y2="2" stroke="#e3ddcc" stroke-width="4"/>
      <rect x="-34" y="-30" width="13" height="34" fill="#d9c49a"/>
      <rect x="21" y="-30" width="13" height="34" fill="#d9c49a"/>
      <path d="M -34 -30 L -27.5 -40 L -21 -30 Z" fill="#7d94a8"/>
      <path d="M 21 -30 L 27.5 -40 L 34 -30 Z" fill="#7d94a8"/>
      <line x1="-21" y1="-24" x2="21" y2="-24" stroke="#c8b184" stroke-width="2.5"/>
      <path d="M -21 -8 Q 0 4 21 -8" fill="none" stroke="#8aa0b8" stroke-width="1.6"/>
      <line x1="-52" y1="2" x2="-46" y2="-8" stroke="#8aa0b8" stroke-width="1.2"/>
      <line x1="52" y1="2" x2="46" y2="-8" stroke="#8aa0b8" stroke-width="1.2"/>
    </g>`,
  temple: `
    <g stroke="#4a3b24" stroke-width="1">
      <rect x="-14" y="-8" width="28" height="16" fill="#d9c49a"/>
      <path d="M -14 -8 L 0 -26 L 14 -8 Z" fill="#c0574f"/>
      <rect x="-2.5" y="-32" width="5" height="7" fill="#c8b184"/>
      <rect x="-4" y="-2" width="8" height="10" fill="#8a6f45"/>
    </g>`,
};

export function landmarkSVG(type) {
  return G[type] || "";
}
export const LANDMARK_TYPES = Object.keys(G);
