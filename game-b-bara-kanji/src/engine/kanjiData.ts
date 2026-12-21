import { KanjiInfo, KanjiRecipe, MergeLayout } from './types';

export const KANJI_INFO: Record<string, KanjiInfo> = {
  // 基本パーツ（20種）
  日: { char: '日', reading: 'ひ', en: 'sun', jlpt: 'N5', meaning: '太陽・光のもと', origin: '太陽の形から', pushable: true, color: '#fef08a' },
  月: { char: '月', reading: 'つき', en: 'moon', jlpt: 'N5', meaning: '月のもと', origin: '三日月の形から', pushable: true, color: '#fde68a' },
  木: { char: '木', reading: 'き', en: 'tree', jlpt: 'N5', meaning: '1本の木', origin: '立ち木の形から', pushable: true, color: '#bbf7d0' },
  火: { char: '火', reading: 'ひ', en: 'fire', jlpt: 'N5', meaning: '燃える火', origin: '燃え上がる炎の形から', pushable: true, color: '#fecaca' },
  水: { char: '水', reading: 'みず', en: 'water', jlpt: 'N5', meaning: '清らかな水', origin: '川の流れの形から', pushable: true, color: '#bae6fd' },
  山: { char: '山', reading: 'やま', en: 'mountain', jlpt: 'N5', meaning: 'そびえる山', origin: '連なる峰の形から', pushable: true, color: '#d9f99d' },
  石: { char: '石', reading: 'いし', en: 'stone', jlpt: 'N4', meaning: '押せる石ころ', origin: '崖の下の石の形から', pushable: true, color: '#e2e8f0' },
  人: { char: '人', reading: 'ひと', en: 'person', jlpt: 'N5', meaning: '道を塞ぐ人（または分身）', origin: '横から見た人の形', pushable: false, color: '#fecdd3' },
  口: { char: '口', reading: 'くち', en: 'box/mouth', jlpt: 'N5', meaning: '囲い枠（中に閉じ込める）', origin: '囲いや口の形から', pushable: true, color: '#e9d5ff' },
  門: { char: '門', reading: 'もん', en: 'gate', jlpt: 'N4', meaning: '閉じた頑丈な門', origin: '両開きの扉の形から', pushable: false, color: '#fed7aa' },
  田: { char: '田', reading: 'た', en: 'field', jlpt: 'N5', meaning: '田んぼ', origin: '区切られた田の形から', pushable: true, color: '#d9f99d' },
  力: { char: '力', reading: 'ちから', en: 'power', jlpt: 'N4', meaning: 'パワーのもと', origin: 'すき（農具）や筋力の形', pushable: true, color: '#fed7aa' },
  十: { char: '十', reading: 'じゅう', en: 'ten', jlpt: 'N5', meaning: '長い年月・数', origin: '縦横の交差から', pushable: true, color: '#e2e8f0' },
  白: { char: '白', reading: 'しろ', en: 'white', jlpt: 'N5', meaning: '清らかな白', origin: '澄んだ光・白さから', pushable: true, color: '#ffffff' },
  雨: { char: '雨', reading: 'あめ', en: 'rain', jlpt: 'N5', meaning: '空から降る雨', origin: '雲から落ちる雨粒の形', pushable: true, color: '#bfdbfe' },
  言: { char: '言', reading: 'ことば', en: 'word', jlpt: 'N4', meaning: 'まことの言葉', origin: '口から出る言葉の形', pushable: true, color: '#e0e7ff' },
  耳: { char: '耳', reading: 'みみ', en: 'ear', jlpt: 'N5', meaning: '音を聞く耳', origin: '耳たぶの形から', pushable: true, color: '#fce7f3' },
  立: { char: '立', reading: 'たつ', en: 'stand', jlpt: 'N5', meaning: '大地に立つ姿', origin: '人が地面に立つ形', pushable: true, color: '#e2e8f0' },
  皮: { char: '皮', reading: 'かわ', en: 'skin/bark', jlpt: 'N3', meaning: 'はぎ取る皮', origin: '手で皮をはぐ形から', pushable: true, color: '#fde68a' },
  宀: { char: '宀', reading: 'うかんむり', en: 'roof', jlpt: 'N3', meaning: '屋根・建物のかんむり', origin: '家の屋根の形から', pushable: true, color: '#fee2e2' },
  元: { char: '元', reading: 'もと', en: 'origin', jlpt: 'N4', meaning: 'はじまり・もと', origin: '人の頭（はじまり）を表す', pushable: true, color: '#fef3c7' },

  // 合成漢字（第1章〜第10章：22種）
  明: {
    char: '明',
    reading: 'あかり',
    en: 'bright',
    jlpt: 'N4',
    meaning: '暗闇を照らし出す光',
    origin: '日（太陽）＋月 が合わさり「明るい」を意味する会意文字',
    pushable: true,
    color: '#fef08a',
  },
  林: {
    char: '林',
    reading: 'はやし',
    en: 'woods',
    jlpt: 'N4',
    meaning: '木が2本並んだ林（分解すると木×2）',
    origin: '木＋木 が並んで林を表す会意文字',
    pushable: false,
    color: '#86efac',
  },
  森: {
    char: '森',
    reading: 'もり',
    en: 'forest',
    jlpt: 'N4',
    meaning: '豊かな森が生え、深い谷にツタ橋が架かる！',
    origin: '木＋林（木が3本）で深い森を表す会意文字',
    pushable: false,
    color: '#4ade80',
  },
  岩: {
    char: '岩',
    reading: 'いわ',
    en: 'rock',
    jlpt: 'N2',
    meaning: '巨大で動かせない岩（分解すれば山と石に）',
    origin: '山＋石 で山の大きな石＝岩を表す会意文字',
    pushable: false,
    color: '#cbd5e1',
  },
  休: {
    char: '休',
    reading: 'やすむ',
    en: 'rest',
    jlpt: 'N5',
    meaning: '木陰でスヤスヤ眠り、通り抜けられる！',
    origin: '人（亻）＋木 で人が木に寄りかかり休む姿を表す会意文字',
    pushable: false,
    passable: true,
    color: '#a7f3d0',
  },
  間: {
    char: '間',
    reading: 'あいだ',
    en: 'gap',
    jlpt: 'N5',
    meaning: '門にすき間ができて通り抜けられる！',
    origin: '門のすき間から日の光が差し込む様子',
    pushable: false,
    passable: true,
    color: '#fef9c3',
  },
  聞: {
    char: '聞',
    reading: 'きく',
    en: 'hear',
    jlpt: 'N5',
    meaning: '門に耳を澄ませ、偽りの壁を見破って消す！',
    origin: '門のそばに耳を当てて音を聞く様子を表す会意文字',
    pushable: false,
    passable: true,
    color: '#fce7f3',
  },
  囚: {
    char: '囚',
    reading: 'とらわれ',
    en: 'prisoner',
    jlpt: 'N1',
    meaning: '枠の中に閉じ込められ、押せるブロックになる',
    origin: '口（囲い）の中に人が閉じ込められた姿を表す会意文字',
    pushable: true,
    color: '#ddd6fe',
  },
  炎: {
    char: '炎',
    reading: 'ほのお',
    en: 'blaze',
    jlpt: 'N2',
    meaning: '激しく燃え上がる強い炎',
    origin: '火＋火 を縦に重ねて強い炎を表す会意文字',
    pushable: true,
    color: '#fca5a5',
  },
  焚: {
    char: '焚',
    reading: 'たきび',
    en: 'bonfire',
    jlpt: 'N1',
    meaning: '暗闇を照らし、イバラ壁も焼き払うたき火！',
    origin: '林の下で火を焚く姿を表す会意文字',
    pushable: true,
    color: '#fdba74',
  },
  淡: {
    char: '淡',
    reading: 'あわい',
    en: 'dilute',
    jlpt: 'N1',
    meaning: '濃い毒沼を薄めて安全に渡れるようにする！',
    origin: '水（氵）＋炎 で、炎の勢いを水が弱めて「あわい・薄い」を表す',
    pushable: true,
    color: '#99f6e4',
  },
  男: {
    char: '男',
    reading: 'おとこ',
    en: 'strong',
    jlpt: 'N5',
    meaning: '連動して動き、鉄の岩も押せる力持ちの味方！',
    origin: '田＋力 で田畑で力仕事をする人を表す会意文字',
    pushable: false,
    color: '#fdba74',
  },
  古: {
    char: '古',
    reading: 'ふるい',
    en: 'old',
    jlpt: 'N5',
    meaning: '隣接する古い石垣を風化させて崩す！',
    origin: '十（長い代）＋口（言い伝え）で「古い」を表す',
    pushable: true,
    color: '#d6d3d1',
  },
  固: {
    char: '固',
    reading: 'かたい',
    en: 'solid',
    jlpt: 'N2',
    meaning: 'ぬかるみ（流砂）を固めて歩ける地面に変える！',
    origin: '口（囲い）＋古 で古くから囲って固める様子を表す',
    pushable: true,
    color: '#fde68a',
  },
  枯: {
    char: '枯',
    reading: 'かれる',
    en: 'wither',
    jlpt: 'N2',
    meaning: '邪魔なイバラ壁をすべて枯らして消す！',
    origin: '木＋古 で木が古くなって枯れる様子を表す',
    pushable: true,
    color: '#e7e5e4',
  },
  泉: {
    char: '泉',
    reading: 'いずみ',
    en: 'spring',
    jlpt: 'N2',
    meaning: '清らかな水が湧き出て、燃える炎の壁を消火！',
    origin: '白＋水 で清く澄んだ水が湧き出る泉を表す',
    pushable: true,
    color: '#7dd3fc',
  },
  仙: {
    char: '仙',
    reading: 'せんにん',
    en: 'hermit',
    jlpt: 'N1',
    meaning: '浮遊の術を得て、深い谷を空飛んで渡れる！',
    origin: '人（亻）＋山 で山に住み空を駆ける仙人を表す会意文字',
    pushable: false,
    passable: true,
    color: '#c4b5fd',
  },
  雷: {
    char: '雷',
    reading: 'かみなり',
    en: 'thunder',
    jlpt: 'N2',
    meaning: '落雷でステージ上の「鉄の岩」をすべて砕く！',
    origin: '雨＋田 で雨雲の下に雷が落ちる様子を表す',
    pushable: true,
    color: '#fde047',
  },
  信: {
    char: '信',
    reading: 'しんじる',
    en: 'trust',
    jlpt: 'N3',
    meaning: '偽物の壁をすべて見破って消滅させる！',
    origin: '人（亻）＋言 で人の言葉を信じる姿を表す会意文字',
    pushable: true,
    color: '#c7d2fe',
  },
  音: {
    char: '音',
    reading: 'おと',
    en: 'sound',
    jlpt: 'N4',
    meaning: '響き渡る音。離れた封（門）の振動を伝える',
    origin: '立＋日 で口から発せられる音の響きを表す',
    pushable: true,
    color: '#fbcfe8',
  },
  破: {
    char: '破',
    reading: 'やぶる',
    en: 'break',
    jlpt: 'N3',
    meaning: '隣接する石垣・イバラ・鉄の岩を粉砕する！',
    origin: '石＋皮 で石が割れて裂ける様子を表す',
    pushable: true,
    color: '#fca5a5',
  },
  完: {
    char: '完',
    reading: 'かん（完）',
    en: 'complete',
    jlpt: 'N3',
    meaning: '自ら創り出したゴール！触れると即ステージクリア！',
    origin: '宀（屋根）＋元 で建物が元から完全に整う意味',
    pushable: false,
    passable: true,
    color: '#fecaca',
  },
};

