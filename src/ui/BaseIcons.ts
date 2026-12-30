import { TIER_META } from '../shared/constants';
import type { FacilityId, ItemTier, LootCategory, VestId, WeaponModSlot } from '../shared/types';

export const UI_ICONS = {
  scrap: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
    <polygon points="8,1.5 13.8,4.8 13.8,11.2 8,14.5 2.2,11.2 2.2,4.8"/>
    <circle cx="8" cy="8" r="2.3"/>
  </svg>`,
  safeLock: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
    <path d="M8 1.6L13.2 3.8v4c0 3.3-2.2 5.7-5.2 6.7-3-1-5.2-3.4-5.2-6.7v-4L8 1.6z"/>
    <rect x="6" y="7.4" width="4" height="3.2" fill="currentColor" stroke="none"/>
    <path d="M6.8 7.4V6.2a1.2 1.2 0 0 1 2.4 0v1.2" stroke-width="1.2"/>
  </svg>`,
  warning: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
    <path d="M8 1.8L14.6 13.4H1.4L8 1.8z"/>
    <line x1="8" y1="6.1" x2="8" y2="9.7" stroke-width="1.6"/>
    <circle cx="8" cy="11.6" r="0.8" fill="currentColor" stroke="none"/>
  </svg>`,
  chevronRight: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
    <polyline points="6,3.5 10.5,8 6,12.5"/>
  </svg>`,
  chevronLeft: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
    <polyline points="10,3.5 5.5,8 10,12.5"/>
  </svg>`,
  fullscreen: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
    <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/>
  </svg>`,
  check: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
    <polyline points="3,8.5 6.4,11.8 13,4.5"/>
  </svg>`,
  box: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
    <rect x="2" y="3.5" width="12" height="9"/>
    <line x1="2" y1="6.8" x2="14" y2="6.8"/>
    <line x1="6.5" y1="9.2" x2="9.5" y2="9.2"/>
  </svg>`,
  crosshair: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
    <circle cx="8" cy="8" r="5"/>
    <line x1="8" y1="1" x2="8" y2="4"/>
    <line x1="8" y1="12" x2="8" y2="15"/>
    <line x1="1" y1="8" x2="4" y2="8"/>
    <line x1="12" y1="8" x2="15" y2="8"/>
  </svg>`,
} as const;

function slotStroke(
  slot: WeaponModSlot,
  equippedTier: ItemTier | null,
  selectedSlot?: WeaponModSlot | null
): { stroke: string; fill: string; marker: string } {
  if (selectedSlot === slot) {
    return { stroke: '#ff541c', fill: 'rgba(255, 84, 28, 0.22)', marker: '#ff541c' };
  }
  if (equippedTier) {
    const col = TIER_META[equippedTier].css;
    return { stroke: col, fill: `${col}26`, marker: col };
  }
  return {
    stroke: 'rgba(242, 237, 228, 0.34)',
    fill: 'rgba(242, 237, 228, 0.04)',
    marker: 'rgba(242, 237, 228, 0.42)',
  };
}

/**
 * CAD-style side profile vector schematic of the Type-89C Guaranteed Tactical Machine Gun.
 * Dynamically highlights & changes silhouettes across all 5 attachment zones.
 */
export function renderWeaponSchematicSvg(
  equippedMods: Record<WeaponModSlot, ItemTier | null>,
  selectedSlot?: WeaponModSlot | null
): string {
  const mCol = slotStroke('muzzle', equippedMods.muzzle, selectedSlot);
  const sCol = slotStroke('sight', equippedMods.sight, selectedSlot);
  const magCol = slotStroke('magazine', equippedMods.magazine, selectedSlot);
  const lCol = slotStroke('light', equippedMods.light, selectedSlot);
  const subCol = slotStroke('subweapon', equippedMods.subweapon, selectedSlot);

  const hasMuzzle = Boolean(equippedMods.muzzle);
  const hasSight = Boolean(equippedMods.sight);
  const hasMag = Boolean(equippedMods.magazine);
  const hasLight = Boolean(equippedMods.light);
  const hasSub = Boolean(equippedMods.subweapon);

  // Ruler ticks along baseline
  let ticks = '';
  for (let x = 24; x <= 496; x += 16) {
    const major = (x - 24) % 64 === 0;
    ticks += `<line x1="${x}" y1="158" x2="${x}" y2="${major ? 164 : 161}" stroke="rgba(242,237,228,${major ? 0.28 : 0.14})" stroke-width="1"/>`;
  }

  return `<svg viewBox="0 0 520 170" class="weapon-cad-svg" role="img" aria-label="Type-89C Tactical MG CAD schematic">
    <!-- Background datum lines -->
    <line x1="18" y1="74" x2="504" y2="74" stroke="rgba(242,237,228,0.08)" stroke-dasharray="4 4" stroke-width="1"/>
    <line x1="18" y1="158" x2="504" y2="158" stroke="rgba(242,237,228,0.16)" stroke-width="1"/>
    ${ticks}
    <text x="24" y="152" font-family="'Share Tech Mono', monospace" font-size="8.5" fill="rgba(242,237,228,0.34)" letter-spacing="1.2">TYPE-89C // STD ISSUE 5.56x45 // ZERO SPREAD</text>
    <text x="496" y="152" text-anchor="end" font-family="'Share Tech Mono', monospace" font-size="8.5" fill="rgba(242,237,228,0.30)" letter-spacing="1">REV.04</text>

    <!-- Registration crosshairs -->
    <g stroke="rgba(242,237,228,0.2)" stroke-width="1">
      <path d="M22 18h8M26 14v8M490 18h8M494 14v8"/>
    </g>

    <!-- Base Rifle Silhouette (Stock + Receiver + Grip + Handguard + Barrel) -->
    <g fill="rgba(26, 30, 36, 0.92)" stroke="rgba(242, 237, 228, 0.62)" stroke-width="1.35" stroke-linejoin="miter">
      <!-- Buttstock -->
      <polygon points="34,64 62,64 76,66 138,66 138,85 88,92 60,104 34,104 30,98 30,70"/>
      <line x1="42" y1="71" x2="42" y2="97" stroke="rgba(242,237,228,0.28)" stroke-width="1.2"/>
      <rect x="66" y="74" width="38" height="10" fill="rgba(12,14,17,0.9)" stroke="rgba(242,237,228,0.25)" stroke-width="1"/>
      <!-- Buffer collar -->
      <rect x="138" y="62" width="18" height="27"/>
      <!-- Main Receiver -->
      <polygon points="156,57 306,57 312,62 312,92 294,95 256,95 248,91 200,91 190,99 178,99 174,89 156,89"/>
      <!-- Ejection port & bolts -->
      <rect x="228" y="66" width="38" height="10" fill="rgba(12,14,17,0.92)" stroke="rgba(242,237,228,0.34)" stroke-width="1"/>
      <line x1="172" y1="67" x2="212" y2="67" stroke="rgba(242,237,228,0.24)" stroke-width="1"/>
      <line x1="196" y1="81" x2="292" y2="81" stroke="rgba(242,237,228,0.22)" stroke-width="1"/>
      <circle cx="206" cy="86" r="1.8" fill="rgba(242,237,228,0.45)" stroke="none"/>
      <circle cx="242" cy="86" r="1.8" fill="rgba(242,237,228,0.45)" stroke="none"/>
      <!-- Top Picatinny rail teeth -->
      <path d="M168 57v-4h132v4" fill="none" stroke="rgba(242,237,228,0.48)" stroke-width="1"/>
      <line x1="180" y1="53" x2="180" y2="57" stroke="rgba(242,237,228,0.4)" stroke-width="1"/>
      <line x1="196" y1="53" x2="196" y2="57" stroke="rgba(242,237,228,0.4)" stroke-width="1"/>
      <line x1="212" y1="53" x2="212" y2="57" stroke="rgba(242,237,228,0.4)" stroke-width="1"/>
      <line x1="228" y1="53" x2="228" y2="57" stroke="rgba(242,237,228,0.4)" stroke-width="1"/>
      <line x1="244" y1="53" x2="244" y2="57" stroke="rgba(242,237,228,0.4)" stroke-width="1"/>
      <line x1="260" y1="53" x2="260" y2="57" stroke="rgba(242,237,228,0.4)" stroke-width="1"/>
      <line x1="276" y1="53" x2="276" y2="57" stroke="rgba(242,237,228,0.4)" stroke-width="1"/>
      <line x1="292" y1="53" x2="292" y2="57" stroke="rgba(242,237,228,0.4)" stroke-width="1"/>
      <!-- Pistol Grip & Trigger Guard -->
      <polygon points="184,96 206,96 196,136 172,136 179,108"/>
      <path d="M206 96h24v13h-16" fill="none" stroke="rgba(242,237,228,0.48)" stroke-width="1.2"/>
      <line x1="217" y1="96" x2="214" y2="106" stroke="rgba(242,237,228,0.52)" stroke-width="1.4"/>
      <!-- Tactical Shroud / Handguard -->
      <polygon points="312,60 404,60 412,66 412,86 404,90 312,90"/>
      <rect x="322" y="69" width="18" height="7" fill="rgba(12,14,17,0.9)" stroke="rgba(242,237,228,0.28)" stroke-width="1"/>
      <rect x="348" y="69" width="18" height="7" fill="rgba(12,14,17,0.9)" stroke="rgba(242,237,228,0.28)" stroke-width="1"/>
      <rect x="374" y="69" width="18" height="7" fill="rgba(12,14,17,0.9)" stroke="rgba(242,237,228,0.28)" stroke-width="1"/>
      <!-- Barrel -->
      <rect x="412" y="69" width="38" height="10"/>
    </g>

    <!-- 01 MUZZLE -->
    <g stroke="${mCol.stroke}" fill="${mCol.fill}" stroke-width="${selectedSlot === 'muzzle' ? 1.8 : 1.3}">
      ${
        hasMuzzle
          ? `<rect x="450" y="65" width="44" height="18" rx="1"/>
             <line x1="460" y1="65" x2="460" y2="83"/>
             <line x1="471" y1="65" x2="471" y2="83"/>
             <line x1="482" y1="65" x2="482" y2="83"/>`
          : `<polygon points="450,67 472,67 476,71 476,77 472,81 450,81"/>
             <line x1="461" y1="67" x2="461" y2="81"/>`
      }
      <circle cx="472" cy="74" r="2.3" fill="${mCol.marker}" stroke="none"/>
      <polyline points="472,64 472,44 452,44" fill="none" stroke="${mCol.stroke}" stroke-width="1" opacity="${selectedSlot === 'muzzle' || hasMuzzle ? 0.95 : 0.45}"/>
      <text x="448" y="47" text-anchor="end" font-family="'Share Tech Mono', monospace" font-size="8.5" fill="${mCol.marker}" stroke="none">01 MZL</text>
    </g>

    <!-- 02 SIGHT / OPTIC -->
    <g stroke="${sCol.stroke}" fill="${sCol.fill}" stroke-width="${selectedSlot === 'sight' ? 1.8 : 1.3}">
      ${
        hasSight
          ? `<polygon points="212,53 218,32 276,32 282,53"/>
             <rect x="224" y="36" width="44" height="12" fill="rgba(12,14,17,0.6)"/>
             <circle cx="246" cy="42" r="2.2" fill="#ff541c" stroke="none"/>`
          : `<path d="M222 53v-9h10v9M262 53v-11h6v11"/>`
      }
      <polyline points="246,32 246,20 198,20" fill="none" stroke="${sCol.stroke}" stroke-width="1" opacity="${selectedSlot === 'sight' || hasSight ? 0.95 : 0.45}"/>
      <text x="194" y="23" text-anchor="end" font-family="'Share Tech Mono', monospace" font-size="8.5" fill="${sCol.marker}" stroke="none">02 OPT</text>
    </g>

    <!-- 03 MAGAZINE -->
    <g stroke="${magCol.stroke}" fill="${magCol.fill}" stroke-width="${selectedSlot === 'magazine' ? 1.8 : 1.3}">
      ${
        hasMag
          ? `<polygon points="256,95 294,95 298,118 286,142 254,142 244,118"/>
             <circle cx="272" cy="122" r="14" fill="rgba(12,14,17,0.68)"/>
             <circle cx="272" cy="122" r="5" fill="${magCol.marker}" stroke="none"/>`
          : `<polygon points="256,95 288,95 295,134 268,137 255,108"/>
             <line x1="264" y1="106" x2="288" y2="106"/>
             <line x1="266" y1="118" x2="291" y2="118"/>`
      }
      <polyline points="295,126 320,126 320,137" fill="none" stroke="${magCol.stroke}" stroke-width="1" opacity="${selectedSlot === 'magazine' || hasMag ? 0.95 : 0.45}"/>
      <text x="326" y="140" font-family="'Share Tech Mono', monospace" font-size="8.5" fill="${magCol.marker}" stroke="none">03 MAG</text>
    </g>

    <!-- 04 TACTICAL LIGHT -->
    <g stroke="${lCol.stroke}" fill="${lCol.fill}" stroke-width="${selectedSlot === 'light' ? 1.8 : 1.3}">
      <rect x="358" y="49" width="44" height="11" rx="1"/>
      <polygon points="402,50 411,47 411,62 402,59"/>
      ${
        hasLight
          ? `<line x1="413" y1="51" x2="452" y2="40" stroke="${lCol.stroke}" stroke-dasharray="3 3" stroke-width="1" opacity="0.7"/>
             <line x1="413" y1="58" x2="452" y2="66" stroke="${lCol.stroke}" stroke-dasharray="3 3" stroke-width="1" opacity="0.7"/>`
          : ''
      }
      <polyline points="376,49 376,28 320,28" fill="none" stroke="${lCol.stroke}" stroke-width="1" opacity="${selectedSlot === 'light' || hasLight ? 0.95 : 0.45}"/>
      <text x="316" y="31" text-anchor="end" font-family="'Share Tech Mono', monospace" font-size="8.5" fill="${lCol.marker}" stroke="none">04 TAC</text>
    </g>

    <!-- 05 UNDERBARREL SUBWEAPON (40mm GL) -->
    <g stroke="${subCol.stroke}" fill="${subCol.fill}" stroke-width="${selectedSlot === 'subweapon' ? 1.8 : 1.3}">
      <polygon points="326,90 404,90 404,108 386,112 344,112 326,105"/>
      ${hasSub ? `<rect x="404" y="93" width="14" height="13"/><line x1="348" y1="90" x2="348" y2="112"/>` : ''}
      <line x1="364" y1="97" x2="394" y2="97" stroke="${subCol.stroke}" stroke-width="1"/>
      <polyline points="384,112 384,126 426,126" fill="none" stroke="${subCol.stroke}" stroke-width="1" opacity="${selectedSlot === 'subweapon' || hasSub ? 0.95 : 0.45}"/>
      <text x="430" y="129" font-family="'Share Tech Mono', monospace" font-size="8.5" fill="${subCol.marker}" stroke="none">05 UBL</text>
    </g>
  </svg>`;
}

export function renderVestSvg(vestId: VestId): string {
  if (vestId === 'none') {
    return `<svg viewBox="0 0 80 80" class="rig-svg is-missing" role="img" aria-label="No safety vest equipped">
      <path d="M22 14h10l4 10h8l4-10h10l8 16-6 6v30H20V36l-6-6 8-16z"
        fill="rgba(229,57,53,0.06)" stroke="rgba(229,57,53,0.72)" stroke-width="1.6" stroke-dasharray="4 3"/>
      <line x1="16" y1="64" x2="64" y2="16" stroke="#e53935" stroke-width="2.4"/>
      <text x="40" y="45" text-anchor="middle" font-family="'Share Tech Mono', monospace" font-size="8.5" fill="#e53935">NO RIG</text>
    </svg>`;
  }

  const heavy = vestId === 'fulton_3';
  const stroke = heavy ? '#f2a900' : '#2ec4b6';
  const fill = heavy ? 'rgba(242,169,0,0.12)' : 'rgba(46,196,182,0.11)';

  return `<svg viewBox="0 0 80 80" class="rig-svg is-equipped" role="img" aria-label="Fulton extraction rig">
    <!-- Straps & carrier body -->
    <path d="M22 13h10l4 11h8l4-11h10l8 16-6 5v33H20V34l-6-5 8-16z"
      fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
    <!-- Plate outline -->
    <polygon points="27,32 53,32 55,58 25,58" fill="rgba(18,20,24,0.82)" stroke="rgba(242,237,228,0.45)" stroke-width="1.2"/>
    <!-- Skyhook canisters -->
    <rect x="29" y="18" width="5" height="9" fill="${stroke}" opacity="0.85"/>
    ${heavy ? `<rect x="46" y="18" width="5" height="9" fill="${stroke}" opacity="0.85"/>` : ''}
    <!-- Safe pocket cells -->
    ${
      heavy
        ? `<rect x="28.5" y="41" width="6.5" height="11" fill="${stroke}"/>
           <rect x="36.8" y="41" width="6.5" height="11" fill="${stroke}"/>
           <rect x="45.1" y="41" width="6.5" height="11" fill="${stroke}"/>`
        : `<rect x="31" y="41" width="7.5" height="11" fill="${stroke}"/>
           <rect x="41.5" y="41" width="7.5" height="11" fill="${stroke}"/>`
    }
    <line x1="27" y1="36" x2="53" y2="36" stroke="rgba(242,237,228,0.3)" stroke-width="1"/>
  </svg>`;
}

export function renderCategoryIconSvg(category: LootCategory): string {
  switch (category) {
    case 'muzzle':
      return `<svg viewBox="0 0 48 48" class="cat-icon-svg" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <rect x="6" y="19" width="10" height="10"/>
        <rect x="16" y="15" width="26" height="18"/>
        <line x1="23" y1="15" x2="23" y2="33"/>
        <line x1="30" y1="15" x2="30" y2="33"/>
        <line x1="37" y1="15" x2="37" y2="33"/>
      </svg>`;
    case 'sight':
      return `<svg viewBox="0 0 48 48" class="cat-icon-svg" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <polygon points="8,33 12,13 36,13 40,33"/>
        <rect x="15" y="17" width="18" height="11"/>
        <circle cx="24" cy="22.5" r="2.2" fill="currentColor" stroke="none"/>
        <line x1="6" y1="33" x2="42" y2="33"/>
      </svg>`;
    case 'magazine':
      return `<svg viewBox="0 0 48 48" class="cat-icon-svg" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <polygon points="15,8 31,8 35,38 20,41 14,22"/>
        <line x1="16" y1="16" x2="32" y2="16"/>
        <line x1="18" y1="24" x2="33" y2="24"/>
        <line x1="20" y1="32" x2="34" y2="32"/>
      </svg>`;
    case 'light':
      return `<svg viewBox="0 0 48 48" class="cat-icon-svg" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <rect x="6" y="19" width="20" height="10"/>
        <polygon points="26,19 32,14 32,34 26,29"/>
        <line x1="35" y1="18" x2="43" y2="13"/>
        <line x1="35" y1="24" x2="44" y2="24"/>
        <line x1="35" y1="30" x2="43" y2="35"/>
      </svg>`;
    case 'subweapon':
      return `<svg viewBox="0 0 48 48" class="cat-icon-svg" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <rect x="6" y="15" width="36" height="8" opacity="0.45"/>
        <polygon points="10,23 38,23 38,34 32,37 14,37 10,33"/>
        <line x1="21" y1="23" x2="21" y2="37"/>
        <circle cx="29" cy="30" r="2.2" fill="currentColor" stroke="none"/>
      </svg>`;
    case 'blueprint':
      return `<svg viewBox="0 0 48 48" class="cat-icon-svg" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <polygon points="10,8 31,8 38,15 38,40 10,40"/>
        <polyline points="31,8 31,15 38,15"/>
        <line x1="16" y1="21" x2="32" y2="21"/>
        <line x1="16" y1="27" x2="32" y2="27"/>
        <line x1="16" y1="33" x2="25" y2="33"/>
      </svg>`;
  }
}

export function renderFacilityIconSvg(id: FacilityId): string {
  switch (id) {
    case 'stash':
      return `<svg viewBox="0 0 56 56" class="fac-icon-svg" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <rect x="8" y="8" width="40" height="40"/>
        <line x1="8" y1="21" x2="48" y2="21"/>
        <line x1="8" y1="34" x2="48" y2="34"/>
        <line x1="28" y1="8" x2="28" y2="48"/>
        <rect x="13" y="13" width="10" height="4"/>
        <rect x="33" y="13" width="10" height="4"/>
        <rect x="13" y="26" width="10" height="4"/>
        <rect x="33" y="39" width="10" height="4"/>
      </svg>`;
    case 'antenna':
      return `<svg viewBox="0 0 56 56" class="fac-icon-svg" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <polyline points="20,48 28,16 36,48"/>
        <line x1="23" y1="36" x2="33" y2="36"/>
        <line x1="25" y1="26" x2="31" y2="26"/>
        <line x1="14" y1="48" x2="42" y2="48"/>
        <circle cx="28" cy="14" r="2.5" fill="#ff541c" stroke="none"/>
        <path d="M19 10a13 13 0 0 1 18 0" opacity="0.65"/>
        <path d="M13 6a20 20 0 0 1 30 0" opacity="0.4"/>
      </svg>`;
    case 'workbench':
      return `<svg viewBox="0 0 56 56" class="fac-icon-svg" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <rect x="8" y="24" width="40" height="7"/>
        <line x1="13" y1="31" x2="13" y2="46"/>
        <line x1="43" y1="31" x2="43" y2="46"/>
        <line x1="13" y1="40" x2="43" y2="40"/>
        <rect x="16" y="13" width="12" height="11"/>
        <line x1="34" y1="12" x2="42" y2="20"/>
        <line x1="42" y1="12" x2="34" y2="20"/>
        <line x1="22" y1="13" x2="22" y2="24"/>
      </svg>`;
    case 'fultonPort':
      return `<svg viewBox="0 0 56 56" class="fac-icon-svg" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <polygon points="10,44 20,34 36,34 46,44"/>
        <line x1="28" y1="34" x2="28" y2="18"/>
        <circle cx="28" cy="12" r="6"/>
        <path d="M16 41h24" stroke-dasharray="3 3" opacity="0.65"/>
        <polyline points="23,22 28,17 33,22"/>
      </svg>`;
  }
}
