import {
  KEIO_NODES,
  THETA_GRID,
  THETA_INOKASHIRA,
  THETA_JR,
  THETA_NANAI,
  THETA_OODORI,
  THETA_SUEHIRO,
  addOrientedRectM,
  addPillarM,
  addRailSegM,
  addRectM,
  addStorefrontSignEdgeM,
  addWaterPolyM,
  buildOrientedEnterable1FM,
  jrN,
  subdivideOrientedColsM,
  type KichijojiBuildCtx,
} from './kichijojiCoords';

/**
 * GSI zoom-18 aerial-locked South-of-JR Kichijoji Core & official Inokashira Park:
 * - Horizontal JR Chuo/Sobu viaduct (+0.92°) + integrated アトレ本館 / 東館 1F
 * - キラリナ京王 1F + curved SSE Keio viaduct traced directly onto GSI photo
 * - オデヲン, LABI 1F, 末広通り, ドンキ, 丸井 1F, 武蔵野公会堂, 東急REI, いせや総本店/公園店
 * - EXACT GSI-traced 井の頭池, 七井橋 (-256,-356 -> -196,-328), 弁天島 (-348,-352),
 *   ボート場桟橋 (-236,-380), 野外ステージ (-90,-354), ペパカフェ・フォレスト (-257,-462), ひょうたん橋!
 */
