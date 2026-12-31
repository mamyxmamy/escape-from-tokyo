import {
  THETA_INOKASHIRA,
  THETA_JR,
  THETA_KOEN,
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
  keioE,
  subdivideOrientedColsM,
  type KichijojiBuildCtx,
} from './kichijojiCoords';

/**
 * Builds WGS84 aerial-accurate JR/Keio integrated stations, South Exit, and official Inokashira Park:
 * - Continuous JR viaduct + integrated アトレ本館 / 東館 1F (separated by はなこみち)
 * - Integrated キラリナ京王 1F + SE Keio viaduct over 吉祥寺駅前交差点 & 末広通り down to 井の頭公園駅
 * - 吉祥寺オデヲン, Enterable 1F LABI吉祥寺, ドン・キホーテ, 丸井 1F, 武蔵野公会堂 & 東急REI (EAST of Marui!)
 * - いせや総本店 (公園入口) & いせや公園店 (七井橋通り)
 * - Authentic diagonal WNW->ESE 井の頭池, slender 七井橋, 水生物園 & 弁天島 (弁天橋・狛江橋) WEST of 七井橋,
 *   and ボート場桟橋 + 野外ステージ on the NORTH shore EAST of 七井橋!
 */
export function buildKichijojiBlocksSouth(ctx: KichijojiBuildCtx): void {
  // ---- 1. JR CHUO/SOBU ELEVATED VIADUCT & INTEGRATED ATRE 1F ----
  // Solid viaduct west of 吉祥寺通りガード (-306..-445) & between 吉祥寺通り/公園通り guards (-276..-164)
  addRailSegM(ctx, -445, jrN(-445), -306, jrN(-306), 24, 'JR中央線（三鷹方面）');
  addRailSegM(ctx, -276, jrN(-276), -164, jrN(-164), 24);
  // Steel guard pillars along 吉祥寺通りガード & 公園通りガード
  addPillarM(ctx, -304, jrN(-304) - 10, 1.6);
  addPillarM(ctx, -304, jrN(-304) + 10, 1.6);
  addPillarM(ctx, -278, jrN(-278) - 10, 1.6);
  addPillarM(ctx, -278, jrN(-278) + 10, 1.6);
  addPillarM(ctx, -162, jrN(-162) - 10, 1.6);
  addPillarM(ctx, -162, jrN(-162) + 10, 1.6);
  addPillarM(ctx, -138, jrN(-138) - 10, 1.6);
  addPillarM(ctx, -138, jrN(-138) + 10, 1.6);

  // Enterable 1F アトレ吉祥寺 本館 (integrated underneath continuous JR overhead tracks!)
  buildOrientedEnterable1FM(ctx, {
    id: 'atre_main',
    label: 'アトレ吉祥寺 本館',
    ce: -74,
    cn: jrN(-74),
    wM: 118,
    dM: 24,
    thetaRad: THETA_JR,
    wallThickM: 2.8,
    heightScale: 1.06,
    wallColor: 0x202b38,
    roofColor: 0x1b212a,
    floorColor: 0x2e3947,
    tileColor: 0xe2e8f0,
    accentColor: 0x6ee7b7,
    doorsN: [[-36, 12], [0, 12], [36, 12]],
    doorsS: [[-36, 12], [0, 12], [36, 12]],
    doorsW: [[0, 12]],
    doorsE: [[0, 14]],
    countersLocal: [
      [-32, -2, 16, 4, 'ベーカリー'],
      [18, 2, 16, 4, '惣菜・花'],
    ],
    pillarsLocal: [[-14, 5], [14, -5], [40, 5]],
  });

  // Enterable 1F アトレ吉祥寺 東館 (EAST of はなこみち! WGS84 +39.5, -2.2)
  buildOrientedEnterable1FM(ctx, {
    id: 'atre_east',
    label: 'アトレ吉祥寺 東館',
    ce: 42,
    cn: jrN(42),
    wM: 56,
    dM: 24,
    thetaRad: THETA_JR,
    wallThickM: 2.8,
    heightScale: 1.08,
    wallColor: 0x202b38,
    roofColor: 0x1b212a,
    floorColor: 0x2e3947,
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

  // Oodori guard pillars (e = +76..+102)
  addPillarM(ctx, 76, jrN(76) - 10, 1.6);
  addPillarM(ctx, 76, jrN(76) + 10, 1.6);
  addPillarM(ctx, 102, jrN(102) - 10, 1.6);
  addPillarM(ctx, 102, jrN(102) + 10, 1.6);

  // Solid JR viaduct east of 吉祥寺大通りガード (+104..+315)
  addRailSegM(ctx, 104, jrN(104), 315, jrN(315), 24, 'JR中央線（西荻窪方面）');

  // ---- 2. キラリナ京王吉祥寺 1F (+20.0, -31.8) & KEIO INOKASHIRA LINE ----
  buildOrientedEnterable1FM(ctx, {
    id: 'kirarina',
    label: 'キラリナ京王吉祥寺',
    ce: 20,
    cn: -33,
    wM: 64,
    dM: 30,
    thetaRad: THETA_JR,
    wallThickM: 3.0,
    heightScale: 1.48,
    wallColor: 0x232d3d,
    roofColor: 0x1c2533,
    floorColor: 0x283242,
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

  // Keio Inokashira Line emerging from Kirarina SE (+42, -56), spanning open over 吉祥寺駅前交差点 & 末広通り
  addRailSegM(ctx, 40, -56, 52, -84, 15);
  addPillarM(ctx, 50, -86, 1.5);
  addPillarM(ctx, 64, -82, 1.5);
  addPillarM(ctx, 74, -148, 1.5);
  addPillarM(ctx, 88, -144, 1.5);
  // Continuous solid elevated viaduct heading SSE to 井の頭公園駅 (+281, -610)
  addRailSegM(ctx, 82, -152, keioE(-616), -616, 15, '京王井の頭線（井の頭公園駅方面）');

  // ---- 3. SOUTH EXIT: オデヲン, LABI 1F, 末広通り, ドンキ, 丸井 1F, 公会堂, 東急REI, いせや ----
  // 吉祥寺オデヲン（東亜会館 — WGS84 +104.9, -26.5）
  addOrientedRectM(ctx, 110, -29, 32, 32, THETA_OODORI, 'building', true, '吉祥寺オデヲン', {
    heightScale: 1.28,
    wallColor: 0x2a2434,
    roofColor: 0x201c28,
    signColor: 0xa78bfa,
  });
  addStorefrontSignEdgeM(ctx, 110, -29, 32, 32, THETA_OODORI, 'W', 0.1, 0.9, 0x7c3aed, '東亜会館・映画館', 11);

  // Enterable 1F ヤマダデンキ LABI吉祥寺 (WGS84 +100.6, -82.1)
  buildOrientedEnterable1FM(ctx, {
    id: 'labi',
    label: 'LABI吉祥寺',
    ce: 103,
    cn: -82,
    wM: 38,
    dM: 34,
    thetaRad: THETA_OODORI,
    wallThickM: 3.0,
    heightScale: 1.44,
    wallColor: 0x1e2b3c,
    roofColor: 0x162130,
    floorColor: 0x202d3e,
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

  // 末広通り (南町二丁目) north & south consolidated commercial buildings
  addOrientedRectM(ctx, 130, -110, 28, 20, THETA_SUEHIRO, 'building', true, '三喜屋ビル', {
    heightScale: 0.88,
    wallColor: 0x26323a,
    roofColor: 0x1d262e,
    signColor: 0x6ee7b7,
  });
  addStorefrontSignEdgeM(ctx, 130, -110, 28, 20, THETA_SUEHIRO, 'S', 0.1, 0.9, 0x059669, 'わくわく広場', 10);
  subdivideOrientedColsM(
    ctx,
    210,
    -120,
    110,
    22,
    THETA_SUEHIRO,
    [
      { w: 34, label: '末広北ビルA', gapAfter: 4, heightScale: 0.9 },
      { w: 34, label: '末広北ビルB', gapAfter: 4, heightScale: 0.94 },
      { label: '末広北東角', heightScale: 0.88 },
    ],
    75
  );
  subdivideOrientedColsM(
    ctx,
    176,
    -156,
    116,
    22,
    THETA_SUEHIRO,
    [
      { w: 38, label: '末広南角棟', gapAfter: 4, heightScale: 0.86, signColor: 0x38bdf8 },
      { w: 36, label: '末広南ビルA', gapAfter: 4, heightScale: 0.9 },
      { label: '末広南ビルB', heightScale: 0.84 },
    ],
    76
  );
  addStorefrontSignEdgeM(ctx, 136, -150, 38, 22, THETA_SUEHIRO, 'N', 0.1, 0.9, 0x0284c7, 'ファミマ', 10);

  // パークロード南・ドン・キホーテ吉祥寺駅前店 (WGS84 -123.5, -78.4)
  addOrientedRectM(ctx, -124, -70, 42, 20, THETA_INOKASHIRA, 'building', true, 'ドン・キホーテ駅前店', {
    heightScale: 1.32,
    wallColor: 0x2f2b20,
    roofColor: 0x26231a,
    signColor: 0xfbbf24,
  });
  addOrientedRectM(ctx, -70, -76, 52, 20, THETA_INOKASHIRA, 'building', true, '三井吉祥寺ビル', {
    heightScale: 1.06,
    wallColor: 0x262e3c,
    roofColor: 0x1e2532,
    signColor: 0x34d399,
  });
  addStorefrontSignEdgeM(ctx, -70, -76, 52, 20, THETA_INOKASHIRA, 'S', 0.62, 0.96, 0x1e3a8a, 'SUIT SQUARE', 10);

  // Enterable 1F 丸井吉祥寺店 (WGS84 -49.1, -124.5 — south of 井の頭通り, east of 七井橋通り!)
  buildOrientedEnterable1FM(ctx, {
    id: 'marui',
    label: '丸井吉祥寺店',
    ce: -49,
    cn: -132,
    wM: 54,
    dM: 36,
    thetaRad: THETA_INOKASHIRA,
    wallThickM: 3.2,
    heightScale: 1.48,
    wallColor: 0x262936,
    roofColor: 0x1e212e,
    floorColor: 0x2b2d3b,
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

  // 武蔵野公会堂 (WGS84 +4.5, -172.6) & 吉祥寺東急REIホテル (+49.1, -159.3 — EAST of Marui!)
  addOrientedRectM(ctx, 5, -173, 34, 26, THETA_INOKASHIRA, 'building', true, '武蔵野公会堂', {
    heightScale: 1.08,
    wallColor: 0x2c303a,
    roofColor: 0x222630,
    signColor: 0xcbd5e1,
  });
  addOrientedRectM(ctx, 49, -161, 34, 28, THETA_INOKASHIRA, 'building', true, '吉祥寺東急REIホテル', {
    heightScale: 1.46,
    wallColor: 0x222d3d,
    roofColor: 0x192331,
    signColor: 0x38bdf8,
  });

  // 南町一丁目 south of Marui / REI overlooking Inokashira Park
  subdivideOrientedColsM(
    ctx,
    -18,
    -234,
    136,
    24,
    THETA_INOKASHIRA,
    [
      { w: 42, label: '南町一丁目西', gapAfter: 5, heightScale: 0.92 },
      { w: 42, label: '南町一丁目中', gapAfter: 5, heightScale: 0.98 },
      { label: '南町一丁目東', heightScale: 0.94 },
    ],
    79
  );
  addOrientedRectM(ctx, 162, -264, 34, 34, THETA_OODORI, 'building', true, '南町二丁目住宅', {
    heightScale: 0.9,
    wallColor: 0x242e3b,
    roofColor: 0x1c2531,
    signColor: 0x64748b,
  });

  // いせや総本店 (WGS84 -275.1, -73.0 — 公園入口交差点 SE corner!)
  addOrientedRectM(ctx, -268, -76, 26, 20, THETA_INOKASHIRA, 'building', true, 'いせや総本店', {
    heightScale: 1.15,
    wallColor: 0x3a261e,
    roofColor: 0x2c1c16,
    signColor: 0xef4444,
  });
  addStorefrontSignEdgeM(ctx, -268, -76, 26, 20, THETA_INOKASHIRA, 'N', 0.1, 0.9, 0xb91c1c, '焼鳥いせや本店', 11);

  // いせや公園店 (WGS84 -149.1, -273.4 — west side of diagonal 七井橋通り!)
  addOrientedRectM(ctx, -149, -273, 20, 26, THETA_NANAI, 'building', true, 'いせや公園店', {
    heightScale: 0.74,
    wallColor: 0x382820,
    roofColor: 0x2c1f19,
    signColor: 0xf97316,
  });
  // Opposite side of 七井橋通り (east side shopping row — ケーニッヒ!)
  addOrientedRectM(ctx, -108, -264, 22, 34, THETA_NANAI, 'building', true, '七井橋東商業棟', {
    heightScale: 0.82,
    wallColor: 0x2e2a24,
    roofColor: 0x24201c,
    signColor: 0xfdba74,
  });
  addStorefrontSignEdgeM(ctx, -108, -264, 22, 34, THETA_NANAI, 'W', 0.15, 0.65, 0xd97706, 'ケーニッヒ', 10);

  // Gotenyama residential blocks south of Iseya Honten (west of Nanaibashi-dori, east of Kichijoji-dori)
  subdivideOrientedColsM(
    ctx,
    -298,
    -180,
    80,
    30,
    THETA_INOKASHIRA,
    [
      { w: 38, label: '御殿山一丁目A', gapAfter: 4, heightScale: 0.88 },
      { label: '御殿山一丁目B', heightScale: 0.84 },
    ],
    82
  );

  // 井の頭自然文化園（動物園本園）正門 — WEST across 吉祥寺通り (tucked cleanly inside west border)
  addRectM(ctx, -432, -238, -414, -214, 'building', true, '自然文化園 正門', {
    heightScale: 0.56,
    wallColor: 0x253a30,
    roofColor: 0x1b3027,
    signColor: 0x86efac,
  });

  // ---- 4. 井の頭恩賜公園 (OFFICIAL TOKYO METRO LAYOUT — WEST->SE DIAGONAL POND!) ----
  // 水生物園（分園・水生物館 — exact WGS84 -392.2, -298.1, WEST of 七井橋!)
  addOrientedRectM(ctx, -392, -296, 24, 18, 0.14, 'building', true, '水生物館', {
    heightScale: 0.56,
    wallColor: 0x233b32,
    roofColor: 0x1b3028,
    signColor: 0x6ee7b7,
  });
  addOrientedRectM(ctx, -364, -292, 18, 14, 0.14, 'building', true, '資料館', {
    heightScale: 0.52,
    wallColor: 0x253a30,
    roofColor: 0x1c2e26,
    signColor: 0x86efac,
  });

  // 井の頭弁財天 本堂 (ON 弁天島 inside western 弁天池 basin!)
  addRectM(ctx, -356, -366, -330, -344, 'shrine', true, '井の頭弁財天', { heightScale: 0.8 });

  // 野外ステージ (NORTH shore EAST of 七井橋 — exact WGS84 -90.2, -354.0!)
  addOrientedRectM(ctx, -94, -356, 28, 16, -0.36, 'building', true, '野外ステージ', {
    heightScale: 0.65,
    wallColor: 0x2d3330,
    roofColor: 0x232926,
    signColor: 0x86efac,
  });
  // ペパカフェ・フォレスト (SOUTH shore east of boat pier — exact WGS84 -257.2, -461.9!)
  addOrientedRectM(ctx, -254, -464, 18, 12, -0.36, 'building', true, 'ペパカフェ・フォレスト', {
    heightScale: 0.54,
    wallColor: 0x3b2d24,
    roofColor: 0x2e231c,
    signColor: 0xfdba74,
  });

  // Convex zero-seam water polygons wrapping お茶の水, 弁天島, 七井橋 (7.5m!), ボート場桟橋 (-204,-396), and ひょうたん橋!
  // --- West Basin: 弁天池 (leaving open walkable gaps for お茶の水橋, 弁天橋, 狛江橋, 七井橋!) ---
  addWaterPolyM(
    ctx,
    [
      [-406, -326],
      [-374, -314],
      [-374, -346],
      [-406, -346],
    ],
    'お茶の水（湧水）'
  );
  // Gap along x=-414..-412 for お茶の水橋
  addWaterPolyM(ctx, [
    [-406, -346],
    [-374, -346],
    [-374, -384],
    [-392, -382],
    [-406, -362],
  ]);
  // North moat between island (-370..-318, n=-336) and north shore — left of 弁天橋
  addWaterPolyM(
    ctx,
    [
      [-374, -314],
      [-326, -316],
      [-326, -334],
      [-374, -334],
    ],
    '弁天池'
  );
  // South moat south of island — split left/right of 狛江橋 (-354..-346)
  addWaterPolyM(ctx, [
    [-374, -378],
    [-356, -378],
    [-356, -398],
    [-374, -384],
  ]);
  addWaterPolyM(ctx, [
    [-342, -378],
    [-312, -378],
    [-298, -412],
    [-342, -400],
  ]);
  // East moat of 弁天池 between 弁天橋/島東 and slender 七井橋 (-214,-382 -> -238,-444)
  addWaterPolyM(ctx, [
    [-300, -328],
    [-254, -348],
    [-222, -382],
    [-226, -398],
    [-312, -378],
    [-312, -342],
  ]);
  addWaterPolyM(ctx, [
    [-312, -378],
    [-226, -398],
    [-242, -438],
    [-298, -412],
  ]);

  // --- Central & East Basin: diagonal WNW->ESE ボート池 -> ひょうたん池 ---
  // Immediately east of slender 七井橋 & south of ボート場桟橋 (-192,-376 -> -206,-410)
  addWaterPolyM(
    ctx,
    [
      [-212, -408],
      [-182, -406],
      [-182, -468],
      [-232, -444],
    ],
    '井の頭池（ボート池）'
  );
  addWaterPolyM(ctx, [
    [-182, -398],
    [-126, -404],
    [-118, -486],
    [-182, -468],
  ]);
  addWaterPolyM(ctx, [
    [-126, -404],
    [-58, -424],
    [-46, -504],
    [-118, -486],
  ]);
  addWaterPolyM(ctx, [
    [-58, -424],
    [16, -456],
    [28, -526],
    [-46, -504],
  ]);
  addWaterPolyM(
    ctx,
    [
      [16, -456],
      [96, -496],
      [104, -552],
      [28, -526],
    ],
    '井の頭池（東）'
  );
  addWaterPolyM(ctx, [
    [96, -496],
    [168, -540],
    [172, -578],
    [104, -552],
  ]);
  // Approaching ひょうたん橋 (east tail)
  addWaterPolyM(ctx, [
    [168, -540],
    [214, -576],
    [206, -598],
    [172, -578],
  ]);

  // ---- 4b. Dense urban infill (御殿山一丁目・南町一丁目・南町二丁目京王東) ----
  // Gotenyama 1-chome west/south of Iseya Souhonten (clear of Kichijoji-dori west & Inokashira-dori north)
  addOrientedRectM(ctx, -372, -118, 42, 34, THETA_INOKASHIRA, 'building', true, undefined, {
    heightScale: 0.72,
    wallColor: 0x242a34,
    roofColor: 0x1b2029,
  });
  addOrientedRectM(ctx, -396, -172, 38, 36, -0.45, 'building', true, undefined, {
    heightScale: 0.68,
    wallColor: 0x252c36,
    roofColor: 0x1c212a,
  });
  // Gotenyama 1-chome east of Kichijoji-dori, north of park edge
  addOrientedRectM(ctx, -214, -220, 42, 34, THETA_INOKASHIRA, 'building', true, undefined, {
    heightScale: 0.74,
    wallColor: 0x232a35,
    roofColor: 0x1a2029,
  });
  addOrientedRectM(ctx, -248, -148, 36, 28, THETA_INOKASHIRA, 'building', true, undefined, {
    heightScale: 0.78,
    wallColor: 0x262d38,
    roofColor: 0x1d232d,
  });
  // Minamicho 1-chome (south of Kokaido/Marui, north of Inokashira Park edge, east of Nanaibashi-dori)
  addOrientedRectM(ctx, -46, -274, 40, 26, THETA_INOKASHIRA, 'building', true, undefined, {
    heightScale: 0.76,
    wallColor: 0x252c38,
    roofColor: 0x1c222c,
  });
  addOrientedRectM(ctx, 18, -282, 46, 26, THETA_INOKASHIRA, 'building', true, undefined, {
    heightScale: 0.72,
    wallColor: 0x232a34,
    roofColor: 0x1b2028,
  });
  addOrientedRectM(ctx, 74, -296, 36, 26, THETA_INOKASHIRA, 'building', true, undefined, {
    heightScale: 0.74,
    wallColor: 0x262e39,
    roofColor: 0x1c222b,
  });
  // Minamicho 2-chome east of Keio viaduct & south of Suehiro-dori (keioE(-300)=146, keioE(-440)=207)
  addOrientedRectM(ctx, 212, -214, 44, 34, THETA_SUEHIRO, 'building', true, undefined, {
    heightScale: 0.76,
    wallColor: 0x252b36,
    roofColor: 0x1c212b,
  });
  addOrientedRectM(ctx, 266, -230, 38, 34, THETA_SUEHIRO, 'building', true, undefined, {
    heightScale: 0.72,
    wallColor: 0x222832,
    roofColor: 0x191e27,
  });
  addOrientedRectM(ctx, 240, -312, 44, 36, THETA_SUEHIRO, 'building', true, undefined, {
    heightScale: 0.70,
    wallColor: 0x242a35,
    roofColor: 0x1b2029,
  });
  addOrientedRectM(ctx, 268, -382, 38, 38, THETA_SUEHIRO, 'building', true, undefined, {
    heightScale: 0.68,
    wallColor: 0x222832,
    roofColor: 0x191e27,
  });

  // ---- 5. TACTICAL VEHICLES & PERIMETER QUARANTINE BARRICADES ----
  addOrientedRectM(ctx, 74, 34, 11, 5.5, THETA_JR, 'riot_van', true, '機動隊');
  addOrientedRectM(ctx, 116, 134, 6, 12, THETA_OODORI, 'car', true);
  addOrientedRectM(ctx, -116, 224, 6, 12, THETA_KOEN, 'riot_van', true);
  addOrientedRectM(ctx, -12, -108, 12, 6, THETA_INOKASHIRA, 'car', true);
  addOrientedRectM(ctx, 62, -100, 6, 12, THETA_OODORI, 'riot_van', true);

  // Outer perimeter road-exit barricades (N / S / E / W)
  addRectM(ctx, -438, -616, -422, -612, 'barricade', false); // SW Kichijoji-dori
  addRectM(ctx, -238, 560, -220, 564, 'barricade', false); // NW Kichijoji-dori
  addRectM(ctx, 2, 560, 20, 564, 'barricade', false); // N Koen-dori
  addRectM(ctx, 204, 560, 222, 564, 'barricade', false); // NE Oodori
  addRectM(ctx, 304, -172, 310, -152, 'barricade', false); // E Inokashira-dori
  addRectM(ctx, 304, 376, 310, 396, 'barricade', false); // E Itsukaichi-kaido
  addRectM(ctx, -440, 440, -434, 460, 'barricade', false); // W Itsukaichi-kaido
}
