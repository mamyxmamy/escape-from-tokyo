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
  THETA_JR,
  X0,
  Y0,
  inokashiraN,
  itsukaichiN,
  localToEN,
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
// 吉祥寺コア 航空写真／WGS84実座標完全再現（v12 — 1m = 14.0px）
// World: 10640 x 16800 px (760m E-W × 1200m N-S, e=-445..+315, n=-630..+570)
//   Anchor: JR吉祥寺駅 南北自由通路 (35.703085°N, 139.579775°E -> 0, 0)
//   13 Enterable 1F Flagship Floors + 12 Consolidated Harmonica Rowhouses (5 E->W alleys)
//   34 Oriented Curb-to-Curb Tactile Crosswalks + Continuous JR/Keio Overhead Canopies
//   Authentic Diagonal WNW->ESE Inokashira Park & Pond (ひょうたん橋〜弁天島〜水生物園)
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

  // ---- 14 Named Districts ----
  const zones: MapZone[] = [
    { id: 'rotary', name: '吉祥寺駅北口ロータリー', en: 'NORTH EXIT BUS ROTARY', rect: rectM(-16, 14, 92, 66), tint: 0x1e2c30 },
    { id: 'harmonica', name: 'ハモニカ横丁（東→西5小路）', en: 'HARMONICA YOKOCHO', rect: rectM(-126, 26, -16, 74), tint: 0x2b231d },
    { id: 'diagai', name: 'ダイヤ街・コスモ・レンガ館1F', en: 'DIA-GAI / COSMO / RENGAKAN', rect: rectM(-126, 80, 26, 166), tint: 0x1d2b35 },
    { id: 'sunroad', name: 'サンロード商店街・本町新道', en: 'SUNROAD / HONCHO SHINDO', rect: rectM(20, 70, 114, 404), tint: 0x192e2b },
    { id: 'coppice', name: 'コピスA/B・いなりや(ロフト)・四軒寺', en: 'COPPICE / LOFT / SHIKENDERA', rect: rectM(-92, 174, 80, 406), tint: 0x252d36 },
    { id: 'hachimangu', name: '武蔵野八幡宮・五日市街道', en: 'MUSASHINO HACHIMANGU', rect: rectM(-240, 406, 240, 562), tint: 0x182b21 },
    { id: 'seiyu_oodori', name: '西友吉祥寺1F・吉祥寺大通り', en: 'SEIYU 1F / OODORI', rect: rectM(94, 240, 178, 396), tint: 0x242934 },
    { id: 'yodobashi', name: 'ヨドバシ吉祥寺1F・東口', en: 'YODOBASHI 1F / EAST', rect: rectM(118, 12, 248, 390), tint: 0x1e2836 },
    { id: 'tokyu_parco', name: '東急百貨店1F・PARCO・ユニクロ', en: 'TOKYU / PARCO / UNIQLO', rect: rectM(-430, 32, -108, 376), tint: 0x252431 },
    { id: 'atre_station', name: 'JR吉祥寺駅・アトレ本館／東館1F', en: 'JR STATION / ATRE 1F', rect: rectM(-144, -18, 86, 28), tint: 0x223036 },
    { id: 'kirarina_keio', name: 'キラリナ京王1F・LABI・オデヲン', en: 'KIRARINA / LABI / ODEON', rect: rectM(-12, -126, 146, -12), tint: 0x1e2a38 },
    { id: 'south_parkrd', name: '南口・パークロード・末広通り', en: 'PARK ROAD / SUEHIRO-DORI', rect: rectM(-306, -162, 290, -48), tint: 0x262930 },
    { id: 'marui_iseya', name: '丸井1F・公会堂・東急REI・いせや', en: 'MARUI / KOKAIDO / REI / ISEYA', rect: rectM(-320, -296, 168, -110), tint: 0x28272b },
    { id: 'inokashira', name: '井の頭恩賜公園・弁天島・ボート池', en: 'INOKASHIRA PARK / POND', rect: rectM(-438, -622, 308, -225), tint: 0x132a21 },
  ];

  // ---- 54 Street & Interior Ambient Lights ----
  const streetLights: StreetLight[] = [
    // Rotary & Spawn
    { x: mx(12), y: my(24), radius: 380, color: 0x6ee7b7 },
    { x: mx(34), y: my(39), radius: 320, color: 0x6ee7b7 },
    { x: mx(62), y: my(36), radius: 290, color: 0xfde68a },
    // Harmonica 5 alleys warm lantern glow
    { x: mx(-37), y: my(45), radius: 230, color: 0xf97316 },
    { x: mx(-55), y: my(47), radius: 230, color: 0xf87171 },
    { x: mx(-73), y: my(49), radius: 240, color: 0xfdba74 },
    { x: mx(-91), y: my(51), radius: 230, color: 0xf59e0b },
    { x: mx(-109), y: my(53), radius: 230, color: 0xf97316 },
    // Dia-gai / Satou / Cosmo / Sunroad / Honcho Shindo
    { x: mx(-54), y: my(112), radius: 320, color: 0x38bdf8 },
    { x: mx(-69), y: my(98), radius: 240, color: 0xfde68a },
    { x: mx(-12), y: my(114), radius: 270, color: 0x7dd3fc },
    { x: mx(26), y: my(96), radius: 300, color: 0x34d399 },
    { x: mx(40), y: my(196), radius: 300, color: 0x6ee7b7 },
    { x: mx(54), y: my(298), radius: 310, color: 0x34d399 },
    { x: mx(69), y: my(400), radius: 310, color: 0x6ee7b7 },
    // Coppice GREENING, Shiken-dera & Hachimangu (+41, +525!)
    { x: mx(-32), y: my(207), radius: 300, color: 0x6ee7b7 },
    { x: mx(43), y: my(332), radius: 240, color: 0xfef3c7 },
    { x: mx(12), y: my(373), radius: 230, color: 0xfef3c7 },
    { x: mx(-25), y: my(385), radius: 230, color: 0xfef3c7 },
    { x: mx(35), y: my(424), radius: 350, color: 0xfca5a5 },
    { x: mx(41), y: my(500), radius: 320, color: 0xf87171 },
    // Major arterials & intersections
    { x: mx(-136), y: my(88), radius: 310, color: 0xfef3c7 },
    { x: mx(-114), y: my(220), radius: 300, color: 0xfde68a },
    { x: mx(128), y: my(186), radius: 340, color: 0x7dd3fc },
    { x: mx(152), y: my(304), radius: 310, color: 0x7dd3fc },
    { x: mx(58), y: my(-123), radius: 340, color: 0xfbbf24 },
    { x: mx(-75), y: my(-99), radius: 320, color: 0xfde68a },
    { x: mx(-292), y: my(-55), radius: 320, color: 0xf97316 },
    { x: mx(180), y: my(-126), radius: 280, color: 0x6ee7b7 },
    // All 13 Enterable 1F Interior Ambient Lights
    { x: mx(-60), y: my(207), radius: 320, color: 0x6ee7b7 }, // coppice_a
    { x: mx(-4), y: my(207), radius: 320, color: 0x7dd3fc }, // coppice_b
    { x: mx(-65), y: my(256), radius: 300, color: 0xfde68a }, // loft
    { x: mx(123), y: my(299), radius: 370, color: 0xfca5a5 }, // seiyu
    { x: mx(-95), y: my(147), radius: 280, color: 0xfdba74 }, // rengakan
    { x: mx(-172), y: my(64), radius: 310, color: 0xfda4af }, // parco
    { x: mx(-173), y: my(211), radius: 400, color: 0xfef08a }, // tokyu
    { x: mx(168), y: my(186), radius: 410, color: 0x7dd3fc }, // yodobashi
    { x: mx(-74), y: my(12), radius: 350, color: 0xa7f3d0 }, // atre_main
    { x: mx(42), y: my(-2), radius: 310, color: 0xa7f3d0 }, // atre_east
    { x: mx(20), y: my(-33), radius: 350, color: 0x7dd3fc }, // kirarina
    { x: mx(103), y: my(-82), radius: 330, color: 0x38bdf8 }, // labi
    { x: mx(-49), y: my(-132), radius: 360, color: 0xfde68a }, // marui
    // Station Passage & Inokashira Park
    { x: mx(0), y: my(2), radius: 310, color: 0xe2e8f0 },
    { x: mx(-149), y: my(-262), radius: 250, color: 0xf97316 }, // Iseya Park Store
    { x: mx(-388), y: my(-306), radius: 300, color: 0x86efac }, // Suiseibutsuen
    { x: mx(-344), y: my(-356), radius: 320, color: 0xfca5a5 }, // Benzaiten Island
    { x: mx(-226), y: my(-412), radius: 340, color: 0x86efac }, // Nanaibashi
    { x: mx(-198), y: my(-392), radius: 290, color: 0xfef3c7 }, // Boat Pier
    { x: mx(-142), y: my(-366), radius: 280, color: 0x86efac }, // Outdoor Stage
    { x: mx(-48), y: my(-426), radius: 260, color: 0x86efac }, // North Shore
    { x: mx(-48), y: my(-512), radius: 260, color: 0xd6bfa2 }, // South Shore
    { x: mx(220), y: my(-590), radius: 300, color: 0x86efac }, // Hyotan-bashi
  ];

  // ---- 83 Loot Crates (guaranteed caches inside ALL 13 enterable 1F interiors!) ----
  const crateSpawns: CrateSpawn[] = [];
  const cs = (
    e: number,
    n: number,
    kind: 'wood' | 'military' | 'syringe',
    tier?: 'green' | 'blue' | 'purple' | 'gold'
  ) => addCrate(crateSpawns, mx(e), my(n), kind, tier);
  const hcs = (lx: number, ly: number, kind: 'wood' | 'military' | 'syringe', tier?: 'green' | 'blue' | 'purple' | 'gold') => {
    const [e, n] = localToEN(-71, 49, lx, ly, THETA_JR);
    cs(e, n, kind, tier);
  };

  // Rotary & Station Concourse
  cs(18, 22, 'wood');
  cs(48, 30, 'wood');
  cs(68, 48, 'syringe');
  cs(0, -14, 'wood');
  cs(2, 18, 'wood');

  // Harmonica Yokocho 5 E->W alleys (strictly centered in 4.2m alleys!)
  hcs(34, -8, 'wood');
  hcs(34, 10, 'military', 'green');
  hcs(16, 0, 'syringe');
  hcs(-2, -10, 'wood');
  hcs(-2, 10, 'military', 'blue');
  hcs(-20, 0, 'wood');
  hcs(-38, -8, 'syringe');
  hcs(-38, 12, 'military', 'green');

  // Dia-gai / Satou / Cosmo / Sunroad / Honcho Shindo
  cs(-54, 112, 'military', 'blue');
  cs(-68, 114, 'wood');
  cs(-106, 124, 'wood');
  cs(-12, 116, 'syringe');
  cs(24, 96, 'wood');
  cs(38, 182, 'military', 'green');
  cs(52, 286, 'syringe');
  cs(66, 382, 'military', 'blue');
  cs(72, 134, 'wood');
  cs(90, 240, 'wood');

  // Coppice GREENING, Shiken-dera & Hachimangu (+41, +525!)
  cs(-32, 198, 'wood');
  cs(-32, 218, 'syringe');
  cs(40, 314, 'wood');
  cs(12, 354, 'syringe');
  cs(-25, 366, 'wood');
  cs(41, 444, 'military', 'purple');
  cs(41, 502, 'military', 'gold');
  cs(62, 474, 'syringe');
  cs(-108, 428, 'military', 'blue');
  cs(162, 412, 'wood');

  // West / East arterials & perimeter
  cs(-138, 150, 'wood');
  cs(-206, 50, 'military', 'green');
  cs(-332, 58, 'wood');
  cs(-238, 224, 'military', 'blue');
  cs(-116, 318, 'syringe');
  cs(132, 120, 'wood');
  cs(156, 260, 'military', 'green');
  cs(204, 174, 'military', 'blue');
  cs(228, 300, 'syringe');

  // ALL 13 Enterable 1F Flagship Interiors (high-tier caches clearly inside!)
  cs(-60, 192, 'military', 'blue'); // coppice_a
  cs(-60, 222, 'syringe'); // coppice_a
  cs(-4, 192, 'military', 'green'); // coppice_b
  cs(-4, 222, 'wood'); // coppice_b
  cs(-65, 250, 'military', 'blue'); // loft
  cs(-65, 262, 'syringe'); // loft
  cs(123, 278, 'military', 'blue'); // seiyu
  cs(123, 320, 'syringe'); // seiyu
  cs(-95, 141, 'military', 'green'); // rengakan
  cs(-172, 54, 'military', 'blue'); // parco
  cs(-172, 74, 'syringe'); // parco
  cs(-173, 194, 'military', 'purple'); // tokyu
  cs(-173, 228, 'military', 'gold'); // tokyu
  cs(168, 168, 'military', 'purple'); // yodobashi
  cs(168, 204, 'military', 'gold'); // yodobashi
  cs(-116, 17, 'military', 'green'); // atre_main
  cs(-38, 7, 'wood'); // atre_main
  cs(32, -2, 'syringe'); // atre_east
  cs(56, -4, 'military', 'blue'); // atre_east
  cs(6, -32, 'military', 'blue'); // kirarina
  cs(34, -36, 'syringe'); // kirarina
  cs(96, -74, 'military', 'purple'); // labi
  cs(110, -90, 'syringe'); // labi
  cs(-60, -124, 'military', 'purple'); // marui
  cs(-38, -140, 'syringe'); // marui

  // South Exit, Suehiro, Iseya, Kokaido, Tokyu REI
  cs(-104, -52, 'wood');
  cs(120, -132, 'military', 'green');
  cs(242, -144, 'wood');
  cs(-260, -60, 'syringe');
  cs(-132, -264, 'wood');
  cs(26, -150, 'military', 'blue');
  cs(86, -214, 'syringe');

  // Inokashira Park (Suiseibutsuen, Benzaiten, Boat Pier, Outdoor Stage, South Shore, Hyotan-bashi)
  cs(-386, -310, 'syringe');
  cs(-342, -340, 'military', 'purple');
  cs(-198, -390, 'military', 'green');
  cs(-142, -372, 'military', 'blue');
  cs(-96, -384, 'wood');
  cs(-52, -514, 'syringe');
  cs(222, -586, 'military', 'blue');

  // ---- 90 Zombies (NO riot/elite inside Harmonica 4.2m alleys!) ----
  const zombieSpawns: ZombieSpawn[] = [];
  const zs = (
    e: number,
    n: number,
    type: 'walker' | 'runner' | 'riot' | 'shrieker' | 'elite'
  ) => addZombie(zombieSpawns, mx(e), my(n), type);
  const hzs = (lx: number, ly: number, type: 'walker' | 'runner' | 'shrieker') => {
    const [e, n] = localToEN(-71, 49, lx, ly, THETA_JR);
    zs(e, n, type);
  };

  // Rotary & Heiwa-dori
  zs(24, 52, 'walker');
  zs(48, 48, 'walker');
  zs(74, 24, 'runner');
  zs(-28, 76, 'walker');
  zs(86, 68, 'runner');
  zs(0, 12, 'walker');
  zs(0, -18, 'runner');

  // Harmonica 5 E->W alleys (walker / runner / shrieker ONLY)
  hzs(34, -14, 'walker');
  hzs(34, 14, 'runner');
  hzs(16, -12, 'shrieker');
  hzs(16, 12, 'walker');
  hzs(-2, -12, 'runner');
  hzs(-2, 12, 'walker');
  hzs(-20, -12, 'shrieker');
  hzs(-20, 12, 'walker');
  hzs(-38, -12, 'runner');
  hzs(-38, 12, 'walker');

  // Dia-gai, Sunroad & Honcho Shindo
  zs(-48, 114, 'walker');
  zs(-90, 122, 'runner');
  zs(-6, 116, 'walker');
  zs(28, 126, 'walker');
  zs(38, 200, 'runner');
  zs(52, 290, 'riot');
  zs(64, 360, 'walker');
  zs(78, 168, 'runner');
  zs(96, 260, 'walker');

  // Coppice / Loft / Shiken-dera / Hachimangu
  zs(-32, 212, 'walker');
  zs(-64, 238, 'runner');
  zs(48, 304, 'walker');
  cs(2, 344, 'wood');
  zs(2, 344, 'shrieker');
  zs(38, 434, 'riot');
  zs(41, 492, 'elite');
  zs(66, 464, 'runner');
  zs(-84, 424, 'runner');
  zs(144, 404, 'walker');

  // West arterials (Koen-dori / Nakamichi / Kichijoji-dori)
  zs(-136, 112, 'walker');
  zs(-124, 196, 'runner');
  zs(-182, 46, 'walker');
  zs(-284, 54, 'runner');
  zs(-236, 190, 'walker');
  zs(-230, 290, 'riot');
  zs(-180, 326, 'runner');
  zs(-274, 140, 'walker');

  // East arterials (Oodori / Yodobashi)
  zs(106, 56, 'walker');
  zs(124, 160, 'runner');
  zs(146, 244, 'riot');
  zs(164, 340, 'walker');
  zs(216, 130, 'runner');
  zs(230, 260, 'walker');
  zs(244, 340, 'riot');

  // Inside ALL 13 enterable 1F interiors (CQB ambushes!)
  zs(-60, 200, 'walker'); // coppice_a
  zs(-4, 214, 'runner'); // coppice_b
  zs(-65, 258, 'walker'); // loft
  zs(123, 288, 'riot'); // seiyu
  zs(123, 310, 'walker'); // seiyu
  zs(-95, 152, 'walker'); // rengakan
  zs(-172, 64, 'runner'); // parco
  zs(-173, 202, 'elite'); // tokyu
  zs(-173, 222, 'runner'); // tokyu
  zs(168, 176, 'elite'); // yodobashi
  zs(168, 198, 'riot'); // yodobashi
  zs(-96, 14, 'walker'); // atre_main
  zs(-48, 9, 'runner'); // atre_main
  zs(42, -8, 'runner'); // atre_east
  cs(18, -32, 'wood'); // kirarina small bonus cache clear of escalator
  zs(28, -28, 'riot'); // kirarina
  zs(12, -38, 'walker'); // kirarina
  zs(103, -72, 'riot'); // labi
  zs(103, -92, 'runner'); // labi
  zs(-49, -124, 'riot'); // marui
  zs(-49, -142, 'walker'); // marui

  // South Exit, Suehiro, Inokashira-dori, Iseya
  zs(-98, -60, 'walker');
  zs(-156, -86, 'runner');
  zs(60, -122, 'riot');
  zs(160, -132, 'walker');
  zs(238, -146, 'runner');
  zs(-284, -66, 'walker');
  zs(-136, -240, 'runner');
  zs(28, -196, 'walker');
  zs(102, -238, 'runner');

  // Inokashira Park (Suiseibutsuen, Benzaiten, Bridges, Boat Pier, Stage, South Shore, Hyotan)
  zs(-392, -310, 'walker');
  zs(-344, -370, 'elite');
  zs(-312, -326, 'shrieker');
  zs(-226, -412, 'runner');
  zs(-196, -378, 'walker');
  zs(-142, -380, 'runner');
  zs(-44, -428, 'walker');
  zs(56, -468, 'runner');
  zs(-64, -504, 'riot');
  zs(118, -562, 'walker');
  zs(222, -592, 'riot');

  // ---- 14 Extraction Candidates spanning N / W / E / S ----
  const extractionCandidates = [
    { x: mx(35), y: my(424), name: '武蔵野八幡宮・大鳥居前' },
    { x: mx(70), y: my(406), name: 'サンロード北口・五日市街道' },
    { x: mx(175), y: my(396), name: '大通り北・四軒寺東' },
    { x: mx(-114), y: my(316), name: '東急北・八丁通り' },
    { x: mx(-418), y: my(72), name: '中道通り西口' },
    { x: mx(222), y: my(182), name: 'ヨドバシカメラ東口' },
    { x: mx(292), y: my(suehiroN(292)), name: '末広通り東口' },
    { x: mx(-292), y: my(-55), name: 'いせや総本店・公園入口' },
    { x: mx(-424), y: my(-228), name: '自然文化園正門前（吉祥寺通り）' },
    { x: mx(-344), y: my(-338), name: '井の頭弁財天（弁天島）' },
    { x: mx(-226), y: my(-412), name: '井の頭公園・七井橋' },
    { x: mx(-164), y: my(-382), name: 'ボート場・野外ステージ前' },
    { x: mx(-34), y: my(-514), name: '井の頭池南岸園路' },
    { x: mx(244), y: my(-608), name: 'ひょうたん橋・井の頭公園駅口' },
  ];

  // ---- Clean World Floor Labels ----
  const [hE1, hN1] = localToEN(-71, 49, 34, -14, THETA_JR);
  const [hE2, hN2] = localToEN(-71, 49, 16, 14, THETA_JR);
  const [hE3, hN3] = localToEN(-71, 49, -2, -14, THETA_JR);
  const [hE4, hN4] = localToEN(-71, 49, -20, 14, THETA_JR);
  const [hE5, hN5] = localToEN(-71, 49, -38, -14, THETA_JR);

  const labels = [
    // Station & Rotary
    { text: 'JR吉祥寺駅', x: mx(0), y: my(2), color: 0xf8fafc, size: 18 },
    { text: '南北自由通路（はなこみち）', x: mx(0), y: my(-14), color: 0xcbd5e1, size: 11 },
    { text: '北口バスロータリー', x: mx(36), y: my(18), color: 0x6ee7b7, size: 14 },
    // Harmonica Yokocho 5 alleys (real East -> West order!)
    { text: 'ハモニカ横丁', x: mx(-71), y: my(72), color: 0xfdba74, size: 15 },
    { text: '仲見世', x: mx(hE1), y: my(hN1), color: 0xfde68a, size: 10 },
    { text: '中央', x: mx(hE2), y: my(hN2), color: 0xfde68a, size: 10 },
    { text: '朝日', x: mx(hE3), y: my(hN3), color: 0xfde68a, size: 10 },
    { text: 'のれん', x: mx(hE4), y: my(hN4), color: 0xfde68a, size: 10 },
    { text: '祥和会', x: mx(hE5), y: my(hN5), color: 0xfde68a, size: 10 },
    // Arterials & Shopping Streets
    { text: '平和通り', x: mx(-56), y: my(80), color: 0xe2e8f0, size: 13 },
    { text: '元町通り', x: mx(-32), y: my(164), color: 0xcbd5e1, size: 12 },
    { text: '大正通り', x: mx(-148), y: my(248), color: 0xcbd5e1, size: 12 },
    { text: '八丁通り', x: mx(-160), y: my(312), color: 0xcbd5e1, size: 12 },
    { text: '昭和通り', x: mx(-200), y: my(172), color: 0xcbd5e1, size: 12 },
    { text: 'プチロード', x: mx(-103), y: my(212), color: 0xcbd5e1, size: 11 },
    { text: '本町新道', x: mx(82), y: my(220), color: 0xcbd5e1, size: 12 },
    { text: '中道通り入口', x: mx(-221), y: my(47), color: 0xfef3c7, size: 12 },
    { text: '中道通り', x: mx(-320), y: my(58), color: 0xfef3c7, size: 13 },
    { text: 'サンロード商店街', x: mx(sunroadE(240)), y: my(240), color: 0x6ee7b7, size: 13 },
    { text: '公園通り（東急前）', x: mx(-120), y: my(190), color: 0xfde68a, size: 13 },
    { text: '吉祥寺通り', x: mx(-302), y: my(190), color: 0xfde68a, size: 14 },
    { text: '吉祥寺大通り（ヨドバシ前）', x: mx(oodoriE(146)), y: my(146), color: 0xfde68a, size: 13 },
    { text: '五日市街道', x: mx(112), y: my(itsukaichiN(112)), color: 0xe2e8f0, size: 15 },
    { text: '井の頭通り', x: mx(-20), y: my(inokashiraN(-20)), color: 0xfbbf24, size: 15 },
    { text: 'パークロード', x: mx(-74), y: my(-54), color: 0xe2e8f0, size: 12 },
    { text: '末広通り', x: mx(206), y: my(suehiroN(206)), color: 0x6ee7b7, size: 13 },
    { text: '七井橋通り', x: mx(-130), y: my(-224), color: 0xfdba74, size: 13 },
    { text: '女子大通り・シアター方面 →', x: mx(255), y: my(213), color: 0x94a3b8, size: 11 },
    // Precincts, Park & Real Bridges
    { text: 'GREENING広場', x: mx(-32), y: my(212), color: 0x86efac, size: 11 },
    { text: '武蔵野八幡宮', x: mx(41), y: my(464), color: 0xfca5a5, size: 15 },
    { text: '水生物園（分園）', x: mx(-388), y: my(-308), color: 0x86efac, size: 12 },
    { text: 'お茶の水橋', x: mx(-424), y: my(-338), color: 0xfde68a, size: 11 },
    { text: '弁天橋', x: mx(-310), y: my(-326), color: 0xfde68a, size: 11 },
    { text: '狛江橋', x: mx(-350), y: my(-388), color: 0xfde68a, size: 11 },
    { text: '七井橋', x: mx(-226), y: my(-412), color: 0x86efac, size: 14 },
    { text: 'ボート場桟橋', x: mx(-198), y: my(-394), color: 0xfef3c7, size: 12 },
    { text: 'ひょうたん橋', x: mx(219), y: my(-590), color: 0xfde68a, size: 12 },
    { text: '井の頭公園駅口', x: mx(248), y: my(-612), color: 0x86efac, size: 11 },
    { text: '池畔園路（南岸）', x: mx(-34), y: my(-522), color: 0xd6bfa2, size: 12 },
  ];

  return sanitizeMapSpawns({
    width: KICHIJOJI_WIDTH,
    height: KICHIJOJI_HEIGHT,
    playerSpawn: { x: mx(12), y: my(24) },
    // Centered cleanly over true WGS84 Sunroad south entrance (e=6, n=74)
    neonArch: { x: mx(6 - 6), y: my(75), w: 12 * M, h: 28, label: 'サンロード商店街' },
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
    // Hybrid realism: real-time GSI (国土地理院) aerial photo tiles aligned 1:1 to WGS84 anchor
    geoOverlay: {
      anchorX: X0,
      anchorY: Y0,
      anchorLat: ANCHOR_LAT,
      anchorLon: ANCHOR_LON,
      pixelsPerMeter: M,
      zoom: 18,
      alpha: 0.42,
      tint: 0x7b8ea8,
      attribution: '出典：国土地理院（地理院タイル）',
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
