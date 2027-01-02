import type {
  CrateSpawn,
  KabukichoMapData,
  MapZone,
  StreetLight,
  ZombieSpawn,
} from '../KabukichoMap';
import { addCrate, addZombie, createMapBuilder, sanitizeMapSpawns } from './mapUtils';
import {
  ANCHOR_LAT,
  ANCHOR_LON,
  KICHIJOJI_HEIGHT,
  KICHIJOJI_WIDTH,
  M,
  X0,
  Y0,
  inokashiraN,
  itsukaichiN,
  koenE,
  mx,
  my,
  oodoriE,
  rectM,
  suehiroN,
  sunroadE,
  type KichijojiBuildCtx,
} from './kichijoji/kichijojiCoords';
import { buildKichijojiInfra } from './kichijoji/kichijojiInfra';
import { buildKichijojiBlocksNorth } from './kichijoji/kichijojiBlocksNorth';
import { buildKichijojiBlocksSouth } from './kichijoji/kichijojiBlocksSouth';

// ============================================================================
// 吉祥寺コア OpenStreetMap／MLIT PLATEAU実ポリゴン＆国土地理院航空写真 1:1完全一致（1m = 14.0px）
// World: 10640 x 16800 px (760m E-W × 1200m N-S, e=-445..+315, n=-630..+570)
//   Anchor: JR吉祥寺駅 南北自由通路 (35.703085°N, 139.579775°E -> 0, 0)
//   13 Preserved Enterable 1F Flagship Floors + Real OSM Building Outlines & 1F Storefront Signs
//   True OSM Sunroad (308.8m) / Dia-gai V-Fork / Tilted 5-Alley Harmonica Yokocho / Inokashira Pond
// ============================================================================

