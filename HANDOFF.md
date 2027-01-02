# HANDOFF.md — ESCAPE FROM TOKYO 引き継ぎ管理

- **現在の担当**: 待機中
- **触っている範囲**: なし
- **直近更新者**: Antigravity

---

## 今の状態
Phase 1 MVP ＋ **全7駅オープンワールド** ＋ **グラフィック徹底強化（A〜E）＆ AAAミリタリーCAD UI統一** ＋ **`escape_from_tokyo_update_pack.zip` 配置** ＋ **敵の飛びかかり攻撃（`docs/SPEC_enemy_lunge_attack.md`）** ＋ **最大4人Co-opマルチ部屋（`docs/SPEC_multiplayer_coop_rooms.md`）** ＋ **吉祥寺リアリズム Phase 1（`docs/SPEC_kichijoji_realism_phase1.md`）** ＋ **マップ選択・SWキャッシュ再検証修正（`eft-tokyo-v21`）** ＋ **吉祥寺通り抜け通路修正（`kichijoji_through_passages_fix` / `eft-tokyo-v22`）** 実装完了（`origin/main` push・GitHub Pages 反映済み）。
- **テストプレイ公開 URL（GitHub Pages）**: `https://mamyxmamy.github.io/escape-from-tokyo/`（更新コマンド: `npm run deploy:pages`）
- **今回反映した修正（`eft-tokyo-v22`：`kichijoji_through_passages_fix` 適用）**:
  - 添付ZIP `kichijoji_through_passages_fix_(1)-26b3av.zip` をリポジトリ直下で `unzip -o` 展開し、`src/game/maps/` 配下の5ファイルを上書き（`kichijojiCoords.ts` は差分なし・4ファイル更新）：
    - `src/game/maps/kichijoji/kichijojiBlocksNorth.ts`（`+492/-` ブロック整形・通り抜け調整）
    - `src/game/maps/kichijoji/kichijojiBlocksSouth.ts`（ブロック整形・通り抜け調整）
    - `src/game/maps/kichijoji/kichijojiInfra.ts`（道路セグメント2本・アトレ本館南口/中央連絡歩道/西友北口連絡歩道・JR公園口〜アトレ東館南口〜キラリナ京王連絡コンコース追加）
    - `src/game/maps/kichijojiMap.ts`（`seiyu_sunroad`/`seiyu`/`rengakan` 1Fインテリア半径・物資箱・ゾンビスポーン座標同期）
  - **SWキャッシュ更新**: `public/sw.js` の `CACHE_NAME` を `eft-tokyo-v21` → `eft-tokyo-v22` に更新。
  - **検証結果**: `npm run build`（`tsc --noEmit && vite build`）**エラー0**（`831 modules`, `10.92s`, `index-B49QsCo7.js` `1,218.17 kB`, `index-C45tgbQb.css` `87.26 kB`）。`.github/workflows/` 無変更・リポジトリ内に一時ZIP混入なし。
- **前回反映した修正（`eft-tokyo-v21`：マップ選択堅牢化＆キャッシュ即時反映）**:
  - **原因**: GitHub Pages の `cache-control: max-age=600` と旧 `public/sw.js` の素の `fetch(req)` により、リロード後も最大10分間旧 `eft-tokyo-v19`（`RoomLobbyPanel` の古い `selectedArea` クロージャバグ）の `index.html` が返され続けていた。
  - **SW・HTTPキャッシュ再検証（`public/sw.js`, `src/main.ts`）**: `CACHE_NAME` を `eft-tokyo-v21` に更新し、HTML/navigation/manifest は `cache: 'no-cache'` で常に ETag 再検証。`navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })`＋`reg.update()`＋`controllerchange`（既存コントローラ時1回のみ自動リロード）を追加。
  - **マップ選択UI堅牢化（`src/scenes/TokyoMapScene.ts`, `src/ui/RoomLobbyPanel.ts`, `src/styles/tokyo-map.css`, `src/scenes/TitleScene.ts`）**: `sessionStorage`（`eft_selected_area_id`）による解放済み駅選択保持、永続 `briefingContentEl`/`briefingFooterEl` 分離（`innerHTML` によるロビーDOM破棄防止）、`SOLO`/`全員で出撃`/`部屋を作成`/ゲスト待機に駅名（例: `吉祥寺駅へ出撃（SOLO）`）と `data-area-id` を明示＆選択変更時即時再描画、ロック時文言更新、縦持ちスマホ時のクイックチップ位置調整、`BUILD EFT-V21` 表示更新。
  - **検証結果**: `npm run build` **エラー0**（`831 modules`, `6.98s`, `index-DFrlL39A.js` `1,217.16 kB`, `index-C45tgbQb.css` `87.26 kB`）。`.github/workflows/`・`src/game/maps/kichijoji/` 無変更。
