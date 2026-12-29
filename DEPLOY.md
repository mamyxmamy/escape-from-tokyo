# 『ESCAPE FROM TOKYO』デプロイ＆テストプレイ公開ガイド（DEPLOY.md）

他タイトル（`ranserinne` / `maou-onepan-rta` / `night-shift-warehouse` 等）と同様に、**GitHub Pages** を利用してスマホ・PCブラウザからローカルサーバー不要でテストプレイできます。

## 1. テストプレイ公開 URL
- **GitHub Pages**: https://mamyxmamy.github.io/escape-from-tokyo/
- 配信ブランチ: `gh-pages`（`dist/` ビルド成果物＋`.nojekyll`）
- `vite.config.ts` は `base: './'` を設定済みのため、サブパス `/escape-from-tokyo/` 配下でそのまま動作します。

## 2. テストプレイ版の更新手順（1コマンド）
```bash
npm run deploy:pages
```
上記コマンドを実行すると以下が自動で行われます。
1. `npm run build`（`tsc --noEmit && vite build`）
2. `dist/.nojekyll` の作成（Jekyll 除外）
3. `dist/` のみを一時ディレクトリ経由で `origin/gh-pages` ブランチへ force push

※ GitHub App トークンの制約を避けるため、`.github/workflows/*.yml` は置かずローカルビルド成果物を `gh-pages` に直接 push する方式を採用しています。

## 3. GitHub Pages 初回有効化（未有効時）
1. リポジトリの `Settings` → `Pages`
2. `Build and deployment` → `Source`: `Deploy from a branch`
3. `Branch`: `gh-pages` / `/ (root)` → `Save`

## 4. 将来の Phase 3 拡張メモ
Phase 3 では Cloudflare Workers / Durable Objects（WebSocket 最大3人同期・切断60秒残留＆即復帰）＋ Cloudflare D1（匿名ID＋引き継ぎコード・サーバー鑑定抽選）を追加予定です。フロントエンドは Cloudflare Pages または現在の GitHub Pages から接続可能です。
