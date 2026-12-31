import type {
  BikeRowShape,
  LanternStringShape,
  LineCrosswalkShape,
  MapLandmark,
  OverheadTrackCanopyShape,
  ParkShape,
  PlazaShape,
  PolyArcadeShape,
  RoadMarkingShape,
  SidewalkShape,
  StairFlightShape,
  SwanBoatShape,
} from '../../KabukichoMap';
import { makeRibbonPoly } from '../mapUtils';
import {
  INOKASHIRA_NODES,
  KEIO_NODES,
  KICHIJOJI_DORI_NODES,
  KOEN_NODES,
  M,
  NANAIBASHI_NODES,
  OODORI_NODES,
  THETA_GRID,
  THETA_JR,
  heiwaN,
  honchoShindoE,
  itsukaichiN,
  jrN,
  keioE,
  koenE,
  localToEN,
  makeAngledPlazaM,
  makeCrosswalkM,
  makeOrientedPlazaBoxM,
  makeRoadM,
  makeSidewalkRibbonM,
  mx,
  my,
  oodoriE,
  polyM,
  rectM,
  scatterTrees,
  suehiroN,
  sunroadE,
} from './kichijojiCoords';

export interface KichijojiInfraBundle {
  parks: ParkShape[];
  sidewalks: SidewalkShape[];
  roads: { rect: { x: number; y: number; w: number; h: number }; color: number; dashedAxis?: 'h' | 'v'; dashColor?: number }[];
  polyRoads: {
    points: number[];
    color: number;
    centerLine?: { x1: number; y1: number; x2: number; y2: number; color: number };
  }[];
  plazas: PlazaShape[];
  crosswalks: { x: number; y: number; count: number; vertical?: boolean }[];
  lineCrosswalks: LineCrosswalkShape[];
  overheadTrackCanopies: OverheadTrackCanopyShape[];
  roadMarkings: RoadMarkingShape[];
  polyArcades: PolyArcadeShape[];
  lanternStrings: LanternStringShape[];
  streetTrees: { x: number; y: number; r: number }[];
  bikeRows: BikeRowShape[];
  stairs: StairFlightShape[];
  swanBoats: SwanBoatShape[];
  landmarks: MapLandmark[];
}

