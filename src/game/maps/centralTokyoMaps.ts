import { WORLD_HEIGHT, WORLD_WIDTH } from '../../shared/constants';
import type {
  CrateSpawn,
  KabukichoMapData,
  MapLandmark,
  MapZone,
  StreetLight,
  ZombieSpawn,
} from '../KabukichoMap';
import {
  addCrate,
  addZombie,
  createMapBuilder,
  makeDiagonalRoad,
  sanitizeMapSpawns,
} from './mapUtils';

// ============================================================================
// 4. 渋谷駅（Shibuya Station）
//    Spawn: 東側「宮益坂上」(3640, 1980) — descend past Hikarie through JR viaduct
//    to iconic X-diagonal 5-way Scramble Crossing, Hachiko, QFRONT, cylindrical
//    SHIBUYA 109 splitting Dogenzaka (WSW) & Bunkamura-dori (WNW), Center-gai
//    (NW) & Spain-zaka -> PARCO, Nonbei Yokocho, MIYASHITA PARK, Moyai statue.
// ============================================================================
export function buildShibuyaMap(): KabukichoMapData {
  const { obstacles, add } = createMapBuilder();

  // ---- NORTH-SOUTH JR Yamanote / Saikyo / Shonan-Shinjuku Viaduct (x=2320..2540) ----
  // 3 wide E-W underpasses:
  //   のんべい北ガード: y=1120..1420 (300px)
  //   宮益坂下ガード:   y=1840..2160 (320px)
  //   R246ガード:       y=2760..3080 (320px)
  add(2320, 48, 220, 1072, 'rail_viaduct', true, 'JR山手線高架（北）');
  add(2320, 1420, 220, 420, 'rail_viaduct', true, 'JR渋谷駅ホーム');
  add(2320, 2160, 220, 600, 'rail_viaduct', true, 'JR渋谷駅南・埼京線');
  add(2320, 3080, 220, 872, 'rail_viaduct', true, 'JR山手線高架（南）');

  // ---- EAST OF TRACKS: Hikarie, Miyamasuzaka, MIYASHITA PARK, Shibuya Stream ----
  add(2860, 1520, 560, 260, 'building', true, '渋谷ヒカリエ');
  add(2840, 2220, 500, 360, 'building', true, 'スクランブルスクエア東');
  add(2780, 3220, 540, 360, 'building', true, '渋谷ストリーム');
  add(3500, 3240, 380, 380, 'building', true, '並木橋東棟');
  add(2720, 560, 440, 500, 'building', true, 'MIYASHITA PARK');
  add(3360, 580, 500, 460, 'building', true, '美竹公園・明治通り東');
  add(3460, 1480, 420, 280, 'building', true, '宮益坂北側ビル');
  add(3500, 2260, 380, 340, 'building', true, '渋谷警察署・南棟');

  // ---- NW OF TRACKS: Nonbei Yokocho tight bars & Koen-dori / PARCO ----
  // Nonbei Yokocho (tight nostalgic bar alley right beside JR viaduct x=2040..2260)
  add(1980, 1420, 150, 140, 'building', true, 'のんべい南');
  add(1980, 1660, 150, 140, 'building', true, 'のんべい角');
  add(1760, 1080, 360, 200, 'building', true, '神南一丁目');

  // QFRONT wedge north of Scramble Crossing & Magnet (east edge of Center-gai)
  add(1660, 1480, 150, 200, 'building', true, 'QFRONT（大画面）');
  // Shibuya PARCO & Koen-dori NW
  add(840, 300, 440, 320, 'building', true, '渋谷PARCO');
  add(1480, 320, 420, 300, 'building', true, '公園通り・MODI');

  // ---- WEST: ICONIC CYLINDRICAL SHIBUYA 109 (splits Dogenzaka & Bunkamura-dori!) ----
  add(1090, 1930, 190, 190, 'cylinder_tower', true, 'SHIBUYA 109');

  // Blocks framing diagonal Dogenzaka (WSW), Bunkamura-dori (WNW), Center-gai (NW)
  add(180, 1580, 280, 220, 'building', true, '東急本店跡・松濤');
  add(320, 740, 360, 340, 'building', true, '宇田川町北');
  add(200, 2500, 500, 320, 'building', true, '道玄坂上・円山町');
  add(840, 2500, 340, 280, 'building', true, '百軒店（名曲喫茶）');
  add(180, 1900, 320, 260, 'building', true, '道玄坂下・三角棟');

  // ---- SOUTH-WEST: Mark City, Fukuras, Moyai Statue & R246 ----
  add(1440, 2400, 500, 260, 'building', true, 'マークシティ南');
  add(1460, 3160, 560, 340, 'building', true, '渋谷フクラス');
  add(300, 3220, 620, 380, 'building', true, '桜丘サクラステージ');
  add(1080, 3240, 240, 320, 'building', true, 'セルリアンタワー方面');

  // Tactical vehicles & barricades (kept out of Scramble center & Miyamasuzaka spawn)
  add(3220, 1980, 128, 50, 'car', true);
  add(2660, 1960, 168, 56, 'riot_van', true, '機動隊');
  add(1980, 2240, 110, 22, 'barricade', false);
  add(1740, 1960, 110, 22, 'barricade', false);
  add(1740, 2900, 174, 62, 'riot_van', true);
  add(780, 1680, 122, 48, 'car', true);

  const zones: MapZone[] = [
    { id: 'miyamasuzaka', name: '宮益坂・渋谷ヒカリエ', en: 'MIYAMASUZAKA / HIKARIE', rect: { x: 2540, y: 1200, w: 1412, h: 1600 }, tint: 0x241d2c },
    { id: 'scramble', name: 'スクランブル交差点・ハチ公前', en: 'SCRAMBLE CROSSING', rect: { x: 1320, y: 1520, w: 1000, h: 900 }, tint: 0x2d1a2c },
    { id: 'center_gai', name: 'センター街・スペイン坂・PARCO', en: 'CENTER-GAI / PARCO', rect: { x: 48, y: 48, w: 2272, h: 1472 }, tint: 0x2b1b2b },
    { id: 'dogenzaka', name: '109分岐・道玄坂・百軒店', en: '109 / DOGENZAKA', rect: { x: 48, y: 1520, w: 1272, h: 1400 }, tint: 0x2c1d24 },
    { id: 'nonbei', name: 'のんべい横丁・MIYASHITA', en: 'NONBEI / MIYASHITA', rect: { x: 1940, y: 48, w: 2012, h: 1152 }, tint: 0x20282e },
    { id: 'south_r246', name: 'R246・モヤイ像・桜丘', en: 'R246 / MOYAI / SAKURAGAOKA', rect: { x: 48, y: 2920, w: 3904, h: 1032 }, tint: 0x1f222d },
  ];

  const streetLights: StreetLight[] = [
    { x: 3580, y: 1980, radius: 310, color: 0xf472b6 },
    { x: 2800, y: 2000, radius: 320, color: 0xe879f9 },
    { x: 1860, y: 2000, radius: 420, color: 0x38bdf8 },
    { x: 1960, y: 2140, radius: 290, color: 0xfbbf24 },
    { x: 1180, y: 2020, radius: 360, color: 0xf43f5e },
    { x: 1380, y: 1280, radius: 300, color: 0xf472b6 },
    { x: 1060, y: 780, radius: 300, color: 0x818cf8 },
    { x: 2120, y: 1620, radius: 260, color: 0xfdba74 },
    { x: 2880, y: 1180, radius: 290, color: 0x34d399 },
    { x: 2120, y: 2740, radius: 290, color: 0x94a3b8 },
    { x: 560, y: 2240, radius: 290, color: 0xfb7185 },
  ];

  const landmarks: MapLandmark[] = [
    { x: 2120, y: 2090, radius: 22, kind: 'statue', label: '忠犬ハチ公像', color: 0xfde68a },
    { x: 2180, y: 2980, radius: 20, kind: 'statue', label: 'モヤイ像', color: 0x94a3b8 },
    { x: 1730, y: 1785, radius: 14, kind: 'queue_cones', label: 'ハチ公待ち列', color: 0xf43f5e },
    { x: 1185, y: 2025, radius: 14, kind: 'clock_tower', label: '109サイン', color: 0xf43f5e },
  ];

  const crateSpawns: CrateSpawn[] = [];
  addCrate(crateSpawns, 3380, 1980, 'wood');
  addCrate(crateSpawns, 2980, 2000, 'wood');
  addCrate(crateSpawns, 2680, 1860, 'syringe');
  // Scramble / Hachiko / 109
  addCrate(crateSpawns, 1980, 1820, 'military', 'green');
  addCrate(crateSpawns, 1460, 2180, 'wood');
  addCrate(crateSpawns, 1340, 1960, 'military', 'blue');
  // Center-gai / Spain-zaka / PARCO
  addCrate(crateSpawns, 1460, 1380, 'military', 'green');
  addCrate(crateSpawns, 1240, 980, 'syringe');
  addCrate(crateSpawns, 1080, 740, 'military', 'purple');
  addCrate(crateSpawns, 1360, 420, 'military', 'blue');
  // Dogenzaka / Hyakkendana
  addCrate(crateSpawns, 780, 2320, 'military', 'green');
  addCrate(crateSpawns, 560, 2140, 'military', 'blue');
  addCrate(crateSpawns, 860, 1520, 'wood');
  addCrate(crateSpawns, 360, 1200, 'military', 'purple');
  // Nonbei Yokocho & MIYASHITA PARK
  addCrate(crateSpawns, 2220, 1580, 'military', 'blue');
  addCrate(crateSpawns, 2220, 1340, 'syringe');
  addCrate(crateSpawns, 2960, 1220, 'military', 'purple');
  addCrate(crateSpawns, 3440, 1180, 'wood');
  // South R246 / Fukuras / Stream
  addCrate(crateSpawns, 2080, 2860, 'wood');
  addCrate(crateSpawns, 2640, 3140, 'military', 'blue');
  addCrate(crateSpawns, 1280, 3040, 'military', 'gold');
  addCrate(crateSpawns, 680, 3060, 'syringe');
  addCrate(crateSpawns, 3560, 2980, 'military', 'green');

  const zombieSpawns: ZombieSpawn[] = [];
  addZombie(zombieSpawns, 3180, 1980, 'walker');
  addZombie(zombieSpawns, 2740, 2020, 'runner');
  // Scramble arena (iconic chaotic horde!)
  addZombie(zombieSpawns, 1840, 1980, 'runner');
  addZombie(zombieSpawns, 1960, 2080, 'walker');
  addZombie(zombieSpawns, 1740, 2120, 'walker');
  addZombie(zombieSpawns, 1520, 1960, 'riot');
  addZombie(zombieSpawns, 1360, 2060, 'shrieker');
  // Center-gai / PARCO
  addZombie(zombieSpawns, 1460, 1300, 'runner');
  addZombie(zombieSpawns, 1260, 960, 'runner');
  addZombie(zombieSpawns, 1080, 680, 'elite');
  addZombie(zombieSpawns, 1680, 820, 'walker');
  // Dogenzaka & Bunkamura-dori
  addZombie(zombieSpawns, 820, 2240, 'walker');
  addZombie(zombieSpawns, 520, 2320, 'riot');
  addZombie(zombieSpawns, 780, 1740, 'runner');
  addZombie(zombieSpawns, 540, 1180, 'walker');
  // Nonbei / MIYASHITA
  addZombie(zombieSpawns, 2200, 1640, 'shrieker');
  addZombie(zombieSpawns, 2200, 1240, 'runner');
  addZombie(zombieSpawns, 2980, 1180, 'elite');
  // R246 / South
  addZombie(zombieSpawns, 2100, 2960, 'walker');
  addZombie(zombieSpawns, 1580, 2920, 'riot');
  addZombie(zombieSpawns, 2740, 2920, 'walker');
  addZombie(zombieSpawns, 920, 2980, 'runner');

  return sanitizeMapSpawns({
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    playerSpawn: { x: 3640, y: 1980 },
    neonArch: { x: 1320, y: 1520, w: 300, h: 28, label: '渋谷センター街' },
    zones,
    obstacles,
    streetLights,
    crateSpawns,
    zombieSpawns,
    extractionCandidates: [
      { x: 1060, y: 680 }, // Shibuya PARCO roof plaza
      { x: 2960, y: 1180 }, // MIYASHITA PARK
      { x: 380, y: 2320 }, // Dogenzaka-ue
      { x: 3560, y: 3040 }, // Namikibashi / Stream east
      { x: 960, y: 3000 }, // R246 / Sakuragaoka
    ],
    landmarks,
    visualTheme: {
      baseColor: 0x1a1724,
      archColor: 0x9d174d,
      archGlowColor: 0xf43f5e,
      roads: [
        // Miyamasuzaka descending from East under viaduct to Scramble
        { rect: { x: 2140, y: 1840, w: 1812, h: 320 }, color: 0x2c273b, dashedAxis: 'h', dashColor: 0xf472b6 },
        // Koen-dori north from Scramble/QFRONT
        { rect: { x: 1820, y: 620, w: 220, h: 1220 }, color: 0x282636, dashedAxis: 'v', dashColor: 0x38bdf8 },
        // R246 Aoyama-dori / Tamagawa-dori south edge
        { rect: { x: 48, y: 2820, w: WORLD_WIDTH - 96, h: 280 }, color: 0x262936, dashedAxis: 'h', dashColor: 0xfde68a },
        // Meiji-dori east of JR viaduct
        { rect: { x: 2560, y: 100, w: 260, h: 3800 }, color: 0x272a38, dashedAxis: 'v', dashColor: 0x34d399 },
        // Nonbei Yokocho narrow lane
        { rect: { x: 2130, y: 1260, w: 190, h: 640 }, color: 0x362824 },
      ],
      // Iconic Shibuya 5-way radial / diagonal avenues fanning out from Scramble & 109!
      polyRoads: [
        makeDiagonalRoad(1680, 1900, 980, 620, 220, 0x32233b, 0xf43f5e), // センター街 / バスケットボールストリート (NW)
        makeDiagonalRoad(1180, 1980, 320, 1280, 220, 0x2c243a, 0x818cf8), // 文化村通り (WNW)
        makeDiagonalRoad(1180, 2060, 280, 2420, 250, 0x312432, 0xfb7185), // 道玄坂 (WSW)
        makeDiagonalRoad(1840, 1960, 1240, 1980, 300, 0x2b2538, 0x38bdf8), // ハチ公〜109直結幹線
        makeDiagonalRoad(1240, 1240, 1520, 860, 120, 0x3d2432), // スペイン坂ショートカット
      ],
      plazas: [
        { rect: { x: 1520, y: 1780, w: 720, h: 460 }, color: 0x2f2842, gridColor: 0x38bdf8, gridStep: 42 },
      ],
      crosswalks: [
        { x: 2560, y: 1860, count: 10, vertical: true },
        { x: 1840, y: 1480, count: 8 },
      ],
      // Famous Shibuya Scramble X-DIAGONAL ZEBRA CROSSWALKS!
      lineCrosswalks: [
        { x1: 1580, y1: 1820, x2: 2140, y2: 2210, width: 64 }, // X-diag 1
        { x1: 1580, y1: 2210, x2: 2140, y2: 1820, width: 64 }, // X-diag 2
        { x1: 1580, y1: 1820, x2: 2140, y2: 1820, width: 46 }, // North bar
        { x1: 1580, y1: 2210, x2: 2140, y2: 2210, width: 46 }, // South bar
        { x1: 1560, y1: 1820, x2: 1560, y2: 2210, width: 46 }, // West bar
        { x1: 2160, y1: 1820, x2: 2160, y2: 2210, width: 46 }, // East bar
      ],
      labels: [
        { text: '宮益坂 → ヒカリエ', x: 3260, y: 1880, color: 0xf9a8d4, size: 15 },
        { text: 'SCRAMBLE CROSSING', x: 1860, y: 2015, color: 0x7dd3fc, size: 16 },
        { text: 'センター街（バスケ通り）', x: 1420, y: 1200, color: 0xfb7185, size: 14 },
        { text: 'スペイン坂', x: 1460, y: 1020, color: 0xfde68a, size: 12 },
        { text: '道玄坂・百軒店', x: 640, y: 2300, color: 0xfda4af, size: 15 },
        { text: '文化村通り', x: 680, y: 1660, color: 0xa5b4fc, size: 14 },
        { text: 'のんべい横丁', x: 2180, y: 1520, color: 0xfdba74, size: 13 },
        { text: '国道246号 玉川通り', x: 1640, y: 2960, color: 0xfde68a, size: 15 },
        { text: 'JR山手・埼京線', x: 2430, y: 1640, color: 0xe2e8f0, size: 13 },
      ],
    },
  });
}

