import { WORLD_WIDTH } from '../../shared/constants';
import type { KabukichoMapData } from '../KabukichoMap';
import {
  addCrate,
  addZombie,
  createOuterAdder,
  sanitizeMapSpawns,
} from './mapUtils';

// ============================================================================
// 5. 吉祥寺駅（8000x8000 Open World around Sunroad/Inokashira 2000..6000）
//    N: 五日市街道・武蔵野八幡宮・成蹊大学ケヤキ並木参道＆正門時計塔
//    W: 中道通り奥・吉祥寺西公園・井の頭自然文化園
//    S: 玉川上水（万助橋/むらさき橋）・三鷹の森ジブリ美術館前・西園トラック
//    E: 吉祥寺シアター・末広通り・京王井の頭線 井の頭公園駅（ひょうたん橋）
// ============================================================================
export function expandKichijojiOpenWorld(map: KabukichoMapData): KabukichoMapData {
  const add = createOuterAdder(map, 'kichijoji_ow');
  map.landmarks ??= [];

  // Mount kichijoji_bg.webp precisely inside the central 4000x4000 Sunroad core
  map.backdrop = {
    url: './assets/kichijoji_bg.webp',
    rect: { x: 2000, y: 2000, w: 4000, h: 4000 },
    alpha: 0.46,
  };
  if (map.visualTheme) {
    map.visualTheme.coreCutoutRect = { x: 2000, y: 2000, w: 4000, h: 4000 };
  }

  // Extend JR Chuo / Inokashira viaduct W & E across 8000px
  // Outer underpasses: 三鷹寄りガード (x=1120..1400), 西荻窪寄りガード (x=6540..6820)
  add(48, 4060, 1072, 210, 'rail_viaduct', true, 'JR中央線高架（三鷹側）');
  add(1400, 4060, 648, 210, 'rail_viaduct', true, 'JR吉祥寺西高架');
  add(5952, 4060, 588, 210, 'rail_viaduct', true, 'JR吉祥寺東高架');
  add(6820, 4060, 1132, 210, 'rail_viaduct', true, 'JR中央線（西荻方面）');

  // NORTH: Itsukaichi-kaido, Musashino Hachimangu, Seikei University
  add(4420, 1280, 380, 300, 'shrine', true, '武蔵野八幡宮 本殿');
  add(2580, 940, 560, 560, 'building', true, '成蹊大学 本館');
  add(3460, 940, 540, 540, 'building', true, '成蹊学園 講堂・図書館');
  add(2120, 220, 1680, 420, 'building', true, '成蹊グラウンド・北林');
  add(5120, 1080, 740, 480, 'building', true, '吉祥寺東町・女子大通り');
  add(5120, 240, 1180, 520, 'building', true, '善福寺公園方面住宅街');
  add(920, 1060, 1160, 520, 'building', true, '吉祥寺北町・中道北');

  // WEST: Nakamichi-dori extension, Nishi Park, Inokashira Zoo
  add(840, 2940, 760, 520, 'building', true, '中道通り奥・雑貨街');
  add(240, 2160, 640, 560, 'building', true, '吉祥寺西公園・三鷹北');
  add(260, 4560, 780, 640, 'building', true, '井の頭自然文化園（動物園）');
  add(1240, 4660, 560, 480, 'building', true, '彫刻園・資料館');
  add(280, 5480, 1120, 480, 'building', true, '玉川上水北遊歩道');

  // SOUTH: Tamagawa Josui waterway (bridges at 万助橋 x=2460..2780, むらさき橋 x=3960..4280)
  add(48, 6340, 2412, 220, 'water', false, '玉川上水（西）');
  add(2780, 6340, 1180, 220, 'water', false, '玉川上水（風の散歩道）');
  add(4280, 6340, 3672, 220, 'water', false, '玉川上水（東）');
  // Ghibli Museum area & Inokashira West Park track
  add(2420, 6820, 320, 320, 'cylinder_tower', true, '三鷹の森美術館（受付塔）');
  add(2960, 6860, 640, 520, 'building', true, '三鷹下連雀・森の展示棟');
  add(4220, 6860, 1080, 520, 'building', true, '井の頭公園西園・競技場');
  add(5620, 6880, 1120, 520, 'building', true, '明星学園方面');

  // EAST: Kichijoji Theater, Suehiro-dori, Inokashira-koen Station
  add(6320, 2940, 740, 480, 'building', true, '吉祥寺シアター・東棟');
  add(7220, 2440, 560, 1220, 'building', true, '吉祥寺本町東・西荻西');
  add(6320, 4640, 720, 480, 'building', true, '末広通り商店街');
  add(6320, 5480, 620, 440, 'building', true, '井の頭公園駅（京王）');
  add(7180, 4660, 620, 1180, 'building', true, '神田川沿い住宅街');

  // Vehicles
  add(3320, 1840, 174, 62, 'riot_van', true);
  add(4620, 1900, 128, 50, 'car', true);
  add(1260, 3760, 124, 50, 'car', true);
  add(6680, 3760, 168, 56, 'riot_van', true);
  add(2620, 6160, 124, 50, 'car', true);

  map.zones.push(
    { id: 'seikei_hachiman', name: '武蔵野八幡宮・成蹊大学ケヤキ参道', en: 'SEIKEI / HACHIMANGU', rect: { x: 48, y: 48, w: 7904, h: 1952 }, tint: 0x1a2822 },
    { id: 'kichijoji_west', name: '中道通り奥・井の頭自然文化園', en: 'NAKAMICHI / ZOO WEST', rect: { x: 48, y: 2000, w: 1952, h: 4000 }, tint: 0x1d2924 },
    { id: 'tamagawa_ghibli', name: '玉川上水・三鷹の森・西園広場', en: 'TAMAGAWA JOSUI / WEST PARK', rect: { x: 48, y: 6000, w: 7904, h: 1952 }, tint: 0x172b28 },
    { id: 'kichijoji_east', name: '吉祥寺シアター・末広通り・公園駅', en: 'THEATER / SUEHIRO / PARK STA', rect: { x: 6000, y: 2000, w: 1952, h: 4000 }, tint: 0x242a2e }
  );

  map.streetLights.push(
    { x: 3320, y: 1720, radius: 340, color: 0x6ee7b7 },
    { x: 4610, y: 1680, radius: 340, color: 0xfca5a5 },
    { x: 1260, y: 3740, radius: 300, color: 0xfde68a },
    { x: 1120, y: 5260, radius: 320, color: 0x86efac },
    { x: 2620, y: 6340, radius: 340, color: 0x7dd3fc },
    { x: 4120, y: 6340, radius: 340, color: 0x38bdf8 },
    { x: 6680, y: 3740, radius: 320, color: 0xfbbf24 },
    { x: 6680, y: 5260, radius: 320, color: 0x34d399 }
  );

  map.landmarks.push(
    { x: 4610, y: 1660, radius: 24, kind: 'torii', label: '武蔵野八幡宮鳥居', color: 0xdc2626 },
    { x: 3320, y: 1580, radius: 22, kind: 'clock_tower', label: '成蹊正門時計塔', color: 0x6ee7b7 },
    { x: 2620, y: 6980, radius: 18, kind: 'statue', label: '三鷹の森 案内像', color: 0xfde047 },
    { x: 6180, y: 5620, radius: 18, kind: 'statue', label: 'ひょうたん橋', color: 0x7dd3fc }
  );

  const cs = map.crateSpawns;
  const zs = map.zombieSpawns;
  for (const [cx, cy, kind, minT] of [
    [3320, 1740, 'military', 'blue'], [4610, 1780, 'military', 'purple'], [5660, 1780, 'wood'],
    [2240, 1760, 'syringe'], [4120, 1080, 'military', 'gold'], [1780, 1760, 'wood'],
    [1260, 3680, 'military', 'green'], [1260, 4440, 'syringe'], [1120, 5260, 'military', 'blue'],
    [1760, 2680, 'wood'], [680, 3640, 'military', 'purple'], [680, 5320, 'wood'],
    [2620, 6160, 'military', 'green'], [4120, 6160, 'military', 'blue'], [2580, 7280, 'military', 'gold'],
    [3880, 7180, 'syringe'], [5140, 6680, 'wood'], [1660, 6880, 'military', 'green'],
    [6680, 3680, 'military', 'green'], [6680, 4440, 'military', 'blue'], [6180, 5260, 'syringe'],
    [6680, 5980, 'military', 'purple'], [6180, 2680, 'wood'], [7080, 2120, 'wood'],
    [4960, 760, 'wood'], [2160, 880, 'military', 'green'], [3420, 5620, 'wood'],
    [5480, 6120, 'military', 'blue'], [6020, 1680, 'wood'], [1820, 6160, 'wood'],
  ] as const) {
    addCrate(cs, cx, cy, kind, minT);
  }
  for (const [zx, zy, zt] of [
    [3320, 1740, 'walker'], [4610, 1780, 'elite'], [5660, 1780, 'runner'], [2240, 1760, 'walker'],
    [4120, 1080, 'riot'], [1780, 1760, 'runner'], [1260, 3680, 'walker'], [1260, 4440, 'runner'],
    [1120, 5260, 'shrieker'], [1760, 2680, 'walker'], [680, 3640, 'riot'], [680, 5320, 'runner'],
    [2620, 6160, 'runner'], [4120, 6160, 'walker'], [2580, 7280, 'elite'], [3880, 7180, 'riot'],
    [5140, 6680, 'walker'], [1660, 6880, 'runner'], [6680, 3680, 'walker'], [6680, 4440, 'runner'],
    [6180, 5260, 'shrieker'], [6680, 5980, 'riot'], [6180, 2680, 'walker'], [7080, 2120, 'runner'],
    [4960, 760, 'walker'], [2160, 880, 'runner'], [3420, 5620, 'walker'], [5480, 6120, 'runner'],
    [6020, 1680, 'walker'], [1820, 6160, 'runner'], [4860, 6680, 'walker'], [1480, 2460, 'runner'],
    [4000, 1840, 'walker'], [6920, 5140, 'runner'], [2980, 6680, 'walker'], [4280, 540, 'walker'],
  ] as const) {
    addZombie(zs, zx, zy, zt);
  }

  map.extractionCandidates = [
    { x: 3320, y: 1780, name: '成蹊大学・ケヤキ並木正門' },
    { x: 4610, y: 1840, name: '武蔵野八幡宮・五日市口' },
    { x: 1260, y: 3680, name: '吉祥寺西公園・中道奥' },
    { x: 1120, y: 5260, name: '井の頭自然文化園前' },
    { x: 2620, y: 6980, name: '三鷹の森ジブリ美術館前' },
    { x: 4120, y: 6820, name: '井の頭公園西園・むらさき橋' },
    { x: 6680, y: 5260, name: '井の頭公園駅（ひょうたん橋）' },
    { x: 6680, y: 3580, name: '吉祥寺シアター・東町' },
    { x: 4200, y: 2200, name: 'サンロード北口・五日市' },
    { x: 3060, y: 5880, name: '井の頭弁財天・南岸' },
  ];

  map.visualTheme!.roads.push(
    { rect: { x: 48, y: 1800, w: WORLD_WIDTH - 96, h: 340 }, color: 0x2b3642, dashedAxis: 'h', dashColor: 0xe2e8f0 }, // 五日市街道
    { rect: { x: 3180, y: 680, w: 280, h: 1140 }, color: 0x2b3e30, dashedAxis: 'v', dashColor: 0x6ee7b7 }, // 成蹊ケヤキ並木
    { rect: { x: 48, y: 3160, w: 2000, h: 160 }, color: 0x2c353d, dashedAxis: 'h', dashColor: 0xfde68a }, // 中道通り延長
    { rect: { x: 1120, y: 1800, w: 280, h: 4200 }, color: 0x2a3540, dashedAxis: 'v', dashColor: 0xfbbf24 }, // 三鷹ガード幹線
    { rect: { x: 6540, y: 1800, w: 280, h: 4200 }, color: 0x2a3540, dashedAxis: 'v', dashColor: 0x34d399 }, // 東町・公園駅線
    { rect: { x: 2460, y: 6000, w: 320, h: 1000 }, color: 0x5c4632 }, // 万助橋
    { rect: { x: 3960, y: 6000, w: 320, h: 1000 }, color: 0x5c4632 }, // むらさき橋
    { rect: { x: 48, y: 5560, w: 2000, h: 392 }, color: 0x1e352a },
    { rect: { x: 5952, y: 5560, w: 2000, h: 392 }, color: 0x1e352a }
  );
  map.visualTheme!.labels.push(
    { text: '成蹊大学ケヤキ並木参道', x: 3320, y: 1700, color: 0x6ee7b7, size: 16 },
    { text: '武蔵野八幡宮', x: 4610, y: 1740, color: 0xfca5a5, size: 16 },
    { text: '井の頭自然文化園', x: 1120, y: 5180, color: 0x86efac, size: 15 },
    { text: '玉川上水（万助橋・むらさき橋）', x: 3380, y: 6450, color: 0x7dd3fc, size: 16 },
    { text: '三鷹の森美術館前', x: 2640, y: 6760, color: 0xfde047, size: 15 },
    { text: '井の頭公園駅・末広通り', x: 6680, y: 5260, color: 0x6ee7b7, size: 15 }
  );

  return sanitizeMapSpawns(map);
}

