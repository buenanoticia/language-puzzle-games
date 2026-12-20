import { KanjiInfo, KanjiRecipe, MergeLayout } from './types';

export const KANJI_INFO: Record<string, KanjiInfo> = {
  // 基本パーツ
  日: { char: '日', reading: 'ひ', meaning: '太陽・光のもと', origin: '太陽の形から', pushable: true, color: '#fef08a' },
  月: { char: '月', reading: 'つき', meaning: '月のもと', origin: '三日月の形から', pushable: true, color: '#fde68a' },
  木: { char: '木', reading: 'き', meaning: '1本の木', origin: '立ち木の形から', pushable: true, color: '#bbf7d0' },
  火: { char: '火', reading: 'ひ', meaning: '燃える火', origin: '燃え上がる炎の形から', pushable: true, color: '#fecaca' },
  水: { char: '水', reading: 'みず', meaning: '清らかな水', origin: '川の流れの形から', pushable: true, color: '#bae6fd' },
  山: { char: '山', reading: 'やま', meaning: 'そびえる山', origin: '連なる峰の形から', pushable: true, color: '#d9f99d' },
  石: { char: '石', reading: 'いし', meaning: '押せる石ころ', origin: '崖の下の石の形から', pushable: true, color: '#e2e8f0' },
  人: { char: '人', reading: 'ひと', meaning: '道を塞ぐ人（または分身）', origin: '横から見た人の形', pushable: false, color: '#fecdd3' },
  口: { char: '口', reading: 'くち・かこい', meaning: '囲い枠（中に閉じ込める）', origin: '囲いや口の形から', pushable: true, color: '#e9d5ff' },
  門: { char: '門', reading: 'もん', meaning: '閉じた頑丈な門', origin: '両開きの扉の形から', pushable: false, color: '#fed7aa' },
  田: { char: '田', reading: 'た', meaning: '田んぼ', origin: '区切られた田の形から', pushable: true, color: '#d9f99d' },
  力: { char: '力', reading: 'ちから', meaning: 'パワーのもと', origin: 'すき（農具）や筋力の形', pushable: true, color: '#fed7aa' },
  十: { char: '十', reading: 'じゅう', meaning: '長い年月・数', origin: '縦横の交差から', pushable: true, color: '#e2e8f0' },
  白: { char: '白', reading: 'しろ', meaning: '清らかな白', origin: '澄んだ光・白さから', pushable: true, color: '#ffffff' },

  // 合成漢字（会意文字）
  明: {
    char: '明',
    reading: 'あかり・めい',
    meaning: '暗闇を照らし出す光',
    origin: '日（太陽）＋月 が合わさり「明るい」を意味する会意文字',
    pushable: true,
    color: '#fef08a',
  },
  林: {
    char: '林',
    reading: 'はやし',
    meaning: '木が2本並んだ林（分解すると木×2）',
    origin: '木＋木 が並んで林を表す会意文字',
    pushable: false,
    color: '#86efac',
  },
  岩: {
    char: '岩',
    reading: 'いわ',
    meaning: '巨大で動かせない岩（分解すれば山と石に）',
    origin: '山＋石 で山の大きな石＝岩を表す会意文字',
    pushable: false,
    color: '#cbd5e1',
  },
  休: {
    char: '休',
    reading: 'やすむ',
    meaning: '木陰でスヤスヤ眠り、通り抜けられる！',
    origin: '人（亻）＋木 で人が木に寄りかかり休む姿を表す会意文字',
    pushable: false,
    passable: true,
    color: '#a7f3d0',
  },
  間: {
    char: '間',
    reading: 'あいだ',
    meaning: '門にすき間ができて通り抜けられる！',
    origin: '門のすき間から日（または月）の光が差し込む様子',
    pushable: false,
    passable: true,
    color: '#fef9c3',
  },
  囚: {
    char: '囚',
    reading: 'とらわれ',
    meaning: '枠の中に閉じ込められ、押せるブロックになる',
    origin: '口（囲い）の中に人が閉じ込められた姿を表す会意文字',
    pushable: true,
    color: '#ddd6fe',
  },
  炎: {
    char: '炎',
    reading: 'ほのお',
    meaning: '激しく燃え上がる強い炎',
    origin: '火＋火 を縦に重ねて強い炎を表す会意文字',
    pushable: true,
    color: '#fca5a5',
  },
  淡: {
    char: '淡',
    reading: 'あわい',
    meaning: '濃い毒沼を薄めて安全に渡れるようにする！',
    origin: '水（氵）＋炎 で、炎の勢いを水が弱めて「あわい・薄い」を表す',
    pushable: true,
    color: '#99f6e4',
  },
  男: {
    char: '男',
    reading: 'おとこ（怪力）',
    meaning: '連動して動き、鉄の岩も押せる力持ちの味方！',
    origin: '田＋力 で田畑で力仕事をする人を表す会意文字',
    pushable: false,
    color: '#fdba74',
  },
  古: {
    char: '古',
    reading: 'ふるい',
    meaning: '隣接する古い石垣を風化させて崩す！',
    origin: '十（長い代）＋口（言い伝え）で「古い」を表す',
    pushable: true,
    color: '#d6d3d1',
  },
  泉: {
    char: '泉',
    reading: 'いずみ',
    meaning: '清らかな水が湧き出て、燃える炎の壁を消火！',
    origin: '白＋水 で清く澄んだ水が湧き出る泉を表す',
    pushable: true,
    color: '#7dd3fc',
  },
  仙: {
    char: '仙',
    reading: 'せんにん',
    meaning: '浮遊の術を得て、深い谷を空飛んで渡れる！',
    origin: '人（亻）＋山 で山に住み空を駆ける仙人を表す会意文字',
    pushable: false,
    passable: true,
    color: '#c4b5fd',
  },
};