- **前回反映した作業（`docs/SPEC_kichijoji_realism_phase1.md` / `6258704`）**:
  - 新規3モジュール（`src/game/ShelterGeometry.ts`, `src/game/TrainPassSystem.ts`, `src/render/OverheadCanopyRenderer.ts`）＋航空写真屋上ブレンド（`GsiTileLayer.ts`/`MapRenderer.ts`/`Building25DRenderer.ts`/`RaidRenderer.ts`）＋雨粒マスク・環境雨音＆通過轟音（`AtmosphereRenderer.ts`/`SoundManager.ts`）＋`[DEV]` `電車通過テスト`/`屋上透過: ON/OFF`＆`TRAIN PASSING`バッジ実装完了。
- **前回反映した作業（`docs/SPEC_multiplayer_coop_rooms.md` 実装）**:
  - **共有プロトコル（`src/shared/coopTypes.ts`）**: DOM/PixiJS 非依存の純粋共有型・定数（最大4人、6桁コード、紛らわしい文字除外、`45s` ダウン、`25%` 這いずり、`31px / 3.0s` 蘇生、`HP 35% + 1.5s` 無敵、`3.0s` 個別脱出）、Thread 2 `attackState/stateTimer/targetPlayerId/lungeDir` 同期型。
  - **サーバー（`worker/src/index.ts`, `worker/wrangler.jsonc`, `worker/tsconfig.json`）**: Cloudflare Workers + SQLite Durable Object（`CoopRoomDO`、`compatibility_date: 2027-01-02`、Logs/Traces有効、認証情報ハードコードなし）。最大4人制限（5人目 `ROOM_FULL` 拒否）・BOTなし・ホスト自動引継ぎ・物資箱開封重複防止（`broken_crates` テーブル）・全員ダウン／離脱判定を実装。
  - **クライアント通信（`src/net/CoopTransport.ts`, `src/net/CoopClient.ts`）**: 外部SDKゼロ。`?ws=` または `VITE_COOP_WS_URL` 指定時は `WebSocketTransport`、未指定時は **サーバー不要の `BroadcastChannelTransport`（同一ブラウザ2〜4タブ完全同期）** へ自動切替。
  - **ロビー・招待URL動線（`src/ui/RoomLobbyPanel.ts`, `src/scenes/TokyoMapScene.ts`, `src/core/AppController.ts`, `src/styles/tokyo-map.css`）**: `SOLO出撃` / `部屋を作成`（6桁コード表示＋`招待URLをコピー` / `navigator.share`）/ `コードで参加` を実装。`?room=XXXXXX` で開くと自動で参加フローへ遷移。
  - **ゲームロジック（`src/game/{PlayerController,LootSystem,ZombieSystem,RaidWorld}.ts`, `src/scenes/RaidScene.ts`）**:
    - マルチ `DOWNED`（`45s` 出血・`25%` 這いずり移動・射撃/グレネード不可）＆近接蘇生（`31px` 以内 `3.0s` 維持 → `HP 35%` + 無敵 `1.5s`）。全員ダウン／離脱で部隊全滅。
    - 脱出フェーズ中、回収円 `3.0s` 滞在で他味方を待たずに **個別脱出成功**（ソロは従来通り即脱出）。脱出後／出血離脱後は生存味方を **観戦カメラ** で追従（`対象切替`＋`リザルト／ロビーへ戻る`）。
    - ホスト主導ゾンビ同期（`10Hz`＋`windup`/`lunge` 遷移時即時送信）とゲストダメージ反映、物資箱二重開封防止、`集合`/`ヘルプ`/`退却` クイックピン全員配信（発信者 `[P1..P4]` トースト＋方向マーカー）。
  - **描画・HUD（`src/render/{EntityRenderer,LightingRenderer}.ts`, `src/ui/{MinimapView,RaidHud}.ts`, `src/styles/hud.css`）**: リモート味方シルエット・識別カラー・HPバー・トレーサー・ライトホール・ミニマップ表示、暗闇上の `SOS / REVIVE` 赤方向マーカー＆通信ピン方向マーカー、動的4枠 `SQUAD` 表示（`SQUAD 2/4 // ROOM: XXXXXX`）、大きな `蘇生中...` リングゲージ、個別脱出バー、観戦操作バーを追加。
  - **ローカルでのマルチ接続テスト手順**:
    1. **サーバー不要（同一ブラウザ2〜4タブ）**: `npm run dev`（または `npm run preview`）を開き、`東京戦術マップ` → `部屋を作成` → 発行された6桁コードの `招待URLをコピー`（`?room=XXXXXX`）を **別タブ（最大4タブ）** で開く。5タブ目は `ROOM_FULL` で拒否され、BOTなしで `集合`/`ヘルプ`/`退却`・物資箱同期・敵飛びかかり同期・蘇生（`[DEV] 自キャラ即ダウン` で45秒ダウン確認可）・個別脱出・観戦を即検証可能。
    2. **別端末／スマホ間（WebSocket）**: `worker/` で `npx wrangler dev --ip 0.0.0.0 --port 8787` を起動し、アプリURLに `?ws=ws://<PCのLAN-IP>:8787` を付与して接続（またはデプロイ後に `VITE_COOP_WS_URL` へ設定）。
  - **検証結果**:
    - `npm run build`（`tsc --noEmit && vite build`）**エラー0**（`828 modules`, `12.34s`, `index-C5_b3XSE.js` `1,199.54 kB`, `index-BVrroGAH.css` `86.53 kB`）。
    - `esbuild` で `worker/src/index.ts` のバンドル検証通過（`14.5kb`）。`.github/workflows/`・マップ定義・秘密情報の混入なし。
    - Node 単体／疑似5タブ検証: 6桁コード生成、4人上限＋5人目拒否、物資箱重複開封防止（`crateBreaks: 1`）、`P2:rally` ピン配信、`windup` / `targetPlayerId: 'u2'` 同期、P1離脱時のホスト自動引継ぎ、`45s` ダウン・`43.75px/s`（`25%`）這いずり・`HP 35 / invuln 1.5s` 蘇生を確認済み。
