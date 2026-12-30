# HANDOFF.md — ESCAPE FROM TOKYO 引き継ぎ管理

- **現在の担当**: 待機中
- **触っている範囲**: なし
- **直近更新者**: Antigravity

---

## 今の状態
Phase 1 MVP ＋ **ランダムパーツ特性（個体値・リロール）** ＋ **新規3駅マップ（吉祥寺・調布・八王子）** ＋ **歌舞伎町実地準拠トップダウン背景 WebP** ＋ **キャラクター本実装（関節・装備・ゾンビ5種シルエット）** が完了し、GitHub Pages へ公開済み。
- **テストプレイ公開 URL（GitHub Pages）**: `https://mamyxmamy.github.io/escape-from-tokyo/`（更新コマンド: `npm run deploy:pages`）
- **今回反映した全改修**:
  1. **パーツのランダムパラメータ付与＆SCRAP再調整（リロール）**（`src/shared/partAffixes.ts` / `types.ts` / `lootTables.ts` / `gunsmith.ts` / `ProfileStore.ts` / `ResultScene.ts` / `BaseScene.ts` / `base-menu.css` / `result.css`）
     - 全武器アタッチメントにティアスケールでランダム特性（白1枠 / 緑1-2枠 / 青2枠 / 紫2-3枠 / 金3枠）と品質スコア `QLT 0–100%`（`S 神個体` / `A 良個体` / `B 標準` / `C 粗悪`）を付与
     - 鑑定時・闇市購入時・初期装備生成時にロールし、既存 `localStorage` セーブ内の未付与パーツも自動補完
     - `computeLoadoutStats` へ全特性値を反映し、`SCRAP` 消費での `RE-ROLL / 個体再調整` を `GUNSMITH` / `STASH` インスペクターに実装（個体レンジバー付き）
     - 売却価格にも品質スコア＆換金価値特性ボーナスを反映
  2. **新規3駅マップ実装：吉祥寺・調布・八王子**（`src/game/TokyoMaps.ts` / `KabukichoMap.ts` / `areas.ts` / `TokyoMapScene.ts` / `tokyo-map.css` / `RaidWorld.ts` / `MapRenderer.ts`）
     - 4000×4000 サイズ・固有テーマ色・道路/広場/横断歩道/フロア表記・物資箱・ゾンビ配置・脱出候補を備えた **4マップ構成**（新宿・歌舞伎町 / 吉祥寺駅 / 調布駅 / 八王子駅）
     - 東京マップ上部に **4拠点クイック選択チップバー** を追加し、オフラインベクター中央線・甲州街道も八王子方面へ延長
  3. **実際の歌舞伎町準拠トップダウン背景画像**（`public/assets/kabukicho_bg.webp` / `MapRenderer.ts`）
     - 靖国通り（南）・セントラルロード（中央）・シネシティ広場（中北）・ゴールデン街（東）・大久保公園（北）の配置に合わせた 1024×1024 最適化 WebP（195KB）を生成・統合
  4. **キャラクター本実装（詳細トップダウンシルエット）**（`src/render/EntityRenderer.ts`）
     - プレイヤー：歩行アニメブーツ、肩当て付きプレートキャリア（未装着／2枠／3枠で外観明確分化）、フルトンキャニスター、両手構え TYPE-89C ライフル＆リコイル、タクティカルライト、バイザー付きヘルメット
     - ゾンビ5種：ウォーカー（揺れる腕・ボロコート）、ランナー（前傾疾走）、ライオット（重防盾＋覗きスリット＋警備ヘルメット）、シュリーカー（発光咽頭＋警告リング）、エリート（巨大肩棘＋発光脈動コア）
  5. **PWA キャッシュ更新**（`public/sw.js` → `eft-tokyo-v6`）

## 決まったこと
- 配信・技術構成: TypeScript + Vite + PixiJS v8（PWA対応）、Leaflet + キーレス OpenStreetMap（ダーク戦術フィルター）＋ オフライン高精度ベクター東京近郊マップフォールバック。将来 Cloudflare Workers / Durable Objects / D1、Capacitor Google Play (AAB)。
- テストプレイ公開先: GitHub Pages（`gh-pages` ブランチに `dist/`＋`.nojekyll` を直接 push、`scripts/deploy-pages.mjs` / `DEPLOY.md`）。
- 全体仕様正本を `docs/GDD.md` に集約。
- 100MB超の大容量素材は Git に入れず Google Drive 管理（`DRIVE-ARCHIVE.md`）。

## 未決定
- 吉祥寺・調布・八王子の実写準拠トップダウン背景画像の追加生成タイミング（現在は固有テーマ道路・広場・ネオン描画で動作）。
- 残りロック中の5エリア（上野・秋葉原・渋谷・市ヶ谷・豊洲）のタスク解放条件。
- Phase 3 Cloudflare Workers / DO のリージョン選定および WebSocket 同期ティックレート。

## 次の作業
1. （ユーザー確認）`https://mamyxmamy.github.io/escape-from-tokyo/` を開き、ランダムパーツ特性＆リロール、吉祥寺・調布・八王子マップ、歌舞伎町トップダウン背景、新キャラクタービジュアルを確認（前回開いていた場合は再読み込みで `eft-tokyo-v6` 反映）。
2. 必要に応じ吉祥寺・調布・八王子にも専用トップダウン背景 WebP を追加。
3. Phase 2: ドラクエ3風導入質問診断（出自パッシブ5種）、ロックエリア解放ロジック。
4. Phase 3: Cloudflare Workers / Durable Objects / D1 マルチ対応、Phase 4: Capacitor AAB 化。

## 触ってはいけない範囲
- 秘密情報（`.env`, APIキー類）の追加・コミット。
- `docs/GDD.md` の全体確定仕様を無断で覆す変更（変更時はユーザー合意を取ること）。

## Geminiアプリ貼付用の現在地要約
```text
【ESCAPE FROM TOKYO 現在地要約】
・状態: パーツランダム特性＆リロール、新規3駅(吉祥寺/調布/八王子)、歌舞伎町背景WebP、キャラ本実装完了・待機中（直近更新: Antigravity）
・テストプレイURL: https://mamyxmamy.github.io/escape-from-tokyo/ （GitHub Pages / PWA sw v6 / npm run deploy:pages）
・今回完了した改修: 武器パーツランダム特性13種(QLT 0-100%/S-Cランク/SCRAP再調整リロール/レンジバーUI/鑑定&闇市&装備ステ連動)、吉祥寺駅/調布駅/八王子駅4000×4000マップ追加＆クイック選択バー、実地準拠kabukicho_bg.webp(195KB)統合、プレイヤー(ベスト外観分化/両手銃/リコイル/歩行)＆ゾンビ5種トップダウン本実装
・検証済み: tsc+vite build エラー0（809 modules）
・未実装（Phase 2以降）: 他3駅の専用背景WebP化、タイトル/マップ/HUDのAAAデザイン統一、出自診断、残り5エリア解放、Cloudflare Workers/DO/D1マルチ通信、Capacitor AAB化
```
