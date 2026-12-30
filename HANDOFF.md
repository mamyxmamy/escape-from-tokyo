# HANDOFF.md — ESCAPE FROM TOKYO 引き継ぎ管理

- **現在の担当**: 待機中
- **触っている範囲**: なし
- **直近更新者**: Antigravity

---

## 今の状態
Phase 1 MVP ＋ **全7駅 `8000×8000` オープンワールド** ＋ **グラフィック徹底強化（A〜E）＆ AAAミリタリーCAD UI統一** ＋ **ポリゴン地形エンジン拡張 ＆ 吉祥寺マップ実地GIS再構築・独立地理監査PASS（`tokyo-map-auditor`：`67/100 → 92/100 PASS`、`eft-tokyo-v10`）** が完了し、GitHub Pages へ公開済み。
- **テストプレイ公開 URL（GitHub Pages）**: `https://mamyxmamy.github.io/escape-from-tokyo/`（更新コマンド: `npm run deploy:pages`）
- **今回反映した改修（`eft-tokyo-v10`）**:
  1. **ポリゴン地形・斜め高架エンジン拡張（既存6マップ後方互換）**
     - `src/game/KabukichoMap.ts` / `PlayerController.ts` / `ZombieSystem.ts` / `RaidWorld.ts` / `RaycastVisibility.ts` / `maps/mapUtils.ts`: 厳密凸ポリゴン障害物（`poly?: number[]`）・斜め軌道方向角（`trackAngle`）・衝突判定/跳弾法線・2Dレイキャスト遮蔽・歩道（`sidewalks`）・公園＆樹林（`parks`）・斜めアーケード（`polyArcades`）を追加
     - `src/render/MapRenderer.ts` / `Building25DRenderer.ts` / `AtmosphereRenderer.ts` / `src/ui/MinimapView.ts`: ポリゴン2.5D押出建築（CW法線カリング・パラペット・HVAC・航空灯）、向き付き高架線路/枕木、水面ポリゴン波紋、公園樹林、歩道、斜めガラスアーケード、水たまり除外、ミニマップ焼き込みに対応
  2. **吉祥寺マップ実地GIS再構築（`src/game/maps/kichijojiMap.ts` / `TokyoMaps.ts`）**
     - JR吉祥寺駅を `(4000, 3950)` アンカーとした実寸換算 **`1m = 5.0px`**・`8000×8000` 純ベクターGIS設計（ズレていたAI衛星背景 `kichijoji_bg.webp` を廃止）
     - 131障害物（うち厳密凸ポリゴン 38・非凸 0）、10歩道、7公園樹林、道路12矩形＋19ポリゴン、斜めアーケード4（サンロード／ダイヤ街3分岐）、**BFS到達性 100%**（`39/39` クレート・`41/41` ゾンビ・`10/10` 脱出・歩行領域 `56.1%`）
  3. **独立地理監査役 `tokyo-map-auditor` による検証サイクル**
     - 初回監査 **`FAIL (67/100)`** → 重大5件・主要4件・軽微6件（`井の頭通り`/`末広通り`/`五日市街道`/`京王井の頭線` の建物干渉、`弁天西橋` 水没、`吉祥寺通り` 弁天池干渉、四軒寺 `安養寺` 欠落、`明星学園`/`分園` 位置、`西園・競技場`、ラベル重複等）を座標単位で修正 ＋ `末広通り` を実地ENE方向へ補正 ＋ 東池引き締め ＋ `女子大通りガード`/`幸橋` 追加
     - 再監査 **`PASS (92/100)`**（重大エラー0・主要欠陥0・BFS 100%）→ さらに軽微縁接触3点（`弁天池（西）` 北西ベベル、`井の頭東町`、`南町二丁目東`、`サンロード中` ラベル）を補正・再検証済み
  4. **PWA キャッシュ更新**（`public/sw.js` → `eft-tokyo-v10`）＆ `docs/GDD.md` 同期