export function buildKichijojiBlocksSouth(ctx: KichijojiBuildCtx): void {
  // ---- 1. JR CHUO/SOBU ELEVATED VIADUCT & INTEGRATED ATRE 1F ----
  addRailSegM(ctx, -445, jrN(-445), -270, jrN(-270), 26, 'JR中央線（三鷹方面）');
  addRailSegM(ctx, -238, jrN(-238), -194, jrN(-194), 26);
  // Guard pillars
  addPillarM(ctx, -268, jrN(-268) - 11, 1.6);
  addPillarM(ctx, -268, jrN(-268) + 11, 1.6);
  addPillarM(ctx, -240, jrN(-240) - 11, 1.6);
  addPillarM(ctx, -240, jrN(-240) + 11, 1.6);

  // Enterable 1F アトレ吉祥寺 本館 (horizontal along true JR tracks!)
  buildOrientedEnterable1FM(ctx, {
    id: 'atre_main',
    label: 'アトレ吉祥寺 本館',
    ce: -68,
    cn: jrN(-68),
    wM: 120,
    dM: 26,
    thetaRad: THETA_JR,
    wallThickM: 2.8,
    heightScale: 1.06,
    wallColor: 0x263445,
    roofColor: 0x1e2835,
    floorColor: 0x3b4859,
    tileColor: 0xe2e8f0,
    accentColor: 0x6ee7b7,
    doorsN: [[-38, 12], [0, 14], [38, 12]],
    doorsS: [[-38, 12], [0, 14], [38, 12]],
    doorsW: [[0, 12]],
    doorsE: [[0, 14]],
    countersLocal: [
      [-32, -2, 16, 4, 'ベーカリー'],
      [18, 2, 16, 4, '惣菜・花'],
    ],
    pillarsLocal: [[-14, 5], [14, -5], [40, 5]],
  });

  // Enterable 1F アトレ吉祥寺 東館 (EAST of はなこみち!)
  buildOrientedEnterable1FM(ctx, {
    id: 'atre_east',
    label: 'アトレ吉祥寺 東館',
    ce: 34,
    cn: jrN(34),
    wM: 58,
    dM: 26,
    thetaRad: THETA_JR,
    wallThickM: 2.8,
    heightScale: 1.08,
    wallColor: 0x263445,
    roofColor: 0x1e2835,
    floorColor: 0x3b4859,
    tileColor: 0xe2e8f0,
    accentColor: 0x6ee7b7,
    doorsN: [[-12, 12], [14, 12]],
    doorsS: [[0, 12]],
    doorsW: [[0, 14]],
    doorsE: [[0, 12]],
    countersLocal: [
      [-10, 3, 12, 4, '改札・券売'],
      [12, -3, 12, 4, '東館ショップ'],
    ],
    pillarsLocal: [[0, 0]],
  });

  // Oodori guard pillars
  addPillarM(ctx, 68, jrN(68) - 11, 1.6);
  addPillarM(ctx, 68, jrN(68) + 11, 1.6);
  addPillarM(ctx, 94, jrN(94) - 11, 1.6);
  addPillarM(ctx, 94, jrN(94) + 11, 1.6);

  // Solid JR viaduct east of 吉祥寺大通りガード
  addRailSegM(ctx, 96, jrN(96), 315, jrN(315), 26, 'JR中央線（西荻窪方面）');

  // ---- 2. キラリナ京王吉祥寺 1F (+20, -32) & CURVED KEIO VIADUCT ----
  buildOrientedEnterable1FM(ctx, {
    id: 'kirarina',
    label: 'キラリナ京王吉祥寺',
    ce: 24,
    cn: -32,
    wM: 64,
    dM: 32,
    thetaRad: THETA_GRID,
    wallThickM: 3.0,
    heightScale: 1.48,
    wallColor: 0x2a364a,
    roofColor: 0x202a3b,
    floorColor: 0x364357,
    tileColor: 0xbae6fd,
    accentColor: 0x38bdf8,
    doorsN: [[0, 14]],
    doorsS: [[0, 14]],
    doorsW: [[0, 14]],
    doorsE: [[0, 12]],
    escalatorLocal: { lx: 0, ly: 0, wM: 8, dM: 5 },
    countersLocal: [
      [-18, -7, 10, 4, 'スイーツ'],
      [18, -7, 10, 4, '案内・カフェ'],
      [-18, 7, 10, 4, 'アパレル'],
    ],
    pillarsLocal: [[-12, 0], [12, 0]],
  });

  // Curved Keio elevated viaduct traced directly onto GSI photo (leave gap at Route 7 crossing!)
  for (let i = 1; i < KEIO_NODES.length - 1; i++) {
    const [e1, n1] = KEIO_NODES[i];
    const [e2, n2] = KEIO_NODES[i + 1];
    addRailSegM(ctx, e1, n1, e2, n2, 13, i === 3 ? '京王井の頭線（井の頭公園駅方面）' : undefined);
  }
  addPillarM(ctx, 48, -88, 1.5);
  addPillarM(ctx, 64, -82, 1.5);

  // ---- 3. SOUTH EXIT: オデヲン, LABI 1F, 末広通り, ドンキ, 丸井 1F, 公会堂, 東急REI, いせや ----
  addOrientedRectM(ctx, 108, -26, 34, 34, THETA_OODORI, 'building', true, '吉祥寺オデヲン', {
    heightScale: 1.28,
    wallColor: 0x332b40,
    roofColor: 0x262030,
    signColor: 0xa78bfa,
  });
  addStorefrontSignEdgeM(ctx, 108, -26, 34, 34, THETA_OODORI, 'W', 0.1, 0.9, 0x7c3aed, '東亜会館・映画館', 11);

  buildOrientedEnterable1FM(ctx, {
    id: 'labi',
    label: 'LABI吉祥寺',
    ce: 102,
    cn: -82,
    wM: 38,
    dM: 36,
    thetaRad: THETA_OODORI,
    wallThickM: 3.0,
    heightScale: 1.44,
    wallColor: 0x253549,
    roofColor: 0x1c2838,
    floorColor: 0x2f4056,
    tileColor: 0xbae6fd,
    accentColor: 0x38bdf8,
    doorsW: [[0, 14]],
    doorsS: [[0, 12]],
    doorsN: [[0, 10]],
    doorsE: [[0, 10]],
    escalatorLocal: { lx: 0, ly: 0, wM: 7, dM: 5 },
    countersLocal: [
      [-9, -8, 7, 4, '家電'],
      [9, 8, 7, 4, 'モバイル'],
    ],
  });

  // 末広通り commercial rows
  subdivideOrientedColsM(
    ctx,
    208,
    -150,
    110,
    22,
    THETA_SUEHIRO,
    [
      { w: 34, label: '三喜屋・末広北A', gapAfter: 4, heightScale: 0.88, signColor: 0x6ee7b7 },
      { w: 34, label: '末広北ビルB', gapAfter: 4, heightScale: 0.92 },
      { label: '末広北東角', heightScale: 0.86 },
    ],
    75
  );
  subdivideOrientedColsM(
    ctx,
    182,
    -188,
    114,
    22,
    THETA_SUEHIRO,
    [
      { w: 36, label: '末広南角棟', gapAfter: 4, heightScale: 0.86, signColor: 0x38bdf8 },
      { w: 36, label: '末広南ビルA', gapAfter: 4, heightScale: 0.90 },
      { label: '末広南ビルB', heightScale: 0.84 },
    ],
    76
  );

  // パークロード南・ドン・キホーテ & 三井吉祥寺ビル (SUIT SQUARE)
  addOrientedRectM(ctx, -124, -68, 40, 20, THETA_INOKASHIRA, 'building', true, 'ドン・キホーテ駅前店', {
    heightScale: 1.32,
    wallColor: 0x3b3526,
    roofColor: 0x2d291e,
    signColor: 0xfbbf24,
  });
  addOrientedRectM(ctx, -70, -82, 46, 20, THETA_INOKASHIRA, 'building', true, '三井吉祥寺ビル', {
    heightScale: 1.06,
    wallColor: 0x2d3848,
    roofColor: 0x222c39,
    signColor: 0x34d399,
  });
  addStorefrontSignEdgeM(ctx, -70, -82, 46, 20, THETA_INOKASHIRA, 'S', 0.58, 0.96, 0x1e3a8a, 'SUIT SQUARE', 10);

  // Enterable 1F 丸井吉祥寺店 (exact GSI roof -49, -130!)
  buildOrientedEnterable1FM(ctx, {
    id: 'marui',
    label: '丸井吉祥寺店',
    ce: -48,
    cn: -130,
    wM: 52,
    dM: 40,
    thetaRad: THETA_GRID,
    wallThickM: 3.2,
    heightScale: 1.48,
    wallColor: 0x303546,
    roofColor: 0x252a38,
    floorColor: 0x3a3f52,
    tileColor: 0xfde68a,
    accentColor: 0xfbbf24,
    doorsN: [[0, 16]],
    doorsS: [[0, 16]],
    doorsW: [[0, 12]],
    doorsE: [[0, 12]],
    escalatorLocal: { lx: 0, ly: 0, wM: 8, dM: 5 },
    countersLocal: [
      [-14, -8, 8, 4, '雑貨'],
      [14, -8, 8, 4, 'シューズ'],
      [-14, 8, 8, 4, 'カフェ'],
      [14, 8, 8, 4, 'アウトレット'],
    ],
    pillarsLocal: [[-10, 0], [10, 0]],
  });

  // 武蔵野公会堂 (+4.5, -172.6) & 吉祥寺東急REIホテル (+49.1, -159.3)
  addOrientedRectM(ctx, 5, -173, 34, 26, THETA_GRID, 'building', true, '武蔵野公会堂', {
    heightScale: 1.08,
    wallColor: 0x363c48,
    roofColor: 0x282d38,
    signColor: 0xcbd5e1,
  });
  addOrientedRectM(ctx, 49, -160, 36, 28, THETA_GRID, 'building', true, '吉祥寺東急REIホテル', {
    heightScale: 1.46,
    wallColor: 0x2a374a,
    roofColor: 0x1f2b3b,
    signColor: 0x38bdf8,
  });

  // いせや総本店 (-275, -73) & いせや公園店 (-149, -273, WEST side of Nanaibashi-dori!)
  addOrientedRectM(ctx, -275, -76, 26, 20, THETA_INOKASHIRA, 'building', true, 'いせや総本店', {
    heightScale: 1.15,
    wallColor: 0x452d23,
    roofColor: 0x342119,
    signColor: 0xef4444,
  });
  addStorefrontSignEdgeM(ctx, -275, -76, 26, 20, THETA_INOKASHIRA, 'N', 0.1, 0.9, 0xb91c1c, '焼鳥いせや本店', 11);

  addOrientedRectM(ctx, -156, -272, 18, 26, THETA_NANAI, 'building', true, 'いせや公園店', {
    heightScale: 0.74,
    wallColor: 0x432f25,
    roofColor: 0x34241c,
    signColor: 0xf97316,
  });
  addOrientedRectM(ctx, -120, -258, 20, 32, THETA_NANAI, 'building', true, '七井橋東商業棟', {
    heightScale: 0.82,
    wallColor: 0x37322a,
    roofColor: 0x29251f,
    signColor: 0xfdba74,
  });
  addStorefrontSignEdgeM(ctx, -120, -258, 20, 32, THETA_NANAI, 'W', 0.15, 0.65, 0xd97706, 'ケーニッヒ', 10);

  // Minamicho-1 & Gotenyama infill (strictly north of real GSI pond tree line!)
  subdivideOrientedColsM(
    ctx,
    -12,
    -234,
    126,
    24,
    THETA_GRID,
    [
      { w: 38, label: '南町一丁目西', gapAfter: 5, heightScale: 0.90 },
      { w: 38, label: '南町一丁目中', gapAfter: 5, heightScale: 0.95 },
      { label: '南町一丁目東', heightScale: 0.92 },
    ],
    79
  );
  addOrientedRectM(ctx, 210, -280, 40, 36, THETA_SUEHIRO, 'building', true, '南町二丁目住宅', {
    heightScale: 0.86,
    wallColor: 0x2d3848,
    roofColor: 0x212a36,
  });
  addOrientedRectM(ctx, -298, -168, 42, 28, THETA_INOKASHIRA, 'building', true, '御殿山一丁目', {
    heightScale: 0.84,
    wallColor: 0x2d3440,
    roofColor: 0x222731,
  });

  // ---- 4. 井の頭恩賜公園 (GSI ZOOM-18 EXACT SHORELINE & FACILITIES!) ----
  addOrientedRectM(ctx, -392, -296, 22, 18, 0.2, 'building', true, '水生物館', {
    heightScale: 0.56,
    wallColor: 0x2c4a3e,
    roofColor: 0x20382f,
    signColor: 0x6ee7b7,
  });
  addRectM(ctx, -360, -362, -334, -342, 'shrine', true, '井の頭弁財天', { heightScale: 0.8 });

  // 野外ステージ (exact WGS84 -90.2, -354.0!) & ペパカフェ・フォレスト (exact WGS84 -257.2, -461.9!)
  addOrientedRectM(ctx, -90, -354, 26, 16, -0.45, 'building', true, '野外ステージ', {
    heightScale: 0.65,
    wallColor: 0x353c38,
    roofColor: 0x282e2a,
    signColor: 0x86efac,
  });
  addOrientedRectM(ctx, -257, -462, 18, 12, -0.36, 'building', true, 'ペパカフェ・フォレスト', {
    heightScale: 0.54,
    wallColor: 0x45352a,
    roofColor: 0x34281f,
    signColor: 0xfdba74,
  });

  // Convex zero-seam water polygons traced DIRECTLY from GSI zoom-18 aerial photo!
  // --- West Basin: 弁天池 (north of Bentenjima, west/south of Bentenjima, clear of bridges & 七井橋!) ---
  addWaterPolyM(
    ctx,
    [
      [-378, -242],
      [-330, -218],
      [-264, -240],
      [-224, -288],
      [-252, -332],
      [-342, -328],
    ],
    '井の頭池（西池）'
  );
  // Gap along (-330,-334 -> -310,-304) for 弁天橋; east bay approaching 七井橋 (-256,-356 -> -196,-328)
  addWaterPolyM(ctx, [
    [-312, -328],
    [-212, -318],
    [-258, -350],
    [-316, -348],
  ]);
  // West moat around island (clear of お茶の水橋!)
  addWaterPolyM(ctx, [
    [-392, -338],
    [-374, -336],
    [-374, -372],
    [-390, -370],
  ]);
  // South moat split cleanly by 狛江橋 (-352..-344)
  addWaterPolyM(ctx, [
    [-374, -372],
    [-356, -372],
    [-356, -388],
    [-374, -386],
  ]);
  addWaterPolyM(ctx, [
    [-340, -372],
    [-296, -372],
    [-272, -358],
    [-316, -348],
    [-340, -356],
  ]);

  // --- East Basin: diagonal WNW->ESE ボート池 -> ひょうたん池 (GSI-EXACT!) ---
  addWaterPolyM(
    ctx,
    [
      [-236, -358],
      [-196, -334],
      [-140, -344],
      [-172, -398],
      [-228, -384],
    ],
    '井の頭池（ボート池）'
  );
  addWaterPolyM(ctx, [
    [-140, -344],
    [-86, -382],
    [-116, -418],
    [-172, -398],
  ]);
  addWaterPolyM(ctx, [
    [-86, -382],
    [-24, -434],
    [-52, -468],
    [-116, -418],
  ]);
  addWaterPolyM(
    ctx,
    [
      [-24, -434],
      [46, -474],
      [16, -516],
      [-52, -468],
    ],
    '井の頭池（東）'
  );
  addWaterPolyM(ctx, [
    [46, -474],
    [118, -510],
    [86, -552],
    [16, -516],
  ]);
  addWaterPolyM(ctx, [
    [118, -510],
    [188, -544],
    [154, -578],
    [86, -552],
  ]);
  addWaterPolyM(ctx, [
    [188, -544],
    [224, -576],
    [206, -596],
    [154, -578],
  ]);

  // ---- 5. TACTICAL VEHICLES & PERIMETER BARRICADES ----
  addOrientedRectM(ctx, 64, 52, 10, 5, THETA_JR, 'riot_van', true, '機動隊');
  addOrientedRectM(ctx, 114, 152, 5.5, 11, THETA_OODORI, 'car', true);
  addOrientedRectM(ctx, -12, -104, 11, 5.5, THETA_INOKASHIRA, 'car', true);

  addRectM(ctx, -440, -616, -424, -612, 'barricade', false);
  addRectM(ctx, -90, 558, -72, 562, 'barricade', false);
  addRectM(ctx, -20, 558, -2, 562, 'barricade', false);
  addRectM(ctx, 232, 558, 250, 562, 'barricade', false);
  addRectM(ctx, 304, -200, 310, -180, 'barricade', false);
  addRectM(ctx, 304, 360, 310, 380, 'barricade', false);
  addRectM(ctx, -440, 460, -434, 480, 'barricade', false);
}