// ============================================================================
// 5. 東京駅（Tokyo Station）
//    Spawn: 西側「行幸通り」(560, 2000) — flanked by Imperial Palace moats
//    (Hibiya/Wadakura) & Wadakura Fountain Park, pass between Shin-Maru-Biru (N)
//    & Maru-Biru (S), cross Marunouchi Plaza toward the iconic 3-wing Red Brick
//    Station Building (North/South domes) + N-S Shinkansen viaduct to Yaesu
//    GranRoof, Daimaru, Sotobori-dori (Yaechika) & Tokyo Midtown Yaesu.
// ============================================================================
export function buildTokyoStationMap(): KabukichoMapData {
  const { obstacles, add } = createMapBuilder();

  // ---- FAR WEST: Imperial Palace Moats (日比谷濠 / 和田倉濠) ----
  // Wide bridge crossings: 和田倉橋 (y=960..1240), 行幸通り橋 (y=1780..2220), 馬場先門 (y=2820..3100)
  add(80, 120, 320, 840, 'water', false, '和田倉濠（北）');
  add(80, 1240, 320, 540, 'water', false, '皇居外苑・内濠');
  add(80, 2220, 320, 600, 'water', false, '日比谷濠');
  add(80, 3100, 320, 800, 'water', false, '日比谷濠（南）');

  // ---- MARUNOUCHI: Symmetrical grand skyscrapers & Marunouchi Naka-dori ----
  add(760, 1340, 640, 360, 'building', true, '新丸の内ビルディング');
  add(760, 2300, 640, 360, 'building', true, '丸の内ビルディング');
  add(760, 480, 560, 540, 'building', true, '丸の内オアゾ（OAZO）');
  add(760, 2980, 560, 560, 'building', true, 'KITTE丸の内（旧中央郵便局）');
  add(1540, 480, 360, 440, 'building', true, '大手町タワー方面');
  add(1540, 3040, 360, 460, 'building', true, '東京中央ビル・TOKIA');

  // ---- CENTER SPINE: 3-Wing Marunouchi Red Brick Station + Shinkansen Viaduct ----
  // 4 wide E-W passages so combat flows seamlessly between Marunouchi & Yaesu:
  //   大手町ガード: y=640..940 (300px)
  //   北自由通路:   y=1380..1680 (300px)
  //   南自由通路:   y=2320..2620 (300px)
  //   有楽町側ガード: y=3120..3440 (320px)
  add(2020, 960, 190, 420, 'red_brick', true, '丸の内赤レンガ駅舎（北ドーム）');
  add(2020, 1680, 190, 640, 'red_brick', true, '丸の内赤レンガ駅舎（中央）');
  add(2020, 2620, 190, 500, 'red_brick', true, '丸の内赤レンガ駅舎（南ドーム）');

  // Shinkansen & JR East elevated viaduct right behind the red-brick facade
  add(2210, 48, 220, 592, 'rail_viaduct', true, 'JR・新幹線高架（神田側）');
  add(2210, 940, 220, 440, 'rail_viaduct', true, '新幹線・山手ホーム（北）');
  add(2210, 1680, 220, 640, 'rail_viaduct', true, '東北・東海道新幹線ホーム');
  add(2210, 2620, 220, 500, 'rail_viaduct', true, '新幹線ホーム（南）');
  add(2210, 3440, 220, 512, 'rail_viaduct', true, 'JR有楽町方面高架');

  // ---- EAST: Yaesu side (GranRoof canopy, Daimaru, Sotobori-dori, Midtown Yaesu) ----
  add(2720, 940, 420, 420, 'building', true, '大丸東京店（グラントウキョウ北）');
  add(2720, 2620, 420, 420, 'building', true, 'グラントウキョウサウスタワー');
  add(3360, 1780, 520, 480, 'building', true, '東京ミッドタウン八重洲');
  add(3380, 940, 500, 560, 'building', true, '日本橋・八重洲一丁目');
  add(3380, 2620, 500, 560, 'building', true, '京橋・八重洲二丁目');
  add(2860, 340, 640, 320, 'building', true, '鉄鋼ビル・呉服橋');
  add(2860, 3360, 640, 320, 'building', true, '八重洲南・鍛冶橋');

  // Tactical vehicles & barricades (Yaechika entrance barricades along Sotobori-dori!)
  add(1020, 2040, 128, 52, 'car', true);
  add(1680, 1980, 174, 62, 'riot_van', true, '警視庁機動隊');
  add(1680, 1760, 120, 22, 'barricade', false);
  add(1680, 2220, 120, 22, 'barricade', false);
  add(2960, 1980, 168, 56, 'riot_van', true);
  add(3180, 1520, 130, 22, 'barricade', false); // ヤエチカ封鎖
  add(3180, 2480, 130, 22, 'barricade', false);
  add(1180, 1140, 122, 48, 'car', true);
  add(1180, 2820, 122, 48, 'car', true);

  const zones: MapZone[] = [
    { id: 'imperial', name: '皇居外苑・和田倉噴水公園', en: 'IMPERIAL MOAT & FOUNTAIN', rect: { x: 48, y: 48, w: 712, h: 3904 }, tint: 0x162426 },
    { id: 'gyoko', name: '行幸通り・丸ビル・新丸ビル', en: 'GYOKO-DORI / MARUNOUCHI', rect: { x: 760, y: 1200, w: 740, h: 1600 }, tint: 0x26211c },
    { id: 'maru_plaza', name: '丸の内駅前広場・赤レンガ駅舎', en: 'RED BRICK STATION PLAZA', rect: { x: 1500, y: 940, w: 720, h: 2180 }, tint: 0x2d1f20 },
    { id: 'oazo_kitte', name: 'OAZO・KITTE丸の内', en: 'OAZO / KITTE', rect: { x: 760, y: 48, w: 1260, h: 1152 }, tint: 0x1f2530 },
    { id: 'yaesu', name: '八重洲グランルーフ・ミッドタウン', en: 'YAESU GRANROOF / MIDTOWN', rect: { x: 2430, y: 48, w: 1522, h: 3904 }, tint: 0x1c2533 },
  ];

  const streetLights: StreetLight[] = [
    { x: 560, y: 2000, radius: 330, color: 0xfde68a },
    { x: 560, y: 1100, radius: 290, color: 0x7dd3fc },
    { x: 560, y: 2960, radius: 290, color: 0x7dd3fc },
    { x: 1180, y: 2000, radius: 320, color: 0xfbbf24 },
    { x: 1840, y: 1990, radius: 380, color: 0xfca5a5 },
    { x: 1840, y: 1480, radius: 290, color: 0xfde68a },
    { x: 1840, y: 2480, radius: 290, color: 0xfde68a },
    { x: 2620, y: 2000, radius: 330, color: 0xe0f2fe },
    { x: 3220, y: 2000, radius: 300, color: 0x93c5fd },
    { x: 3220, y: 1180, radius: 270, color: 0xbae6fd },
    { x: 3220, y: 2820, radius: 270, color: 0xbae6fd },
  ];

  const landmarks: MapLandmark[] = [
    { x: 560, y: 1090, radius: 36, kind: 'fountain', label: '和田倉大噴水', color: 0x38bdf8 },
    { x: 560, y: 2950, radius: 26, kind: 'fountain', label: '馬場先噴水', color: 0x38bdf8 },
    { x: 1820, y: 1990, radius: 18, kind: 'clock_tower', label: '丸の内南口時計', color: 0xfbbf24 },
    { x: 1960, y: 1990, radius: 16, kind: 'statue', label: '東京駅 動輪の広場', color: 0xfca5a5 },
    { x: 2620, y: 2000, radius: 14, kind: 'queue_cones', label: '新幹線きっぷ列', color: 0x38bdf8 },
  ];

  const crateSpawns: CrateSpawn[] = [];
  addCrate(crateSpawns, 580, 1800, 'wood');
  addCrate(crateSpawns, 580, 2200, 'wood');
  addCrate(crateSpawns, 560, 1220, 'military', 'blue');
  addCrate(crateSpawns, 560, 2760, 'military', 'blue');
  // Marunouchi Naka-dori & OAZO / KITTE
  addCrate(crateSpawns, 1480, 1620, 'military', 'green');
  addCrate(crateSpawns, 1480, 2380, 'military', 'green');
  addCrate(crateSpawns, 1380, 740, 'military', 'purple');
  addCrate(crateSpawns, 1380, 3260, 'syringe');
  // Marunouchi Red Brick Plaza
  addCrate(crateSpawns, 1860, 1520, 'military', 'green');
  addCrate(crateSpawns, 1860, 2460, 'military', 'green');
  addCrate(crateSpawns, 1820, 2120, 'syringe');
  // Yaesu GranRoof / Daimaru / Midtown
  addCrate(crateSpawns, 2600, 1560, 'military', 'blue');
  addCrate(crateSpawns, 2600, 2440, 'military', 'blue');
  addCrate(crateSpawns, 2940, 1780, 'syringe');
  addCrate(crateSpawns, 3260, 1980, 'military', 'purple');
  addCrate(crateSpawns, 3660, 1660, 'military', 'gold');
  addCrate(crateSpawns, 3660, 2400, 'wood');
  addCrate(crateSpawns, 2940, 760, 'military', 'blue');
  addCrate(crateSpawns, 2940, 3220, 'military', 'purple');
  addCrate(crateSpawns, 1680, 1080, 'wood');
  addCrate(crateSpawns, 1680, 2900, 'wood');

  const zombieSpawns: ZombieSpawn[] = [];
  addZombie(zombieSpawns, 920, 1980, 'walker');
  addZombie(zombieSpawns, 1320, 2000, 'walker');
  addZombie(zombieSpawns, 1660, 1880, 'riot');
  addZombie(zombieSpawns, 1660, 2120, 'runner');
  // Underpasses
  addZombie(zombieSpawns, 2180, 1520, 'runner');
  addZombie(zombieSpawns, 2180, 2460, 'runner');
  addZombie(zombieSpawns, 2180, 780, 'riot');
  addZombie(zombieSpawns, 2180, 3280, 'riot');
  // Imperial / OAZO / KITTE
  addZombie(zombieSpawns, 620, 1460, 'walker');
  addZombie(zombieSpawns, 620, 2540, 'walker');
  addZombie(zombieSpawns, 1420, 880, 'shrieker');
  addZombie(zombieSpawns, 1420, 3160, 'shrieker');
  // Yaesu side
  addZombie(zombieSpawns, 2600, 1980, 'riot');
  addZombie(zombieSpawns, 2980, 1740, 'walker');
  addZombie(zombieSpawns, 2980, 2240, 'walker');
  addZombie(zombieSpawns, 3260, 1620, 'runner');
  addZombie(zombieSpawns, 3260, 2380, 'runner');
  addZombie(zombieSpawns, 3260, 2000, 'elite');
  addZombie(zombieSpawns, 3600, 1200, 'walker');
  addZombie(zombieSpawns, 3600, 2900, 'elite');
  addZombie(zombieSpawns, 2720, 760, 'walker');
  addZombie(zombieSpawns, 2720, 3260, 'walker');

  return sanitizeMapSpawns({
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    playerSpawn: { x: 560, y: 2000 },
    neonArch: { x: 2450, y: 1840, w: 260, h: 28, label: '東京駅 八重洲口' },
    zones,
    obstacles,
    streetLights,
    crateSpawns,
    zombieSpawns,
    extractionCandidates: [
      { x: 3260, y: 2000 }, // Yaesu Midtown front
      { x: 3580, y: 740 }, // Nihombashi north
      { x: 3580, y: 3240 }, // Kyobashi south
      { x: 1420, y: 680 }, // OAZO / Otemachi
      { x: 560, y: 1090 }, // Wadakura Fountain
    ],
    landmarks,
    visualTheme: {
      baseColor: 0x1a1e24,
      archColor: 0x991b1b,
      archGlowColor: 0xf59e0b,
      roads: [
        // Gyoko-dori golden ginkgo avenue (West->East iconic axis!)
        { rect: { x: 400, y: 1760, w: 1620, h: 480 }, color: 0x3b3329, dashedAxis: 'h', dashColor: 0xfbbf24 },
        // Imperial palace moat bridges
        { rect: { x: 48, y: 960, w: 380, h: 280 }, color: 0x363b42 },
        { rect: { x: 48, y: 1780, w: 380, h: 440 }, color: 0x453b2e },
        { rect: { x: 48, y: 2820, w: 380, h: 280 }, color: 0x363b42 },
        // Marunouchi Naka-dori (stylish cobbled N-S boulevard)
        { rect: { x: 1410, y: 400, w: 120, h: 3200 }, color: 0x2f2d2c },
        // Outer moat Uchibori-dori
        { rect: { x: 400, y: 120, w: 340, h: 3760 }, color: 0x262d36, dashedAxis: 'v', dashColor: 0xe2e8f0 },
        // Sotobori-dori on Yaesu side
        { rect: { x: 3140, y: 120, w: 220, h: 3760 }, color: 0x272e39, dashedAxis: 'v', dashColor: 0x93c5fd },
        // E-W Underpass connectors through Shinkansen viaduct
        { rect: { x: 1920, y: 640, w: 620, h: 300 }, color: 0x2a2f3a },
        { rect: { x: 1920, y: 1380, w: 620, h: 300 }, color: 0x2e2a2c },
        { rect: { x: 1920, y: 2320, w: 620, h: 300 }, color: 0x2e2a2c },
        { rect: { x: 1920, y: 3120, w: 620, h: 320 }, color: 0x2a2f3a },
        // Yaesu Central Street
        { rect: { x: 2430, y: 1760, w: 1522, h: 480 }, color: 0x2b323e, dashedAxis: 'h', dashColor: 0x7dd3fc },
      ],
      plazas: [
        { rect: { x: 1530, y: 1000, w: 490, h: 2040 }, color: 0x3b3632, gridColor: 0xfde68a, gridStep: 46 },
        { rect: { x: 420, y: 900, w: 340, h: 400 }, color: 0x233832, gridColor: 0x6ee7b7, gridStep: 38 },
        { rect: { x: 2450, y: 1400, w: 270, h: 1200 }, color: 0x334155, gridColor: 0x93c5fd, gridStep: 40 },
      ],
      crosswalks: [
        { x: 1560, y: 1780, count: 14, vertical: true },
        { x: 3160, y: 1780, count: 15, vertical: true },
        { x: 440, y: 1800, count: 14, vertical: true },
      ],
      arcades: [
        { rect: { x: 2430, y: 1400, w: 270, h: 1200 }, roofColor: 0xe0f2fe, ribColor: 0xffffff, label: '八重洲グランルーフ' },
      ],
      labels: [
        { text: '行幸通り（銀杏並木）', x: 1080, y: 1995, color: 0xfde68a, size: 16 },
        { text: '皇居外苑・和田倉濠', x: 240, y: 1520, color: 0x7dd3fc, size: 14 },
        { text: '日比谷濠', x: 240, y: 2520, color: 0x7dd3fc, size: 14 },
        { text: '丸の内駅前広場', x: 1760, y: 1990, color: 0xfca5a5, size: 15 },
        { text: '丸の内仲通り', x: 1470, y: 2780, color: 0xfef3c7, size: 13 },
        { text: '外堀通り（ヤエチカ入口）', x: 3250, y: 2520, color: 0x93c5fd, size: 13 },
        { text: '新幹線・JR東 高架軌道', x: 2320, y: 1990, color: 0xe2e8f0, size: 14 },
      ],
    },
  });
}

