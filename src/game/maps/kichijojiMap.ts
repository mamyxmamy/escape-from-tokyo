import type {
  CrateSpawn,
  KabukichoMapData,
  MapZone,
  StreetLight,
  ZombieSpawn,
} from '../KabukichoMap';
import { addCrate, addZombie, createMapBuilder, sanitizeMapSpawns } from './mapUtils';
import {
  KICHIJOJI_HEIGHT,
  KICHIJOJI_WIDTH,
  M,
  inokashiraN,
  itsukaichiN,
  mx,
  my,
  rectM,
  suehiroN,
  type KichijojiBuildCtx,
} from './kichijoji/kichijojiCoords';
import { buildKichijojiInfra } from './kichijoji/kichijojiInfra';
import { buildKichijojiBlocksNorth } from './kichijoji/kichijojiBlocksNorth';
import { buildKichijojiBlocksSouth } from './kichijoji/kichijojiBlocksSouth';

// ============================================================================
// 吉祥寺コア完全再現（Kichijoji Core Complete Reproduction — 1m = 14.0px）
// World: 8800 x 13800 px (628.6m E-W × 985.7m N-S)
//   North: 武蔵野八幡宮 (n = +482m)
//   West : 東急前通り／公園通り西面 (e = -332m)
//   East : ヨドバシカメラ前の通り／吉祥寺大通り東面 (e = +289m)
//   South: 井の頭恩賜公園・井の頭池南岸遊歩道 (n = -496m)
// 11 Enterable 1F Flagship Floors + 36 Harmonica Stalls (5 named 3.5m alleys)
// Note: NO misaligned AI backdrop wallpaper — pure vector GIS cartography!
// ============================================================================

