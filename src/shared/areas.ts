import type { AreaDefinition } from './types';

export const TOKYO_MAP_CENTER: [number, number] = [35.678, 139.685];
export const TOKYO_MAP_DEFAULT_ZOOM = 11;

export const TOKYO_AREAS: AreaDefinition[] = [
  {
    id: 'shinjuku',
    name: '新宿（歌舞伎町封鎖区域）',
    shortName: '新宿・歌舞伎町',
    subtitle: 'SHINJUKU / KABUKICHO QUARANTINE',
    lat: 35.6955,
    lng: 139.703,
    unlocked: true,
    dangerTier: 2,
    dangerLabel: 'TIER II — 危険',
    expectedLoot: '白〜金（未鑑定パーツ・設計図）',
    dropTendency: '軍用マズル / マガジン / 強化シリンジ（ゴールデン街）',
    unlockCondition: '初期解放済み',
    description:
      '靖国通り・ドンキ角から一番街ネオン、ゴジラヘッド見下ろすシネシティ（トー横）、さくら通り、ゴールデン街迷宮・四季の路、大久保公園までを封鎖した最前線区域。',
  },
  {
    id: 'shibuya',
    name: '渋谷（スクランブル・センター街）',
    shortName: '渋谷駅',
    subtitle: 'SHIBUYA / SCRAMBLE & CENTER-GAI',
    lat: 35.6595,
    lng: 139.7005,
    unlocked: true,
    dangerTier: 3,
    dangerLabel: 'TIER III — 高危険',
    expectedLoot: '緑〜金（戦術武器パーツ・高ロール期待）',
    dropTendency: 'サブウェポン弾薬 / 軍用マズル / 109・PARCO軍用箱',
    unlockCondition: '初期解放済み',
    description:
      '宮益坂上・ヒカリエからJRガード下を抜け、X字スクランブル交差点・ハチ公像・109分岐（道玄坂／文化村通り）・センター街・スペイン坂・のんべい横丁・MIYASHITA PARKが交錯する5叉路戦場。',
  },
  {
    id: 'tokyo',
    name: '東京駅（丸の内赤レンガ・八重洲）',
    shortName: '東京駅',
    subtitle: 'TOKYO STA. / MARUNOUCHI & YAESU',
    lat: 35.6812,
    lng: 139.7671,
    unlocked: true,
    dangerTier: 3,
    dangerLabel: 'TIER III — 高危険',
    expectedLoot: '緑〜金（軍用・特務パーツ高確率）',
    dropTendency: '徹甲マズル / 高倍率サイト / 皇居外苑・和田倉軍用箱',
    unlockCondition: '初期解放済み',
    description:
      '皇居外苑・和田倉噴水公園と濠橋から行幸通りを東へ。新丸ビル／丸ビル・丸の内赤レンガ駅舎（南北ドーム）・KITTE・新幹線軌道ガードを越えて八重洲グランルーフ／ミッドタウンへ貫く重厚マップ。',
  },
  {
    id: 'ginza',
    name: '銀座（四丁目・数寄屋橋・歌舞伎座）',
    shortName: '銀座',
    subtitle: 'GINZA / 4-CHOME & KABUKIZA',
    lat: 35.6712,
    lng: 139.765,
    unlocked: true,
    dangerTier: 3,
    dangerLabel: 'TIER III — 高危険',
    expectedLoot: '緑〜金（高換金・高個体値パーツ）',
    dropTendency: '高価値特性パーツ / 光学ライト / GINZA SIX・歌舞伎座物資',
    unlockCondition: '初期解放済み',
    description:
      '有楽町赤レンガ高架下・コリドー街と西銀座チャンスセンター行列から、和光時計塔・三越ライオン像・三愛円筒塔が睨む四丁目交差点、ホコ天パラソルの中央通り、あづま通り抜けのGINZA SIX、歌舞伎座へ至る碁盤目マップ。',
  },
  {
    id: 'kichijoji',
    name: '吉祥寺駅（サンロード・井の頭公園）',
    shortName: '吉祥寺駅',
    subtitle: 'KICHIJOJI / SUNROAD & INOKASHIRA',
    lat: 35.7031,
    lng: 139.5798,
    unlocked: true,
    dangerTier: 2,
    dangerLabel: 'TIER II — 危険',
    expectedLoot: '白〜紫（高個体値パーツ・回復物資）',
    dropTendency: 'タクティカルライト / マガジン / ハモニカ・井の頭弁財天箱',
    unlockCondition: '初期解放済み',
    description:
      'JR高架を挟む南北立体構造。北口はハモニカ横丁、丸メンチ行列のサトウ＆ダイヤ街、サンロード商店街アーケード、コピス・中道通り・ヨドバシ裏。南はいせや総本店から七井橋で井の頭池・弁財天へ渡る地元直結マップ。',
  },
  {
    id: 'chofu',
    name: '調布駅（てつみち・天神通り・布多天神）',
    shortName: '調布駅',
    subtitle: 'CHOFU / TETSUMICHI & TENJIN-DORI',
    lat: 35.6519,
    lng: 139.5441,
    unlocked: true,
    dangerTier: 2,
    dangerLabel: 'TIER II — 危険',
    expectedLoot: '緑〜金（光学サイト・精密パーツ）',
    dropTendency: '精密サイト / 連射パーツ / トリエ京王・布多天神箱',
    unlockCondition: '初期解放済み',
    description:
      '地下化跡「てつみち」の鬼太郎ひろば・旧架線柱モニュメントを西から東へ進み、トリエA/B/C館・PARCO・西友・昭和レトロな調布百店街へ。旧甲州街道を越え、妖怪モニュメント並ぶ天神通りから布多天神社を目指す。',
  },
  {
    id: 'hachioji',
    name: '八王子駅（マルベリー・ユーロード）',
    shortName: '八王子駅',
    subtitle: 'HACHIOJI / MULBERRY & U-ROAD',
    lat: 35.6556,
    lng: 139.3389,
    unlocked: true,
    dangerTier: 3,
    dangerLabel: 'TIER III — 高危険',
    expectedLoot: '青〜金（軍用パーツ・高ロール期待）',
    dropTendency: '旧貨物ヤード軍用箱密集 / 徹甲マズル / サブ弾薬',
    unlockCondition: '初期解放済み',
    description:
      'サザンスカイタワー前南口からJR中央・横浜・八高線ヤードをマルベリーブリッジで渡り、北口から放射状に伸びる「西放射線ユーロード」と「東放射線アイロード」、三崎町、少し離れた京王八王子駅まで再現。',
  },
  {
    id: 'ueno',
    name: '上野・アメ横',
    shortName: '上野・アメ横',
    subtitle: 'UENO / AMEYOKO MARKET',
    lat: 35.7101,
    lng: 139.7747,
    unlocked: false,
    dangerTier: 2,
    dangerLabel: 'TIER II — 危険',
    expectedLoot: '白〜紫（闇市物資・軽量装備）',
    dropTendency: 'マガジン / 回復キット / 安全ポケット繊維素材',
    unlockCondition: 'タスク達成で解放（Phase 2）',
    description:
      '高架下に無数のシャッター店舗と露店が密集する近距離戦エリア。視界が極端に狭くランナーの奇襲頻度が高い。',
  },
  {
    id: 'akihabara',
    name: '秋葉原・電気街',
    shortName: '秋葉原・電気街',
    subtitle: 'AKIHABARA / ELECTRIC TOWN',
    lat: 35.6984,
    lng: 139.7731,
    unlocked: false,
    dangerTier: 3,
    dangerLabel: 'TIER III — 高危険',
    expectedLoot: '緑〜金（光学サイト・電子部品）',
    dropTendency: 'タクティカルライト / 精密サイト / 高価値設計図',
    unlockCondition: 'タスク達成で解放（Phase 2）',
    description:
      '電気街の路地と雑居ビル群。シュリーカーが多数潜み、高出力光学パーツと電子設計図の残存率が高い。',
  },
  {
    id: 'ichigaya',
    name: '市ヶ谷・封鎖中枢',
    shortName: '市ヶ谷・封鎖中枢',
    subtitle: 'ICHIGAYA / COMMAND ZONE',
    lat: 35.6915,
    lng: 139.7356,
    unlocked: false,
    dangerTier: 4,
    dangerLabel: 'TIER IV — 極めて危険',
    expectedLoot: '青〜金（軍用試作パーツ確定帯）',
    dropTendency: '試作サブウェポン / 軍用設計図 / エリート多発',
    unlockCondition: 'タスク達成で解放（Phase 2）',
    description:
      '防衛中枢の遺構。ライオット盾兵とエリート変異体が巡回する最高難度エリアのひとつ。',
  },
  {
    id: 'toyosu',
    name: '豊洲・湾岸倉庫',
    shortName: '豊洲・湾岸倉庫',
    subtitle: 'TOYOSU / BAYSIDE DEPOT',
    lat: 35.6491,
    lng: 139.7915,
    unlocked: false,
    dangerTier: 4,
    dangerLabel: 'TIER IV — 極めて危険',
    expectedLoot: '青〜金（コンテナ大容量物資）',
    dropTendency: 'フルトン装備設計図 / 大型軍用コンテナ群',
    unlockCondition: 'タスク達成で解放（Phase 2）',
    description:
      '海風に晒される湾岸コンテナヤードと大型倉庫群。開けた直線射線が多く、大量の物資と強敵が眠る。',
  },
];

