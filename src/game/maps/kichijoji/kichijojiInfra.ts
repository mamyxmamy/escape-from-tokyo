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
  KICHIJOJI_DORI_NODES,
  KOEN_NODES,
  M,
  NANAIBASHI_NODES,
  THETA_JR,
  THETA_OODORI,
  heiwaN,
  honchoShindoE,
  inokashiraN,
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
  // Helper: check if (e, n) falls inside the diagonal Inokashira Pond / bridges / facilities
  const isInPondOrDeck = (e: number, n: number): boolean => {
    // Benten western basin & Bentenjima
    if (e > -418 && e < -218 && n > -444 && n < -308) return true;
    // Suiseibutsuen north bank clearing
    if (e > -422 && e < -338 && n > -328 && n < -266) return true;
    // Nanaibashi & Boat Pier & Outdoor Stage north shore
    if (e > -256 && e < -74 && n > -474 && n < -344) return true;
    // Diagonal Boat Pond -> Hyotan Pond corridor
    const pondCenterN = -426 - (e + 160) * 0.42;
    if (e >= -220 && e <= 258 && Math.abs(n - pondCenterN) < 62) return true;
    // Pepa Cafe Forest clearing on south shore (-254, -464)
    if (Math.hypot(e + 254, n + 464) < 18) return true;
    // Nanaibashi approach stairs
    if (e > -216 && e < -140 && n > -360 && n < -286) return true;
    // Keio corridor east of pond
    if (e > keioE(n) - 18 && e < keioE(n) + 18) return true;
    // Kichijoji-dori west boundary
    if (e < -412) return true;
    return false;
  };

  // 1. Parks & Precinct Greenery
  const parks: ParkShape[] = [
    // 井の頭恩賜公園 (full valley south of Gotenyama / Minamicho-1 down to Hyotan-bashi)
    {
      points: polyM([
        [-438, -225],
        [-198, -228],
        [-128, -264],
        [-70, -296],
        [108, -320],
        [182, -370],
        [308, -622],
        [-438, -622],
      ]),
      color: 0x13281e,
      trees: scatterTrees(
        101,
        -424,
        -612,
        292,
        -240,
        150,
        24,
        44,
        isInPondOrDeck
      ),
    },
    // 武蔵野八幡宮 社叢（north of Itsukaichi-kaido at exact WGS84 e=+41, n=+525）
    {
      points: polyM([
        [-4, 422],
        [88, 415],
        [98, 560],
        [-2, 560],
      ]),
      color: 0x152d20,
      trees: scatterTrees(
        202,
        4,
        430,
        88,
        552,
        26,
        18,
        30,
        (e, n) => e > 20 && e < 62 && n > 442 && n < 548
      ),
    },
    // 四軒寺境内林（月窓寺・光専寺・蓮乗寺）
    {
      points: polyM([
        [-58, 304],
        [80, 300],
        [86, 404],
        [-50, 410],
      ]),
      color: 0x172d22,
      trees: scatterTrees(303, -46, 312, 74, 398, 18, 15, 25, (e, n) => {
        // Keep temple main halls relatively open
        if (Math.hypot(e - 58, n - 332) < 16) return true;
        if (Math.hypot(e - 12, n - 373) < 16) return true;
        if (Math.hypot(e + 25, n - 385) < 16) return true;
        return false;
      }),
    },
    // 井の頭自然文化園 本園（動物園東縁・吉祥寺通り西側）
    {
      points: polyM([
        [-442, -160],
        [-388, -160],
        [-388, -268],
        [-442, -268],
      ]),
      color: 0x162f22,
      trees: scatterTrees(505, -438, -260, -396, -172, 10, 16, 26),
    },
  ];

  // 2. Curved Lakeside Park Paths (池畔園路) & Key Urban Sidewalk Aprons
  const northShoreNodes: [number, number][] = [
    [-412, -318],
    [-368, -304],
    [-304, -318],
    [-254, -342],
    [-214, -380],
    [-190, -372],
    [-142, -386],
    [-86, -404],
    [-20, -432],
    [48, -464],
    [118, -502],
    [180, -544],
    [224, -578],
  ];
  const southShoreNodes: [number, number][] = [
    [-414, -356],
    [-392, -396],
    [-354, -402],
    [-304, -424],
    [-238, -444],
    [-178, -474],
    [-110, -496],
    [-34, -514],
    [42, -536],
    [116, -562],
    [182, -588],
    [214, -604],
  ];

  const sidewalks: SidewalkShape[] = [];
  for (let i = 0; i < northShoreNodes.length - 1; i++) {
    sidewalks.push(
      makeSidewalkRibbonM(
        northShoreNodes[i][0],
        northShoreNodes[i][1],
        northShoreNodes[i + 1][0],
        northShoreNodes[i + 1][1],
        8.5,
        0x3b352d
      )
    );
  }
  for (let i = 0; i < southShoreNodes.length - 1; i++) {
    sidewalks.push(
      makeSidewalkRibbonM(
        southShoreNodes[i][0],
        southShoreNodes[i][1],
        southShoreNodes[i + 1][0],
        southShoreNodes[i + 1][1],
        8.0,
        0x3a342c
      )
    );
  }
  // Connect north promenade to Outdoor Stage (-94, -356) & south shore to Pepa Cafe (-254, -464)
  sidewalks.push(makeSidewalkRibbonM(-94, -398, -94, -356, 12.0, 0x3b352d));
  sidewalks.push(makeSidewalkRibbonM(-246, -442, -254, -464, 10.0, 0x3a342c));
  // Suiseibutsuen interior garden paths
  sidewalks.push(makeSidewalkRibbonM(-402, -310, -350, -304, 7.0, 0x2f4335));
  // Hachimangu stone approach (参道) from Itsukaichi-kaido north to Honden
  sidewalks.push(makeSidewalkRibbonM(34, 412, 41, 520, 10.0, 0x3e423b));

  // 3. Axis-Aligned Roads (minimal — true Kichijoji streets are angled!)
  const roads: KichijojiInfraBundle['roads'] = [];

  // 4. Verified Geodetic Arterial & Shopping Street Ribbons (polyRoads)
  const polyRoads: KichijojiInfraBundle['polyRoads'] = [
    // 五日市街道 (WNW -> ESE, 18m)
    makeRoadM(-445, itsukaichiN(-445), 315, itsukaichiN(315), 18, 0x2b3643, 0xe2e8f0),
    // 吉祥寺大通り (SSW -> NNE, 22m — ends at 吉祥寺駅前交差点 n=-128 south of LABI, east of 東急REI)
    makeRoadM(oodoriE(-128), -128, oodoriE(568), 568, 22, 0x2c3745, 0xfde68a),
    // 東急REI東脇の南町連絡路 (narrow lane south of 吉祥寺駅前交差点)
    makeRoadM(66, -128, 108, -240, 10, 0x283340),
    // 平和通り (WNW -> ESE, 15m, north edge of Rotary & Harmonica)
    makeRoadM(-140, heiwaN(-140), 96, heiwaN(96), 15, 0x2b3643, 0xe2e8f0),
    // 末広通り (WNW -> ESE east of Kichijoji-ekimae intersection, 12m)
    makeRoadM(68, suehiroN(68), 315, suehiroN(315), 12, 0x2b363e, 0x6ee7b7),
    // 八丁通り (north of Tokyu / Loft, 14m)
    makeRoadM(-310, 326, 20, 294, 14, 0x293441, 0xcbd5e1),
    // 大正通り (Tokyu north -> south of ロフト / north of コピス -> Sunroad, 9m)
    makeRoadM(-260, 258, -108, 240, 9, 0x2a3542, 0xcbd5e1),
    makeRoadM(-108, 240, 48, 236, 9, 0x2a3542, 0xcbd5e1),
    // 昭和通り (Tokyu south -> Koen-dori, 9m)
    makeRoadM(-280, 178, -124, 166, 9, 0x283340),
    // 元町通り (Coppice south / Cosmo north -> Honcho Shindo, 10m)
    makeRoadM(-128, 168, 42, 160, 10, 0x2a3542),
    // 中道通り (south of Uniqlo & PARCO, WNW toward Kichijoji-dori, 9m)
    makeRoadM(-150, 40, -221, 47, 9, 0x2c363e, 0xfde68a),
    makeRoadM(-221, 47, -440, 74, 9, 0x2c363e, 0xfde68a),
    // サンロード商店街 (true WGS84 NNE bearing 15.9°: e=6 at n=70 -> e=101 at n=403, ~309m arcade!)
    makeRoadM(6, 70, sunroadE(403), 403, 11, 0x253835, 0x6ee7b7),
    // 本町新道 (NNE between Sunroad East multi-tenant buildings & Seiyu/Early blocks, 9m)
    makeRoadM(honchoShindoE(64), 64, honchoShindoE(398), 398, 9, 0x26313d),
    // プチロード (west of Coppice A & Loft -> Hatcho-dori, 7m)
    makeRoadM(-112, 168, -94, 248, 7, 0x2a333f),
    makeRoadM(-94, 248, -92, 304, 7, 0x2a333f),
    // パークロード (South Exit -> Koen-dori, 10m)
    makeRoadM(-168, -42, 16, -66, 10, 0x2c3744),
    // 南北自由通路（はなこみち）under continuous JR viaduct
    makeRoadM(-4, -30, 4, 34, 24, 0x394656),
    // ダイヤ街 3-branch pedestrian beds + Street-View-matched east portal right beside サンロード!
    makeRoadM(-60, 82, -54, 112, 9.5, 0x28383c),
    makeRoadM(-54, 112, -4, 116, 10, 0x28383c),
    makeRoadM(-18, 73, -8, 134, 7.5, 0x2c3c40), // ダイヤ街 東入口 (just west of サンドラッグ/マック wedge!)
    makeRoadM(-54, 112, -124, 134, 9.5, 0x28383c),
    // 東急裏通り & ヨドバシ裏通り
    makeRoadM(-240, 108, -222, 326, 9, 0x26303c),
    makeRoadM(188, -110, 250, 392, 10, 0x26303c),
    // 女子大通り東端接続案内（東側道路）
    makeRoadM(165, 224, 315, 206, 9, 0x26303c),
  ];

  // Piecewise major arterials
  for (let i = 0; i < INOKASHIRA_NODES.length - 1; i++) {
    polyRoads.push(
      makeRoadM(
        INOKASHIRA_NODES[i][0],
        INOKASHIRA_NODES[i][1],
        INOKASHIRA_NODES[i + 1][0],
        INOKASHIRA_NODES[i + 1][1],
        17,
        0x293542,
        0xfbbf24
      )
    );
  }
  for (let i = 0; i < KOEN_NODES.length - 1; i++) {
    polyRoads.push(
      makeRoadM(
        KOEN_NODES[i][0],
        KOEN_NODES[i][1],
        KOEN_NODES[i + 1][0],
        KOEN_NODES[i + 1][1],
        16,
        0x2b3745,
        0xfde68a
      )
    );
  }
  for (let i = 0; i < KICHIJOJI_DORI_NODES.length - 1; i++) {
    polyRoads.push(
      makeRoadM(
        KICHIJOJI_DORI_NODES[i][0],
        KICHIJOJI_DORI_NODES[i][1],
        KICHIJOJI_DORI_NODES[i + 1][0],
        KICHIJOJI_DORI_NODES[i + 1][1],
        16,
        0x2a3642,
        0xfbbf24
      )
    );
  }
  // 七井橋通り (brick pedestrian shopping promenade SSW to Inokashira Park!)
  for (let i = 0; i < NANAIBASHI_NODES.length - 1; i++) {
    polyRoads.push(
      makeRoadM(
        NANAIBASHI_NODES[i][0],
        NANAIBASHI_NODES[i][1],
        NANAIBASHI_NODES[i + 1][0],
        NANAIBASHI_NODES[i + 1][1],
        10,
        0x3b342d
      )
    );
  }
  // Guard underpass steel shadow decks (under continuous overhead tracks)
  polyRoads.push(
    { points: makeRibbonPoly(mx(-308), my(jrN(-308)), mx(-276), my(jrN(-276)), 26 * M), color: 0x222833 },
    { points: makeRibbonPoly(mx(-164), my(jrN(-164)), mx(-136), my(jrN(-136)), 26 * M), color: 0x222833 },
    { points: makeRibbonPoly(mx(74), my(jrN(74)), mx(104), my(jrN(104)), 26 * M), color: 0x222833 },
    { points: makeRibbonPoly(mx(50), my(-84), mx(78), my(-146), 16 * M), color: 0x252c38 }
  );

  // 5. Plazas, Bus Rotary Islands, Harmonica Stone Floor, Bentenjima & Real Bridges
  const plazas: PlazaShape[] = [
    // 北口駅前ロータリー (compact angled teardrop bus loop aligned with JR/Heiwa)
    makeOrientedPlazaBoxM(34, 37, 102, 44, THETA_JR, 0x2a353c, 0x64748b, 64),
    // 北口バス乗降島（3列アイランド）
    makeOrientedPlazaBoxM(16, 42, 11, 26, THETA_JR, 0x3c4d4e, 0x6ee7b7, 26),
    makeOrientedPlazaBoxM(38, 39, 13, 26, THETA_JR, 0x3c4d4e, 0x6ee7b7, 26),
    makeOrientedPlazaBoxM(62, 36, 13, 26, THETA_JR, 0x3c4d4e, 0x6ee7b7, 26),
    // ハモニカ横丁 石畳路地床
    makeOrientedPlazaBoxM(-71, 49, 104, 42, THETA_JR, 0x342b24, 0xfdba74, 40),
    // ダイヤ街 中央ドーム広場 & サンロード/ダイヤ街 V字分岐石畳エプロン（ストリートビュー準拠・実座標）
    makeOrientedPlazaBoxM(-54, 112, 22, 22, THETA_JR, 0x2b4146, 0x38bdf8, 28),
    makeOrientedPlazaBoxM(-4, 75, 42, 13, THETA_JR, 0x4b4a48, 0x9ca3af, 16),
    // コピスA/B間 GREENING広場 ウッドデッキ
    makeOrientedPlazaBoxM(-32, 207, 16, 44, THETA_JR, 0x4b3b2c, 0xd6bfa2, 22),
    // 武蔵野八幡宮 境内石畳
    makeOrientedPlazaBoxM(41, 492, 48, 86, 0, 0x383c36, 0xcbd5e1, 34),
    // 井の頭恩賜公園・七井橋（実測準拠の細身 7.5m 歩道橋！）
    makeAngledPlazaM(-214, -382, -238, -444, 7.5, 0x634b35, 0xd6bfa2, 22),
    // 弁天島（井の頭弁財天 中島）
    makeOrientedPlazaBoxM(-344, -356, 52, 40, 0, 0x374437, 0x86efac, 26),
    // 弁天橋（北東側 — 水生物園方面へ）
    makeAngledPlazaM(-322, -338, -300, -314, 6.8, 0x634b35, 0xd6bfa2, 18),
    // 狛江橋（南側 — 南岸園路へ）
    makeAngledPlazaM(-346, -374, -354, -402, 6.8, 0x634b35, 0xd6bfa2, 18),
    // お茶の水橋（西端湧水口）
    makeAngledPlazaM(-414, -320, -412, -354, 6.0, 0x634b35, 0xd6bfa2, 18),
    // ひょうたん橋（東端・井の頭公園駅口方面）
    makeAngledPlazaM(224, -578, 214, -604, 7.2, 0x634b35, 0xd6bfa2, 18),
    // ボート場桟橋（北岸・七井橋のすぐ東 — ゼンリン実座標 -204, -396！）
    makeAngledPlazaM(-192, -376, -206, -410, 18, 0x5c4632, 0xd6bfa2, 20),
    // 野外ステージ前広場（北岸・ボート場東、実座標 -94, -356）
    makeOrientedPlazaBoxM(-94, -366, 36, 22, -0.36, 0x3f3c33, 0x86efac, 26),
    // 水生物園（分園）観察デッキ（七井橋の西！）
    makeOrientedPlazaBoxM(-388, -302, 48, 30, 0.14, 0x263f32, 0x86efac, 26),
  ];

  // 6. Aerial-Exact Curb-to-Curb Tactile Crosswalks (35 oriented zebra crossings!)
  const crosswalks: KichijojiInfraBundle['crosswalks'] = [];
  const lineCrosswalks: LineCrosswalkShape[] = [
    // 1. 丸井前大横断歩道（公園口・七井橋通り入口の象徴！）
    makeCrosswalkM(-73, -90.5, -77, -107.5, 6.2),
    // 2–5. 吉祥寺駅前交差点（井の頭通り × 吉祥寺大通り 4方向）
    makeCrosswalkM(49, -106, 71, -109, 4.4), // N
    makeCrosswalkM(60, -138, 76, -142, 4.2), // S (aligned to Minamicho connector east of REI)
    makeCrosswalkM(39, -112, 36, -129, 4.8), // W
    makeCrosswalkM(86, -119, 83, -136, 4.4), // E (clears Keio viaduct)
    // 6–9. 公園入口交差点（いせや総本店前 4方向）
    makeCrosswalkM(-301, -38, -283, -38, 4.2), // N
    makeCrosswalkM(-301, -72, -283, -72, 4.2), // S
    makeCrosswalkM(-312, -41, -315, -58, 4.2), // W
    makeCrosswalkM(-270, -47, -273, -64, 4.4), // E
    // 10–12. 北口ロータリー西（PARCO前交差点）
    makeCrosswalkM(-142, 102, -126, 104, 4.4), // Koen N
    makeCrosswalkM(-147, 74, -131, 76, 4.4), // Koen S
    makeCrosswalkM(-122, 81, -124, 96, 4.6), // Heiwa E
    // 13–14. 中道通り入口（ユニクロ前・公園通り西縁）＆吉祥寺通り×中道通り
    makeCrosswalkM(-158, 36.5, -157, 45.5, 3.8),
    makeCrosswalkM(-299, 64, -281, 64, 4.0),
    // 15. 平和通り横断（ロータリー西端・P.S.FA前）＆サンロード南口V字横断（サンドラッグ/三菱UFJ前）
    makeCrosswalkM(-26, 68, -24, 83, 4.6),
    makeCrosswalkM(8, 63, 14, 78, 5.0),
    // 16–18. 吉祥寺大通り × 北口ロータリー・JRガード前後
    makeCrosswalkM(90, 74, 112, 69, 4.4), // rotary N
    makeCrosswalkM(82, 24, 104, 19, 4.4), // JR north
    makeCrosswalkM(71, -32, 93, -37, 4.4), // JR south
    // 19–21. ヨドバシカメラ前・西友前（吉祥寺大通り）
    makeCrosswalkM(117, 188, 139, 183, 4.8), // Yodobashi west
    makeCrosswalkM(134, 264, 156, 259, 4.4), // Seiyu south
    makeCrosswalkM(146, 317, 168, 312, 4.6), // Seiyu front
    // 22–24. 公園通り沿い（ダイヤ街West・昭和通り・大正通り）
    makeCrosswalkM(-136, 141, -120, 143, 4.2), // Dia-gai W
    makeCrosswalkM(-132, 167, -116, 169, 4.2), // Showa
    makeCrosswalkM(-119, 252, -103, 254, 4.4), // Taisho
    // 25. パークロード西（公園通りガード南・JR外）
    makeCrosswalkM(-169, -30, -153, -32, 4.2),
    // 26–28. 五日市街道・武蔵野八幡宮前交差点
    makeCrosswalkM(-5, 403, -3, 421, 4.4),
    makeCrosswalkM(-31, 405, -29, 423, 4.4),
    makeCrosswalkM(-26, 398, -10, 396, 4.2),
    // 29–30. 五日市街道・サンロード北口交差点
    makeCrosswalkM(70, 396.5, 71.5, 414.5, 4.6),
    makeCrosswalkM(63, 391, 76, 390, 4.0),
    // 31–34. 五日市街道 × 吉祥寺大通り（四軒寺東交差点 4方向完備）
    makeCrosswalkM(159, 389, 160.5, 407, 4.4), // W
    makeCrosswalkM(190, 386, 191.5, 404, 4.4), // E
    makeCrosswalkM(162, 382, 184, 377, 4.4), // S
    makeCrosswalkM(169, 412, 191, 407, 4.4), // N
  ];

  // 7. Continuous Overhead Elevated Railway Canopies (JR 4-track & Keio 2-track)
  const overheadTrackCanopies: OverheadTrackCanopyShape[] = [
    {
      points: makeRibbonPoly(mx(-445), my(jrN(-445)), mx(315), my(jrN(315)), 26 * M),
      trackAngle: Math.atan2(my(jrN(315)) - my(jrN(-445)), mx(315) - mx(-445)),
      color: 0x1c2330,
      railColor: 0xcbd5e1,
      trackCount: 4,
      label: 'JR中央・総武線高架',
    },
    {
      points: makeRibbonPoly(mx(34), my(-44), mx(keioE(-616)), my(-616), 15 * M),
      trackAngle: Math.atan2(my(-616) - my(-44), mx(keioE(-616)) - mx(34)),
      color: 0x222738,
      railColor: 0xa5b4fc,
      trackCount: 2,
      label: '京王井の頭線高架',
    },
  ];

  // 8. Stop Lines, Lane Dashes & Bus Bay Boxes
  const roadMarkings: RoadMarkingShape[] = [
    // Rotary bus bays (1〜8番のりば & TAXI)
    { kind: 'bus_box', x1: mx(4), y1: my(36), x2: mx(6), y2: my(54), width: 42, color: 0x34d399, label: '1-2' },
    { kind: 'bus_box', x1: mx(26), y1: my(34), x2: mx(28), y2: my(52), width: 42, color: 0x34d399, label: '3-5' },
    { kind: 'bus_box', x1: mx(49), y1: my(32), x2: mx(51), y2: my(50), width: 42, color: 0x34d399, label: '6-8' },
    { kind: 'bus_box', x1: mx(73), y1: my(29), x2: mx(75), y2: my(47), width: 46, color: 0xfbbf24, label: 'TAXI' },
    // Rotary loop guidance dashes
    { kind: 'dashed_line', x1: mx(-4), y1: my(60), x2: mx(76), y2: my(50), width: 3.2, color: 0xfde68a },
    { kind: 'dashed_line', x1: mx(-8), y1: my(24), x2: mx(72), y2: my(14), width: 3.2, color: 0xfde68a },
    // Stop lines before key crosswalks
    { kind: 'stop_line', x1: mx(-64), y1: my(-91), x2: mx(-66), y2: my(-101), width: 6, color: 0xf8fafc },
    { kind: 'stop_line', x1: mx(48), y1: my(-100), x2: mx(59), y2: my(-102), width: 6, color: 0xf8fafc },
    { kind: 'stop_line', x1: mx(117), y1: my(178), x2: mx(128), y2: my(176), width: 6, color: 0xf8fafc },
    { kind: 'stop_line', x1: mx(162), y1: my(372), x2: mx(173), y2: my(370), width: 6, color: 0xf8fafc },
  ];

  // 9. Angled Covered Shopping Arcades (Sunroad true 309m bearing + Dia-gai 3 branches + Street View entrance)
  const polyArcades: PolyArcadeShape[] = [
    {
      points: makeRibbonPoly(mx(6), my(72), mx(sunroadE(400)), my(400), 9.0 * M),
      roofColor: 0x34d399,
      ribColor: 0x6ee7b7,
      axisAngle: Math.atan2(my(400) - my(72), mx(sunroadE(400)) - mx(6)),
      label: 'サンロード商店街',
    },
    {
      points: makeRibbonPoly(mx(-60), my(82), mx(-54), my(112), 9.5 * M),
      roofColor: 0xcbd5e1,
      ribColor: 0xf8fafc,
      axisAngle: Math.atan2(my(112) - my(82), mx(-54) - mx(-60)),
      label: 'ダイヤ街 South',
    },
    {
      points: makeRibbonPoly(mx(-54), my(112), mx(-4), my(116), 9.5 * M),
      roofColor: 0xcbd5e1,
      ribColor: 0xf8fafc,
      axisAngle: Math.atan2(my(116) - my(112), mx(-4) - mx(-54)),
      label: 'ダイヤ街 East',
    },
    {
      points: makeRibbonPoly(mx(-18), my(73), mx(-10), my(118), 7.5 * M),
      roofColor: 0xe5e0d5,
      ribColor: 0xf8fafc,
      axisAngle: Math.atan2(my(118) - my(73), mx(-10) - mx(-18)),
      label: 'ダイヤ街入口',
    },
    {
      points: makeRibbonPoly(mx(-54), my(112), mx(-124), my(134), 9.5 * M),
      roofColor: 0xcbd5e1,
      ribColor: 0xf8fafc,
      axisAngle: Math.atan2(my(134) - my(112), mx(-124) - mx(-54)),
      label: 'ダイヤ街 West',
    },
  ];

  // 10. Red Paper Lantern Strings (赤提灯) snapped onto exact Harmonica 5 alleys (East->West!)
  // Harmonica local center = (-71, 49), theta = THETA_JR
  const hLantern = (lx: number, ly0: number, ly1: number, col: number): LanternStringShape => {
    const [e0, n0] = localToEN(-71, 49, lx, ly0, THETA_JR);
    const [e1, n1] = localToEN(-71, 49, lx, ly1, THETA_JR);
    return { x1: mx(e0), y1: my(n0), x2: mx(e1), y2: my(n1), color: col, count: 5 };
  };
  const hCrossLantern = (ly: number, col: number): LanternStringShape => {
    const [e0, n0] = localToEN(-71, 49, -46, ly, THETA_JR);
    const [e1, n1] = localToEN(-71, 49, 46, ly, THETA_JR);
    return { x1: mx(e0), y1: my(n0), x2: mx(e1), y2: my(n1), color: col, count: 8 };
  };
  const lanternStrings: LanternStringShape[] = [
    hLantern(34, -18, 18, 0xef4444), // 仲見世通り (E)
    hLantern(16, -18, 18, 0xf97316), // 中央通り
    hLantern(-2, -18, 18, 0xef4444), // 朝日通り
    hLantern(-20, -18, 18, 0xf59e0b), // のれん小路
    hLantern(-38, -18, 18, 0xef4444), // 祥和会通り (W)
    hCrossLantern(0, 0xf97316),
    // Iseya Souhonten & Park Store yakitori smoke-lantern ambience
    { x1: mx(-280), y1: my(-65), x2: mx(-256), y2: my(-68), color: 0xef4444, count: 4 },
    { x1: mx(-139), y1: my(-262), x2: mx(-144), y2: my(-286), color: 0xf97316, count: 4 },
  ];

  // 11. Kerbside Street Trees (街路樹桝)
  const streetTrees: { x: number; y: number; r: number }[] = [];
  for (let n = 40; n <= 360; n += 46) {
    const oe = oodoriE(n);
    streetTrees.push({ x: mx(oe - 13), y: my(n), r: 16 });
    streetTrees.push({ x: mx(oe + 13), y: my(n), r: 16 });
  }
  for (let n = 100; n <= 360; n += 52) {
    const ke = koenE(n);
    streetTrees.push({ x: mx(ke - 11), y: my(n), r: 15 });
    streetTrees.push({ x: mx(ke + 11), y: my(n), r: 15 });
  }
  for (let e = -320; e <= 260; e += 60) {
    if (Math.abs(e - 175) < 26 || Math.abs(e - 70) < 22 || Math.abs(e + 18) < 24) continue;
    streetTrees.push({ x: mx(e), y: my(itsukaichiN(e) + 12), r: 17 });
  }
  for (let e = -240; e <= 240; e += 56) {
    if (Math.abs(e + 75) < 22 || Math.abs(e - 58) < 28) continue;
    streetTrees.push({ x: mx(e), y: my(inokashiraN(e) - 12), r: 16 });
  }

  // 12. Commuter Bicycle Rows (駐輪群 — clear of 1F doors)
  const bikeRows: BikeRowShape[] = [
    { x: mx(6), y: my(14), len: 90 },
    { x: mx(78), y: my(56), len: 100 },
    { x: mx(-148), y: my(126), len: 90, vertical: true },
    { x: mx(112), y: my(286), len: 90, vertical: true },
    { x: mx(146), y: my(168), len: 90, vertical: true },
    { x: mx(-86), y: my(-146), len: 100, vertical: true },
  ];

  // 13. Park Entrance Grand Stairs & Station Concourse Steps
  const stairs: StairFlightShape[] = [
    { rect: rectM(-224, -384, -206, -370), steps: 8, horizontal: false, color: 0xd6bfa2 }, // 七井橋北階段
    { rect: rectM(-245, -452, -230, -442), steps: 6, horizontal: false, color: 0xd6bfa2 }, // 七井橋南階段
    { rect: rectM(-12, 22, 12, 30), steps: 5, horizontal: false, color: 0x94a3b8 }, // 北口中央階段
    { rect: rectM(-12, -32, 12, -24), steps: 5, horizontal: false, color: 0x94a3b8 }, // 南口中央階段
  ];

  // 14. Top-Down Swan Boats distributed along diagonal WNW->ESE Boat Pond!
  const swanBoats: SwanBoatShape[] = [
    { x: mx(-182), y: my(-426), angle: 0.3 },
    { x: mx(-156), y: my(-446), angle: -0.5 },
    { x: mx(-124), y: my(-452), angle: 2.4 },
    { x: mx(-94), y: my(-448), angle: 0.25 },
    { x: mx(-62), y: my(-464), angle: -2.2 },
    { x: mx(-22), y: my(-476), angle: 0.7 },
    { x: mx(22), y: my(-496), angle: 2.9 },
    { x: mx(68), y: my(-514), angle: -0.4 },
    { x: mx(118), y: my(-536), angle: 1.0 },
    { x: mx(164), y: my(-558), angle: -2.5 },
  ];

  // 15. Signature Local Landmarks
  const landmarks: MapLandmark[] = [
    { x: mx(10), y: my(28), radius: 22, kind: 'statue', label: 'ゾウのはな子像', color: 0x94a3b8 },
    { x: mx(24), y: my(76), radius: 18, kind: 'clock_tower', label: 'サンロード時計', color: 0x6ee7b7 },
    { x: mx(-88), y: my(130), radius: 15, kind: 'queue_cones', label: '丸メンチ行列', color: 0xfbbf24 },
    { x: mx(35), y: my(424), radius: 28, kind: 'torii', label: '武蔵野八幡宮 大鳥居', color: 0xdc2626 },
    { x: mx(54), y: my(456), radius: 18, kind: 'fountain', label: '手水舎', color: 0x7dd3fc },
    { x: mx(-318), y: my(-334), radius: 22, kind: 'torii', label: '弁財天 鳥居', color: 0xdc2626 },
    { x: mx(-32), y: my(204), radius: 19, kind: 'parasol', label: 'GREENING広場', color: 0x34d399 },
    { x: mx(-30), y: my(220), radius: 17, kind: 'parasol', color: 0xfbbf24 },
  ];

  // Reference THETA_OODORI so unused-export lint stays clean if needed
  void THETA_OODORI;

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
