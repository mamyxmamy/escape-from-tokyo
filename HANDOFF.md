# HANDOFF.md — ESCAPE FROM TOKYO 引き継ぎ管理

- **現在の担当**: 待機中
- **触っている範囲**: なし
- **直近更新者**: Antigravity

---

## 今の状態
Phase 1 MVP ＋ **ランダムパーツ特性（個体値・リロール）** ＋ **実地Googleマップ準拠・全7駅個別マップ（新宿・渋谷・東京駅・銀座・吉祥寺・調布・八王子）** ＋ **歌舞伎町実地準拠トップダウン背景 WebP** ＋ **キャラクター本実装** が完了し、GitHub Pages へ公開済み。
- **テストプレイ公開 URL（GitHub Pages）**: `https://mamyxmamy.github.io/escape-from-tokyo/`（更新コマンド: `npm run deploy:pages`）
- **今回反映した全改修**:
  1. **渋谷・東京駅・銀座の3駅追加＆全7駅の実地Googleマップ準拠レイアウト刷新**（`src/game/maps/mapUtils.ts` / `westTokyoMaps.ts` / `centralTokyoMaps.ts` / `TokyoMaps.ts` / `KabukichoMap.ts` / `areas.ts` / `docs/GDD.md`）
     - APIキー必須の本家 Google Maps JS API は埋め込まず（`AGENTS.md` 禁止事項遵守）、各 `4000×4000` の 2D マップ上で実在の街路網・鉄道高架・濠橋・アーケード・斜向通り・地元ランドマークを完全個別設計
     - **新宿・歌舞伎町**: 靖国通り・ドンキ角（行列コーン）・一番街・東宝ビル（ゴジラヘッド）・トー横広場・さくら通り・ゴールデン街・四季の路・バッティングセンター前・大久保公園
     - **渋谷駅**: 宮益坂上スポーン→ヒカリエ→JR山手線高架ガード→X字斜め横断の5叉路スクランブル交差点・ハチ公像・QFRONT・円筒SHIBUYA 109分岐（道玄坂／百軒店・文化村通り）・センター街＆スペイン坂→PARCO・のんべい横丁・MIYASHITA PARK・モヤイ像
     - **東京駅**: 皇居外苑濠橋＆和田倉噴水公園→行幸通り（銀杏並木）・新丸／丸ビル・OAZO／KITTE→3棟丸の内赤レンガ駅舎（南北ドーム）＆新幹線軌道ガード→八重洲グランルーフ・ヤエチカ封鎖・ミッドタウン八重洲
     - **銀座**: 有楽町マリオン＆赤レンガ高架下／コリドー街→西銀座チャンスセンター行列・東急プラザ・ソニーパーク→四丁目交差点（和光時計塔・三越ライオン像・三愛円筒塔）→中央通りホコ天パラソル→あづま通り抜けGINZA SIX→歌舞伎座・築地場外市場口
     - **吉祥寺駅**: 北口ロータリー・はな子像・ハモニカ横丁・サトウ丸メンチ行列＆小ざさ・サンロード／ダイヤ街アーケード・コピス・レンガ館・中道通り・ヨドバシ裏・JR高架ガード・いせや総本店・七井橋・井の頭池・弁財天鳥居
     - **調布駅**: 鬼太郎ひろば・旧架線柱「てつみち」・トリエC/B/A館・PARCO・西友・調布百店街・旧甲州街道・天神通り妖怪像（ねずみ男／ねこ娘／一反木綿）・国道20号・布多天神社鳥居
     - **八王子駅**: サザンスカイタワー南口・JR貨物ヤード・マルベリーブリッジ・北口放射状斜向通り（西放射線ユーロード／桑並木通り／東放射線アイロード）・三崎町・京王八王子駅（約400m東離れ再現）
     - 全マップに `sanitizeMapSpawns` を適用し、スポーン・箱・ゾンビ・脱出候補の障害物重なりをゼロ化
  2. **新建築・ランドマーク描画＆実地形ミニマップ**（`src/render/MapRenderer.ts` / `src/ui/MinimapView.ts` / `src/game/RaidWorld.ts` / `src/ui/RaidHud.ts`）
     - `ObstacleKind` に `water`（弾貫通・移動不可）/ `rail_viaduct`（複線レール自動描画）/ `red_brick`（赤レンガ・ドーム）/ `cylinder_tower` / `shrine` を追加
     - `LandmarkKind` 8種（`statue` / `clock_tower` / `torii` / `parasol` / `queue_cones` / `catenary_arch` / `fountain` / `godzilla`）、斜向道路 `polyRoads`、斜めゼブラ横断歩道 `lineCrosswalks`、半透明アーケード屋根 `arcades` を実装
     - ミニマップが各駅の実道路・水辺・アーケード・斜向通り・高架・アーク色を反映し、駅ごとに一目で識別可能に
  3. **東京マップ選択UI改善（7解放チップ＆11ピン非重複）**（`src/scenes/BaseScene.ts` / `src/scenes/TokyoMapScene.ts` / `src/shared/areas.ts` / `src/styles/tokyo-map.css`）
     - 拠点 `PLAY` タブを `7 ZONES OPEN` 表示へ更新、クイック選択チップを7駅分へ拡張
     - 初期ズームを `11`（中心 `[35.678, 139.685]`）に変更し、広域ズーム時の非選択ピンをコンパクト表記化＋11方位オフセット＋選択ピン `z-index` 最前面化で全ラベルの重なりを解消
  4. **PWA キャッシュ更新**（`public/sw.js` → `eft-tokyo-v7`）

