# HANDOFF.md — ESCAPE FROM TOKYO 引き継ぎ管理

- **現在の担当**: 待機中
- **触っている範囲**: なし
- **直近更新者**: Antigravity

---

## 今の状態
Phase 1 MVP ＋ **ランダムパーツ特性（個体値・リロール）** ＋ **全7駅 `8000×8000` オープンワールド拡張** ＋ **同時3箇所回収ポイント（`EX-A / EX-B / EX-C`）＆楕円方向コンパス＆2モードミニマップ** ＋ **グラフィック徹底強化 A〜E ＆ 全7駅トップダウン背景 WebP ＆ AAAミリタリーCAD UI統一（`eft-tokyo-v9`）** が完了し、GitHub Pages へ公開済み。
- **テストプレイ公開 URL（GitHub Pages）**: `https://mamyxmamy.github.io/escape-from-tokyo/`（更新コマンド: `npm run deploy:pages`）
- **今回反映したグラフィック徹底強化（A〜E）**:
  1. **Pillar A — 2.5D 立体視建築＆プロシージャル質感**（`src/render/ProceduralTextures.ts` / `src/render/Building25DRenderer.ts` / `src/render/MapRenderer.ts`）
     - 画面内カリング付きのカメラ相対パララックス2.5D建築押出（`building | red_brick | cylinder_tower | shrine`、窓灯り・屋上HVAC回転ファン・貯水タンク・ネオン袖看板・航空障害灯点滅・28枠プール済みラベル）
     - シームレス `256×256` プロシージャルテクスチャ（アスファルト粒子・石畳広場・水面波紋）、点字ブロック・マンホール・光る自販機・パトカー赤青ストロボ
  2. **Pillar B — 雨上がり水たまり反射・天候・画面光学**（`src/render/AtmosphereRenderer.ts` / `src/render/LightingRenderer.ts` / `src/render/RaidRenderer.ts`）
     - 路上水たまり約150箇所の街灯／ネオン／回収円／爆発反射、斜め小雨・波紋・漂う灰粒子
     - パトカー赤青フロア照射＆暗闇抜き、デュアル層ボリューメトリックライト＋浮遊埃14粒、シネマティック縁ビネット・低HP/被弾赤脈動・NVGリン光走査線
  3. **Pillar C — 戦場デカール・煙・弾道FX**（`src/game/RaidWorld.ts` / `src/game/ZombieSystem.ts` / `src/render/DecalRenderer.ts` / `src/render/EntityRenderer.ts`）
     - 永続リングバッファデカール（上限220：焦げ跡・血痕・死体・箱破片・空マガジン；焼死も含む）＆煙パフ（上限75）
     - 3方向スター型マズルフラッシュ、属性色付きトレーサー（爆発・焼夷・氷結・徹甲・跳弾・通常）、白熱コア〜衝撃波の多段爆発
  4. **Pillar D — 5枠ガンスミス外観・戦闘モーション・ヘリ／フルトン演出**（`src/shared/types.ts` / `src/shared/gunsmith.ts` / `src/render/EntityRenderer.ts` / `src/render/LightingRenderer.ts` / `src/render/FultonRenderer.ts`）
     - 5枠装着パーツ（マズル・サイト・ドラムマグ・ライト・グレポン）をプレイヤー銃本体へ反映＋リロード腕アニメ＆進捗円弧
     - ゾンビ近接突進＆爪斬撃アーク、ランナー残像、絶叫二重リング、エリート瘴気オーラ
     - 回収ヘリの回転ツインサーチライト・ダウンウォッシュ風輪・ブレード影・4隅ストロボフレア、フルトン射出ロケット噴射・リブ構造バルーン・ケーブル火花
  5. **Pillar E — 全7駅トップダウン衛星背景 WebP ＆ AAAミリタリーCAD UI統一**（`public/assets/*_bg.webp` / `src/game/maps/openWorldCentralExpansions.ts` / `openWorldWestExpansions.ts` / `MapRenderer.ts` / `TitleScene.ts` / `title.css` / `RaidHud.ts` / `hud.css` / `ResultScene.ts` / `result.css`）
     - 残り6駅（渋谷・東京駅・銀座・吉祥寺・調布・八王子）の真上90°正射影ダーク夜景背景を新規生成し、`1024×1024` WebP（129–182KB）で中央 `4000×4000` コアへ組み込み（`coreCutoutRect` 透過道路ブレンド `alpha: 0.72`）
     - `TitleScene`（4隅レティクル・小雨・面取りオレンジ開始ボタン）、`RaidHud`（ECG心電SVG波形・16分割弾薬バー・SVGベスト/全画面バッジ、ぷにコン短押しタップリロード完全維持）、`ResultScene`（CAD設計図グリッド・`ELITE / RIOT`内訳・スキャナー走査線・ダイヤSVGティアバッジ）を統一
  6. **PWA キャッシュ更新**（`public/sw.js` → `eft-tokyo-v9`）＆ `docs/GDD.md` 同期