export type LatLngTuple = [number, number];

// High-precision offline vector geography fallback for Greater Tokyo
export const TOKYO_VECTOR_GEOGRAPHY = {
  // Landmass backdrop boundary (covers Greater Tokyo so water bay cuts out cleanly)
  tokyoBayWater: [
    [35.642, 139.742],
    [35.656, 139.757],
    [35.661, 139.766],
    [35.658, 139.776],
    [35.646, 139.782],
    [35.638, 139.795],
    [35.632, 139.812],
    [35.634, 139.835],
    [35.641, 139.865],
    [35.585, 139.865],
    [35.585, 139.725],
    [35.605, 139.735],
    [35.623, 139.745],
    [35.642, 139.742],
  ] as LatLngTuple[],

  baysideIslands: [
    // Tsukishima / Kachidoki / Harumi
    [
      [35.665, 139.778],
      [35.661, 139.787],
      [35.650, 139.778],
      [35.657, 139.770],
    ],
    // Toyosu / Ariake
    [
      [35.656, 139.790],
      [35.646, 139.805],
      [35.635, 139.794],
      [35.643, 139.781],
    ],
    // Odaiba
    [
      [35.632, 139.769],
      [35.627, 139.784],
      [35.620, 139.778],
      [35.624, 139.762],
    ],
  ] as LatLngTuple[][],

  sumidaRiver: [
    [35.758, 139.812],
    [35.736, 139.807],
    [35.716, 139.802],
    [35.702, 139.793],
    [35.689, 139.789],
    [35.676, 139.783],
    [35.665, 139.774],
    [35.655, 139.766],
    [35.644, 139.756],
  ] as LatLngTuple[],

  arakawaRiver: [
    [35.768, 139.823],
    [35.744, 139.832],
    [35.718, 139.842],
    [35.691, 139.848],
    [35.665, 139.852],
    [35.638, 139.856],
  ] as LatLngTuple[],

  kandaRiver: [
    [35.701, 139.671],
    [35.710, 139.699],
    [35.711, 139.723],
    [35.705, 139.742],
    [35.700, 139.758],
    [35.697, 139.771],
    [35.695, 139.789],
  ] as LatLngTuple[],

  imperialPalace: [
    [35.6908, 139.7505],
    [35.6922, 139.7576],
    [35.6881, 139.7605],
    [35.6795, 139.7615],
    [35.6762, 139.7540],
    [35.6788, 139.7458],
    [35.6852, 139.7442],
    [35.6908, 139.7505],
  ] as LatLngTuple[],

  greenParks: [
    // Shinjuku Gyoen
    [
      [35.689, 139.707],
      [35.689, 139.717],
      [35.681, 139.716],
      [35.682, 139.707],
    ],
    // Yoyogi Park & Meiji Jingu
    [
      [35.678, 139.694],
      [35.675, 139.704],
      [35.667, 139.700],
      [35.669, 139.690],
    ],
    // Ueno Park
    [
      [35.720, 139.768],
      [35.719, 139.776],
      [35.710, 139.775],
      [35.711, 139.768],
    ],
  ] as LatLngTuple[][],

  yamanoteLine: [
    [35.6812, 139.7671], // Tokyo
    [35.6917, 139.7709], // Kanda
    [35.6984, 139.7731], // Akihabara
    [35.7074, 139.7746], // Okachimachi
    [35.7138, 139.7773], // Ueno
    [35.7205, 139.7788], // Uguisudani
    [35.7278, 139.7710], // Nippori
    [35.7321, 139.7668], // Nishi-Nippori
    [35.7381, 139.7609], // Tabata
    [35.7365, 139.7469], // Komagome
    [35.7335, 139.7393], // Sugamo
    [35.7314, 139.7287], // Otsuka
    [35.7289, 139.7104], // Ikebukuro
    [35.7212, 139.7066], // Mejiro
    [35.7123, 139.7038], // Takadanobaba
    [35.7013, 139.7000], // Shin-Okubo
    [35.6909, 139.7003], // Shinjuku
    [35.6831, 139.7020], // Yoyogi
    [35.6702, 139.7027], // Harajuku
    [35.6580, 139.7016], // Shibuya
    [35.6467, 139.7101], // Ebisu
    [35.6339, 139.7158], // Meguro
    [35.6264, 139.7234], // Gotanda
    [35.6197, 139.7286], // Osaki
    [35.6285, 139.7388], // Shinagawa
    [35.6457, 139.7476], // Tamachi
    [35.6556, 139.7571], // Hamamatsucho
    [35.6664, 139.7583], // Shimbashi
    [35.6751, 139.7633], // Yurakucho
    [35.6812, 139.7671], // Back to Tokyo
  ] as LatLngTuple[],

  chuoLine: [
    [35.6556, 139.3389], // Hachioji
    [35.6980, 139.4137], // Tachikawa
    [35.7014, 139.5067], // Musashi-Koganei
    [35.7027, 139.5610], // Mitaka
    [35.7031, 139.5798], // Kichijoji
    [35.7050, 139.6660], // Nakano
    [35.6909, 139.7003], // Shinjuku
    [35.6859, 139.7301], // Yotsuya
    [35.6911, 139.7356], // Ichigaya
    [35.7020, 139.7449], // Iidabashi
    [35.6996, 139.7649], // Ochanomizu
    [35.6917, 139.7709], // Kanda
    [35.6812, 139.7671], // Tokyo
  ] as LatLngTuple[],

  arterialRoads: [
    // Yasukuni-dori (Shinjuku -> Ichigaya -> Kudanshita -> Awajicho -> East)
    [
      [35.6932, 139.6960],
      [35.6937, 139.7050],
      [35.6914, 139.7200],
      [35.6922, 139.7365],
      [35.6956, 139.7515],
      [35.6962, 139.7695],
      [35.6952, 139.7920],
    ],
    // Meiji-dori (Ikebukuro -> Shinjuku -> Shibuya -> Ebisu)
    [
      [35.730, 139.713],
      [35.712, 139.708],
      [35.695, 139.705],
      [35.676, 139.706],
      [35.658, 139.704],
      [35.645, 139.713],
    ],
    // R246 Aoyama-dori (Shibuya -> Omotesando -> Akasaka -> Imperial Palace)
    [
      [35.651, 139.679],
      [35.659, 139.701],
      [35.667, 139.716],
      [35.676, 139.734],
      [35.679, 139.749],
    ],
    // Showa-dori / Chuo-dori (Ueno -> Akihabara -> Nihombashi -> Ginza -> Shimbashi)
    [
      [35.718, 139.779],
      [35.698, 139.776],
      [35.683, 139.775],
      [35.671, 139.767],
      [35.664, 139.760],
      [35.646, 139.749],
    ],
    // Harumi-dori (Yotsuya -> Hibiya -> Ginza -> Tsukiji -> Toyosu)
    [
      [35.685, 139.730],
      [35.676, 139.749],
      [35.672, 139.765],
      [35.662, 139.777],
      [35.652, 139.792],
      [35.645, 139.805],
    ],
    // Shuto Expressway C1 Loop approximation
    [
      [35.696, 139.745],
      [35.693, 139.765],
      [35.685, 139.780],
      [35.671, 139.773],
      [35.661, 139.756],
      [35.666, 139.735],
      [35.681, 139.734],
      [35.696, 139.745],
    ],
    // Koshu Kaido (R20) extended west to Chofu & Hachioji
    [
      [35.655, 139.339],
      [35.668, 139.475],
      [35.652, 139.544],
      [35.674, 139.650],
      [35.682, 139.682],
      [35.689, 139.700],
      [35.687, 139.726],
      [35.686, 139.746],
    ],
  ] as LatLngTuple[][],

  districtLabels: [
    { name: '池袋', lat: 35.7295, lng: 139.7109 },
    { name: '皇居', lat: 35.6852, lng: 139.7528 },
    { name: '日本橋', lat: 35.6841, lng: 139.7745 },
    { name: '日比谷', lat: 35.6745, lng: 139.7585 },
    { name: '品川', lat: 35.6285, lng: 139.7388 },
    { name: '六本木', lat: 35.6628, lng: 139.7314 },
    { name: '浅草', lat: 35.7148, lng: 139.7967 },
    { name: 'お台場', lat: 35.6254, lng: 139.7730 },
    { name: '東京湾', lat: 35.6120, lng: 139.8120 },
    { name: '立川', lat: 35.6980, lng: 139.4137 },
    { name: '府中', lat: 35.6720, lng: 139.4776 },
  ],
};
