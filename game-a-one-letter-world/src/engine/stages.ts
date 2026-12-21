import { StageDefinition, TileType } from './types';
import { CHAPTER_02 } from './chapters/chapter02';
import { CHAPTER_03 } from './chapters/chapter03';
import { CHAPTER_04 } from './chapters/chapter04';
import { CHAPTER_05 } from './chapters/chapter05';
import { CHAPTER_06 } from './chapters/chapter06';
import { CHAPTER_07 } from './chapters/chapter07';
import { CHAPTER_08 } from './chapters/chapter08';
import { CHAPTER_09 } from './chapters/chapter09';
import { CHAPTER_10 } from './chapters/chapter10';
export { CHAPTER_RANGES } from './chapters/helpers';

/**
 * レイアウト記号の凡例:
 * '#' = SOLID_WALL (固定壁)
 * '.' = FLOOR (床)
 * 'S' = SWITCH (通常スイッチ)
 * 'H' = HEAVY_SWITCH (重いスイッチ: GOLDが必要)
 * 'G' = GATE (全条件達成で開くゲート)
 * 'P' = POWER (電源)
 * 'T' = POWER_TARGET (通電先装置)
 * '~' = WATER (水)
 * 'B' = BLIZZARD (吹雪: COAT着用で通行可)
 * 'C' = CRACKED_WALL (ヒビ壁: CARの突進で破壊)
 * 'N' = NARROW_HOLE (ネズミ穴: MICEだけ通れる)
 * 'X' = SWAP_PAD (1文字スワップ床)
 * 'K' = CUT_PAD (ハサミ床: 隣接オブジェクトから1文字削除)
 */
export function parseTileChar(ch: string): TileType {
  switch (ch) {
    case '#':
      return 'SOLID_WALL';
    case 'S':
      return 'SWITCH';
    case 'H':
      return 'HEAVY_SWITCH';
    case 'G':
      return 'GATE';
    case 'P':
      return 'POWER';
    case 'T':
      return 'POWER_TARGET';
    case '~':
      return 'WATER';
    case 'B':
      return 'BLIZZARD';
    case 'C':
      return 'CRACKED_WALL';
    case 'N':
      return 'NARROW_HOLE';
    case 'X':
      return 'SWAP_PAD';
    case 'K':
      return 'CUT_PAD';
    default:
      return 'FLOOR';
  }
}

