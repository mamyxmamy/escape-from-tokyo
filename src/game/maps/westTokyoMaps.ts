import type {
  CrateSpawn,
  KabukichoMapData,
  MapLandmark,
  MapZone,
  StreetLight,
  ZombieSpawn,
} from '../KabukichoMap';
import {
  CORE_MAP_HEIGHT,
  CORE_MAP_WIDTH,
  addCrate,
  addZombie,
  createMapBuilder,
  makeDiagonalRoad,
  sanitizeMapSpawns,
} from './mapUtils';

// ============================================================================
// 1. 吉祥寺駅（Kichijoji Station）
//    Spawn: 北口ロータリー (2000, 1860) — facing North toward Sunroad / Dia-gai
//    Real layout: E-W JR Chuo/Keio Inokashira viaduct splits North commercial
//    arcade district (Harmonica Yokocho, Satou Menchi queue, Ozasa, Sunroad,
//    Coppice, Rengakan, Nakamichi-dori, Yodobashi) from South Park Road,
//    Iseya Souhonten, Nanaibashi Bridge over Inokashira Pond & Benzaiten.
// ============================================================================
export function buildKichijojiMap(): KabukichoMapData {
  const { obstacles, add } = createMapBuilder();

  // ---- EAST-WEST JR Chuo / Inokashira Rail Viaduct (y=2060..2270) ----
  // 3 wide underpasses:
  //   公園通りガード: x=920..1200 (280px)
  //   南北自由通路:   x=1840..2160 (320px)
  //   東口ガード:     x=2980..3260 (280px)
  add(48, 2060, 872, 210, 'rail_viaduct', true, 'JR中央線高架 西');
  add(1200, 2060, 640, 210, 'rail_viaduct', true, 'アトレ吉祥寺・高架');
  add(2160, 2060, 820, 210, 'rail_viaduct', true, 'JR中央線高架 東');
  add(3260, 2060, 692, 210, 'rail_viaduct', true, '京王井の頭線・東端');

  // ---- NORTH EXIT: Harmonica Yokocho, Dia-gai, Sunroad Arcade ----
  // Harmonica Yokocho (tight nostalgic izakaya cluster NW of rotary; alleys >=155px)
  add(1280, 1480, 180, 160, 'building', true, 'ハモニカ西');
  add(1620, 1480, 170, 160, 'building', true, 'ハモニカ中央');
  add(1280, 1140, 180, 170, 'building', true, 'ハモニカ北西');
  add(1620, 1140, 170, 170, 'building', true, '横丁北東');
  // Satou Menchi & Ozasa famous corner on Dia-gai east entry
  add(1810, 960, 170, 140, 'building', true, 'サトウ（丸メンチ）');
  add(1810, 1260, 150, 110, 'building', true, '小ざさ（羊羹角）');

  // Nakamichi-dori & Coppice / Rengakan (west side north)
  add(160, 1420, 420, 280, 'building', true, 'ユニクロ・中道西');
  add(760, 1340, 320, 310, 'red_brick', true, 'レンガ館モール');
  add(160, 840, 440, 330, 'building', true, '中道通り商店街');
  add(780, 760, 380, 340, 'building', true, 'コピス吉祥寺（旧伊勢丹）');

  // Sunroad Arcade flanking buildings (covered arcade spans x=2040..2360, y=320..1680)
  add(2360, 1380, 360, 320, 'building', true, 'サンロード入口東');
  add(2360, 880, 360, 320, 'building', true, 'サンロード中区');
  add(2360, 360, 360, 340, 'building', true, '西友跡・月窓寺脇');

  // West side of Sunroad (north of Dia-gai)
  add(1360, 360, 500, 330, 'building', true, '東急百貨店吉祥寺');
  add(220, 240, 880, 290, 'building', true, '五日市街道・北西街区');

  // East side: Yodobashi Kichijoji & back alleys
  add(2960, 1440, 520, 340, 'building', true, 'ヨドバシ吉祥寺');
  add(3640, 1360, 240, 420, 'building', true, '東町マンション群');
  add(2960, 860, 440, 340, 'building', true, 'ダイヤ街東・裏路地');
  add(3580, 760, 300, 380, 'building', true, '女子大通り東');
  add(2960, 240, 860, 320, 'building', true, '五日市街道・北東街区');

  // Rotary tactical cover (kept well clear of spawn 2000,1860 & underpass 1840..2160)
  add(1540, 1840, 168, 56, 'riot_van', true, '機動隊バス');
  add(2360, 1850, 128, 50, 'car', true);
  add(1790, 1690, 110, 22, 'barricade', false);
  add(2160, 1690, 110, 22, 'barricade', false);
  add(2140, 500, 122, 48, 'car', true);

  // ---- SOUTH EXIT: Park Road / Marui / Iseya Souhonten / Inokashira Pond ----
  // Park Road flanking blocks (Nanaibashi-dori leads south x=1330..1630 -> Nanaibashi Bridge)
  add(200, 2440, 620, 320, 'building', true, 'いせや総本店');
  add(1020, 2440, 280, 310, 'building', true, '七井橋通り西');
  add(1660, 2440, 560, 290, 'building', true, '丸井吉祥寺店');
  add(2420, 2440, 520, 300, 'building', true, 'ドンキ裏・末広通り');
  add(3140, 2440, 720, 300, 'building', true, '井の頭通り東');

  // Inokashira Pond split by Nanaibashi Bridge (x=1330..1630, 300px wide!)
  // East side also bridged via 東園木橋 (x=3120..3360, 240px wide!)
  add(80, 3120, 1250, 440, 'water', false, '井の頭池（西・スワンボート）');
  add(1630, 3120, 1490, 440, 'water', false, '井の頭池（東）');
  add(3360, 3120, 580, 440, 'water', false, '井の頭池（東端）');

  // Benzaiten island/peninsula shrine on far south bank
  add(940, 3690, 240, 160, 'shrine', true, '井の頭弁財天');
  add(2180, 3670, 460, 170, 'building', true, '野外ステージ跡');
  add(3060, 3700, 360, 150, 'building', true, '自然文化園口');
  add(1410, 2950, 122, 48, 'car', true);
  add(2480, 2920, 174, 62, 'riot_van', true);

  const zones: MapZone[] = [
    { id: 'rotary', name: '吉祥寺駅北口ロータリー', en: 'NORTH ROTARY', rect: { x: 1420, y: 1660, w: 1200, h: 400 }, tint: 0x1e2c30 },
    { id: 'harmonica', name: 'ハモニカ横丁・ダイヤ街', en: 'HARMONICA & DIA-GAI', rect: { x: 1180, y: 920, w: 840, h: 740 }, tint: 0x2b231d },
    { id: 'sunroad', name: 'サンロード商店街', en: 'SUNROAD ARCADE', rect: { x: 2020, y: 260, w: 720, h: 1420 }, tint: 0x192e2b },
    { id: 'nakamichi', name: '中道通り・コピス・レンガ館', en: 'NAKAMICHI / COPPICE', rect: { x: 48, y: 260, w: 1140, h: 1800 }, tint: 0x232931 },
    { id: 'yodobashi', name: 'ヨドバシ吉祥寺裏', en: 'YODOBASHI EAST', rect: { x: 2740, y: 260, w: 1212, h: 1800 }, tint: 0x212936 },
    { id: 'inokashira', name: '井の頭公園・七井橋・弁財天', en: 'INOKASHIRA PARK', rect: { x: 48, y: 2270, w: 3904, h: 1682 }, tint: 0x142b23 },
  ];

  const streetLights: StreetLight[] = [
    { x: 2000, y: 1850, radius: 310, color: 0x6ee7b7 },
    { x: 1520, y: 1400, radius: 260, color: 0xfdba74 },
    { x: 1860, y: 1160, radius: 260, color: 0xfde68a },
    { x: 2200, y: 1480, radius: 290, color: 0x34d399 },
    { x: 2200, y: 980, radius: 290, color: 0x6ee7b7 },
    { x: 2200, y: 500, radius: 290, color: 0x34d399 },
    { x: 1240, y: 1000, radius: 260, color: 0xfef3c7 },
    { x: 2820, y: 1320, radius: 270, color: 0x7dd3fc },
    { x: 1480, y: 2920, radius: 290, color: 0xfde68a },
    { x: 1480, y: 3340, radius: 300, color: 0x86efac },
    { x: 1060, y: 3630, radius: 270, color: 0xfca5a5 },
    { x: 3240, y: 3340, radius: 270, color: 0x6ee7b7 },
  ];

  const landmarks: MapLandmark[] = [
    { x: 1995, y: 1125, radius: 14, kind: 'queue_cones', label: '丸メンチ行列', color: 0xfbbf24 },
    { x: 1060, y: 3610, radius: 24, kind: 'torii', label: '弁財天鳥居', color: 0xdc2626 },
    { x: 1940, y: 1750, radius: 18, kind: 'statue', label: 'はな子像', color: 0x94a3b8 },
    { x: 2200, y: 1620, radius: 16, kind: 'clock_tower', label: 'サンロード時計', color: 0x6ee7b7 },
  ];

  const crateSpawns: CrateSpawn[] = [];
  // Rotary start crates
  addCrate(crateSpawns, 1780, 1920, 'wood');
  addCrate(crateSpawns, 2240, 1920, 'wood');
  // Harmonica & Dia-gai
  addCrate(crateSpawns, 1520, 1380, 'military', 'green');
  addCrate(crateSpawns, 1520, 1080, 'syringe');
  addCrate(crateSpawns, 1980, 1040, 'wood');
  // Sunroad Arcade
  addCrate(crateSpawns, 2200, 1460, 'wood');
  addCrate(crateSpawns, 2200, 1040, 'military', 'green');
  addCrate(crateSpawns, 2200, 620, 'military', 'blue');
  addCrate(crateSpawns, 2540, 130, 'syringe');
  // Nakamichi / Coppice / Rengakan
  addCrate(crateSpawns, 680, 1280, 'military', 'green');
  addCrate(crateSpawns, 680, 680, 'military', 'blue');
  addCrate(crateSpawns, 1220, 620, 'wood');
  // Yodobashi East
  addCrate(crateSpawns, 2840, 1600, 'wood');
  addCrate(crateSpawns, 3520, 1200, 'military', 'blue');
  addCrate(crateSpawns, 3440, 660, 'syringe');
  // South Park Road & Inokashira Pond / Benzaiten
  addCrate(crateSpawns, 920, 2600, 'wood');
  addCrate(crateSpawns, 1480, 2660, 'wood');
  addCrate(crateSpawns, 2320, 2820, 'military', 'green');
  addCrate(crateSpawns, 1480, 3360, 'syringe');
  addCrate(crateSpawns, 1060, 3890, 'military', 'purple');
  addCrate(crateSpawns, 1940, 3780, 'military', 'blue');
  addCrate(crateSpawns, 3240, 3760, 'military', 'purple');
  addCrate(crateSpawns, 3240, 2940, 'wood');

  const zombieSpawns: ZombieSpawn[] = [];
  // North Rotary & Underpasses
  addZombie(zombieSpawns, 1660, 1690, 'walker');
  addZombie(zombieSpawns, 2200, 1740, 'walker');
  addZombie(zombieSpawns, 2000, 2340, 'runner');
  // Harmonica Yokocho (tight ambush)
  addZombie(zombieSpawns, 1520, 1520, 'runner');
  addZombie(zombieSpawns, 1520, 1240, 'runner');
  addZombie(zombieSpawns, 1890, 1180, 'shrieker');
  addZombie(zombieSpawns, 1200, 1300, 'walker');
  // Sunroad Arcade
  addZombie(zombieSpawns, 2200, 1360, 'walker');
  addZombie(zombieSpawns, 2200, 900, 'runner');
  addZombie(zombieSpawns, 2200, 440, 'riot');
  // Nakamichi / Coppice / Rengakan
  addZombie(zombieSpawns, 680, 1520, 'walker');
  addZombie(zombieSpawns, 680, 980, 'riot');
  addZombie(zombieSpawns, 1240, 760, 'walker');
  addZombie(zombieSpawns, 1240, 340, 'shrieker');
  // Yodobashi East
  addZombie(zombieSpawns, 2860, 1460, 'walker');
  addZombie(zombieSpawns, 3200, 1320, 'runner');
  addZombie(zombieSpawns, 3480, 940, 'riot');
  // South Park & Inokashira Pond
  addZombie(zombieSpawns, 1480, 2820, 'walker');
  addZombie(zombieSpawns, 1480, 3280, 'runner');
  addZombie(zombieSpawns, 1320, 3720, 'elite');
  addZombie(zombieSpawns, 2080, 3680, 'walker');
  addZombie(zombieSpawns, 3240, 3360, 'runner');
  addZombie(zombieSpawns, 2600, 2940, 'riot');

  return sanitizeMapSpawns({
    width: CORE_MAP_WIDTH,
    height: CORE_MAP_HEIGHT,
    playerSpawn: { x: 2000, y: 1860 },
    neonArch: { x: 2040, y: 1680, w: 320, h: 28, label: 'サンロード商店街' },
    zones,
    obstacles,
    streetLights,
    crateSpawns,
    zombieSpawns,
    extractionCandidates: [
      { x: 2200, y: 200 }, // North end of Sunroad / Itsukaichi
      { x: 520, y: 660 }, // West Nakamichi / Coppice
      { x: 3560, y: 580 }, // East Yodobashi north
      { x: 1060, y: 3880 }, // Inokashira Benzaiten shore
      { x: 3240, y: 3780 }, // Inokashira east shore
    ],
    landmarks,
    visualTheme: {
      baseColor: 0x1e272e,
      archColor: 0x065f46,
      archGlowColor: 0x34d399,
      roads: [
        // Itsukaichi-kaido north rim
        { rect: { x: 48, y: 140, w: CORE_MAP_WIDTH - 96, h: 160 }, color: 0x2b3642, dashedAxis: 'h', dashColor: 0xe2e8f0 },
        // Sunroad Arcade floor
        { rect: { x: 2040, y: 300, w: 320, h: 1400 }, color: 0x293b39, dashedAxis: 'v', dashColor: 0x6ee7b7 },
        // Dia-gai East-West shopping spine
        { rect: { x: 1180, y: 1140, w: 860, h: 180 }, color: 0x2c383b },
        // Nakamichi-dori
        { rect: { x: 100, y: 1160, w: 1080, h: 160 }, color: 0x2c353d, dashedAxis: 'h', dashColor: 0xfde68a },
        // Park Road / Inokashira-dori south of viaduct
        { rect: { x: 48, y: 2270, w: CORE_MAP_WIDTH - 96, h: 170 }, color: 0x2a3540, dashedAxis: 'h', dashColor: 0xfbbf24 },
        // Nanaibashi-dori -> Nanaibashi Bridge
        { rect: { x: 1330, y: 2270, w: 300, h: 1420 }, color: 0x42382f },
        // East Park Wood Bridge
        { rect: { x: 3120, y: 2740, w: 240, h: 950 }, color: 0x42382f },
        // South shore promenade
        { rect: { x: 48, y: 3560, w: CORE_MAP_WIDTH - 96, h: 392 }, color: 0x1e352a },
      ],
      plazas: [
        { rect: { x: 1500, y: 1680, w: 1100, h: 380 }, color: 0x2b3e3d, gridColor: 0x6ee7b7, gridStep: 48 },
        { rect: { x: 1330, y: 3120, w: 300, h: 440 }, color: 0x634b35, gridColor: 0xd6bfa2, gridStep: 28 },
        { rect: { x: 3120, y: 3120, w: 240, h: 440 }, color: 0x5c4632, gridColor: 0xcab090, gridStep: 28 },
      ],
      crosswalks: [
        { x: 1860, y: 1680, count: 11 },
        { x: 1360, y: 2300, count: 9 },
        { x: 1870, y: 2300, count: 10 },
      ],
      arcades: [
        { rect: { x: 2040, y: 320, w: 320, h: 1360 }, roofColor: 0x34d399, ribColor: 0x6ee7b7, label: 'サンロード商店街アーケード' },
        { rect: { x: 1210, y: 1100, w: 800, h: 150 }, roofColor: 0x38bdf8, ribColor: 0x93c5fd, label: 'ダイヤ街アーケード' },
      ],
      labels: [
        { text: 'ハモニカ横丁', x: 1540, y: 1410, color: 0xfdba74, size: 15 },
        { text: 'サトウ（丸メンチ行列）', x: 1920, y: 1100, color: 0xfde68a, size: 13 },
        { text: '中道通り', x: 580, y: 1240, color: 0xfef3c7, size: 15 },
        { text: 'JR中央線 / 井の頭線 高架', x: 2560, y: 2165, color: 0xe2e8f0, size: 16 },
        { text: '七井橋（スワンボート池）', x: 1480, y: 3340, color: 0x86efac, size: 14 },
        { text: 'いせや総本店前', x: 520, y: 2820, color: 0xfca5a5, size: 13 },
        { text: '吉祥寺駅北口ロータリー', x: 2000, y: 1980, color: 0x6ee7b7, size: 14 },
      ],
    },
  });
}