// ============================================================================
// 6. 銀座（Ginza）
//    Spawn: 北西「有楽町マリオン前」(780, 540) — pass Yurakucho red-brick arches
//    & Corridor-gai, Nishi-Ginza Chance Center queue & Sukiyabashi, iconic
//    4-Chome Intersection (Wako Clock Tower / Mitsukoshi Lion / San-ai Cylinder),
//    Chuo-dori Hoko-ten parasols, GINZA SIX (split by Azuma-dori pass-through!),
//    Konparu-dori / Hakuhinkan, Kabukiza Theater & Tsukiji outer approach.
// ============================================================================
export function buildGinzaMap(): KabukichoMapData {
  const { obstacles, add } = createMapBuilder();

  // ---- WEST: Yurakucho Red Brick Viaduct / Corridor-gai ----
  // 4 underpasses between Yurakucho & Ginza:
  //   有楽町駅前ガード: y=340..660 (320px)
  //   晴海通りガード:   y=1180..1500 (320px)
  //   みゆき通りガード: y=2140..2460 (320px)
  //   コリドー南抜け道: y=3060..3380 (320px)
  add(280, 48, 220, 292, 'red_brick', true, '有楽町ガード北');
  add(280, 660, 220, 520, 'red_brick', true, '有楽町赤レンガ高架下');
  add(280, 1500, 220, 640, 'red_brick', true, '銀座コリドー街（赤レンガ）');
  add(280, 2460, 220, 600, 'red_brick', true, 'コリドー街南棟');
  add(280, 3380, 220, 572, 'red_brick', true, '新橋寄り高架');

  // ---- SUKIYABASHI & WESTERN GINZA GRID ----
  add(700, 920, 340, 220, 'building', true, '西銀座チャンスセンター');
  add(700, 1560, 340, 360, 'building', true, '東急プラザ銀座');
  add(1160, 1540, 180, 180, 'building', true, 'Ginza Sony Park跡');
  add(700, 2140, 420, 340, 'building', true, '並木通り・外堀西');
  add(700, 2720, 420, 340, 'building', true, '銀座七丁目・西');
  add(700, 3320, 420, 340, 'building', true, '博品館・金春通り西');

  // ---- ICONIC GINZA 4-CHOME INTERSECTION (Chuo-dori x Harumi-dori) ----
  // Center crossing: x=1760..2160 (Chuo-dori), y=1260..1620 (Harumi-dori)
  add(1420, 820, 300, 400, 'building', true, '和光（WAKO本館）');
  add(2200, 820, 440, 400, 'building', true, '銀座三越');
  // SE corner: Iconic San-ai Dream cylindrical glass tower!
  add(2210, 1650, 180, 180, 'cylinder_tower', true, '三愛ドリームタワー（GINZA PLACE）');
  add(2460, 1650, 320, 360, 'building', true, '銀座四丁目東棟');

  // ---- CHUO-DORI HOKO-TEN SOUTH -> GINZA SIX (split by Azuma-dori!) ----
  add(1420, 1660, 300, 340, 'building', true, '銀座コア・あづま西');
  add(1420, 2240, 300, 320, 'building', true, '松屋通り・並木');
  // GINZA SIX split cleanly with 200px Azuma-dori pass-through (x=2420..2620)!
  add(2200, 2240, 220, 540, 'building', true, 'GINZA SIX（西棟）');
  add(2620, 2240, 280, 540, 'building', true, 'GINZA SIX（東棟・あづま）');
  add(1420, 2820, 300, 380, 'building', true, '金春通り・銀座八丁目');
  add(2200, 3040, 580, 360, 'building', true, '銀座八丁目・昭和通り西');
  add(1420, 3420, 300, 320, 'building', true, '博品館劇場');

  // ---- NORTH GINZA: Matsuya Ginza & Ginza 1-2 Chome ----
  add(1420, 220, 300, 400, 'building', true, '銀座二丁目・メルサ');
  add(2200, 220, 440, 400, 'building', true, '松屋銀座');

  // ---- EAST: Kabukiza Theater & Tsukiji Outer Market approach ----
  add(3080, 1680, 480, 340, 'shrine', true, '歌舞伎座（東銀座）');
  add(3060, 820, 520, 400, 'building', true, '東銀座・昭和通り東');
  add(3080, 2260, 500, 440, 'building', true, '築地本願寺・裏街区');
  add(3080, 2940, 520, 440, 'building', true, '築地場外市場口');
  add(3060, 220, 560, 380, 'building', true, '新富町・京橋東');

  // Tactical vehicles & barricades (keep Hoko-ten broad & elegant)
  add(1180, 1340, 128, 50, 'car', true);
  add(2720, 1340, 174, 62, 'riot_van', true, '警視庁');
  add(1900, 1080, 110, 22, 'barricade', false);
  add(1900, 3160, 128, 50, 'car', true);
  add(2880, 2400, 122, 48, 'car', true);
  add(640, 1800, 110, 22, 'barricade', false);

  const zones: MapZone[] = [
    { id: 'yurakucho_north', name: '有楽町マリオン・赤レンガ高架下', en: 'YURAKUCHO MARION', rect: { x: 48, y: 48, w: 1372, h: 692 }, tint: 0x261d1c },
    { id: 'yurakucho', name: '有楽町マリオン・赤レンガ高架下', en: 'YURAKUCHO / CORRIDOR', rect: { x: 48, y: 740, w: 652, h: 3212 }, tint: 0x261d1c },
    { id: 'sukiyabashi', name: '数寄屋橋・西銀座チャンスセンター', en: 'SUKIYABASHI', rect: { x: 700, y: 740, w: 720, h: 1600 }, tint: 0x22222e },
    { id: 'four_chome', name: '銀座四丁目交差点（和光・三越）', en: 'GINZA 4-CHOME', rect: { x: 1420, y: 740, w: 1480, h: 1320 }, tint: 0x2a241a },
    { id: 'chuo_dori', name: '中央通りホコ天・GINZA SIX', en: 'CHUO-DORI / GINZA SIX', rect: { x: 1420, y: 2060, w: 1480, h: 1892 }, tint: 0x28211b },
    { id: 'kabukiza', name: '東銀座・歌舞伎座・築地場外口', en: 'KABUKIZA / TSUKIJI', rect: { x: 2900, y: 48, w: 1052, h: 3904 }, tint: 0x2b1e1f },
  ];

  const streetLights: StreetLight[] = [
    { x: 780, y: 540, radius: 300, color: 0xfde68a },
    { x: 1200, y: 1380, radius: 320, color: 0xfbbf24 },
    { x: 1960, y: 1440, radius: 420, color: 0xfef3c7 },
    { x: 1960, y: 2040, radius: 320, color: 0xfde68a },
    { x: 1960, y: 2620, radius: 320, color: 0xfde68a },
    { x: 1960, y: 3180, radius: 300, color: 0xfbbf24 },
    { x: 2520, y: 2480, radius: 280, color: 0xe2e8f0 },
    { x: 3020, y: 1820, radius: 330, color: 0xfca5a5 },
    { x: 3020, y: 2880, radius: 290, color: 0xfdba74 },
    { x: 580, y: 1820, radius: 270, color: 0xf87171 },
  ];

  const landmarks: MapLandmark[] = [
    { x: 1080, y: 1040, radius: 14, kind: 'queue_cones', label: '年末ジャンボ列', color: 0xfbbf24 },
    { x: 1710, y: 1220, radius: 20, kind: 'clock_tower', label: '和光時計塔', color: 0xfef08a },
    { x: 2210, y: 1225, radius: 18, kind: 'statue', label: '三越ライオン像', color: 0xf59e0b },
    // Chuo-dori Hoko-ten parasols!
    { x: 1850, y: 1880, radius: 22, kind: 'parasol', color: 0xfef3c7 },
    { x: 2070, y: 1920, radius: 22, kind: 'parasol', color: 0x38bdf8 },
    { x: 1850, y: 2420, radius: 22, kind: 'parasol', color: 0xfef3c7 },
    { x: 2070, y: 2460, radius: 22, kind: 'parasol', color: 0x94a3b8 },
    { x: 1850, y: 2920, radius: 22, kind: 'parasol', color: 0xfef3c7 },
    { x: 2070, y: 2960, radius: 22, kind: 'parasol', color: 0x38bdf8 },
    { x: 3020, y: 1860, radius: 24, kind: 'torii', label: '歌舞伎座 提灯口', color: 0xdc2626 },
  ];

  const crateSpawns: CrateSpawn[] = [];
  addCrate(crateSpawns, 1080, 680, 'wood');
  addCrate(crateSpawns, 1080, 1140, 'military', 'green');
  addCrate(crateSpawns, 580, 1280, 'wood');
  addCrate(crateSpawns, 580, 2300, 'military', 'green');
  // 4-Chome high-value boutiques
  addCrate(crateSpawns, 1960, 1440, 'military', 'blue');
  addCrate(crateSpawns, 1840, 1000, 'military', 'purple');
  addCrate(crateSpawns, 2100, 980, 'syringe');
  addCrate(crateSpawns, 2400, 1920, 'military', 'blue');
  // Chuo-dori Hoko-ten & GINZA SIX Azuma-dori pass-through!
  addCrate(crateSpawns, 1960, 2180, 'wood');
  addCrate(crateSpawns, 2520, 2480, 'military', 'gold');
  addCrate(crateSpawns, 2520, 2660, 'syringe');
  addCrate(crateSpawns, 1960, 2860, 'military', 'blue');
  addCrate(crateSpawns, 1960, 3560, 'wood');
  // North Matsuya & South Konparu / Hakuhinkan
  addCrate(crateSpawns, 1960, 480, 'military', 'blue');
  addCrate(crateSpawns, 1260, 3420, 'military', 'green');
  // Kabukiza & Tsukiji Outer Market
  addCrate(crateSpawns, 3000, 1680, 'military', 'purple');
  addCrate(crateSpawns, 2940, 1280, 'wood');
  addCrate(crateSpawns, 3680, 2120, 'syringe');
  addCrate(crateSpawns, 3680, 2980, 'military', 'blue');
  addCrate(crateSpawns, 3640, 1200, 'military', 'purple');
  addCrate(crateSpawns, 2960, 2980, 'wood');

  const zombieSpawns: ZombieSpawn[] = [];
  addZombie(zombieSpawns, 1020, 740, 'walker');
  addZombie(zombieSpawns, 1260, 1460, 'walker');
  addZombie(zombieSpawns, 1960, 1420, 'runner');
  addZombie(zombieSpawns, 1960, 1620, 'riot');
  addZombie(zombieSpawns, 1960, 2100, 'walker');
  addZombie(zombieSpawns, 1960, 2580, 'runner');
  addZombie(zombieSpawns, 1960, 3080, 'walker');
  // GINZA SIX Azuma-dori ambush
  addZombie(zombieSpawns, 2520, 2360, 'shrieker');
  addZombie(zombieSpawns, 2520, 2600, 'elite');
  // Corridor-gai & Yurakucho
  addZombie(zombieSpawns, 580, 1620, 'runner');
  addZombie(zombieSpawns, 580, 2240, 'walker');
  addZombie(zombieSpawns, 580, 3160, 'riot');
  // Kabukiza / Tsukiji Outer Market
  addZombie(zombieSpawns, 2960, 1740, 'riot');
  addZombie(zombieSpawns, 2960, 2180, 'walker');
  addZombie(zombieSpawns, 3580, 1860, 'elite');
  addZombie(zombieSpawns, 3620, 2660, 'runner');
  addZombie(zombieSpawns, 3000, 3120, 'walker');
  // North Matsuya
  addZombie(zombieSpawns, 1960, 620, 'runner');
  addZombie(zombieSpawns, 2740, 720, 'walker');
  addZombie(zombieSpawns, 1260, 2720, 'walker');
  addZombie(zombieSpawns, 1260, 3360, 'shrieker');

  return sanitizeMapSpawns({
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    playerSpawn: { x: 780, y: 540 },
    neonArch: { x: 1760, y: 1240, w: 400, h: 28, label: '銀座四丁目・中央通り' },
    zones,
    obstacles,
    streetLights,
    crateSpawns,
    zombieSpawns,
    extractionCandidates: [
      { x: 3720, y: 1840 }, // Behind Kabukiza / East Ginza
      { x: 3680, y: 3180 }, // Tsukiji Outer Market
      { x: 1960, y: 3720 }, // Shimbashi / Hakuhinkan south
      { x: 1960, y: 240 }, // Kyobashi / Chuo-dori north
      { x: 580, y: 3220 }, // Corridor-gai south underpass
    ],
    landmarks,
    visualTheme: {
      baseColor: 0x1a1918,
      archColor: 0x854d0e,
      archGlowColor: 0xfde047,
      roads: [
        // Chuo-dori Grand Pedestrian Paradise (Hoko-ten)
        { rect: { x: 1720, y: 120, w: 480, h: 3760 }, color: 0x35312b, dashedAxis: 'v', dashColor: 0xfef08a },
        // Harumi-dori (Yurakucho -> Sukiyabashi -> 4-Chome -> Kabukiza -> Tsukiji)
        { rect: { x: 48, y: 1220, w: WORLD_WIDTH - 96, h: 400 }, color: 0x2e2b29, dashedAxis: 'h', dashColor: 0xe2e8f0 },
        // Miyuki-dori
        { rect: { x: 48, y: 2000, w: WORLD_WIDTH - 96, h: 240 }, color: 0x292726 },
        // Showa-dori east boulevard (wide multi-lane)
        { rect: { x: 2780, y: 120, w: 300, h: 3760 }, color: 0x262930, dashedAxis: 'v', dashColor: 0x94a3b8 },
        // Namiki-dori / Konparu-dori west grid
        { rect: { x: 1120, y: 120, w: 300, h: 3760 }, color: 0x2a2726 },
        // Sotobori-dori / Corridor-gai lane
        { rect: { x: 500, y: 120, w: 200, h: 3760 }, color: 0x2c2422 },
        // Azuma-dori pass-through inside GINZA SIX!
        { rect: { x: 2420, y: 2000, w: 200, h: 1040 }, color: 0x3b352c },
        // South corridor toward Shimbashi / Hakuhinkan
        { rect: { x: 48, y: 3160, w: WORLD_WIDTH - 96, h: 220 }, color: 0x282729 },
      ],
      plazas: [
        { rect: { x: 1720, y: 1220, w: 480, h: 400 }, color: 0x3c3428, gridColor: 0xfde047, gridStep: 42 },
        { rect: { x: 640, y: 340, w: 420, h: 420 }, color: 0x312e2b, gridColor: 0xfde68a, gridStep: 44 },
      ],
      crosswalks: [
        { x: 1750, y: 1210, count: 15 },
        { x: 1750, y: 1580, count: 15 },
        { x: 1660, y: 1240, count: 12, vertical: true },
        { x: 2180, y: 1240, count: 12, vertical: true },
        { x: 2800, y: 1240, count: 12, vertical: true },
      ],
      arcades: [
        { rect: { x: 2420, y: 2240, w: 200, h: 540 }, roofColor: 0xfde047, ribColor: 0xfef3c7, label: 'あづま通り抜け' },
      ],
      labels: [
        { text: '銀座四丁目交差点（和光・三越）', x: 1960, y: 1420, color: 0xfef08a, size: 15 },
        { text: '中央通り（ホコ天パラソル）', x: 1960, y: 2300, color: 0xfde68a, size: 14 },
        { text: '晴海通り', x: 960, y: 1420, color: 0xe2e8f0, size: 15 },
        { text: '昭和通り', x: 2930, y: 2620, color: 0x94a3b8, size: 14 },
        { text: 'コリドー街（赤レンガ高架）', x: 600, y: 1840, color: 0xfca5a5, size: 13 },
        { text: '西銀座チャンスセンター前', x: 960, y: 1180, color: 0xfbbf24, size: 12 },
        { text: 'あづま通り（GINZA SIX）', x: 2520, y: 2180, color: 0xfef08a, size: 12 },
        { text: '築地場外市場口 →', x: 3580, y: 3180, color: 0xfdba74, size: 14 },
      ],
    },
  });
}