- **前回反映した作業（`docs/SPEC_enemy_lunge_attack.md` 実装）**:
  - `src/shared/types.ts`: `ZombieAttackState`（`'chase' | 'windup' | 'lunge' | 'recover'`）および同期用 `ZombieAttackSyncState` を追加。
  - `src/game/PlayerController.ts`: `invulnTimer`（被弾／装甲ガード後 `0.45s` 無敵）、3ステップ障害物解決付き `applyKnockback()` を追加し、`applyDamage()` が `{ downed, shieldBlocked, ignoredInvuln }` を返すよう更新。
  - `src/game/ZombieSystem.ts`: `ZOMBIE_LUNGE_PROFILES`（5種別パラメータ）と `'chase' | 'windup' | 'lunge' | 'recover'` ステートマシンを実装。接触スリップダメージを廃止し、`lunge` 中の単発ヒット・`shrieker` 咆哮予備動作（`0.60s`）＋周囲 `22m (308px)` 興奮アグロ（`enrageSec: 5.0`）・`spawnLungeTestEnemies()`（`6m = 84px` 周囲に `walker`/`runner`/`riot` 出現）を追加。
  - `src/audio/SoundManager.ts`: 外部音源なしで `playLungeWindup(type)`・`playLungeSwipe()`・`playPlayerHitSlash()` を Web Audio API 合成で追加。
  - `src/game/RaidWorld.ts`: `SlashEffect`・`hitStopTimer`（`0.035s`）・`damageVignetteTimer`/`Angle`・`devSpawnLungeTest()` を追加し、`zEvents.lungeWindups`/`lungeStarts`/`playerHits` を処理（SFXスロットル、ノックバック、装甲ガード軽減ノックバック `0.45x`、画面揺れ、ヒットストップ、3本爪スラッシュ、無敵スキップ）。
  - `src/render/EntityRenderer.ts`: 既存 `Graphics` 再利用のまま、種別ごとの地面テレグラフ（`walker` 赤線・`runner` 長矢印・`riot`/`elite` 扇形・`shrieker` 咆哮円）、`windup` 点滅、`runner` 突進3連残像、`lungeAngle` 追従スワイプ、`recover` 硬直アウトラインを描画。
  - `src/render/LightingRenderer.ts`: 暗闇オーバーレイより上の `screenOptics`（再利用 `Graphics`＋GCゼロ配列）に、**画面中央360°警告リング**（半径 `88px`：`windup`/`lunge` は赤点滅楔、ライト外 `9m (126px)` 以内の接近 `runner`/`walker` は薄橙楔）、方向強調付き赤ビネットフラッシュ、**方向付き3本爪スラッシュ（`0.22s`）** を描画。
  - `src/ui/DevPanel.ts` / `src/ui/RaidHud.ts`: `[DEV]` メニューに `⚡ 敵突進テスト（walker/runner/riot）`（`#dev-lunge-test`）ボタンを追加・接続。
  - **検証結果**:
    - `npm run build`（`tsc --noEmit && vite build`）**エラー0**（`824 modules`, `10.95s`, `index-BFrDpYXR.js` `1,150.48 kB`）。`.github/` 変更なし・マップ定義ファイル無変更。
    - ロジック単体確認（`esbuild` + `node`）: `walker`/`runner`/`riot` の `84px` スポーン → `windup → lunge → recover` 全遷移＆`playerHits` 発火、`PlayerController` 無敵 `0.45s`（`ignoredInvuln: true`）・ノックバック `42px`、`shrieker` 咆哮による `walker` アグロ・興奮を確認。
    - ブラウザ目視確認注記: リモート検証ブラウザのサンドボックス環境で動的チャンク（`WebGLRenderer-*.js` 等）と `base_rooftop.webp` が `403` となり（`curl` では `200 OK`）、`#dev-lunge-test` ボタン表示＆クリック動作まで確認・Raidメインキャンバスのスクリーンショット目視は未完了（実機または通常ブラウザでの確認推奨）。