// ============================================================================
// 2. 調布駅（Chofu Station）
//    Spawn: 西側「てつみち」鬼太郎ひろば (520, 2460) — moving East toward Trie,
//    PARCO, Hyakutengai, Old Koshu-kaido, Tenjin-dori (yokai statues) & Fuda Tenjinsha.
// ============================================================================
export function buildChofuMap(): KabukichoMapData {
  const { obstacles, add } = createMapBuilder();

  // ---- WEST->EAST: Former Keio underground rail corridor "Tetsumichi" (y=2280..2640) ----
  // Framed cleanly by Trie Keio C/B/A buildings on the north/east & municipal plaza south
  add(240, 2760, 560, 220, 'building', true, 'てつみち南・住宅街');
  add(1020, 2780, 480, 220, 'building', true, '駅前南西棟');

  // Trie Keio C (Cinéatus), B (Bic Camera), A (Station building)
  add(780, 1980, 420, 260, 'building', true, 'トリエC館（シアタス）');
  add(1420, 1980, 400, 260, 'building', true, 'トリエB館（ビックカメラ）');
  add(2040, 1980, 460, 260, 'building', true, 'トリエA館（調布駅ビル）');
  add(2760, 2000, 500, 240, 'building', true, '東口駐輪場棟');
  add(3460, 2020, 420, 240, 'building', true, '布田寄り商業棟');

  // South of station: Green Hall, City Hall / Tazukuri, Shinagawa-dori
  add(1700, 2760, 540, 260, 'building', true, '調布市グリーンホール');
  add(2480, 2760, 560, 260, 'building', true, '市役所・たづくり');
  add(3260, 2780, 560, 250, 'building', true, '品川通り東街区');
  add(280, 3260, 740, 280, 'building', true, '小島町マンション');
  add(1260, 3280, 620, 260, 'building', true, '文化会館南');
  add(2140, 3280, 620, 260, 'building', true, '南口病院跡');
  add(3000, 3280, 780, 260, 'building', true, '下石原方面');

  // North of Trie: Station Square -> PARCO, Seiyu, Retro Hyakutengai alleys
  add(1180, 1340, 380, 320, 'building', true, '調布PARCO');
  add(1800, 1340, 340, 320, 'building', true, '西友調布店');
  // Hyakutengai retro alley blocks (west)
  add(340, 1440, 220, 240, 'building', true, '調布百店街西');
  add(740, 1440, 220, 240, 'building', true, '調布百店街東');
  // East retail
  add(2420, 1340, 480, 300, 'building', true, '駅前東ビル');
  add(3140, 1340, 640, 300, 'building', true, '布田商業ブロック');

  // Old Koshu-kaido (y=1020..1240) -> Tenjin-dori (x=1960..2260, y=540..1020) -> R20 -> Fuda Tenjinsha
  add(220, 640, 740, 240, 'building', true, '旧甲州沿い西');
  add(1200, 640, 560, 260, 'building', true, '天神通り西店舗');
  add(2280, 640, 560, 260, 'building', true, '鬼太郎茶屋・東棟');
  add(3080, 640, 680, 240, 'building', true, 'R20沿い東');

  // Fuda Tenjinsha Shrine far north behind R20
  add(1860, 150, 300, 180, 'shrine', true, '布多天神社 本殿');
  add(640, 180, 520, 170, 'building', true, '調布ヶ丘西');
  add(2860, 180, 580, 170, 'building', true, '国領北街区');

  // Tactical vehicles & barricades
  add(1180, 2440, 168, 56, 'riot_van', true, '機動隊');
  add(2560, 2420, 128, 50, 'car', true);
  add(1980, 1740, 122, 48, 'car', true);
  add(1540, 1080, 170, 60, 'riot_van', true);
  add(2700, 1100, 122, 48, 'car', true);
  add(2280, 2420, 110, 22, 'barricade', false);
  add(1760, 880, 110, 22, 'barricade', false);

  const zones: MapZone[] = [
    { id: 'tetsumichi', name: 'てつみち・鬼太郎ひろば', en: 'TETSUMICHI TRACKWAY', rect: { x: 48, y: 2240, w: 3904, h: 520 }, tint: 0x202736 },
    { id: 'trie', name: 'トリエ京王・PARCO・西友', en: 'TRIE & CHOFU SQUARE', rect: { x: 1080, y: 1240, w: 1860, h: 1000 }, tint: 0x222938 },
    { id: 'hyakutengai', name: '調布百店街レトロ路地', en: 'HYAKUTENGAI ALLEY', rect: { x: 48, y: 1240, w: 1032, h: 1000 }, tint: 0x2b231f },
    { id: 'tenjin', name: '天神通り商店街（妖怪ロード）', en: 'TENJIN-DORI / YOKAI', rect: { x: 1080, y: 460, w: 1860, h: 780 }, tint: 0x241f35 },
    { id: 'fuda', name: '布多天神社・甲州街道', en: 'FUDA TENJINSHA', rect: { x: 48, y: 48, w: 3904, h: 412 }, tint: 0x2e1f22 },
    { id: 'south_civic', name: 'グリーンホール・たづくり', en: 'CIVIC PLAZA SOUTH', rect: { x: 48, y: 2760, w: 3904, h: 1192 }, tint: 0x1d292d },
  ];

  const streetLights: StreetLight[] = [
    { x: 520, y: 2460, radius: 310, color: 0x818cf8 },
    { x: 1040, y: 2460, radius: 260, color: 0xa5b4fc },
    { x: 1620, y: 2460, radius: 280, color: 0xc4b5fd },
    { x: 2260, y: 2460, radius: 300, color: 0xfde68a },
    { x: 2980, y: 2460, radius: 280, color: 0x93c5fd },
    { x: 1680, y: 1580, radius: 300, color: 0xbae6fd },
    { x: 640, y: 1540, radius: 270, color: 0xfdba74 },
    { x: 2020, y: 800, radius: 300, color: 0xf9a8d4 },
    { x: 2010, y: 430, radius: 320, color: 0xf87171 },
    { x: 2010, y: 240, radius: 290, color: 0xfde68a },
    { x: 2340, y: 3120, radius: 280, color: 0x6ee7b7 },
  ];

  // Catenary rail arches running East-West along underground Tetsumichi + yokai statues along Tenjin-dori + Fuda torii
  const landmarks: MapLandmark[] = [
    { x: 740, y: 2460, radius: 24, kind: 'catenary_arch', label: '旧架線柱 1', color: 0x94a3b8 },
    { x: 1320, y: 2460, radius: 24, kind: 'catenary_arch', label: '旧架線柱 2', color: 0x94a3b8 },
    { x: 1920, y: 2460, radius: 24, kind: 'catenary_arch', label: '旧架線柱 3', color: 0x94a3b8 },
    { x: 2740, y: 2460, radius: 24, kind: 'catenary_arch', label: '旧架線柱 4', color: 0x94a3b8 },
    { x: 3360, y: 2460, radius: 24, kind: 'catenary_arch', label: '旧架線柱 5', color: 0x94a3b8 },
    { x: 540, y: 2360, radius: 18, kind: 'statue', label: '鬼太郎像', color: 0x818cf8 },
    { x: 1920, y: 860, radius: 14, kind: 'statue', label: 'ねずみ男', color: 0xfbbf24 },
    { x: 2120, y: 740, radius: 14, kind: 'statue', label: 'ねこ娘', color: 0xf472b6 },
    { x: 2120, y: 600, radius: 14, kind: 'statue', label: '一反木綿', color: 0xe2e8f0 },
    { x: 2010, y: 400, radius: 26, kind: 'torii', label: '布多天神鳥居', color: 0xdc2626 },
  ];

  const crateSpawns: CrateSpawn[] = [];
  addCrate(crateSpawns, 680, 2560, 'wood');
  addCrate(crateSpawns, 980, 2340, 'wood');
  addCrate(crateSpawns, 1580, 2540, 'military', 'green');
  addCrate(crateSpawns, 2240, 2580, 'wood');
  addCrate(crateSpawns, 3120, 2400, 'military', 'blue');
  addCrate(crateSpawns, 3660, 2460, 'syringe');
  // Hyakutengai retro loot
  addCrate(crateSpawns, 650, 1560, 'military', 'green');
  addCrate(crateSpawns, 650, 1320, 'syringe');
  addCrate(crateSpawns, 1060, 1620, 'wood');
  // Trie / PARCO / Seiyu
  addCrate(crateSpawns, 1680, 1800, 'wood');
  addCrate(crateSpawns, 1680, 1480, 'military', 'green');
  addCrate(crateSpawns, 2280, 1660, 'military', 'blue');
  addCrate(crateSpawns, 2980, 1560, 'wood');
  // Tenjin-dori & Fuda Tenjinsha
  addCrate(crateSpawns, 2020, 960, 'wood');
  addCrate(crateSpawns, 2020, 720, 'military', 'blue');
  addCrate(crateSpawns, 1660, 240, 'syringe');
  addCrate(crateSpawns, 2010, 380, 'military', 'purple');
  addCrate(crateSpawns, 2340, 240, 'military', 'gold');
  // Civic South
  addCrate(crateSpawns, 1600, 3120, 'wood');
  addCrate(crateSpawns, 2340, 3120, 'military', 'green');
  addCrate(crateSpawns, 3120, 3140, 'syringe');
  addCrate(crateSpawns, 1140, 3720, 'military', 'blue');

  const zombieSpawns: ZombieSpawn[] = [];
  addZombie(zombieSpawns, 980, 2480, 'walker');
  addZombie(zombieSpawns, 1560, 2460, 'walker');
  addZombie(zombieSpawns, 2100, 2460, 'runner');
  addZombie(zombieSpawns, 2860, 2500, 'walker');
  addZombie(zombieSpawns, 3440, 2460, 'runner');
  addZombie(zombieSpawns, 650, 1620, 'runner');
  addZombie(zombieSpawns, 650, 1360, 'shrieker');
  addZombie(zombieSpawns, 1680, 1740, 'walker');
  addZombie(zombieSpawns, 1680, 1360, 'riot');
  addZombie(zombieSpawns, 2280, 1560, 'walker');
  addZombie(zombieSpawns, 2960, 1460, 'runner');
  addZombie(zombieSpawns, 2020, 920, 'walker');
  addZombie(zombieSpawns, 2020, 680, 'runner');
  addZombie(zombieSpawns, 2010, 500, 'shrieker');
  addZombie(zombieSpawns, 2240, 240, 'elite');
  addZombie(zombieSpawns, 1580, 2960, 'walker');
  addZombie(zombieSpawns, 2340, 2960, 'riot');
  addZombie(zombieSpawns, 1140, 3560, 'walker');
  addZombie(zombieSpawns, 2880, 3560, 'runner');
  addZombie(zombieSpawns, 3560, 1120, 'walker');
  addZombie(zombieSpawns, 680, 1080, 'walker');

  return sanitizeMapSpawns({
    width: CORE_MAP_WIDTH,
    height: CORE_MAP_HEIGHT,
    playerSpawn: { x: 520, y: 2460 },
    neonArch: { x: 1780, y: 980, w: 460, h: 28, label: '天神通り商店街（妖怪ロード）' },
    zones,
    obstacles,
    streetLights,
    crateSpawns,
    zombieSpawns,
    extractionCandidates: [
      { x: 2010, y: 370 }, // Fuda Tenjinsha courtyard
      { x: 3720, y: 2460 }, // East Tetsumichi
      { x: 3680, y: 1120 }, // East Old Koshu-kaido
      { x: 1140, y: 3720 }, // South Civic / Shinagawa-dori
      { x: 380, y: 1080 }, // West Old Koshu-kaido
    ],
    landmarks,
    visualTheme: {
      baseColor: 0x1c212c,
      archColor: 0x4c1d95,
      archGlowColor: 0xa78bfa,
      roads: [
        // Tetsumichi underground Keio trackway park (E-W spine!)
        { rect: { x: 48, y: 2260, w: CORE_MAP_WIDTH - 96, h: 380 }, color: 0x2a3142, dashedAxis: 'h', dashColor: 0x818cf8 },
        // Old Koshu-kaido
        { rect: { x: 48, y: 1020, w: CORE_MAP_WIDTH - 96, h: 220 }, color: 0x2c3340, dashedAxis: 'h', dashColor: 0xfde68a },
        // R20 Koshu-kaido north
        { rect: { x: 48, y: 370, w: CORE_MAP_WIDTH - 96, h: 170 }, color: 0x29303d, dashedAxis: 'h', dashColor: 0xe2e8f0 },
        // Tenjin-dori vertical yokai road
        { rect: { x: 1780, y: 330, w: 480, h: 700 }, color: 0x33273d, dashedAxis: 'v', dashColor: 0xc084fc },
        // Station North Avenue between Trie C/B/A & PARCO/Seiyu
        { rect: { x: 1580, y: 1240, w: 200, h: 1020 }, color: 0x2e3746 },
        { rect: { x: 2160, y: 1240, w: 240, h: 740 }, color: 0x2e3746 },
        // Shinagawa-dori south
        { rect: { x: 48, y: 3040, w: CORE_MAP_WIDTH - 96, h: 220 }, color: 0x27313c, dashedAxis: 'h', dashColor: 0x94a3b8 },
      ],
      plazas: [
        { rect: { x: 220, y: 2290, w: 500, h: 320 }, color: 0x2f2b4a, gridColor: 0xa5b4fc, gridStep: 42 },
        { rect: { x: 1120, y: 1680, w: 1460, h: 280 }, color: 0x2c384a, gridColor: 0x7dd3fc, gridStep: 48 },
        { rect: { x: 1720, y: 120, w: 580, h: 250 }, color: 0x3d2224, gridColor: 0xfca5a5, gridStep: 44 },
      ],
      crosswalks: [
        { x: 1840, y: 1040, count: 13 },
        { x: 1200, y: 1040, count: 10 },
        { x: 1580, y: 2280, count: 9, vertical: true },
      ],
      arcades: [
        { rect: { x: 580, y: 1360, w: 140, h: 420 }, roofColor: 0xf59e0b, ribColor: 0xfde68a, label: '調布百店街' },
      ],
      labels: [
        { text: '鬼太郎ひろば（てつみち）', x: 490, y: 2575, color: 0xa5b4fc, size: 15 },
        { text: '旧甲州街道', x: 760, y: 1130, color: 0xfde68a, size: 15 },
        { text: '国道20号 甲州街道', x: 980, y: 455, color: 0xcbd5e1, size: 14 },
        { text: '天神通り（妖怪像・鬼太郎茶屋）', x: 2020, y: 780, color: 0xe9d5ff, size: 14 },
        { text: '品川通り', x: 1020, y: 3150, color: 0x94a3b8, size: 14 },
        { text: '調布駅トリエ広場', x: 1840, y: 1810, color: 0xbae6fd, size: 15 },
      ],
    },
  });
}

