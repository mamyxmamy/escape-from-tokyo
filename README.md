# ESCAPE FROM TOKYO

実在の東京都内を舞台にした、1〜3人オンラインCo-op対応・真上視点2Dダーク硬派脱出ゾンビシューター。

## テストプレイ（GitHub Pages）
- **公開 URL**: https://mamyxmamy.github.io/escape-from-tokyo/
- 更新手順: `npm run deploy:pages`（詳細は [DEPLOY.md](./DEPLOY.md) を参照）

## 現在のフェーズ
**Phase 1 MVP** — リポジトリ基盤構築・渋谷タイトル画面・東京近郊Googleマップ風エリア選択・新宿歌舞伎町レイド・簡易鑑定リザルト／フルトン緊急射出・GitHub Pages テストプレイ公開設定完了。

## 主なドキュメント
- [AGENTS.md](./AGENTS.md) — 開発ルール・禁止事項・大容量素材管理・検収基準
- [HANDOFF.md](./HANDOFF.md) — 現在の担当状態・進捗・引き継ぎ要約
- [DEPLOY.md](./DEPLOY.md) — GitHub Pages テストプレイ公開・更新手順
- [DRIVE-ARCHIVE.md](./DRIVE-ARCHIVE.md) — 100MB超素材の Google Drive 管理台帳
- [docs/GDD.md](./docs/GDD.md) — Phase 1〜4 全体確定仕様（設計正本）

## 技術スタック
- TypeScript + Vite
- PixiJS v8（2D描画・ダーク照明・レイキャスト視界）
- Leaflet + OpenStreetMap（ダーク戦術フィルター）＋ オフライン高精度東京近郊ベクター地図フォールバック
- Web Audio API（プロシージャル効果音・環境音）
- Vanilla CSS（`16:9` オートスケール・スマホ横画面ファースト・マルチタッチ保護）

## ローカル開発・ビルド
```bash
npm install
npm run dev
npm run build         # 型チェック (tsc --noEmit) + Vite プロダクションビルド
npm run deploy:pages  # dist/ をビルドして gh-pages ブランチへ公開
```

## 操作方法
- **スマホ（タッチ）**: 左親指で移動スティック、右親指で照準＋フルオート射撃スティック、右下の `SUB` / `RELOAD` / `BAG` ボタン、右上ミニマップ下の `集合` / `ヘルプ` / `退却` ピン
- **PC（キーボード＋マウス）**: `WASD` / 矢印キー移動、マウス照準、左クリック / `Space` フルオート射撃、右クリック / `E` サブウェポン（グレネード）、`R` リロード、`B` / `Tab` バッグ開閉
- **検証メニュー**: 画面上端の `[DEV]` をタップすると、回収フェーズ即スキップ・3択バフ強制出現・高ティア箱スポーン・自キャラ即ダウン（フルトン射出検証）が可能