export const KANJI_RECIPES: KanjiRecipe[] = [
  // 左右合体
  { result: '明', layout: 'HORIZONTAL', partA: '日', partB: '月' },
  { result: '林', layout: 'HORIZONTAL', partA: '木', partB: '木' },
  { result: '休', layout: 'HORIZONTAL', partA: '人', partB: '木' },
  { result: '淡', layout: 'HORIZONTAL', partA: '水', partB: '炎' },
  { result: '仙', layout: 'HORIZONTAL', partA: '人', partB: '山' },
  { result: '枯', layout: 'HORIZONTAL', partA: '木', partB: '古' },
  { result: '信', layout: 'HORIZONTAL', partA: '人', partB: '言' },
  { result: '破', layout: 'HORIZONTAL', partA: '石', partB: '皮' },

  // 上下合体
  { result: '岩', layout: 'VERTICAL', partA: '山', partB: '石' },
  { result: '炎', layout: 'VERTICAL', partA: '火', partB: '火' },
  { result: '森', layout: 'VERTICAL', partA: '木', partB: '林' },
  { result: '焚', layout: 'VERTICAL', partA: '林', partB: '火' },
  { result: '男', layout: 'VERTICAL', partA: '田', partB: '力' },
  { result: '古', layout: 'VERTICAL', partA: '十', partB: '口' },
  { result: '泉', layout: 'VERTICAL', partA: '白', partB: '水' },
  { result: '雷', layout: 'VERTICAL', partA: '雨', partB: '田' },
  { result: '音', layout: 'VERTICAL', partA: '立', partB: '日' },
  { result: '完', layout: 'VERTICAL', partA: '宀', partB: '元' },

  // 囲み合体
  { result: '間', layout: 'ENCLOSE', partA: '門', partB: '日' },
  { result: '聞', layout: 'ENCLOSE', partA: '門', partB: '耳' },
  { result: '囚', layout: 'ENCLOSE', partA: '口', partB: '人' },
  { result: '固', layout: 'ENCLOSE', partA: '口', partB: '古' },
];