// ============================================================================
// 3. 八王子駅（Hachioji Station）
//    Spawn: 南口サザンスカイタワー前 (2000, 3620) — cross Mulberry Bridge over the
//    massive JR Chuo/Yokohama/Hachiko rail yard to the North Exit radial fan:
//    West U-Road (NW diagonal), Center Kuwana-miki-dori / Octore, East I-Road
//    (NE diagonal -> offset Keio-Hachioji Station).
// ============================================================================
export function buildHachiojiMap(): KabukichoMapData {
  const { obstacles, add } = createMapBuilder();

  // ---- SOUTH EXIT: Southern Sky Tower & Rotary ----
  add(1220, 3440, 440, 300, 'building', true, 'サザンスカイタワー八王子');
  add(2360, 3460, 420, 280, 'building', true, '南口とちの木デッキ');
  add(220, 3260, 740, 480, 'building', true, '子安町南西街区');
  add(3040, 3260, 740, 480, 'building', true, '南新町・東急方面');

  // ---- MASSIVE JR Chuo / Yokohama / Hachiko Rail Yard (y=2540..2940) ----
  // Crossed by 3 passages:
  //   子安アンダーパス: x=760..1040 (280px)
  //   マルベリーブリッジ: x=1820..2180 (360px wide covered overpass!)
  //   旭町東ガード:     x=2980..3260 (280px)
  add(48, 2540, 712, 400, 'rail_viaduct', true, '八王子貨物ヤード（西）');
  add(1040, 2540, 780, 400, 'rail_viaduct', true, 'JR中央線・横浜線ホーム');
  add(2180, 2540, 800, 400, 'rail_viaduct', true, 'JR八高線・セレオ八王子');
  add(3260, 2540, 692, 400, 'rail_viaduct', true, 'JR本線ヤード（東）');

  // ---- NORTH EXIT: Radial fan blocks (kept cleanly outside diagonal fan roads!) ----
  // West: Misakicho entertainment district
  add(140, 1780, 380, 460, 'building', true, '三崎町（西）');
  add(640, 1860, 360, 360, 'building', true, '三崎町・飲み屋街');

  // Wedge between West U-Road (diagonal 1760,2100 -> 420,380) and Center Kuwana-miki (x=1830..2170)
  add(1300, 1080, 360, 360, 'building', true, 'くまざわ書店・ドンキ脇');
  add(1180, 480, 440, 340, 'building', true, '中町黒塀通り');

  // Wedge far west of U-Road
  add(140, 960, 380, 420, 'building', true, '西町・ユーロード西');
  add(160, 260, 320, 320, 'building', true, '八幡町・甲州街道');

  // North Exit Center landmark: Octore (former Tokyu Square)
  add(1760, 1680, 140, 200, 'building', true, '北口デッキ西');
  add(2100, 1680, 140, 200, 'building', true, '八王子オクトーレ');
  add(1760, 260, 480, 220, 'building', true, '横山町・国道20号');

  // Wedge between Center Kuwana-miki and East I-Road (diagonal 2240,2100 -> 3520,580)
  add(2340, 1080, 340, 360, 'building', true, '東町・アイロード西');
  add(2380, 480, 420, 340, 'building', true, '旭町北棟');

  // Far East: Keio-Hachioji Station (~400m NE of JR!)
  add(3360, 1780, 480, 340, 'building', true, '明神町南');
  add(3380, 260, 500, 240, 'building', true, '京王八王子駅ビル');
  add(3460, 1140, 400, 320, 'building', true, '京王プラザ脇');

  // Tactical cover in South Rotary, North Exit Plaza, & R20
  add(1860, 3240, 174, 62, 'riot_van', true, '機動隊');
  add(2140, 2220, 128, 50, 'car', true);
  add(1860, 2020, 110, 22, 'barricade', false);
  add(1940, 1080, 122, 48, 'car', true);
  add(1940, 680, 174, 62, 'riot_van', true);
  add(880, 2120, 122, 48, 'car', true);

  const zones: MapZone[] = [
    { id: 'south_gate', name: '南口・サザンスカイタワー前', en: 'SOUTH SKY TOWER', rect: { x: 48, y: 2940, w: 3904, h: 1012 }, tint: 0x26211c },
    { id: 'yard', name: 'JR貨物ヤード・マルベリーブリッジ', en: 'MULBERRY & RAIL YARD', rect: { x: 48, y: 2420, w: 3904, h: 520 }, tint: 0x24262f },
    { id: 'u_road', name: '西放射線ユーロード（斜向）', en: 'WEST U-ROAD', rect: { x: 48, y: 120, w: 1700, h: 2300 }, tint: 0x2e2318 },
    { id: 'center_fan', name: '桑並木通り・オクトーレ', en: 'KUWANAMIKI / OCTORE', rect: { x: 1748, y: 120, w: 540, h: 2300 }, tint: 0x272830 },
    { id: 'i_road', name: '東放射線アイロード・京王八王子', en: 'EAST I-ROAD / KEIO', rect: { x: 2288, y: 120, w: 1664, h: 2300 }, tint: 0x2c241d },
  ];

  const streetLights: StreetLight[] = [
    { x: 2000, y: 3600, radius: 310, color: 0xfde68a },
    { x: 2000, y: 2740, radius: 320, color: 0xfbbf24 },
    { x: 2000, y: 2240, radius: 330, color: 0xfdba74 },
    { x: 1380, y: 1680, radius: 280, color: 0xf59e0b },
    { x: 900, y: 1020, radius: 290, color: 0xfdba74 },
    { x: 2000, y: 1260, radius: 280, color: 0xfef3c7 },
    { x: 2660, y: 1640, radius: 280, color: 0x93c5fd },
    { x: 3140, y: 1060, radius: 290, color: 0x60a5fa },
    { x: 3560, y: 580, radius: 300, color: 0x38bdf8 },
    { x: 900, y: 2740, radius: 260, color: 0xfca5a5 },
  ];

  const landmarks: MapLandmark[] = [
    { x: 2000, y: 2310, radius: 22, kind: 'statue', label: '桑都モニュメント', color: 0xfbbf24 },
    { x: 1860, y: 2050, radius: 14, kind: 'queue_cones', label: '八王子ラーメン列', color: 0xf97316 },
    { x: 3340, y: 560, radius: 16, kind: 'clock_tower', label: '京王八王子時計', color: 0x38bdf8 },
    { x: 1000, y: 1520, radius: 20, kind: 'torii', label: '子安・八幡入口', color: 0xdc2626 },
  ];

  const crateSpawns: CrateSpawn[] = [];
  addCrate(crateSpawns, 1800, 3480, 'wood');
  addCrate(crateSpawns, 2220, 3480, 'wood');
  addCrate(crateSpawns, 900, 3020, 'military', 'green');
  addCrate(crateSpawns, 3120, 3020, 'military', 'green');
  addCrate(crateSpawns, 2000, 2740, 'syringe');
  // Misakicho & U-Road NW diagonal
  addCrate(crateSpawns, 580, 1740, 'wood');
  addCrate(crateSpawns, 1080, 1520, 'military', 'green');
  addCrate(crateSpawns, 780, 1020, 'military', 'blue');
  addCrate(crateSpawns, 560, 480, 'military', 'purple');
  addCrate(crateSpawns, 1000, 740, 'syringe');
  // Center Kuwana-miki
  addCrate(crateSpawns, 2000, 1540, 'wood');
  addCrate(crateSpawns, 2000, 920, 'military', 'blue');
  addCrate(crateSpawns, 2000, 560, 'military', 'purple');
  // East I-Road & Keio-Hachioji
  addCrate(crateSpawns, 2760, 1720, 'wood');
  addCrate(crateSpawns, 3040, 1180, 'military', 'blue');
  addCrate(crateSpawns, 3260, 720, 'syringe');
  addCrate(crateSpawns, 3660, 760, 'military', 'gold');
  addCrate(crateSpawns, 3120, 2140, 'wood');
  // West freight yard north approach
  addCrate(crateSpawns, 560, 2320, 'military', 'blue');
  addCrate(crateSpawns, 1260, 2260, 'wood');
  addCrate(crateSpawns, 1680, 700, 'military', 'green');
  addCrate(crateSpawns, 2860, 280, 'military', 'purple');

  const zombieSpawns: ZombieSpawn[] = [];
  addZombie(zombieSpawns, 1800, 3180, 'walker');
  addZombie(zombieSpawns, 2240, 3180, 'walker');
  addZombie(zombieSpawns, 900, 2740, 'riot');
  addZombie(zombieSpawns, 2000, 2600, 'runner');
  addZombie(zombieSpawns, 3120, 2740, 'walker');
  // U-Road diagonal wave
  addZombie(zombieSpawns, 1340, 1720, 'walker');
  addZombie(zombieSpawns, 1020, 1320, 'runner');
  addZombie(zombieSpawns, 740, 900, 'riot');
  addZombie(zombieSpawns, 620, 560, 'elite');
  addZombie(zombieSpawns, 560, 1980, 'shrieker');
  // Center Kuwana-miki
  addZombie(zombieSpawns, 2000, 1840, 'walker');
  addZombie(zombieSpawns, 2000, 1340, 'runner');
  addZombie(zombieSpawns, 2000, 820, 'riot');
  addZombie(zombieSpawns, 2000, 520, 'walker');
  // I-Road & Keio-Hachioji
  addZombie(zombieSpawns, 2660, 1660, 'walker');
  addZombie(zombieSpawns, 2940, 1300, 'runner');
  addZombie(zombieSpawns, 3260, 880, 'shrieker');
  addZombie(zombieSpawns, 3540, 620, 'elite');
  addZombie(zombieSpawns, 2860, 2100, 'walker');
  addZombie(zombieSpawns, 1460, 720, 'walker');
  addZombie(zombieSpawns, 2560, 700, 'runner');

  return sanitizeMapSpawns({
    width: CORE_MAP_WIDTH,
    height: CORE_MAP_HEIGHT,
    playerSpawn: { x: 2000, y: 3620 },
    neonArch: { x: 1120, y: 1580, w: 340, h: 28, label: '西放射線ユーロード' },
    zones,
    obstacles,
    streetLights,
    crateSpawns,
    zombieSpawns,
    extractionCandidates: [
      { x: 560, y: 340 }, // NW U-Road end / R20
      { x: 2000, y: 580 }, // North R20 Center
      { x: 3660, y: 740 }, // Keio-Hachioji Station Plaza
      { x: 320, y: 2380 }, // Freight yard west
      { x: 3680, y: 3060 }, // South-East yard edge
    ],
    landmarks,
    visualTheme: {
      baseColor: 0x1e1d1c,
      archColor: 0x92400e,
      archGlowColor: 0xfbbf24,
      roads: [
        // South Rotary
        { rect: { x: 960, y: 3040, w: 2080, h: 720 }, color: 0x2d2925, dashedAxis: 'h', dashColor: 0xfde68a },
        // Underpass roads across rail yard
        { rect: { x: 760, y: 2420, w: 280, h: 660 }, color: 0x2a2d36 },
        { rect: { x: 2980, y: 2420, w: 280, h: 660 }, color: 0x2a2d36 },
        // Center Kuwana-miki avenue
        { rect: { x: 1890, y: 480, w: 220, h: 1940 }, color: 0x332e29, dashedAxis: 'v', dashColor: 0xfbbf24 },
        // North R20 Koshu-kaido
        { rect: { x: 48, y: 500, w: CORE_MAP_WIDTH - 96, h: 180 }, color: 0x2b2929, dashedAxis: 'h', dashColor: 0xe2e8f0 },
        // Cross alley along north edge of rail yard
        { rect: { x: 48, y: 2240, w: CORE_MAP_WIDTH - 96, h: 280 }, color: 0x2d2b2a },
        // Keio-Hachioji front plaza
        { rect: { x: 3240, y: 500, w: 580, h: 580 }, color: 0x2b3442 },
      ],
      // Iconic Hachioji radial fan avenues!
      polyRoads: [
        makeDiagonalRoad(1760, 2240, 480, 480, 260, 0x382d23, 0xfbbf24), // 西放射線ユーロード (NW)
        makeDiagonalRoad(2240, 2240, 3480, 620, 250, 0x2d323e, 0x60a5fa), // 東放射線アイロード (NE)
      ],
      plazas: [
        { rect: { x: 1620, y: 1920, w: 760, h: 480 }, color: 0x3b3128, gridColor: 0xfbbf24, gridStep: 46 },
        { rect: { x: 1680, y: 3100, w: 640, h: 640 }, color: 0x36312d, gridColor: 0xfde68a, gridStep: 54 },
      ],
      crosswalks: [
        { x: 1840, y: 1880, count: 12 },
        { x: 1860, y: 3060, count: 11 },
      ],
      lineCrosswalks: [
        { x1: 1460, y1: 1980, x2: 1660, y2: 1840, width: 42 },
        { x1: 2340, y1: 1840, x2: 2540, y2: 1980, width: 42 },
      ],
      arcades: [
        { rect: { x: 1820, y: 2420, w: 360, h: 620 }, roofColor: 0xfbbf24, ribColor: 0xfde68a, label: 'マルベリーブリッジ' },
      ],
      labels: [
        { text: 'サザンスカイタワー南口', x: 2000, y: 3780, color: 0xfde68a, size: 15 },
        { text: 'JR中央・横浜・八高線 貨物ヤード', x: 1430, y: 2740, color: 0xe2e8f0, size: 15 },
        { text: '西放射線ユーロード（斜向）', x: 980, y: 1300, color: 0xfdba74, size: 16 },
        { text: '東放射線アイロード → 京王八王子', x: 2880, y: 1360, color: 0x93c5fd, size: 15 },
        { text: '三崎町', x: 560, y: 2040, color: 0xfca5a5, size: 14 },
        { text: '京王八王子駅（徒歩400m離れ）', x: 3500, y: 800, color: 0x7dd3fc, size: 14 },
        { text: '桑並木通り', x: 2000, y: 1200, color: 0xfef3c7, size: 14 },
      ],
    },
  });
}
