# HANDOFF.md — ESCAPE FROM TOKYO 引き継ぎ管理

- **現在の担当**: 待機中
- **触っている範囲**: なし
- **直近更新者**: Antigravity

---

## 今の状態
Phase 1 MVP ＋ **ランダムパーツ特性（個体値・リロール）** ＋ **全7駅 `8000×8000` オープンワールド拡張** ＋ **同時3箇所回収ポイント（`EX-A / EX-B / EX-C`）＆楕円方向コンパス＆2モードミニマップ** ＋ **歌舞伎町実地準拠トップダウン背景 WebP** ＋ **キャラクター本実装** が完了し、GitHub Pages へ公開済み。
- **テストプレイ公開 URL（GitHub Pages）**: `https://mamyxmamy.github.io/escape-from-tokyo/`（更新コマンド: `npm run deploy:pages`）
- **今回反映した全改修**:
  1. **全7駅マップ `8000×8000` オープンワールド拡張（4倍面積）**（`src/shared/constants.ts` / `src/game/KabukichoMap.ts` / `src/game/maps/mapUtils.ts` / `openWorldCentralExpansions.ts` / `openWorldWestExpansions.ts` / `centralTokyoMaps.ts` / `westTokyoMaps.ts` / `TokyoMaps.ts`）
     - 実寸スケール（`PLAYER_RADIUS = 12`、`~26px ≈ 1m`）を保ったまま、既存の `4000×4000` 駅コア（`2000..6000`）の周囲4方向を実在周辺市街地・河川橋・延長高架・物資箱・ゾンビ群（上限110体へ増強）でシームレスに拡張
     - **新宿**: 職安通り・新大久保コリアンタウン・イケメン通り・西武新宿・新宿大ガード・思い出横丁・小滝橋通り・アルタ前・新宿通りホコ天・伊勢丹三丁目・花園神社・明治通り（中央コアの `kabukicho_bg.webp` も `coreCutoutRect` 透過合成で維持）
     - **渋谷**: タワレコ・ファイヤー通り・代々木公園・奥渋（神山町）・神泉駅・渋谷川（並木橋・稲荷橋）・新南口・青山通り・金王八幡宮・キャットストリート
     - **東京駅**: 皇居外苑・二重橋・楠木正成像・日本橋川4橋（鎌倉/常盤/一石/日本橋）・常盤橋公園・日本橋三越・高島屋・兜町東証円筒ホール・東京国際フォーラム
     - **銀座**: 日比谷ゴジラ広場・帝国ホテル・日比谷公園大噴水/心字池・有楽町交通会館・京橋・築地本願寺・場外市場迷路・勝鬨橋西詰（隅田川）・新橋SL広場・烏森神社・汐留
     - **吉祥寺**: 武蔵野八幡宮・成蹊大学ケヤキ参道＆正門時計塔・井の頭自然文化園・玉川上水（万助橋/むらさき橋）・三鷹の森ジブリ美術館前・井の頭公園駅
     - **調布**: ゲゲゲの森・電気通信大学（UEC）・プロペラ通り/西調布・角川大映スタジオ（大魔神像）・多摩川原橋・布田・野川緑道
     - **八王子**: 浅川3橋（萩原橋/浅川大橋/大和田橋）・甲州街道追分・八幡八雲神社・子安神社・旧八王子機関区転車台・R16万町・明神町産技研
  2. **複数同時回収ポイント（`EX-A / EX-B / EX-C`）＆進行テンポ調整**（`src/game/RaidWorld.ts` / `src/game/ZombieSystem.ts` / `src/shared/constants.ts`）
     - 探索 **`240秒（4:00）`** → 回収 **`120秒（2:00）`**、回収円半径 `190px`
     - 各駅 **10箇所の名前付きランドマーク候補** から方角・距離を分散して **3箇所を同時開放**（いずれかの円に到達すれば即脱出成功）
     - ゾーン初侵入時の **新エリア発見表示（`NEW AREA: ... [X/Y]`）** と左HUDの探索進捗表示を実装
     - `ZombieSystem`: 回収時アラート範囲を `2800px` へ適正化・増援上限 `110`・障害物押し出し＆AABB高速判定・遠距離非警戒分離スキップ
  3. **描画カリング・楕円コンパス・事前ベイク2モードミニマップ**（`src/render/MapRenderer.ts` / `EntityRenderer.ts` / `LightingRenderer.ts` / `src/ui/MinimapView.ts` / `RaidHud.ts` / `RaidScene.ts`）
     - `EntityRenderer` / `LightingRenderer` に画面外カリングを追加し `8000×8000` でも軽量60fpsを維持
     - 画面内楕円コンパスウェイポイント（最寄りは地点名＋`m` 距離付きで強調、周囲HUDパネル非重複）
     - `MinimapView`: `440×440` オフスクリーン事前ベイクにより **`周辺 ×2.2` スクロールレーダー ↔ `全域 8K` オーバービュー** をタップ／`M`キーで即切替（回収フェーズ突入時に `全域 8K` へ自動切替、画面外 `EX` は縁シェブロン表示）
  4. **PWA キャッシュ更新**（`public/sw.js` → `eft-tokyo-v8`）＆ `src/shared/areas.ts` / `docs/GDD.md` 同期

