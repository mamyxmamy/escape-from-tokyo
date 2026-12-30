import type {
  BikeRowShape,
  LanternStringShape,
  MapLandmark,
  ParkShape,
  PolyArcadeShape,
  RoadMarkingShape,
  SidewalkShape,
  StairFlightShape,
  SwanBoatShape,
} from '../../KabukichoMap';
import { makeDiagonalRoad, makeRibbonPoly } from '../mapUtils';
import {
  M,
  inokashiraN,
  itsukaichiN,
  jrN,
  keioN,
  koenE,
  mx,
  my,
  polyM,
  rectM,
  scatterTrees,
  suehiroN,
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
  plazas: { rect: { x: number; y: number; w: number; h: number }; color: number; gridColor?: number; gridStep?: number }[];
  crosswalks: { x: number; y: number; count: number; vertical?: boolean }[];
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
  // 1. Parks & Precinct Greenery
  const parks: ParkShape[] = [
    // 井の頭恩賜公園 (south of Marui / Iseya / Minamicho down to South Promenade n=-496)
    {
      points: polyM([
        [-332, -252],
        [18, -252],
        [288, -296],
        [288, -496],
        [-332, -496],
      ]),
      color: 0x13281e,
      trees: scatterTrees(
        101,
        -318,
        -488,
        274,
        -264,
        104,
        26,
        46,
        (e, n) =>
          // Keep organic pond lobes, Benzaiten Island, Nanaibashi, Boat Pier, Water Biology & Outdoor Stage clear
          (n > -468 && n < -314 && e > -304 && e < -166) ||
          (n > -462 && n < -344 && e >= -166 && e < 80) ||
          (n > -462 && n < -378 && e >= 80 && e < 188) ||
          (n > -458 && n < -408 && e >= 188 && e < 286) ||
          (e > -176 && e < -124 && n > -474 && n < -258) ||
          (e > -108 && e < -32 && n > -374 && n < -274) ||
          (e > -56 && e < 46 && n > -494 && n < -456) ||
          Math.abs(e - koenE(n)) < 20
      ),
    },
    // 武蔵野八幡宮 社叢（北端アンカー）
    {
      points: polyM([
        [-210, 412],
        [-78, 424],
        [-78, 480],
        [-210, 480],
      ]),
      color: 0x152d20,
      trees: scatterTrees(202, -200, 422, -88, 474, 24, 18, 30, (e, n) => e > -172 && e < -118 && n > 438 && n < 474),
    },
    // 四軒寺境内林 (安養寺・光専寺・蓮乗寺・月窓寺)
    {
      points: polyM([
        [-144, 330],
        [18, 330],
        [18, 382],
        [-144, 382],
      ]),
      color: 0x172d22,
      trees: scatterTrees(303, -138, 334, 12, 376, 16, 16, 26),
    },
    // 東急北側ポケット広場植栽
    {
      points: polyM([
        [-310, 326],
        [-212, 326],
        [-212, 350],
        [-310, 350],
      ]),
      color: 0x193326,
      trees: scatterTrees(404, -304, 332, -220, 344, 5, 14, 22),
    },
    // 井の頭自然文化園 東縁（いせや総本店南・SW公園連続緑地）
    {
      points: polyM([
        [-312, -318],
        [-212, -318],
        [-212, -228],
        [-312, -228],
      ]),
      color: 0x162f22,
      trees: scatterTrees(505, -306, -312, -220, -234, 10, 18, 28, (e, n) => Math.abs(e - koenE(n)) < 20 || (e < -262 && n > -288 && n < -248)),
    },
  ];

  // 2. Raised City-Block Sidewalks
  const sidewalks: SidewalkShape[] = [
    { rect: rectM(-144, 108, 28, 226), color: 0x2a3442 }, // Dia-gai core
    { rect: rectM(-146, 250, 26, 306), color: 0x2a3442 }, // Coppice / Loft
    { rect: rectM(56, 108, 142, 392), color: 0x293341 }, // Sunroad East / Seiyu
    { rect: rectM(186, 48, 274, 410), color: 0x283240 }, // Yodobashi / East Oodori
    { rect: rectM(-308, 36, -184, 160), color: 0x293341 }, // PARCO / Rengakan
    { rect: rectM(-308, 220, -198, 306), color: 0x2a3442 }, // Tokyu
    { rect: rectM(-142, -116, 134, -58), color: 0x293341 }, // South Exit / Park Road / Kirarina
    { rect: rectM(-128, -248, 130, -154), color: 0x283240 }, // Marui / Minamicho 1-chome
  ];

  // 3. Axis-Aligned Roads
  const roads: KichijojiInfraBundle['roads'] = [
    // 東急裏通り（西側境界道路 — stops before curved Koen-dori merge at n=-372）
    { rect: rectM(-332, -372, -312, 480), color: 0x26303c, dashedAxis: 'v', dashColor: 0x94a3b8 },
    // ヨドバシ裏通り（東側境界道路）
    { rect: rectM(274, -260, 289, 480), color: 0x26303c, dashedAxis: 'v', dashColor: 0x94a3b8 },
    // 吉祥寺大通り（4車線メイン動脈 — extends past Inokashira-dori to Minamicho）
    { rect: rectM(148, -206, 176, 480), color: 0x2c3745, dashedAxis: 'v', dashColor: 0xfde68a },
    // 平和通り（北口ロータリー北縁）
    { rect: rectM(-168, 86, 158, 104), color: 0x2b3643, dashedAxis: 'h', dashColor: 0xe2e8f0 },
    // 元町通り（コピス・ロフト南）
    { rect: rectM(-172, 230, 42, 246), color: 0x2a3542 },
    // 大正通り（コピス・東急北、五日市街道手前で合流）
    { rect: rectM(-326, 308, 38, 324), color: 0x2a3542, dashedAxis: 'h', dashColor: 0xcbd5e1 },
    // 昭和通り（東急南・中道北）
    { rect: rectM(-326, 206, -200, 222), color: 0x283340 },
    // パークロード（南口駅前・ドンキ北）
    { rect: rectM(-168, -54, 28, -34), color: 0x2c3744 },
    // 七井橋通り（丸井西・公園入口）
    { rect: rectM(-168, -348, -134, -126), color: 0x3b342d },
    // 南北自由通路（JR駅中央コンコース床）
    { rect: rectM(-18, -36, 18, 28), color: 0x394656 },
    // 公園通り東裏通り（コピス東側南北）
    { rect: rectM(24, 106, 38, 326), color: 0x26313d },
  ];

  // 4. Angled Arterial, Shopping Streets & Overhead Railway Guard Shadow Decks (no road dashes!)
  const polyRoads: KichijojiInfraBundle['polyRoads'] = [
    // 五日市街道 (WSW -> ENE)
    makeDiagonalRoad(mx(-332), my(itsukaichiN(-332)), mx(289), my(itsukaichiN(289)), 22 * M, 0x2b3643, 0xe2e8f0),
    // 井の頭通り (WSW -> ENE)
    makeDiagonalRoad(mx(-332), my(inokashiraN(-332)), mx(289), my(inokashiraN(289)), 22 * M, 0x293542, 0xfbbf24),
    // 末広通り入口 (ENE between JR & Inokashira-dori)
    makeDiagonalRoad(mx(172), my(suehiroN(172)), mx(289), my(suehiroN(289)), 16 * M, 0x2b363e, 0x6ee7b7),
    // 公園通り / 吉祥寺通り (continuous west arterial bending around Benzaiten Pond!)
    makeDiagonalRoad(mx(-218), my(482), mx(-192), my(386), 20 * M, 0x2b3745, 0xfde68a),
    makeDiagonalRoad(mx(-192), my(386), mx(-164), my(102), 20 * M, 0x2b3745, 0xfde68a),
    makeDiagonalRoad(mx(-164), my(102), mx(-162), my(-24), 20 * M, 0x2b3745, 0xfde68a),
    makeDiagonalRoad(mx(-162), my(-24), mx(-184), my(-144), 20 * M, 0x2b3745, 0xfde68a),
    makeDiagonalRoad(mx(-184), my(-144), mx(-308), my(-372), 18 * M, 0x2a3642, 0xfbbf24),
    makeDiagonalRoad(mx(-308), my(-372), mx(-314), my(-496), 18 * M, 0x2a3642, 0xfbbf24),
    // 中道通り入口 (WNW shopping street)
    makeDiagonalRoad(mx(-172), my(168), mx(-330), my(186), 14 * M, 0x2c363e, 0xfde68a),
    // サンロード商店街 (north to Itsukaichi-kaido south curb)
    makeDiagonalRoad(mx(46), my(102), mx(35), my(392), 13 * M, 0x253835, 0x6ee7b7),
    // ダイヤ街 3-branch beds
    makeDiagonalRoad(mx(44), my(174), mx(-46), my(174), 11 * M, 0x28383c),
    makeDiagonalRoad(mx(-46), my(174), mx(-166), my(194), 10 * M, 0x28383c),
    makeDiagonalRoad(mx(-46), my(174), mx(-78), my(102), 10 * M, 0x28383c),
    // JR中央線 & 京王井の頭線 overhead viaduct guard shadow decks (dark steel deck, NO road dash!)
    { points: makeRibbonPoly(mx(-182), my(jrN(-182)), mx(-140), my(jrN(-140)), 28 * M), color: 0x232934 },
    { points: makeRibbonPoly(mx(140), my(jrN(140)), mx(188), my(jrN(188)), 28 * M), color: 0x232934 },
    { points: makeRibbonPoly(mx(140), my(keioN(140)), mx(198), my(keioN(198)), 18 * M), color: 0x282f3b },
  ];

  // 5. Paved Plazas, Bus Boarding Islands, Decks & Park Bridges
  const plazas: KichijojiInfraBundle['plazas'] = [
    // 北口駅前ロータリー 車道・広場ベース
    { rect: rectM(-34, 20, 140, 86), color: 0x2a353c, gridColor: 0x64748b, gridStep: 68 },
    // 北口バス乗降島（3列アイランド — walkable raised curbs!）
    { rect: rectM(10, 32, 30, 74), color: 0x3c4d4e, gridColor: 0x6ee7b7, gridStep: 28 },
    { rect: rectM(44, 34, 70, 74), color: 0x3c4d4e, gridColor: 0x6ee7b7, gridStep: 28 },
    { rect: rectM(84, 34, 110, 74), color: 0x3c4d4e, gridColor: 0x6ee7b7, gridStep: 28 },
    // ハモニカ横丁 石畳路地床
    { rect: rectM(-144, 20, -34, 86), color: 0x342b24, gridColor: 0xfdba74, gridStep: 42 },
    // ダイヤ街 中央ドーム広場
    { rect: rectM(-58, 162, -34, 186), color: 0x2b4146, gridColor: 0x38bdf8, gridStep: 28 },
    // コピスA/B間 GREENING広場 ウッドデッキ
    { rect: rectM(-82, 248, -64, 304), color: 0x4b3b2c, gridColor: 0xd6bfa2, gridStep: 22 },
    // 武蔵野八幡宮 参道石畳
    { rect: rectM(-162, 412, -132, 446), color: 0x383c36, gridColor: 0xcbd5e1, gridStep: 32 },
    // レンガ館モール〜PARCO 通り抜けデッキ
    { rect: rectM(-254, 98, -244, 152), color: 0x3c342e, gridColor: 0xfdba74, gridStep: 24 },
    // 井の頭池・七井橋（木製桟橋）
    { rect: rectM(-166, -456, -132, -338), color: 0x634b35, gridColor: 0xd6bfa2, gridStep: 24 },
    // 弁天島（Walkable shrine island inside western pond lobe）
    { rect: rectM(-258, -422, -198, -366), color: 0x374437, gridColor: 0x86efac, gridStep: 26 },
    // 弁天西橋 & 弁天東橋
    { rect: rectM(-306, -400, -256, -380), color: 0x634b35, gridColor: 0xd6bfa2, gridStep: 20 },
    { rect: rectM(-200, -408, -164, -388), color: 0x634b35, gridColor: 0xd6bfa2, gridStep: 20 },
    // ボート場桟橋（北岸から水面へしっかり張り出す木製桟橋！）
    { rect: rectM(-86, -366, -36, -328), color: 0x5c4632, gridColor: 0xd6bfa2, gridStep: 20 },
    // 池畔ウッドデッキ（南岸遊歩道）
    { rect: rectM(-132, -482, 160, -456), color: 0x4c3d2e, gridColor: 0xd6bfa2, gridStep: 30 },
    // 水生物園（分園）観察デッキ
    { rect: rectM(-116, -326, -36, -278), color: 0x263f32, gridColor: 0x86efac, gridStep: 28 },
  ];

  // 6. Tactile Crosswalks (aligned directly to Sunroad, Dia-gai, Itsukaichi x Oodori & Suehiro)
  const crosswalks = [
    { x: mx(46), y: my(97), count: 8 }, // North Exit -> Sunroad South (exact centerline)
    { x: mx(-56), y: my(97), count: 8 }, // North Exit -> Dia-gai
    { x: mx(-174), y: my(102), count: 8, vertical: true }, // PARCO x Dia-gai
    { x: mx(148), y: my(102), count: 8, vertical: true }, // Oodori x Heiwa-dori
    { x: mx(-178), y: my(238), count: 7, vertical: true }, // Tokyu x Motomachi
    { x: mx(-196), y: my(316), count: 7, vertical: true }, // Tokyu x Taisho
    { x: mx(-176), y: my(-140), count: 8, vertical: true }, // Iseya x Donki
    { x: mx(148), y: my(-118), count: 8, vertical: true }, // Oodori x Inokashira-dori
    { x: mx(35), y: my(392), count: 7 }, // Sunroad North x Itsukaichi-kaido (exact centerline)
    { x: mx(162), y: my(406), count: 8 }, // Itsukaichi-kaido x Oodori South
    { x: mx(162), y: my(434), count: 8 }, // Itsukaichi-kaido x Oodori North
    { x: mx(178), y: my(-48), count: 6, vertical: true }, // Oodori x Suehiro entrance
  ];

  // 7. Stop Lines, Lane Dashes & Bus Bay Boxes
  const roadMarkings: RoadMarkingShape[] = [
    // Rotary bus bays (1〜8番のりば)
    { kind: 'bus_box', x1: mx(4), y1: my(44), x2: mx(4), y2: my(66), width: 48, color: 0x34d399, label: '1-2' },
    { kind: 'bus_box', x1: mx(37), y1: my(44), x2: mx(37), y2: my(66), width: 48, color: 0x34d399, label: '3-5' },
    { kind: 'bus_box', x1: mx(77), y1: my(44), x2: mx(77), y2: my(66), width: 48, color: 0x34d399, label: '6-8' },
    { kind: 'bus_box', x1: mx(122), y1: my(44), x2: mx(122), y2: my(66), width: 52, color: 0xfbbf24, label: 'TAXI' },
    // Rotary outer loop dashes
    { kind: 'dashed_line', x1: mx(-6), y1: my(78), x2: mx(126), y2: my(78), width: 3.5, color: 0xfde68a },
    { kind: 'dashed_line', x1: mx(-6), y1: my(28), x2: mx(126), y2: my(28), width: 3.5, color: 0xfde68a },
    // Major stop lines before crosswalks
    { kind: 'stop_line', x1: mx(36), y1: my(86), x2: mx(56), y2: my(86), width: 6, color: 0xf8fafc },
    { kind: 'stop_line', x1: mx(-64), y1: my(86), x2: mx(-42), y2: my(86), width: 6, color: 0xf8fafc },
    { kind: 'stop_line', x1: mx(148), y1: my(82), x2: mx(162), y2: my(82), width: 6, color: 0xf8fafc },
    { kind: 'stop_line', x1: mx(162), y1: my(112), x2: mx(176), y2: my(112), width: 6, color: 0xf8fafc },
    { kind: 'stop_line', x1: mx(148), y1: my(396), x2: mx(162), y2: my(396), width: 6, color: 0xf8fafc },
    { kind: 'stop_line', x1: mx(162), y1: my(444), x2: mx(176), y2: my(444), width: 6, color: 0xf8fafc },
    { kind: 'stop_line', x1: mx(-174), y1: my(116), x2: mx(-160), y2: my(116), width: 6, color: 0xf8fafc },
    { kind: 'stop_line', x1: mx(-188), y1: my(-130), x2: mx(-172), y2: my(-130), width: 6, color: 0xf8fafc },
    { kind: 'stop_line', x1: mx(148), y1: my(-100), x2: mx(162), y2: my(-100), width: 6, color: 0xf8fafc },
    { kind: 'stop_line', x1: mx(186), y1: my(-56), x2: mx(186), y2: my(-40), width: 6, color: 0xf8fafc },
  ];

  // 8. Angled Covered Shopping Arcades (Sunroad + Dia-gai 3 branches)
  const polyArcades: PolyArcadeShape[] = [
    {
      points: makeRibbonPoly(mx(46), my(104), mx(35), my(390), 13 * M),
      roofColor: 0x34d399,
      ribColor: 0x6ee7b7,
      axisAngle: Math.atan2(my(390) - my(104), mx(35) - mx(46)),
      label: 'サンロード商店街',
    },
    {
      points: makeRibbonPoly(mx(42), my(174), mx(-46), my(174), 11 * M),
      roofColor: 0x38bdf8,
      ribColor: 0x93c5fd,
      axisAngle: Math.PI,
      label: 'ダイヤ街 East',
    },
    {
      points: makeRibbonPoly(mx(-46), my(174), mx(-166), my(194), 10 * M),
      roofColor: 0x38bdf8,
      ribColor: 0x93c5fd,
      axisAngle: Math.atan2(my(194) - my(174), mx(-166) - mx(-46)),
      label: 'ダイヤ街 West（チェリーナード）',
    },
    {
      points: makeRibbonPoly(mx(-46), my(174), mx(-78), my(102), 10 * M),
      roofColor: 0x38bdf8,
      ribColor: 0x93c5fd,
      axisAngle: Math.atan2(my(102) - my(174), mx(-78) - mx(-46)),
      label: 'ダイヤ街 South',
    },
  ];

  // 9. Red Paper Lantern Strings (赤提灯) snapped exactly onto the 5 Harmonica 4.2m alleys!
  const lanternStrings: LanternStringShape[] = [
    { x1: mx(-127.4), y1: my(24), x2: mx(-127.4), y2: my(80), color: 0xef4444, count: 7 }, // 祥和会通り
    { x1: mx(-108.2), y1: my(24), x2: mx(-108.2), y2: my(80), color: 0xf97316, count: 7 }, // 仲見世通り
    { x1: mx(-91.5), y1: my(24), x2: mx(-91.5), y2: my(80), color: 0xef4444, count: 7 }, // 中央通り
    { x1: mx(-72.3), y1: my(24), x2: mx(-72.3), y2: my(80), color: 0xf59e0b, count: 7 }, // 朝日通り
    { x1: mx(-55.1), y1: my(24), x2: mx(-55.1), y2: my(80), color: 0xef4444, count: 7 }, // のれん小路
    { x1: mx(-138), y1: my(52.5), x2: mx(-40), y2: my(52.5), color: 0xef4444, count: 8 }, // cross-alley 2
    { x1: mx(-138), y1: my(63.2), x2: mx(-40), y2: my(63.2), color: 0xf97316, count: 8 }, // cross-alley 3
    // Iseya Souhonten & Park Store yakitori smoke-lantern ambience
    { x1: mx(-224), y1: my(-170), x2: mx(-196), y2: my(-170), color: 0xef4444, count: 4 },
    { x1: mx(-174), y1: my(-250), x2: mx(-174), y2: my(-284), color: 0xf97316, count: 4 },
  ];

  // 10. Kerbside Street Trees (街路樹桝 along Koen-dori using exact koenE(), Oodori, Itsukaichi & Inokashira)
  const streetTrees: { x: number; y: number; r: number }[] = [];
  for (let n = 120; n <= 360; n += 40) {
    streetTrees.push({ x: mx(145), y: my(n), r: 17 }); // Oodori west curb
    streetTrees.push({ x: mx(179), y: my(n), r: 17 }); // Oodori east curb
  }
  for (let n = 60; n <= 360; n += 50) {
    const eOff = koenE(n);
    streetTrees.push({ x: mx(eOff - 12), y: my(n), r: 16 });
    streetTrees.push({ x: mx(eOff + 12), y: my(n), r: 16 });
  }
  for (let e = -260; e <= 240; e += 56) {
    if (Math.abs(e - 162) < 26 || Math.abs(e + 190) < 26 || Math.abs(e - 35) < 22) continue;
    streetTrees.push({ x: mx(e), y: my(itsukaichiN(e) + 14), r: 18 });
    streetTrees.push({ x: mx(e), y: my(inokashiraN(e) - 14), r: 17 });
  }
  for (let n = -320; n <= -160; n += 38) {
    streetTrees.push({ x: mx(-170), y: my(n), r: 16 });
    streetTrees.push({ x: mx(-132), y: my(n), r: 16 });
  }

  // 11. Commuter Bicycle Rows (駐輪群 — strictly clear of Seiyu doorsE & Yodobashi doorsW!)
  const bikeRows: BikeRowShape[] = [
    { x: mx(-32), y: my(18), len: 120 },
    { x: mx(122), y: my(80), len: 140 },
    { x: mx(143), y: my(284), len: 100, vertical: true }, // clears Seiyu doorsE (n=308)
    { x: mx(182), y: my(76), len: 120, vertical: true }, // clears Yodobashi doorsW (n=114)
    { x: mx(-148), y: my(280), len: 120, vertical: true },
    { x: mx(-138), y: my(-62), len: 110 },
    { x: mx(-126), y: my(-226), len: 130, vertical: true },
  ];

  // 12. Park Entrance Grand Stairs & Station Concourse Steps
  const stairs: StairFlightShape[] = [
    { rect: rectM(-162, -342, -138, -326), steps: 8, horizontal: false, color: 0xd6bfa2 }, // 七井橋北階段
    { rect: rectM(-162, -464, -138, -450), steps: 7, horizontal: false, color: 0xd6bfa2 }, // 七井橋南階段
    { rect: rectM(-14, 18, 14, 24), steps: 5, horizontal: false, color: 0x94a3b8 }, // 北口中央階段
    { rect: rectM(-14, -36, 14, -30), steps: 5, horizontal: false, color: 0x94a3b8 }, // 南口中央階段
  ];

  // 13. Top-Down Swan Boats on Inokashira Pond (clear of extended Boat Pier!)
  const swanBoats: SwanBoatShape[] = [
    { x: mx(-64), y: my(-388), angle: 0.4 },
    { x: mx(-42), y: my(-404), angle: -0.6 },
    { x: mx(12), y: my(-398), angle: 2.3 },
    { x: mx(54), y: my(-422), angle: 0.15 },
    { x: mx(128), y: my(-418), angle: -2.4 },
    { x: mx(194), y: my(-432), angle: 1.1 },
    { x: mx(-18), y: my(-434), angle: 2.8 },
    { x: mx(88), y: my(-440), angle: -0.3 },
  ];

  // 14. Signature Local Landmarks
  const landmarks: MapLandmark[] = [
    { x: mx(-14), y: my(46), radius: 22, kind: 'statue', label: 'ゾウのはな子像', color: 0x94a3b8 },
    { x: mx(46), y: my(106), radius: 18, kind: 'clock_tower', label: 'サンロード時計', color: 0x6ee7b7 },
    { x: mx(-66), y: my(188), radius: 16, kind: 'queue_cones', label: 'さとう丸メンチ行列', color: 0xfbbf24 },
    { x: mx(-146), y: my(418), radius: 28, kind: 'torii', label: '武蔵野八幡宮 大鳥居', color: 0xdc2626 },
    { x: mx(-200), y: my(-398), radius: 24, kind: 'torii', label: '弁財天 鳥居', color: 0xdc2626 },
    { x: mx(-256), y: my(-390), radius: 20, kind: 'torii', label: '弁天西 鳥居', color: 0xdc2626 },
    { x: mx(-104), y: my(432), radius: 18, kind: 'fountain', label: '手水舎', color: 0x7dd3fc },
    { x: mx(-73), y: my(276), radius: 20, kind: 'parasol', label: 'GREENING広場', color: 0x34d399 },
    { x: mx(-73), y: my(292), radius: 18, kind: 'parasol', color: 0xfbbf24 },
  ];

  return {
    parks,
    sidewalks,
    roads,
    polyRoads,
    plazas,
    crosswalks,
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
