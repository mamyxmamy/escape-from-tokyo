# HANDOFF.md — ESCAPE FROM TOKYO 引き継ぎ管理

- **現在の担当**: 待機中
- **触っている範囲**: なし（屋上アジト拠点メニュー・左右ぷにコン・右側大型ボタン・UI調整完了）
- **直近更新者**: Antigravity

---

## 今の状態
Phase 1 MVP ＋ 屋上アジト拠点メニュー（先行実装）・左右デュアルぷにコン・右側ボタン大型化・ビルド・ブラウザ QA・**GitHub Pages テストプレイ公開更新** が完了。
- **テストプレイ公開 URL（GitHub Pages）**: `https://mamyxmamy.github.io/escape-from-tokyo/`（更新コマンド: `npm run deploy:pages`）
- **今回反映した全改修**:
  1. **雑居ビル屋上・電波塔アジト拠点メニュー（`BaseScene.ts` / `base-menu.css` / `public/assets/base_rooftop.webp`）**
     - 生成した屋上アジト画像（1344×756 / 157KB 最適化 WebP）を背景に配置
     - 画面下部に大型 RPG 風ドックバー（`拠点トップ` / `武器改造` / `倉庫・ショップ` / `タスク・設備` / `出撃（マップ）`）
     - `Title → Base → TokyoMap → Raid → Result → Base` の導線へ変更（リザルト画面から拠点へ帰還し自動収納／KIAロスト反映、マップ画面からも `← 拠点メニュー` で戻れる）
  2. **永続プロフィール＆先行経済システム（`ProfileStore.ts` / `src/shared/gunsmith.ts`）**
     - `localStorage`（`eft_profile_v1`、Phase 3 で Cloudflare D1 移行予定）に通貨（`¥`）・素材（`⚙`）・倉庫・装備・設備・タスク進捗を保存
     - **5枠ガンスミス**（マズル / サイト / マガジン / タクティカルライト / サブウェポン）＋ フルトンベスト（0/2/3枠）の装着値が `RaidScene`（威力・弾速・装弾数・リロード・ライト・グレネード・安全ポケット枠）と `TokyoMapScene` ブリーフィングへ即時連動
     - 闇市ショップ売買・分解（KIAでロストしたフルトンベスト2枠/3枠の再購入対応）
     - 屋上設備強化（4種×Lv.4）・タスクボード（6件、受取可能ドット通知）
  3. **左右デュアルぷにコン＆右側HUDボタン大型化（`InputManager.ts` / `RaidHud.ts` / `hud.css` / `MinimapView.ts`）**
     - 左半分どこをスワイプしても移動、右半分（ボタン外）どこをスワイプしても照準＆フルオート射撃するフローティング弾性ぷにコン
     - `.punicon-layer`（`z-index: 5`）と `.hud-chrome-layer`（`z-index: 25`）を分離
     - 右側アクションボタン大型化：`GL SUB`（`96×96`）/ `RLD`（`86×86`）/ `BAG`（`86×86`）＋ バッジ `28×28`
     - ミニマップ枠とキャンバス・無線ピン行を **`196px` 正方形**でフラットに統一（無線ピン高さ `40px`）
     - レイド内アナウンスを下部中央へ移設し、初期スポーン時の `歌舞伎町一番街` 赤ネオン看板への被りを解消
     - 武器改造タブを `1280×720` に見切れゼロで収まるよう余白調整、拠点トーストをドックバー直上へ移動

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
1. （ユーザー確認）スマホ実機で `https://mamyxmamy.github.io/escape-from-tokyo/` を開き、屋上アジト背景・下部ドックバー・5枠ガンスミス・左右デュアルぷにコン・右側大型ボタン・PWA 追加を確認。
2. Phase 2: ドラクエ3風導入質問診断（出自パッシブ5種）、タスク達成による他5エリア解放ロジック、装備価格・ドロップ確率バランス調整。
3. Phase 3: Cloudflare Workers / Durable Objects（WebSocket最大3人同期・切断60秒残留＆即復帰）、Cloudflare D1（匿名ID＋引き継ぎコード・サーバー鑑定抽選）。
4. Phase 4: 非P2Wマネタイズ、深夜封鎖ハードモード、Capacitor AAB 化。

## 触ってはいけない範囲
- 秘密情報（`.env`, APIキー類）の追加・コミット。
- `docs/GDD.md` の全体確定仕様を無断で覆す変更（変更時はユーザー合意を取ること）。

## Geminiアプリ貼付用の現在地要約
```text
【ESCAPE FROM TOKYO 現在地要約】
・状態: Phase 1 MVP＋屋上アジト拠点メニュー先行実装・左右ぷにコン・右側大型ボタン更新完了・待機中（直近更新: Antigravity）
・テストプレイURL: https://mamyxmamy.github.io/escape-from-tokyo/ （GitHub Pages / PWA対応 / npm run deploy:pages）
・今回完了した改修: 雑居ビル屋上・電波塔アジト拠点メニュー(base_rooftop.webp + 5ボタン下部ドックバー)、Title→Base→TokyoMap→Raid→Result→Base導線、5枠ガンスミス＆フルトンベスト0/2/3枠のレイド即時反映、倉庫/闇市ショップ(売買・分解・ベスト再購入)/タスク6件/設備4種(Lv.4)、localStorage永続化(eft_profile_v1)、左右デュアルぷにコン＆右側大型ボタン(SUB 96px/RLD 86px/BAG 86px)、196px正方形ミニマップ＆高さ40px無線ピン、アナウンス下部中央移設、武器改造タブ1280×720見切れ解消＆下部トースト化
・検証済み: tsc+vite build エラー0、ブラウザQAで Title→Base→武器装着(威力26→30/弾速980→1117)→倉庫/ショップ→タスク/設備→マップ装備連動→レイドHUD/196pxミニマップ/下部アナウンス/無線ピン/バッグ開閉→KIAフルトン射出→拠点ベスト未装着警告＆ベスト再購入可を確認（注: サンドボックスブラウザの ::1 SSRF制限により localhost で base_rooftop.webp のみ 403、HTTP 200 OK & WebP正常確認済み・本番GitHub Pagesでは通常配信）
・未実装（Phase 2以降）: 出自診断、タスクによる他5エリア解放、Cloudflare Workers/DO/D1マルチ通信、Capacitor AAB化
```

