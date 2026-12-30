import { WORLD_HEIGHT, WORLD_WIDTH } from '../../shared/constants';
import type {
  CrateSpawn,
  KabukichoMapData,
  MapLandmark,
  MapZone,
  ParkShape,
  PolyArcadeShape,
  SidewalkShape,
  StreetLight,
  ZombieSpawn,
} from '../KabukichoMap';
import {
  addCrate,
  addZombie,
  createMapBuilder,
  makeDiagonalRoad,
  makeRibbonPoly,
  sanitizeMapSpawns,
} from './mapUtils';

// ============================================================================
// 吉祥寺駅（Kichijoji Station）— Geodetic Real-World 8000x8000 GIS Map
// Anchor: (0m E, 0m N) = JR Kichijoji Station Central Passage (35.70312N, 139.57980E)
//         mapped to world pixel (4000, 3950) at uniform scale 1m = 5.0px.
//         mx(e) = 4000 + e * 5,  my(n) = 3950 - n * 5   (N = up, E = right).
// Note: NO misaligned AI backdrop wallpaper; pure vector GIS geometry,
//       sidewalks, park canopies, convex polygon buildings, angled viaducts,
//       3-branch Dia-gai arcade, and organic Inokashira Pond w/ Benzaiten Island.
// ============================================================================

const X0 = 4000;
const Y0 = 3950;
const M = 5.0; // 1 meter = 5.0 world pixels (~2.6x player shoulder clearance tuned for action)

const mx = (e: number) => X0 + e * M;
const my = (n: number) => Y0 - n * M;
const polyM = (pairs: [number, number][]): number[] => {
  const out: number[] = [];
  for (const [e, n] of pairs) out.push(mx(e), my(n));
  return out;
};
const rectM = (eMin: number, nMin: number, eMax: number, nMax: number) => ({
  x: mx(eMin),
  y: my(nMax),
  w: (eMax - eMin) * M,
  h: (nMax - nMin) * M,
});

// Deterministic tree generator inside a bounding zone with an optional exclusion predicate
function scatterTrees(
  seed: number,
  eMin: number,
  nMin: number,
  eMax: number,
  nMax: number,
  count: number,
  minR: number,
  maxR: number,
  skip?: (e: number, n: number) => boolean
): { x: number; y: number; r: number }[] {
  let s = seed >>> 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const trees: { x: number; y: number; r: number }[] = [];
  let tries = 0;
  while (trees.length < count && tries < count * 8) {
    tries += 1;
    const e = eMin + rnd() * (eMax - eMin);
    const n = nMin + rnd() * (nMax - nMin);
    if (skip && skip(e, n)) continue;
    trees.push({ x: mx(e), y: my(n), r: minR + rnd() * (maxR - minR) });
  }
  return trees;
}

