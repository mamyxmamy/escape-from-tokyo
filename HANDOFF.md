# HANDOFF.md — ESCAPE FROM TOKYO 引き継ぎ管理

- **現在の担当**: 待機中
- **触っている範囲**: なし
- **直近更新者**: Antigravity

---

## 今の状態
Phase 1 MVP ＋ **ARC Raiders（Speranza）参照 AAA 拠点メニュー全面刷新**・安全ベスト着用 UI・暗闇 `0.72` 化・**37種バフ＆重複除外**・**右ぷにコンタップリロード（RLDボタン廃止）**・ブラウザ QA・**GitHub Pages テストプレイ公開更新** が完了。
- **テストプレイ公開 URL（GitHub Pages）**: `https://mamyxmamy.github.io/escape-from-tokyo/`（更新コマンド: `npm run deploy:pages`）
- **今回反映した全改修**:
  1. **ARC Raiders 風 AAA 拠点メニュー全面刷新（`BaseScene.ts` / `base-menu.css` / `BaseIcons.ts` / `BaseAtmosphere.ts` / `gunsmith.ts`）**
     - 絵文字ゼロ（全 CAD ベクター図面・SVG アイコン化）・SaaS風角丸カード撤廃・マットカーボンガンメタル `#121417`／ウォームボーン `#f2ede4`／バーミリオン `#ff541c` の硬派工業 UI
     - 上部 5 タブ（`PLAY` / `GUNSMITH` / `STASH` / `TRADERS` / `WORKSHOP`、`Q`/`E` 切替対応）＋ 下部テレメトリフッター＋斜めカット `GO TOPSIDE »` CTA（`1280×720` で全タブ縦見切れゼロ）
     - `BaseAtmosphere.ts` による屋上背景上の航空障害灯点滅・浮遊灰パーティクル・フォールバック建築シルエット
     - `GUNSMITH` の `01 MZL` ノードなど 12 文字アタッチメント名の 1 行収まり調整
     - `STASH` 6列グリッド＋カテゴリフィルタ＋ハードウェアインスペクター、`WORKSHOP` 2×2 ステーション（`STN-01`〜`STN-04`）
  2. **安全ベスト着用／未装着 UI（`RaidHud.ts` / `TokyoMapScene.ts` / `EntityRenderer.ts` / `BaseScene.ts`）**
     - レイド左上 `#hud-vest-status` で着用状態・安全ポケット保護数 `.vest-pip` ドットをリアルタイム表示（未装着時は赤パルス警告、タップでバッグ開閉）
     - プレイヤー本体スプライトにもベスト種別（未装着／2枠／3枠）を視覚反映
     - 東京マップ `.briefing-vest-pill` を 1 行表示へ調整（`🦺 着用中：フルトン緊急射出ベスト [2枠]`）、拠点 `PLAY`／`GUNSMITH` にも装着・未装着警報パネルを統合
  3. **暗闇の戦術強化（`LightingRenderer.ts` / `constants.ts`）**
     - 夜闇ベールを `0.50 → 0.72` へ暗くし、`PERSONAL_HALO_RADIUS` を `230 → 175` に調整してタクティカルライト照射コーンを際立たせた（暗視バフ時は `0.34`）
  4. **37種バフ拡張＆1回限定バフの重複除外（`src/shared/buffs.ts` / `BuffSystem.ts` / `RaidWorld.ts` / `ZombieSystem.ts` / `LootSystem.ts` / `PlayerController.ts`）**
     - 7種 → **37種**（重複可 18種 ＋ `1回限定` ユニーク 19種）へ拡張。取得済み `1回限定`・上限到達バフは次回以降の抽選プールから厳格除外
     - カード上に `1回限定` / `Lv.X/Y` / `重複OK` バッジを表示
     - 焼夷／氷結／跳弾／徹甲／マイクロ爆裂弾／クラスター手榴弾／緊急シールド／リロード衝撃波／シュリーカージャマー／サプレッサー等の全効果を実装
  5. **右ぷにコン タップリロード＆ `RLD` ボタン廃止（`InputManager.ts` / `RaidHud.ts` / `hud.css`）**
     - 単独 `RLD` ボタンを廃止し、右下ボタンを `BAG`（`90×90`）＋ `GL SUB`（`98×98`）に整理
     - 右ぷにコン（`#punicon-aim-rest`）の 2 行ラベル調整（`ドラッグ射撃` / `タップで↻リロード`）
     - 静止タップ中はガイドを非表示にせずドラッグ時（`> 8px`）のみフロート表示へ切替、`window` `pointerup`/`pointercancel` 統合・`aimTapMaxMs = 900`・ドラッグ直後を除外する `click` フォールバックにより、タップリロードとドラッグ射撃の双方を安定化
  6. **PWA キャッシュ更新（`public/sw.js`）**
     - `CACHE_NAME` を `'eft-tokyo-v5'` へ更新