- **前回反映した作業（`escape_from_tokyo_update_pack.zip`）**:
  - ターミナルの `unzip` / `cp` で9ファイルをそのまま配置（`cmp -s` で完全一致確認済み・コード手動書き換え＆`.github/workflows/` 変更なし）：
    - `src/game/maps/kichijojiMap.ts`（21,477B）
    - `src/game/maps/kichijoji/kichijojiCoords.ts`（23,642B）
    - `src/game/maps/kichijoji/kichijojiInfra.ts`（39,477B）
    - `src/game/maps/kichijoji/kichijojiBlocksNorth.ts`（148,189B）
    - `src/game/maps/kichijoji/kichijojiBlocksSouth.ts`（101,245B）
    - `tools/compile_osm_plateau_map.py`（12,502B・新規）
    - `docs/SPEC_enemy_lunge_attack.md`（6,804B・新規）
    - `docs/SPEC_multiplayer_coop_rooms.md`（7,186B・新規）
    - `docs/SPEC_kichijoji_realism_phase1.md`（7,426B・新規）
  - **検証・清掃**: `npm run build`（`tsc --noEmit && vite build`）**エラー0**（`824 modules`, `12.10s`, `index-*.js` `1,137.90 kB`）。一時展開先 `/tmp/eft_update_pack_apply` を削除済み。`git status` に `.env*`・`.dev.vars`・キャッシュ・`.zip`・`.github/` 変更の混入なし。
- **前回反映した作業**:
  - ユーザー提供の添付5ファイルを一字一句変更せず上書き反映（`cmp -s` で完全一致確認済み）：
    - `src/game/maps/kichijoji/kichijojiCoords.ts`（772行）
    - `src/game/maps/kichijoji/kichijojiInfra.ts`（472行）
    - `src/game/maps/kichijoji/kichijojiBlocksNorth.ts`（597行）
    - `src/game/maps/kichijoji/kichijojiBlocksSouth.ts`（455行）
    - `src/game/maps/kichijojiMap.ts`（504行）
  - **禁止事項遵守**: 座標の再調整・他コードファイルの変更・リモート push・デプロイは一切実施せず。
  - **検証結果**: `npm run build`（`tsc --noEmit && vite build`）エラー0（`824 modules`、`9.95s`）。