export function buildKichijojiOpenWorldMap(): KabukichoMapData {
  const { obstacles, add, addPoly } = createMapBuilder(WORLD_WIDTH, WORLD_HEIGHT);

  const addRectM = (
    eMin: number,
    nMin: number,
    eMax: number,
    nMax: number,
    kind: 'building' | 'red_brick' | 'shrine' | 'cylinder_tower' | 'water' | 'rail_viaduct' | 'car' | 'riot_van' | 'barricade',
    blocksLight = true,
    label?: string
  ) => {
    const r = rectM(eMin, nMin, eMax, nMax);
    add(r.x, r.y, r.w, r.h, kind, blocksLight, label);
  };

  const addChamferM = (
    eMin: number,
    nMin: number,
    eMax: number,
    nMax: number,
    ch: number,
    kind: 'building' | 'red_brick' | 'shrine',
    label?: string
  ) => {
    const c = Math.min(ch, (eMax - eMin) * 0.35, (nMax - nMin) * 0.35);
    addPoly(
      polyM([
        [eMin + c, nMax],
        [eMax - c, nMax],
        [eMax, nMax - c],
        [eMax, nMin + c],
        [eMax - c, nMin],
        [eMin + c, nMin],
        [eMin, nMin + c],
        [eMin, nMax - c],
      ]),
      kind,
      true,
      label
    );
  };

  // Helper for angled viaduct segment (tracks align strictly to centerline vector)
  const addRailSegM = (
    e1: number,
    n1: number,
    e2: number,
    n2: number,
    widthM: number,
    label?: string
  ) => {
    const x1 = mx(e1);
    const y1 = my(n1);
    const x2 = mx(e2);
    const y2 = my(n2);
    const trackAngle = Math.atan2(y2 - y1, x2 - x1);
    addPoly(makeRibbonPoly(x1, y1, x2, y2, widthM * M), 'rail_viaduct', true, label, trackAngle);
  };

  const addWaterSegM = (pairs: [number, number][], label?: string) => {
    addPoly(polyM(pairs), 'water', false, label);
  };

  // ============================================================================
  // 1. REAL-WORLD ROAD & RAIL MATH FUNCTIONS (meters relative to Station Center)
  // ============================================================================
  // JR Chuo/Sobu slight 2.8° ENE real bearing
  const jrN = (e: number) => 0.049 * e;
  // Five-ways Five-city Highway (五日市街道): WSW -> ENE (~8.2° upward east)
  const itsukaichiN = (e: number) => 406 + 0.144 * e;
  // Inokashira-dori (井の頭通り): WSW -> ENE (~5.4° upward east)
  const inokashiraN = (e: number) => -128 + 0.095 * e;
  // Tamagawa Josui (玉川上水): WNW -> ESE (~-6.6° downward east, stays inside 8000x8000 world & south of park)
  const tamagawaN = (e: number) => -648 - 0.115 * e;
  // Keio Inokashira Line (京王井の頭線): SE from Kirarina (122,-74) straight across Oodori x Inokashira-dori
  const keioN = (e: number) => -74 - 0.90 * (e - 122);

  const sidewalks: SidewalkShape[] = [];
  const addSwRectM = (eMin: number, nMin: number, eMax: number, nMax: number, color = 0x2a3441) => {
    sidewalks.push({ rect: rectM(eMin, nMin, eMax, nMax), color });
  };

  // ============================================================================
  // 2. PARKS, GROVES & TREE CANOPIES
  // ============================================================================
  const parks: ParkShape[] = [
    // Inokashira Park (main lush basin south of Marui / Iseya, wrapping Pond + Benzaiten + Hyoutan)
    {
      points: polyM([
        [-365, -260],
        [45, -245],
        [455, -340],
        [790, -455],
        [790, -790],
        [-370, -790],
      ]),
      color: 0x13261d,
      trees: scatterTrees(
        101,
        -350,
        -765,
        755,
        -285,
        92,
        18,
        36,
        (e, n) =>
          // Keep water pond, Kanda River, Tamagawa Josui, Nanaibashi corridor, and West Park track sparser
          (n > -545 && n < -305 && e > -335 && e < 445) ||
          (e >= 440 && n < -465 && n > -550) ||
          Math.abs(n - tamagawaN(e)) < 32 ||
          (e > -182 && e < -122 && n > -480 && n < -260) ||
          (e > -305 && e < -150 && n < -685)
      ),
    },
    // Inokashira Natural Culture Garden (井の頭自然文化園・動物園 west of Kichijoji-dori)
    {
      points: polyM([
        [-785, -225],
        [-285, -225],
        [-370, -560],
        [-785, -510],
      ]),
      color: 0x152b20,
      trees: scatterTrees(202, -740, -505, -315, -240, 46, 18, 34),
    },
    // Ghibli Museum / Mitaka Forest south of Tamagawa Josui
    {
      points: polyM([
        [-785, -600],
        [-415, -650],
        [-445, -790],
        [-785, -790],
      ]),
      color: 0x142a1f,
      trees: scatterTrees(303, -740, -770, -460, -640, 32, 18, 32),
    },
    // Musashino Hachimangu Shrine sacred cedar grove
    {
      points: polyM([
        [-215, 405],
        [-80, 424],
        [-80, 565],
        [-215, 565],
      ]),
      color: 0x162d21,
      trees: scatterTrees(404, -205, 425, -90, 550, 20, 14, 24),
    },
    // Kichijoji Nishi Park (吉祥寺西公園 along Nakamichi-dori)
    {
      points: polyM([
        [-472, 118],
        [-396, 118],
        [-396, 174],
        [-472, 174],
      ]),
      color: 0x183426,
      trees: scatterTrees(505, -465, 125, -405, 168, 9, 12, 20),
    },
    // Seikei University Campus green lawn & zelkova grove
    {
      points: polyM([
        [-640, 555],
        [-245, 555],
        [-245, 785],
        [-640, 785],
      ]),
      color: 0x162d22,
      trees: scatterTrees(606, -620, 575, -265, 770, 28, 16, 26),
    },
    // Shiken-dera Temple Precinct greenery (四軒寺: Gesshoji / Kosenji / Renjoji / Anyoji)
    {
      points: polyM([
        [-138, 328],
        [18, 328],
        [18, 384],
        [-138, 384],
      ]),
      color: 0x182e24,
      trees: scatterTrees(707, -130, 336, 10, 376, 12, 11, 18),
    },
  ];

  // ============================================================================
  // 3. ROAD NETWORK (real bearings, continuous arterials, N/S/E/W grid)
  // ============================================================================
  const roads: { rect: { x: number; y: number; w: number; h: number }; color: number; dashedAxis?: 'h' | 'v'; dashColor?: number }[] = [
    // Heiwa-dori (平和通り) north edge of Rotary & south of Harmonica/Dia-gai
    { rect: rectM(-168, 86, 165, 108), color: 0x2c3642, dashedAxis: 'h', dashColor: 0xe2e8f0 },
    // Park Road (パークロード) hugging South Exit & Marui back
    { rect: rectM(-162, -58, 30, -34), color: 0x2d3744 },
    // Motomachi-dori (元町通り) south of Coppice & Loft
    { rect: rectM(-175, 232, 40, 250), color: 0x2c3743 },
    // Taisho-dori (大正通り) north of Coppice & Tokyu, terminating cleanly at Seikei-dori south of Itsukaichi-kaido
    { rect: rectM(-450, 308, 36, 326), color: 0x2b3642, dashedAxis: 'h', dashColor: 0xcbd5e1 },
    // Showa-dori (昭和通り) west of Tokyu
    { rect: rectM(-780, 240, -304, 258), color: 0x29333f },
    // Kichijoji Oodori (吉祥寺大通り) — continuous 4-lane east N-S arterial
    { rect: rectM(145, -140, 185, 785), color: 0x2d3846, dashedAxis: 'v', dashColor: 0xfde68a },
    // Joshidai-dori (女子大通り) east N-S avenue passing cleanly through JR guard to Suehiro & Inokashira-dori
    { rect: rectM(360, -96, 390, 785), color: 0x2a3441, dashedAxis: 'v', dashColor: 0xcbd5e1 },
    // Nishi-Sanjo-dori (西三条通り) west N-S arterial
    { rect: rectM(-592, -50, -558, 340), color: 0x2a3441, dashedAxis: 'v', dashColor: 0xcbd5e1 },
    // Seikei-dori (成蹊通り・ケヤキ並木参道)
    { rect: rectM(-465, 325, -425, 650), color: 0x283a2f, dashedAxis: 'v', dashColor: 0x6ee7b7 },
    // Central North-South Station Passage (南北自由通路)
    { rect: rectM(-24, -46, 24, 30), color: 0x3b4856 },
    // Nanaibashi-dori -> Nanaibashi approach south-west of Marui
    { rect: rectM(-168, -465, -134, -125), color: 0x3e352d },
    // West Park promenade along south-west side of Tamagawa Josui
    { rect: rectM(-418, -785, -366, -540), color: 0x2a3441, dashedAxis: 'v', dashColor: 0xfbbf24 },
  ];

  const polyRoads = [
    // 五日市街道 (Itsukaichi-kaido) WSW -> ENE (~8.2° upward east)
    makeDiagonalRoad(mx(-785), my(itsukaichiN(-785)), mx(785), my(itsukaichiN(785)), 36 * M, 0x2c3643, 0xe2e8f0),
    // 井の頭通り (Inokashira-dori) WSW -> ENE (~5.4° upward east)
    makeDiagonalRoad(mx(-785), my(inokashiraN(-785)), mx(785), my(inokashiraN(785)), 34 * M, 0x2a3542, 0xfbbf24),
    // 公園通り / 吉祥寺通り (curves cleanly WEST of Benzaiten Pond!)
    makeDiagonalRoad(mx(-225), my(785), mx(-194), my(382), 34 * M, 0x2c3745, 0xfde68a),
    makeDiagonalRoad(mx(-194), my(382), mx(-160), my(100), 34 * M, 0x2c3745, 0xfde68a),
    makeDiagonalRoad(mx(-160), my(100), mx(-158), my(-25), 34 * M, 0x2c3745, 0xfde68a),
    makeDiagonalRoad(mx(-158), my(-25), mx(-186), my(-146), 34 * M, 0x2c3745, 0xfde68a),
    makeDiagonalRoad(mx(-186), my(-146), mx(-352), my(-392), 32 * M, 0x2b3642, 0xfbbf24),
    makeDiagonalRoad(mx(-352), my(-392), mx(-404), my(-625), 32 * M, 0x2b3642, 0xfbbf24),
    // サンロード (Sunroad Arcade street bed stopping cleanly at Itsukaichi-kaido south curb)
    makeDiagonalRoad(mx(46), my(100), mx(35), my(394), 26 * M, 0x273a37, 0x6ee7b7),
    // ダイヤ街 3-branch street beds
    makeDiagonalRoad(mx(42), my(178), mx(-48), my(178), 20 * M, 0x29393c),
    makeDiagonalRoad(mx(-48), my(178), mx(-170), my(200), 18 * M, 0x29393c),
    makeDiagonalRoad(mx(-48), my(178), mx(-84), my(100), 18 * M, 0x29393c),
    // 中道通り (Nakamichi-dori WNW shopping street)
    makeDiagonalRoad(mx(-168), my(168), mx(-440), my(188), 22 * M, 0x2c353d, 0xfde68a),
    makeDiagonalRoad(mx(-440), my(188), mx(-785), my(208), 20 * M, 0x2c353d, 0xfde68a),
    // 末広通り (real-world ENE bearing between JR Chuo Line and Inokashira-dori!)
    makeDiagonalRoad(mx(185), my(-48), mx(785), my(-6), 22 * M, 0x2c363e, 0x6ee7b7),
    // 公園東口通り (crossing Keio line cleanly through gap e=380..430 straight to Suimon Bridge!)
    makeDiagonalRoad(mx(375), my(-92), mx(423), my(-452), 22 * M, 0x29363c),
    // 西園・むらさき橋連絡道
    makeDiagonalRoad(mx(-118), my(-500), mx(-95), my(-780), 22 * M, 0x3b3630),
    // Keio elevated shadow markings across Oodori x Inokashira guard & Kanda River bridge (non-blocking visual continuity)
    makeDiagonalRoad(mx(128), my(keioN(128)), mx(196), my(keioN(196)), 18 * M, 0x333942, 0x94a3b8),
    makeDiagonalRoad(mx(558), my(keioN(558)), mx(646), my(keioN(646)), 18 * M, 0x333942, 0x94a3b8),
  ];

  // ============================================================================
  // 4. PLAZAS (North Exit Bus Rotary, Dia-gai Dome, Pond Bridges, Athletics Track)
  // ============================================================================
  const plazas = [
    // 北口駅前広場（バスロータリー）
    { rect: rectM(-34, 22, 138, 92), color: 0x324344, gridColor: 0x6ee7b7, gridStep: 42 },
    // ダイヤ街中央ドーム広場
    { rect: rectM(-62, 164, -34, 192), color: 0x2c4246, gridColor: 0x38bdf8, gridStep: 30 },
    // 七井橋 (Nanaibashi wood plank bridge across central waist of Inokashira Pond)
    { rect: rectM(-172, -460, -132, -348), color: 0x634b35, gridColor: 0xd6bfa2, gridStep: 24 },
    // 弁天島 (Walkable island inside western pond lobe)
    { rect: rectM(-264, -424, -204, -364), color: 0x384338, gridColor: 0x86efac, gridStep: 28 },
    // 弁天西橋 (connects west shore & Kichijoji-dori -> Benzaiten Island through split water moat!)
    { rect: rectM(-332, -396, -260, -372), color: 0x634b35, gridColor: 0xd6bfa2, gridStep: 20 },
    // 弁天東橋 (connects Benzaiten Island -> Nanaibashi-dori)
    { rect: rectM(-208, -408, -170, -384), color: 0x634b35, gridColor: 0xd6bfa2, gridStep: 20 },
    // ひょうたん橋 (Hyoutan Bridge — tightened west to true east-pond proportions)
    { rect: rectM(240, -548, 276, -424), color: 0x5c4632, gridColor: 0xcab090, gridStep: 22 },
    // 水門橋 (Suimon Bridge feeding Kanda River right beside Inokashira-koen Sta)
    { rect: rectM(404, -540, 442, -452), color: 0x5c4632, gridColor: 0xcab090, gridStep: 22 },
    // 万助橋 (Mansuke Bridge over Tamagawa Josui on Kichijoji-dori)
    { rect: rectM(-414, -640, -360, -566), color: 0x5a4c3f, gridColor: 0xcbd5e1, gridStep: 26 },
    // むらさき橋 (Murasaki Bridge over Tamagawa Josui)
    { rect: rectM(-120, -674, -72, -598), color: 0x5a4c3f, gridColor: 0xcbd5e1, gridStep: 26 },
    // 幸橋 (east pedestrian footbridge across Tamagawa Josui)
    { rect: rectM(336, tamagawaN(356) - 34, 376, tamagawaN(356) + 34), color: 0x5a4c3f, gridColor: 0xcbd5e1, gridStep: 22 },
    // ボート場（スワンボート桟橋 — flush along north shoreline, clear of pond water!）
    { rect: rectM(-82, -356, -36, -326), color: 0x52402f, gridColor: 0xd6bfa2, gridStep: 20 },
    // 自然文化園 分園・水生物園 (actual aquatic annex east of Kichijoji-dori!)
    { rect: rectM(-112, -320, -38, -278), color: 0x263f32, gridColor: 0x86efac, gridStep: 26 },
    // 井の頭公園西園・競技場 (open athletics track field instead of solid building!)
    { rect: rectM(12, -624, 200, -556), color: 0x2e4534, gridColor: 0x94a3b8, gridStep: 42 },
    // ハモニカ横丁 石畳路地床
    { rect: rectM(-144, 22, -34, 88), color: 0x332b26, gridColor: 0xfdba74, gridStep: 36 },
  ];

  // ============================================================================
  // 5. RAILWAYS: JR CHUO/SOBU (2.8° ENE) & KEIO INOKASHIRA LINE (133° SE!)
  // ============================================================================
  // JR Chuo/Sobu elevated viaduct with 7 walkable underpasses (ガード)
  addRailSegM(-788, jrN(-788), -594, jrN(-594), 34, 'JR中央線（三鷹方面）');
  // gap -594..-556 = 西三条通りガード (190px wide)
  addRailSegM(-556, jrN(-556), -380, jrN(-380), 34, 'JR中央線（吉祥寺西）');
  // gap -380..-348 = 中道南ガード (160px wide)
  addRailSegM(-348, jrN(-348), -178, jrN(-178), 34, 'JR吉祥寺西高架');
  // gap -178..-138 = 公園通りガード (200px wide)
  addRailSegM(-138, jrN(-138), -26, jrN(-26), 36, 'アトレ吉祥寺（西館）');
  // gap -26..+26 = 吉祥寺駅 南北自由通路 (260px wide)
  addRailSegM(26, jrN(26), 144, jrN(144), 36, 'アトレ吉祥寺（本館）');
  // gap +144..+186 = 吉祥寺大通りガード (210px wide)
  addRailSegM(186, jrN(186), 356, jrN(356), 34, 'JR吉祥寺東高架');
  // gap +356..+394 = 女子大通りガード (190px wide)
  addRailSegM(394, jrN(394), 450, jrN(450), 34);
  // gap +450..+484 = 東町・末広北ガード (170px wide)
  addRailSegM(484, jrN(484), 788, jrN(788), 34, 'JR中央線（西荻窪方面）');

  // キラリナ京王吉祥寺 (attached SE of JR Station — Keio terminal!)
  addSwRectM(28, -78, 136, -18, 0x2e3744);
  addRectM(32, -74, 132, -22, 'building', true, 'キラリナ京王吉祥寺');

  // Keio Inokashira Line branching DIAGONALLY SOUTH-EAST from Kirarina (122,-74)!
  addRailSegM(120, keioN(120), 128, keioN(128), 22);
  // gap 128..196 = 吉祥寺大通り × 井の頭通りガード (single bullseye arterial crossing!)
  addRailSegM(196, keioN(196), 380, keioN(380), 22);
  // gap 380..430 = 公園東口通りガード (250px wide walkable crossing to Suimon Bridge!)
  addRailSegM(430, keioN(430), 516, keioN(516), 26, '京王 井の頭公園駅');
  addRailSegM(516, keioN(516), 558, keioN(558), 22);
  // gap 558..646 = 神田川橋梁 (clears Kanda River completely!)
  addRailSegM(646, keioN(646), 786, keioN(786), 22, '京王井の頭線（三鷹台方面）');

  // ============================================================================
  // 6. URBAN BLOCKS, SIDEWALKS & REAL-WORLD SIGNATURE BUILDINGS
  // ============================================================================

  // ---- A. ハモニカ横丁 (immediately NORTH of JR Station & WEST of North Rotary!) ----
  const hxCols: [number, number][] = [
    [-138, -114],
    [-100, -76],
    [-62, -38],
  ];
  const hxRows: [number, number][] = [
    [24, 36],
    [48, 60],
    [72, 84],
  ];
  const hxLabels = [
    'ハモニカ・仲見世', '横丁・朝日通', 'のれん小路',
    'ハモニカ中央', 'みんみん裏', '横丁東',
    '平和通り角', 'ハモニカ北', '駅前小路',
  ];
  let hxIdx = 0;
  for (let r = 0; r < hxRows.length; r++) {
    for (let c = 0; c < hxCols.length; c++) {
      addRectM(hxCols[c][0], hxRows[r][0], hxCols[c][1], hxRows[r][1], 'building', true, hxLabels[hxIdx++]);
    }
  }

  // ---- B. NORTH EXIT CORE: Dia-gai, Satou, Ozasa, Coppice A/B, Loft, Shiken-dera ----
  // Sidewalks framing blocks between Koen-dori and Sunroad
  addSwRectM(-138, 110, 26, 230, 0x293340);
  addSwRectM(-140, 250, 24, 308, 0x293340);

  // Dia-gai South blocks (south of East/West Dia-gai, clearing Dia-gai South arcade e=-87.4..-46.4!)
  addRectM(-134, 114, -98, 162, 'building', true, 'ダイヤ街南西');
  addRectM(-42, 114, -20, 156, 'building', true, 'Ｄ南');
  addRectM(-14, 114, 24, 162, 'building', true, 'ダイヤ街東');

  // Famous chamfered corner: さとう吉祥寺店 (round menchi katsu queue!) & 小ざさ
  addChamferM(-80, 194, -56, 224, 6, 'building', 'さとう');
  addRectM(-108, 201, -84, 224, 'building', true, '小ざさ');
  addRectM(-140, 206, -114, 226, 'building', true, 'チェリーナード北');
  addRectM(-40, 194, 24, 226, 'building', true, 'ダイヤ街北');

  // コピス吉祥寺 A館・B館 & 吉祥寺ロフト (EAST of Koen-dori, between Motomachi & Taisho-dori!)
  addChamferM(-134, 254, -84, 302, 6, 'building', 'コピスA館');
  addChamferM(-76, 254, -26, 302, 6, 'building', 'コピスB館');
  addRectM(-16, 254, 20, 302, 'building', true, 'ロフト');

  // 四軒寺 (Anyoji, Kosenji, Renjoji, Gesshoji — all 4 historic temples south of Itsukaichi-kaido!)
  addRectM(-136, 338, -110, 366, 'shrine', true, '安養寺');
  addRectM(-102, 338, -74, 368, 'shrine', true, '光専寺');
  addRectM(-66, 340, -38, 372, 'shrine', true, '蓮乗寺');
  addRectM(-30, 340, 12, 376, 'shrine', true, '月窓寺');

  // ---- C. EAST OF SUNROAD & KICHIJOJI OODORI: Seiyu, Yodobashi, Theater, Higashicho ----
  addSwRectM(58, 110, 142, 392, 0x28323f);
  addRectM(62, 114, 138, 178, 'building', true, 'サンロード入口東');
  addRectM(62, 196, 138, 258, 'building', true, 'サンロード中');
  addRectM(58, 274, 138, 342, 'building', true, '西友吉祥寺店');
  addChamferM(56, 354, 136, 392, 8, 'building', '五日市角ビル');

  addSwRectM(192, 16, 354, 425, 0x28323f);
  addChamferM(198, 60, 332, 168, 10, 'building', 'ヨドバシ吉祥寺');
  addPoly(
    polyM([
      [202, 200],
      [290, 200],
      [318, 240],
      [318, 290],
      [202, 290],
    ]),
    'building',
    true,
    '吉祥寺シアター・東棟'
  );
  addRectM(200, 318, 338, 414, 'building', true, '吉祥寺本町一丁目東');
  addSwRectM(400, 60, 770, 440, 0x26303c);
  addRectM(414, 86, 560, 190, 'building', true, '東町三丁目商業棟');
  addRectM(592, 86, 750, 206, 'building', true, '西荻北寄り住宅街');
  addRectM(414, 242, 568, 368, 'building', true, '女子大通り沿い街区');
  addRectM(600, 260, 752, 412, 'building', true, '吉祥寺東町南');

  // ---- D. WEST OF KOEN-DORI: PARCO, Uniqlo Y-Wedge, Rengakan, Tokyu, Nakamichi ----
  addSwRectM(-312, 34, -182, 158, 0x293340);
  // 吉祥寺PARCO (chamfered west corner right at Koen-dori!)
  addChamferM(-254, 82, -188, 152, 8, 'building', '吉祥寺PARCO');
  addRectM(-306, 98, -264, 152, 'red_brick', true, 'レンガ館');
  addRectM(-312, 38, -202, 72, 'building', true, '南東本町西ビル');

  // Iconic acute Y-fork wedge: ユニクロ吉祥寺店 (clears Nakamichi-dori & Koen-dori curbs!)
  addPoly(
    polyM([
      [-242, 186],
      [-196, 182],
      [-196, 212],
      [-238, 214],
    ]),
    'building',
    true,
    'ユニクロ吉祥寺店'
  );

  // 東急百貨店 吉祥寺店 (massive flagship WEST of Koen-dori!)
  addSwRectM(-314, 218, -200, 306, 0x293340);
  addChamferM(-310, 224, -206, 300, 8, 'building', '東急百貨店 吉祥寺店');

  // Nakamichi-dori / Showa-dori / Taisho-dori multi-parcel blocks
  addSwRectM(-550, 42, -326, 168, 0x27313d);
  addRectM(-544, 52, -456, 108, 'building', true, '中道南街区 西');
  addRectM(-436, 52, -338, 108, 'building', true, '中道南街区 東');
  addRectM(-382, 122, -328, 164, 'building', true, '中道通り雑貨街');
  addRectM(-752, 62, -612, 168, 'building', true, '吉祥寺本町四丁目');
  addRectM(-544, 208, -424, 234, 'building', true, '中道通り北店舗');
  addRectM(-394, 208, -324, 234, 'building', true, '大正通り南角');
  addRectM(-544, 266, -326, 300, 'building', true, '昭和通り北住宅');
  addRectM(-708, 262, -610, 282, 'building', true, '本町三丁目西');
  addRectM(-752, 218, -610, 236, 'building', true, '中道通り奥');

  // ---- E. NORTH OF ITSUKAICHI-KAIDO: Hachimangu, Seikei University, Kitamachi ----
  // 武蔵野八幡宮 (Honden inside sacred cedar grove)
  addRectM(-176, 466, -122, 514, 'shrine', true, '武蔵野八幡宮 本殿');
  addRectM(-40, 448, 120, 536, 'building', true, '八幡東・北町一丁目');
  addRectM(202, 480, 344, 602, 'building', true, '吉祥寺東町北');
  addRectM(202, 634, 344, 754, 'building', true, '女子大東住宅');
  addRectM(416, 516, 590, 636, 'building', true, '善福寺公園方面');
  addRectM(626, 540, 760, 742, 'building', true, '東町四丁目');
  addRectM(416, 658, 586, 758, 'building', true, '北東住宅街');
  addRectM(-132, 596, 122, 740, 'building', true, '吉祥寺北町・成蹊東');

  // 成蹊学園・成蹊大学 (symmetrical U-shaped historic red-brick main hall + clock tower!)
  addRectM(-512, 668, -378, 704, 'red_brick', true, '成蹊大学 本館（時計塔）');
  addRectM(-512, 616, -478, 664, 'red_brick', true, '成蹊 西翼棟');
  addRectM(-412, 616, -378, 664, 'red_brick', true, '成蹊 東翼棟');
  addRectM(-612, 596, -544, 702, 'building', true, '成蹊情報図書館');
  addRectM(-350, 596, -264, 702, 'building', true, '成蹊大学 講堂');
  addRectM(-758, 366, -496, 514, 'building', true, '吉祥寺北町三丁目');
  addRectM(-394, 396, -238, 526, 'building', true, '五日市北・成蹊前');
  addRectM(-758, 574, -654, 748, 'building', true, '成蹊北西住宅街');

  // ---- F. SOUTH EXIT: Park Road, Don Quijote, Marui, Iseya (2 stores!), Suehiro-dori ----
  addSwRectM(-140, -108, 130, -62, 0x2a3441);
  // ドン・キホーテ吉祥寺駅前店 (between Park Road and Inokashira-dori!)
  addRectM(-134, -106, -52, -66, 'building', true, 'ドン・キホーテ駅前店');
  addRectM(-34, -103, 26, -66, 'building', true, '南口駅前ビル');
  addRectM(52, -97, 114, -84, 'building', true, '南町二丁目東');

  // 東急REIホテル (west of Koen-dori, south of JR)
  addRectM(-294, -106, -196, -38, 'building', true, '東急REIホテル');
  addRectM(-528, -134, -326, -50, 'building', true, '御殿山一丁目・中道南');
  addRectM(-756, -168, -616, -58, 'building', true, '三鷹北・御殿山西');

  // 丸井吉祥寺店 (south of Inokashira-dori, EAST of Nanaibashi-dori!)
  addChamferM(-120, -242, -26, -160, 8, 'building', '丸井吉祥寺店');
  addRectM(2, -236, 114, -160, 'building', true, '南町一丁目');

  // いせや総本店 (iconic acute wedge corner clearing Inokashira-dori & Kichijoji-dori!)
  addPoly(
    polyM([
      [-324, -182],
      [-238, -176],
      [-264, -222],
      [-324, -218],
    ]),
    'building',
    true,
    'いせや総本店'
  );
  // いせや公園店 (east of adjusted Kichijoji-dori right before pond entrance!)
  addRectM(-208, -290, -176, -242, 'building', true, 'いせや公園店');

  // 末広通り commercial blocks (strictly clear of ENE Suehiro-dori, Inokashira-dori, Joshidai-dori & Keio!)
  addRectM(210, -23, 346, -9, 'building', true, '末広通り北店舗');
  addRectM(210, -75, 346, -59, 'building', true, '南町二丁目（末広南）');
  addRectM(430, -58, 530, -44, 'building', true, '井の頭東町');
  addRectM(450, -232, 620, -136, 'building', true, '南町三丁目');
  addRectM(656, -248, 760, -108, 'building', true, '西荻南側住宅街');
  addRectM(196, -346, 276, -256, 'building', true, '南町一丁目南');
  addRectM(650, -420, 762, -310, 'building', true, '井の頭公園駅北東');

  // ---- G. INOKASHIRA PARK, BENZAITEN ISLAND, POND & TAMAGAWA JOSUI ----
  // 井の頭弁財天 (ON Benzaiten Island INSIDE western pond lobe!)
  addRectM(-248, -406, -218, -380, 'shrine', true, '井の頭弁財天');
  // 野外ステージ跡 on south bank of main boat pond
  addRectM(-46, -546, 36, -514, 'building', true, '野外ステージ跡');
  // 井の頭自然文化園（動物園本園 & 彫刻館）
  addRectM(-660, -402, -490, -290, 'building', true, '自然文化園（動物園）');
  addRectM(-460, -398, -384, -296, 'building', true, '彫刻園・資料館');
  addRectM(-660, -502, -430, -434, 'building', true, '動物園南・御殿山樹林');

  // Organic boomerang/gourd Inokashira Pond (strictly convex water polygons!)
  // Split West moat so 弁天西橋 (n=-396..-372) is 100% open & walkable to west shore!
  addWaterSegM([
    [-286, -330],
    [-286, -372],
    [-312, -372],
    [-298, -348],
  ]);
  addWaterSegM(
    [
      [-322, -396],
      [-286, -396],
      [-286, -458],
      [-310, -458],
      [-322, -432],
    ],
    '弁天池（西）'
  );
  addWaterSegM(
    [
      [-286, -310],
      [-172, -310],
      [-172, -356],
      [-286, -356],
    ],
    '弁天池（北）'
  );
  addWaterSegM(
    [
      [-286, -432],
      [-172, -432],
      [-172, -482],
      [-286, -482],
    ],
    '弁天池（南）'
  );
  addWaterSegM([
    [-196, -356],
    [-172, -356],
    [-172, -384],
    [-196, -384],
  ]);
  addWaterSegM([
    [-196, -408],
    [-172, -408],
    [-172, -432],
    [-196, -432],
  ]);
  // Central Boat Pond angling ESE from Nanaibashi -> tightened Hyoutan Bridge
  addWaterSegM(
    [
      [-132, -356],
      [56, -388],
      [56, -502],
      [-132, -456],
    ],
    '井の頭池（スワンボート池）'
  );
  addWaterSegM(
    [
      [56, -388],
      [240, -428],
      [240, -538],
      [56, -502],
    ],
    '井の頭池（東）'
  );
  // Hyoutan Pond -> Suimon Bridge -> Kanda River
  addWaterSegM(
    [
      [276, -442],
      [404, -458],
      [404, -534],
      [276, -540],
    ],
    'ひょうたん池'
  );
  addWaterSegM(
    [
      [442, -478],
      [788, -504],
      [788, -538],
      [442, -522],
    ],
    '神田川'
  );

  // Tamagawa Josui WNW -> ESE canal (Mansuke, Murasaki & Saiwai bridges!)
  addWaterSegM(
    [
      [-788, tamagawaN(-788) + 18],
      [-414, tamagawaN(-414) + 18],
      [-414, tamagawaN(-414) - 18],
      [-788, tamagawaN(-788) - 18],
    ],
    '玉川上水（西）'
  );
  addWaterSegM(
    [
      [-360, tamagawaN(-360) + 18],
      [-120, tamagawaN(-120) + 18],
      [-120, tamagawaN(-120) - 18],
      [-360, tamagawaN(-360) - 18],
    ],
    '玉川上水（風の散歩道）'
  );
  addWaterSegM(
    [
      [-72, tamagawaN(-72) + 18],
      [338, tamagawaN(338) + 18],
      [338, tamagawaN(338) - 18],
      [-72, tamagawaN(-72) - 18],
    ],
    '玉川上水（中）'
  );
  // gap 338..374 = 幸橋 (pedestrian bridge)
  addWaterSegM(
    [
      [374, tamagawaN(374) + 18],
      [788, tamagawaN(788) + 18],
      [788, tamagawaN(788) - 18],
      [374, tamagawaN(374) - 18],
    ],
    '玉川上水（東）'
  );

  // 三鷹の森ジブリ美術館 (reception cylinder tower + whimsical brick wing; unified floor label avoids overlap)
  addRectM(-558, -748, -496, -686, 'cylinder_tower', true);
  addRectM(-492, -748, -424, -682, 'red_brick', true);
  // 明星学園 (relocated SW near Ghibli/Mansuke — real location!)
  addRectM(-752, -748, -618, -656, 'building', true, '明星学園');
  // 井の頭三丁目・三鷹台方面 (strictly clear of Keio line, Saiwai Bridge & Tamagawa Josui!)
  addRectM(250, -638, 490, -572, 'building', true, '井の頭三丁目・住宅街');
  addRectM(535, -692, 635, -616, 'building', true, '三鷹台方面');

  // ---- H. TACTICAL VEHICLES & BARRICADES (kept off spawn & alleys) ----
  addRectM(56, 40, 90, 52, 'riot_van', true, '機動隊バス');
  addRectM(154, 240, 174, 266, 'car', true);
  addRectM(-172, 246, -158, 272, 'riot_van', true);
  addRectM(-20, 100, 4, 104, 'barricade', false);
  addRectM(22, -138, 48, -126, 'car', true);
  addRectM(156, -78, 174, -46, 'riot_van', true);
  addRectM(-396, -540, -380, -514, 'car', true);
  addRectM(56, 424, 90, 436, 'riot_van', true);

  // ============================================================================
  // 7. ZONES, LIGHTING, LANDMARKS, ARCADES, EXTRACTION & SPAWNS
  // ============================================================================
  const zones: MapZone[] = [
    { id: 'rotary', name: '吉祥寺駅北口ロータリー', en: 'NORTH ROTARY', rect: rectM(-34, 20, 142, 98), tint: 0x1e2c30 },
    { id: 'harmonica', name: 'ハモニカ横丁', en: 'HARMONICA YOKOCHO', rect: rectM(-145, 20, -34, 88), tint: 0x2b231d },
    { id: 'diagai', name: 'ダイヤ街・さとう・小ざさ', en: 'DIA-GAI / DOME', rect: rectM(-170, 106, 30, 232), tint: 0x1d2b35 },
    { id: 'sunroad', name: 'サンロード商店街', en: 'SUNROAD ARCADE', rect: rectM(26, 98, 142, 418), tint: 0x192e2b },
    { id: 'coppice', name: 'コピス・ロフト・四軒寺', en: 'COPPICE / LOFT / SHIKENDERA', rect: rectM(-168, 232, 32, 392), tint: 0x252d36 },
    { id: 'nakamichi', name: 'PARCO・東急・中道通り', en: 'PARCO / TOKYU / NAKAMICHI', rect: rectM(-788, 20, -168, 340), tint: 0x232931 },
    { id: 'yodobashi', name: '吉祥寺大通り・ヨドバシ・東町', en: 'OODORI / YODOBASHI', rect: rectM(142, 16, 788, 460), tint: 0x212936 },
    { id: 'seikei', name: '武蔵野八幡宮・成蹊大学', en: 'HACHIMANGU / SEIKEI UNIV', rect: rectM(-788, 340, 788, 788), tint: 0x1a2822 },
    { id: 'south_exit', name: '南口・丸井・いせや・末広通り', en: 'PARK ROAD / MARUI / SUEHIRO', rect: rectM(-788, -260, 788, 16), tint: 0x272a30 },
    { id: 'inokashira', name: '井の頭公園・弁財天島・井の頭池', en: 'INOKASHIRA POND / BENZAITEN', rect: rectM(-360, -580, 788, -260), tint: 0x142b23 },
    { id: 'tamagawa_ghibli', name: '玉川上水・自然文化園・三鷹の森', en: 'TAMAGAWA / ZOO / GHIBLI', rect: rectM(-788, -788, 788, -560), tint: 0x172b28 },
  ];

  const streetLights: StreetLight[] = [
    { x: mx(16), y: my(54), radius: 330, color: 0x6ee7b7 }, // Rotary spawn
    { x: mx(-88), y: my(56), radius: 260, color: 0xfdba74 }, // Harmonica warm lanterns
    { x: mx(-48), y: my(178), radius: 280, color: 0x38bdf8 }, // Dia-gai Central Dome
    { x: mx(44), y: my(140), radius: 280, color: 0x34d399 }, // Sunroad south
    { x: mx(40), y: my(280), radius: 290, color: 0x6ee7b7 }, // Sunroad mid
    { x: mx(34), y: my(390), radius: 290, color: 0x34d399 }, // Sunroad north / Itsukaichi
    { x: mx(-170), y: my(168), radius: 270, color: 0xfef3c7 }, // PARCO / Uniqlo Y-fork
    { x: mx(-190), y: my(270), radius: 260, color: 0xfde68a }, // Tokyu / Coppice
    { x: mx(165), y: my(130), radius: 310, color: 0x7dd3fc }, // Oodori / Yodobashi
    { x: mx(-155), y: my(415), radius: 310, color: 0xfca5a5 }, // Hachimangu torii
    { x: mx(-445), y: my(600), radius: 340, color: 0x6ee7b7 }, // Seikei clock tower
    { x: mx(-188), y: my(-146), radius: 280, color: 0xfde68a }, // Iseya Souhonten corner
    { x: mx(-152), y: my(-398), radius: 310, color: 0x86efac }, // Nanaibashi Bridge
    { x: mx(-234), y: my(-394), radius: 290, color: 0xfca5a5 }, // Benzaiten Island
    { x: mx(423), y: my(-496), radius: 300, color: 0x6ee7b7 }, // Suimon Bridge / Koen Sta
    { x: mx(-388), y: my(-603), radius: 300, color: 0x7dd3fc }, // Mansuke Bridge
    { x: mx(-526), y: my(-718), radius: 290, color: 0xfde047 }, // Ghibli Museum
  ];

  const landmarks: MapLandmark[] = [
    { x: mx(-14), y: my(46), radius: 18, kind: 'statue', label: 'ゾウのはな子像', color: 0x94a3b8 },
    { x: mx(46), y: my(106), radius: 16, kind: 'clock_tower', label: 'サンロード時計', color: 0x6ee7b7 },
    { x: mx(-64), y: my(188), radius: 14, kind: 'queue_cones', label: 'さとう丸メンチ行列', color: 0xfbbf24 },
    { x: mx(-156), y: my(418), radius: 24, kind: 'torii', label: '武蔵野八幡宮鳥居', color: 0xdc2626 },
    { x: mx(-445), y: my(654), radius: 22, kind: 'clock_tower', label: '成蹊大学 時計塔', color: 0x6ee7b7 },
    { x: mx(-208), y: my(-396), radius: 22, kind: 'torii', label: '弁財天鳥居', color: 0xdc2626 },
    { x: mx(258), y: my(-486), radius: 16, kind: 'statue', label: 'ひょうたん橋', color: 0x7dd3fc },
    { x: mx(-496), y: my(-672), radius: 18, kind: 'statue', label: '三鷹の森 案内像', color: 0xfde047 },
  ];

  const polyArcades: PolyArcadeShape[] = [
    // サンロード商店街 (stops cleanly at Itsukaichi-kaido south curb)
    {
      points: makeRibbonPoly(mx(46), my(106), mx(35), my(390), 26 * M),
      roofColor: 0x34d399,
      ribColor: 0x6ee7b7,
      axisAngle: Math.atan2(my(390) - my(106), mx(35) - mx(46)),
      label: 'サンロード商店街',
    },
    // ダイヤ街 East Zone
    {
      points: makeRibbonPoly(mx(42), my(178), mx(-48), my(178), 20 * M),
      roofColor: 0x38bdf8,
      ribColor: 0x93c5fd,
      axisAngle: Math.PI,
      label: 'ダイヤ街 East',
    },
    // ダイヤ街 West Zone (チェリーナード)
    {
      points: makeRibbonPoly(mx(-48), my(178), mx(-168), my(200), 18 * M),
      roofColor: 0x38bdf8,
      ribColor: 0x93c5fd,
      axisAngle: Math.atan2(my(200) - my(178), mx(-168) - mx(-48)),
      label: 'ダイヤ街 West',
    },
    // ダイヤ街 South Zone
    {
      points: makeRibbonPoly(mx(-48), my(178), mx(-84), my(100), 18 * M),
      roofColor: 0x38bdf8,
      ribColor: 0x93c5fd,
      axisAngle: Math.atan2(my(100) - my(178), mx(-84) - mx(-48)),
      label: 'ダイヤ街 South',
    },
  ];

  const crateSpawns: CrateSpawn[] = [];
  const cs = (e: number, n: number, kind: 'wood' | 'military' | 'syringe', tier?: 'green' | 'blue' | 'purple' | 'gold') =>
    addCrate(crateSpawns, mx(e), my(n), kind, tier);
  cs(2, 62, 'wood'); cs(50, 74, 'wood'); // Rotary start
  cs(-107, 66, 'military', 'green'); cs(-107, 42, 'syringe'); cs(-69, 42, 'wood'); // Harmonica alley intersections
  cs(-48, 178, 'military', 'blue'); cs(-118, 186, 'wood'); cs(40, 220, 'wood'); // Dia-gai & Satou
  cs(38, 310, 'military', 'green'); cs(34, 376, 'military', 'blue'); // Sunroad
  cs(-98, 240, 'wood'); cs(-54, 318, 'syringe'); // Coppice & Shiken-dera
  cs(-168, 148, 'wood'); cs(-340, 182, 'military', 'green'); cs(-436, 146, 'military', 'blue'); // PARCO / Nakamichi / Nishi Park
  cs(-620, 198, 'wood'); cs(166, 165, 'military', 'green'); cs(344, 150, 'military', 'blue'); // Yodobashi
  cs(376, 320, 'syringe'); cs(612, 226, 'wood'); // Higashicho
  cs(-152, 444, 'military', 'purple'); cs(-445, 588, 'military', 'gold'); cs(-528, 620, 'syringe'); // Hachimangu / Seikei
  cs(-86, -46, 'wood'); cs(12, -138, 'military', 'green'); cs(-168, -220, 'wood'); // South / Marui / Iseya
  cs(278, -40, 'wood'); cs(520, -104, 'military', 'blue'); // Suehiro / Inokashira-dori
  cs(-152, -366, 'syringe'); cs(-254, -372, 'military', 'purple'); // Nanaibashi & Benzaiten Island!
  cs(64, -340, 'wood'); cs(258, -456, 'military', 'blue'); cs(423, -468, 'military', 'purple'); // Hyoutan & Suimon
  cs(-394, -584, 'wood'); cs(-546, -666, 'military', 'gold'); cs(-108, -616, 'syringe'); // Mansuke / Ghibli / Murasaki
  cs(-396, -424, 'military', 'green'); cs(-610, -540, 'wood'); cs(110, -640, 'military', 'blue'); // Zoo / West Park

  const zombieSpawns: ZombieSpawn[] = [];
  const zs = (e: number, n: number, type: 'walker' | 'runner' | 'riot' | 'shrieker' | 'elite') =>
    addZombie(zombieSpawns, mx(e), my(n), type);
  zs(-12, 86, 'walker'); zs(96, 86, 'walker'); zs(0, -10, 'runner'); // Rotary & passage
  zs(-88, 42, 'runner'); zs(-107, 66, 'runner'); zs(-69, 66, 'shrieker'); // Harmonica tight ambush
  zs(-48, 178, 'walker'); zs(-100, 176, 'walker'); zs(42, 165, 'walker'); // Dia-gai
  zs(38, 255, 'runner'); zs(34, 345, 'riot'); zs(-54, 318, 'walker'); // Sunroad / Shiken-dera
  zs(-168, 198, 'walker'); zs(-260, 180, 'runner'); zs(-436, 152, 'walker'); zs(-630, 196, 'runner'); // Nakamichi
  zs(166, 110, 'walker'); zs(166, 260, 'runner'); zs(344, 210, 'riot'); zs(440, 310, 'walker'); // Oodori / Yodobashi
  zs(-156, 440, 'elite'); zs(-445, 550, 'riot'); zs(-310, 560, 'walker'); zs(300, 446, 'runner'); // North
  zs(-180, -148, 'walker'); zs(-150, -240, 'walker'); zs(110, -130, 'riot'); zs(310, -38, 'walker'); // South / Suehiro
  zs(404, -378, 'runner'); zs(415, -518, 'shrieker'); zs(258, -514, 'runner'); // Keio / Suimon / Hyoutan
  zs(-152, -432, 'walker'); zs(-218, -414, 'elite'); zs(30, -540, 'walker'); // Nanaibashi & Benzaiten
  zs(-378, -622, 'runner'); zs(-476, -664, 'elite'); zs(-84, -656, 'riot'); // Ghibli / Bridges
  zs(-560, -262, 'walker'); zs(-420, -424, 'runner'); zs(140, -640, 'walker'); zs(380, -560, 'runner'); // Outer

  const extractionCandidates = [
    { x: mx(34), y: my(406), name: 'サンロード北口・五日市街道' },
    { x: mx(-445), y: my(595), name: '成蹊大学・ケヤキ並木正門' },
    { x: mx(-156), y: my(432), name: '武蔵野八幡宮・八幡宮前' },
    { x: mx(-436), y: my(146), name: '吉祥寺西公園・中道通り奥' },
    { x: mx(346), y: my(230), name: '吉祥寺シアター・東町' },
    { x: mx(-234), y: my(-370), name: '井の頭弁財天（弁天島）' },
    { x: mx(-152), y: my(-398), name: '井の頭公園・七井橋中央' },
    { x: mx(426), y: my(-496), name: '井の頭公園駅（水門橋）' },
    { x: mx(-512), y: my(-658), name: '三鷹の森ジブリ美術館前' },
    { x: mx(-96), y: my(-636), name: '玉川上水・むらさき橋' },
  ];

  const labels = [
    { text: '吉祥寺駅', x: mx(0), y: my(4), color: 0xf8fafc, size: 16 },
    { text: 'ハモニカ横丁', x: mx(-88), y: my(54), color: 0xfdba74, size: 15 },
    { text: '吉祥寺駅北口ロータリー', x: mx(44), y: my(60), color: 0x6ee7b7, size: 15 },
    { text: '平和通り', x: mx(-20), y: my(97), color: 0xe2e8f0, size: 13 },
    { text: 'ダイヤ街中央ドーム', x: mx(-48), y: my(178), color: 0x7dd3fc, size: 13 },
    { text: '中道通り', x: mx(-430), y: my(190), color: 0xfef3c7, size: 15 },
    { text: '公園通り（吉祥寺通り）', x: mx(-182), y: my(332), color: 0xfde68a, size: 15 },
    { text: '吉祥寺大通り', x: mx(165), y: my(220), color: 0xfde68a, size: 16 },
    { text: '五日市街道', x: mx(360), y: my(itsukaichiN(360)), color: 0xe2e8f0, size: 16 },
    { text: '成蹊大学ケヤキ並木参道', x: mx(-445), y: my(480), color: 0x6ee7b7, size: 15 },
    { text: '井の頭通り', x: mx(235), y: my(inokashiraN(235)), color: 0xfbbf24, size: 16 },
    { text: '七井橋通り', x: mx(-150), y: my(-220), color: 0xfdba74, size: 13 },
    { text: '末広通り', x: mx(485), y: my(-27), color: 0x6ee7b7, size: 14 },
    { text: '水生物園（分園）', x: mx(-75), y: my(-299), color: 0x86efac, size: 13 },
    { text: '七井橋', x: mx(-152), y: my(-404), color: 0x86efac, size: 15 },
    { text: 'ひょうたん橋', x: mx(258), y: my(-488), color: 0x7dd3fc, size: 14 },
    { text: '水門橋', x: mx(423), y: my(-496), color: 0x7dd3fc, size: 14 },
    { text: '西園・競技場', x: mx(106), y: my(-590), color: 0xcbd5e1, size: 14 },
    { text: '玉川上水（万助橋）', x: mx(-388), y: my(-603), color: 0x7dd3fc, size: 15 },
    { text: 'むらさき橋', x: mx(-96), y: my(-637), color: 0x7dd3fc, size: 14 },
    { text: '幸橋', x: mx(356), y: my(tamagawaN(356)), color: 0x7dd3fc, size: 14 },
    { text: '三鷹の森ジブリ美術館', x: mx(-492), y: my(-764), color: 0xfde047, size: 15 },
    { text: '京王井の頭線（渋谷方面 SE）', x: mx(315), y: my(keioN(315) + 42), color: 0xe2e8f0, size: 15 },
  ];

  const crosswalks = [
    { x: mx(10), y: my(98), count: 8 },
    { x: mx(-176), y: my(102), count: 9, vertical: true },
    { x: mx(148), y: my(102), count: 9, vertical: true },
    { x: mx(-176), y: my(-146), count: 9, vertical: true },
    { x: mx(148), y: my(-114), count: 9, vertical: true },
  ];

  return sanitizeMapSpawns({
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    playerSpawn: { x: mx(16), y: my(54) },
    neonArch: { x: mx(33), y: my(108), w: 26 * M, h: 24, label: 'サンロード商店街' },
    zones,
    obstacles,
    streetLights,
    crateSpawns,
    zombieSpawns,
    extractionCandidates,
    landmarks,
    // Intentionally NO AI backdrop wallpaper on Kichijoji — pure vector GIS cartography!
    visualTheme: {
      baseColor: 0x1b242e,
      archColor: 0x065f46,
      archGlowColor: 0x34d399,
      sidewalks,
      parks,
      roads,
      polyRoads,
      plazas,
      crosswalks,
      polyArcades,
      labels,
    },
  });
}
