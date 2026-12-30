import { WORLD_HEIGHT, WORLD_WIDTH } from '../../shared/constants';
import type { KabukichoMapData } from '../KabukichoMap';
import {
  addCrate,
  addZombie,
  createOuterAdder,
  makeDiagonalRoad,
  sanitizeMapSpawns,
} from './mapUtils';

// ============================================================================
// 1. 新宿（8000x8000 Open World around Kabukicho 2000..6000）
//    N: 職安通り・新大久保コリアンタウン・イケメン通り・JR新大久保高架
//    W: 西武新宿駅・JR山手中央線高架・新宿大ガード・思い出横丁・小滝橋通り
//    S: 新宿東口アルタ前・モア4番街・新宿通りホコ天・伊勢丹・紀伊國屋・新宿三丁目
//    E: 花園神社・明治通り・東新宿イーストサイド
// ============================================================================
export function expandShinjukuOpenWorld(map: KabukichoMapData): KabukichoMapData {
  const add = createOuterAdder(map, 'shinjuku_ow');
  map.landmarks ??= [];

  // Preserve kabukicho_bg.webp precisely inside the central 4000x4000 core
  map.backdrop = {
    url: './assets/kabukicho_bg.webp',
    rect: { x: 2000, y: 2000, w: 4000, h: 4000 },
    alpha: 0.88,
  };

  // ---- WEST: Seibu-Shinjuku & JR Yamanote/Chuo Viaduct ----
  // Wide E-W guards: 職安ガード (y=1640..1980), 新宿大ガード (y=5300..5860), 南口ガード (y=6800..7140)
  add(1120, 48, 220, 1592, 'rail_viaduct', true, 'JR山手線高架（新大久保北）');
  add(1120, 1980, 220, 3320, 'rail_viaduct', true, 'JR山手・中央線高架');
  add(1120, 5860, 220, 940, 'rail_viaduct', true, 'JR新宿駅ホーム西');
  add(1120, 7140, 220, 812, 'rail_viaduct', true, 'JR新宿南口高架');
  add(1640, 2180, 190, 2940, 'rail_viaduct', true, '西武新宿駅・PePe');

  // Omoide Yokocho (west of JR tracks, alleys >=165px)
  add(780, 6080, 160, 180, 'building', true, '思い出横丁 北');
  add(780, 6430, 160, 180, 'building', true, '思い出横丁 中');
  add(780, 6780, 160, 180, 'building', true, '思い出横丁 南');
  // Nishi-Shinjuku / Otakibashi-dori towers
  add(160, 1140, 520, 420, 'building', true, '西新宿七丁目・北');
  add(160, 2240, 560, 640, 'building', true, '小滝橋通り・オフィス棟');
  add(160, 3320, 560, 640, 'building', true, '北新宿商業棟');
  add(160, 4420, 560, 640, 'building', true, '西新宿郵便局前');
  add(160, 6160, 400, 520, 'building', true, '西新宿ハルク裏');
  add(160, 7180, 580, 480, 'building', true, '新宿西口ロータリー西');

  // ---- NORTH: Shokuan-dori & Shin-Okubo Koreatown ----
  add(2020, 1140, 540, 420, 'building', true, 'ドンキ職安通り店');
  add(2860, 1140, 480, 420, 'building', true, '大久保病院北棟');
  add(3760, 1140, 680, 420, 'building', true, 'イケメン通り西街区');
  add(4760, 1140, 780, 420, 'building', true, 'コリアンタウン南棟');
  add(2020, 220, 760, 340, 'building', true, '大久保通り北西');
  add(3080, 220, 860, 340, 'building', true, '新大久保駅前ビル群');
  add(4260, 220, 840, 340, 'building', true, '韓流ショップ街北');
  add(5420, 220, 1080, 340, 'building', true, '大久保公園北住宅街');
  add(1480, 240, 340, 320, 'building', true, 'JR新大久保駅');

  // ---- SOUTH: Shinjuku East Rotary / Alta / Isetan / Kinokuniya / 3-Chome ----
  add(2140, 6180, 620, 340, 'building', true, 'ビックカメラ・東口北');
  add(3460, 6160, 460, 260, 'building', true, 'スタジオアルタ跡');
  add(4180, 6160, 540, 260, 'building', true, '紀伊國屋書店新宿本店');
  add(5020, 6280, 660, 320, 'red_brick', true, '伊勢丹新宿本館');
  add(2140, 7120, 780, 540, 'building', true, 'ルミネエスト・東口南');
  add(3240, 7120, 680, 540, 'building', true, 'モア4番街・南東棟');
  add(4240, 7120, 620, 540, 'building', true, '新宿マルイ本館');
  add(5180, 7120, 640, 540, 'building', true, '新宿三丁目・丸井アネックス');

  // ---- EAST: Hanazono Shrine, Meiji-dori, Higashi-Shinjuku ----
  add(6320, 5020, 340, 280, 'shrine', true, '花園神社 本殿');
  add(6180, 2240, 460, 520, 'building', true, '東新宿レジデンス');
  add(6180, 3140, 460, 540, 'building', true, '新宿六丁目クリニック街');
  add(6180, 4080, 460, 520, 'building', true, '新宿五丁目・明治西');
  add(6180, 6280, 460, 520, 'building', true, '新宿二丁目入口');
  add(6180, 7120, 460, 540, 'building', true, '新宿二丁目仲通り');
  add(7360, 1140, 480, 500, 'building', true, '戸山方面');
  add(7360, 2120, 480, 780, 'building', true, '東新宿イーストサイド');
  add(7360, 3360, 480, 820, 'building', true, '新宿文化センター方面');
  add(7360, 4620, 480, 880, 'building', true, '花園東街区');
  add(7360, 6080, 480, 1460, 'building', true, '新宿御苑大木戸口方面');

  // Tactical vehicles & barricades along outer boulevards
  add(3140, 1780, 168, 56, 'riot_van', true, '機動隊');
  add(4740, 760, 128, 50, 'car', true);
  add(2860, 6720, 174, 62, 'riot_van', true);
  add(4860, 6740, 128, 50, 'car', true);
  add(6980, 2900, 124, 50, 'car', true);
  add(6960, 4920, 168, 56, 'riot_van', true);
  add(840, 3980, 124, 50, 'car', true);
  add(2960, 6480, 120, 22, 'barricade', false);
  add(6900, 5780, 130, 22, 'barricade', false);

  map.zones.push(
    { id: 'shokuan', name: '職安通り・ドンキ裏', en: 'SHOKUAN-DORI', rect: { x: 1340, y: 1120, w: 4840, h: 880 }, tint: 0x26231d },
    { id: 'shin_okubo', name: '新大久保コリアンタウン', en: 'SHIN-OKUBO KOREA TOWN', rect: { x: 48, y: 48, w: 7904, h: 1072 }, tint: 0x2d1e2b },
    { id: 'nishi_shinjuku', name: '西武新宿・小滝橋通り・大ガード', en: 'SEIBU / OTAKIBASHI', rect: { x: 48, y: 1120, w: 1292, h: 4832 }, tint: 0x1d2530 },
    { id: 'omoide', name: '思い出横丁・新宿西口', en: 'OMOIDE YOKOCHO', rect: { x: 48, y: 5952, w: 1952, h: 2000 }, tint: 0x2e2119 },
    { id: 'east_alta', name: '新宿東口・アルタ前・新宿通り', en: 'SHINJUKU EAST / ALTA', rect: { x: 2000, y: 5952, w: 2800, h: 2000 }, tint: 0x261f2d },
    { id: 'sanchome', name: '新宿三丁目・伊勢丹前', en: 'SHINJUKU 3-CHOME / ISETAN', rect: { x: 4800, y: 5952, w: 1200, h: 2000 }, tint: 0x2b1e20 },
    { id: 'hanazono', name: '花園神社・明治通り・東新宿', en: 'HANAZONO SHRINE / MEIJI', rect: { x: 6000, y: 1120, w: 1952, h: 6832 }, tint: 0x2b1c1f }
  );

  map.streetLights.push(
    { x: 3560, y: 1780, radius: 320, color: 0xfde68a },
    { x: 4160, y: 760, radius: 340, color: 0xf472b6 },
    { x: 1480, y: 760, radius: 300, color: 0x38bdf8 },
    { x: 860, y: 6500, radius: 290, color: 0xfdba74 },
    { x: 3320, y: 6680, radius: 380, color: 0x7dd3fc },
    { x: 5280, y: 6760, radius: 360, color: 0xfca5a5 },
    { x: 6490, y: 5380, radius: 340, color: 0xf87171 },
    { x: 7000, y: 3120, radius: 320, color: 0xfbbf24 },
    { x: 7000, y: 5440, radius: 340, color: 0xfde68a }
  );

  map.landmarks.push(
    { x: 4320, y: 800, radius: 14, kind: 'queue_cones', label: 'ハットグ行列', color: 0xf472b6 },
    { x: 3220, y: 6400, radius: 22, kind: 'statue', label: '3D猫・アルタ前', color: 0x38bdf8 },
    { x: 6490, y: 5410, radius: 26, kind: 'torii', label: '花園神社 靖国鳥居', color: 0xdc2626 },
    { x: 6760, y: 5160, radius: 24, kind: 'torii', label: '花園 明治鳥居', color: 0xdc2626 },
    { x: 960, y: 6500, radius: 16, kind: 'statue', label: '思い出横丁提灯', color: 0xfdba74 }
  );

  // Outer crates (~38)
  const cs = map.crateSpawns;
  // North: Shokuan & Shin-Okubo
  addCrate(cs, 2400, 1780, 'wood');
  addCrate(cs, 3540, 1380, 'military', 'green');
  addCrate(cs, 4560, 1680, 'syringe');
  addCrate(cs, 5580, 1760, 'military', 'blue');
  addCrate(cs, 2680, 740, 'wood');
  addCrate(cs, 3960, 760, 'military', 'purple');
  addCrate(cs, 5200, 740, 'military', 'blue');
  addCrate(cs, 6140, 760, 'syringe');
  addCrate(cs, 1660, 760, 'military', 'green');
  // West: Seibu / Otakibashi / Omoide Yokocho
  addCrate(cs, 840, 1780, 'wood');
  addCrate(cs, 840, 2940, 'military', 'green');
  addCrate(cs, 840, 4080, 'military', 'blue');
  addCrate(cs, 840, 5240, 'syringe');
  addCrate(cs, 1480, 3260, 'wood');
  addCrate(cs, 1480, 4680, 'military', 'blue');
  addCrate(cs, 1020, 6260, 'military', 'purple');
  addCrate(cs, 1020, 6720, 'syringe');
  addCrate(cs, 680, 7380, 'military', 'green');
  // South: Alta / Shinjuku-dori / Isetan / 3-Chome
  addCrate(cs, 2560, 6720, 'wood');
  addCrate(cs, 3180, 6680, 'military', 'blue');
  addCrate(cs, 3980, 6720, 'syringe');
  addCrate(cs, 4880, 6760, 'military', 'purple');
  addCrate(cs, 5420, 6780, 'military', 'gold');
  addCrate(cs, 3060, 7560, 'wood');
  addCrate(cs, 4980, 7480, 'military', 'blue');
  addCrate(cs, 2000, 7020, 'wood');
  // East: Hanazono Shrine / Meiji-dori / Higashi-Shinjuku
  addCrate(cs, 6480, 5580, 'military', 'gold');
  addCrate(cs, 6480, 4860, 'syringe');
  addCrate(cs, 7000, 5140, 'military', 'purple');
  addCrate(cs, 7000, 3900, 'military', 'blue');
  addCrate(cs, 7000, 2540, 'wood');
  addCrate(cs, 7000, 1520, 'military', 'blue');
  addCrate(cs, 7000, 6780, 'military', 'green');
  addCrate(cs, 6080, 3660, 'wood');
  addCrate(cs, 6080, 6680, 'syringe');
  addCrate(cs, 7620, 3040, 'wood');
  addCrate(cs, 7620, 5800, 'military', 'purple');

  // Outer zombies (~42)
  const zs = map.zombieSpawns;
  addZombie(zs, 2460, 1800, 'walker');
  addZombie(zs, 3540, 1780, 'runner');
  addZombie(zs, 4640, 1800, 'walker');
  addZombie(zs, 5600, 1780, 'riot');
  addZombie(zs, 2720, 760, 'walker');
  addZombie(zs, 3840, 740, 'runner');
  addZombie(zs, 4440, 760, 'shrieker');
  addZombie(zs, 5400, 740, 'elite');
  addZombie(zs, 1700, 780, 'runner');
  addZombie(zs, 860, 1800, 'walker');
  addZombie(zs, 860, 2900, 'runner');
  addZombie(zs, 860, 4120, 'riot');
  addZombie(zs, 860, 5360, 'walker');
  addZombie(zs, 1480, 3600, 'walker');
  addZombie(zs, 1480, 4800, 'runner');
  addZombie(zs, 1020, 6360, 'shrieker');
  addZombie(zs, 1020, 6820, 'runner');
  addZombie(zs, 660, 7020, 'walker');
  addZombie(zs, 2600, 6720, 'walker');
  addZombie(zs, 3260, 6620, 'runner');
  addZombie(zs, 3380, 6820, 'elite');
  addZombie(zs, 4080, 6740, 'riot');
  addZombie(zs, 4820, 6760, 'runner');
  addZombie(zs, 5380, 6760, 'riot');
  addZombie(zs, 5580, 6860, 'walker');
  addZombie(zs, 3080, 7480, 'walker');
  addZombie(zs, 4980, 7460, 'runner');
  addZombie(zs, 6480, 5560, 'elite');
  addZombie(zs, 6480, 4820, 'shrieker');
  addZombie(zs, 6980, 5200, 'riot');
  addZombie(zs, 6980, 3860, 'walker');
  addZombie(zs, 6980, 2500, 'runner');
  addZombie(zs, 6980, 1620, 'walker');
  addZombie(zs, 7000, 6720, 'runner');
  addZombie(zs, 6100, 3600, 'walker');
  addZombie(zs, 6100, 6660, 'walker');
  addZombie(zs, 7560, 2980, 'runner');
  addZombie(zs, 7580, 5780, 'riot');
  addZombie(zs, 2100, 6680, 'walker');
  addZombie(zs, 4000, 7000, 'runner');
  addZombie(zs, 1800, 1780, 'walker');
  addZombie(zs, 6220, 1820, 'runner');

  // 10 named extraction candidates across all quadrants
  map.extractionCandidates = [
    { x: 3260, y: 6680, name: 'JR新宿駅東口・アルタ前' },
    { x: 5440, y: 6820, name: '新宿三丁目・伊勢丹前' },
    { x: 960, y: 5560, name: '新宿大ガード西・思い出横丁' },
    { x: 760, y: 3120, name: '西新宿・小滝橋通り' },
    { x: 1620, y: 760, name: 'JR新大久保駅前ガード' },
    { x: 4320, y: 740, name: '新大久保・イケメン通り北' },
    { x: 6980, y: 1780, name: '東新宿・職安明治交差点' },
    { x: 6500, y: 5620, name: '花園神社・明治通り大鳥居' },
    { x: 7000, y: 6780, name: '新宿五丁目・御苑大木戸口' },
    { x: 4000, y: 2520, name: '大久保公園・封鎖司令部' },
  ];

  // Unified visualTheme with coreCutoutRect so kabukicho_bg.webp shines inside 2000..6000!
  map.visualTheme = {
    baseColor: 0x191d24,
    archColor: 0x991b1b,
    archGlowColor: 0xff4d4d,
    coreCutoutRect: { x: 2000, y: 2000, w: 4000, h: 4000 },
    roads: [
      // Core Kabukicho translucent street overlays (shifted +2000)
      { rect: { x: 2048, y: 5340, w: 3904, h: 610 }, color: 0x2e3947, dashedAxis: 'h', dashColor: 0xe2e8f0 },
      { rect: { x: 3770, y: 4400, w: 460, h: 940 }, color: 0x313c4b, dashedAxis: 'v', dashColor: 0xf59e0b },
      { rect: { x: 3840, y: 3100, w: 320, h: 450 }, color: 0x313c4b, dashedAxis: 'v', dashColor: 0xf59e0b },
      // Outer Shinjuku boulevards
      { rect: { x: 48, y: 1640, w: WORLD_WIDTH - 96, h: 340 }, color: 0x29303b, dashedAxis: 'h', dashColor: 0xfde68a }, // 職安通り
      { rect: { x: 48, y: 620, w: WORLD_WIDTH - 96, h: 320 }, color: 0x2c2530, dashedAxis: 'h', dashColor: 0xf472b6 }, // 大久保通り
      { rect: { x: 3420, y: 940, w: 320, h: 720 }, color: 0x332833 }, // イケメン通り
      { rect: { x: 48, y: 5300, w: 2000, h: 560 }, color: 0x2c323e, dashedAxis: 'h', dashColor: 0xe2e8f0 }, // 大ガード〜靖国西
      { rect: { x: 5952, y: 5340, w: 2000, h: 560 }, color: 0x2c323e, dashedAxis: 'h', dashColor: 0xe2e8f0 }, // 靖国東
      { rect: { x: 6820, y: 48, w: 380, h: WORLD_HEIGHT - 96 }, color: 0x272d38, dashedAxis: 'v', dashColor: 0xfbbf24 }, // 明治通り
      { rect: { x: 740, y: 48, w: 360, h: WORLD_HEIGHT - 96 }, color: 0x272f38, dashedAxis: 'v', dashColor: 0x94a3b8 }, // 小滝橋通り
      { rect: { x: 48, y: 6600, w: WORLD_WIDTH - 96, h: 360 }, color: 0x2e2a33, dashedAxis: 'h', dashColor: 0x7dd3fc }, // 新宿通りホコ天
      { rect: { x: 1860, y: 5950, w: 280, h: 1700 }, color: 0x2c2c38 }, // 東口駅前線
      { rect: { x: 4800, y: 5950, w: 220, h: 1700 }, color: 0x2b2930 }, // 新宿三丁目縦線
    ],
    plazas: [
      { rect: { x: 3320, y: 3550, w: 1350, h: 900 }, color: 0x354254, gridColor: 0x64748b, gridStep: 54 }, // シネシティ
      { rect: { x: 3280, y: 2180, w: 1450, h: 920 }, color: 0x233530, gridColor: 0x34d399, gridStep: 60 }, // 大久保公園
      { rect: { x: 2880, y: 6420, w: 1120, h: 580 }, color: 0x2e3547, gridColor: 0x7dd3fc, gridStep: 48 }, // アルタ前広場
      { rect: { x: 6260, y: 5300, w: 460, h: 420 }, color: 0x3d2224, gridColor: 0xfca5a5, gridStep: 44 }, // 花園神社境内
    ],
    crosswalks: [
      { x: 3810, y: 5332, count: 14 },
      { x: 2860, y: 6620, count: 11, vertical: true },
      { x: 4820, y: 6620, count: 11, vertical: true },
      { x: 6840, y: 5380, count: 11 },
      { x: 3440, y: 1660, count: 10 },
    ],
    labels: [
      { text: '靖国通り — YASUKUNI-DORI', x: 4000, y: 5860, color: 0xcbd5e1 },
      { text: 'シネシティ広場', x: 4000, y: 4380, color: 0xfde68a },
      { text: 'トー横広場', x: 3430, y: 3900, color: 0xfda4af, size: 13 },
      { text: 'さくら通り', x: 4650, y: 4720, color: 0xf9a8d4, size: 13 },
      { text: '四季の路', x: 4740, y: 5230, color: 0x86efac, size: 12 },
      { text: 'ゴールデン街', x: 5360, y: 4360, color: 0xfdba74 },
      { text: 'バッティングセンター前', x: 4740, y: 3200, color: 0x7dd3fc, size: 12 },
      { text: '大久保公園 封鎖区', x: 4000, y: 3020, color: 0x6ee7b7 },
      // Outer district labels
      { text: '職安通り', x: 3960, y: 1810, color: 0xfde68a, size: 16 },
      { text: '新大久保コリアンタウン（大久保通り）', x: 4000, y: 780, color: 0xf9a8d4, size: 17 },
      { text: 'イケメン通り', x: 3580, y: 1320, color: 0xf472b6, size: 13 },
      { text: '新宿大ガード', x: 1230, y: 5580, color: 0xe2e8f0, size: 15 },
      { text: '思い出横丁', x: 1020, y: 6500, color: 0xfdba74, size: 15 },
      { text: '小滝橋通り', x: 920, y: 3620, color: 0xcbd5e1, size: 15 },
      { text: '新宿通り（アルタ前・ホコ天）', x: 3600, y: 6780, color: 0x7dd3fc, size: 16 },
      { text: '新宿三丁目・伊勢丹前', x: 5350, y: 6780, color: 0xfca5a5, size: 15 },
      { text: '明治通り', x: 7010, y: 3600, color: 0xfbbf24, size: 16 },
      { text: '花園神社', x: 6490, y: 5540, color: 0xfca5a5, size: 16 },
    ],
  };

  return sanitizeMapSpawns(map);
}