- **前回反映した改修（`eft-tokyo-v18`）**:
  - **全体軸・道路・高架・池を国土地理院ズーム18航空写真へ完全再整合**（`kichijojiCoords.ts` / `kichijojiInfra.ts` / `kichijojiBlocksNorth.ts` / `kichijojiBlocksSouth.ts`）:
    - JR中央線 `THETA_JR = atan2(0.016, 1)`（`+0.92°`・ほぼ水平）、`平和通り`（アトレ北〜ハモニカ/ロータリー南）へ補正。
    - 商業グリッド・サンロード・大通り・公園通り・武蔵通りを実測勾配 `0.377`（`-20.66°`）へ統一し、**`京王井の頭線高架` をカーブポリライン化**。
    - **`井の頭池`・`七井橋`（`-256,-356 → -196,-328`）・`弁天島`・`ボート場桟橋`・`弁天橋`・`狛江橋`・`ひょうたん橋`** を航空写真の実際の池・橋の真上へ移動（旧コードの南50〜70mズレを解消）。
  - **`小ざさ` & `吉祥寺さとう` の誤配置を実STV＋Googleマップピンで完全是正**:
    - ユーザーご指摘どおり **`ダイヤ街チェリーナード` 南側・吉祥寺本町 `1-1-8`（ハモニカ横丁北西角・北向き）** へ配置（`さとう`: `35.703975, 139.579041` 西、`小ざさ`: `35.7039775, 139.5791044` すぐ東）。`レンガ館` 側の誤看板を撤去。
  - **航空写真・道路・床パネル色の視認性修正**（`MapRenderer.ts` / `kichijojiMap.ts`）:
    - `geoOverlay` 有効時に `polyRoads` / `roads` / `plazas` / `sidewalks` が不透明（`alpha: 1`）で航空写真を完全に覆っていた不具合を解消（半透明化 `0.28〜0.46`・`asphaltTiling` `0.06`・`geoOverlay.alpha: 0.74` / `tint: 0xb8c8dc`）。
    - ロータリーのバスベイを東西ループに沿う水平配置へ修正、`サンロード商店街` ネオンアーチを横断歩道の北（`n=96`）へ移動。
  - **自動検証**: `tsc --noEmit`・`npm run build` エラー0（`824 modules`）、非凸ポリゴン `0`、BFS到達 `84.3%`（箱 `83/83`・ゾンビ `90/90`・脱出 `14/14`・1F室内 `13/13`）。
  - **GSI重畳検証PNG**: `kichijoji_v18_gsi_full.png` / `kichijoji_v18_gsi_core.png` / `kichijoji_v18_gsi_park.png`
- **前回反映した改修（`eft-tokyo-v17`）**:
  - **直接ブラウザSTV監査（Wave 1 & 2）完了**: `maps.gsi.go.jp` / `www.google.com`（ログイン壁・CAPTCHAなし）で **サンロード・ダイヤ街・V字分岐・ハモニカ横丁・公園通り・南口/丸井・井の頭公園** を直接巡回して差分を特定。
  - `src/game/maps/kichijoji/kichijojiBlocksNorth.ts`:
    - **サンロード東西完全補正**: 西側に `サンドラッグ` → `マクドナルド` → `シュープラザ/ダイソー2F/魚べい3F/メガネスーパー`（`ダイヤ街 East` 非干渉へ調整）→（元町通り）→ **新設西側3棟（`OSドラッグ`/`サンドラッグ2号` → `洋服の青山`/`アパマン` → `ココカラファイン`/`ねぎし2F`）**。東側を `卑弥呼(1F)/まち案内所/シェーキーズ/三菱UFJ` → `靴のダイワ/Lattice/松屋/エクセルシオール` → **`外口書店/楽天モバイル/マツモトキヨシ`** → **`BOOKSルーエ/AOKI`** → `Re.Ra.Ku/太平太郎美容室` → `リンデ/ABC-MART` → `ROUND1` へ再配列。
    - **`春木屋 吉祥寺店`** をサンロード東から実WGS84位置（大正通り・東急北西 `-204, 292`）へ移設。
    - **重複解消**: `みずほ銀行吉祥寺支店` の2重定義を削除（`昭和通り×公園通り` 南西角1棟に統一）。
    - **`公社第三ビル`（旧ダイヤ南東ビル）**: `立ち寿司横丁` / `Menicon` / `P.S.FA` を南面へ実景配置。
    - **`吉祥寺さとう` / `小ざさ`**: 中央ドーム **北西角（`レンガ館` 角）** へ看板配置・`丸メンチ行列` 同期。
    - **ハモニカ横丁**: `天音`/`富士そば`（平和通り北側歩道・中央通り東）・`ポヨ`（仲見世西角）・`ハモキチ`・`みんみん`/`片口`・`ミュンヘン`・`ささの葉` を実向きへ補正。
  - `src/game/maps/kichijoji/kichijojiBlocksSouth.ts` / `kichijojiInfra.ts`:
    - **`野外ステージ`** を北岸実座標 `(-94, -356)` へ、**`ペパカフェ・フォレスト`** を南岸実座標 `(-254, -464)` へ移設（園路・樹林除外同期）。
    - **`三井吉祥寺ビル`（`SUIT SQUARE`）** を丸井横断歩道西側に反映、`ダイヤ街` アーケード屋根を実景準拠の乳白色・薄青ガラス調（`0xcbd5e1`/`0xf8fafc`）へ更新、平和通り横断歩道（ロータリー西端 `P.S.FA` 前）を追加。
  - **自動検証**: `npx tsc --noEmit`・`npm run build` エラー0（`824 modules`）、障害物 `339`（非凸 `0`）、到達セル `78.0%`、箱 `83/83`・ゾンビ `90/90`・脱出 `14/14`・1F室内 `13/13`。
  - **次回の大改修候補（v18）**: `THETA_JR`（現行 `-7.1°` → 実地図 約 `+1.5°〜+2°` 東上がり）と `平和通り` ルート（アトレ北側〜ハモニカ南側）の全体軸アライメント刷新により、国土地理院航空写真タイルとの完全重畳を実現予定。
