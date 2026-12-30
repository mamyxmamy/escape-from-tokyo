# HANDOFF.md — ESCAPE FROM TOKYO 引き継ぎ管理

- **現在の担当**: 待機中
- **触っている範囲**: なし
- **直近更新者**: Antigravity

---

## 今の状態
Phase 1 MVP ＋ **全7駅オープンワールド** ＋ **グラフィック徹底強化（A〜E）＆ AAAミリタリーCAD UI統一** ＋ **吉祥寺コア `1m = 14.0px`（`8800×13800`）完全再現・全11棟1F内部突入・路面インフラ・独立監査PASS（`kichijoji-14px-auditor`：`75.0/100 → 95.0/100 PASS`、`eft-tokyo-v11`）** が完了し、GitHub Pages へ公開済み。
- **テストプレイ公開 URL（GitHub Pages）**: `https://mamyxmamy.github.io/escape-from-tokyo/`（更新コマンド: `npm run deploy:pages`）
- **今回反映した改修（`eft-tokyo-v11`）**:
  1. **非正方形・超高密度コア向けエンジン拡張（既存6マップ後方互換）**
     - `src/game/KabukichoMap.ts` / `maps/mapUtils.ts` / `PlayerController.ts` / `LootSystem.ts` / `ZombieSystem.ts` / `RaidWorld.ts`: `counter` / `pillar` / `bus` 障害物種別・`heightScale`/`wallColor`/`roofColor`/`signColor` 個別意匠・`InteriorZoneShape`・`RoadMarkingShape`・`LanternStringShape`・`BikeRowShape`・`StairFlightShape`・`SwanBoatShape`・マップ別 `raidConfig`（制限時間・移動速度・照度・射程・レーダー範囲・`pixelsPerMeter`）を追加。`sanitizeMapSpawns`/`clampWorld` の `8000` 固定を解除
     - `src/render/MapRenderer.ts` / `Building25DRenderer.ts` / `LightingRenderer.ts` / `AtmosphereRenderer.ts` / `src/ui/MinimapView.ts`: **2パス継ぎ目なし水面描画**（外岸堤防ストローク先行→内部塗り潰し）、1Fタイル床＆自動ドアマット＆エスカレーター描画、赤提灯・街路樹桝・駐輪群・階段・スワンボート描画、ラベルプール44拡張・非正方形アスペクト保持 **`全域 GIS` ミニマップ** に対応
  2. **吉祥寺コア `1m = 14.0px`（`8800×13800px`）完全再現（`src/game/maps/kichijoji/` 4分割＋`kichijojiMap.ts`）**
     - 北＝**武蔵野八幡宮**／西＝**東急前通り（公園通り）西面**／東＝**ヨドバシ前通り（吉祥寺大通り）東面**／南＝**井の頭恩賜公園・井の頭池南岸遊歩道**（アンカー `(4700, 6800)`・AI背景壁紙なし）
     - **突入可能な1F大型施設 全11棟**（コピスA/B・西友［サンロード↔大通り貫通］・レンガ館・PARCO・東急・ヨドバシ・アトレ西／本館・キラリナ［アトレ4m接続］・丸井）・ハモニカ横丁（**36棟＋5本 `4.2m` named小路＋赤提灯**）・北口ロータリー（3列乗降島・関東／ムーバス／小田急バス・TAXI枠・交番・ゾウのはな子像）・有機5湾ボート池＆突き出し**ボート場桟橋**・`弁天島`＆東西橋・スワンボート8隻・専用 `raidConfig`（探索 `05:00` / 回収 `02:30` / `周辺 1:14`・`全域 GIS`）
  3. **独立監査役 `kichijoji-14px-auditor` 検証サイクル**
     - 初回監査 **`FAIL (75.0/100)`**（`crate#39` シアター隙間ゼロ挟まり、ハモニカ `3.5m` BFS量子化3件、提灯ズレ、桟橋浮き、箱型水面、重複ラベル等）→ 全件修正（`4.2m` 小路拡幅＋幅ゆらぎ、シアター `6m` 路地、提灯スナップ、突き出し桟橋＋有機5湾＋2パス水面、NW壁重複＆京王重複ラベル除去、道路端バリケード、SW自然文化園東縁＆SE南町二丁目補完）
     - 再監査 **`PASS (95.0/100)`**（重大エラー `0`・**BFS到達性 100%**［`79/79` クレート・`88/88` ゾンビ・`12/12` 脱出・**`11/11` 1F内部フロア**・非凸 `0`］）
  4. **PWA キャッシュ更新**（`public/sw.js` → `eft-tokyo-v11`）＆ `docs/GDD.md` 同期