## 決まったこと
- 配信・技術構成: TypeScript + Vite + PixiJS v8（PWA対応）、Leaflet + キーレス OpenStreetMap（ダーク戦術フィルター）＋ オフライン高精度ベクター東京近郊マップフォールバック。将来 Cloudflare Workers / Durable Objects / D1、Capacitor Google Play (AAB)。
- テストプレイ公開先: GitHub Pages（`gh-pages` ブランチに `dist/`＋`.nojekyll` を直接 push、`scripts/deploy-pages.mjs` / `DEPLOY.md`）。
- 全体仕様正本を `docs/GDD.md` に集約。
- 100MB超の大容量素材は Git に入れず Google Drive 管理（`DRIVE-ARCHIVE.md`）。

## 未決定
- Phase 2 のドラクエ3風導入診断の設問数と詳細分岐ロジック。
- タスク達成による他5エリアピン（渋谷・市ヶ谷・秋葉原・上野・豊洲）解放の具体条件とマップ作成順。
- Phase 3 Cloudflare Workers / DO のリージョン選定および WebSocket 同期ティックレート。

## 次の作業
1. （ユーザー確認）スマホ実機・PC で `https://mamyxmamy.github.io/escape-from-tokyo/` を開き、ARC Raiders 風拠点メニュー・安全ベスト UI・暗闇 `0.72`・37種バフ・右ぷにコンタップリロードを確認（前回開いていた場合は再読み込みで `eft-tokyo-v5` 反映）。
2. （必要に応じて）拠点以外の画面（タイトル／東京マップ／リザルト／レイドHUD）にも同じ AAA 工業デザイン言語を展開。
3. Phase 2: ドラクエ3風導入質問診断（出自パッシブ5種）、タスク達成による他5エリア解放ロジック、装備価格・ドロップ確率バランス調整。
4. Phase 3: Cloudflare Workers / Durable Objects（WebSocket最大3人同期・切断60秒残留＆即復帰）、Cloudflare D1（匿名ID＋引き継ぎコード・サーバー鑑定抽選）。
5. Phase 4: 非P2Wマネタイズ、深夜封鎖ハードモード、Capacitor AAB 化。

## 触ってはいけない範囲
- 秘密情報（`.env`, APIキー類）の追加・コミット。
- `docs/GDD.md` の全体確定仕様を無断で覆す変更（変更時はユーザー合意を取ること）。

## Geminiアプリ貼付用の現在地要約
```text
【ESCAPE FROM TOKYO 現在地要約】
・状態: Phase 1 MVP＋ARC Raiders風AAA拠点メニュー全面刷新・安全ベストUI・暗闇0.72化・37種バフ・右ぷにコンタップリロード完了・待機中（直近更新: Antigravity）
・テストプレイURL: https://mamyxmamy.github.io/escape-from-tokyo/ （GitHub Pages / PWA sw v5 / npm run deploy:pages）
・今回完了した改修: 絵文字ゼロ＆CAD図面化＆5タブ(PLAY/GUNSMITH/STASH/TRADERS/WORKSHOP)のARC Raiders風AAA拠点メニュー刷新(BaseScene/BaseIcons/BaseAtmosphere/base-menu.css)、安全ベスト着用/未装着UI(レイド左上#hud-vest-status保護ドット/東京マップ1行ピル/キャラ見た目/拠点警報)、夜闇0.72化＆ハロ縮小、バフ7→37種拡張(重複可18/1回限定19＆取得済み厳格除外)、RLDボタン廃止＆右ぷにコンタップリロード(静止タップでリロード・ドラッグで射撃)
・検証済み: tsc+vite build エラー0、ブラウザQAで全5タブ1280×720収まり・絵文字0・01 MZL 1行収まり・東京マップベスト1行収まり・レイド安全ベスト連動・6連続バフ抽選での1回限定除外・KIAロスト→再購入・タップリロード(click＆mouse.down/up両方でRELOAD→90補充)・ドラッグ射撃(90→88, リロード誤爆なし)を確認（JSエラー0）
・未実装（Phase 2以降）: タイトル/マップ/HUDのAAAデザイン統一展開、出自診断、タスクによる他5エリア解放、Cloudflare Workers/DO/D1マルチ通信、Capacitor AAB化
```