- **前回反映した改修（`eft-tokyo-v16`）**:
  - `src/game/maps/kichijoji/kichijojiCoords.ts`: `sunroadE(n) = 6.0 + 0.285 * (n - 70)`（傾き `15.9°`、実延長308.77mに一致）、`honchoShindoE(n) = 48.0 + 0.26 * (n - 70)` へ修正。旧コードの入口+18m東ズレ＆角度過少を解消。
  - `src/game/maps/kichijoji/kichijojiBlocksNorth.ts`: ストリートビュー＋実座標に準拠し、左→右 **`ダイヤ南東ビル`｜`ダイヤ街入口`（T字接続へ整寸）｜`サンドラッグ・マック`（本町1-9-12）｜`サンロード入口`｜`トクタケ・三菱UFJビル`（ホームメイト/アパマン・シェーキーズB1・三菱UFJ銀行 本町1-15-1/2）** に再構成。`シュープラザビル`（本町1-9-10）を西側前方、`月窓寺`（`+58.3, +331.9`）・`ラウンドワン`（`+99.8, +357.5`）・`みずほ銀行吉祥寺支店`（西側 `本町2-2-13`）・`三菱UFJ信託銀行ビル`（東側 `本町1-17-3`）を実位置へ修正。`西友` 看板位置同期＆`大通り本町中ビル` 東側調整済み。
  - `src/game/maps/kichijoji/kichijojiInfra.ts` / `kichijojiMap.ts`: V字分岐石畳エプロン・横断歩道（#15・#29〜30）・ネオンアーチを実 `sunroadE` 軸へ追従。
  - **自動検証**: 障害物 `336`（非凸 `0`）、到達セル `78.1%`、箱 `83/83`・ゾンビ `90/90`・脱出 `14/14`・1F室内 `13/13`。
  - **ブラウザSTV確認の注記**: `maps.gsi.go.jp` 検証サブエージェント（`85dfdd48...`）はブラウザアクセス承認待ち（`waiting_for_input`）のため、今回はユーザー提供STV＋ゼンリン/NAVITIME/MapFan実測座標で監査・再構成を実施。
- **前回反映した改修（`eft-tokyo-v15`）**:
  - ユーザー提供のGoogleストリートビュー＋地図（平和通りロータリー北西角・北向き視点）に合わせ、`三菱UFJビル`｜**`ダイヤ街入口`（クリーム色アーケード）**｜**`サンドラッグ・マック`（楔形角ビル）**｜**`サンロード入口`**｜**`ホームメイト・アパマン`（東角）** の左右並びとV字分岐石畳エプロンを再現。`シュープラザビル` はダイヤ街East北の西側前方へ維持。
- **前回反映した改修（`eft-tokyo-v14`）**:
  - `src/game/maps/kichijoji/kichijojiBlocksNorth.ts`: 東側 `srBuildings` に誤配置していた `シュープラザビル`・`マクドナルド` を撤去し、実住所（`本町1-9-12` マック/サンドラッグ、`本町1-9-10` シュープラザビル＝旧ファミリープラザ、`本町1-14-2` マツモトキヨシ、`本町1-15-4` 松屋）と Wikipedia 南→北順へ修正。
