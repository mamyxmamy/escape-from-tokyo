import {
  THETA_GRID,
  THETA_ITSUKAICHI,
  THETA_JR,
  THETA_KOEN,
  THETA_OODORI,
  THETA_SUNROAD,
  addBusM,
  addOrientedChamferM,
  addOrientedRectM,
  addRectM,
  addStorefrontSignEdgeM,
  buildOrientedEnterable1FM,
  honchoShindoE,
  localToEN,
  subdivideOrientedColsM,
  sunroadE,
  type KichijojiBuildCtx,
} from './kichijojiCoords';

/**
 * GSI zoom-18 aerial-locked North-of-JR Kichijoji Core:
 * - Horizontal rotary & buses, Harmonica Yokocho (E->W 5 alleys: 仲見世・中央・朝日・のれん・祥和会)
 * - EXACT Street View verified 吉祥寺さとう (-66.2, +98.7) & 小ざさ (-60.5, +99.0) on SOUTH side of ダイヤ街 (1-1-8, facing NORTH, 小ざさ immediately EAST of さとう!)
 * - レンガ館 1F (separate further north near 元町通り), コスモビル, コピスA/B 1F, いなりやビル(ロフト) 1F
 * - Sunroad EXACT Wave 1 Street View WEST & EAST tenant order snapped to real GSI slope 0.377 (-20.66°!)
 * - 西友 1F, ヨドバシ 1F, 東急 1F, 春木屋 (大正通り -216, +294), みずほ銀行 (-189, +144), PARCO 1F, ユニクロ (-220, +71), 月窓寺, 武蔵野八幡宮
 */