// ============================================================================
// 6. 調布駅（8000x8000 Open World around Tetsumichi/Trie 2000..6000）
//    N: ゲゲゲの森・電気通信大学（UECキャンパス）・中央道調布ICアプローチ
//    W: 鶴川街道・西調布駅北口・プロペラ通り（調布飛行場分岐）
//    S: 角川大映スタジオ（大魔神像）・京王多摩川駅・多摩川＆多摩川原橋
//    E: 布田駅前広場・野川緑道（野川大橋/車橋）・国領旧甲州街道
// ============================================================================
export function expandChofuOpenWorld(map: KabukichoMapData): KabukichoMapData {
  const add = createOuterAdder(map, 'chofu_ow');
  map.landmarks ??= [];

  // Mount chofu_bg.webp precisely inside the central 4000x4000 Chofu core
  map.backdrop = {
    url: './assets/chofu_bg.webp',
    rect: { x: 2000, y: 2000, w: 4000, h: 4000 },
    alpha: 0.46,
  };
  if (map.visualTheme) {
    map.visualTheme.coreCutoutRect = { x: 2000, y: 2000, w: 4000, h: 4000 };
  }

  // NORTH: GeGeGe Forest, UEC Campus, Chuo Expressway approach
  add(3520, 1220, 960, 480, 'building', true, '電気通信大学（UEC）本館');
  add(2260, 1180, 940, 520, 'building', true, 'ゲゲゲの森（布多天神北林）');
  add(4780, 1180, 1020, 520, 'building', true, 'UEC東キャンパス・講堂');
  add(1540, 260, 2120, 460, 'building', true, '中央道 調布ICジャンクション');
  add(4160, 260, 2140, 460, 'building', true, '甲州街道北・深大寺方面');

  // WEST: Tsurukawa-kaido, Nishi-Chofu, Propeller-dori (Chofu Airport)
  add(840, 2940, 740, 520, 'building', true, 'プロペラ通り（調布飛行場方面）');
  add(240, 2160, 620, 620, 'building', true, '飛田給・武蔵野の森方面');
  add(840, 4860, 740, 540, 'building', true, '西調布駅北口・上石原');
  add(280, 4860, 420, 560, 'building', true, '鶴川街道西棟');

  // SOUTH: Kadokawa Daiei Studio (Daimajin), Keio-Tamagawa, Tama River!
  add(2460, 6160, 760, 460, 'building', true, '角川大映スタジオ（ステージA）');
  add(3460, 6160, 720, 460, 'building', true, '角川大映スタジオ（ステージB）');
  add(4520, 6160, 720, 460, 'building', true, '京王多摩川駅・アンジェ跡');
  // Tama River (water far south) with Tamagawara Bridge x=2780..3120 & Keiokaku bridge x=5120..5440
  add(48, 7240, 2732, 380, 'water', false, '多摩川（西）');
  add(3120, 7240, 2000, 380, 'water', false, '多摩川河川敷・多摩川原');
  add(5440, 7240, 2512, 380, 'water', false, '多摩川（東・狛江）');

  // EAST: Fuda Station, Nogawa River (N-S water x=7060..7320), Kokuryo
  add(6180, 3120, 640, 480, 'building', true, '布田駅前広場・商業棟');
  add(6180, 4820, 640, 520, 'building', true, '布田南・イトーヨーカドー方面');
  add(6180, 2240, 640, 560, 'building', true, '国領・旧甲州街道東');
  // Nogawa River N-S with bridges: 国領橋 (y=2920..3200), 車橋 (y=4240..4640), 野川大橋 (y=5300..5600)
  add(7060, 48, 260, 2872, 'water', false, '野川緑道（北）');
  add(7060, 3200, 260, 1040, 'water', false, '野川緑道（中）');
  add(7060, 4640, 260, 660, 'water', false, '野川緑道（南）');
  add(7060, 5600, 260, 1640, 'water', false, '野川・多摩川合流口');

  // Extra catenary arches extending Tetsumichi across the entire 8K width!
  map.landmarks.push(
    { x: 920, y: 4460, radius: 24, kind: 'catenary_arch', label: 'てつみち西端', color: 0x94a3b8 },
    { x: 1620, y: 4460, radius: 24, kind: 'catenary_arch', label: '西調布連絡', color: 0x94a3b8 },
    { x: 6420, y: 4460, radius: 24, kind: 'catenary_arch', label: '布田地下化跡', color: 0x94a3b8 },
    { x: 7580, y: 4460, radius: 24, kind: 'catenary_arch', label: '国領連絡', color: 0x94a3b8 },
    { x: 3340, y: 6740, radius: 26, kind: 'statue', label: '大魔神像（角川大映）', color: 0xa78bfa },
    { x: 4000, y: 1860, radius: 20, kind: 'clock_tower', label: 'UEC時計塔', color: 0x38bdf8 },
    { x: 2940, y: 7160, radius: 18, kind: 'statue', label: '多摩川原橋モニュメント', color: 0x7dd3fc }
  );

  // Vehicles
  add(3860, 1860, 174, 62, 'riot_van', true);
  add(1240, 4440, 128, 50, 'car', true);
  add(6620, 4440, 128, 50, 'car', true);
  add(3340, 6920, 168, 58, 'riot_van', true);

  map.zones.push(
    { id: 'uec_gegege', name: 'ゲゲゲの森・電気通信大学（UEC）', en: 'UEC / GEGEGE FOREST', rect: { x: 48, y: 48, w: 7904, h: 1952 }, tint: 0x1b242c },
    { id: 'nishichofu_west', name: '西調布・プロペラ通り・鶴川街道', en: 'NISHI-CHOFU / AIRPORT', rect: { x: 48, y: 2000, w: 1952, h: 4000 }, tint: 0x202636 },
    { id: 'daiei_tamagawa', name: '角川大映スタジオ・京王多摩川・多摩川原', en: 'DAIEI / TAMAGAWA', rect: { x: 48, y: 6000, w: 7904, h: 1952 }, tint: 0x172430 },
    { id: 'fuda_nogawa', name: '布田駅・野川緑道・国領', en: 'FUDA / NOGAWA RIVER', rect: { x: 6000, y: 2000, w: 1952, h: 4000 }, tint: 0x1e2a29 }
  );

  map.streetLights.push(
    { x: 4000, y: 1860, radius: 340, color: 0xa5b4fc },
    { x: 1240, y: 4460, radius: 320, color: 0x818cf8 },
    { x: 6420, y: 4460, radius: 320, color: 0x6ee7b7 },
    { x: 3340, y: 6780, radius: 360, color: 0xc084fc },
    { x: 2940, y: 7240, radius: 340, color: 0x7dd3fc },
    { x: 5280, y: 7240, radius: 340, color: 0x38bdf8 },
    { x: 7180, y: 3060, radius: 300, color: 0x86efac }
  );

  const cs = map.crateSpawns;
  const zs = map.zombieSpawns;
  for (const [cx, cy, kind, minT] of [
    [4000, 1860, 'military', 'blue'], [3160, 1840, 'military', 'purple'], [4880, 1840, 'syringe'],
    [3920, 960, 'military', 'gold'], [1780, 1840, 'wood'], [1180, 4460, 'wood'],
    [1180, 3680, 'military', 'green'], [1180, 2680, 'syringe'], [1780, 3120, 'military', 'blue'],
    [1780, 5240, 'wood'], [580, 3840, 'military', 'purple'], [3340, 6840, 'military', 'gold'],
    [2940, 7040, 'military', 'blue'], [4380, 6860, 'syringe'], [5280, 6980, 'military', 'purple'],
    [1940, 6840, 'wood'], [6320, 4460, 'military', 'green'], [6320, 3740, 'wood'],
    [6820, 3060, 'military', 'blue'], [6820, 5440, 'syringe'], [7620, 4460, 'military', 'purple'],
    [6240, 1840, 'wood'], [5880, 6860, 'wood'], [1560, 6860, 'military', 'green'],
    [3620, 7740, 'military', 'blue'], [6820, 2120, 'wood'], [660, 2960, 'wood'],
    [2520, 1840, 'wood'], [5460, 1840, 'military', 'green'], [7580, 2980, 'military', 'blue'],
  ] as const) {
    addCrate(cs, cx, cy, kind, minT);
  }
  for (const [zx, zy, zt] of [
    [4000, 1860, 'walker'], [3160, 1840, 'runner'], [4880, 1840, 'riot'], [3920, 960, 'elite'],
    [1780, 1840, 'walker'], [1180, 4460, 'runner'], [1180, 3680, 'walker'], [1180, 2680, 'shrieker'],
    [1780, 3120, 'walker'], [1780, 5240, 'runner'], [580, 3840, 'riot'], [3340, 6840, 'elite'],
    [2940, 7040, 'runner'], [4380, 6860, 'walker'], [5280, 6980, 'riot'], [1940, 6840, 'walker'],
    [6320, 4460, 'runner'], [6320, 3740, 'walker'], [6820, 3060, 'riot'], [6820, 5440, 'shrieker'],
    [7620, 4460, 'runner'], [6240, 1840, 'walker'], [5880, 6860, 'runner'], [1560, 6860, 'walker'],
    [3620, 7740, 'runner'], [6820, 2120, 'walker'], [660, 2960, 'runner'], [2520, 1840, 'walker'],
    [5460, 1840, 'runner'], [7580, 2980, 'walker'], [4680, 4460, 'runner'], [2160, 4460, 'walker'],
    [3320, 6680, 'walker'], [5280, 6680, 'runner'], [6820, 4460, 'walker'], [1620, 3840, 'runner'],
  ] as const) {
    addZombie(zs, zx, zy, zt);
  }

  map.extractionCandidates = [
    { x: 4000, y: 1860, name: '電気通信大学（UEC）正門' },
    { x: 2480, y: 1860, name: 'ゲゲゲの森入口' },
    { x: 1180, y: 3120, name: 'プロペラ通り（飛行場口）' },
    { x: 1180, y: 4460, name: '西調布・てつみち西' },
    { x: 3340, y: 6860, name: '角川大映スタジオ（大魔神前）' },
    { x: 2940, y: 7160, name: '多摩川原橋北詰' },
    { x: 5280, y: 7040, name: '京王多摩川・競輪場口' },
    { x: 6820, y: 3060, name: '布田・国領橋' },
    { x: 6820, y: 5440, name: '野川大橋・国領南' },
    { x: 4010, y: 2370, name: '布多天神社・境内' },
  ];

  map.visualTheme!.roads.push(
    { rect: { x: 48, y: 4260, w: 2000, h: 380 }, color: 0x2a3142, dashedAxis: 'h', dashColor: 0x818cf8 }, // てつみち西
    { rect: { x: 5952, y: 4260, w: 2000, h: 380 }, color: 0x2a3142, dashedAxis: 'h', dashColor: 0x818cf8 }, // てつみち東
    { rect: { x: 48, y: 3020, w: 2000, h: 220 }, color: 0x2c3340, dashedAxis: 'h', dashColor: 0xfde68a }, // 旧甲州西
    { rect: { x: 5952, y: 3020, w: 2000, h: 220 }, color: 0x2c3340, dashedAxis: 'h', dashColor: 0xfde68a }, // 旧甲州東（国領橋）
    { rect: { x: 48, y: 1740, w: WORLD_WIDTH - 96, h: 260 }, color: 0x29303d, dashedAxis: 'h', dashColor: 0xe2e8f0 }, // R20延長
    { rect: { x: 1620, y: 1740, w: 280, h: 5500 }, color: 0x2b313f, dashedAxis: 'v', dashColor: 0xa5b4fc }, // 鶴川街道
    { rect: { x: 2780, y: 6600, w: 340, h: 1200 }, color: 0x475569 }, // 多摩川原橋
    { rect: { x: 5120, y: 6600, w: 320, h: 1200 }, color: 0x475569 }, // 京王多摩川南
    { rect: { x: 48, y: 5300, w: 7904, h: 280 }, color: 0x27313c, dashedAxis: 'h', dashColor: 0x94a3b8 } // 品川通り延長
  );
  map.visualTheme!.labels.push(
    { text: '電気通信大学（UEC）', x: 4000, y: 1840, color: 0x38bdf8, size: 17 },
    { text: 'プロペラ通り（調布飛行場）', x: 1220, y: 3120, color: 0xa5b4fc, size: 15 },
    { text: '角川大映スタジオ（大魔神像）', x: 3340, y: 6660, color: 0xc084fc, size: 16 },
    { text: '多摩川（多摩川原橋）', x: 3960, y: 7430, color: 0x7dd3fc, size: 17 },
    { text: '野川緑道', x: 7190, y: 3920, color: 0x86efac, size: 15 }
  );

  return sanitizeMapSpawns(map);
}