- **前回反映した改修（`eft-tokyo-v13`）**:
  - **国土地理院（GSI）航空写真ハイブリッド下敷き（`src/render/GsiTileLayer.ts`・`GeoOverlayConfig`）**: JR吉祥寺駅 WGS84 アンカーと `1m = 14.0px` に厳密整合したズーム18（約0.48m/px）タイルをカメラ視界分のみ遅延ロード（透過 `0.42`・戦術ブルーティント `0x7b8ea8`、出典：`国土地理院（地理院タイル）`、オフライン時は自動でプロシージャル描画にフォールバック）。
  - **プロシージャル背景リアリティ強化（`src/render/MapRenderer.ts`）**: `geoOverlay` 有効時はゾーンティントを薄めて航空写真を活かし、公園は多層樹冠＋オフセット影へ強化、池（井の頭池・弁天池）は石積み護岸・浅瀬エッジ・視界内アニメーション波紋を追加。
  - **吉祥寺コア 実縮尺調整＆高密度街区インフィル（`kichijojiBlocksNorth.ts`・`kichijojiBlocksSouth.ts`）**: `西友吉祥寺店`（幅 `34→38m`）・`吉祥寺PARCO`（`34×36→36×40m`）を実航空写真サイズに近づけ、空白が目立っていた中道西・本町二丁目・東町一丁目・北町一丁目・御殿山一丁目・南町一丁目・南町二丁目（京王線東側）に道路／高架非干渉の中小ビル **21棟** を追加。
  - **自動検証**: `npx tsc --noEmit` エラー0、障害物 `333` 個（非凸 `0`）、到達可能セル `77.9%`、箱 `83/83`・ゾンビ `90/90`・脱出 `14/14`・1F室内 `13/13` すべて到達可能。
- **前回反映した改修（`eft-tokyo-v12`）**:
  1. **エンジン・描画拡張（既存6マップ後方互換）**
     - `src/game/KabukichoMap.ts` / `src/render/MapRenderer.ts` / `src/ui/MinimapView.ts`:
       - `InteriorZoneShape`・`PlazaShape` の **角度付きポリゴン対応**（回転タイル床・自動ドアポリゴン・斜め木橋描画）
       - `LineCrosswalkShape` の **対称中央揃え＆両端黄色点字ブロック（`tactile`）対応**
       - 新規 `StorefrontSignShape`（`建物 ≠ テナント` の1F軒先看板・オーニング描画）
       - 新規 `OverheadTrackCanopyShape`（地上移動を塞がない **連続JR複々線・京王複線高架キャノピー** ＆枕木・レール描画）
  2. **吉祥寺コア WGS84実座標完全再現（`src/game/maps/kichijoji/` 4分割＋`kichijojiMap.ts`）**
     - 原点＝JR吉祥寺駅南北自由通路（`35.703085°N, 139.579775°E`）、**無歪み `10640×16800px`（`760m × 1200m`、`1m = 14.0px`）**
     - **34/34 ゼンリン実座標アンカー `<= 18m`（平均誤差 `3.62m`・最大 `15.30m`）**:
       - 北＝**武蔵野八幡宮**（五日市街道北・サンロード北口東寄り／安養寺隣接）・四軒寺（月窓寺・光専寺・蓮乗寺）
       - 西＝**吉祥寺通り〜自然文化園正門**・東急百貨店・エクセルホテル東急・ユニクロ（中道通り分岐）・PARCO・いせや総本店
       - 東＝**ヨドバシ吉祥寺**・西友（本町新道でサンロードと分離）・オデヲン・LABI・末広通り・京王高架（キラリナ3F接続）
       - 南＝**井の頭恩賜公園公式図準拠**（北西→南東へ斜行する井の頭池〜ひょうたん橋・細身 `7.5m` 七井橋・橋西に水生物園＆弁天島［弁天橋・狛江橋・お茶の水橋］・橋東北岸にボート場桟橋＆野外ステージ＆パーク売店・池一周曲線園路・スワンボート10隻）
     - **1ビル＝1外形＋1F軒先看板**: シュープラザビル・エビス会館（サンドラッグ/マツキヨ/天狗）・ルーエ／マック・ロア・菅井・もみじ・さとう／小ざさ・コスモ・いなりやビル（ロフト/無印）・西友（ドンキ2F/無印3F）・ハモニカ横丁長屋棟12区画（**東→西5小路**: `仲見世・中央・朝日・のれん・祥和会`）
     - **突入可能1F大型施設 全13棟**（アトレ本館／東館・キラリナ・LABI・丸井・PARCO・レンガ館［公園通り東］・東急・コピスA/B・いなりや［ロフト］・西友・ヨドバシ）・**34箇所の角度＆点字ブロック付き横断歩道**
  3. **独立監査役 `kichijoji-14px-auditor` 再監査 `PASS`**
     - 初回 `91.5/100 FAIL`（中道通り東棟×吉祥寺通り、南町二丁目住宅×京王高架、東町一丁目B×大通り、ハモニカ屋根ラベル混雑、公園通り南フック）→ 全件修正 → **再監査 `98.5/100 PASS`（重大0・BFS 100%：`83/83`箱・`90/90`ゾンビ・`14/14`脱出・`13/13` 1F内部・非凸 `0`）**
  4. **検証ツール・PWA・設計書同期**
     - `scratch/render_and_check_map.py` に WGS84 34地点自動誤差計測＆新レイヤー描画を追加
     - `public/sw.js` → `eft-tokyo-v12`、`docs/GDD.md` 更新