## 決まったこと
- 配信・技術構成: TypeScript + Vite + PixiJS v8（PWA対応）、Leaflet + キーレス OpenStreetMap（ダーク戦術フィルター）＋ オフライン高精度ベクター東京近郊マップフォールバック。将来 Cloudflare Workers / Durable Objects / D1、Capacitor Google Play (AAB)。
- テストプレイ公開先: GitHub Pages（`gh-pages` ブランチに `dist/`＋`.nojekyll` を直接 push、`scripts/deploy-pages.mjs` / `DEPLOY.md`）。
- 全体仕様正本を `docs/GDD.md` に集約。
- 100MB超の大容量素材は Git に入れず Google Drive 管理（`DRIVE-ARCHIVE.md`）。

## 未決定
- 残り6駅（渋谷・東京駅・銀座・吉祥寺・調布・八王子）の専用トップダウン背景画像の追加生成タイミング（現在は各駅固有ベクター建築・アーケード・斜向道路・ランドマークで差別化済み）。
- 残りロック中の4エリア（上野・秋葉原・市ヶ谷・豊洲）のタスク解放条件。
- Phase 3 Cloudflare Workers / DO のリージョン選定および WebSocket 同期ティックレート。

## 次の作業
1. （ユーザー確認）`https://mamyxmamy.github.io/escape-from-tokyo/` を開き、全7駅マップの違い（特に渋谷スクランブルX横断・東京駅皇居濠と赤レンガ・銀座4丁目とホコ天パラソル・吉祥寺サンロード＆井の頭池・調布てつみち・八王子ユーロード放射）とピン選択操作を確認（再読み込みで `eft-tokyo-v7` 反映）。
2. Phase 2: ドラクエ3風導入質問診断（出自パッシブ5種）、残り4エリア（上野・秋葉原・市ヶ谷・豊洲）のタスク解放ロジック。
3. Phase 3: Cloudflare Workers / Durable Objects / D1 マルチ対応、Phase 4: Capacitor AAB 化。

## 触ってはいけない範囲
- 秘密情報（`.env`, APIキー類）の追加・コミット。
- `docs/GDD.md` の全体確定仕様を無断で覆す変更（変更時はユーザー合意を取ること）。

## Geminiアプリ貼付用の現在地要約
```text
【ESCAPE FROM TOKYO 現在地要約】
・状態: 実地Googleマップ準拠・全7駅個別マップ(新宿/渋谷/東京/銀座/吉祥寺/調布/八王子)実装＆QA完了・待機中（直近更新: Antigravity）
・テストプレイURL: https://mamyxmamy.github.io/escape-from-tokyo/ （GitHub Pages / PWA sw v7 / npm run deploy:pages）
・今回完了した改修: 渋谷・東京・銀座追加(全7駅解放+4駅ロック)、実地街路・斜向通り(スクランブルX字/ユーロード放射)・濠橋・赤レンガ駅舎・アーケード・地元ランドマーク8種・新建築種5種を各マップ個別構築＆マップモジュール分割(maps/mapUtils・westTokyoMaps・centralTokyoMaps)、実地形反映ミニマップ、東京マップzoom11コンパクト11ピン非重複化、Ginza北西ゾーン判定修正、sw v7更新
・検証済み: tsc+vite build エラー0（812 modules）、ブラウザQA(1280x720)でBaseScene・GUNSMITHリロールUI・東京マップ11ピン非重複・6駅レイド(吉祥寺/渋谷/東京/銀座/調布/八王子)＆銀座HUDゾーン名・JSエラー0を確認
・未実装（Phase 2以降）: 残り6駅の専用背景WebP化、出自診断、残り4エリア解放、Cloudflare Workers/DO/D1マルチ通信、Capacitor AAB化
```
