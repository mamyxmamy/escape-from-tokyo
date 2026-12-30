import {
  addPillarM,
  addRailSegM,
  addRectM,
  addWaterPolyM,
  buildEnterable1FM,
  jrN,
  keioN,
  mx,
  my,
  subdivideBlockColsM,
  type KichijojiBuildCtx,
} from './kichijojiCoords';

/**
 * Builds JR Station viaduct/Atre 1F concourse, Kirarina 1F & angled Keio Inokashira Line,
 * South Exit/Park Road/Marui 1F/Iseya/Suehiro parcels, and Inokashira Park & Pond w/ Benzaiten Island.
 */
export function buildKichijojiBlocksSouth(ctx: KichijojiBuildCtx): void {
  // ---- 1. JR CHUO/SOBU ELEVATED VIADUCT & ENTERABLE ATRE 1F CONCOURSE ----
  // West viaduct segments clearing Koen-dori guard (e=-182..-144)
  addRailSegM(ctx, -332, jrN(-332), -182, jrN(-182), 28, 'JR中央線（三鷹方面）');
  // Underpass steel pillars & shutters along Koen-dori guard
  addPillarM(ctx, -180, -14, 1.8);
  addPillarM(ctx, -146, -14, 1.8);
  addPillarM(ctx, -180, 4, 1.8);
  addPillarM(ctx, -146, 4, 1.8);

  // Atre Kichijoji West 1F (Enterable station concourse under overhead tracks!)
  buildEnterable1FM(ctx, {
    id: 'atre_west',
    label: 'アトレ西館',
    eMin: -140,
    nMin: -18,
    eMax: -22,
    nMax: 18,
    wallThickM: 3.0,
    heightScale: 1.05,
    wallColor: 0x202b38,
    roofColor: 0x1b212a,
    floorColor: 0x2e3947,
    tileColor: 0xe2e8f0,
    accentColor: 0x6ee7b7,
    doorsN: [[-104, 12], [-56, 12]],
    doorsS: [[-104, 12], [-56, 12]],
    doorsE: [[0, 14]],
    doorsW: [[0, 12]],
    counters: [
      [-122, -6, -96, 0, 'ベーカリー'],
      [-74, 4, -46, 10, '惣菜・花'],
    ],
    pillars: [[-110, 8], [-64, -8], [-38, 8]],
  });

  // Atre Kichijoji Main 1F (Enterable station concourse EAST of Central Free Passage!)
  buildEnterable1FM(ctx, {
    id: 'atre_main',
    label: 'アトレ本館',
    eMin: 22,
    nMin: -16,
    eMax: 140,
    nMax: 20,
    wallThickM: 3.0,
    heightScale: 1.08,
    wallColor: 0x202b38,
    roofColor: 0x1b212a,
    floorColor: 0x2e3947,
    tileColor: 0xe2e8f0,
    accentColor: 0x6ee7b7,
    doorsN: [[52, 14], [108, 12]],
    doorsS: [[52, 12], [108, 12]],
    doorsW: [[2, 16]], // straight from Central Free Passage!
    doorsE: [[2, 12]],
    counters: [
      [42, 4, 68, 10, '改札・券売'],
      [88, -6, 118, 0, '本館ショップ'],
    ],
    pillars: [[42, -6], [84, 8], [122, -6]],
  });

  // Oodori guard pillars (e=144..184)
  addPillarM(ctx, 144, -6, 1.8);
  addPillarM(ctx, 144, 18, 1.8);
  addPillarM(ctx, 184, -4, 1.8);
  addPillarM(ctx, 184, 20, 1.8);

  // JR East viaduct continuing past Yodobashi back street
  addRailSegM(ctx, 188, jrN(188), 289, jrN(289), 28, 'JR中央線（西荻窪方面）');

  // ---- 2. キラリナ京王吉祥寺 1F & ANGLED KEIO INOKASHIRA LINE ----
  buildEnterable1FM(ctx, {
    id: 'kirarina',
    label: 'キラリナ京王',
    eMin: 30,
    nMin: -78,
    eMax: 130,
    nMax: -20, // 4m (56px) covered transfer deck from アトレ本館 (nMin=-16)
    wallThickM: 3.4,
    heightScale: 1.48,
    wallColor: 0x232d3d,
    roofColor: 0x1c2533,
    floorColor: 0x283242,
    tileColor: 0xbae6fd,
    accentColor: 0x38bdf8,
    doorsN: [[78, 14]],
    doorsS: [[78, 12]],
    doorsW: [[-50, 14]],
    doorsE: [[-50, 12]],
    escalatorM: { eMin: 74, nMin: -58, eMax: 86, nMax: -48 },
    counters: [
      [44, -66, 62, -60, 'スイーツ'],
      [96, -66, 114, -60, '案内・カフェ'],
      [44, -36, 62, -30, 'アパレル'],
    ],
    pillars: [[56, -50], [104, -50]],
  });

  // Keio Inokashira Line branching SE across Oodori x Inokashira-dori guard (e=140..198 open!)
  addRailSegM(ctx, 130, keioN(130), 140, keioN(140), 18);
  addPillarM(ctx, 142, keioN(142) + 8, 1.6);
  addPillarM(ctx, 142, keioN(142) - 8, 1.6);
  addPillarM(ctx, 196, keioN(196) + 8, 1.6);
  addPillarM(ctx, 196, keioN(196) - 8, 1.6);
  addRailSegM(ctx, 198, keioN(198), 289, keioN(289), 18, '京王井の頭線（渋谷方面 SE）');

  // ---- 3. SOUTH EXIT: Park Road, Don Quijote, Marui 1F, Iseya, Suehiro ----
  subdivideBlockColsM(
    ctx,
    -138,
    24,
    -108,
    -60,
    [
      { w: 54, label: 'ドン・キホーテ駅前店', gapAfter: 4, heightScale: 1.32, signColor: 0xfbbf24 },
      { w: 28, label: 'パーク南A', gapAfter: 3, heightScale: 1.04 },
      { w: 26, label: '南口駅前B', gapAfter: 3, heightScale: 1.1 },
      { w: 24, label: 'ライフ南C', gapAfter: 3, heightScale: 0.96 },
      { label: '井の頭角', heightScale: 1.08, signColor: 0x34d399 },
    ],
    71
  );

  // 東急REIホテル (west of Koen-dori, south of JR)
  subdivideBlockColsM(
    ctx,
    -306,
    -188,
    -112,
    -38,
    [
      { w: 46, label: '御殿山一丁目', gapAfter: 4, heightScale: 0.95 },
      { label: '東急REIホテル', heightScale: 1.4, signColor: 0x38bdf8 },
    ],
    73
  );

  // Suehiro-dori entrance parcels (clearing JR south edge ~+6 & Inokashira-dori north edge ~-105)
  subdivideBlockColsM(
    ctx,
    190,
    270,
    -30,
    -10,
    [
      { w: 24, label: '末広北A', gapAfter: 2.5, heightScale: 0.88 },
      { w: 24, label: '末広北B', gapAfter: 2.5, heightScale: 0.92 },
      { label: '末広北C', heightScale: 0.86 },
    ],
    75
  );
  subdivideBlockColsM(
    ctx,
    190,
    270,
    -84,
    -62,
    [
      { w: 24, label: '末広南A', gapAfter: 2.5, heightScale: 0.82 },
      { w: 24, label: '末広南B', gapAfter: 2.5, heightScale: 0.86 },
      { label: '末広南C', heightScale: 0.9 },
    ],
    76
  );

  // 丸井吉祥寺店 (Enterable 1F flagship south of Inokashira-dori & east of Nanaibashi-dori!)
  buildEnterable1FM(ctx, {
    id: 'marui',
    label: '丸井吉祥寺店',
    eMin: -124,
    nMin: -244,
    eMax: -26,
    nMax: -158,
    wallThickM: 3.6,
    heightScale: 1.48,
    wallColor: 0x262936,
    roofColor: 0x1e212e,
    floorColor: 0x2b2d3b,
    tileColor: 0xfde68a,
    accentColor: 0xfbbf24,
    doorsN: [[-75, 16]], // Inokashira-dori entrance
    doorsS: [[-75, 16]], // Park side entrance!
    doorsW: [[-200, 14]], // Nanaibashi-dori!
    doorsE: [[-200, 12]],
    escalatorM: { eMin: -82, nMin: -206, eMax: -68, nMax: -196 },
    counters: [
      [-108, -182, -92, -176, '雑貨'],
      [-58, -182, -42, -176, 'シューズ'],
      [-108, -226, -88, -220, 'カフェ'],
      [-60, -226, -42, -220, 'アウトレット'],
    ],
    pillars: [[-96, -202], [-54, -202]],
  });

  // Minamicho 1-chome parcels east of Marui
  subdivideBlockColsM(
    ctx,
    -12,
    124,
    -242,
    -156,
    [
      { w: 32, label: '南町一丁目A', gapAfter: 3, heightScale: 0.96 },
      { w: 30, label: 'スタバ南口', gapAfter: 3, heightScale: 0.88, signColor: 0x34d399 },
      { w: 30, label: '南町一丁目B', gapAfter: 3, heightScale: 1.04 },
      { label: '南町東角', heightScale: 0.98 },
    ],
    79
  );
  // SE parcels south-west & south of Keio viaduct
  addRectM(ctx, 140, -278, 210, -206, 'building', true, '南町一丁目南', {
    heightScale: 0.96,
    wallColor: 0x242d3a,
    roofColor: 0x1d2633,
    signColor: 0x38bdf8,
  });
  subdivideBlockColsM(
    ctx,
    218,
    270,
    -290,
    -236,
    [
      { w: 24, label: '南町二丁目', gapAfter: 4, heightScale: 0.84 },
      { label: '井の頭東', heightScale: 0.88 },
    ],
    81
  );

  // いせや総本店 (acute triangular corner at Inokashira-dori x Kichijoji-dori!)
  ctx.addPoly(
    [
      mx(-306), my(-178),
      mx(-214), my(-172),
      mx(-244), my(-226),
      mx(-306), my(-220),
    ],
    'building',
    true,
    'いせや総本店',
    undefined,
    { heightScale: 1.15, wallColor: 0x3a261e, roofColor: 0x2c1c16, signColor: 0xef4444 }
  );
  // いせや公園店 (right at Nanaibashi entrance!)
  addRectM(ctx, -208, -290, -178, -242, 'building', true, 'いせや公園店', {
    heightScale: 0.72,
    wallColor: 0x382820,
    roofColor: 0x2c1f19,
    signColor: 0xf97316,
  });
  // 自然文化園（動物園本園）東門 (SW corner west of Koen-dori!)
  addRectM(ctx, -306, -284, -266, -252, 'building', true, '自然文化園 正門', {
    heightScale: 0.56,
    wallColor: 0x253a30,
    roofColor: 0x1b3027,
    signColor: 0x86efac,
  });

  // ---- 4. 井の頭恩賜公園・水生物園・弁天島・井の頭池・スワンボート池 ----
  // 水生物園（分園 — small pavilions inside green park annex!)
  addRectM(ctx, -104, -308, -74, -286, 'building', true, '水生物館', {
    heightScale: 0.56,
    wallColor: 0x233b32,
    roofColor: 0x1b3028,
    signColor: 0x6ee7b7,
  });
  addRectM(ctx, -64, -306, -42, -288, 'building', true, '資料館', {
    heightScale: 0.52,
    wallColor: 0x253a30,
    roofColor: 0x1c2e26,
    signColor: 0x86efac,
  });

  // 井の頭弁財天 (ON Benzaiten Island!)
  addRectM(ctx, -242, -408, -212, -380, 'shrine', true, '井の頭弁財天', { heightScale: 0.8 });

  // 野外ステージ (south shore promenade)
  addRectM(ctx, -42, -488, 32, -464, 'building', true, '野外ステージ', {
    heightScale: 0.65,
    wallColor: 0x2d3330,
    roofColor: 0x232926,
    signColor: 0x86efac,
  });

  // Organic curved strictly-convex pond polygons (rounded Benten moat + scalloped boat bays!)
  // Open Benten West (n=-400..-380) & East (n=-408..-388) causeways
  addWaterPolyM(ctx, [
    [-298, -380],
    [-272, -380],
    [-272, -330],
    [-286, -342],
    [-298, -370],
  ]);
  addWaterPolyM(
    ctx,
    [
      [-298, -400],
      [-298, -424],
      [-286, -446],
      [-272, -456],
      [-272, -400],
    ],
    '弁天池（西）'
  );
  addWaterPolyM(
    ctx,
    [
      [-272, -330],
      [-240, -316],
      [-194, -318],
      [-168, -332],
      [-168, -358],
      [-272, -358],
    ],
    '弁天池（北）'
  );
  addWaterPolyM(
    ctx,
    [
      [-272, -430],
      [-168, -430],
      [-168, -448],
      [-198, -464],
      [-242, -464],
      [-272, -456],
    ],
    '弁天池（南）'
  );
  addWaterPolyM(ctx, [
    [-192, -358],
    [-168, -358],
    [-168, -388],
    [-192, -388],
  ]);
  addWaterPolyM(ctx, [
    [-192, -408],
    [-168, -408],
    [-168, -430],
    [-192, -430],
  ]);
  // Organic 5-bay Boat Pond wrapping cleanly around the protruding Boat Pier (-86..-36, -366..-328)!
  addWaterPolyM(ctx, [
    [-132, -348],
    [-86, -346],
    [-86, -452],
    [-132, -444],
  ]);
  addWaterPolyM(ctx, [
    [-86, -366],
    [-36, -366],
    [-36, -450],
    [-86, -452],
  ]);
  addWaterPolyM(
    ctx,
    [
      [-36, -352],
      [18, -364],
      [72, -380],
      [72, -450],
      [18, -456],
      [-36, -450],
    ],
    '井の頭池（ボート池）'
  );
  addWaterPolyM(ctx, [
    [72, -380],
    [128, -396],
    [182, -412],
    [182, -450],
    [128, -456],
    [72, -450],
  ]);
  addWaterPolyM(
    ctx,
    [
      [182, -412],
      [238, -424],
      [284, -438],
      [284, -450],
      [238, -454],
      [182, -450],
    ],
    '井の頭池（東）'
  );

  // ---- 5. TACTICAL VEHICLES & PERIMETER QUARANTINE BARRICADES ----
  addRectM(ctx, 114, 34, 126, 42, 'riot_van', true, '機動隊');
  addRectM(ctx, 152, 210, 160, 224, 'car', true);
  addRectM(ctx, -172, 250, -162, 268, 'riot_van', true);
  addRectM(ctx, 18, -138, 32, -130, 'car', true);
  addRectM(ctx, 156, -78, 166, -56, 'riot_van', true);
  // Boundary road-exit barricades (W / E / N / S — no mid-road Heiwa-dori obstruction!)
  addRectM(ctx, -328, 326, -314, 330, 'barricade', false); // West perimeter
  addRectM(ctx, -328, -220, -314, -216, 'barricade', false);
  addRectM(ctx, 274, 240, 288, 244, 'barricade', false); // East perimeter
  addRectM(ctx, 274, -44, 288, -40, 'barricade', false);
  addRectM(ctx, 152, 474, 172, 478, 'barricade', false); // North Oodori exit
  addRectM(ctx, -226, 474, -208, 478, 'barricade', false); // North Koen-dori exit
  addRectM(ctx, -322, -492, -304, -488, 'barricade', false); // South Koen-dori exit
  addRectM(ctx, -158, -492, -140, -488, 'barricade', false); // South Park Promenade
}
