import {
  THETA_ITSUKAICHI,
  THETA_JR,
  THETA_KOEN,
  THETA_OODORI,
  THETA_SUNROAD,
  addBusM,
  addOrientedChamferM,
  addOrientedRectM,
  addPillarM,
  addRectM,
  addStorefrontSignEdgeM,
  buildOrientedEnterable1FM,
  inokashiraN,
  itsukaichiN,
  koenE,
  localToEN,
  oodoriE,
  subdivideOrientedColsM,
  sunroadE,
  type KichijojiBuildCtx,
} from './kichijojiCoords';

/**
 * Builds WGS84 aerial-accurate North-of-JR Kichijoji Core buildings (1ビル＝1外形 + 1F軒先看板):
 * - North Exit Rotary buses & Koban
 * - Harmonica Yokocho (real East->West 5-alley order: 仲見世・中央・朝日・のれん・祥和会, consolidated rowhouses)
 * - Dia-gai 3 branches, unified さとう・小ざさ角ビル, 吉祥寺コスモ, Enterable 1F レンガ館モール (EAST of Koen-dori!)
 * - Enterable 1F コピスA/B, unified いなりやビル (吉祥寺ロフト 1F NW of Coppice!)
 * - Sunroad multi-tenant buildings (シュープラザビル / エビス会館 / ルーエ / ロア / 菅井) + 本町新道 + Enterable 1F 西友
 * - Shiken-dera real temple placements (月窓寺・光専寺・蓮乗寺・安養寺) & 武蔵野八幡宮 (+41m, +525m!)
 * - West of Koen-dori: Enterable 1F PARCO, ユニクロ (Nakamichi fork!), Enterable 1F 東急百貨店, エクセルホテル東急
 * - East of Oodori: Enterable 1F ヨドバシ吉祥寺 (+167m, +186m) & consolidated east blocks
 */