## 決まったこと
- 配信・技術構成: TypeScript + Vite + PixiJS v8（PWA対応）、Leaflet + キーレス OpenStreetMap（ダーク戦術フィルター）＋ オフライン高精度ベクター東京近郊マップフォールバック。将来 Cloudflare Workers / Durable Objects / D1、Capacitor Google Play (AAB)。
- テストプレイ公開先: GitHub Pages（`gh-pages` ブランチに `dist/`＋`.nojekyll` を直接 push、`scripts/deploy-pages.mjs` / `DEPLOY.md`）。
- 新規／改修マップは **AI背景壁紙を使わず、WGS84実座標ベクターGIS＋独立監査PASS（≥93/100）・BFS 100%** を基準に順次高精度化する。
- 全体仕様正本を `docs/GDD.md` に集約。100MB超の大容量素材は Git に入れず Google Drive 管理（`DRIVE-ARCHIVE.md`）。

## 未決定
- 残りロック中の4エリア（上野・秋葉原・市ヶ谷・豊洲）のタスク解放条件。
- Phase 3 Cloudflare Workers / DO のリージョン選定および WebSocket 同期ティックレート。

## 次の作業
1. （ユーザー確認）`https://mamyxmamy.github.io/escape-from-tokyo/` を再読み込み（`eft-tokyo-v12`）し、`吉祥寺駅`（WGS84実位置・角度＆点字ブロック横断歩道・連続JR/京王高架・1ビル統合＋軒先看板・ハモニカ東→西5小路・井の頭池公式配置・縦長 `全域 GIS` ミニマップ）を体験確認。
2. （軽微改善候補・非ブロッカー）実機QAで気づいた点：キーボード `M` キーによるミニマップ切替反応確認（クリック切替は動作OK）、北口ロータリーのバス配置視認性確認、他6駅（渋谷・新宿・東京・銀座・調布・八王子）の順次 WGS84 GIS 化・監査。
3. Phase 2: ドラクエ3風導入質問診断（出自パッシブ5種）、残り4エリア解放。Phase 3: Cloudflare Workers / DO / D1、Phase 4: Capacitor AAB 化。

## 触ってはいけない範囲
- 秘密情報（`.env`, APIキー類）の追加・コミット。
- `docs/GDD.md` の全体確定仕様を無断で覆す変更（変更時はユーザー合意を取ること）。

## Geminiアプリ貼付用の現在地要約
```text
【ESCAPE FROM TOKYO 現在地要約】
・状態: 吉祥寺通り抜け通路修正（kichijoji_through_passages_fix / eft-tokyo-v22）適用完了・待機中（直近更新: Antigravity）
・今回の対応: 添付ZIP（kichijoji_through_passages_fix_(1)-26b3av.zip）をリポジトリ直下で unzip -o 展開し src/game/maps/ 配下5ファイルを上書き（kichijojiCoords.ts は差分なし・kichijojiBlocksNorth/South.ts・kichijojiInfra.ts・kichijojiMap.ts 更新）、public/sw.js の CACHE_NAME を eft-tokyo-v22 に更新
・検証済み: npm run build エラー0（831 modules, 10.92s, index-B49QsCo7.js 1,218.17 kB, index-C45tgbQb.css 87.26 kB）。.github/workflows/ 無変更・一時ZIP混入なし
・公開URL: https://mamyxmamy.github.io/escape-from-tokyo/?v=22 （キャッシュ回避URL）
```
