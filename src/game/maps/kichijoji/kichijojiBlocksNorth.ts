import {
  addBusM,
  addChamferM,
  addPillarM,
  addRectM,
  buildEnterable1FM,
  subdivideBlockColsM,
  subdivideBlockRowsM,
  type KichijojiBuildCtx,
} from './kichijojiCoords';

/**
 * Builds North-of-JR Kichijoji Core parcels & enterable 1F flagships:
 * - Harmonica Yokocho (5 named 3.5m alleys, 36 individual 2F izakaya stalls)
 * - North Exit Bus Rotary buses & Koban
 * - Dia-gai 3-branch shops, chamfered Satou & tiny Ozasa
 * - Enterable 1F: Coppice A/B (flanking GREENING deck), Seiyu, PARCO, Rengakan, Tokyu, Yodobashi
 * - Shiken-dera (all 4 temples) & Musashino Hachimangu (Northern boundary anchor)
 */
export function buildKichijojiBlocksNorth(ctx: KichijojiBuildCtx): void {
  // ---- 0. NORTH EXIT ROTARY BUSES & KOBAN ----
  addBusM(ctx, 1.5, 48, 6.0, 62, 'kanto', '関東バス');
  addBusM(ctx, 34.5, 50, 39.0, 61, 'kanto', 'ムーバス');
  addBusM(ctx, 74.5, 48, 79.0, 62, 'odakyu', '小田急バス');
  addRectM(ctx, -32, 24, -24, 32, 'building', true, '北口交番', {
    heightScale: 0.55,
    wallColor: 0x263241,
    roofColor: 0x1e293b,
    signColor: 0xfbbf24,
  });

  // ---- 1. ハモニカ横丁 (5 named 4.2m = 58.8px alleys, 36 organic 2F stalls!) ----
  const hxCols: [number, number][] = [
    [-142.0, -129.5],
    [-125.3, -110.3],
    [-106.1, -93.6],
    [-89.4, -74.4],
    [-70.2, -57.2],
    [-53.0, -38.0],
  ];
  const hxRows: [number, number][] = [
    [22.0, 28.5],
    [32.7, 39.2],
    [43.4, 50.4],
    [54.6, 61.1],
    [65.3, 71.8],
    [76.0, 82.5],
  ];
  const hxNames: (string | undefined)[] = [
    'みんみん', 'ハモニカ酒場', 'てっちゃん', 'ささの葉', 'ポヨ', '駅前立ち呑',
    '天音（鯛焼）', undefined, '片口', 'あんず', undefined, '朝日通角',
    'ハモキチ', 'ミュンヘン', undefined, 'エイヒレ', 'モスクワ', undefined,
    '仲見世店', undefined, 'やぐら', undefined, 'のれん屋', '大黒屋',
    undefined, '小町バー', 'ニワトリ', 'あおば', undefined, '横丁北東',
    '祥和会角', '横丁北西', undefined, '平和通店', undefined, '東入口角',
  ];
  const hxRoofs = [0x3b2d24, 0x2f353b, 0x3b2727, 0x2d3a33, 0x383226, 0x2c2d3a];
  const hxSigns = [0xef4444, 0xf59e0b, 0xfdba74, 0xfbbf24, 0xf87171, 0x34d399];
  let idx = 0;
  for (let r = 0; r < hxRows.length; r++) {
    for (let c = 0; c < hxCols.length; c++) {
      const k = idx++;
      addRectM(ctx, hxCols[c][0], hxRows[r][0], hxCols[c][1], hxRows[r][1], 'building', true, hxNames[k], {
        heightScale: 0.46 + (k % 3) * 0.06,
        wallColor: 0x2c241f,
        roofColor: hxRoofs[k % hxRoofs.length],
        signColor: hxSigns[(r + c * 2) % hxSigns.length],
      });
    }
  }

  // ---- 2. DIA-GAI CORE: South Blocks, Satou, Ozasa, Cherry-nade ----
  // SW block (west of Dia-gai South arcade e=-79.8..-69.0)
  subdivideBlockColsM(
    ctx,
    -150,
    -84,
    108,
    166,
    [
      { w: 18, label: 'パルコ角', gapAfter: 2.5, heightScale: 1.05, signColor: 0xf43f5e },
      { w: 16, heightScale: 0.86 },
      { w: 14, label: 'ダイヤ南', gapAfter: 2.5, heightScale: 0.92 },
      { heightScale: 0.78 },
    ],
    11
  );
  // South-center strip (clearing Dia-gai South east edge e=-46.8)
  subdivideBlockRowsM(
    ctx,
    -42,
    -20,
    108,
    162,
    [
      { h: 16, label: 'D南1', gapAfter: 3, heightScale: 0.8 },
      { h: 16, label: 'D南2', gapAfter: 3, heightScale: 0.88 },
      { label: 'D南3', heightScale: 0.75 },
    ],
    12
  );
  // East-gate block facing Sunroad & Dia-gai East
  subdivideBlockColsM(
    ctx,
    -16,
    20,
    108,
    164,
    [
      { w: 11, heightScale: 0.96 },
      { w: 11, label: '東ゲート', heightScale: 1.08, signColor: 0x34d399 },
      { heightScale: 1.02 },
    ],
    13
  );

  // Iconic chamfered corner: さとう吉祥寺店 (round menchi katsu) & tiny 小ざさ (1-tsubo youkan)
  addChamferM(ctx, -76, 194, -54, 224, 5, 'building', 'さとう', {
    heightScale: 0.82,
    wallColor: 0x38281f,
    roofColor: 0x2f211a,
    signColor: 0xfbbf24,
  });
  addRectM(ctx, -87, 196, -78, 224, 'building', true, '小ざさ', {
    heightScale: 0.62,
    wallColor: 0x2b241d,
    roofColor: 0x261e18,
    signColor: 0xfde68a,
  });
  // Cherry-nade North shops (clearing Dia-gai West arcade north curb ~188)
  subdivideBlockColsM(
    ctx,
    -154,
    -90,
    200,
    224,
    [
      { w: 15, label: 'チェリー角', gapAfter: 2.5, heightScale: 0.86 },
      { w: 15, heightScale: 0.76 },
      { w: 14, label: 'カフェ棟', gapAfter: 2.5, heightScale: 0.82 },
      { heightScale: 0.9 },
    ],
    14
  );
  // Dia-gai NE parcels (north of Dia-gai East n=179.5, walkable slit to Motomachi)
  subdivideBlockColsM(
    ctx,
    -48,
    20,
    185,
    224,
    [
      { w: 15, label: 'メンチ隣', gapAfter: 2.5, heightScale: 0.94 },
      { w: 16, heightScale: 1.02 },
      { w: 15, label: 'ダイヤ北', gapAfter: 2.5, heightScale: 0.98 },
      { heightScale: 1.1 },
    ],
    15
  );

  // ---- 3. コピス吉祥寺 A館 / GREENING広場 / B館 (Enterable 1F!) & ロフト ----
  buildEnterable1FM(ctx, {
    id: 'coppice_a',
    label: 'コピスA館',
    eMin: -150,
    nMin: 250,
    eMax: -86,
    nMax: 304,
    wallThickM: 3.4,
    heightScale: 1.38,
    wallColor: 0x22303c,
    roofColor: 0x1d2934,
    floorColor: 0x24313d,
    tileColor: 0xcbd5e1,
    accentColor: 0x34d399,
    doorsS: [[-118, 12]],
    doorsE: [[276, 14]],
    doorsN: [[-118, 10]],
    doorsW: [[276, 10]],
    escalatorM: { eMin: -124, nMin: 274, eMax: -112, nMax: 282 },
    counters: [
      [-140, 268, -130, 286, 'レジ'],
      [-104, 266, -94, 272, '案内'],
      [-106, 288, -94, 294, '雑貨'],
    ],
    pillars: [[-132, 264], [-102, 264], [-132, 290], [-102, 290]],
  });

  buildEnterable1FM(ctx, {
    id: 'coppice_b',
    label: 'コピスB館',
    eMin: -60,
    nMin: 250,
    eMax: -16,
    nMax: 304,
    wallThickM: 3.2,
    heightScale: 1.32,
    wallColor: 0x212f3a,
    roofColor: 0x1b2732,
    floorColor: 0x23303b,
    tileColor: 0xcbd5e1,
    accentColor: 0x38bdf8,
    doorsS: [[-38, 10]],
    doorsW: [[276, 14]],
    doorsN: [[-38, 10]],
    doorsE: [[276, 9]],
    counters: [
      [-48, 268, -30, 274, '食品'],
      [-48, 286, -30, 292, 'カフェ'],
    ],
    pillars: [[-48, 260], [-28, 260]],
  });

  subdivideBlockRowsM(
    ctx,
    -12,
    20,
    250,
    304,
    [
      { h: 24, label: 'ロフト南', gapAfter: 3, heightScale: 1.24, signColor: 0xfbbf24 },
      { label: '吉祥寺ロフト', heightScale: 1.3, signColor: 0xfbbf24 },
    ],
    22
  );

  // ---- 4. 四軒寺（安養寺・光専寺・蓮乗寺・月窓寺 — 全4寺完備）----
  addRectM(ctx, -144, 332, -118, 356, 'shrine', true, '安養寺', { heightScale: 0.72 });
  addRectM(ctx, -110, 332, -80, 362, 'shrine', true, '光専寺', { heightScale: 0.76 });
  addRectM(ctx, -72, 334, -40, 366, 'shrine', true, '蓮乗寺', { heightScale: 0.76 });
  addRectM(ctx, -30, 334, 14, 372, 'shrine', true, '月窓寺', { heightScale: 0.82 });

  // ---- 5. 武蔵野八幡宮（北端ランドマーク）----
  addRectM(ctx, -166, 440, -124, 466, 'shrine', true, '武蔵野八幡宮 本殿', { heightScale: 0.88 });
  addRectM(ctx, -112, 436, -90, 458, 'shrine', true, '神楽殿', { heightScale: 0.6 });
  addRectM(ctx, -198, 438, -176, 462, 'shrine', true, '社務所', { heightScale: 0.6 });
  subdivideBlockColsM(
    ctx,
    -66,
    138,
    434,
    476,
    [
      { w: 32, label: '八幡宮東A', gapAfter: 4, heightScale: 0.92 },
      { w: 36, label: '北町一丁目', gapAfter: 4, heightScale: 1.05 },
      { w: 34, label: '北町商住', gapAfter: 4, heightScale: 0.95 },
      { label: '大通り北角', heightScale: 1.08, signColor: 0x38bdf8 },
    ],
    29
  );
  // North-west corner across Koen-dori
  subdivideBlockColsM(
    ctx,
    -306,
    -228,
    382,
    476,
    [
      { w: 36, label: '五日市北西', gapAfter: 4, heightScale: 0.92 },
      { label: '八幡西住宅', heightScale: 0.88 },
    ],
    31
  );

  // ---- 6. SUNROAD EAST & ENTERABLE 1F SEIYU ----
  subdivideBlockRowsM(
    ctx,
    56,
    140,
    108,
    262,
    [
      { h: 24, label: 'シュープラザ角', gapAfter: 3, heightScale: 1.02, signColor: 0x34d399 },
      { h: 22, label: 'マツキヨ', heightScale: 0.96, signColor: 0xfbbf24 },
      { h: 22, label: 'BOOKSルーエ', gapAfter: 5, heightScale: 1.06, signColor: 0x38bdf8 },
      { h: 22, label: 'マクドナルド', heightScale: 0.95, signColor: 0xef4444 },
      { h: 22, label: 'サンドラッグ', gapAfter: 5, heightScale: 0.98, signColor: 0x34d399 },
      { label: 'サンロード中東', heightScale: 1.05 },
    ],
    41
  );

  buildEnterable1FM(ctx, {
    id: 'seiyu',
    label: '西友吉祥寺店',
    eMin: 52,
    nMin: 272,
    eMax: 140,
    nMax: 344,
    wallThickM: 3.6,
    heightScale: 1.44,
    wallColor: 0x262934,
    roofColor: 0x1f222d,
    floorColor: 0x282b36,
    tileColor: 0xd1d5db,
    accentColor: 0xf87171,
    doorsW: [[308, 16]], // straight from Sunroad!
    doorsE: [[308, 16]], // right out to Kichijoji Oodori!
    doorsS: [[96, 12]],
    doorsN: [[96, 12]],
    escalatorM: { eMin: 90, nMin: 304, eMax: 102, nMax: 314 },
    counters: [
      [66, 286, 82, 292, 'レジ列'],
      [66, 322, 82, 328, '惣菜'],
      [110, 286, 126, 292, '食品棚'],
      [110, 322, 126, 328, '日用品'],
    ],
    pillars: [[86, 308], [106, 308]],
  });

  subdivideBlockColsM(
    ctx,
    52,
    138,
    352,
    388,
    [
      { w: 26, label: '北口角', gapAfter: 3, heightScale: 1.08, signColor: 0x34d399 },
      { w: 26, label: '本町北東A', gapAfter: 3, heightScale: 0.96 },
      { label: '五日市角棟', heightScale: 1.12, signColor: 0x38bdf8 },
    ],
    43
  );

  // ---- 7. WEST OF KOEN-DORI: PARCO 1F, RENGAKAN 1F, UNIQLO WEDGE, TOKYU 1F ----
  subdivideBlockColsM(
    ctx,
    -306,
    -186,
    36,
    78,
    [
      { w: 26, label: '西本町A', gapAfter: 3, heightScale: 0.95 },
      { w: 28, label: '西本町B', gapAfter: 3, heightScale: 1.04 },
      { w: 26, label: '西本町C', gapAfter: 3, heightScale: 0.9 },
      { label: '公園通西角', heightScale: 1.12, signColor: 0x38bdf8 },
    ],
    51
  );

  buildEnterable1FM(ctx, {
    id: 'rengakan',
    label: 'レンガ館',
    eMin: -306,
    nMin: 94,
    eMax: -254,
    nMax: 156,
    wallThickM: 3.2,
    heightScale: 1.24,
    kind: 'red_brick',
    wallColor: 0x5c2320,
    roofColor: 0x451a19,
    floorColor: 0x312622,
    tileColor: 0xfde68a,
    accentColor: 0xf59e0b,
    doorsE: [[124, 14]],
    doorsW: [[124, 10]],
    doorsN: [[-280, 10]],
    doorsS: [[-280, 10]],
    counters: [
      [-292, 110, -270, 116, '物販'],
      [-292, 134, -270, 140, '喫茶'],
    ],
  });

  buildEnterable1FM(ctx, {
    id: 'parco',
    label: '吉祥寺PARCO',
    eMin: -242,
    nMin: 86,
    eMax: -184,
    nMax: 156,
    wallThickM: 3.4,
    heightScale: 1.46,
    wallColor: 0x2a2430,
    roofColor: 0x221d28,
    floorColor: 0x2a2531,
    tileColor: 0xe2e8f0,
    accentColor: 0xf43f5e,
    doorsE: [[122, 14]],
    doorsW: [[124, 14]],
    doorsN: [[-213, 12]],
    doorsS: [[-213, 10]],
    escalatorM: { eMin: -220, nMin: 118, eMax: -206, nMax: 126 },
    counters: [
      [-232, 102, -220, 108, 'コスメ'],
      [-204, 102, -194, 108, '受付'],
      [-232, 136, -218, 142, '服飾'],
    ],
    pillars: [[-224, 114], [-200, 114], [-224, 132], [-200, 132]],
  });

  // Iconic acute Y-fork wedge: ユニクロ吉祥寺店
  ctx.addPoly(
    [
      4700 + -238 * 14, 6800 - 205 * 14,
      4700 + -192 * 14, 6800 - 203 * 14,
      4700 + -192 * 14, 6800 - 181 * 14,
      4700 + -238 * 14, 6800 - 185 * 14,
    ],
    'building',
    true,
    'ユニクロ吉祥寺店',
    undefined,
    { heightScale: 1.28, wallColor: 0x3b1f24, roofColor: 0x2a181c, signColor: 0xef4444 }
  );
  // Nakamichi entrance boutiques west of Uniqlo
  subdivideBlockColsM(
    ctx,
    -306,
    -248,
    193,
    204,
    [
      { w: 18, label: '中道西', gapAfter: 2, heightScale: 0.72 },
      { w: 18, heightScale: 0.78 },
      { label: '中道角', heightScale: 0.85 },
    ],
    54
  );

  // 東急百貨店 吉祥寺店 (massive flagship WEST boundary!)
  buildEnterable1FM(ctx, {
    id: 'tokyu',
    label: '東急百貨店',
    eMin: -306,
    nMin: 226,
    eMax: -204,
    nMax: 304,
    wallThickM: 3.8,
    heightScale: 1.56,
    wallColor: 0x232d3b,
    roofColor: 0x1d2633,
    floorColor: 0x29303b,
    tileColor: 0xfef3c7,
    accentColor: 0xfbbf24,
    doorsE: [[265, 18]], // Koen-dori flagship entrance
    doorsN: [[-255, 14]], // Taisho-dori entrance
    doorsS: [[-255, 12]], // Showa-dori entrance
    doorsW: [[265, 12]], // West back street
    escalatorM: { eMin: -262, nMin: 260, eMax: -248, nMax: 270 },
    counters: [
      [-288, 244, -270, 250, '化粧品'],
      [-236, 244, -220, 250, '宝飾'],
      [-288, 280, -270, 286, 'ブランド'],
      [-236, 280, -220, 286, 'デパ地下口'],
    ],
    pillars: [[-276, 258], [-234, 258], [-276, 274], [-234, 274]],
  });

  // ---- 8. EAST OF KICHIJOJI OODORI: YODOBASHI 1F & HONCHO-1 EAST ----
  buildEnterable1FM(ctx, {
    id: 'yodobashi',
    label: 'ヨドバシ吉祥寺',
    eMin: 188,
    nMin: 54,
    eMax: 270,
    nMax: 174,
    wallThickM: 3.8,
    heightScale: 1.54,
    wallColor: 0x1e293b,
    roofColor: 0x172030,
    floorColor: 0x1f2b3c,
    tileColor: 0xbae6fd,
    accentColor: 0x38bdf8,
    doorsW: [[114, 20]], // Main Oodori entrance
    doorsN: [[229, 14]],
    doorsS: [[229, 12]],
    doorsE: [[114, 12]],
    escalatorM: { eMin: 222, nMin: 108, eMax: 236, nMax: 120 },
    counters: [
      [204, 72, 224, 78, 'カメラ'],
      [238, 72, 256, 78, 'スマホ'],
      [204, 142, 224, 148, 'PC売場'],
      [238, 142, 256, 148, 'レジ'],
    ],
    pillars: [[212, 96], [246, 96], [212, 130], [246, 130]],
  });

  subdivideBlockRowsM(
    ctx,
    188,
    270,
    186,
    408,
    [
      { h: 36, label: 'シアター南棟', gapAfter: 6, heightScale: 1.1 },
      { h: 40, label: '吉祥寺シアター', gapAfter: 6, heightScale: 1.25, signColor: 0xa78bfa },
      { h: 40, label: '本町一丁目A', gapAfter: 6, heightScale: 1.02 },
      { h: 40, label: '本町一丁目B', gapAfter: 6, heightScale: 1.12 },
      { label: '五日市東角', heightScale: 1.08, signColor: 0x38bdf8 },
    ],
    61
  );

  subdivideBlockColsM(
    ctx,
    188,
    270,
    450,
    476,
    [
      { w: 38, label: '東町北西', gapAfter: 4, heightScale: 0.94 },
      { label: '東町北東', heightScale: 0.9 },
    ],
    62
  );

  // Subtle steel guard column along Koen-dori/Heiwa-dori corner
  addPillarM(ctx, -172, 166, 1.4);
}