const CHAPTER_01: StageDefinition[] = [
  // =========================================================================
  // STAGE 1: First Shift (1文字置換の基本)
  // =========================================================================
  {
    id: 1,
    code: 'A-01',
    title: 'First Shift',
    tag: '1文字置換',
    parMoves: 10,
    hints: [
      'まずは床に落ちている文字タイル「B」を拾ってみましょう。',
      '「WALL」の隣に立って Space（変身）を押すと、1文字変えて別のモノにできます。',
      '「WALL」を「BALL」に変身させ、右へ押して転がすと奥のスイッチを押せます！',
    ],
    layout: [
      '###########',
      '#....#....#',
      '#....#....#',
      '#........S#',
      '#....###G##',
      '#....#....#',
      '#....#....#',
      '###########',
    ],
    playerStart: { x: 1, y: 3 },
    letters: [{ char: 'B', x: 2, y: 3 }],
    entities: [
      { word: 'WALL', x: 4, y: 3 },
      { word: 'FLAG', x: 8, y: 5 },
    ],
  },

  // =========================================================================
  // STAGE 2: Chain Reaction (文字保存の法則)
  // =========================================================================
  {
    id: 2,
    code: 'A-02',
    title: 'Chain Reaction',
    tag: '文字保存の法則',
    parMoves: 16,
    hints: [
      '変身させると、押し出された「元の文字」が手元に残ります！',
      '「WALL」を「BALL」に変えたあと、手元に残った「W」で別のモノを変身させましょう。',
      '電源(P)と装置(T)の間にある「FIRE」に「W」を使うと「WIRE（電線）」になり通電します！',
    ],
    layout: [
      '###########',
      '#....#P.T##',
      '#....#....#',
      '#.........#',
      '#....###G##',
      '#....#....#',
      '#....#....#',
      '###########',
    ],
    playerStart: { x: 1, y: 3 },
    letters: [{ char: 'B', x: 2, y: 3 }],
    entities: [
      { word: 'WALL', x: 4, y: 3 },
      { word: 'FIRE', x: 7, y: 1 },
      { word: 'FLAG', x: 8, y: 5 },
    ],
  },

  // =========================================================================
  // STAGE 3: Feed the Beast (生物の誘導・3連鎖)
  // =========================================================================
  {
    id: 3,
    code: 'A-03',
    title: 'Feed the Beast',
    tag: '文字の連鎖',
    parMoves: 14,
    hints: [
      'ゴール前を塞ぐ「WOLF（オオカミ）」は押せませんが、食べ物の匂いには逆らえません。',
      '手元の「W」で「FIRE」を「WIRE」に変えると、押し出された「F」が手に入ります。',
      '手に入れた「F」を「WOOD（丸太）」に当てて「FOOD（食べ物）」にすると、WOLFが移動します！',
    ],
    layout: [
      '###########',
      '#.........#',
      '#..#...####',
      '#.........#',
      '#..#...####',
      '#.........#',
      '#.........#',
      '###########',
    ],
    playerStart: { x: 1, y: 1 },
    letters: [{ char: 'W', x: 2, y: 1 }],
    entities: [
      { word: 'FIRE', x: 4, y: 1 },
      { word: 'WOOD', x: 7, y: 5 },
      { word: 'WOLF', x: 7, y: 3 },
      { word: 'FLAG', x: 9, y: 3 },
    ],
  },

  // =========================================================================
  // STAGE 4: Cross & Wear (行きと帰りで元の言葉に戻す)
  // =========================================================================
  {
    id: 4,
    code: 'A-04',
    title: 'Cross & Wear',
    tag: '往復変身',
    parMoves: 15,
    hints: [
      '川(~)を渡るには「BOAT（船）」、右側の吹雪(B)を通るには「COAT（コート）」が必要です。',
      '「COAT」に「B」を当てて「BOAT」にすると、手元に「C」が残ります！',
      'BOATで川を渡って右岸に着いたら、水際のBOATに手元の「C」を戻して「COAT」にし、着て吹雪を突破！',
    ],
    layout: [
      '###########',
      '#...~~..B.#',
      '#...~~..B.#',
      '#...~~..B.#',
      '#...~~..B.#',
      '#...~~..B.#',
      '#...~~..B.#',
      '###########',
    ],
    playerStart: { x: 1, y: 3 },
    letters: [{ char: 'B', x: 2, y: 3 }],
    entities: [
      { word: 'COAT', x: 3, y: 3 },
      { word: 'FLAG', x: 9, y: 3 },
    ],
  },

  // =========================================================================
  // STAGE 5: Heavy Truth (3段階変身: HOLD -> COLD -> GOLD)
  // =========================================================================
  {
    id: 5,
    code: 'A-05',
    title: 'Heavy Truth',
    tag: '3段階変身',
    parMoves: 20,
    hints: [
      '上にある「H」スイッチはとても重く、普通の岩では押せません。「GOLD（黄金）」が必要です。',
      'まずは「C」を「HOLD」に当てて「COLD（冷気）」にすると、隣の川(~)が凍って渡れます！',
      '凍った川を渡って対岸の「G」を拾い（Eキーで持ち替え）、「COLD」を「GOLD」に変えてHスイッチへ押しましょう。',
    ],
    layout: [
      '###########',
      '#...H#....#',
      '#....~....#',
      '#....~....#',
      '#....~....#',
      '#....###G##',
      '#....#....#',
      '###########',
    ],
    playerStart: { x: 1, y: 3 },
    letters: [
      { char: 'C', x: 2, y: 3 },
      { char: 'G', x: 8, y: 3 },
    ],
    entities: [
      { word: 'HOLD', x: 4, y: 3 },
      { word: 'FLAG', x: 8, y: 6 },
    ],
  },

  // =========================================================================
  // STAGE 6: Three Letters (3文字の連鎖: BAR->CAR, CAT->BAT)
  // =========================================================================
  {
    id: 6,
    code: 'A-06',
    title: 'Three Letters',
    tag: '3文字連鎖',
    parMoves: 13,
    hints: [
      'ひび割れた壁(C)は勢いよくぶつかる乗り物で壊せます。鉄格子「BAR」を変身させましょう。',
      '「BAR」に「C」を使うと「CAR（車）」になって突進し壁を破壊！手元に「B」が残ります。',
      '奥で寝ている「CAT」に手元の「B」を使うと「BAT（コウモリ）」になって飛び去ります！',
    ],
    layout: [
      '###########',
      '#....#..#.#',
      '#....#..#.#',
      '#....C....#',
      '#....#..#.#',
      '#....#..#.#',
      '#....#..#.#',
      '###########',
    ],
    playerStart: { x: 1, y: 3 },
    letters: [{ char: 'C', x: 2, y: 3 }],
    entities: [
      { word: 'BAR', x: 3, y: 3 },
      { word: 'CAT', x: 8, y: 3 },
      { word: 'FLAG', x: 9, y: 3 },
    ],
  },

  // =========================================================================
  // STAGE 7: Thorn & Lock (1文字スワップ床)
  // =========================================================================
  {
    id: 7,
    code: 'A-07',
    title: 'Thorn & Lock',
    tag: '文字スワップ',
    parMoves: 12,
    hints: [
      '「⇄」マークのスワップ床に乗って Space を押すと、両隣の2つの単語で1文字を交換できます！',
      '「LOCK（錠）」と「ROSE（バラ）」の1文字目（LとR）を交換するとどうなるでしょう？',
      '「ROCK（岩）」と「LOSE（消滅）」に同時変身！できたROCKをスイッチ(S)に押してゴールへ！',
    ],
    layout: [
      '###########',
      '#..S.#....#',
      '#....#....#',
      '#...X.....#',
      '#....###G##',
      '#....#....#',
      '#....#....#',
      '###########',
    ],
    playerStart: { x: 1, y: 3 },
    letters: [],
    entities: [
      { word: 'LOCK', x: 3, y: 3 },
      { word: 'ROSE', x: 5, y: 3 },
      { word: 'FLAG', x: 8, y: 5 },
    ],
  },

  // =========================================================================
  // STAGE 8: Cut to the Chase (ハサミ床：1文字削除)
  // =========================================================================
  {
    id: 8,
    code: 'A-08',
    title: 'Cut to the Chase',
    tag: '1文字削除',
    parMoves: 14,
    hints: [
      '「✂」マークのハサミ床に乗って Space を押すと、隣の単語から1文字切り落とせます！',
      '「TRAIN（列車）」から「T」を切り落とすと「RAIN（雨）」が降ってすべての炎が消えます。',
      '右側の「STAIR（階段）」からも1文字切ってみましょう。「STAR（ゴール）」が誕生します！',
    ],
    layout: [
      '###########',
      '#....#....#',
      '#....#....#',
      '#..K....K.#',
      '#....#....#',
      '#....#....#',
      '#....#....#',
      '###########',
    ],
    playerStart: { x: 1, y: 3 },
    letters: [],
    entities: [
      { word: 'TRAIN', x: 3, y: 2 },
      { word: 'FIRE', x: 5, y: 3 },
      { word: 'STAIR', x: 8, y: 2 },
    ],
  },

  // =========================================================================
  // STAGE 9: Add a Spark (増字タイル：1文字挿入)
  // =========================================================================
  {
    id: 9,
    code: 'A-09',
    title: 'Add a Spark',
    tag: '1文字挿入',
    parMoves: 12,
    hints: [
      '「+M」は置換ではなく、単語に1文字「追加（挿入）」できる増字タイルです！',
      '中央の小さな穴(N)はプレイヤーは通れませんが、小さな生き物ならくぐり抜けられます。',
      '「ICE」を小さな穴(N)の左に並べて「+M」を挿入すると「MICE（ネズミ）」になり、穴をくぐってスイッチを押します！',
    ],
    layout: [
      '###########',
      '#....#....#',
      '#....N..S.#',
      '#....######',
      '#....#....#',
      '#....G....#',
      '#....#....#',
      '###########',
    ],
    playerStart: { x: 1, y: 5 },
    letters: [{ char: 'M', isInsert: true, x: 2, y: 5 }],
    entities: [
      { word: 'ICE', x: 3, y: 2 },
      { word: 'FLAG', x: 8, y: 5 },
    ],
  },

  // =========================================================================
  // STAGE 10: The Word Ladder (全ギミック総動員のフィナーレ！)
  // =========================================================================
  {
    id: 10,
    code: 'A-10',
    title: 'The Word Ladder',
    tag: '総合フィナーレ',
    parMoves: 30,
    hints: [
      'まずは左上のハサミ床(✂)で「TRAIN」を「RAIN」にして下の炎を消し、「B」を拾いましょう。',
      'WALL→BALL(W回収) → 右上の魔法のFIRE→WIRE(F回収)で通電 → WOOD→FOODでWOLFをどかします！',
      '最後に右下のスワップ床(⇄)でLOCKとROSEを交換し、できたROCKをスイッチ(S)に押せばゴールが開きます！',
    ],
    layout: [
      '###########',
      '#.K..#P.T.#',
      '#....#....#',
      '#..#......#',
      '##.####.###',
      '#....S.X.##',
      '#....#.#G.#',
      '###########',
    ],
    playerStart: { x: 1, y: 2 },
    letters: [{ char: 'B', x: 1, y: 5 }],
    entities: [
      { word: 'TRAIN', x: 2, y: 2 },
      { word: 'FIRE', x: 2, y: 4 },
      { word: 'WALL', x: 5, y: 3 },
      { word: 'FIRE', x: 7, y: 1, fireproof: true },
      { word: 'WOOD', x: 6, y: 2 },
      { word: 'WOLF', x: 7, y: 4 },
      { word: 'LOCK', x: 6, y: 5 },
      { word: 'ROSE', x: 8, y: 5 },
      { word: 'FLAG', x: 9, y: 6 },
    ],
  },
];

export const STAGES: StageDefinition[] = [
  ...CHAPTER_01,
  ...CHAPTER_02,
  ...CHAPTER_03,
  ...CHAPTER_04,
  ...CHAPTER_05,
  ...CHAPTER_06,
  ...CHAPTER_07,
  ...CHAPTER_08,
  ...CHAPTER_09,
  ...CHAPTER_10,
];