export function buildKichijojiInfra(): KichijojiInfraBundle {
  // Helper: keep trees out of the GSI-traced real Inokashira Pond & bridges
  const isInPondOrDeck = (e: number, n: number): boolean => {
    // West bay (弁天池 & 弁天島)
    if (e > -410 && e < -210 && n > -395 && n < -215) return true;
    // Suiseibutsuen north bank clearing
    if (e > -425 && e < -345 && n > -325 && n < -250) return true;
    // Nanaibashi & Boat Pier & Outdoor Stage
    if (e > -268 && e < -80 && n > -415 && n < -308) return true;
    // East diagonal Boat Pond -> Hyotan Pond
    const pondCenterN = -362 - (e + 190) * 0.56;
    if (e >= -260 && e <= 255 && Math.abs(n - pondCenterN) < 55) return true;
    // Pepa Cafe Forest south shore clearing (-257, -462)
    if (Math.hypot(e + 257, n + 462) < 20) return true;
    // Keio viaduct corridor
    if (e > keioE(n) - 18 && e < keioE(n) + 18) return true;
    // Kichijoji-dori west boundary
    if (e < -410) return true;
    return false;
  };

  // 1. Parks & Precinct Greenery (aligned to GSI aerial canopy!)
  const parks: ParkShape[] = [
    // 井の頭恩賜公園 (south of Gotenyama/Minamicho-1 down to Hyotan-bashi)
    {
      points: polyM([
        [-438, -190],
        [-220, -210],
        [-145, -245],
        [-75, -310],
        [45, -380],
        [150, -455],
        [295, -622],
        [-438, -622],
      ]),
      color: 0x1a3828,
      trees: scatterTrees(101, -424, -612, 280, -215, 130, 22, 40, isInPondOrDeck),
    },
    // 武蔵野八幡宮 社叢（north of Itsukaichi-kaido at WGS84 e=+41, n=+525）
    {
      points: polyM([
        [0, 442],
        [94, 424],
        [102, 560],
        [6, 560],
      ]),
      color: 0x1a3826,
      trees: scatterTrees(202, 6, 446, 94, 552, 24, 18, 28, (e, n) => e > 22 && e < 62 && n > 460 && n < 548),
    },
    // 四軒寺境内林（月窓寺・光専寺・蓮乗寺 — exact GSI green canopy）
    {
      points: polyM([
        [-48, 305],
        [92, 290],
        [110, 402],
        [-28, 418],
      ]),
      color: 0x1c3a29,
      trees: scatterTrees(303, -38, 308, 92, 402, 18, 15, 24, (e, n) => {
        if (Math.hypot(e - 58, n - 332) < 18) return true;
        if (Math.hypot(e - 12, n - 373) < 18) return true;
        if (Math.hypot(e + 25, n - 385) < 18) return true;
        return false;
      }),
    },
    // 井の頭自然文化園 本園
    {
      points: polyM([
        [-442, -165],
        [-388, -165],
        [-388, -268],
        [-442, -268],
      ]),
      color: 0x1a3a28,
      trees: scatterTrees(505, -438, -260, -396, -172, 10, 16, 26),
    },
  ];

  // 2. Curved Lakeside Park Paths (池畔園路) — traced onto real GSI park shoreline!
  const northShoreNodes: [number, number][] = [
    [-392, -280],
    [-345, -225],
    [-272, -242],
    [-228, -288],
    [-196, -326],
    [-138, -338],
    [-82, -378],
    [-22, -430],
    [45, -472],
    [118, -508],
    [186, -544],
    [232, -582],
  ];
  const southShoreNodes: [number, number][] = [
    [-392, -356],
    [-356, -388],
    [-300, -388],
    [-256, -358],
    [-242, -394],
    [-178, -408],
    [-115, -424],
    [-46, -472],
    [18, -518],
    [88, -556],
    [156, -582],
    [214, -604],
  ];

  const sidewalks: SidewalkShape[] = [];
  for (let i = 0; i < northShoreNodes.length - 1; i++) {
    sidewalks.push(makeSidewalkRibbonM(northShoreNodes[i][0], northShoreNodes[i][1], northShoreNodes[i + 1][0], northShoreNodes[i + 1][1], 8.0, 0x5c4f3d));
  }
  for (let i = 0; i < southShoreNodes.length - 1; i++) {
    sidewalks.push(makeSidewalkRibbonM(southShoreNodes[i][0], southShoreNodes[i][1], southShoreNodes[i + 1][0], southShoreNodes[i + 1][1], 7.5, 0x5a4c3b));
  }
  // Connect Outdoor Stage (-90, -354) & Pepa Cafe Forest (-257, -462)
  sidewalks.push(makeSidewalkRibbonM(-90, -374, -90, -354, 12.0, 0x5c4f3d));
  sidewalks.push(makeSidewalkRibbonM(-242, -394, -257, -462, 9.0, 0x5a4c3b));
  // Hachimangu stone approach (参道) from Itsukaichi-kaido north to Honden
  sidewalks.push(makeSidewalkRibbonM(34, 426, 41, 520, 10.0, 0x62675e));

  // 3. Axis-Aligned Roads (none — all Kichijoji streets use true GSI angles!)
  const roads: KichijojiInfraBundle['roads'] = [];

  // 4. GSI Zoom-18 Exact Arterial & Shopping Street Ribbons (distinct tactical colors!)
  const polyRoads: KichijojiInfraBundle['polyRoads'] = [
    // 五日市街道 (WNW -> ESE, 18m)
    makeRoadM(-445, itsukaichiN(-445), 315, itsukaichiN(315), 18, 0x3b4858, 0xf8fafc),
    // 平和通り (almost horizontal E-W, between アトレ & ハモニカ/ロータリー!)
    makeRoadM(-225, heiwaN(-225), 92, heiwaN(92), 14, 0x3e4d5e, 0xfde68a),
    // 末広通り (WNW -> ESE east of Kichijoji-ekimae)
    makeRoadM(62, suehiroN(62), 315, suehiroN(315), 12, 0x3a4a4e, 0x6ee7b7),
    // ダイヤ街チェリーナード (true GSI white-vaulted east-west arcade corridor!)
    makeRoadM(-152, 134, 4, 80, 9.5, 0x4b5c6e),
    // ダイヤ街 East entry portal (just west of サンドラッグ/マック wedge, V-fork!)
    makeRoadM(-8, 72, 2, 106, 7.0, 0x56687a),
    // サンロード商店街 (true GSI slope 0.377, -20.66° NNE!)
    makeRoadM(sunroadE(78), 78, sunroadE(408), 408, 10.5, 0x32524a, 0x6ee7b7),
    // 本町新道 (parallel to Sunroad east of Sunroad buildings)
    makeRoadM(honchoShindoE(86), 86, honchoShindoE(410), 410, 9, 0x374656),
    // 武蔵通り (between PARCO/東急 & レンガ館/コピス — parallel to Sunroad/Koen!)
    makeRoadM(-146, 36, -68, 250, 9, 0x3b4958, 0xcbd5e1),
    // 元町通り (perpendicular to Sunroad grid: コピス south / レンガ館 north!)
    makeRoadM(-148, 180, 44, 108, 10, 0x3d4b5c, 0xcbd5e1),
    // 大正通り (perpendicular to Sunroad grid: 東急 north / ロフト south!)
    makeRoadM(-248, 260, 72, 140, 10, 0x3d4b5c, 0xcbd5e1),
    // 八丁通り (north of 東急 / エクセルホテル south)
    makeRoadM(-310, 344, 18, 222, 12, 0x3a4756, 0xcbd5e1),
    // 昭和通り (between PARCO/みずほ & 東急!)
    makeRoadM(-268, 182, -124, 128, 9, 0x394654),
    // 中道通り (south of ユニクロ & PARCO -> west to Kichijoji-dori)
    makeRoadM(-195, 48, -440, 138, 9, 0x454e52, 0xfde68a),
    // パークロード (south of JR west of Kirarina)
    makeRoadM(-195, -42, 34, -56, 10, 0x3b4958),
    // 南北自由通路（はなこみち）under continuous JR viaduct
    makeRoadM(-4, -22, -2, 36, 20, 0x526273),
    // 吉祥寺駅前南町連絡路 (between Marui/Kokaido & Tokyu REI)
    makeRoadM(-10, -112, 34, -224, 9, 0x3a4654),
    // 東急西・裏通り & ヨドバシ裏通り
    makeRoadM(-228, 110, -172, 265, 8.5, 0x374352),
    makeRoadM(188, -110, 266, 392, 9.5, 0x374352),
  ];

  // Piecewise major arterials (GSI-traced!)
  for (let i = 0; i < OODORI_NODES.length - 1; i++) {
    polyRoads.push(makeRoadM(OODORI_NODES[i][0], OODORI_NODES[i][1], OODORI_NODES[i + 1][0], OODORI_NODES[i + 1][1], 21, 0x3a4858, 0xfde68a));
  }
  for (let i = 0; i < INOKASHIRA_NODES.length - 1; i++) {
    polyRoads.push(makeRoadM(INOKASHIRA_NODES[i][0], INOKASHIRA_NODES[i][1], INOKASHIRA_NODES[i + 1][0], INOKASHIRA_NODES[i + 1][1], 17, 0x3a4858, 0xfbbf24));
  }
  for (let i = 0; i < KOEN_NODES.length - 1; i++) {
    polyRoads.push(makeRoadM(KOEN_NODES[i][0], KOEN_NODES[i][1], KOEN_NODES[i + 1][0], KOEN_NODES[i + 1][1], 16, 0x3b4a5a, 0xfde68a));
  }
  for (let i = 0; i < KICHIJOJI_DORI_NODES.length - 1; i++) {
    polyRoads.push(makeRoadM(KICHIJOJI_DORI_NODES[i][0], KICHIJOJI_DORI_NODES[i][1], KICHIJOJI_DORI_NODES[i + 1][0], KICHIJOJI_DORI_NODES[i + 1][1], 16, 0x3b4856, 0xfbbf24));
  }
  // 七井橋通り (warm brick pedestrian shopping promenade straight from Marui to 七井橋!)
  for (let i = 0; i < NANAIBASHI_NODES.length - 1; i++) {
    polyRoads.push(makeRoadM(NANAIBASHI_NODES[i][0], NANAIBASHI_NODES[i][1], NANAIBASHI_NODES[i + 1][0], NANAIBASHI_NODES[i + 1][1], 9.5, 0x6b5340));
  }
  // Guard underpass steel shadow decks (under continuous JR & Keio tracks)
  polyRoads.push(
    { points: makeRibbonPoly(mx(-268), my(jrN(-268)), mx(-238), my(jrN(-238)), 28 * M), color: 0x262f3b },
    { points: makeRibbonPoly(mx(-224), my(jrN(-224)), mx(-196), my(jrN(-196)), 28 * M), color: 0x262f3b },
    { points: makeRibbonPoly(mx(66), my(jrN(66)), mx(94), my(jrN(94)), 28 * M), color: 0x262f3b }
  );

  // 5. Plazas, Rotary, Harmonica Stone Floor, Bentenjima & Real GSI-Traced Bridges
  const plazas: PlazaShape[] = [
    // 北口駅前ロータリー (oval stadium loop centered at (34, 54), aligned to horizontal JR!)
    makeOrientedPlazaBoxM(34, 54, 72, 28, THETA_JR, 0x45535c, 0x94a3b8, 48),
    // 北口中央緑地アイランド (matching real oval green island in GSI photo!)
    makeOrientedPlazaBoxM(30, 54, 34, 12, THETA_JR, 0x2d4a3a, 0x6ee7b7, 24),
    // ハモニカ横丁 石畳路地床 (between 平和通り N38 & ダイヤ街チェリーナード!)
    makeOrientedPlazaBoxM(-72, 68, 108, 44, THETA_JR, 0x5c4635, 0xfdba74, 36),
    // サンロード/ダイヤ街 V字分岐 暖色石畳エプロン（ストリートビュー準拠！）
    makeOrientedPlazaBoxM(4, 78, 34, 12, THETA_JR, 0x736b61, 0xcbd5e1, 16),
    // コピスA/B間 GREENING広場 ウッドデッキ
    makeOrientedPlazaBoxM(-22, 184, 14, 42, THETA_GRID + Math.PI / 2, 0x6b533b, 0xd6bfa2, 20),
    // 武蔵野八幡宮 境内石畳
    makeOrientedPlazaBoxM(41, 496, 48, 82, 0, 0x535952, 0xcbd5e1, 32),
    // 井の頭恩賜公園・七井橋（GSI航空写真ピクセル完全一致の細身 7.5m 石橋！）
    makeAngledPlazaM(-256, -356, -196, -328, 7.5, 0x8f7758, 0xe7d5b8, 22),
    // 弁天島（井の頭弁財天 中島 — GSI exact position!)
    makeOrientedPlazaBoxM(-348, -352, 48, 36, 0, 0x455946, 0x86efac, 26),
    // 弁天橋（北東側 — 水生物園方面）
    makeAngledPlazaM(-330, -334, -310, -304, 6.5, 0x8f7758, 0xe7d5b8, 18),
    // 狛江橋（南側 — 南岸園路へ）
    makeAngledPlazaM(-348, -370, -352, -396, 6.5, 0x8f7758, 0xe7d5b8, 18),
    // お茶の水橋（西端湧水口）
    makeAngledPlazaM(-404, -326, -398, -356, 6.0, 0x8f7758, 0xe7d5b8, 18),
    // ひょうたん橋（東端・井の頭公園駅口方面）
    makeAngledPlazaM(226, -578, 214, -604, 7.2, 0x8f7758, 0xe7d5b8, 18),
    // ボート場桟橋（GSI航空写真の白いボート列の真上！ -236, -380）
    makeAngledPlazaM(-248, -364, -226, -392, 16, 0x7d654b, 0xfef3c7, 20),
    // 野外ステージ前広場（北岸・実座標 -90, -354）
    makeOrientedPlazaBoxM(-90, -362, 34, 20, -0.45, 0x5c5749, 0x86efac, 24),
    // 水生物園（分園）観察デッキ（GSI exact -392, -298）
    makeOrientedPlazaBoxM(-392, -298, 42, 26, 0.2, 0x355945, 0x86efac, 26),
  ];

  // 6. Oriented Tactile Crosswalks (aligned directly onto GSI aerial zebra stripes!)
  const crosswalks: KichijojiInfraBundle['crosswalks'] = [];
  const lineCrosswalks: LineCrosswalkShape[] = [
    // 丸井前大横断歩道（井の頭通り × 七井橋通り）
    makeCrosswalkM(-62, -91, -67, -109, 6.2),
    // 吉祥寺駅前交差点（井の頭通り × 吉祥寺大通り 4方向）
    makeCrosswalkM(49, -104, 71, -110, 4.4),
    makeCrosswalkM(58, -138, 76, -142, 4.2),
    makeCrosswalkM(38, -112, 34, -129, 4.8),
    makeCrosswalkM(84, -118, 80, -136, 4.4),
    // 公園入口交差点（いせや総本店前）
    makeCrosswalkM(-276, -54, -258, -54, 4.2),
    makeCrosswalkM(-278, -82, -260, -82, 4.2),
    // 北口ロータリー東（吉祥寺大通り横断）
    makeCrosswalkM(72, 74, 94, 68, 4.6),
    makeCrosswalkM(70, 42, 92, 36, 4.6),
    // 平和通り横断（ロータリー西端・P.S.FA / ハモニカ仲見世前）
    makeCrosswalkM(-20, 32, -20, 46, 4.6),
    // サンロード南口 V字横断
    makeCrosswalkM(10, 68, 16, 82, 5.0),
    // 吉祥寺大通り（ヨドバシ前・西友前）
    makeCrosswalkM(106, 178, 128, 170, 4.8),
    makeCrosswalkM(140, 272, 162, 264, 4.8),
    makeCrosswalkM(156, 316, 178, 308, 4.8),
    // 公園通り沿い（PARCO・東急・昭和・大正）
    makeCrosswalkM(-198, 76, -182, 70, 4.4),
    makeCrosswalkM(-176, 152, -160, 146, 4.4),
    makeCrosswalkM(-140, 240, -124, 234, 4.4),
    // 五日市街道 × サンロード北口 & 吉祥寺大通り
    makeCrosswalkM(128, 396, 132, 414, 4.6),
    makeCrosswalkM(184, 384, 188, 402, 4.6),
    makeCrosswalkM(182, 378, 204, 370, 4.6),
  ];

  // 7. Continuous Overhead Elevated Railway Canopies (JR 4-track & Keio 2-track — GSI-exact!)
  const overheadTrackCanopies: OverheadTrackCanopyShape[] = [
    {
      points: makeRibbonPoly(mx(-445), my(jrN(-445)), mx(315), my(jrN(315)), 28 * M),
      trackAngle: Math.atan2(my(jrN(315)) - my(jrN(-445)), mx(315) - mx(-445)),
      color: 0x263142,
      railColor: 0xe2e8f0,
      trackCount: 4,
      label: 'JR中央・総武線高架',
    },
    ...KEIO_NODES.slice(0, -1).map(([e1, n1], i) => {
      const [e2, n2] = KEIO_NODES[i + 1];
      return {
        points: makeRibbonPoly(mx(e1), my(n1), mx(e2), my(n2), 14 * M),
        trackAngle: Math.atan2(my(n2) - my(n1), mx(e2) - mx(e1)),
        color: 0x2c334a,
        railColor: 0xc7d2fe,
        trackCount: 2 as const,
        label: i === 2 ? '京王井の頭線高架' : undefined,
      };
    }),
  ];

  // 8. Stop Lines, Lane Dashes & Horizontal Rotary Bus Bays (matching real GSI aerial!)
  const roadMarkings: RoadMarkingShape[] = [
    // Rotary bus bays aligned E-W along the south & north edges of the horizontal island!
    { kind: 'bus_box', x1: mx(10), y1: my(44), x2: mx(28), y2: my(44), width: 32, color: 0x34d399, label: '1-3' },
    { kind: 'bus_box', x1: mx(31), y1: my(44), x2: mx(49), y2: my(44), width: 32, color: 0x34d399, label: '4-6' },
    { kind: 'bus_box', x1: mx(14), y1: my(64), x2: mx(36), y2: my(64), width: 30, color: 0xfbbf24, label: 'TAXI' },
    { kind: 'dashed_line', x1: mx(10), y1: my(54), x2: mx(54), y2: my(54), width: 3.0, color: 0xfde68a },
    // Stop lines
    { kind: 'stop_line', x1: mx(-56), y1: my(-91), x2: mx(-58), y2: my(-101), width: 6, color: 0xf8fafc },
    { kind: 'stop_line', x1: mx(106), y1: my(168), x2: mx(117), y2: my(164), width: 6, color: 0xf8fafc },
  ];

  // 9. Angled Covered Shopping Arcades (GSI-exact Sunroad + Dia-gai translucent glass vault!)
  const polyArcades: PolyArcadeShape[] = [
    {
      points: makeRibbonPoly(mx(sunroadE(80)), my(80), mx(sunroadE(404)), my(404), 9.5 * M),
      roofColor: 0x6ee7b7,
      ribColor: 0xa7f3d0,
      axisAngle: Math.atan2(my(404) - my(80), mx(sunroadE(404)) - mx(sunroadE(80))),
      label: 'サンロード商店街',
    },
    {
      points: makeRibbonPoly(mx(-152), my(134), mx(4), my(80), 9.0 * M),
      roofColor: 0xe2e8f0,
      ribColor: 0xf8fafc,
      axisAngle: Math.atan2(my(80) - my(134), mx(4) - mx(-152)),
      label: 'ダイヤ街チェリーナード',
    },
    {
      points: makeRibbonPoly(mx(-8), my(72), mx(2), my(106), 7.0 * M),
      roofColor: 0xf1ece1,
      ribColor: 0xffffff,
      axisAngle: Math.atan2(my(106) - my(72), mx(2) - mx(-8)),
      label: 'ダイヤ街 East',
    },
  ];

  // 10. Red Paper Lantern Strings (赤提灯) snapped onto Harmonica 5 alleys!
  const hLantern = (lx: number, ly0: number, ly1: number, col: number): LanternStringShape => {
    const [e0, n0] = localToEN(-72, 68, lx, ly0, THETA_JR);
    const [e1, n1] = localToEN(-72, 68, lx, ly1, THETA_JR);
    return { x1: mx(e0), y1: my(n0), x2: mx(e1), y2: my(n1), color: col, count: 5 };
  };
  const lanternStrings: LanternStringShape[] = [
    hLantern(34, -18, 18, 0xef4444), // 仲見世
    hLantern(16, -18, 18, 0xf97316), // 中央
    hLantern(-2, -18, 18, 0xef4444), // 朝日
    hLantern(-20, -18, 18, 0xf59e0b), // のれん
    hLantern(-38, -18, 18, 0xef4444), // 祥和会
    { x1: mx(-280), y1: my(-65), x2: mx(-256), y2: my(-68), color: 0xef4444, count: 4 },
    { x1: mx(-139), y1: my(-262), x2: mx(-144), y2: my(-286), color: 0xf97316, count: 4 },
  ];

  // 11. Kerbside Street Trees (街路樹桝)
  const streetTrees: { x: number; y: number; r: number }[] = [];
  for (let n = 100; n <= 360; n += 56) {
    const oe = oodoriE(n);
    streetTrees.push({ x: mx(oe - 13), y: my(n), r: 15 });
    streetTrees.push({ x: mx(oe + 13), y: my(n), r: 15 });
  }
  for (let n = 80; n <= 360; n += 58) {
    const ke = koenE(n);
    streetTrees.push({ x: mx(ke - 11), y: my(n), r: 15 });
    streetTrees.push({ x: mx(ke + 11), y: my(n), r: 15 });
  }

  // 12. Commuter Bicycle Rows
  const bikeRows: BikeRowShape[] = [
    { x: mx(-2), y: my(30), len: 80 },
    { x: mx(68), y: my(60), len: 90 },
    { x: mx(152), y: my(292), len: 80, vertical: true },
    { x: mx(-86), y: my(-146), len: 90, vertical: true },
  ];

  // 13. Park Entrance & Station Stairs
  const stairs: StairFlightShape[] = [
    { rect: rectM(-202, -334, -188, -320), steps: 8, horizontal: false, color: 0xd6bfa2 }, // 七井橋北階段
    { rect: rectM(-262, -366, -248, -352), steps: 6, horizontal: false, color: 0xd6bfa2 }, // 七井橋南階段
    { rect: rectM(-10, 26, 8, 34), steps: 5, horizontal: false, color: 0x94a3b8 }, // 北口中央階段
  ];

  // 14. Top-Down Swan Boats inside the REAL GSI-traced Boat Pond!
  const swanBoats: SwanBoatShape[] = [
    { x: mx(-215), y: my(-365), angle: 0.4 },
    { x: mx(-182), y: my(-368), angle: -0.5 },
    { x: mx(-148), y: my(-382), angle: 2.4 },
    { x: mx(-110), y: my(-400), angle: 0.25 },
    { x: mx(-70), y: my(-426), angle: -2.2 },
    { x: mx(-28), y: my(-458), angle: 0.7 },
    { x: mx(22), y: my(-490), angle: 2.9 },
    { x: mx(78), y: my(-524), angle: -0.4 },
    { x: mx(134), y: my(-552), angle: 1.0 },
    { x: mx(186), y: my(-574), angle: -2.5 },
  ];

  // 15. Signature Local Landmarks (Satou/Ozasa queue cones on SOUTH side of Dia-gai 1-1-8!)
  const landmarks: MapLandmark[] = [
    { x: mx(24), y: my(46), radius: 22, kind: 'statue', label: 'ゾウのはな子像', color: 0x94a3b8 },
    { x: mx(22), y: my(80), radius: 18, kind: 'clock_tower', label: 'サンロード時計', color: 0x6ee7b7 },
    { x: mx(-64), y: my(102), radius: 15, kind: 'queue_cones', label: 'さとう/小ざさ行列', color: 0xfbbf24 },
    { x: mx(36), y: my(436), radius: 28, kind: 'torii', label: '武蔵野八幡宮 大鳥居', color: 0xdc2626 },
    { x: mx(50), y: my(466), radius: 18, kind: 'fountain', label: '手水舎', color: 0x7dd3fc },
    { x: mx(-324), y: my(-336), radius: 22, kind: 'torii', label: '弁財天 鳥居', color: 0xdc2626 },
    { x: mx(-22), y: my(182), radius: 19, kind: 'parasol', label: 'GREENING広場', color: 0x34d399 },
  ];

  void THETA_GRID;

  return {
    parks,
    sidewalks,
    roads,
    polyRoads,
    plazas,
    crosswalks,
    lineCrosswalks,
    overheadTrackCanopies,
    roadMarkings,
    polyArcades,
    lanternStrings,
    streetTrees,
    bikeRows,
    stairs,
    swanBoats,
    landmarks,
  };
}