export function buildKichijojiOpenWorldMap(): KabukichoMapData {
  const { obstacles, add, addPoly } = createMapBuilder(KICHIJOJI_WIDTH, KICHIJOJI_HEIGHT);
  const ctx: KichijojiBuildCtx = {
    add,
    addPoly,
    interiors: [],
    storefrontSigns: [],
  };

  buildKichijojiBlocksNorth(ctx);
  buildKichijojiBlocksSouth(ctx);
  const infra = buildKichijojiInfra();

  const zones: MapZone[] = [
    { id: 'rotary', name: '吉祥寺駅北口ロータリー', en: 'NORTH EXIT BUS ROTARY', rect: rectM(-16, 26, 92, 74), tint: 0x1e2c30 },
    { id: 'harmonica', name: 'ハモニカ横丁（実在5小路）', en: 'HARMONICA YOKOCHO', rect: rectM(-88, 42, -19, 90), tint: 0x2b231d },
    { id: 'diagai', name: 'ダイヤ街・コスモ・レンガ館1F', en: 'DIA-GAI / COSMO / RENGAKAN', rect: rectM(-145, 86, 12, 174), tint: 0x1d2b35 },
    { id: 'sunroad', name: 'サンロード商店街・本町新道', en: 'SUNROAD / HONCHO SHINDO', rect: rectM(-10, 74, 148, 372), tint: 0x192e2b },
    { id: 'coppice', name: 'コピスA/B・いなりや(ロフト)・四軒寺', en: 'COPPICE / LOFT / SHIKENDERA', rect: rectM(-92, 165, 88, 402), tint: 0x252d36 },
    { id: 'hachimangu', name: '武蔵野八幡宮・五日市街道', en: 'MUSASHINO HACHIMANGU', rect: rectM(-240, 390, 240, 562), tint: 0x182b21 },
    { id: 'seiyu_oodori', name: '西友吉祥寺1F・吉祥寺大通り', en: 'SEIYU 1F / OODORI', rect: rectM(116, 240, 188, 376), tint: 0x242934 },
    { id: 'yodobashi', name: 'ヨドバシ吉祥寺1F・東口', en: 'YODOBASHI 1F / EAST', rect: rectM(102, 12, 248, 360), tint: 0x1e2836 },
    { id: 'tokyu_parco', name: '東急百貨店1F・PARCO・ユニクロ', en: 'TOKYU / PARCO / UNIQLO', rect: rectM(-430, 38, -100, 376), tint: 0x252431 },
    { id: 'atre_station', name: 'JR吉祥寺駅・アトレ本館／東館1F', en: 'JR STATION / ATRE 1F', rect: rectM(-155, -14, 86, 26), tint: 0x223036 },
    { id: 'kirarina_keio', name: 'キラリナ京王1F・LABI・オデヲン', en: 'KIRARINA / LABI / ODEON', rect: rectM(-15, -90, 150, -12), tint: 0x1e2a38 },
    { id: 'south_parkrd', name: '南口・パークロード・末広通り', en: 'PARK ROAD / SUEHIRO-DORI', rect: rectM(-306, -172, 290, -16), tint: 0x262930 },
    { id: 'marui_iseya', name: '丸井1F・公会堂・東急REI・いせや', en: 'MARUI / KOKAIDO / REI / ISEYA', rect: rectM(-320, -286, 168, -102), tint: 0x28272b },
    { id: 'inokashira', name: '井の頭恩賜公園・弁天島・ボート池', en: 'INOKASHIRA PARK / POND', rect: rectM(-438, -622, 308, -225), tint: 0x132a21 },
  ];

  // District-contrasted color-temperature lighting (instant spatial recognition without checking minimap!)
  const streetLights: StreetLight[] = [
    // North Rotary: transit terminal cool emerald-cyan & taxi warm halogens
    { x: mx(12), y: my(38), radius: 360, color: 0xa7f3d0 },
    { x: mx(34), y: my(52), radius: 330, color: 0xcffafe },
    { x: mx(60), y: my(46), radius: 280, color: 0xfde68a },
    // Harmonica Yokocho 5 tilted alleys: deep izakaya red-lantern & bare-bulb amber
    { x: mx(-29), y: my(62), radius: 195, color: 0xff5a1f },
    { x: mx(-44), y: my(64), radius: 195, color: 0xf97316 },
    { x: mx(-57), y: my(64), radius: 205, color: 0xff6b2b },
    { x: mx(-69), y: my(64), radius: 195, color: 0xea580c },
    { x: mx(-81), y: my(62), radius: 195, color: 0xff5a1f },
    // Daiya-gai Cherry-nade: warm champagne arcade glow
    { x: mx(-32), y: my(92), radius: 270, color: 0xfef3c7 },
    { x: mx(-64), y: my(104), radius: 280, color: 0xfde68a },
    { x: mx(-112), y: my(126), radius: 260, color: 0xfef3c7 },
    { x: mx(-116), y: my(80), radius: 240, color: 0xfdba74 },
    // Sunroad Shopping Arcade: crisp cool fluorescent white-cyan
    { x: mx(4.2), y: my(76), radius: 290, color: 0xcffafe },
    { x: mx(sunroadE(110)), y: my(110), radius: 300, color: 0xe0f2fe },
    { x: mx(sunroadE(190)), y: my(190), radius: 300, color: 0xcffafe },
    { x: mx(sunroadE(275)), y: my(275), radius: 300, color: 0xe0f2fe },
    { x: mx(sunroadE(355)), y: my(355), radius: 300, color: 0xcffafe },
    // JR & Keio Guard Underpasses: moody low-pressure sodium orange
    { x: mx(-290), y: my(6), radius: 230, color: 0xd97706 },   // 井の頭通りJRガード下
    { x: mx(-217), y: my(10), radius: 240, color: 0xd97706 },  // 吉祥寺通りJRガード下
    { x: mx(-4.1), y: my(8), radius: 280, color: 0xfef3c7 },   // はなこみち自由通路
    { x: mx(70), y: my(8), radius: 210, color: 0xf59e0b },     // 東口高架下通路
    { x: mx(86), y: my(10), radius: 260, color: 0xd97706 },    // 吉祥寺大通りJRガード下
    { x: mx(252), y: my(14), radius: 210, color: 0xd97706 },   // 弁天通りJRガード下
    { x: mx(55), y: my(-96), radius: 230, color: 0xd97706 },   // 大通り京王ガード下
    { x: mx(79), y: my(-142), radius: 230, color: 0xd97706 },  // 井の頭通り京王ガード下
    // Coppice GREENING, Shiken-dera & Musashino Hachimangu Shrine
    { x: mx(-30), y: my(207.5), radius: 270, color: 0x86efac },
    { x: mx(58), y: my(332), radius: 210, color: 0xfed7aa },
    { x: mx(12), y: my(373), radius: 200, color: 0xfed7aa },
    { x: mx(-25), y: my(385), radius: 200, color: 0xfed7aa },
    { x: mx(36), y: my(436), radius: 310, color: 0xfb7185 },
    { x: mx(41), y: my(500), radius: 290, color: 0xf43f5e },
    // Major Vehicular Arterials: mercury-vapor cool steel blue
    { x: mx(koenE(88)), y: my(88), radius: 300, color: 0xbae6fd },
    { x: mx(koenE(220)), y: my(220), radius: 300, color: 0xbae6fd },
    { x: mx(oodoriE(180)), y: my(180), radius: 330, color: 0xbae6fd },
    { x: mx(oodoriE(304)), y: my(304), radius: 310, color: 0xbae6fd },
    { x: mx(60), y: my(-124), radius: 320, color: 0xbae6fd },
    { x: mx(-82), y: my(-102), radius: 310, color: 0xe0f2fe },
    { x: mx(-252), y: my(-58), radius: 280, color: 0xff6b2b }, // いせや総本店赤提灯
    { x: mx(180), y: my(suehiroN(180)), radius: 260, color: 0xa7f3d0 },
    // 13 Enterable 1F Interior Ambient Lights
    { x: mx(-43.5), y: my(188.2), radius: 340, color: 0x6ee7b7 }, // coppice_a
    { x: mx(-7.6), y: my(220.4), radius: 340, color: 0x7dd3fc },  // coppice_b
    { x: mx(-64.1), y: my(245.2), radius: 310, color: 0xfde68a }, // loft
    { x: mx(124.2), y: my(281.1), radius: 340, color: 0xfca5a5 }, // seiyu_sunroad
    { x: mx(143.1), y: my(315.5), radius: 370, color: 0xfca5a5 }, // seiyu
    { x: mx(-92.6), y: my(147.4), radius: 310, color: 0xfdba74 }, // rengakan
    { x: mx(-156.8), y: my(67.2), radius: 310, color: 0xfda4af }, // parco
    { x: mx(-176.1), y: my(213.2), radius: 440, color: 0xfef08a },// tokyu
    { x: mx(159.4), y: my(180.6), radius: 420, color: 0x7dd3fc }, // yodobashi
    { x: mx(-84.0), y: my(10.6), radius: 360, color: 0xa7f3d0 },  // atre_main
    { x: mx(35.0), y: my(12.5), radius: 310, color: 0xa7f3d0 },   // atre_east
    { x: mx(31.5), y: my(-32.4), radius: 340, color: 0x7dd3fc },  // kirarina
    { x: mx(110.2), y: my(-54.8), radius: 320, color: 0x38bdf8 }, // labi
    { x: mx(-52.9), y: my(-135.4), radius: 380, color: 0xfde68a },// marui
    // Inokashira Park: dark nocturnal contrast — tight moonlight pools, water reflection & Benzaiten shrine lantern
    { x: mx(-142), y: my(-264), radius: 230, color: 0xff6b2b },   // いせや公園店
    { x: mx(-394), y: my(-298), radius: 230, color: 0x38bdf8 },   // 水生物園
    { x: mx(-355), y: my(-342), radius: 250, color: 0xfb7185 },   // 井の頭弁財天（朱色灯籠）
    { x: mx(-220), y: my(-350), radius: 260, color: 0x7dd3fc },   // 七井橋（水面反射）
    { x: mx(-236), y: my(-392), radius: 230, color: 0xfde68a },   // ボート場桟橋
    { x: mx(-96), y: my(-356), radius: 220, color: 0x7dd3fc },    // 野外ステージ
    { x: mx(-48), y: my(-435), radius: 200, color: 0x38bdf8 },    // 北岸園路
    { x: mx(-48), y: my(-504), radius: 200, color: 0x38bdf8 },    // 南岸園路
    { x: mx(110.5), y: my(-532), radius: 240, color: 0x7dd3fc },  // ひょうたん橋
  ];

  const crateSpawns: CrateSpawn[] = [];
  const cs = (
    e: number,
    n: number,
    kind: 'wood' | 'military' | 'syringe',
    tier?: 'green' | 'blue' | 'purple' | 'gold'
  ) => addCrate(crateSpawns, mx(e), my(n), kind, tier);

  cs(18, 38, 'wood');
  cs(48, 38, 'wood');
  cs(70.5, 54.0, 'syringe');
  cs(-2, -8, 'wood');
  cs(-1, 24, 'wood');
  cs(-29.5, 53.1, 'wood');
  cs(-24.7, 77.8, 'military', 'green');
  cs(-44.0, 62.0, 'syringe');
  cs(-48.0, 52.0, 'wood');
  cs(-63.7, 73.3, 'military', 'blue');
  cs(-70.8, 63.3, 'wood');
  cs(-75.7, 52.0, 'syringe');
  cs(-83.8, 72.8, 'military', 'green');
  cs(4.2, 74.7, 'syringe');
  cs(-44.0, 96.0, 'military', 'blue');
  cs(-85.0, 114.0, 'wood');
  cs(-115.0, 82.0, 'wood');
  cs(15.0, 100.0, 'wood');
  cs(54.0, 188.0, 'military', 'green');
  cs(96.0, 286.0, 'syringe');
  cs(125.0, 352.0, 'military', 'blue');
  cs(44.7, 130.1, 'wood');
  cs(82.0, 210.0, 'wood');
  cs(-28.0, 194.0, 'wood');
  cs(-28.0, 210.0, 'syringe');
  cs(51.0, 314.0, 'wood');
  cs(12.0, 352.0, 'syringe');
  cs(-24.0, 366.0, 'wood');
  cs(2.0, 340.0, 'wood');
  cs(41.0, 444.0, 'military', 'purple');
  cs(41.0, 500.0, 'military', 'gold');
  cs(62.0, 474.0, 'syringe');
  cs(-98.5, 444.0, 'military', 'blue');
  cs(160.7, 360.8, 'wood');
  cs(-164.0, 150.0, 'wood');
  cs(-208.0, 54.0, 'military', 'green');
  cs(-318.5, 92.0, 'wood');
  cs(-216.3, 287.0, 'military', 'blue');
  cs(-91.5, 336.0, 'syringe');
  cs(106.0, 128.0, 'wood');
  cs(156.0, 266.0, 'military', 'green');
  cs(212.2, 178.8, 'military', 'blue');
  cs(228.9, 304.9, 'syringe');
  cs(-55.0, 184.0, 'military', 'blue');
  cs(-31.6, 193.4, 'syringe');
  cs(-13.5, 219.0, 'military', 'green');
  cs(4.0, 227.0, 'wood');
  cs(-72.0, 238.0, 'military', 'blue');
  cs(-56.0, 250.0, 'syringe');
  cs(116.0, 285.0, 'military', 'green');
  cs(139.0, 303.0, 'military', 'blue');
  cs(148.0, 331.0, 'syringe');
  cs(-92.5, 148.0, 'military', 'green');
  cs(-96.5, 136.0, 'wood');
  cs(-166.0, 58.0, 'military', 'blue');
  cs(-151.0, 70.0, 'syringe');
  cs(-184.0, 194.0, 'military', 'purple');
  cs(-168.0, 232.0, 'military', 'gold');
  cs(154.0, 162.0, 'military', 'purple');
  cs(165.0, 198.0, 'military', 'gold');
  cs(-116.9, 11.6, 'military', 'green');
  cs(-38.0, 11.0, 'wood');
  cs(22.7, 11.8, 'syringe');
  cs(51.3, 13.3, 'military', 'blue');
  cs(6.0, -33.0, 'military', 'blue');
  cs(40.0, -33.0, 'syringe');
  cs(23.5, -42.0, 'wood');
  cs(104.0, -49.0, 'military', 'purple');
  cs(118.0, -60.0, 'syringe');
  cs(-60.0, -122.0, 'military', 'purple');
  cs(-45.0, -148.0, 'syringe');
  cs(-83.1, -40.1, 'wood');
  cs(138.0, -122.0, 'military', 'green');
  cs(226.5, -160.0, 'wood');
  cs(-252.0, -56.0, 'syringe');
  cs(-134.0, -262.0, 'wood');
  cs(24.0, -150.0, 'military', 'blue');
  cs(93.0, -214.0, 'syringe');
  cs(-386.0, -304.0, 'syringe');
  cs(-352.0, -342.0, 'military', 'purple');
  cs(-236.0, -390.0, 'military', 'green');
  cs(-188.0, -336.0, 'military', 'blue');
  cs(-96.0, -360.0, 'wood');
  cs(-54.2, -503.2, 'syringe');
  cs(110.0, -532.0, 'military', 'blue');

  const zombieSpawns: ZombieSpawn[] = [];
  const zs = (
    e: number,
    n: number,
    type: 'walker' | 'runner' | 'riot' | 'shrieker' | 'elite'
  ) => addZombie(zombieSpawns, mx(e), my(n), type);

  zs(24, 52, 'walker');
  zs(48, 50, 'walker');
  zs(76, 38, 'runner');
  zs(-20, 38, 'walker');
  zs(86, 68, 'runner');
  zs(-1, 12, 'walker');
  zs(-1, -14, 'runner');
  zs(-28.8, 49.3, 'walker');
  zs(-36.3, 81.9, 'runner');
  zs(-46.7, 55.7, 'shrieker');
  zs(-51.7, 79.7, 'walker');
  zs(-48.8, 50.0, 'runner');
  zs(-65.7, 74.3, 'walker');
  zs(-63.2, 52.0, 'shrieker');
  zs(-72.6, 76.4, 'walker');
  zs(-77.5, 49.0, 'runner');
  zs(-81.8, 77.0, 'walker');
  zs(-35.0, 92.0, 'walker');
  zs(-96.0, 118.0, 'runner');
  zs(4.0, 76.0, 'walker');
  zs(28.0, 130.0, 'walker');
  zs(58.0, 198.0, 'runner');
  zs(94.0, 280.0, 'riot');
  zs(120.0, 342.0, 'walker');
  zs(71.2, 167.5, 'runner');
  zs(98.0, 245.0, 'walker');
  zs(-28.0, 202.0, 'walker');
  zs(-62.0, 218.0, 'runner');
  zs(48.0, 304.0, 'walker');
  zs(2.0, 342.0, 'shrieker');
  zs(38.0, 435.5, 'riot');
  zs(37.5, 496.1, 'elite');
  zs(66.0, 464.0, 'runner');
  zs(-84.0, 456.0, 'runner');
  zs(144.0, 384.0, 'walker');
  zs(-180.0, 112.0, 'walker');
  zs(-146.0, 196.0, 'runner');
  zs(-198.0, 50.0, 'walker');
  zs(-285.8, 83.8, 'runner');
  zs(-224.8, 180.7, 'walker');
  zs(-214.6, 286.4, 'riot');
  zs(-150.0, 330.0, 'runner');
  zs(-276.2, 138.8, 'walker');
  zs(84.0, 56.0, 'walker');
  zs(116.0, 160.0, 'runner');
  zs(148.0, 244.0, 'riot');
  zs(180.0, 330.0, 'walker');
  zs(216.0, 131.5, 'runner');
  zs(228.2, 261.8, 'walker');
  zs(242.6, 339.6, 'riot');
  zs(-43.5, 195.0, 'walker');
  zs(-6.0, 223.0, 'runner');
  zs(-64.3, 243.9, 'walker');
  zs(120.0, 283.0, 'walker');
  zs(140.0, 308.0, 'riot');
  zs(147.0, 326.0, 'walker');
  zs(-92.6, 151.0, 'walker');
  zs(-157.0, 72.0, 'runner');
  zs(-176.0, 196.0, 'elite');
  zs(-176.0, 230.0, 'runner');
  zs(159.0, 166.0, 'elite');
  zs(160.5, 195.0, 'riot');
  zs(-104.0, 10.6, 'walker');
  zs(-54.5, 10.8, 'runner');
  zs(38.0, 12.6, 'runner');
  zs(32.4, -28.6, 'riot');
  zs(13.2, -33.8, 'walker');
  zs(111.0, -46.0, 'riot');
  zs(112.0, -62.0, 'runner');
  zs(-52.9, -124.0, 'riot');
  zs(-52.9, -146.0, 'walker');
  zs(-88.5, -38.9, 'walker');
  zs(-159.7, -78.3, 'runner');
  zs(60.0, -124.0, 'riot');
  zs(160.0, -130.0, 'walker');
  zs(234.0, -162.0, 'runner');
  zs(-254.0, -56.0, 'walker');
  zs(-117.5, -216.0, 'runner');
  zs(24.0, -196.0, 'walker');
  zs(100.6, -238.4, 'runner');
  zs(-389.3, -306.7, 'walker');
  zs(-354.0, -346.0, 'elite');
  zs(-220.0, -350.0, 'runner');
  zs(-236.0, -388.0, 'walker');
  zs(-155.0, -330.0, 'runner');
  zs(-96.0, -360.0, 'shrieker');
  zs(-44.0, -482.0, 'walker');
  zs(56.0, -468.0, 'runner');
  zs(-64.0, -490.0, 'riot');
  zs(110.0, -532.0, 'walker');
  zs(236.0, -574.0, 'riot');

  const extractionCandidates = [
    { x: mx(36.0), y: my(436.0), name: '武蔵野八幡宮・大鳥居前' },
    { x: mx(130.0), y: my(364.0), name: 'サンロード北口・五日市街道' },
    { x: mx(184.0), y: my(340.0), name: '大通り北・五日市街道交差点' },
    { x: mx(-91.5), y: my(336.0), name: 'エクセルホテル東急前（吉祥寺通り）' },
    { x: mx(-424.1), y: my(129.5), name: '中道通り西口' },
    { x: mx(216.0), y: my(180.0), name: 'ヨドバシカメラ東裏' },
    { x: mx(286.8), y: my(-186.2), name: '末広通り東口' },
    { x: mx(-250.0), y: my(-56.0), name: 'いせや総本店・公園入口交差点' },
    { x: mx(-414.0), y: my(-240.0), name: '自然文化園正門前（吉祥寺通り）' },
    { x: mx(-355.0), y: my(-342.0), name: '井の頭弁財天（弁天島）' },
    { x: mx(-220.0), y: my(-350.0), name: '井の頭公園・七井橋中央' },
    { x: mx(-96.0), y: my(-360.0), name: '野外ステージ前広場' },
    { x: mx(-44.8), y: my(-508.2), name: '井の頭池南岸園路' },
    { x: mx(110.5), y: my(-532.0), name: 'ひょうたん橋' },
  ];

  const labels = [
    { text: 'JR吉祥寺駅', x: mx(0), y: my(12), color: 0xf8fafc, size: 18 },
    { text: '南北自由通路（はなこみち）', x: mx(-1), y: my(-6), color: 0xcbd5e1, size: 11 },
    { text: '北口バスロータリー', x: mx(34), y: my(52), color: 0x6ee7b7, size: 14 },
    { text: 'ハモニカ横丁', x: mx(-54), y: my(86), color: 0xfdba74, size: 15 },
    { text: '仲見世通り', x: mx(-28.4), y: my(50), color: 0xfde68a, size: 9 },
    { text: '中央通り', x: mx(-44.0), y: my(56), color: 0xfde68a, size: 9 },
    { text: '朝日通り', x: mx(-56.0), y: my(56), color: 0xfde68a, size: 9 },
    { text: 'のれん小路', x: mx(-68.0), y: my(56), color: 0xfde68a, size: 9 },
    { text: '祥和会通り', x: mx(-80.0), y: my(56), color: 0xfde68a, size: 9 },
    { text: '平和通り', x: mx(-72), y: my(38), color: 0xf8fafc, size: 13 },
    { text: 'ダイヤ街 East', x: mx(-32), y: my(91), color: 0xe2e8f0, size: 12 },
    { text: 'ダイヤ街 West', x: mx(-108), y: my(124), color: 0xe2e8f0, size: 12 },
    { text: 'ダイヤ街 South', x: mx(-116), y: my(82), color: 0xfdba74, size: 11 },
    { text: '元町通り', x: mx(-46), y: my(154), color: 0xcbd5e1, size: 12 },
    { text: 'ペニーレーン', x: mx(-68), y: my(215), color: 0xcbd5e1, size: 11 },
    { text: '大正通り', x: mx(-215), y: my(286), color: 0xcbd5e1, size: 12 },
    { text: '八丁通り', x: mx(-136), y: my(322), color: 0xcbd5e1, size: 12 },
    { text: '昭和通り', x: mx(-216), y: my(178), color: 0xcbd5e1, size: 12 },
    { text: '本町新道', x: mx(86), y: my(182), color: 0xcbd5e1, size: 12 },
    { text: '中道通り', x: mx(-320), y: my(92), color: 0xfef3c7, size: 13 },
    { text: 'サンロード商店街', x: mx(sunroadE(220)), y: my(220), color: 0x6ee7b7, size: 13 },
    { text: '吉祥寺通り（公園通り）', x: mx(koenE(210)), y: my(210), color: 0xfde68a, size: 13 },
    { text: '吉祥寺通り', x: mx(-380), y: my(-215), color: 0xfde68a, size: 13 },
    { text: '吉祥寺大通り', x: mx(oodoriE(168)), y: my(168), color: 0xfde68a, size: 13 },
    { text: '五日市街道', x: mx(96), y: my(itsukaichiN(96)), color: 0xe2e8f0, size: 15 },
    { text: '井の頭通り', x: mx(-20), y: my(inokashiraN(-20)), color: 0xfbbf24, size: 15 },
    { text: 'パークロード', x: mx(-74), y: my(-45), color: 0xe2e8f0, size: 12 },
    { text: '末広通り', x: mx(206), y: my(suehiroN(206)), color: 0x6ee7b7, size: 13 },
    { text: '七井橋通り', x: mx(-116), y: my(-206), color: 0xfdba74, size: 13 },
    { text: 'GREENING広場', x: mx(-28), y: my(202), color: 0x86efac, size: 11 },
    { text: '武蔵野八幡宮', x: mx(41), y: my(464), color: 0xfca5a5, size: 15 },
    { text: '水生物園（分園）', x: mx(-392), y: my(-298), color: 0x86efac, size: 12 },
    { text: '弁天橋', x: mx(-388), y: my(-386), color: 0xfde68a, size: 11 },
    { text: '狛江橋', x: mx(-258), y: my(-416), color: 0xfde68a, size: 11 },
    { text: '七井橋', x: mx(-220), y: my(-350), color: 0x86efac, size: 14 },
    { text: 'ボート場桟橋', x: mx(-236), y: my(-392), color: 0xfef3c7, size: 12 },
    { text: 'ひょうたん橋', x: mx(110.5), y: my(-532), color: 0xfde68a, size: 12 },
    { text: '井の頭公園駅方面', x: mx(236), y: my(-574), color: 0x86efac, size: 11 },
  ];

  return sanitizeMapSpawns({
    width: KICHIJOJI_WIDTH,
    height: KICHIJOJI_HEIGHT,
    playerSpawn: { x: mx(28.0), y: my(52.0) },
    neonArch: { x: mx(sunroadE(83) - 5.5), y: my(83), w: 11 * M, h: 26, label: 'サンロード商店街' },
    raidConfig: {
      pixelsPerMeter: 14,
      explorationDurationSec: 300,
      extractionDurationSec: 150,
      extractionRadius: 240,
      minExtractionDist: 2400,
      midExtractionMaxDist: 7600,
      moveSpeedMultiplier: 1.28,
      zombieSpeedMultiplier: 1.22,
      lightRangeMultiplier: 1.22,
      personalHaloRadius: 215,
      bulletRangeMultiplier: 1.22,
      radarWindowWorld: 4400,
    },
    zones,
    obstacles,
    streetLights,
    crateSpawns,
    zombieSpawns,
    extractionCandidates,
    landmarks: infra.landmarks,
    geoOverlay: {
      anchorX: X0,
      anchorY: Y0,
      anchorLat: ANCHOR_LAT,
      anchorLon: ANCHOR_LON,
      pixelsPerMeter: M,
      zoom: 18,
      alpha: 0.74,
      tint: 0xb8c8dc,
      attribution: '出典：国土地理院（地理院タイル）／OpenStreetMap contributors',
    },
    visualTheme: {
      baseColor: 0x18212b,
      archColor: 0x065f46,
      archGlowColor: 0x34d399,
      sidewalks: infra.sidewalks,
      parks: infra.parks,
      roads: infra.roads,
      polyRoads: infra.polyRoads,
      plazas: infra.plazas,
      interiors: ctx.interiors,
      roadMarkings: infra.roadMarkings,
      crosswalks: infra.crosswalks,
      lineCrosswalks: infra.lineCrosswalks,
      storefrontSigns: ctx.storefrontSigns,
      overheadTrackCanopies: infra.overheadTrackCanopies,
      polyArcades: infra.polyArcades,
      lanternStrings: infra.lanternStrings,
      streetTrees: infra.streetTrees,
      bikeRows: infra.bikeRows,
      stairs: infra.stairs,
      swanBoats: infra.swanBoats,
      labels,
    },
  });
}
