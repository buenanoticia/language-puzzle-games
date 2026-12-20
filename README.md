# Language Puzzle Games

『Baba Is You』にインスパイアされた、**言語を活かした脳トレパズル3部作**の企画・詳細仕様書およびプロトタイプ集です。

## ドキュメント（詳細仕様書）

- [共通コアエンジン＆Steam展開設計書](docs/shared_architecture_spec.md)
- [ゲームA 詳細仕様書：ONE LETTER WORLD（英語ワードラダー変身パズル）](docs/game_a_word_ladder_spec.md)
- [ゲームB 詳細仕様書：バラ漢字（日本語・漢字分解＆合体パズル）](docs/game_b_kanji_puzzle_spec.md)
- [ゲームC 詳細仕様書：UNSPOKEN RULES（未知記号言語解読パズル）](docs/game_c_glyph_logic_spec.md)

---

## プロトタイプ

### ゲームA：ONE LETTER WORLD (`game-a-one-letter-world/`)

1文字だけ変えてオブジェクトを物理的に変身させる、英語特化ワードラダーパズル（全10ステージ実装）。

#### 特徴
- **文字保存の法則**：手元の文字タイル（例：`B`）を `WALL` に当てると `BALL` に変身し、押し出された `W` が手元に残ります。
- **4つの言語変換アクション**：
  - 1文字置換（Shift）
  - 1文字スワップ床（Swap）
  - ハサミ床による1文字削除（Cut / Delete）
  - 増字タイルによる1文字挿入（Insert）
- **方眼ノート＆サインペン調アート＋レトロSE**：シリーズ共通の「紙とペンの世界」デザイン。ゆるい主人公「えんぴつ君」と3フレームの手描き風ワブルアニメーション。
- **3段階ヒント・無限 Undo / Reset・単語ミニ辞書**を搭載。

#### 起動方法

```bash
cd game-a-one-letter-world
npm install
npm run dev
```

ブラウザで表示される URL（通常 `http://localhost:5173`）を開いてプレイできます。

#### テスト実行（全10ステージ自動クリア検証）

```bash
cd game-a-one-letter-world
npm test
```

#### 基本操作
- **移動**：矢印キー / `WASD`
- **文字変身・拾う・置く・ギミック発動**：`Space` / `Enter`（画面ボタンや対象クリックも可）
- **1手戻す（Undo）**：`Z`
- **やり直す（Reset）**：`R`
- **ヒント表示**：`H`