export const BASIC_KANJI_LIST = [
  '日', '月', '木', '火', '水', '山', '石', '人', '口', '門',
  '田', '力', '十', '白', '雨', '言', '耳', '立', '皮', '宀', '元',
];

export const COMPOUND_KANJI_LIST = [
  '明', '林', '森', '岩', '休', '間', '聞', '囚', '炎', '焚',
  '淡', '男', '古', '固', '枯', '泉', '仙', '雷', '信', '音', '破', '完',
];

export function getKanjiInfo(ch: string): KanjiInfo {
  return (
    KANJI_INFO[ch] ?? {
      char: ch,
      reading: ch,
      en: ch,
      jlpt: 'N3',
      meaning: '未知の漢字',
      origin: '',
      pushable: true,
      color: '#e2e8f0',
    }
  );
}

export function findMergeRecipe(
  firstChar: string,
  secondChar: string,
  axis: 'HORIZONTAL' | 'VERTICAL'
): KanjiRecipe | undefined {
  const exact = KANJI_RECIPES.find(
    (r) => r.layout === axis && r.partA === firstChar && r.partB === secondChar
  );
  if (exact) return exact;

  const enclose = KANJI_RECIPES.find(
    (r) =>
      r.layout === 'ENCLOSE' &&
      ((r.partA === firstChar && r.partB === secondChar) ||
        (r.partA === secondChar && r.partB === firstChar))
  );
  if (enclose) return enclose;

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