// ============================================================================
// 2. 渋谷（8000x8000 Open World around Scramble 2000..6000）
//    N: タワレコ・ファイヤー通り・NHK口・代々木公園ケヤキ並木
//    W: 奥渋（神山町）・円山町・神泉駅
//    S: 渋谷川（稲荷橋/並木橋）・JR新南口・セルリアン裏・R246大橋
//    E: 青山通り（青学前）・金王八幡宮・キャットストリート（斜向）
// ============================================================================
export function expandShibuyaOpenWorld(map: KabukichoMapData): KabukichoMapData {
  const add = createOuterAdder(map, 'shibuya_ow');
  map.landmarks ??= [];

  // Mount shibuya_bg.webp precisely inside the central 4000x4000 Scramble core
  map.backdrop = {
    url: './assets/shibuya_bg.webp',
    rect: { x: 2000, y: 2000, w: 4000, h: 4000 },
    alpha: 0.46,
  };
  if (map.visualTheme) {
    map.visualTheme.coreCutoutRect = { x: 2000, y: 2000, w: 4000, h: 4000 };
  }

  // Extend JR Yamanote viaduct N & S with 4 outer underpasses
  add(4320, 48, 220, 472, 'rail_viaduct', true, 'JR原宿方面高架');
  add(4320, 840, 220, 540, 'rail_viaduct', true, 'JR山手線（岸町）');
  add(4320, 1700, 220, 348, 'rail_viaduct', true, 'JR山手線（ファイヤー脇）');
  add(4320, 5952, 220, 428, 'rail_viaduct', true, 'JR新南口連絡高架');
  add(4320, 6700, 220, 500, 'rail_viaduct', true, 'JR山手線（並木橋）');
  add(4320, 7520, 220, 432, 'rail_viaduct', true, 'JR恵比寿方面高架');

  // NORTH: Fire-dori / Tower Records / NHK / Yoyogi Park
  add(3360, 1280, 620, 380, 'building', true, 'タワーレコード渋谷');
  add(2560, 1260, 520, 420, 'building', true, '渋谷区役所・公会堂');
  add(1740, 1200, 560, 440, 'building', true, 'NHK放送センター口');
  add(1760, 280, 1080, 520, 'building', true, '代々木公園（西林）');
  add(3240, 260, 820, 460, 'building', true, 'ケヤキ並木・イベント棟');
  add(4780, 1180, 620, 420, 'building', true, '渋谷消防署・ファイヤー北');
  add(5680, 340, 920, 500, 'building', true, '神宮前六丁目・表参道口');

  // WEST: Oku-Shibu / Kamiyama-cho / Shinsen Station
  add(1180, 2260, 580, 460, 'building', true, '奥渋（神山町商店街）');
  add(280, 2320, 620, 520, 'building', true, '富ヶ谷・東大裏');
  add(1180, 3160, 560, 540, 'building', true, '松濤美術館前');
  add(320, 3320, 580, 560, 'building', true, '京王井の頭線 神泉駅前');
  add(1180, 4120, 520, 560, 'building', true, '円山町・ライブハウス街');
  add(300, 4180, 580, 560, 'building', true, '道玄坂上交番西');
  add(340, 5260, 1220, 560, 'building', true, '大橋・池尻方面（R246西）');

  // SOUTH: Shibuya River (water with bridges), Shin-Minami, Cerulean back
  // Bridges: 並木橋 (x=4780..5080), 稲荷橋 (x=5900..6200)
  add(4540, 6680, 240, 260, 'water', false, '渋谷川（西）');
  add(5080, 6680, 820, 260, 'water', false, '渋谷川再生水路');
  add(6200, 6680, 1680, 260, 'water', false, '渋谷川（東・恵比寿）');
  add(3460, 6180, 640, 420, 'building', true, 'JR渋谷新南口・ホテル街');
  add(2260, 6220, 860, 440, 'building', true, 'セルリアンタワー南');
  add(2580, 7180, 1180, 520, 'building', true, '鶯谷町・鉢山町');
  add(4860, 7200, 920, 480, 'building', true, '渋谷東三丁目・明治南');
  add(6340, 7200, 1160, 480, 'building', true, '氷川神社方面・恵比寿北');

  // EAST: Aoyama-dori / Aoyama Gakuin / Konno Hachimangu / Cat Street
  add(6320, 3960, 420, 320, 'shrine', true, '金王八幡宮');
  add(6280, 2680, 920, 520, 'building', true, '青山通り・表参道西');
  add(7020, 3660, 780, 680, 'building', true, '青山学院大学キャンパス');
  add(6340, 4960, 840, 580, 'building', true, '渋谷二丁目・六本木通り');
  add(6420, 5940, 920, 480, 'building', true, '東一丁目・実践女子脇');
  add(7120, 1460, 680, 740, 'building', true, 'キャットストリート東街区');

  // Vehicles & barricades
  add(3800, 1020, 170, 56, 'riot_van', true);
  add(1920, 3940, 128, 50, 'car', true);
  add(5980, 4980, 170, 58, 'riot_van', true);
  add(4920, 6460, 124, 50, 'car', true);
  add(5940, 1980, 128, 50, 'car', true);

  map.zones.push(
    { id: 'yoyogi_fire', name: 'タワレコ・ファイヤー通り・代々木公園', en: 'FIRE-DORI / YOYOGI', rect: { x: 1600, y: 48, w: 4800, h: 1952 }, tint: 0x1a2826 },
    { id: 'okushibu', name: '奥渋（神山町）・神泉駅・円山町', en: 'OKUSHIBU / SHINSEN', rect: { x: 48, y: 2000, w: 1952, h: 4000 }, tint: 0x261f2b },
    { id: 'shibuya_river', name: '渋谷川・新南口・並木橋', en: 'SHIBUYA RIVER / SOUTH', rect: { x: 48, y: 6000, w: 7904, h: 1952 }, tint: 0x182530 },
    { id: 'aoyama_cat', name: '青山通り・金王八幡宮・キャットST', en: 'AOYAMA / CAT STREET', rect: { x: 6000, y: 2000, w: 1952, h: 4000 }, tint: 0x2b1e25 }
  );

  map.streetLights.push(
    { x: 3780, y: 1020, radius: 340, color: 0xfde047 },
    { x: 3000, y: 980, radius: 320, color: 0x6ee7b7 },
    { x: 1020, y: 3180, radius: 300, color: 0xa5b4fc },
    { x: 1020, y: 4720, radius: 300, color: 0xfb7185 },
    { x: 4920, y: 6680, radius: 320, color: 0x7dd3fc },
    { x: 6050, y: 6680, radius: 320, color: 0x38bdf8 },
    { x: 6530, y: 4380, radius: 340, color: 0xfca5a5 },
    { x: 6060, y: 1740, radius: 300, color: 0x34d399 }
  );

  map.landmarks.push(
    { x: 6530, y: 4320, radius: 24, kind: 'torii', label: '金王八幡宮鳥居', color: 0xdc2626 },
    { x: 3040, y: 880, radius: 28, kind: 'fountain', label: '代々木ケヤキ広場', color: 0x34d399 },
    { x: 3740, y: 1720, radius: 14, kind: 'queue_cones', label: 'タワレコ待機列', color: 0xfde047 },
    { x: 4920, y: 6810, radius: 18, kind: 'statue', label: '並木橋モニュメント', color: 0x7dd3fc }
  );

  const cs = map.crateSpawns;
  const zs = map.zombieSpawns;
  for (const [cx, cy, kind, minT] of [
    [3720, 1740, 'military', 'blue'], [3120, 960, 'military', 'purple'], [2460, 1020, 'syringe'],
    [4740, 960, 'wood'], [5580, 1520, 'military', 'blue'], [6240, 1180, 'military', 'gold'],
    [1640, 2940, 'wood'], [1000, 2940, 'military', 'green'], [1000, 3960, 'military', 'blue'],
    [1000, 4960, 'syringe'], [1820, 4980, 'military', 'purple'], [1820, 5820, 'wood'],
    [4920, 6460, 'military', 'green'], [6040, 6480, 'syringe'], [3660, 6920, 'military', 'blue'],
    [4180, 7420, 'military', 'purple'], [6120, 7180, 'wood'], [2160, 6880, 'military', 'green'],
    [6530, 4520, 'military', 'gold'], [6620, 3420, 'military', 'blue'], [6020, 3460, 'wood'],
    [7080, 4580, 'syringe'], [6860, 5740, 'military', 'purple'], [5980, 2400, 'military', 'green'],
    [1420, 1620, 'wood'], [4880, 620, 'military', 'blue'], [7320, 2320, 'wood'],
    [1680, 6680, 'military', 'green'], [5460, 7120, 'syringe'], [3280, 2400, 'military', 'blue'],
    [680, 5020, 'wood'], [7260, 6280, 'military', 'green'],
  ] as const) {
    addCrate(cs, cx, cy, kind, minT);
  }
  for (const [zx, zy, zt] of [
    [3720, 1620, 'runner'], [3120, 1080, 'elite'], [2380, 960, 'walker'], [4780, 940, 'riot'],
    [5560, 1440, 'runner'], [6140, 1280, 'walker'], [1620, 3020, 'walker'], [1040, 3040, 'runner'],
    [1040, 4000, 'shrieker'], [1040, 4880, 'riot'], [1780, 5060, 'runner'], [1820, 5780, 'walker'],
    [4920, 6500, 'runner'], [6040, 6460, 'walker'], [3660, 6900, 'riot'], [4140, 7380, 'elite'],
    [6120, 7180, 'runner'], [2200, 6860, 'walker'], [6520, 4560, 'elite'], [6640, 3440, 'riot'],
    [6040, 3460, 'walker'], [7080, 4640, 'shrieker'], [6860, 5720, 'runner'], [5980, 2380, 'walker'],
    [1460, 1580, 'walker'], [4880, 640, 'runner'], [7260, 2380, 'walker'], [1680, 6720, 'runner'],
    [5440, 7100, 'walker'], [3280, 2380, 'walker'], [720, 4960, 'runner'], [7240, 6340, 'walker'],
    [4680, 6500, 'walker'], [5760, 4940, 'runner'], [2780, 1820, 'walker'], [6120, 5580, 'riot'],
  ] as const) {
    addZombie(zs, zx, zy, zt);
  }

  map.extractionCandidates = [
    { x: 3060, y: 920, name: '代々木公園・ケヤキ並木' },
    { x: 4720, y: 680, name: 'ファイヤー通り北・原宿口' },
    { x: 6160, y: 1260, name: 'キャットストリート入口' },
    { x: 6530, y: 4540, name: '金王八幡宮・青山通り' },
    { x: 6040, y: 6680, name: '渋谷川・稲荷橋' },
    { x: 4920, y: 6820, name: '渋谷川・並木橋南' },
    { x: 3420, y: 6960, name: 'JR渋谷新南口' },
    { x: 1020, y: 4980, name: '神泉駅前・R246大橋口' },
    { x: 1020, y: 2960, name: '奥渋（神山町商店街）' },
    { x: 4960, y: 3180, name: 'MIYASHITA PARK北' },
  ];

  map.visualTheme!.roads.push(
    { rect: { x: 4560, y: 48, w: 260, h: 2000 }, color: 0x272a38, dashedAxis: 'v', dashColor: 0x34d399 }, // 明治通り北
    { rect: { x: 4560, y: 5952, w: 260, h: 2000 }, color: 0x272a38, dashedAxis: 'v', dashColor: 0x34d399 }, // 明治通り南
    { rect: { x: 48, y: 4820, w: 2000, h: 280 }, color: 0x262936, dashedAxis: 'h', dashColor: 0xfde68a }, // R246西
    { rect: { x: 5952, y: 4820, w: 2000, h: 280 }, color: 0x262936, dashedAxis: 'h', dashColor: 0xfde68a }, // 青山通り東
    { rect: { x: 3320, y: 680, w: 1220, h: 220 }, color: 0x2b293b, dashedAxis: 'h', dashColor: 0x38bdf8 }, // ファイヤー通り
    { rect: { x: 4780, y: 6400, w: 300, h: 720 }, color: 0x475569 }, // 並木橋
    { rect: { x: 5900, y: 6400, w: 300, h: 720 }, color: 0x475569 }, // 稲荷橋
    { rect: { x: 900, y: 2000, w: 260, h: 3100 }, color: 0x2b2436, dashedAxis: 'v', dashColor: 0xa5b4fc }, // 奥渋〜神泉
    { rect: { x: 48, y: 6380, w: 4500, h: 300 }, color: 0x272e3a }
  );
  map.visualTheme!.polyRoads?.push(
    makeDiagonalRoad(4820, 2000, 6280, 680, 220, 0x273532, 0x34d399), // キャットストリート
    makeDiagonalRoad(2320, 3280, 1020, 2720, 210, 0x30253a, 0xa5b4fc) // 奥渋延長
  );
  map.visualTheme!.labels.push(
    { text: '代々木公園・ケヤキ並木', x: 3060, y: 840, color: 0x6ee7b7, size: 17 },
    { text: 'ファイヤー通り・タワレコ', x: 3820, y: 1120, color: 0xfde047, size: 15 },
    { text: 'キャットストリート → 原宿', x: 5620, y: 1320, color: 0x34d399, size: 15 },
    { text: '奥渋（神山町）', x: 1020, y: 2880, color: 0xa5b4fc, size: 16 },
    { text: '神泉駅前', x: 1020, y: 3920, color: 0xfda4af, size: 15 },
    { text: '渋谷川（並木橋・稲荷橋）', x: 5480, y: 6810, color: 0x7dd3fc, size: 16 },
    { text: '青山通り・金王八幡宮', x: 6680, y: 4680, color: 0xfca5a5, size: 16 }
  );

  return sanitizeMapSpawns(map);
}

