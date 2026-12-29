# HANDOFF.md — ESCAPE FROM TOKYO 引き継ぎ管理

- **現在の担当**: 待機中
- **触っている範囲**: なし（Phase 1 MVP 改善アップデート・GitHub Pages 再デプロイ完了）
- **直近更新者**: Antigravity

---

## 今の状態
Phase 1 MVP の全フィードバック反映・ビルド・ブラウザ実機相当 QA・**GitHub Pages テストプレイ公開更新** が完了。
- **テストプレイ公開 URL（GitHub Pages）**: `https://mamyxmamy.github.io/escape-from-tokyo/`（更新コマンド: `npm run deploy:pages`）
- **今回反映した全改修**:
  1. **端末アスペクト比完全フィット＆全画面最大化**（`ViewportManager.ts`・`100dvw × 100dvh` 黒帯なし・タイトル/マップ/レイド各画面に `[⛶ 全画面]` ボタン・縦持ち時のブリーフィング下部ドック対応）
  2. **PWA 化＆URLアクセス時の推奨表示**（`public/manifest.webmanifest`, `public/sw.js`, `public/icons/*`, `PwaInstallPrompt.ts` — 初回URLオープン時に自動表示、Android/PC ネイティブインストールボタン＆iOS Safari手順案内、タイトル上端から再表示可）
  3. **生成した「荒廃した渋谷スクランブルスクエア」タイトル画像を埋め込み**（`public/assets/title_shibuya.webp`・1344×756 / 156KB 最適化 WebP）
  4. **5秒カウントダウン＆ゲーム時間停止付き中央アップグレードモーダル**（`BuffSystem.ts` / `RaidWorld.ts` / `BuffSelectBar.ts` — 選択中はタイマー・敵・弾丸・プレイヤーが完全停止、残り5.0秒バー表示、時間切れ時は自動選択、`[1]/[2]/[3]` キー対応）
  5. **歌舞伎町マップ拡張（`4000×4000px`）・通路拡張・実寸スケール化**（`PLAYER_RADIUS=12`・街路とゴールデン街路地幅 `165〜195px`・街灯26基・箱サイズ24/28px）
  6. **通常弾薬増量**（`MAGAZINE_SIZE: 35 → 90`・リロード `1.35s`・拡張マガジン系名称も更新）
  7. **視認性改善（明るさ調整）**（環境暗闇 `0.90 → 0.50`・ライト射程 `660`/半角 `0.68`/周囲ハロー `230`・街灯ライトプール・路面/壁コントラスト強化）
  8. **ゲームスピード調整**（`PLAYER_BASE_SPEED: 245 → 175`・ゾンビ速度/攻撃間隔/ラッシュ間隔をスマホ操作向けに緩和）

## 決まったこと
- 配信・技術構成: TypeScript + Vite + PixiJS v8（PWA対応）、Leaflet + キーレス OpenStreetMap（ダーク戦術フィルター）＋ オフライン高精度ベクター東京近郊マップフォールバック。将来 Cloudflare Workers / Durable Objects / D1、Capacitor Google Play (AAB)。
- テストプレイ公開先: GitHub Pages（`gh-pages` ブランチに `dist/`＋`.nojekyll` を直接 push、`scripts/deploy-pages.mjs` / `DEPLOY.md`）。
- 全体仕様正本を `docs/GDD.md` に集約。
- 100MB超の大容量素材は Git に入れず Google Drive 管理（`DRIVE-ARCHIVE.md`）。

## 未決定
- Phase 2 のドラクエ3風導入診断の設問数と詳細分岐ロジック。
- Phase 2 の拠点ショップ価格バランスおよび分解素材の種別数。
- Phase 3 Cloudflare Workers / DO のリージョン選定および WebSocket 同期ティックレート。

## 次の作業
1. （ユーザー確認）スマホ実機で `https://mamyxmamy.github.io/escape-from-tokyo/` を開き、PWA 追加・全画面表示・マルチタッチ操作・明るさ・ゲームスピード感を確認。
2. Phase 2: ドラクエ3風導入質問診断（出自パッシブ5種）、拠点ショップ売買・分解・5枠ガンスミスUI、タスク達成による他5エリア解放ロジック。
3. Phase 3: Cloudflare Workers / Durable Objects（WebSocket最大3人同期・切断60秒残留＆即復帰）、Cloudflare D1（匿名ID＋引き継ぎコード・サーバー鑑定抽選）。
4. Phase 4: 非P2Wマネタイズ、深夜封鎖ハードモード、Capacitor AAB 化。

## 触ってはいけない範囲
- 秘密情報（`.env`, APIキー類）の追加・コミット。
- `docs/GDD.md` の全体確定仕様を無断で覆す変更（変更時はユーザー合意を取ること）。

## Geminiアプリ貼付用の現在地要約
```text
【ESCAPE FROM TOKYO 現在地要約】
・状態: Phase 1 MVP 改善アップデート完了・待機中（直近更新: Antigravity）
・テストプレイURL: https://mamyxmamy.github.io/escape-from-tokyo/ （GitHub Pages / PWA対応 / npm run deploy:pages）
・今回完了した改修: 端末別完全最大化（黒帯ゼロ＋全画面ボタン）、PWAマニフェスト/SW/アイコン＋URL起動時PWA推奨カード、生成した荒廃渋谷スクランブルスクエア画像(title_shibuya.webp)、5秒停止付き中央3択アップグレードモーダル、歌舞伎町4000×4000拡張＆通路拡大＆実寸スケール(r=12)、通常弾90発化、全体明度UP＆街灯追加、ゲームスピード緩和
・検証済み: tsc+vite build エラー0、PC(1280×712)＋スマホ横(844×390)黒帯ゼロ、渋谷画像ロード、PWAカード表示/閉じる、90発表示、5秒時間停止＆自動選択復帰を確認
・未実装（Phase 2以降）: 出自診断、拠点ショップ/分解/5枠改造UI、タスク解放、Cloudflare Workers/DO/D1マルチ通信、Capacitor AAB化
```