export const KANJI_RECIPES: KanjiRecipe[] = [
  { result: '明', layout: 'HORIZONTAL', partA: '日', partB: '月' },
  { result: '林', layout: 'HORIZONTAL', partA: '木', partB: '木' },
  { result: '休', layout: 'HORIZONTAL', partA: '人', partB: '木' },
  { result: '淡', layout: 'HORIZONTAL', partA: '水', partB: '炎' },
  { result: '仙', layout: 'HORIZONTAL', partA: '人', partB: '山' },

  { result: '岩', layout: 'VERTICAL', partA: '山', partB: '石' },
  { result: '炎', layout: 'VERTICAL', partA: '火', partB: '火' },
  { result: '男', layout: 'VERTICAL', partA: '田', partB: '力' },
  { result: '古', layout: 'VERTICAL', partA: '十', partB: '口' },
  { result: '泉', layout: 'VERTICAL', partA: '白', partB: '水' },

  { result: '間', layout: 'ENCLOSE', partA: '門', partB: '日' },
  { result: '囚', layout: 'ENCLOSE', partA: '口', partB: '人' },
];

export function getKanjiInfo(ch: string): KanjiInfo {
  return (
    KANJI_INFO[ch] ?? {
      char: ch,
      reading: ch,
      meaning: '未知の漢字',
      origin: '',
      pushable: true,
      color: '#e2e8f0',
    }
  );
}

/**
 * 2つの漢字が指定された位置関係（左右/上下/囲み）で合体できるか判定
 * プレイヤーの快適さのため、左右/上下は正確な順序を優先しつつ、
 * 囲み（ENCLOSE）や対称押し（木を人に押す等）も自然に合体できるようにする
 */
export function findMergeRecipe(
  firstChar: string,
  secondChar: string,
  axis: 'HORIZONTAL' | 'VERTICAL'
): KanjiRecipe | undefined {
  // 1. まず軸一致（厳密順序）
  const exact = KANJI_RECIPES.find(
    (r) => r.layout === axis && r.partA === firstChar && r.partB === secondChar
  );
  if (exact) return exact;

  // 2. 囲み（ENCLOSE）は方向を問わず外枠＋中身で合体
  const enclose = KANJI_RECIPES.find(
    (r) =>
      r.layout === 'ENCLOSE' &&
      ((r.partA === firstChar && r.partB === secondChar) ||
        (r.partA === secondChar && r.partB === firstChar))
  );
  if (enclose) return enclose;

  // 3. 左右・上下合体で逆側から押し当てた場合（例：木を人へ左から押す、水を炎へ等）
  //    パズルとして自然な操作感にするため、同一軸なら逆順も許容
  const flipped = KANJI_RECIPES.find(
    (r) => r.layout === axis && r.partA === secondChar && r.partB === firstChar
  );
  if (flipped) return flipped;

  return undefined;
}

export function findSplitRecipe(char: string): KanjiRecipe | undefined {
  return KANJI_RECIPES.find((r) => r.result === char);
}

export function layoutLabel(layout: MergeLayout): string {
  switch (layout) {
    case 'HORIZONTAL':
      return '左右';
    case 'VERTICAL':
      return '上下';
    case 'ENCLOSE':
      return '囲み';
  }
}