## 決まったこと
- 配信・技術構成: TypeScript + Vite + PixiJS v8（PWA対応）、Leaflet + キーレス OpenStreetMap（ダーク戦術フィルター）＋ オフライン高精度ベクター東京近郊マップフォールバック。将来 Cloudflare Workers / Durable Objects / D1、Capacitor Google Play (AAB)。
- テストプレイ公開先: GitHub Pages（`gh-pages` ブランチに `dist/`＋`.nojekyll` を直接 push、`scripts/deploy-pages.mjs` / `DEPLOY.md`）。
- 新規／改修マップは **AI背景壁紙を使わず、凸ポリゴンGIS＋`tokyo-map-auditor` 監査PASS（≥92/100）・BFS 100%** を基準に順次高精度化する。
- 全体仕様正本を `docs/GDD.md` に集約。100MB超の大容量素材は Git に入れず Google Drive 管理（`DRIVE-ARCHIVE.md`）。

## 未決定
- 残りロック中の4エリア（上野・秋葉原・市ヶ谷・豊洲）のタスク解放条件。
- Phase 3 Cloudflare Workers / DO のリージョン選定および WebSocket 同期ティックレート。

## 次の作業
1. （ユーザー確認）`https://mamyxmamy.github.io/escape-from-tokyo/` を再読み込み（`eft-tokyo-v10`）し、新生・吉祥寺マップの道路/建物形状・ハモニカ横丁・ダイヤ街3分岐・サンロード・斜め京王井の頭線・井の頭池/弁天島東西橋・`全域 8K` ミニマップを体験確認。
2. （次マップ監査）残り6駅（渋谷・新宿・東京・銀座・調布・八王子）も同様にポリゴンGIS＋`tokyo-map-auditor` 監査方式で順次刷新。
3. （軽微修正候補）`base_rooftop.webp` がローカル Vite プレビューで 403 応答になる件のパス/配信確認、`PwaInstallPrompt` 絵文字の SVG 化、動物園ブロックの緑地＋小パビリオン化、神田川橋梁影の水面上レイヤー描画。
4. Phase 2: ドラクエ3風導入質問診断（出自パッシブ5種）、残り4エリア（上野・秋葉原・市ヶ谷・豊洲）解放。Phase 3: Cloudflare Workers / DO / D1、Phase 4: Capacitor AAB 化。

## 触ってはいけない範囲
- 秘密情報（`.env`, APIキー類）の追加・コミット。
- `docs/GDD.md` の全体確定仕様を無断で覆す変更（変更時はユーザー合意を取ること）。

## Geminiアプリ貼付用の現在地要約
```text
【ESCAPE FROM TOKYO 現在地要約】
・状態: ポリゴン地形エンジン拡張＋吉祥寺マップ実地GIS再構築＋tokyo-map-auditor独立監査PASS(92/100)完了・QA済み・待機中（直近更新: Antigravity）
・テストプレイURL: https://mamyxmamy.github.io/escape-from-tokyo/ （GitHub Pages / PWA sw v10 / npm run deploy:pages）
・今回完了した改修: 凸ポリゴン障害物・trackAngle付き斜め高架・歩道・公園樹林・斜めアーケードをエンジン全体へ後方互換追加／吉祥寺8000x8000を1m=5.0px純ベクターGISで刷新(AI背景廃止)・JR/斜め京王井の頭線・女子大通りガード・ENE末広通り・ハモニカ横丁・ダイヤ街3分岐・サンロード・四軒寺(4寺完備)・成蹊大U字・いせや2店舗・弁天島堀割&東西橋・幸橋・水生物園・西園競技場・明星学園SW・ジブリ美術館を実地反映／sw v10更新
・検証済み: tokyo-map-auditor 初回67/100 FAIL→再監査92/100 PASS（重大・主要欠陥0）、最終BFS 100%（39/39箱・41/41ゾンビ・10/10脱出・非凸0）、tsc+vite build エラー0（819 modules）、ブラウザQA(1280x720)で吉祥寺(北口/ハモニカ/ダイヤ街/サンロード/全域8Kミニマップ)＋新宿回帰・JS/WebGLエラー0確認
・次候補: 渋谷・新宿・東京・銀座・調布・八王子の順次GIS監査刷新、base_rooftop.webpのdev時403調査、Phase 2(出自診断/4エリア解放)・Phase 3(Cloudflare Workers/DO/D1)・Phase 4(Capacitor AAB)
```