export function buildKichijojiBlocksNorth(ctx: KichijojiBuildCtx): void {
  // ---- 0. NORTH EXIT ROTARY BUSES & KOBAN ----
  addBusM(ctx, 5, 44, 10, 3.2, THETA_JR + Math.PI / 2, 'kanto', '関東バス');
  addBusM(ctx, 27, 41, 9.5, 3.2, THETA_JR + Math.PI / 2, 'kanto', 'ムーバス');
  addBusM(ctx, 50, 38, 10, 3.2, THETA_JR + Math.PI / 2, 'odakyu', '小田急バス');
  addOrientedRectM(ctx, -14, 24, 6.5, 5.5, THETA_JR, 'building', true, '北口交番', {
    heightScale: 0.56,
    wallColor: 0x263241,
    roofColor: 0x1e293b,
    signColor: 0xfbbf24,
  });

  // ---- 1. ハモニカ横丁 (本町1-1 — 5 alleys E->W: 仲見世・中央・朝日・のれん・祥和会) ----
  // Consolidated wooden nagaya rowhouse strips (6 strips × 2 rows = 12 unified blocks, 4.2m alleys!)
  const hCE = -71;
  const hCN = 49;
  const hStrips: [number, number, string?][] = [
    [-51.0, -40.1, '祥和会横丁棟'],
    [-35.9, -22.1, 'のれん長屋棟'],
    [-17.9, -4.1, '朝日通長屋棟'],
    [0.1, 13.9, '中央通長屋棟'],
    [18.1, 31.9, '仲見世長屋棟'],
    [36.1, 49.0, 'ダイヤ街ビル'],
  ];
  hStrips.forEach(([lx0, lx1, name], idx) => {
    const bw = lx1 - lx0;
    const lx = (lx0 + lx1) / 2;
    const isCorner = idx === 5;
    // South row (ly = -18.5 .. -2.1)
    const [se, sn] = localToEN(hCE, hCN, lx, -10.3, THETA_JR);
    addOrientedRectM(ctx, se, sn, bw, 16.4, THETA_JR, 'building', true, undefined, {
      heightScale: isCorner ? 0.92 : 0.48 + (idx % 2) * 0.08,
      wallColor: isCorner ? 0x252d3a : 0x2c241f,
      roofColor: isCorner ? 0x1f2836 : idx % 2 === 0 ? 0x3b2d24 : 0x322823,
      signColor: isCorner ? 0xfbbf24 : idx % 2 === 0 ? 0xef4444 : 0xf97316,
    });
    // North row (ly = +2.1 .. +18.5)
    const [ne, nn] = localToEN(hCE, hCN, lx, 10.3, THETA_JR);
    addOrientedRectM(ctx, ne, nn, bw, 16.4, THETA_JR, 'building', true, isCorner ? name : undefined, {
      heightScale: isCorner ? 0.98 : 0.50 + ((idx + 1) % 2) * 0.08,
      wallColor: isCorner ? 0x252d3a : 0x2c241f,
      roofColor: isCorner ? 0x1f2836 : idx % 2 === 0 ? 0x352c26 : 0x3a2a24,
      signColor: isCorner ? 0xfde68a : idx % 2 === 0 ? 0xf59e0b : 0xf87171,
    });

    // Attach 1F storefront awnings facing the alleys/streets (建物 ≠ テナント)
    if (idx === 0) {
      addStorefrontSignEdgeM(ctx, ne, nn, bw, 16.4, THETA_JR, 'N', 0.1, 0.9, 0xef4444, 'ハモキチ');
    } else if (idx === 1) {
      addStorefrontSignEdgeM(ctx, se, sn, bw, 16.4, THETA_JR, 'E', 0.1, 0.9, 0xf97316, '天音');
    } else if (idx === 2) {
      addStorefrontSignEdgeM(ctx, ne, nn, bw, 16.4, THETA_JR, 'W', 0.1, 0.9, 0xef4444, 'みんみん');
      addStorefrontSignEdgeM(ctx, se, sn, bw, 16.4, THETA_JR, 'E', 0.1, 0.9, 0xf59e0b, 'ミュンヘン');
    } else if (idx === 3) {
      addStorefrontSignEdgeM(ctx, ne, nn, bw, 16.4, THETA_JR, 'E', 0.1, 0.9, 0xf97316, 'ポヨ');
      addStorefrontSignEdgeM(ctx, se, sn, bw, 16.4, THETA_JR, 'W', 0.1, 0.9, 0xef4444, 'ささの葉');
    } else if (idx === 4) {
      addStorefrontSignEdgeM(ctx, ne, nn, bw, 16.4, THETA_JR, 'E', 0.1, 0.9, 0xf59e0b, '片口');
    } else if (idx === 5) {
      addStorefrontSignEdgeM(ctx, ne, nn, bw, 16.4, THETA_JR, 'N', 0.08, 0.52, 0xf59e0b, '吉野家');
      addStorefrontSignEdgeM(ctx, ne, nn, bw, 16.4, THETA_JR, 'N', 0.56, 0.96, 0xef4444, '鳥貴族');
    }
  });

  // ---- 2. ダイヤ街・さとう・小ざさ・コスモビル・レンガ館モール1F (EAST of 公園通り!) ----
  // Unified chamfered corner building: さとう・小ざさビル (WGS84 -66.1, +97.3)
  addOrientedChamferM(ctx, -69, 98, 22, 18, THETA_JR, 3.5, 'building', 'さとう・小ざさビル', {
    heightScale: 0.84,
    wallColor: 0x38281f,
    roofColor: 0x2f211a,
    signColor: 0xfbbf24,
  });
  addStorefrontSignEdgeM(ctx, -69, 98, 22, 18, THETA_JR, 'N', 0.06, 0.60, 0xd97706, '吉祥寺さとう', 11);
  addStorefrontSignEdgeM(ctx, -69, 98, 22, 18, THETA_JR, 'N', 0.64, 0.96, 0x92400e, '小ざさ', 11);

  // Dia-gai SW parcel (between Koen-dori & Dia-gai South / Heiwa-dori)
  addOrientedRectM(ctx, -98, 102, 26, 20, THETA_JR, 'building', true, 'ダイヤ南西ビル', {
    heightScale: 0.94,
    wallColor: 0x252d3a,
    roofColor: 0x1e2836,
    signColor: 0x38bdf8,
  });

  // Dia-gai SE / Sunroad V-fork (EXACT match to Zenrin WGS84 + user Google Street View photo!)
  // Left->Right facing North from Heiwa-dori rotary:
  //   ダイヤ南東ビル (white, e=-34) | ダイヤ街 東入口 (e=-18..-8) | サンドラッグ・マック wedge (e=-1, 本町1-9-12) | サンロード入口 (e=6) | トクタケ・ダイヤバローレビル (ホームメイト/シェーキーズ/三菱UFJ, e=+18..+34!)
  addOrientedRectM(ctx, -35, 96, 20, 21, THETA_JR, 'building', true, 'ダイヤ南東ビル', {
    heightScale: 1.06,
    wallColor: 0x364152,
    roofColor: 0x2a3442,
    signColor: 0xe2e8f0,
  });
  addOrientedRectM(ctx, -1, 95, 14, 21, THETA_SUNROAD, 'building', true, 'サンドラッグ', {
    heightScale: 1.04,
    wallColor: 0x263242,
    roofColor: 0x1e2836,
    signColor: 0xef4444,
  });
  // Directly visible from Heiwa-dori looking North (red Sundrug front under canopy!)
  addStorefrontSignEdgeM(ctx, -1, 95, 14, 21, THETA_SUNROAD, 'S', 0.06, 0.94, 0xdc2626, 'サンドラッグ', 11);
  // Facing East into Sunroad arcade
  addStorefrontSignEdgeM(ctx, -1, 95, 14, 21, THETA_SUNROAD, 'E', 0.08, 0.56, 0xdc2626, 'マクドナルド', 11);
  addStorefrontSignEdgeM(ctx, -1, 95, 14, 21, THETA_SUNROAD, 'E', 0.58, 0.95, 0x059669, 'サンドラッグ', 10);

  // Enterable 1F レンガ館モール (WGS84 -94.4, +146.9 — EAST of 公園通り!)
  buildOrientedEnterable1FM(ctx, {
    id: 'rengakan',
    label: 'レンガ館',
    ce: -95,
    cn: 147,
    wM: 28,
    dM: 26,
    thetaRad: THETA_JR,
    wallThickM: 2.8,
    heightScale: 1.24,
    kind: 'red_brick',
    wallColor: 0x5c2320,
    roofColor: 0x451a19,
    floorColor: 0x312622,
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

  // Unified multi-tenant 吉祥寺コスモビル (WGS84 -73.8, +142.7)
  addOrientedRectM(ctx, -67, 143, 22, 26, THETA_JR, 'building', true, '吉祥寺コスモビル', {
    heightScale: 1.18,
    wallColor: 0x263140,
    roofColor: 0x1e2835,
    signColor: 0x38bdf8,
  });
  addStorefrontSignEdgeM(ctx, -67, 143, 22, 26, THETA_JR, 'S', 0.1, 0.9, 0x0284c7, 'コスモ商店街', 11);

  // Dia-gai NE consolidated blocks (north of Dia-gai East, south of Motomachi-dori)
  // West side = ダイヤ北中ビル | East side (本町1-9-10, real e=-2.4, n=116.1) = シュープラザビル (WEST side of Sunroad, NORTH of McDonald's!)
  addOrientedRectM(ctx, -34, 138, 26, 24, THETA_JR, 'building', true, 'ダイヤ北中ビル', {
    heightScale: 0.96,
    wallColor: 0x252d3a,
    roofColor: 0x1e2836,
    signColor: 0x38bdf8,
  });
  addOrientedRectM(ctx, sunroadE(124) - 16, 124, 16, 25, THETA_SUNROAD, 'building', true, 'シュープラザビル', {
    heightScale: 1.14,
    wallColor: 0x24303e,
    roofColor: 0x1c2633,
    signColor: 0x059669,
  });
  addStorefrontSignEdgeM(ctx, sunroadE(124) - 16, 124, 16, 25, THETA_SUNROAD, 'E', 0.08, 0.56, 0x059669, 'シュープラザ', 11);
  addStorefrontSignEdgeM(ctx, sunroadE(124) - 16, 124, 16, 25, THETA_SUNROAD, 'E', 0.58, 0.95, 0x0284c7, 'ダイソー2F/魚べい3F', 10);

  // ---- 3. コピス吉祥寺 A/B館 1F (WGS84 -32.4, +206.9) & いなりやビル（ロフト）1F (-65.3, +248.9) ----
  buildOrientedEnterable1FM(ctx, {
    id: 'coppice_a',
    label: 'コピスA館',
    ce: -60,
    cn: 207,
    wM: 36,
    dM: 48,
    thetaRad: THETA_JR,
    wallThickM: 3.0,
    heightScale: 1.38,
    wallColor: 0x22303c,
    roofColor: 0x1d2934,
    floorColor: 0x24313d,
    tileColor: 0xcbd5e1,
    accentColor: 0x34d399,
    doorsS: [[0, 12]],
    doorsE: [[0, 14]],
    doorsN: [[0, 10]],
    doorsW: [[0, 10]],
    escalatorLocal: { lx: 0, ly: 0, wM: 7, dM: 5 },
    countersLocal: [
      [-10, -8, 6, 4, 'レジ'],
      [8, 12, 7, 4, '雑貨'],
    ],
    pillarsLocal: [[-8, -14], [8, -14], [-8, 14], [8, 14]],
  });

  buildOrientedEnterable1FM(ctx, {
    id: 'coppice_b',
    label: 'コピスB館',
    ce: -4,
    cn: 207,
    wM: 36,
    dM: 48,
    thetaRad: THETA_JR,
    wallThickM: 3.0,
    heightScale: 1.32,
    wallColor: 0x212f3a,
    roofColor: 0x1b2732,
    floorColor: 0x23303b,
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
    pillarsLocal: [[-8, 0], [8, 0]],
  });

  // 1 single unified いなりやビル（吉祥寺ロフト 1F — NW of Coppice! WGS84 -65.3, +248.9）
  buildOrientedEnterable1FM(ctx, {
    id: 'loft',
    label: 'いなりやビル（ロフト）',
    ce: -65,
    cn: 256,
    wM: 38,
    dM: 24,
    thetaRad: THETA_JR,
    wallThickM: 2.6,
    heightScale: 1.34,
    wallColor: 0x2b2922,
    roofColor: 0x24221c,
    floorColor: 0x2d2b24,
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
  addStorefrontSignEdgeM(ctx, -65, 256, 38, 24, THETA_JR, 'S', 0.08, 0.56, 0xd97706, '吉祥寺ロフト', 11);
  addStorefrontSignEdgeM(ctx, -65, 256, 38, 24, THETA_JR, 'S', 0.60, 0.94, 0x991b1b, '無印良品', 11);

  // ---- 4. 四軒寺（月窓寺・光専寺・蓮乗寺・安養寺）& 北端アンカー 武蔵野八幡宮 ----
  // 月窓寺 (directly west of North Sunroad! exact Zenrin WGS84 +58.3, +331.9)
  addOrientedRectM(ctx, 58, 332, 20, 26, THETA_SUNROAD, 'shrine', true, '月窓寺', { heightScale: 0.82 });
  // 光専寺 (WGS84 +12.0, +373.1)
  addRectM(ctx, 0, 360, 24, 386, 'shrine', true, '光専寺', { heightScale: 0.78 });
  // 蓮乗寺 (WGS84 -24.8, +385.4)
  addRectM(ctx, -37, 372, -13, 398, 'shrine', true, '蓮乗寺', { heightScale: 0.78 });

  // 北側（五日市街道北）: 武蔵野八幡宮 本殿 (WGS84 +41.2, +525.4) & 安養寺 (+60.1, +493.0)
  addRectM(ctx, 24, 512, 58, 538, 'shrine', true, '武蔵野八幡宮 本殿', { heightScale: 0.90 });
  addRectM(ctx, 32, 474, 50, 488, 'shrine', true, '神楽殿', { heightScale: 0.62 });
  addRectM(ctx, 8, 466, 24, 484, 'shrine', true, '社務所', { heightScale: 0.60 });
  addRectM(ctx, 50, 482, 72, 504, 'shrine', true, '安養寺', { heightScale: 0.76 });

  // North of Itsukaichi-kaido flanking blocks (West & East of Hachimangu)
  subdivideOrientedColsM(
    ctx,
    -110,
    458,
    130,
    38,
    THETA_ITSUKAICHI,
    [
      { w: 40, label: '北町一丁目西', gapAfter: 5, heightScale: 0.88 },
      { w: 40, label: '八幡宮西住宅', gapAfter: 5, heightScale: 0.92 },
      { label: '八幡宮前角棟', heightScale: 0.98 },
    ],
    29
  );
  subdivideOrientedColsM(
    ctx,
    130,
    438,
    66,
    34,
    THETA_ITSUKAICHI,
    [
      { w: 30, label: '東町一丁目A', gapAfter: 5, heightScale: 0.92 },
      { label: '東町一丁目B', heightScale: 0.95 },
    ],
    31
  );

  // ---- 5. サンロード東側 テナント統合ビル群（実Zenrin WGS84座標・南→北順）& Enterable 1F 西友吉祥寺店 ----
  // 7 unified multi-tenant buildings snapped to true Sunroad East (sunroadE(n) + 6m)
  const srBuildings: { n: number; d: number; name: string; signs: [number, number, number, string][] }[] = [
    {
      n: 92,
      d: 32,
      name: 'トクタケ・三菱UFJビル',
      signs: [
        [0.06, 0.42, 0x1e40af, '三菱UFJ銀行'],
        [0.46, 0.78, 0xd97706, 'シェーキーズB1'],
        [0.80, 0.96, 0x059669, 'ホームメイト'],
      ],
    },
    {
      n: 129,
      d: 34,
      name: '松屋・エクセルシオールビル',
      signs: [
        [0.06, 0.38, 0xb45309, 'エクセルシオール'],
        [0.42, 0.72, 0xd97706, '松屋'],
        [0.75, 0.96, 0x059669, 'Lattice'],
      ],
    },
    {
      n: 168,
      d: 36,
      name: 'マツキヨ・アソルティビル',
      signs: [
        [0.06, 0.44, 0xfacc15, 'マツモトキヨシ'],
        [0.48, 0.72, 0xb91c1c, '俺流塩/一蘭'],
        [0.75, 0.96, 0x059669, 'OSドラッグ'],
      ],
    },
    {
      n: 210,
      d: 38,
      name: 'BOOKSルーエ・青山ビル',
      signs: [
        [0.06, 0.46, 0x0284c7, 'BOOKSルーエ'],
        [0.50, 0.75, 0x1d4ed8, '洋服の青山'],
        [0.78, 0.96, 0x334155, 'AOKI'],
      ],
    },
    {
      n: 256,
      d: 38,
      name: 'サンロードプラザ・春木屋ビル',
      signs: [
        [0.08, 0.54, 0x059669, 'ココカラファイン'],
        [0.58, 0.94, 0xd97706, '春木屋'],
      ],
    },
    {
      n: 304,
      d: 38,
      name: 'ボア・サンロードビル',
      signs: [
        [0.08, 0.52, 0x1d4ed8, 'リンデ'],
        [0.56, 0.94, 0x0f766e, 'J:COM'],
      ],
    },
    {
      n: 356,
      d: 38,
      name: 'ラウンドワン吉祥寺',
      signs: [[0.10, 0.90, 0xdc2626, 'ROUND1']],
    },
  ];
  srBuildings.forEach((b, i) => {
    const srEast = sunroadE(b.n) + 5.5;
    const ce = srEast + 11.5;
    addOrientedRectM(ctx, ce, b.n, 21, b.d, THETA_SUNROAD, 'building', true, b.name, {
      heightScale: 1.0 + (i % 3) * 0.1,
      wallColor: i === 0 ? 0x2f3b4c : 0x222c3a,
      roofColor: i === 0 ? 0x232d3b : 0x1b2430,
      signColor: i === 6 ? 0xdc2626 : 0x34d399,
    });
    for (const [t0, t1, col, lbl] of b.signs) {
      addStorefrontSignEdgeM(ctx, ce, b.n, 21, b.d, THETA_SUNROAD, 'W', t0, t1, col, lbl, 12);
    }
    if (i === 0) {
      // Right corner of Street View photo looking north from Heiwa-dori rotary!
      addStorefrontSignEdgeM(ctx, ce, b.n, 21, b.d, THETA_SUNROAD, 'S', 0.06, 0.56, 0xdc2626, 'ホームメイト', 11);
      addStorefrontSignEdgeM(ctx, ce, b.n, 21, b.d, THETA_SUNROAD, 'S', 0.58, 0.96, 0x0284c7, 'アパマンショップ', 11);
    }
  });

  // Enterable 1F 西友吉祥寺店 (1 unified building between 本町新道 & 吉祥寺大通り! WGS84 +133.7, +298.9)
  buildOrientedEnterable1FM(ctx, {
    id: 'seiyu',
    label: '西友吉祥寺店',
    ce: 128,
    cn: 299,
    wM: 30,
    dM: 62,
    thetaRad: THETA_OODORI,
    wallThickM: 3.0,
    heightScale: 1.44,
    wallColor: 0x262934,
    roofColor: 0x1f222d,
    floorColor: 0x282b36,
    tileColor: 0xd1d5db,
    accentColor: 0xf87171,
    doorsW: [[0, 14]],
    doorsE: [[0, 16]],
    doorsS: [[0, 12]],
    doorsN: [[0, 12]],
    escalatorLocal: { lx: 0, ly: 0, wM: 7, dM: 6 },
    countersLocal: [
      [-9, -16, 6, 4, '食品棚'],
      [9, -16, 6, 4, 'レジ列'],
      [-9, 16, 6, 4, '日用品'],
      [9, 16, 6, 4, '惣菜'],
    ],
    pillarsLocal: [[-7, -6], [7, -6], [-7, 6], [7, 6]],
  });
  addStorefrontSignEdgeM(ctx, 128, 299, 30, 62, THETA_OODORI, 'E', 0.08, 0.48, 0xd97706, 'ドンキ(2F)', 12);
  addStorefrontSignEdgeM(ctx, 128, 299, 30, 62, THETA_OODORI, 'E', 0.54, 0.92, 0x991b1b, '無印(3F)', 12);

  // Mid-blocks along 吉祥寺大通り west edge south of Seiyu & north of Seiyu
  addOrientedRectM(ctx, 97, 178, 22, 66, THETA_OODORI, 'building', true, '本町一丁目東商ビル', {
    heightScale: 1.12,
    wallColor: 0x242e3b,
    roofColor: 0x1c2530,
    signColor: 0x38bdf8,
  });
  addOrientedRectM(ctx, 118, 238, 22, 34, THETA_OODORI, 'building', true, '大通り本町中ビル', {
    heightScale: 1.06,
    wallColor: 0x262e3a,
    roofColor: 0x1d2530,
    signColor: 0x34d399,
  });
  addOrientedRectM(ctx, 140, 366, 28, 34, THETA_OODORI, 'building', true, '五日市南角ビル', {
    heightScale: 1.1,
    wallColor: 0x252e3c,
    roofColor: 0x1d2430,
    signColor: 0x38bdf8,
  });

  // ---- 6. 公園通り西側: PARCO 1F, ユニクロ (中道通り入口!), 東急百貨店 1F, エクセルホテル東急 ----
  // Enterable 1F 吉祥寺PARCO (WGS84 -167.8, +56.0)
  buildOrientedEnterable1FM(ctx, {
    id: 'parco',
    label: '吉祥寺PARCO',
    ce: -172,
    cn: 64,
    wM: 36,
    dM: 40,
    thetaRad: THETA_JR,
    wallThickM: 3.0,
    heightScale: 1.46,
    wallColor: 0x2a2430,
    roofColor: 0x221d28,
    floorColor: 0x2a2531,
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
    pillarsLocal: [[-7, 8], [7, 8]],
  });

  // ユニクロ吉祥寺店 (WGS84 -220.1, +71.1 — right above 中道通り入口 -220.8, +47.3!)
  addOrientedRectM(ctx, -220, 72, 26, 26, THETA_JR, 'building', true, 'ユニクロ吉祥寺店', {
    heightScale: 1.3,
    wallColor: 0x3b1f24,
    roofColor: 0x2a181c,
    signColor: 0xef4444,
  });
  addStorefrontSignEdgeM(ctx, -220, 72, 26, 26, THETA_JR, 'S', 0.1, 0.9, 0xdc2626, 'UNIQLO', 12);

  // 中道通り consolidated boutique blocks — split strictly clear of 吉祥寺通り (e≈-296.4..-280.4)!
  subdivideOrientedColsM(
    ctx,
    -366,
    84,
    112,
    20,
    THETA_JR,
    [
      { w: 54, label: '中道通り西棟', gapAfter: 4, heightScale: 0.78 },
      { label: '中道通り中棟', heightScale: 0.84 },
    ],
    54
  );
  addOrientedRectM(ctx, -257, 69, 26, 20, THETA_JR, 'building', true, '中道通り東棟', {
    heightScale: 0.88,
    wallColor: 0x262e3a,
    roofColor: 0x1e2530,
    signColor: 0xfde68a,
  });

  // West of Koen-dori between Nakamichi & Showa-dori:
  // Real みずほ銀行吉祥寺支店 (本町2-2-13, exact Zenrin WGS84 -191.5, +148.2) + adjacent south-east corner block
  addOrientedRectM(ctx, -192, 148, 28, 26, THETA_KOEN, 'building', true, 'みずほ銀行吉祥寺支店', {
    heightScale: 1.16,
    wallColor: 0x233144,
    roofColor: 0x182332,
    signColor: 0x2563eb,
  });
  addOrientedRectM(ctx, -166, 125, 18, 24, THETA_KOEN, 'building', true, '本町二丁目南ビル', {
    heightScale: 1.02,
    wallColor: 0x252d3c,
    roofColor: 0x1d2532,
    signColor: 0x38bdf8,
  });

  // Enterable 1F 東急百貨店 吉祥寺店 (WGS84 -173.1, +210.9)
  buildOrientedEnterable1FM(ctx, {
    id: 'tokyu',
    label: '東急百貨店',
    ce: -173,
    cn: 211,
    wM: 58,
    dM: 54,
    thetaRad: THETA_KOEN,
    wallThickM: 3.4,
    heightScale: 1.56,
    wallColor: 0x232d3b,
    roofColor: 0x1d2633,
    floorColor: 0x29303b,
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
    pillarsLocal: [[-12, 0], [12, 0], [0, -14], [0, 14]],
  });

  // 吉祥寺エクセルホテル東急 (WGS84 -114.1, +348.2 — north of 八丁通り!)
  addOrientedRectM(ctx, -114, 348, 50, 32, THETA_JR, 'building', true, 'エクセルホテル東急', {
    heightScale: 1.48,
    wallColor: 0x212c3c,
    roofColor: 0x18212f,
    signColor: 0x38bdf8,
  });

  // West residential / commercial edge east of 吉祥寺通り
  subdivideOrientedColsM(
    ctx,
    -200,
    376,
    68,
    36,
    THETA_JR,
    [
      { w: 32, label: '本町二丁目西', gapAfter: 4, heightScale: 0.88 },
      { label: '五日市南西', heightScale: 0.92 },
    ],
    56
  );

  // ---- 7. 吉祥寺大通り東側: ヨドバシ吉祥寺 1F (WGS84 +167.3, +186.2) & 東口ビル群 ----
  // Consolidated buildings south of Yodobashi (east of 吉祥寺大通り, north of JR) — real 三菱UFJ信託銀行 (本町1-17-3, e=+109.2, n=+86.0)
  addOrientedRectM(ctx, 134, 66, 34, 62, THETA_OODORI, 'building', true, '三菱UFJ信託銀行ビル', {
    heightScale: 1.18,
    wallColor: 0x202b3a,
    roofColor: 0x182230,
    signColor: 0x38bdf8,
  });
  // Real みずほ銀行吉祥寺支店 (本町2-2-13, exact Zenrin WGS84 -191.5, +148.2 — WEST of Koen-dori!)
  addOrientedRectM(ctx, -192, 148, 30, 28, THETA_JR, 'building', true, 'みずほ銀行吉祥寺支店', {
    heightScale: 1.16,
    wallColor: 0x233144,
    roofColor: 0x182332,
    signColor: 0x2563eb,
  });

  // Enterable 1F ヨドバシカメラ マルチメディア吉祥寺 (exact WGS84 +167.3, +186.2!)
  buildOrientedEnterable1FM(ctx, {
    id: 'yodobashi',
    label: 'ヨドバシ吉祥寺',
    ce: 168,
    cn: 186,
    wM: 50,
    dM: 56,
    thetaRad: THETA_OODORI,
    wallThickM: 3.4,
    heightScale: 1.54,
    wallColor: 0x1e293b,
    roofColor: 0x172030,
    floorColor: 0x1f2b3c,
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
    pillarsLocal: [[-10, 0], [10, 0]],
  });

  // Consolidated blocks north of Yodobashi up to 五日市街道 (east edge; theater is further east at e=+340m)
  addOrientedRectM(ctx, 182, 274, 44, 52, THETA_OODORI, 'building', true, '本町一丁目東ビルA', {
    heightScale: 1.12,
    wallColor: 0x242e3b,
    roofColor: 0x1c2430,
    signColor: 0x64748b,
  });
  addOrientedRectM(ctx, 198, 344, 46, 52, THETA_OODORI, 'building', true, '本町一丁目東ビルB', {
    heightScale: 1.08,
    wallColor: 0x242e3b,
    roofColor: 0x1c2430,
    signColor: 0x38bdf8,
  });

  // ---- 8. Dense urban infill (中道西・本町二丁目西・東町一丁目東・北町一丁目) ----
  // West of Kichijoji-dori (kichijojiDoriE ~ -292..-262), north of Nakamichi-dori
  addOrientedRectM(ctx, -384, 152, 58, 36, THETA_JR, 'building', true, undefined, {
    heightScale: 0.72,
    wallColor: 0x242a34,
    roofColor: 0x1b2029,
  });
  addOrientedRectM(ctx, -372, 224, 62, 38, THETA_JR, 'building', true, undefined, {
    heightScale: 0.78,
    wallColor: 0x252c36,
    roofColor: 0x1c212a,
  });
  addOrientedRectM(ctx, -356, 304, 64, 42, THETA_JR, 'building', true, undefined, {
    heightScale: 0.74,
    wallColor: 0x232a35,
    roofColor: 0x1a2029,
  });
  addOrientedRectM(ctx, -342, 378, 56, 36, THETA_ITSUKAICHI, 'building', true, undefined, {
    heightScale: 0.76,
    wallColor: 0x262d38,
    roofColor: 0x1d232d,
  });
  addOrientedRectM(ctx, -340, 488, 60, 42, THETA_ITSUKAICHI, 'building', true, undefined, {
    heightScale: 0.70,
    wallColor: 0x242b35,
    roofColor: 0x1b202a,
  });

  // East of Yodobashi & 本町一丁目東ビルA/B (strictly north of JR, south of Itsukaichi-kaido)
  addOrientedRectM(ctx, 248, 64, 46, 54, THETA_OODORI, 'building', true, undefined, {
    heightScale: 0.86,
    wallColor: 0x252b36,
    roofColor: 0x1c212b,
  });
  addOrientedRectM(ctx, 258, 174, 44, 58, THETA_OODORI, 'building', true, undefined, {
    heightScale: 0.82,
    wallColor: 0x232934,
    roofColor: 0x1a1f28,
  });
  addOrientedRectM(ctx, 272, 272, 42, 54, THETA_OODORI, 'building', true, undefined, {
    heightScale: 0.78,
    wallColor: 0x252c36,
    roofColor: 0x1c212a,
  });

  // Higashicho 1-chome north-east block (north of Itsukaichi-kaido, east of Oodori)
  addOrientedRectM(ctx, 252, 456, 46, 36, THETA_ITSUKAICHI, 'building', true, undefined, {
    heightScale: 0.74,
    wallColor: 0x242a34,
    roofColor: 0x1b2029,
  });
  addOrientedRectM(ctx, 258, 514, 48, 36, THETA_ITSUKAICHI, 'building', true, undefined, {
    heightScale: 0.72,
    wallColor: 0x222832,
    roofColor: 0x191e27,
  });

  // Subtle corner guard pillar clearing Koen-dori & Heiwa-dori
  void inokashiraN;
  void itsukaichiN;
  void koenE;
  void oodoriE;
  addPillarM(ctx, -150, 92, 1.3);
}
