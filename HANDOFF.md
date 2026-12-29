# HANDOFF.md — ESCAPE FROM TOKYO 引き継ぎ管理

- **現在の担当**: 待機中
- **触っている範囲**: なし（Phase 1 MVP 実装・GitHub Pages テストプレイ公開設定完了）
- **直近更新者**: Antigravity

---

## 今の状態
Phase 1 MVP の実装・ブラウザ実機相当 QA・修正・**GitHub Pages テストプレイ公開設定** が完了。
- `npm run build`（`tsc --noEmit && vite build`）エラーゼロ通過済み。
- ブラウザ検証にて全導線（タイトル → 東京近郊マップ選択 → 新宿・歌舞伎町レイド → `[DEV]` 検証メニュー／3択バフ／回収カウント／ダウン〜フルトン緊急射出／鑑定リザルト → マップ選択戻り）を確認し、JS例外0・`/favicon.ico` 404解消済み。
- テストプレイ公開 URL（GitHub Pages）: `https://mamyxmamy.github.io/escape-from-tokyo/`（更新コマンド: `npm run deploy:pages`）。

## 決まったこと
- 配信・技術構成: TypeScript + Vite + PixiJS v8（PWAクロスプレイ）、Leaflet + キーレス OpenStreetMap（ダーク戦術フィルター）＋ オフライン高精度ベクター東京近郊マップフォールバック。将来 Cloudflare Workers / Durable Objects / D1、Capacitor Google Play (AAB)。
- テストプレイ公開先: 他タイトル同様に GitHub Pages（`gh-pages` ブランチに `dist/`＋`.nojekyll` を直接 push、`scripts/deploy-pages.mjs` / `DEPLOY.md`）。
- 全体仕様正本を `docs/GDD.md` に集約。
- 画面導線: 荒廃した渋谷スクランブルスクエア（タイトル）→ 東京近郊Googleマップ風エリア選択（新宿のみ出撃可、他5箇所ロック）→ 新宿・歌舞伎町レイド（2800×2800px・暗闇レイキャストライト・ゾンビ5種・箱1発破壊・5色未鑑定オーラ・3択バフ・180s/90s回収・ダウン＆フルトン緊急射出）→ 簡易鑑定リザルト → 東京マップ選択へ戻る／再出撃。
- 100MB超の大容量素材は Git に入れず Google Drive 管理（`DRIVE-ARCHIVE.md`）。

## 未決定
- Phase 2 のドラクエ3風導入診断の設問数と詳細分岐ロジック。
- Phase 2 の拠点ショップ価格バランスおよび分解素材の種別数。
- タイトル背景の差し替え用イラスト（`public/assets/title_shibuya.webp`）の本制作タイミング。
- Phase 3 Cloudflare Workers / DO のリージョン選定および WebSocket 同期ティックレート。

## 次の作業
1. （ユーザー確認）スマホ実機で `https://mamyxmamy.github.io/escape-from-tokyo/` のマルチタッチ操作・視認性・バランスを確認。
2. Phase 2: ドラクエ3風導入質問診断（出自パッシブ5種）、拠点ショップ売買・分解・5枠ガンスミスUI、タスク達成による他5エリア解放ロジック。
3. Phase 3: Cloudflare Workers / Durable Objects（WebSocket最大3人同期・切断60秒残留＆即復帰）、Cloudflare D1（匿名ID＋引き継ぎコード・サーバー鑑定抽選）。
4. Phase 4: PWA manifest / Service Worker、非P2Wマネタイズ、深夜封鎖ハードモード、Capacitor AAB 化。

## 触ってはいけない範囲
- 秘密情報（`.env`, APIキー類）の追加・コミット。
- `docs/GDD.md` の全体確定仕様を無断で覆す変更（変更時はユーザー合意を取ること）。

## Geminiアプリ貼付用の現在地要約
```text
【ESCAPE FROM TOKYO 現在地要約】
・状態: Phase 1 MVP 完了・待機中（直近更新: Antigravity）
・テストプレイURL: https://mamyxmamy.github.io/escape-from-tokyo/ （GitHub Pages / npm run deploy:pages）
・正本ドキュメント: AGENTS.md / HANDOFF.md / DEPLOY.md / DRIVE-ARCHIVE.md / docs/GDD.md
・実装済み: 荒廃した渋谷スクランブルスクエアタイトル（title_shibuya.webp自動差替対応）→ 東京近郊Googleマップ風エリア選択（キーレスOSMダーク＋高精度ベクター図、新宿アクティブ＋5エリアロック）→ 新宿・歌舞伎町レイド（2800x2800・2Dレイキャスト暗闇ライト・赤レーザー・ゾンビ5種・箱1発破壊・5色未鑑定オーラ・20枠バッグ＋2枠安全ポケット＆紫以上自動格納・3択バフ7種・180s/90s回収・フルトン緊急射出・[DEV]メニュー）→ 鑑定リザルト
・検証済み: tsc+vite build エラー0、全導線ブラウザ動作確認済み（CARTO透かし撤廃、ピン重なり解消、フルトン見切れ修正、一括鑑定ボタン非表示化、favicon追加）
・未実装（Phase 2以降）: 出自診断、拠点ショップ/分解/5枠改造UI、タスク解放、Cloudflare Workers/DO/D1マルチ通信、Capacitor AAB化
```