## 決まったこと
- 配信・技術構成: TypeScript + Vite + PixiJS v8（PWA対応）、Leaflet + キーレス OpenStreetMap（ダーク戦術フィルター）＋ オフライン高精度ベクター東京近郊マップフォールバック。将来 Cloudflare Workers / Durable Objects / D1、Capacitor Google Play (AAB)。
- テストプレイ公開先: GitHub Pages（`gh-pages` ブランチに `dist/`＋`.nojekyll` を直接 push、`scripts/deploy-pages.mjs` / `DEPLOY.md`）。
- 全体仕様正本を `docs/GDD.md` に集約。
- 100MB超の大容量素材は Git に入れず Google Drive 管理（`DRIVE-ARCHIVE.md`）。

## 未決定
- 残りロック中の4エリア（上野・秋葉原・市ヶ谷・豊洲）のタスク解放条件。
- Phase 3 Cloudflare Workers / DO のリージョン選定および WebSocket 同期ティックレート。

## 次の作業
1. （ユーザー確認）`https://mamyxmamy.github.io/escape-from-tokyo/` を再読み込み（`eft-tokyo-v9`）し、2.5D建築・雨上がり反射・戦場デカール・装備外観・回収ヘリサーチライト・全7駅トップダウン背景・AAA CAD UI（ECG心電/16分割弾薬/鑑定スキャナー）を体験確認。
2. （軽微改善候補）`PwaInstallPrompt` バナー内の `📲` 絵文字やトースト通知の `⚠` 記号を将来的にSVGへ置換。
3. Phase 2: ドラクエ3風導入質問診断（出自パッシブ5種）、残り4エリア（上野・秋葉原・市ヶ谷・豊洲）のタスク解放ロジック。
4. Phase 3: Cloudflare Workers / Durable Objects / D1 マルチ対応、Phase 4: Capacitor AAB 化。

## 触ってはいけない範囲
- 秘密情報（`.env`, APIキー類）の追加・コミット。
- `docs/GDD.md` の全体確定仕様を無断で覆す変更（変更時はユーザー合意を取ること）。

## Geminiアプリ貼付用の現在地要約
```text
【ESCAPE FROM TOKYO 現在地要約】
・状態: グラフィック徹底強化(A〜E)＋全7駅トップダウン背景WebP＋AAAミリタリーCAD UI統一完了・QA済み・待機中（直近更新: Antigravity）
・テストプレイURL: https://mamyxmamy.github.io/escape-from-tokyo/ （GitHub Pages / PWA sw v9 / npm run deploy:pages）
・今回完了した改修: A(2.5D視差建築・HVAC/航空灯・Procedural asphalt/石畳・点字ブロック/自販機/パトカー赤青ストロボ), B(水たまり反射・小雨/波紋/灰粒子・ボリューメトリックライト埃・画面光学/NVG走査線), C(永続デカール220/煙75・3方向マズルフラッシュ・属性色トレーサー・多段爆発), D(5枠ガンスミス銃外観/リロード腕アニメ・ゾンビ突進爪/残像/絶叫二重リング/エリート瘴気・回収ヘリサーチライト/フレア・フルトン噴射), E(残り6駅1024px WebP生成&透過合成で全7駅背景完備・Title/RaidHud(ECG波形/16分割弾薬)/Result(走査線/ELITE・RIOT内訳)CAD統一), sw v9更新
・検証済み: tsc+vite build エラー0（818 modules）、ブラウザQA(1280x720)でTitle→Base→新宿/渋谷レイド・2.5D/雨/水たまり/デカール/射撃・右ぷにコン短押しタップリロード・回収3箇所&サーチライト・フルトン射出→ResultScene・JSエラー0を確認
・未実装（Phase 2以降）: PwaInstallPromptの絵文字SVG化（軽微）、出自診断、残り4エリア解放、Cloudflare Workers/DO/D1マルチ通信、Capacitor AAB化
```