export function buildKichijojiOpenWorldMap(): KabukichoMapData {
  const { obstacles, add, addPoly } = createMapBuilder(KICHIJOJI_WIDTH, KICHIJOJI_HEIGHT);
  const ctx: KichijojiBuildCtx = {
    add,
    addPoly,
    interiors: [],
  };

  buildKichijojiBlocksNorth(ctx);
  buildKichijojiBlocksSouth(ctx);
  const infra = buildKichijojiInfra();

  // ---- 14 Named Districts ----
  const zones: MapZone[] = [
    { id: 'rotary', name: '吉祥寺駅北口ロータリー', en: 'NORTH EXIT BUS ROTARY', rect: rectM(-34, 20, 142, 88), tint: 0x1e2c30 },
    { id: 'harmonica', name: 'ハモニカ横丁（5小路）', en: 'HARMONICA YOKOCHO', rect: rectM(-145, 20, -34, 86), tint: 0x2b231d },
    { id: 'diagai', name: 'ダイヤ街・さとう・小ざさ', en: 'DIA-GAI / SATOU / OZASA', rect: rectM(-168, 104, 28, 230), tint: 0x1d2b35 },
    { id: 'sunroad', name: 'サンロード商店街', en: 'SUNROAD ARCADE', rect: rectM(28, 100, 144, 396), tint: 0x192e2b },
    { id: 'coppice', name: 'コピス・ロフト・四軒寺', en: 'COPPICE / LOFT / SHIKENDERA', rect: rectM(-166, 230, 28, 388), tint: 0x252d36 },
    { id: 'hachimangu', name: '武蔵野八幡宮・五日市街道', en: 'MUSASHINO HACHIMANGU', rect: rectM(-332, 388, 289, 482), tint: 0x182b21 },
    { id: 'seiyu_oodori', name: '西友1F・吉祥寺大通り', en: 'SEIYU 1F / OODORI', rect: rectM(48, 266, 184, 396), tint: 0x242934 },
    { id: 'yodobashi', name: 'ヨドバシ吉祥寺1F・シアター', en: 'YODOBASHI 1F / THEATER', rect: rectM(180, 36, 289, 412), tint: 0x1e2836 },
    { id: 'tokyu_parco', name: '東急百貨店1F・PARCO・レンガ館', en: 'TOKYU / PARCO / RENGAKAN', rect: rectM(-332, 30, -168, 356), tint: 0x252431 },
    { id: 'atre_station', name: 'JR吉祥寺駅・アトレ西館／本館1F', en: 'JR STATION / ATRE 1F', rect: rectM(-168, -24, 180, 24), tint: 0x223036 },
    { id: 'kirarina_keio', name: 'キラリナ京王1F・井の頭線高架', en: 'KIRARINA 1F / KEIO LINE', rect: rectM(24, -108, 289, -18), tint: 0x1e2a38 },
    { id: 'south_parkrd', name: '南口・パークロード・末広通り', en: 'PARK ROAD / SUEHIRO-DORI', rect: rectM(-332, -134, 289, -24), tint: 0x262930 },
    { id: 'marui_iseya', name: '丸井吉祥寺1F・いせや・南町', en: 'MARUI 1F / ISEYA / MINAMICHO', rect: rectM(-332, -264, 289, -134), tint: 0x28272b },
    { id: 'inokashira', name: '井の頭恩賜公園・弁天島・ボート池', en: 'INOKASHIRA PARK / POND', rect: rectM(-332, -496, 289, -264), tint: 0x132a21 },
  ];

  // ---- 46 Street & Interior Lights ----
  const streetLights: StreetLight[] = [
    // North Exit Rotary & Spawn
    { x: mx(-4), y: my(36), radius: 380, color: 0x6ee7b7 },
    { x: mx(22), y: my(56), radius: 310, color: 0x6ee7b7 },
    { x: mx(58), y: my(56), radius: 310, color: 0x6ee7b7 },
    { x: mx(96), y: my(56), radius: 300, color: 0xfde68a },
    { x: mx(124), y: my(56), radius: 260, color: 0xfbbf24 },
    // Harmonica Yokocho warm red/amber lantern pools
    { x: mx(-127), y: my(52), radius: 240, color: 0xf97316 },
    { x: mx(-90), y: my(52), radius: 260, color: 0xf87171 },
    { x: mx(-53), y: my(52), radius: 240, color: 0xfdba74 },
    { x: mx(-90), y: my(73), radius: 220, color: 0xf59e0b },
    { x: mx(-90), y: my(31), radius: 220, color: 0xfdba74 },
    // Dia-gai & Satou / Ozasa
    { x: mx(-48), y: my(174), radius: 320, color: 0x38bdf8 },
    { x: mx(-110), y: my(182), radius: 260, color: 0x7dd3fc },
    { x: mx(-66), y: my(188), radius: 240, color: 0xfde68a },
    { x: mx(-70), y: my(126), radius: 240, color: 0x38bdf8 },
    // Sunroad Arcade
    { x: mx(46), y: my(118), radius: 300, color: 0x34d399 },
    { x: mx(42), y: my(200), radius: 300, color: 0x6ee7b7 },
    { x: mx(39), y: my(290), radius: 320, color: 0x34d399 },
    { x: mx(36), y: my(380), radius: 300, color: 0x6ee7b7 },
    // Coppice GREENING Deck & Shiken-dera & Hachimangu
    { x: mx(-73), y: my(276), radius: 290, color: 0x6ee7b7 },
    { x: mx(-54), y: my(344), radius: 250, color: 0xfef3c7 },
    { x: mx(-146), y: my(418), radius: 360, color: 0xfca5a5 },
    { x: mx(-146), y: my(444), radius: 280, color: 0xf87171 },
    // Major arterials
    { x: mx(-174), y: my(102), radius: 310, color: 0xfef3c7 },
    { x: mx(-186), y: my(270), radius: 300, color: 0xfde68a },
    { x: mx(162), y: my(114), radius: 340, color: 0x7dd3fc },
    { x: mx(162), y: my(270), radius: 310, color: 0x7dd3fc },
    { x: mx(162), y: my(-116), radius: 310, color: 0xfbbf24 },
    { x: mx(-182), y: my(-148), radius: 310, color: 0xfde68a },
    { x: mx(228), y: my(-44), radius: 260, color: 0x6ee7b7 },
    // All 11 Enterable 1F Interior ambient lights
    { x: mx(-118), y: my(276), radius: 340, color: 0x6ee7b7 }, // coppice_a
    { x: mx(-38), y: my(276), radius: 290, color: 0x7dd3fc }, // coppice_b
    { x: mx(96), y: my(308), radius: 380, color: 0xfca5a5 }, // seiyu
    { x: mx(-280), y: my(124), radius: 300, color: 0xfdba74 }, // rengakan
    { x: mx(-213), y: my(122), radius: 340, color: 0xfda4af }, // parco
    { x: mx(-255), y: my(265), radius: 420, color: 0xfef08a }, // tokyu
    { x: mx(229), y: my(114), radius: 420, color: 0x7dd3fc }, // yodobashi
    { x: mx(-80), y: my(0), radius: 340, color: 0xa7f3d0 }, // atre_west
    { x: mx(80), y: my(2), radius: 340, color: 0xa7f3d0 }, // atre_main
    { x: mx(78), y: my(-50), radius: 360, color: 0x7dd3fc }, // kirarina
    { x: mx(-75), y: my(-200), radius: 380, color: 0xfde68a }, // marui
    // Station Passage & Inokashira Park / Pond / Bridges / Benzaiten
    { x: mx(0), y: my(0), radius: 310, color: 0xe2e8f0 },
    { x: mx(-150), y: my(-394), radius: 350, color: 0x86efac }, // Nanaibashi
    { x: mx(-228), y: my(-394), radius: 320, color: 0xfca5a5 }, // Benzaiten Island
    { x: mx(-60), y: my(-326), radius: 280, color: 0xfef3c7 }, // Boat Pier
    { x: mx(12), y: my(-464), radius: 310, color: 0x86efac }, // South Deck / Outdoor Stage
    { x: mx(-204), y: my(-254), radius: 260, color: 0xf97316 }, // Iseya Park Store
  ];

  // ---- 78 Loot Crates (guaranteed caches inside ALL 11 enterable 1F interiors!) ----
  const crateSpawns: CrateSpawn[] = [];
  const cs = (
    e: number,
    n: number,
    kind: 'wood' | 'military' | 'syringe',
    tier?: 'green' | 'blue' | 'purple' | 'gold'
  ) => addCrate(crateSpawns, mx(e), my(n), kind, tier);

  // Rotary start & JR Central Passage
  cs(8, 36, 'wood');
  cs(56, 44, 'wood');
  cs(96, 62, 'syringe');
  cs(124, 52, 'military', 'green');
  cs(0, -18, 'wood');

  // Harmonica Yokocho exact 4.2m alley intersections!
  cs(-127.4, 41.3, 'wood');
  cs(-108.2, 63.2, 'military', 'green');
  cs(-91.5, 52.5, 'syringe');
  cs(-72.3, 41.3, 'wood');
  cs(-55.1, 63.2, 'military', 'blue');
  cs(-91.5, 30.6, 'wood');
  cs(-127.4, 73.9, 'syringe');

  // Dia-gai / Satou / Ozasa / Cherry-nade
  cs(-48, 174, 'military', 'blue');
  cs(-66, 188, 'wood');
  cs(-118, 184, 'wood');
  cs(-74, 128, 'syringe');
  cs(-16, 174, 'wood');
  cs(28, 198, 'wood');

  // Sunroad Arcade
  cs(44, 134, 'wood');
  cs(42, 224, 'military', 'green');
  cs(39, 308, 'syringe');
  cs(36, 368, 'military', 'blue');

  // Coppice GREENING Deck, Loft, Shiken-dera & Hachimangu
  cs(-73, 274, 'wood');
  cs(-73, 294, 'syringe');
  cs(28, 286, 'wood');
  cs(-98, 326, 'wood');
  cs(-48, 326, 'syringe');
  cs(-148, 434, 'military', 'purple');
  cs(-104, 432, 'syringe');
  cs(-188, 428, 'military', 'blue');
  cs(40, 424, 'military', 'green');

  // West / East arterials & perimeter streets
  cs(-174, 170, 'wood');
  cs(-270, 178, 'military', 'green');
  cs(-322, 168, 'wood');
  cs(-322, 276, 'military', 'blue');
  cs(-260, 338, 'syringe');
  cs(162, 174, 'wood');
  cs(162, 296, 'military', 'green');
  cs(278, 176, 'military', 'blue');
  cs(232, 225, 'syringe'); // open 6m alley south of Kichijoji Theater
  cs(228, 426, 'wood');

  // ALL 11 Enterable 1F Flagship Interiors (high-tier loot inside!)
  cs(-118, 262, 'military', 'blue'); // coppice_a
  cs(-98, 280, 'syringe'); // coppice_a
  cs(-38, 260, 'military', 'green'); // coppice_b
  cs(-38, 279, 'wood'); // coppice_b
  cs(74, 308, 'military', 'blue'); // seiyu
  cs(118, 308, 'syringe'); // seiyu
  cs(96, 286, 'wood'); // seiyu
  cs(-280, 125, 'military', 'green'); // rengakan
  cs(-202, 124, 'military', 'blue'); // parco
  cs(-213, 98, 'syringe'); // parco
  cs(-255, 246, 'military', 'purple'); // tokyu
  cs(-224, 265, 'syringe'); // tokyu
  cs(-284, 265, 'military', 'gold'); // tokyu
  cs(206, 114, 'military', 'purple'); // yodobashi
  cs(252, 114, 'military', 'gold'); // yodobashi
  cs(229, 86, 'syringe'); // yodobashi
  cs(229, 158, 'wood'); // yodobashi
  cs(-84, 0, 'military', 'green'); // atre_west
  cs(-48, -6, 'wood'); // atre_west
  cs(56, -6, 'syringe'); // atre_main
  cs(104, 8, 'military', 'blue'); // atre_main
  cs(64, -46, 'military', 'blue'); // kirarina (clear of pillar at 56,-50)
  cs(104, -42, 'syringe'); // kirarina
  cs(-75, -178, 'military', 'purple'); // marui
  cs(-75, -224, 'syringe'); // marui
  cs(-42, -201, 'wood'); // marui

  // South Exit, Park Road, Suehiro, Iseya, Minamicho
  cs(-90, -44, 'wood');
  cs(24, -124, 'military', 'green');
  cs(232, -46, 'wood');
  cs(240, -104, 'syringe');
  cs(-192, -154, 'wood');
  cs(-188, -234, 'syringe');
  cs(164, -220, 'military', 'blue');

  // Inokashira Park, Water Biology Annex, Boat Pier, Benzaiten Island & South Deck
  cs(-76, -270, 'syringe');
  cs(-60, -354, 'military', 'green'); // protruding wooden Boat Pier deck
  cs(-150, -396, 'syringe');
  cs(-228, -368, 'military', 'purple');
  cs(14, -458, 'military', 'blue');

  // ---- 88 Zombies (NO riot/elite inside Harmonica 4.2m alleys!) ----
  const zombieSpawns: ZombieSpawn[] = [];
  const zs = (
    e: number,
    n: number,
    type: 'walker' | 'runner' | 'riot' | 'shrieker' | 'elite'
  ) => addZombie(zombieSpawns, mx(e), my(n), type);

  // Rotary & Heiwa-dori
  zs(20, 74, 'walker');
  zs(64, 72, 'walker');
  zs(96, 36, 'runner');
  zs(134, 68, 'walker');
  zs(-16, 94, 'walker');
  zs(96, 95, 'runner');
  zs(0, 12, 'walker');
  zs(0, -24, 'runner');

  // Harmonica Yokocho (walker / runner / shrieker ONLY — 4.2m alleys stay clean!)
  zs(-127.4, 30.6, 'walker');
  zs(-108.2, 41.3, 'runner');
  zs(-91.5, 63.2, 'shrieker');
  zs(-72.3, 52.5, 'walker');
  zs(-55.1, 41.3, 'runner');
  zs(-108.2, 73.9, 'walker');
  zs(-72.3, 30.6, 'runner');
  zs(-55.1, 73.9, 'shrieker');
  zs(-127.4, 63.2, 'walker');

  // Dia-gai & Sunroad
  zs(-48, 174, 'walker');
  zs(-108, 178, 'walker');
  zs(-70, 118, 'runner');
  zs(10, 174, 'walker');
  zs(-10, 238, 'runner');
  zs(44, 152, 'walker');
  zs(41, 238, 'runner');
  zs(39, 326, 'riot');
  zs(35, 382, 'walker');

  // Coppice / Loft / Shiken-dera / Hachimangu
  zs(-73, 256, 'walker');
  zs(-73, 300, 'runner');
  zs(30, 260, 'walker');
  zs(-118, 320, 'walker');
  zs(-32, 320, 'shrieker');
  zs(-148, 416, 'riot');
  zs(-148, 438, 'elite');
  zs(-84, 414, 'runner');
  zs(20, 414, 'walker');
  zs(-220, 430, 'runner');

  // West boundary (Koen-dori / PARCO / Tokyu / Nakamichi)
  zs(-174, 128, 'walker');
  zs(-176, 210, 'runner');
  zs(-248, 124, 'walker');
  zs(-280, 176, 'runner');
  zs(-322, 112, 'walker');
  zs(-322, 240, 'riot');
  zs(-250, 214, 'walker');
  zs(-255, 316, 'runner');

  // East boundary (Oodori / Yodobashi / Theater)
  zs(162, 62, 'walker');
  zs(162, 156, 'runner');
  zs(162, 244, 'riot');
  zs(162, 348, 'walker');
  zs(278, 96, 'runner');
  zs(278, 224, 'walker');
  zs(228, 180, 'runner');
  zs(230, 414, 'riot');

  // Inside enterable 1F interiors (tactical CQB ambushes!)
  zs(-104, 280, 'walker'); // coppice_a
  zs(-38, 294, 'runner'); // coppice_b
  zs(96, 324, 'riot'); // seiyu
  zs(74, 296, 'walker'); // seiyu
  zs(-280, 108, 'walker'); // rengakan
  zs(-228, 124, 'runner'); // parco (clear of escalator -220..-206)
  zs(-255, 280, 'elite'); // tokyu
  zs(-220, 265, 'runner'); // tokyu
  zs(212, 114, 'elite'); // yodobashi
  zs(246, 114, 'riot'); // yodobashi
  zs(229, 134, 'runner'); // yodobashi
  zs(-68, -6, 'walker'); // atre_west
  zs(74, -2, 'runner'); // atre_main
  zs(112, 2, 'walker'); // atre_main
  zs(78, -36, 'riot'); // kirarina
  zs(56, -42, 'walker'); // kirarina (clear of pillar at 56,-50)
  zs(-75, -172, 'riot'); // marui
  zs(-96, -210, 'walker'); // marui (clear of pillar at -96,-202)

  // South Exit, Park Road, Suehiro, Iseya, Minamicho
  zs(-118, -44, 'walker');
  zs(-164, -84, 'runner');
  zs(14, -118, 'walker');
  zs(162, -118, 'riot');
  zs(236, -48, 'walker');
  zs(210, -148, 'runner');
  zs(-196, -156, 'walker');
  zs(-152, -210, 'runner');
  zs(56, -138, 'walker');
  zs(-224, -242, 'runner');

  // Inokashira Park, Water Biology Annex, Bridges, Benzaiten Island & South Deck
  zs(-150, -346, 'walker');
  zs(-150, -420, 'runner');
  zs(-208, -398, 'shrieker');
  zs(-228, -416, 'elite');
  zs(-60, -270, 'walker');
  zs(-64, -326, 'runner');
  zs(-64, -468, 'walker');
  zs(74, -468, 'riot');

  // ---- 12 Extraction Candidates spanning N / W / E / S ----
  const extractionCandidates = [
    { x: mx(-146), y: my(428), name: '武蔵野八幡宮・大鳥居前' },
    { x: mx(36), y: my(396), name: 'サンロード北口・五日市街道' },
    { x: mx(-260), y: my(338), name: '東急百貨店北・大正通り' },
    { x: mx(228), y: my(426), name: '東町北・五日市街道東口' },
    { x: mx(-322), y: my(168), name: '中道通り西・レンガ館裏' },
    { x: mx(278), y: my(120), name: 'ヨドバシ裏通り（東口）' },
    { x: mx(256), y: my(-44), name: '末広通り東口' },
    { x: mx(-270), y: my(-140), name: 'いせや総本店前（公園通り）' },
    { x: mx(150), y: my(-226), name: '南町一丁目・京王高架脇' },
    { x: mx(-150), y: my(-394), name: '井の頭公園・七井橋中央' },
    { x: mx(-228), y: my(-368), name: '井の頭弁財天（弁天島）' },
    { x: mx(68), y: my(-468), name: '井の頭池・南岸ウッドデッキ' },
  ];

  // ---- Clean World Floor Labels ----
  const labels = [
    // Station & Rotary
    { text: '吉祥寺駅', x: mx(0), y: my(-4), color: 0xf8fafc, size: 18 },
    { text: '南北自由通路', x: mx(0), y: my(12), color: 0xcbd5e1, size: 12 },
    { text: '北口バスロータリー', x: mx(56), y: my(81), color: 0x6ee7b7, size: 15 },
    // Harmonica Yokocho 5 Named Alleys (staggered vertically to prevent collision!)
    { text: 'ハモニカ横丁', x: mx(-91.5), y: my(85), color: 0xfdba74, size: 15 },
    { text: '祥和会', x: mx(-127.4), y: my(73.9), color: 0xfde68a, size: 11 },
    { text: '仲見世', x: mx(-108.2), y: my(41.3), color: 0xfde68a, size: 11 },
    { text: '中央', x: mx(-91.5), y: my(52.5), color: 0xfde68a, size: 11 },
    { text: '朝日', x: mx(-72.3), y: my(63.2), color: 0xfde68a, size: 11 },
    { text: 'のれん', x: mx(-55.1), y: my(30.6), color: 0xfde68a, size: 11 },
    // Major Roads & Shopping Streets
    { text: '平和通り', x: mx(-2), y: my(95), color: 0xe2e8f0, size: 14 },
    { text: '元町通り', x: mx(-74), y: my(238), color: 0xcbd5e1, size: 13 },
    { text: '大正通り', x: mx(-120), y: my(316), color: 0xcbd5e1, size: 13 },
    { text: '昭和通り', x: mx(-260), y: my(214), color: 0xcbd5e1, size: 13 },
    { text: 'ダイヤ街中央ドーム', x: mx(-46), y: my(174), color: 0x7dd3fc, size: 13 },
    { text: 'サンロード商店街', x: mx(40), y: my(250), color: 0x6ee7b7, size: 14 },
    { text: '中道通り', x: mx(-270), y: my(178), color: 0xfef3c7, size: 14 },
    { text: '東急前通り（公園通り）', x: mx(-182), y: my(286), color: 0xfde68a, size: 15 },
    { text: 'ヨドバシ前通り（吉祥寺大通り）', x: mx(162), y: my(220), color: 0xfde68a, size: 15 },
    { text: '五日市街道', x: mx(112), y: my(itsukaichiN(112)), color: 0xe2e8f0, size: 16 },
    { text: '井の頭通り', x: mx(46), y: my(inokashiraN(46)), color: 0xfbbf24, size: 16 },
    { text: 'パークロード', x: mx(-76), y: my(-44), color: 0xe2e8f0, size: 13 },
    { text: '末広通り', x: mx(236), y: my(suehiroN(236)), color: 0x6ee7b7, size: 14 },
    { text: '七井橋通り', x: mx(-151), y: my(-212), color: 0xfdba74, size: 14 },
    // Precincts, Park & Bridges
    { text: 'GREENING広場', x: mx(-73), y: my(266), color: 0x86efac, size: 12 },
    { text: '武蔵野八幡宮', x: mx(-146), y: my(404), color: 0xfca5a5, size: 15 },
    { text: '水生物園（分園）', x: mx(-76), y: my(-270), color: 0x86efac, size: 13 },
    { text: 'ボート場桟橋', x: mx(-61), y: my(-348), color: 0xfef3c7, size: 13 },
    { text: '弁天西橋', x: mx(-281), y: my(-390), color: 0xfde68a, size: 12 },
    { text: '弁天東橋', x: mx(-182), y: my(-398), color: 0xfde68a, size: 12 },
    { text: '七井橋', x: mx(-149), y: my(-394), color: 0x86efac, size: 15 },
    { text: '南岸ウッドデッキ', x: mx(96), y: my(-468), color: 0xd6bfa2, size: 13 },
  ];

  return sanitizeMapSpawns({
    width: KICHIJOJI_WIDTH,
    height: KICHIJOJI_HEIGHT,
    playerSpawn: { x: mx(-4), y: my(34) },
    // left-edge anchor (MapRenderer centers text at x + w/2): center = mx(39.5 + 6.5) = mx(46.0), exact Sunroad entrance
    neonArch: { x: mx(39.5), y: my(107), w: 13 * M, h: 28, label: 'サンロード商店街' },
    raidConfig: {
      pixelsPerMeter: 14,
      explorationDurationSec: 300,
      extractionDurationSec: 150,
      extractionRadius: 240,
      minExtractionDist: 2400,
      midExtractionMaxDist: 6200,
      moveSpeedMultiplier: 1.28,
      zombieSpeedMultiplier: 1.22,
      lightRangeMultiplier: 1.22,
      personalHaloRadius: 215,
      bulletRangeMultiplier: 1.22,
      radarWindowWorld: 4200,
    },
    zones,
    obstacles,
    streetLights,
    crateSpawns,
    zombieSpawns,
    extractionCandidates,
    landmarks: infra.landmarks,
    // Intentionally NO AI backdrop wallpaper on Kichijoji — pure vector GIS cartography!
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