// ============================================================================
// 7. 八王子駅（8000x8000 Open World around JR Yard / U-Road 2000..6000）
//    N: 浅川（浅川大橋・萩原橋・大和田橋）・河川敷遊歩道・大横町
//    W: 八幡八雲神社・中町黒塀花街奥・甲州街道追分（イチョウ並木起点）
//    S: 子安神社・JR旧八王子機関区（円形転車台跡）・万町（R16環状）
//    E: 京王八王子東・明神町・都立産技研広場・大和田橋南
// ============================================================================
export function expandHachiojiOpenWorld(map: KabukichoMapData): KabukichoMapData {
  const add = createOuterAdder(map, 'hachioji_ow');
  map.landmarks ??= [];

  // Mount hachioji_bg.webp precisely inside the central 4000x4000 Hachioji core
  map.backdrop = {
    url: './assets/hachioji_bg.webp',
    rect: { x: 2000, y: 2000, w: 4000, h: 4000 },
    alpha: 0.46,
  };
  if (map.visualTheme) {
    map.visualTheme.coreCutoutRect = { x: 2000, y: 2000, w: 4000, h: 4000 };
  }

  // Extend JR Central / Yokohama / Hachiko rail yard W & E across 8000px
  // Outer crossings: 西八王子側アンダーパス (x=1060..1360), 大和田側ガード (x=6640..6940)
  add(48, 4540, 1012, 400, 'rail_viaduct', true, 'JR中央線（西八王子方面）');
  add(1360, 4540, 688, 400, 'rail_viaduct', true, '八王子西貨物ヤード');
  add(5952, 4540, 688, 400, 'rail_viaduct', true, '八高線・横浜線分岐');
  add(6940, 4540, 1012, 400, 'rail_viaduct', true, 'JR中央線（豊田方面）');

  // NORTH: Asakawa River (water E-W y=860..1220) with 3 bridges!
  //   萩原橋 x=1620..1920, 浅川大橋 x=3840..4180, 大和田橋 x=6120..6440
  add(48, 860, 1572, 360, 'water', false, '浅川（西・元本郷）');
  add(1920, 860, 1920, 360, 'water', false, '浅川河川敷（中央）');
  add(4180, 860, 1940, 360, 'water', false, '浅川（東）');
  add(6440, 860, 1512, 360, 'water', false, '浅川（大和田東）');
  add(2460, 1360, 980, 460, 'building', true, '大横町・八日町北');
  add(4520, 1360, 1180, 460, 'building', true, '新町・大和田南');
  add(2120, 220, 1460, 420, 'building', true, '中野上町・浅川北岸');
  add(4620, 220, 1420, 420, 'building', true, '大和田町北');

  // WEST: Hachiman Yakumo Shrine, Oiwake ginkgo intersection
  add(1180, 2420, 380, 320, 'shrine', true, '八幡八雲神社');
  add(260, 2280, 620, 620, 'building', true, '追分町（甲州イチョウ並木）');
  add(260, 3360, 740, 780, 'building', true, '千人町・西八王子北');
  add(260, 5260, 680, 840, 'building', true, '上野町・万町西');

  // SOUTH: Koyasu Shrine, Former Hachioji Roundhouse Turntable, R16 Yorozucho
  add(5080, 6160, 400, 340, 'shrine', true, '子安神社');
  add(1420, 6220, 360, 360, 'cylinder_tower', true, '旧八王子機関区（転車台跡）');
  add(2460, 6280, 1020, 540, 'building', true, '子安町・南口住宅街');
  add(3860, 6960, 1280, 560, 'building', true, '万町・国道16号東京環状');
  add(1960, 7120, 1340, 520, 'building', true, '東京環状・南大通り');

  // EAST: Keio-Hachioji East, Myojincho, Industrial Tech Center
  add(6320, 2120, 760, 620, 'building', true, '明神町・北野通り東');
  add(6320, 3280, 740, 620, 'building', true, '都立産業技術研究センター');
  add(7240, 2260, 580, 1480, 'building', true, '石川町・日野バイパス方面');
  add(6280, 5260, 840, 640, 'building', true, '子安東・大和田南');
  add(5960, 6340, 1180, 560, 'building', true, '北野町アプローチ');

  // Tactical vehicles
  add(4010, 1480, 174, 62, 'riot_van', true);
  add(1210, 4340, 128, 50, 'car', true);
  add(6780, 4340, 128, 50, 'car', true);
  add(1860, 6420, 168, 58, 'riot_van', true);

  map.zones.push(
    { id: 'asakawa_north', name: '浅川河川敷・大横町・浅川大橋', en: 'ASAKAWA RIVER / NORTH', rect: { x: 48, y: 48, w: 7904, h: 1952 }, tint: 0x1a262c },
    { id: 'oiwake_west', name: '甲州街道追分・八幡八雲神社', en: 'OIWAKE / HACHIMAN', rect: { x: 48, y: 2000, w: 1952, h: 4000 }, tint: 0x2b221a },
    { id: 'turntable_south', name: '旧機関区転車台・子安神社・R16万町', en: 'ROUNDHOUSE / R16 SOUTH', rect: { x: 48, y: 6000, w: 7904, h: 1952 }, tint: 0x28211c },
    { id: 'myojin_east', name: '明神町・産技研広場・大和田橋南', en: 'MYOJINCHO / EAST', rect: { x: 6000, y: 2000, w: 1952, h: 4000 }, tint: 0x242630 }
  );

  map.streetLights.push(
    { x: 4010, y: 1040, radius: 340, color: 0x7dd3fc },
    { x: 1770, y: 1040, radius: 320, color: 0x38bdf8 },
    { x: 6280, y: 1040, radius: 320, color: 0x38bdf8 },
    { x: 1380, y: 2780, radius: 320, color: 0xfca5a5 },
    { x: 1600, y: 6420, radius: 340, color: 0xfbbf24 },
    { x: 5280, y: 6620, radius: 320, color: 0xfca5a5 },
    { x: 6780, y: 4220, radius: 320, color: 0x93c5fd }
  );

  map.landmarks.push(
    { x: 1370, y: 2780, radius: 24, kind: 'torii', label: '八幡八雲神社鳥居', color: 0xdc2626 },
    { x: 5280, y: 6560, radius: 24, kind: 'torii', label: '子安神社鳥居', color: 0xdc2626 },
    { x: 1600, y: 6400, radius: 18, kind: 'statue', label: '転車台跡（SL遺構）', color: 0xfbbf24 },
    { x: 4010, y: 1220, radius: 18, kind: 'statue', label: '浅川大橋・絹の道', color: 0x7dd3fc }
  );

  const cs = map.crateSpawns;
  const zs = map.zombieSpawns;
  for (const [cx, cy, kind, minT] of [
    [4010, 1520, 'military', 'blue'], [1770, 1460, 'military', 'green'], [6280, 1520, 'military', 'purple'],
    [4010, 560, 'military', 'gold'], [2160, 1480, 'syringe'], [5660, 1520, 'wood'],
    [1380, 2940, 'military', 'purple'], [1210, 3980, 'wood'], [1210, 5180, 'military', 'green'],
    [1760, 2180, 'syringe'], [1600, 6680, 'military', 'gold'], [2240, 6620, 'wood'],
    [4000, 6460, 'military', 'blue'], [5280, 6720, 'military', 'purple'], [5760, 6680, 'syringe'],
    [3540, 7420, 'wood'], [6780, 4180, 'military', 'green'], [6780, 5180, 'military', 'blue'],
    [6120, 3660, 'wood'], [6120, 2560, 'syringe'], [7080, 1780, 'military', 'blue'],
    [1920, 580, 'wood'], [6280, 580, 'military', 'green'], [840, 2560, 'wood'],
    [620, 4340, 'military', 'green'], [620, 6420, 'wood'], [7320, 4340, 'military', 'purple'],
    [4860, 7180, 'wood'], [2960, 2240, 'military', 'green'], [5620, 2180, 'wood'],
  ] as const) {
    addCrate(cs, cx, cy, kind, minT);
  }
  for (const [zx, zy, zt] of [
    [4010, 1520, 'runner'], [1770, 1460, 'walker'], [6280, 1520, 'riot'], [4010, 560, 'elite'],
    [2160, 1480, 'shrieker'], [5660, 1520, 'walker'], [1380, 2940, 'elite'], [1210, 3980, 'runner'],
    [1210, 5180, 'walker'], [1760, 2180, 'walker'], [1600, 6680, 'elite'], [2240, 6620, 'walker'],
    [4000, 6460, 'runner'], [5280, 6720, 'riot'], [5760, 6680, 'shrieker'], [3540, 7420, 'walker'],
    [6780, 4180, 'runner'], [6780, 5180, 'walker'], [6120, 3660, 'riot'], [6120, 2560, 'walker'],
    [7080, 1780, 'runner'], [1920, 580, 'walker'], [6280, 580, 'runner'], [840, 2560, 'walker'],
    [620, 4340, 'runner'], [620, 6420, 'walker'], [7320, 4340, 'riot'], [4860, 7180, 'walker'],
    [2960, 2240, 'runner'], [5620, 2180, 'walker'], [4010, 1980, 'runner'], [1480, 5580, 'walker'],
    [6280, 3040, 'walker'], [5280, 6160, 'runner'], [2460, 6080, 'walker'], [4010, 7120, 'runner'],
  ] as const) {
    addZombie(zs, zx, zy, zt);
  }

  map.extractionCandidates = [
    { x: 4010, y: 1460, name: '浅川大橋・南詰' },
    { x: 1770, y: 1460, name: '浅川・萩原橋' },
    { x: 6280, y: 1460, name: '浅川・大和田橋' },
    { x: 1380, y: 2980, name: '八幡八雲神社・追分口' },
    { x: 1600, y: 6720, name: '旧八王子機関区（転車台）' },
    { x: 4000, y: 6460, name: '万町・国道16号東京環状' },
    { x: 5280, y: 6780, name: '子安神社・大鳥居' },
    { x: 6780, y: 4160, name: '明神町・産技研広場' },
    { x: 5660, y: 2740, name: '京王八王子駅前広場' },
    { x: 2560, y: 2340, name: '西放射線ユーロード北端' },
  ];

  map.visualTheme!.roads.push(
    { rect: { x: 48, y: 2500, w: 2000, h: 180 }, color: 0x2b2929, dashedAxis: 'h', dashColor: 0xe2e8f0 }, // R20追分西
    { rect: { x: 5952, y: 2500, w: 2000, h: 180 }, color: 0x2b2929, dashedAxis: 'h', dashColor: 0xe2e8f0 }, // R20大和田東
    { rect: { x: 3840, y: 240, w: 340, h: 2260 }, color: 0x332e29, dashedAxis: 'v', dashColor: 0xfbbf24 }, // 浅川大橋幹線
    { rect: { x: 1620, y: 240, w: 300, h: 2260 }, color: 0x475569 }, // 萩原橋
    { rect: { x: 6120, y: 240, w: 320, h: 2260 }, color: 0x475569 }, // 大和田橋
    { rect: { x: 1060, y: 2500, w: 300, h: 4200 }, color: 0x2a2d36, dashedAxis: 'v', dashColor: 0xfde68a }, // 西八王子ガード線
    { rect: { x: 6640, y: 2500, w: 300, h: 4200 }, color: 0x2a2d36, dashedAxis: 'v', dashColor: 0x60a5fa }, // 大和田ガード線
    { rect: { x: 48, y: 6640, w: WORLD_WIDTH - 96, h: 280 }, color: 0x2d2925, dashedAxis: 'h', dashColor: 0xfbbf24 } // 国道16号東京環状
  );
  map.visualTheme!.labels.push(
    { text: '浅川（萩原橋・浅川大橋・大和田橋）', x: 4010, y: 1040, color: 0x7dd3fc, size: 17 },
    { text: '甲州街道追分・八幡八雲神社', x: 1180, y: 2660, color: 0xfdba74, size: 15 },
    { text: '旧八王子機関区（転車台跡）', x: 1600, y: 6620, color: 0xfbbf24, size: 15 },
    { text: '子安神社・国道16号東京環状', x: 4680, y: 6780, color: 0xfca5a5, size: 16 }
  );

  return sanitizeMapSpawns(map);
}