## 決まったこと
- 配信・技術構成: TypeScript + Vite + PixiJS v8（PWA対応）、Leaflet + キーレス OpenStreetMap（ダーク戦術フィルター）＋ オフライン高精度ベクター東京近郊マップフォールバック。将来 Cloudflare Workers / Durable Objects / D1、Capacitor Google Play (AAB)。
- テストプレイ公開先: GitHub Pages（`gh-pages` ブランチに `dist/`＋`.nojekyll` を直接 push、`scripts/deploy-pages.mjs` / `DEPLOY.md`）。
- 全体仕様正本を `docs/GDD.md` に集約。
- 100MB超の大容量素材は Git に入れず Google Drive 管理（`DRIVE-ARCHIVE.md`）。

## 未決定
- 残り6駅（渋谷・東京駅・銀座・吉祥寺・調布・八王子）の専用トップダウン背景画像の追加生成タイミング。
- 残りロック中の4エリア（上野・秋葉原・市ヶ谷・豊洲）のタスク解放条件。
- Phase 3 Cloudflare Workers / DO のリージョン選定および WebSocket 同期ティックレート。

## 次の作業
1. （ユーザー確認）`https://mamyxmamy.github.io/escape-from-tokyo/` を再読み込み（`eft-tokyo-v8`）し、8K広域マップ探索・新エリア発見表示・同時3箇所回収（`EX-A / EX-B / EX-C`）・楕円コンパス・ミニマップ切替（タップ／`M`キー）を体験確認。
2. Phase 2: ドラクエ3風導入質問診断（出自パッシブ5種）、残り4エリア（上野・秋葉原・市ヶ谷・豊洲）のタスク解放ロジック。
3. Phase 3: Cloudflare Workers / Durable Objects / D1 マルチ対応、Phase 4: Capacitor AAB 化。

## 触ってはいけない範囲
- 秘密情報（`.env`, APIキー類）の追加・コミット。
- `docs/GDD.md` の全体確定仕様を無断で覆す変更（変更時はユーザー合意を取ること）。

## Geminiアプリ貼付用の現在地要約
```text
【ESCAPE FROM TOKYO 現在地要約】
・状態: 全7駅8000×8000オープンワールド拡張＆同時3箇所回収(EX-A/B/C)＆2モードミニマップ実装・QA完了・待機中（直近更新: Antigravity）
・テストプレイURL: https://mamyxmamy.github.io/escape-from-tokyo/ （GitHub Pages / PWA sw v8 / npm run deploy:pages）
・今回完了した改修: 全7駅を4000×4000→8000×8000(4倍面積)へ拡張し周辺実在街区・河川橋・延長高架・箱/ゾンビ群(増援上限110)を追加、kabukicho_bg.webp中央切り抜き合成、探索240s/回収120s/各駅10候補から3箇所分散開放(EX-A/B/C)、ゾーン初発見通知、画面外カリング、楕円方向コンパス、440×440事前ベイク2モードミニマップ(周辺×2.2↔全域8K/回収時自動切替/Mキー)実装、sw v8更新
・検証済み: tsc+vite build エラー0（814 modules）、ブラウザQA(1280x720)で新宿/銀座/渋谷8Kマップ移動・ゾーン発見(2/11)・回収3箇所・全域/周辺ミニマップ切替・ウェイポイント非重複・JSエラー0を確認
・未実装（Phase 2以降）: 残り6駅の専用背景WebP化、出自診断、残り4エリア解放、Cloudflare Workers/DO/D1マルチ通信、Capacitor AAB化
```