// ============================================================================
// 3. 東京駅（8000x8000 Open World around Marunouchi/Yaesu 2000..6000）
//    W: 皇居外苑大広場・二重橋（内濠）・楠木正成像・桜田門
//    N: 日本橋川（鎌倉橋・常盤橋・一石橋・日本橋）・常盤橋公園・大手町
//    E: 日本橋（麒麟の翼像）・日本橋三越（赤レンガ）・高島屋・兜町東証円筒ホール
//    S: 東京国際フォーラム（ガラス棟アーケード）・有楽町北ガード・馬場先南
// ============================================================================
export function expandTokyoOpenWorld(map: KabukichoMapData): KabukichoMapData {
  const add = createOuterAdder(map, 'tokyo_ow');
  map.landmarks ??= [];

  // Mount tokyo_bg.webp precisely inside the central 4000x4000 Marunouchi/Yaesu core
  map.backdrop = {
    url: './assets/tokyo_bg.webp',
    rect: { x: 2000, y: 2000, w: 4000, h: 4000 },
    alpha: 0.46,
  };
  if (map.visualTheme) {
    map.visualTheme.coreCutoutRect = { x: 2000, y: 2000, w: 4000, h: 4000 };
  }

  // Extend Shinkansen/JR viaduct N & S
  add(4210, 48, 220, 452, 'rail_viaduct', true, 'JR神田方面高架');
  add(4210, 820, 220, 600, 'rail_viaduct', true, '新幹線・神田南');
  add(4210, 1740, 220, 308, 'rail_viaduct', true, 'JR大手町高架');
  add(4210, 5952, 220, 288, 'rail_viaduct', true, '新幹線・有楽町北');
  add(4210, 6560, 220, 560, 'rail_viaduct', true, 'JR有楽町駅ホーム');
  add(4210, 7440, 220, 512, 'rail_viaduct', true, 'JR新橋方面高架');

  // NORTH: Nihombashi River (E-W water at y=1120..1360) with 4 stone bridges!
  //   鎌倉橋 x=2680..2940, 常盤橋 x=3820..4080, 一石橋 x=4940..5200, 日本橋 x=6120..6400
  add(48, 1120, 2632, 240, 'water', false, '日本橋川（西）');
  add(2940, 1120, 880, 240, 'water', false, '日本橋川（大手町）');
  add(4080, 1120, 860, 240, 'water', false, '日本橋川（常盤）');
  add(5200, 1120, 920, 240, 'water', false, '日本橋川（一石）');
  add(6400, 1120, 1552, 240, 'water', false, '日本橋川（東・兜町）');

  // Tokiwabashi Park & Otemachi towers
  add(3120, 1460, 560, 360, 'red_brick', true, '常盤橋門跡（赤レンガ）');
  add(2920, 360, 780, 520, 'building', true, '大手町フィナンシャル');
  add(4760, 360, 760, 520, 'building', true, '神田・室町北');

  // WEST: Imperial Palace Gaien & Inner Moat / Nijubashi
  add(48, 2240, 620, 1420, 'water', false, '皇居内濠（北）');
  add(48, 4080, 620, 1780, 'water', false, '皇居内濠・二重橋濠');
  add(1020, 2320, 780, 640, 'building', true, '皇居外苑・黒松林北');
  add(1020, 4920, 780, 640, 'building', true, '皇居外苑・黒松林南');
  add(2080, 6080, 320, 980, 'water', false, '凱旋濠・日比谷通り濠');
  add(2080, 7380, 320, 572, 'water', false, '日比谷濠（南端）');

  // EAST: Nihombashi Mitsukoshi, Takashimaya, Kabutocho TSE
  add(6480, 1560, 680, 480, 'red_brick', true, '日本橋三越本店');
  add(6480, 2680, 680, 480, 'building', true, '日本橋高島屋S.C.');
  add(6560, 4240, 240, 240, 'cylinder_tower', true, '東京証券取引所（兜町円筒）');
  add(6480, 5020, 720, 520, 'building', true, '茅場町・八丁堀北');
  add(6480, 6160, 780, 580, 'building', true, '京橋・宝町東');
  add(7360, 3620, 520, 860, 'building', true, '茅場町オフィス街');

  // SOUTH: Tokyo International Forum & Yurakucho
  add(2780, 6180, 940, 420, 'building', true, '東京国際フォーラム（ガラス棟）');
  add(2780, 7040, 860, 560, 'building', true, '有楽町イトシア・マリオン北');
  add(4780, 6180, 920, 460, 'building', true, '京橋スクエアガーデン');
  add(4780, 7080, 920, 520, 'building', true, '銀座一丁目北街区');

  // Vehicles & barricades
  add(1240, 3860, 128, 50, 'car', true);
  add(3940, 1540, 174, 62, 'riot_van', true);
  add(6260, 2120, 168, 58, 'riot_van', true);
  add(3140, 6780, 128, 50, 'car', true);
  add(6260, 3840, 122, 48, 'car', true);

  map.zones.push(
    { id: 'imperial_outer', name: '皇居外苑大広場・二重橋・楠木像', en: 'NIJUBASHI / GAIEN', rect: { x: 48, y: 2000, w: 1952, h: 4000 }, tint: 0x142620 },
    { id: 'nihombashi_river', name: '日本橋川・常盤橋公園・大手町', en: 'NIHONBASHI RIVER / TOKIWA', rect: { x: 48, y: 48, w: 7904, h: 1952 }, tint: 0x162430 },
    { id: 'nihombashi_east', name: '日本橋三越・高島屋・兜町東証', en: 'NIHONBASHI / KABUTOCHO', rect: { x: 6000, y: 2000, w: 1952, h: 4000 }, tint: 0x26201e },
    { id: 'intl_forum', name: '東京国際フォーラム・京橋・有楽町', en: 'FORUM / KYOBASHI', rect: { x: 48, y: 6000, w: 7904, h: 1952 }, tint: 0x1f2633 }
  );

  map.streetLights.push(
    { x: 1400, y: 3880, radius: 340, color: 0xfde68a },
    { x: 1400, y: 4540, radius: 320, color: 0x86efac },
    { x: 3940, y: 1240, radius: 340, color: 0x7dd3fc },
    { x: 6260, y: 1240, radius: 360, color: 0xfbbf24 },
    { x: 6260, y: 2620, radius: 320, color: 0xfca5a5 },
    { x: 6680, y: 4620, radius: 320, color: 0x38bdf8 },
    { x: 3240, y: 6760, radius: 360, color: 0xe0f2fe },
    { x: 5240, y: 6780, radius: 300, color: 0xfde68a }
  );

  map.landmarks.push(
    { x: 1480, y: 4640, radius: 24, kind: 'statue', label: '楠木正成像', color: 0xfbbf24 },
    { x: 820, y: 3880, radius: 28, kind: 'fountain', label: '二重橋 石橋', color: 0x7dd3fc },
    { x: 6260, y: 1420, radius: 22, kind: 'statue', label: '日本橋 麒麟の翼', color: 0xfde047 },
    { x: 3940, y: 1620, radius: 18, kind: 'statue', label: '渋沢栄一像', color: 0xfca5a5 },
    { x: 6680, y: 4360, radius: 16, kind: 'clock_tower', label: '東証リング', color: 0x38bdf8 }
  );

  const cs = map.crateSpawns;
  const zs = map.zombieSpawns;
  for (const [cx, cy, kind, minT] of [
    [1380, 3860, 'military', 'blue'], [1480, 4420, 'syringe'], [1820, 3420, 'wood'],
    [1820, 5240, 'military', 'green'], [2820, 1540, 'military', 'green'], [3940, 1580, 'military', 'purple'],
    [5060, 1540, 'syringe'], [6260, 1560, 'military', 'gold'], [6260, 820, 'military', 'blue'],
    [3940, 820, 'wood'], [6260, 2380, 'military', 'purple'], [6260, 3360, 'wood'],
    [6680, 4680, 'military', 'gold'], [6260, 5360, 'syringe'], [7160, 3360, 'military', 'blue'],
    [7160, 5860, 'wood'], [3240, 6780, 'military', 'blue'], [3960, 6780, 'syringe'],
    [5220, 6780, 'military', 'purple'], [2580, 7220, 'wood'], [5660, 7420, 'military', 'green'],
    [1420, 6680, 'military', 'blue'], [2780, 2420, 'wood'], [5460, 2240, 'military', 'green'],
    [7180, 2200, 'wood'], [1880, 1680, 'military', 'green'], [4660, 1680, 'wood'],
    [4660, 6460, 'military', 'blue'], [6240, 6760, 'wood'], [1180, 3260, 'military', 'green'],
  ] as const) {
    addCrate(cs, cx, cy, kind, minT);
  }
  for (const [zx, zy, zt] of [
    [1380, 3860, 'walker'], [1480, 4440, 'riot'], [1820, 3420, 'runner'], [1820, 5240, 'walker'],
    [2820, 1540, 'walker'], [3940, 1580, 'elite'], [5060, 1540, 'runner'], [6260, 1560, 'elite'],
    [6260, 820, 'riot'], [3940, 820, 'walker'], [6260, 2380, 'runner'], [6260, 3360, 'walker'],
    [6680, 4680, 'riot'], [6260, 5360, 'shrieker'], [7160, 3360, 'runner'], [7160, 5860, 'walker'],
    [3240, 6780, 'runner'], [3960, 6780, 'riot'], [5220, 6780, 'walker'], [2580, 7220, 'walker'],
    [5660, 7420, 'runner'], [1420, 6680, 'shrieker'], [2780, 2420, 'walker'], [5460, 2240, 'runner'],
    [7180, 2200, 'walker'], [1880, 1680, 'runner'], [4660, 1680, 'walker'], [4660, 6460, 'riot'],
    [6240, 6760, 'walker'], [1180, 3260, 'runner'], [6040, 3960, 'walker'], [2640, 6500, 'runner'],
    [6260, 4240, 'walker'], [3240, 1860, 'runner'], [4540, 6400, 'walker'], [4540, 1600, 'walker'],
  ] as const) {
    addZombie(zs, zx, zy, zt);
  }

  map.extractionCandidates = [
    { x: 1420, y: 3880, name: '皇居外苑・二重橋前' },
    { x: 1480, y: 4860, name: '楠木正成像広場' },
    { x: 3940, y: 1580, name: '常盤橋公園・赤レンガ門' },
    { x: 6260, y: 1520, name: '日本橋（麒麟の翼像）' },
    { x: 6260, y: 3240, name: '日本橋三越・高島屋前' },
    { x: 6680, y: 4720, name: '兜町・東京証券取引所' },
    { x: 6260, y: 6780, name: '京橋・八丁堀連絡口' },
    { x: 3260, y: 6780, name: '東京国際フォーラム広場' },
    { x: 5260, y: 6780, name: '京橋スクエアガーデン' },
    { x: 5260, y: 4000, name: '東京ミッドタウン八重洲' },
  ];

  map.visualTheme!.roads.push(
    { rect: { x: 680, y: 3760, w: 1368, h: 480 }, color: 0x3b3329, dashedAxis: 'h', dashColor: 0xfbbf24 }, // 行幸通り西
    { rect: { x: 2400, y: 48, w: 340, h: 7904 }, color: 0x262d36, dashedAxis: 'v', dashColor: 0xe2e8f0 }, // 内堀通り・日比谷通り
    { rect: { x: 6120, y: 48, w: 280, h: 7904 }, color: 0x332f2b, dashedAxis: 'v', dashColor: 0xfde047 }, // 中央通り（日本橋）
    { rect: { x: 2680, y: 1000, w: 260, h: 480 }, color: 0x475569 }, // 鎌倉橋
    { rect: { x: 3820, y: 1000, w: 260, h: 480 }, color: 0x5c4632 }, // 常盤橋
    { rect: { x: 4940, y: 1000, w: 260, h: 480 }, color: 0x475569 }, // 一石橋
    { rect: { x: 2400, y: 6640, w: 5552, h: 300 }, color: 0x2c3442, dashedAxis: 'h', dashColor: 0x7dd3fc }, // 鍛冶橋・フォーラム線
    { rect: { x: 48, y: 3800, w: 1000, h: 360 }, color: 0x475569 } // 二重橋石橋
  );
  map.visualTheme!.arcades?.push({
    rect: { x: 2780, y: 6600, w: 940, h: 340 },
    roofColor: 0xbae6fd,
    ribColor: 0xffffff,
    label: '東京国際フォーラム ガラス棟',
  });
  map.visualTheme!.labels.push(
    { text: '皇居外苑・二重橋', x: 1380, y: 3980, color: 0x86efac, size: 17 },
    { text: '日本橋川（常盤橋・日本橋）', x: 5120, y: 1240, color: 0x7dd3fc, size: 17 },
    { text: '日本橋三越・高島屋', x: 6780, y: 2360, color: 0xfde047, size: 16 },
    { text: '兜町・東証', x: 6680, y: 4580, color: 0x38bdf8, size: 15 },
    { text: '東京国際フォーラム', x: 3260, y: 6770, color: 0xe0f2fe, size: 16 }
  );

  return sanitizeMapSpawns(map);
}