## 決まったこと
- 配信・技術構成: TypeScript + Vite + PixiJS v8（PWA対応）、Leaflet + キーレス OpenStreetMap（ダーク戦術フィルター）＋ オフライン高精度ベクター東京近郊マップフォールバック。将来 Cloudflare Workers / Durable Objects / D1、Capacitor Google Play (AAB)。
- テストプレイ公開先: GitHub Pages（`gh-pages` ブランチに `dist/`＋`.nojekyll` を直接 push、`scripts/deploy-pages.mjs` / `DEPLOY.md`）。
- 新規／改修マップは **AI背景壁紙を使わず、凸ポリゴンGIS＋独立監査PASS（≥92/100）・BFS 100%** を基準に順次高精度化する。
- 全体仕様正本を `docs/GDD.md` に集約。100MB超の大容量素材は Git に入れず Google Drive 管理（`DRIVE-ARCHIVE.md`）。

## 未決定
- 残りロック中の4エリア（上野・秋葉原・市ヶ谷・豊洲）のタスク解放条件。
- Phase 3 Cloudflare Workers / DO のリージョン選定および WebSocket 同期ティックレート。

## 次の作業
1. （ユーザー確認）`https://mamyxmamy.github.io/escape-from-tokyo/` を再読み込み（`eft-tokyo-v11`）し、`吉祥寺駅`（`05:00` 探索・北口ロータリー3島＆バス・ハモニカ赤提灯5小路・11棟の1F内部突入・有機井の頭池＆突き出しボート場桟橋・縦長 `全域 GIS` ミニマップ）を体験確認。
2. （軽微ポリッシュ候補・非ブロッカー）水平横断歩道の左端アンカー補正（`MapRenderer.ts` / `kichijojiInfra.ts`）、`五日市街道` 東西端＆`末広通り` 東端のバリケード追加、`GREENING広場` ラベル位置微調整、他6駅（渋谷・新宿・東京・銀座・調布・八王子）の順次 `1:14px` GIS化・監査。
3. （既存軽微候補）`base_rooftop.webp` がローカル Vite プレビューで 403 応答になる件の調査、`PwaInstallPrompt` 絵文字の SVG 化。
4. Phase 2: ドラクエ3風導入質問診断（出自パッシブ5種）、残り4エリア解放。Phase 3: Cloudflare Workers / DO / D1、Phase 4: Capacitor AAB 化。

## 触ってはいけない範囲
- 秘密情報（`.env`, APIキー類）の追加・コミット。
- `docs/GDD.md` の全体確定仕様を無断で覆す変更（変更時はユーザー合意を取ること）。

## Geminiアプリ貼付用の現在地要約
```text
【ESCAPE FROM TOKYO 現在地要約】
・状態: 吉祥寺コア 1m=14px (8800x13800) 完全再現・11棟1F内部突入・独立監査PASS(95.0/100)完了・QA済み・待機中（直近更新: Antigravity）
・テストプレイURL: https://mamyxmamy.github.io/escape-from-tokyo/ （GitHub Pages / PWA sw v11 / npm run deploy:pages）
・今回完了した改修: 非正方形コア＆raidConfig・1F内部・バス/カウンター/柱・路面マーク・赤提灯・2パス継ぎ目なし水面描画をエンジン拡張／吉祥寺8800x13800を北=武蔵野八幡宮・西=東急前通り西面・東=ヨドバシ前通り東面・南=井の頭池南岸遊歩道で純ベクターGIS完全再現（11棟1F突入可［コピスA/B・西友貫通・レンガ館・PARCO・東急・ヨドバシ・アトレ西/本館・キラリナ・丸井］・ハモニカ36棟/5本4.2m小路・北口3島＆バス・有機5湾ボート池＆突き出し桟橋・スワンボート・05:00/02:30タイマー・縦長全域GISミニマップ）
・検証済み: kichijoji-14px-auditor 初回75.0/100 FAIL→v2 95.0/100 PASS（重大0）、BFS 100%（79/79箱・88/88ゾンビ・12/12脱出・11/11 1F内部・非凸0）、tsc+vite build エラー0（823 modules）、実機QA(1280x720)で吉祥寺(05:00/北口関東バス/ハモニカ赤提灯/アトレ1F/縦長全域GIS)＋新宿回帰(04:00/正方形8K)・JS/WebGLエラー0確認
・次候補: 水平横断歩道中央揃え微調整・他6駅の順次GIS監査刷新、base_rooftop.webpのdev時403調査、Phase 2(出自診断/4エリア解放)・Phase 3(Cloudflare Workers/DO/D1)・Phase 4(Capacitor AAB)
```
