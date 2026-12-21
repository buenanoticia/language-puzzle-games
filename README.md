# Language Puzzle Games

**「紙とペンの世界」**を共通ブランドとした、言語を活かした脳トレパズル3部作の詳細仕様書およびプレイアブル・プロトタイプ集です。

🌐 **今すぐブラウザ・スマホで遊ぶ（GitHub Pages）**
- **3部作ポータル**: https://buenanoticia.github.io/language-puzzle-games/
- **バラ漢字（全99問＋エディタ＆自動ソルバー）**: https://buenanoticia.github.io/language-puzzle-games/game-b/
- **ONE LETTER WORLD（全99問・英語ワードラダー）**: https://buenanoticia.github.io/language-puzzle-games/game-a/
- **UNSPOKEN RULES（未知記号解読）**: https://buenanoticia.github.io/language-puzzle-games/game-c/

## ドキュメント（詳細仕様書）

- [共通コアエンジン＆Steam展開設計書](docs/shared_architecture_spec.md)
- [ゲームA 詳細仕様書：ONE LETTER WORLD（英語ワードラダー変身パズル）](docs/game_a_word_ladder_spec.md)
- [ゲームB 詳細仕様書：バラ漢字（日本語・漢字分解＆合体パズル）](docs/game_b_kanji_puzzle_spec.md)
- [ゲームC 詳細仕様書：UNSPOKEN RULES（未知記号言語解読パズル）](docs/game_c_glyph_logic_spec.md)

---

## プロトタイプ一覧（全3作・自動クリア検証テスト付き）

### 1. ゲームA：ONE LETTER WORLD (`game-a-one-letter-world/`)
* **テーマ**：英語特化・1文字変換ワードラダー脳トレ（**全10章・全99ステージ収録**）
* **デザイン**：方眼ノート＆サインペン＋ゆるい主人公「えんぴつ君」
* **特徴**：
  * **全10章・99問（第1問〜第99問）完全収録**：最終章（第91〜99問）は `FLAG` が存在せず `COAT→COAL→GOAL` や `STAIR→STAR` で自らゴールを創り出す！全99問をBFS自動ソルバーで100%クリア検証済み。
  * 全51種の英単語ギミック（壁・鐘・天気・動物・鍵と火薬樽・スワップ床・ハサミ床・増字タイル）、3段階ヒント、ミニ英和ログ、クリア進捗自動保存。
* **起動**：
  ```bash
  cd game-a-one-letter-world && npm install && npm run dev
  ```

### 2. ゲームB：バラ漢字 (`game-b-bara-kanji/`)
* **テーマ**：日本語特化・漢字パーツ分解＆合体パズル（**全10章・全99ステージ収録**＋99問エディタ＆自動ソルバー内蔵）
* **デザイン**：原稿用紙・和紙ノート＆ゆるい筆ペン＋主人公「ふで君」＋朱印スタンプ
* **特徴**：
  * **全10章・99問（第1問〜第99問）完全収録**：最終第99問「免許皆伝・漢字創世」はゴールが存在せず `宀＋元＝「完」` を自力で創り出してクリア！全99問をBFS自動ソルバー＆テストでクリア保証済み。
  * 全22種の合成漢字ギミック（`明・林・森・岩・休・間・聞・囚・炎・焚・淡・男・古・固・枯・泉・仙・雷・信・音・破・完`）
  * **学習モード表示切替（ON/OFF）**：日本語初学者向けのふりがな・英語キーワード・JLPTレベル表示
  * **ブラウザ内ステージエディタ（99問スロット・全10章対応）**：左クリック配置・右クリック消去・`localStorage` 保存・TypeScript定義コピー・JSON一括書出/読込
  * **高速BFS自動ソルバー＆解法自動再生**：クリア可否・最短手数・意図しない抜け道（チーズ解）を瞬時に検証し、最短手順を盤面上でアニメーション再生
* **起動**：
  ```bash
  cd game-b-bara-kanji && npm install && npm run dev
  ```

### 3. ゲームC：UNSPOKEN RULES (`game-c-unspoken-rules/`)
* **テーマ**：既成言語非依存・未知の記号言語解読×ルール書き換えパズル
* **デザイン**：冒険者の調査方眼手帳＆万年筆インク＋主人公「調査員くん」
* **特徴**：盤面テキストゼロ、全18種のオリジナル未知記号グリフ、否定・並列・位置条件・逆語順方言（右→左読み）対応の動的ルールパーサー、ピクトグラム貼り付け＆3語一括確定の解読ノート。
* **起動**：
  ```bash
  cd game-c-unspoken-rules && npm install && npm run dev
  ```

---

## 全3作の自動テスト実行

各ディレクトリで `npm test` を実行すると、全10ステージのクリア手順および主要ルールを Vitest で自動検証します。