export function buildKichijojiBlocksNorth(ctx: KichijojiBuildCtx): void {
  // ---- 0. NORTH EXIT ROTARY BUSES & KOBAN (horizontal E-W loop!) ----
  addBusM(ctx, 18, 44, 10, 3.2, THETA_JR, 'kanto', '関東バス');
  addBusM(ctx, 40, 44, 10, 3.2, THETA_JR, 'odakyu', '小田急バス');
  addBusM(ctx, 24, 64, 9.5, 3.2, THETA_JR, 'kanto', 'ムーバス');
  addOrientedRectM(ctx, 4, 46, 5.5, 5.0, THETA_JR, 'building', true, '北口交番', {
    heightScale: 0.56,
    wallColor: 0x303e50,
    roofColor: 0x24303e,
    signColor: 0xfbbf24,
  });

  // ---- 1. ハモニカ横丁 (本町1-1 — strictly NORTH of 平和通り N38, SOUTH of ダイヤ街!) ----
  const hCE = -72;
  const hCN = 68;
  const hStrips: [number, number, string?][] = [
    [-51.0, -40.1, '祥和会横丁棟'],
    [-35.9, -22.1, 'のれん長屋棟'],
    [-17.9, -4.1, '朝日通長屋棟'],
    [0.1, 13.9, '中央通長屋棟'],
    [18.1, 31.9, '仲見世長屋棟'],
    [36.1, 49.0, '公社第三ビル'],
  ];
  hStrips.forEach(([lx0, lx1, name], idx) => {
    const bw = lx1 - lx0;
    const lx = (lx0 + lx1) / 2;
    const isCorner = idx === 5;
    const [se, sn] = localToEN(hCE, hCN, lx, -10.5, THETA_JR);
    addOrientedRectM(ctx, se, sn, bw, 16.0, THETA_JR, 'building', true, undefined, {
      heightScale: isCorner ? 0.96 : 0.48 + (idx % 2) * 0.08,
      wallColor: isCorner ? 0x354154 : 0x3b3029,
      roofColor: isCorner ? 0x283344 : idx % 2 === 0 ? 0x4d3a2d : 0x41332a,
      signColor: isCorner ? 0xfbbf24 : idx % 2 === 0 ? 0xef4444 : 0xf97316,
    });
    const [ne, nn] = localToEN(hCE, hCN, lx, 10.5, THETA_JR);
    addOrientedRectM(ctx, ne, nn, bw, 16.0, THETA_JR, 'building', true, isCorner ? name : undefined, {
      heightScale: isCorner ? 1.04 : 0.50 + ((idx + 1) % 2) * 0.08,
      wallColor: isCorner ? 0x354154 : 0x3b3029,
      roofColor: isCorner ? 0x283344 : idx % 2 === 0 ? 0x463930 : 0x4c362c,
      signColor: isCorner ? 0xfde68a : idx % 2 === 0 ? 0xf59e0b : 0xf87171,
    });

    if (idx === 0) {
      addStorefrontSignEdgeM(ctx, se, sn, bw, 16.0, THETA_JR, 'S', 0.1, 0.9, 0xef4444, 'ハモキチ');
    } else if (idx === 2) {
      addStorefrontSignEdgeM(ctx, ne, nn, bw, 16.0, THETA_JR, 'E', 0.1, 0.9, 0xf59e0b, 'ささの葉');
      addStorefrontSignEdgeM(ctx, ne, nn, bw, 16.0, THETA_JR, 'N', 0.1, 0.9, 0xf97316, 'ミュンヘン');
    } else if (idx === 3) {
      // 天音 & 富士そば: NORTH sidewalk of 平和通り facing Atre, east of 中央通り mouth!
      addStorefrontSignEdgeM(ctx, se, sn, bw, 16.0, THETA_JR, 'S', 0.08, 0.56, 0xf97316, '天音');
      addStorefrontSignEdgeM(ctx, se, sn, bw, 16.0, THETA_JR, 'S', 0.60, 0.94, 0xf59e0b, '富士そば');
      addStorefrontSignEdgeM(ctx, ne, nn, bw, 16.0, THETA_JR, 'W', 0.10, 0.54, 0xef4444, 'みんみん');
      addStorefrontSignEdgeM(ctx, ne, nn, bw, 16.0, THETA_JR, 'W', 0.58, 0.94, 0xf59e0b, '片口');
    } else if (idx === 4) {
      // ポヨ: WEST corner of 仲見世通り south mouth facing 平和通り
      addStorefrontSignEdgeM(ctx, se, sn, bw, 16.0, THETA_JR, 'S', 0.1, 0.9, 0xef4444, 'ポヨ');
    } else if (idx === 5) {
      // 公社第三ビル: south face 立ち寿司横丁 -> Menicon -> P.S.FA (west of Dia-gai East entrance!)
      addStorefrontSignEdgeM(ctx, se, sn, bw, 16.0, THETA_JR, 'S', 0.05, 0.34, 0x7e22ce, '立ち寿司横丁', 10);
      addStorefrontSignEdgeM(ctx, se, sn, bw, 16.0, THETA_JR, 'S', 0.38, 0.66, 0x0284c7, 'Menicon', 10);
      addStorefrontSignEdgeM(ctx, se, sn, bw, 16.0, THETA_JR, 'S', 0.70, 0.96, 0xfacc15, 'P.S.FA', 11);
    }
  });

  // ---- 2. ダイヤ街チェリーナード 南側 吉祥寺本町1-1-8: 吉祥寺さとう & 小ざさ（100% 実STV確定！） ----
  // EXACT Google Maps pins & Street View compass (facing SSW):
  //   吉祥寺さとう: (35.703975, 139.579041) -> (-66.2, +98.7) — NW corner of Block 1-1-8 (WEST)
  //   小ざさ:       (35.7039775, 139.5791044) -> (-60.5, +99.0) — immediately EAST of さとう on SOUTH side of ダイヤ街!
  addOrientedChamferM(ctx, -64, 96, 20, 14, THETA_GRID, 2.5, 'building', 'さとう・小ざさ(1-1-8)', {
    heightScale: 0.86,
    wallColor: 0x453226,
    roofColor: 0x36261d,
    signColor: 0xfbbf24,
  });
  // N edge runs W -> E (nw -> ne): 吉祥寺さとう (WEST) -> 小ざさ (EAST), BOTH facing NORTH onto ダイヤ街!
  addStorefrontSignEdgeM(ctx, -64, 96, 20, 14, THETA_GRID, 'N', 0.06, 0.54, 0x7c2d12, '吉祥寺さとう', 11);
  addStorefrontSignEdgeM(ctx, -64, 96, 20, 14, THETA_GRID, 'N', 0.58, 0.96, 0x166534, '小ざさ', 11);

  // V-fork wedge building between ダイヤ街 East & サンロード (本町1-9-12: サンドラッグ & マクドナルド!)
  addOrientedRectM(ctx, 2, 92, 13, 20, THETA_SUNROAD, 'building', true, 'サンドラッグ・マック', {
    heightScale: 1.04,
    wallColor: 0x2d3c4f,
    roofColor: 0x222e3d,
    signColor: 0xef4444,
  });
  addStorefrontSignEdgeM(ctx, 2, 92, 13, 20, THETA_SUNROAD, 'S', 0.06, 0.94, 0xdc2626, 'サンドラッグ', 11);
  addStorefrontSignEdgeM(ctx, 2, 92, 13, 20, THETA_SUNROAD, 'W', 0.08, 0.92, 0xdc2626, 'サンドラッグ', 10);
  addStorefrontSignEdgeM(ctx, 2, 92, 13, 20, THETA_SUNROAD, 'E', 0.06, 0.42, 0x059669, 'サンドラッグ', 10);
  addStorefrontSignEdgeM(ctx, 2, 92, 13, 20, THETA_SUNROAD, 'E', 0.46, 0.96, 0xdc2626, 'マクドナルド', 11);

  // シュープラザビル (本町1-9-10 — WEST side of Sunroad, NORTH of McDonald's!)
  addOrientedRectM(ctx, sunroadE(124) - 14, 124, 15, 22, THETA_SUNROAD, 'building', true, 'シュープラザビル', {
    heightScale: 1.14,
    wallColor: 0x2a384a,
    roofColor: 0x202c3b,
    signColor: 0x059669,
  });
  addStorefrontSignEdgeM(ctx, sunroadE(124) - 14, 124, 15, 22, THETA_SUNROAD, 'E', 0.06, 0.44, 0x059669, 'シュープラザ', 11);
  addStorefrontSignEdgeM(ctx, sunroadE(124) - 14, 124, 15, 22, THETA_SUNROAD, 'E', 0.46, 0.78, 0x0284c7, 'ダイソー2F/魚べい3F', 10);
  addStorefrontSignEdgeM(ctx, sunroadE(124) - 14, 124, 15, 22, THETA_SUNROAD, 'E', 0.80, 0.98, 0x475569, 'メガネスーパー', 9);

  // North side of ダイヤ街チェリーナード (北辰ビル西館 / コメダ / レンガ館モール / コスモビル — SEPARATE from さとう/小ざさ!)
  addOrientedRectM(ctx, -40, 128, 28, 24, THETA_GRID, 'building', true, '北辰ビル・おかしのまちおか', {
    heightScale: 1.02,
    wallColor: 0x2e394a,
    roofColor: 0x232c3a,
    signColor: 0x38bdf8,
  });
  buildOrientedEnterable1FM(ctx, {
    id: 'rengakan',
    label: 'レンガ館モール',
    ce: -94,
    cn: 147,
    wM: 28,
    dM: 28,
    thetaRad: THETA_GRID,
    wallThickM: 2.8,
    heightScale: 1.24,
    kind: 'red_brick',
    wallColor: 0x6b2a26,
    roofColor: 0x4d1d1b,
    floorColor: 0x3d2e28,
    tileColor: 0xfde68a,
    accentColor: 0xf59e0b,
    doorsW: [[0, 10]],
    doorsS: [[0, 10]],
    doorsE: [[0, 9]],
    doorsN: [[0, 9]],
    countersLocal: [
      [-6, -4, 6, 3, '物販'],
      [6, 4, 6, 3, '喫茶'],
    ],
  });
  addOrientedRectM(ctx, -68, 140, 20, 24, THETA_GRID, 'building', true, '吉祥寺コスモビル', {
    heightScale: 1.18,
    wallColor: 0x2c384a,
    roofColor: 0x212c3b,
    signColor: 0x38bdf8,
  });

  // ---- 3. コピス吉祥寺 A/B館 1F (-32, +207) & いなりやビル（ロフト）1F (-65, +249) ----
  buildOrientedEnterable1FM(ctx, {
    id: 'coppice_a',
    label: 'コピスA館',
    ce: -48,
    cn: 204,
    wM: 34,
    dM: 42,
    thetaRad: THETA_GRID,
    wallThickM: 3.0,
    heightScale: 1.38,
    wallColor: 0x293a48,
    roofColor: 0x202f3b,
    floorColor: 0x30414f,
    tileColor: 0xcbd5e1,
    accentColor: 0x34d399,
    doorsS: [[0, 12]],
    doorsE: [[0, 14]],
    doorsN: [[0, 10]],
    doorsW: [[0, 10]],
    escalatorLocal: { lx: 0, ly: 0, wM: 7, dM: 5 },
    countersLocal: [
      [-9, -8, 6, 4, 'レジ'],
      [8, 10, 7, 4, '雑貨'],
    ],
  });
  buildOrientedEnterable1FM(ctx, {
    id: 'coppice_b',
    label: 'コピスB館',
    ce: -4,
    cn: 222,
    wM: 34,
    dM: 42,
    thetaRad: THETA_GRID,
    wallThickM: 3.0,
    heightScale: 1.32,
    wallColor: 0x283846,
    roofColor: 0x1f2d39,
    floorColor: 0x2f3f4d,
    tileColor: 0xcbd5e1,
    accentColor: 0x38bdf8,
    doorsS: [[0, 10]],
    doorsW: [[0, 14]],
    doorsN: [[0, 10]],
    doorsE: [[0, 10]],
    countersLocal: [
      [0, -10, 12, 4, '食品'],
      [0, 10, 12, 4, 'カフェ'],
    ],
  });
  buildOrientedEnterable1FM(ctx, {
    id: 'loft',
    label: 'いなりやビル（ロフト）',
    ce: -60,
    cn: 252,
    wM: 36,
    dM: 26,
    thetaRad: THETA_GRID,
    wallThickM: 2.6,
    heightScale: 1.34,
    wallColor: 0x36332a,
    roofColor: 0x2b2922,
    floorColor: 0x3b382f,
    tileColor: 0xfde68a,
    accentColor: 0xfbbf24,
    doorsS: [[0, 10]],
    doorsN: [[0, 10]],
    doorsE: [[0, 8]],
    doorsW: [[0, 8]],
    countersLocal: [
      [-9, 2, 7, 4, 'ロフト1F'],
      [9, -2, 7, 4, '無印(5F)'],
    ],
  });
  addStorefrontSignEdgeM(ctx, -60, 252, 36, 26, THETA_GRID, 'S', 0.08, 0.56, 0xd97706, '吉祥寺ロフト', 11);
  addStorefrontSignEdgeM(ctx, -60, 252, 36, 26, THETA_GRID, 'S', 0.60, 0.94, 0x991b1b, '無印良品', 11);

  // ---- 4. 四軒寺（月窓寺・光専寺・蓮乗寺）& 北端 武蔵野八幡宮 ----
  addOrientedRectM(ctx, 58, 332, 22, 26, THETA_SUNROAD, 'shrine', true, '月窓寺', { heightScale: 0.82 });
  addRectM(ctx, 0, 360, 24, 386, 'shrine', true, '光専寺', { heightScale: 0.78 });
  addRectM(ctx, -37, 372, -13, 398, 'shrine', true, '蓮乗寺', { heightScale: 0.78 });
  addRectM(ctx, 24, 512, 58, 538, 'shrine', true, '武蔵野八幡宮 本殿', { heightScale: 0.90 });
  addRectM(ctx, 50, 482, 72, 504, 'shrine', true, '安養寺', { heightScale: 0.76 });

  subdivideOrientedColsM(
    ctx,
    -110,
    492,
    118,
    34,
    THETA_ITSUKAICHI,
    [
      { w: 36, label: '北町一丁目西', gapAfter: 5, heightScale: 0.88 },
      { w: 36, label: '八幡宮西住宅', gapAfter: 5, heightScale: 0.92 },
      { label: '八幡宮前角棟', heightScale: 0.98 },
    ],
    29
  );
  subdivideOrientedColsM(
    ctx,
    144,
    446,
    62,
    30,
    THETA_ITSUKAICHI,
    [
      { w: 28, label: '東町一丁目A', gapAfter: 5, heightScale: 0.92 },
      { label: '東町一丁目B', heightScale: 0.95 },
    ],
    31
  );

  // ---- 5. サンロード商店街（GSI実傾き 0.377 & Wave 1 STV 東西完全一致）& Enterable 1F 西友 ----
  const srEastBuildings: { n: number; d: number; name: string; signs: [number, number, number, string][] }[] = [
    {
      n: 92,
      d: 30,
      name: 'トクタケ・三菱UFJビル',
      signs: [
        [0.05, 0.34, 0x0ea5e9, '卑弥呼(1F)'],
        [0.38, 0.62, 0xdc2626, 'まち案内所'],
        [0.65, 0.96, 0xd97706, 'シェーキーズ'],
      ],
    },
    {
      n: 128,
      d: 32,
      name: '松屋・エクセルシオールビル',
      signs: [
        [0.04, 0.28, 0x0284c7, '靴のダイワ'],
        [0.31, 0.52, 0x059669, 'Lattice'],
        [0.55, 0.76, 0xd97706, '松屋'],
        [0.79, 0.97, 0xb45309, 'エクセルシオール'],
      ],
    },
    {
      n: 168,
      d: 34,
      name: '外口書店・マツキヨビル',
      signs: [
        [0.05, 0.34, 0x475569, '外口書店'],
        [0.37, 0.60, 0xec4899, '楽天モバイル'],
        [0.63, 0.97, 0xfacc15, 'マツモトキヨシ'],
      ],
    },
    {
      n: 210,
      d: 34,
      name: 'BOOKSルーエ・AOKIビル',
      signs: [
        [0.06, 0.54, 0x0284c7, 'BOOKSルーエ'],
        [0.58, 0.95, 0x1d4ed8, 'AOKI'],
      ],
    },
    {
      n: 256,
      d: 34,
      name: 'ボア・サンロードビル',
      signs: [
        [0.08, 0.52, 0x0f766e, 'Re.Ra.Ku'],
        [0.56, 0.94, 0x64748b, '太平太郎美容室'],
      ],
    },
    {
      n: 304,
      d: 34,
      name: '北サンロード・ABCビル',
      signs: [
        [0.08, 0.50, 0x1d4ed8, 'リンデ'],
        [0.54, 0.94, 0xdc2626, 'ABC-MART'],
      ],
    },
    {
      n: 356,
      d: 36,
      name: 'ラウンドワン吉祥寺',
      signs: [[0.10, 0.90, 0xdc2626, 'ROUND1']],
    },
  ];
  srEastBuildings.forEach((b, i) => {
    const ce = sunroadE(b.n) + 15.5;
    addOrientedRectM(ctx, ce, b.n, 18, b.d, THETA_SUNROAD, 'building', true, b.name, {
      heightScale: 1.0 + (i % 3) * 0.1,
      wallColor: i === 0 ? 0x354356 : 0x2a3646,
      roofColor: i === 0 ? 0x283444 : 0x202b39,
      signColor: i === 6 ? 0xdc2626 : 0x34d399,
    });
    for (const [t0, t1, col, lbl] of b.signs) {
      addStorefrontSignEdgeM(ctx, ce, b.n, 18, b.d, THETA_SUNROAD, 'W', t0, t1, col, lbl, 12);
    }
    if (i === 0) {
      addStorefrontSignEdgeM(ctx, ce, b.n, 18, b.d, THETA_SUNROAD, 'S', 0.05, 0.52, 0xdc2626, 'ホームメイト', 11);
      addStorefrontSignEdgeM(ctx, ce, b.n, 18, b.d, THETA_SUNROAD, 'S', 0.55, 0.95, 0x0284c7, 'アパマンショップ', 11);
      addStorefrontSignEdgeM(ctx, ce, b.n, 18, b.d, THETA_SUNROAD, 'E', 0.10, 0.85, 0x1e40af, '三菱UFJ銀行', 11);
    }
  });

  // Sunroad WEST side north of 元町通り (Wave 1 STV: OSドラッグ -> サンドラッグ2号 -> 洋服の青山 -> アパマン -> ココカラ/ねぎし!)
  const srWestNorth: { n: number; d: number; name: string; signs: [number, number, number, string][] }[] = [
    {
      n: 172,
      d: 26,
      name: 'OSドラッグ・サンドラッグビル',
      signs: [
        [0.06, 0.50, 0x059669, 'OSドラッグ'],
        [0.54, 0.96, 0xdc2626, 'サンドラッグ2号'],
      ],
    },
    {
      n: 210,
      d: 24,
      name: '青山・アパマンビル',
      signs: [
        [0.06, 0.56, 0x1d4ed8, '洋服の青山'],
        [0.60, 0.96, 0x0284c7, 'アパマン'],
      ],
    },
    {
      n: 260,
      d: 28,
      name: 'ココカラファインビル',
      signs: [
        [0.06, 0.58, 0x059669, 'ココカラファイン'],
        [0.62, 0.96, 0xd97706, 'ねぎし(2F)'],
      ],
    },
  ];
  srWestNorth.forEach((b) => {
    const ce = sunroadE(b.n) - 12.5;
    addOrientedRectM(ctx, ce, b.n, 12, b.d, THETA_SUNROAD, 'building', true, b.name, {
      heightScale: 1.08,
      wallColor: 0x2d3c4e,
      roofColor: 0x222e3d,
      signColor: 0x38bdf8,
    });
    for (const [t0, t1, col, lbl] of b.signs) {
      addStorefrontSignEdgeM(ctx, ce, b.n, 12, b.d, THETA_SUNROAD, 'E', t0, t1, col, lbl, 11);
    }
  });

  // Enterable 1F 西友吉祥寺店 (exact GSI roof +134, +299!)
  buildOrientedEnterable1FM(ctx, {
    id: 'seiyu',
    label: '西友吉祥寺店',
    ce: 134,
    cn: 299,
    wM: 32,
    dM: 58,
    thetaRad: THETA_OODORI,
    wallThickM: 3.0,
    heightScale: 1.44,
    wallColor: 0x313544,
    roofColor: 0x262a37,
    floorColor: 0x373c4d,
    tileColor: 0xd1d5db,
    accentColor: 0xf87171,
    doorsW: [[0, 14]],
    doorsE: [[0, 16]],
    doorsS: [[0, 12]],
    doorsN: [[0, 12]],
    escalatorLocal: { lx: 0, ly: 0, wM: 7, dM: 6 },
    countersLocal: [
      [-9, -14, 6, 4, '食品棚'],
      [9, -14, 6, 4, 'レジ列'],
      [-9, 14, 6, 4, '日用品'],
      [9, 14, 6, 4, '惣菜'],
    ],
  });
  addStorefrontSignEdgeM(ctx, 134, 299, 32, 58, THETA_OODORI, 'E', 0.08, 0.48, 0xd97706, 'ドンキ(2F)', 12);
  addStorefrontSignEdgeM(ctx, 134, 299, 32, 58, THETA_OODORI, 'E', 0.54, 0.92, 0x991b1b, '無印(3F)', 12);

  // Mid-blocks along 吉祥寺大通り west edge
  addOrientedRectM(ctx, honchoShindoE(178) + 18, 178, 22, 56, THETA_OODORI, 'building', true, '本町一丁目東商ビル', {
    heightScale: 1.12,
    wallColor: 0x2c3747,
    roofColor: 0x212a38,
    signColor: 0x38bdf8,
  });

  // ---- 6. 公園通り西側: PARCO 1F, ユニクロ, みずほ銀行, 東急 1F, 春木屋, エクセルホテル東急 ----
  buildOrientedEnterable1FM(ctx, {
    id: 'parco',
    label: '吉祥寺PARCO',
    ce: -168,
    cn: 68,
    wM: 38,
    dM: 40,
    thetaRad: THETA_GRID,
    wallThickM: 3.0,
    heightScale: 1.46,
    wallColor: 0x352e3e,
    roofColor: 0x2a2432,
    floorColor: 0x3a3244,
    tileColor: 0xe2e8f0,
    accentColor: 0xf43f5e,
    doorsE: [[0, 12]],
    doorsW: [[0, 10]],
    doorsN: [[0, 10]],
    doorsS: [[0, 10]],
    escalatorLocal: { lx: 0, ly: 0, wM: 7, dM: 5 },
    countersLocal: [
      [-9, -8, 6, 4, 'コスメ'],
      [9, -8, 6, 4, '受付'],
    ],
  });

  // ユニクロ吉祥寺店 (exact WGS84 -220, +71!)
  addOrientedRectM(ctx, -220, 74, 24, 26, THETA_KOEN, 'building', true, 'ユニクロ吉祥寺店', {
    heightScale: 1.3,
    wallColor: 0x45262b,
    roofColor: 0x341d21,
    signColor: 0xef4444,
  });
  addStorefrontSignEdgeM(ctx, -220, 74, 24, 26, THETA_KOEN, 'S', 0.1, 0.9, 0xdc2626, 'UNIQLO', 12);

  // みずほ銀行吉祥寺支店 (SINGLE clean block, exact WGS84 -189, +144!)
  addOrientedRectM(ctx, -189, 144, 26, 26, THETA_KOEN, 'building', true, 'みずほ銀行吉祥寺支店', {
    heightScale: 1.16,
    wallColor: 0x2a3b52,
    roofColor: 0x1e2c3f,
    signColor: 0x2563eb,
  });

  // Enterable 1F 東急百貨店 吉祥寺店 (exact GSI roof -173, +211!)
  buildOrientedEnterable1FM(ctx, {
    id: 'tokyu',
    label: '東急百貨店',
    ce: -173,
    cn: 211,
    wM: 56,
    dM: 54,
    thetaRad: THETA_KOEN,
    wallThickM: 3.4,
    heightScale: 1.56,
    wallColor: 0x2c384a,
    roofColor: 0x222d3d,
    floorColor: 0x384150,
    tileColor: 0xfef3c7,
    accentColor: 0xfbbf24,
    doorsE: [[0, 16]],
    doorsN: [[0, 14]],
    doorsS: [[0, 12]],
    doorsW: [[0, 12]],
    escalatorLocal: { lx: 0, ly: 0, wM: 8, dM: 6 },
    countersLocal: [
      [-14, -12, 9, 4, '化粧品'],
      [14, -12, 9, 4, '宝飾'],
      [-14, 12, 9, 4, 'ブランド'],
      [14, 12, 9, 4, 'デパ地下口'],
    ],
  });

  // 春木屋 吉祥寺店 (exact WGS84 -215.7, +294.0!)
  addOrientedRectM(ctx, -216, 294, 16, 14, THETA_KOEN, 'building', true, '春木屋 吉祥寺店', {
    heightScale: 0.78,
    wallColor: 0x453227,
    roofColor: 0x35261d,
    signColor: 0xd97706,
  });

  // 吉祥寺エクセルホテル東急 (exact GSI roof -114, +348!)
  addOrientedRectM(ctx, -114, 348, 48, 34, THETA_KOEN, 'building', true, 'エクセルホテル東急', {
    heightScale: 1.48,
    wallColor: 0x283548,
    roofColor: 0x1e2838,
    signColor: 0x38bdf8,
  });

  // ---- 7. 吉祥寺大通り東側: ヨドバシ吉祥寺 1F (+167, +186) & 三菱UFJ信託銀行 ----
  addOrientedRectM(ctx, 118, 72, 30, 56, THETA_OODORI, 'building', true, '三菱UFJ信託銀行ビル', {
    heightScale: 1.18,
    wallColor: 0x29374a,
    roofColor: 0x1f2b3b,
    signColor: 0x38bdf8,
  });
  buildOrientedEnterable1FM(ctx, {
    id: 'yodobashi',
    label: 'ヨドバシ吉祥寺',
    ce: 168,
    cn: 186,
    wM: 48,
    dM: 54,
    thetaRad: THETA_OODORI,
    wallThickM: 3.4,
    heightScale: 1.54,
    wallColor: 0x26344a,
    roofColor: 0x1c283b,
    floorColor: 0x2c3c52,
    tileColor: 0xbae6fd,
    accentColor: 0x38bdf8,
    doorsW: [[0, 18]],
    doorsN: [[0, 14]],
    doorsS: [[0, 12]],
    doorsE: [[0, 12]],
    escalatorLocal: { lx: 0, ly: 0, wM: 8, dM: 6 },
    countersLocal: [
      [-12, -14, 10, 4, 'カメラ'],
      [12, -14, 10, 4, 'スマホ'],
      [-12, 14, 10, 4, 'PC売場'],
      [12, 14, 10, 4, 'レジ'],
    ],
  });

  addOrientedRectM(ctx, 198, 286, 40, 48, THETA_OODORI, 'building', true, '本町一丁目東ビル', {
    heightScale: 1.10,
    wallColor: 0x2c3747,
    roofColor: 0x212a36,
    signColor: 0x64748b,
  });
}