// ============================================================================
// 4. 銀座（8000x8000 Open World around 4-Chome 2000..6000）
//    W: 日比谷ゴジラ広場（シャンテ）・帝国ホテル・日比谷公園（大噴水・心字池）
//    N: 有楽町交通会館・銀座一丁目・京橋中央通り
//    E: 築地本願寺・築地場外市場迷路・勝鬨橋西詰（隅田川）
//    S: 新橋駅SL広場・烏森口飲み屋街・汐留シオサイト
// ============================================================================
export function expandGinzaOpenWorld(map: KabukichoMapData): KabukichoMapData {
  const add = createOuterAdder(map, 'ginza_ow');
  map.landmarks ??= [];

  // Mount ginza_bg.webp precisely inside the central 4000x4000 Ginza 4-chome core
  map.backdrop = {
    url: './assets/ginza_bg.webp',
    rect: { x: 2000, y: 2000, w: 4000, h: 4000 },
    alpha: 0.46,
  };
  if (map.visualTheme) {
    map.visualTheme.coreCutoutRect = { x: 2000, y: 2000, w: 4000, h: 4000 };
  }

  // Extend Yurakucho red-brick viaduct N & S
  add(2280, 48, 220, 492, 'red_brick', true, '東京寄り赤レンガ高架');
  add(2280, 860, 220, 520, 'red_brick', true, '有楽町国際ビル高架');
  add(2280, 1700, 220, 348, 'red_brick', true, '有楽町駅前高架');
  add(2280, 5952, 220, 368, 'red_brick', true, '新橋北赤レンガ高架');
  add(2280, 6640, 220, 520, 'red_brick', true, 'JR新橋駅ホーム');
  add(2280, 7480, 220, 472, 'red_brick', true, '浜松町方面高架');

  // WEST: Hibiya Godzilla Square, Imperial Hotel, Hibiya Park
  add(1420, 2860, 460, 380, 'building', true, '日比谷シャンテ・ミッドタウン');
  add(1420, 4340, 520, 480, 'building', true, '帝国ホテル東京');
  add(280, 2560, 720, 460, 'water', false, '心字池（日比谷公園）');
  add(280, 4380, 640, 580, 'building', true, '日比谷野音・公園森');
  add(280, 5360, 720, 520, 'building', true, '内幸町オフィス棟');
  add(1380, 1280, 520, 520, 'building', true, '東京會舘・丸の内南');

  // NORTH: Yurakucho Kotsu Kaikan, Ginza 1-Chome, Kyobashi
  add(2720, 1200, 540, 460, 'building', true, '有楽町交通会館');
  add(3460, 1180, 480, 460, 'building', true, '銀座一丁目・柳通り');
  add(4260, 1180, 520, 460, 'building', true, '京橋・警察博物館前');
  add(5120, 1180, 720, 460, 'building', true, '宝町・昭和通り北');
  add(3360, 340, 1240, 480, 'building', true, '京橋中央通り街区');

  // EAST: Tsukiji Hongwan-ji, Tsukiji Outer Market maze, Sumida River & Kachidoki
  add(6180, 3780, 540, 420, 'shrine', true, '築地本願寺');
  // Tsukiji Outer Market narrow fish-alley grid (corridors >=165px)
  add(6180, 4440, 210, 210, 'building', true, '場外もんぜき');
  add(6560, 4440, 210, 210, 'building', true, '魚河岸横丁');
  add(6180, 4820, 210, 210, 'building', true, '波除通り北');
  add(6560, 4820, 210, 210, 'building', true, '場外市場東');
  add(6180, 2460, 620, 520, 'building', true, '新富町・中央区役所');
  add(6180, 5480, 560, 560, 'building', true, '旧築地市場跡（再開発）');
  // Sumida River eastern border
  add(7380, 48, 572, 3140, 'water', false, '隅田川（勝鬨北）');
  add(7380, 3660, 572, 4292, 'water', false, '隅田川（勝鬨南）');

  // SOUTH: Shimbashi SL Square, Karasumori Shrine, Shiodome Siosite
  add(1620, 6460, 360, 320, 'shrine', true, '烏森神社・飲み屋街');
  add(2860, 6160, 640, 420, 'building', true, 'ニュー新橋ビル');
  add(2860, 7040, 760, 540, 'building', true, '汐留シオサイト（日テレ前）');
  add(4040, 6220, 740, 460, 'building', true, '汐留シティセンター');
  add(4040, 7080, 780, 520, 'building', true, '浜離宮アプローチ');
  add(5240, 6280, 740, 520, 'building', true, '銀座東八丁目・市場橋');

  // Tactical vehicles
  add(1540, 3540, 128, 50, 'car', true);
  add(2680, 6500, 174, 62, 'riot_van', true);
  add(6980, 3420, 168, 58, 'riot_van', true);
  add(3960, 1760, 128, 50, 'car', true);
  add(6460, 4340, 122, 48, 'car', true);

  map.zones.push(
    { id: 'hibiya_park', name: '日比谷公園・ゴジラ広場・帝国ホテル', en: 'HIBIYA PARK / GODZILLA', rect: { x: 48, y: 2000, w: 1952, h: 4000 }, tint: 0x162620 },
    { id: 'kyobashi_north', name: '有楽町交通会館・銀座一丁目・京橋', en: 'YURAKUCHO / KYOBASHI', rect: { x: 48, y: 48, w: 7904, h: 1952 }, tint: 0x24211f },
    { id: 'tsukiji_east', name: '築地本願寺・場外市場・勝鬨橋西詰', en: 'TSUKIJI / KACHIDOKI', rect: { x: 6000, y: 2000, w: 1952, h: 4000 }, tint: 0x281e1c },
    { id: 'shimbashi_sl', name: '新橋SL広場・烏森・汐留シオサイト', en: 'SHIMBASHI SL / SHIODOME', rect: { x: 48, y: 6000, w: 7904, h: 1952 }, tint: 0x262028 }
  );

  map.streetLights.push(
    { x: 1620, y: 3420, radius: 340, color: 0x38bdf8 },
    { x: 760, y: 3560, radius: 360, color: 0x7dd3fc },
    { x: 3960, y: 1760, radius: 340, color: 0xfde047 },
    { x: 6440, y: 3500, radius: 340, color: 0xfca5a5 },
    { x: 7160, y: 3420, radius: 340, color: 0x93c5fd },
    { x: 6460, y: 4680, radius: 300, color: 0xfdba74 },
    { x: 2660, y: 6500, radius: 360, color: 0xfbbf24 },
    { x: 3960, y: 6820, radius: 320, color: 0xfde68a }
  );

  map.landmarks.push(
    { x: 1640, y: 3360, radius: 30, kind: 'godzilla', label: '日比谷ゴジラ像', color: 0x38bdf8 },
    { x: 780, y: 3560, radius: 38, kind: 'fountain', label: '日比谷公園大噴水', color: 0x7dd3fc },
    { x: 2660, y: 6320, radius: 22, kind: 'statue', label: '新橋 SL（C11蒸気機関車）', color: 0xfbbf24 },
    { x: 6080, y: 3980, radius: 24, kind: 'torii', label: '築地本願寺正門', color: 0xf59e0b },
    { x: 1980, y: 6600, radius: 18, kind: 'torii', label: '烏森神社鳥居', color: 0xdc2626 }
  );

  const cs = map.crateSpawns;
  const zs = map.zombieSpawns;
  for (const [cx, cy, kind, minT] of [
    [1640, 3660, 'military', 'purple'], [780, 3860, 'military', 'blue'], [1140, 4660, 'syringe'],
    [1140, 2940, 'wood'], [1620, 5240, 'military', 'green'], [2960, 1780, 'wood'],
    [3960, 1780, 'military', 'blue'], [4960, 1780, 'syringe'], [6120, 1780, 'military', 'purple'],
    [3960, 960, 'military', 'gold'], [6420, 3440, 'military', 'purple'], [7080, 3420, 'military', 'gold'],
    [6460, 4680, 'syringe'], [6460, 5140, 'wood'], [6920, 4880, 'military', 'blue'],
    [6920, 2920, 'wood'], [2680, 6660, 'military', 'blue'], [3820, 6820, 'syringe'],
    [4960, 6820, 'military', 'purple'], [1960, 6880, 'military', 'green'], [3820, 7420, 'wood'],
    [5220, 7280, 'military', 'blue'], [6280, 6460, 'wood'], [1920, 1680, 'military', 'green'],
    [660, 5260, 'wood'], [6980, 5780, 'military', 'purple'], [5020, 820, 'wood'],
    [2960, 820, 'military', 'green'], [1040, 6420, 'wood'], [6860, 2120, 'military', 'green'],
  ] as const) {
    addCrate(cs, cx, cy, kind, minT);
  }
  for (const [zx, zy, zt] of [
    [1640, 3680, 'elite'], [780, 3840, 'walker'], [1140, 4660, 'runner'], [1140, 2940, 'walker'],
    [1620, 5240, 'riot'], [2960, 1780, 'walker'], [3960, 1780, 'runner'], [4960, 1780, 'walker'],
    [6120, 1780, 'riot'], [3960, 960, 'runner'], [6420, 3440, 'elite'], [7080, 3420, 'riot'],
    [6460, 4680, 'runner'], [6460, 5140, 'shrieker'], [6920, 4880, 'walker'], [6920, 2920, 'walker'],
    [2680, 6660, 'runner'], [3820, 6820, 'riot'], [4960, 6820, 'walker'], [1960, 6880, 'shrieker'],
    [3820, 7420, 'runner'], [5220, 7280, 'walker'], [6280, 6460, 'walker'], [1920, 1680, 'runner'],
    [660, 5260, 'walker'], [6980, 5780, 'runner'], [5020, 820, 'walker'], [2960, 820, 'runner'],
    [1040, 6420, 'walker'], [6860, 2120, 'walker'], [1480, 4040, 'runner'], [3960, 6280, 'walker'],
    [6080, 3420, 'runner'], [2580, 6260, 'walker'], [5460, 3420, 'runner'], [4540, 1680, 'walker'],
  ] as const) {
    addZombie(zs, zx, zy, zt);
  }

  map.extractionCandidates = [
    { x: 1640, y: 3680, name: '日比谷ゴジラ広場' },
    { x: 780, y: 3920, name: '日比谷公園・大噴水' },
    { x: 2680, y: 1780, name: '有楽町交通会館前' },
    { x: 3960, y: 1020, name: '京橋・銀座一丁目' },
    { x: 6160, y: 3420, name: '築地本願寺正門' },
    { x: 7160, y: 3420, name: '勝鬨橋西詰（隅田川）' },
    { x: 6460, y: 5220, name: '築地場外市場・波除口' },
    { x: 2680, y: 6680, name: '新橋駅 SL広場' },
    { x: 4040, y: 6860, name: '汐留シオサイト広場' },
    { x: 4520, y: 4480, name: 'GINZA SIX あづま通り' },
  ];

  map.visualTheme!.roads.push(
    { rect: { x: 48, y: 3220, w: 2000, h: 400 }, color: 0x2e2b29, dashedAxis: 'h', dashColor: 0xe2e8f0 }, // 晴海通り西（日比谷）
    { rect: { x: 5952, y: 3220, w: 2000, h: 400 }, color: 0x2e2b29, dashedAxis: 'h', dashColor: 0xfde047 }, // 晴海通り東（勝鬨橋）
    { rect: { x: 3720, y: 48, w: 480, h: 2000 }, color: 0x35312b, dashedAxis: 'v', dashColor: 0xfef08a }, // 中央通り北（京橋）
    { rect: { x: 3720, y: 5952, w: 480, h: 2000 }, color: 0x35312b, dashedAxis: 'v', dashColor: 0xfef08a }, // 中央通り南（新橋）
    { rect: { x: 4780, y: 48, w: 300, h: 2000 }, color: 0x262930, dashedAxis: 'v', dashColor: 0x94a3b8 }, // 昭和通り北
    { rect: { x: 4780, y: 5952, w: 300, h: 2000 }, color: 0x262930, dashedAxis: 'v', dashColor: 0x94a3b8 }, // 昭和通り南
    { rect: { x: 1120, y: 120, w: 260, h: 7760 }, color: 0x2a2d36, dashedAxis: 'v', dashColor: 0x7dd3fc }, // 日比谷通り
    { rect: { x: 48, y: 6680, w: 7904, h: 320 }, color: 0x2c282a, dashedAxis: 'h', dashColor: 0xfbbf24 } // 新橋・汐留大通り
  );
  map.visualTheme!.labels.push(
    { text: '日比谷公園・帝国ホテル', x: 1080, y: 4220, color: 0x86efac, size: 17 },
    { text: '築地本願寺・場外市場', x: 6480, y: 4320, color: 0xfdba74, size: 16 },
    { text: '隅田川・勝鬨橋西詰 →', x: 7060, y: 3120, color: 0x7dd3fc, size: 15 },
    { text: '新橋SL広場・汐留', x: 3280, y: 6780, color: 0xfbbf24, size: 17 },
    { text: '有楽町交通会館・京橋', x: 3960, y: 1780, color: 0xfef08a, size: 16 }
  );

  return sanitizeMapSpawns(map);
}
