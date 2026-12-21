import { WordDefinition, WordTag } from './types';

export const WORD_DEFINITIONS: Record<string, WordDefinition> = {
  // === 基本地形・壁・通路 ===
  WALL: {
    word: 'WALL',
    ja: 'かべ（壁）',
    desc: '通れないし動かせないカタイ壁',
    tags: ['SOLID'],
    color: '#6b7280',
    accent: '#9ca3af',
  },
  HALL: {
    word: 'HALL',
    ja: 'ろうか（通路）',
    desc: 'そのまま通り抜けられる廊下！',
    tags: [],
    color: '#a7f3d0',
    accent: '#34d399',
  },
  BALL: {
    word: 'BALL',
    ja: 'ボール',
    desc: '押すと壁に当たるまでコロコロ転がる',
    tags: ['SOLID', 'PUSH', 'ROLL'],
    color: '#f59e0b',
    accent: '#fde68a',
  },
  BELL: {
    word: 'BELL',
    ja: 'かね（鐘）',
    desc: '美しい音色が響き、ステージのゲートを開く！',
    tags: ['PUSH', 'BELL_UNLOCK'],
    color: '#facc15',
    accent: '#fef08a',
  },
  FALL: {
    word: 'FALL',
    ja: 'おちる（消滅）',
    desc: 'ストンと落ちて消え、道が空く',
    tags: ['VANISH'],
    color: '#818cf8',
    accent: '#c7d2fe',
  },
  ALL: {
    word: 'ALL',
    ja: 'すべて（塊）',
    desc: '1文字足すと別のモノになる不思議な塊',
    tags: ['SOLID'],
    color: '#94a3b8',
    accent: '#cbd5e1',
  },

  // === 火・電線・風・天気 ===
  FIRE: {
    word: 'FIRE',
    ja: 'ひ（火）',
    desc: 'あつくて通れない炎',
    tags: ['SOLID', 'HAZARD', 'HEAT'],
    color: '#ef4444',
    accent: '#fca5a5',
  },
  WIRE: {
    word: 'WIRE',
    ja: 'でんせん（電線）',
    desc: '電気を通して装置にパワーを送る',
    tags: ['CONDUCT', 'PUSH'],
    color: '#eab308',
    accent: '#fef08a',
  },
  WINE: {
    word: 'WINE',
    ja: 'ワイン',
    desc: '押せるワイン樽。あと1文字変えると…？',
    tags: ['SOLID', 'PUSH'],
    color: '#9f1239',
    accent: '#fda4af',
  },
  WIND: {
    word: 'WIND',
    ja: 'かぜ（風）',
    desc: '強風でステージ上の通常FIREを吹き消す！',
    tags: ['WEATHER_WIND'],
    color: '#38bdf8',
    accent: '#bae6fd',
  },
  FINE: {
    word: 'FINE',
    ja: 'はれ（晴天）',
    desc: 'ステージの吹雪(BLIZZARD)をすべて晴らす！',
    tags: ['WEATHER_FINE'],
    color: '#fbbf24',
    accent: '#fef08a',
  },
  TRAIN: {
    word: 'TRAIN',
    ja: 'れっしゃ（列車）',
    desc: 'どっしり動かない列車',
    tags: ['SOLID'],
    color: '#3b82f6',
    accent: '#bfdbfe',
  },
  RAIN: {
    word: 'RAIN',
    ja: 'あめ（雨）',
    desc: 'ステージ全体に雨を降らせて炎を消火する',
    tags: ['WEATHER_RAIN'],
    color: '#60a5fa',
    accent: '#dbeafe',
  },

  // === 木・食・狼・熊・梨・歯車 ===
  WOOD: {
    word: 'WOOD',
    ja: 'き（丸太）',
    desc: '押せる木のブロック',
    tags: ['SOLID', 'PUSH', 'FLAMMABLE'],
    color: '#b45309',
    accent: '#fdba74',
  },
  FOOD: {
    word: 'FOOD',
    ja: 'たべもの',
    desc: 'おいしそうなごちそう。WOLFを引き寄せる',
    tags: ['PUSH', 'EDIBLE'],
    color: '#f97316',
    accent: '#fed7aa',
  },
  GOOD: {
    word: 'GOOD',
    ja: 'よい（通行可）',
    desc: '無害でそのまま通り抜けられる！',
    tags: [],
    color: '#4ade80',
    accent: '#bbf7d0',
  },
  WOLF: {
    word: 'WOLF',
    ja: 'おおかみ',
    desc: '道を塞ぐオオカミ。FOODがあると食べに動く',
    tags: ['SOLID', 'ENEMY_WOLF'],
    color: '#94a3b8',
    accent: '#e2e8f0',
  },
  BEAR: {
    word: 'BEAR',
    ja: 'くま（熊）',
    desc: '道を塞ぐ大きなクマ。PEARがあると食べに動く',
    tags: ['SOLID', 'ENEMY_BEAR'],
    color: '#92400e',
    accent: '#fcd34d',
  },
  PEAR: {
    word: 'PEAR',
    ja: 'ようなし（梨）',
    desc: '甘い洋梨。BEARを引き寄せる！',
    tags: ['PUSH', 'EDIBLE_PEAR'],
    color: '#a3e635',
    accent: '#ecfccb',
  },
  GEAR: {
    word: 'GEAR',
    ja: 'はぐるま（歯車）',
    desc: '押してスイッチに乗せられる歯車',
    tags: ['SOLID', 'PUSH', 'HEAVY'],
    color: '#64748b',
    accent: '#cbd5e1',
  },
  FEAR: {
    word: 'FEAR',
    ja: 'おそれ（退散）',
    desc: 'びっくりしてその場から消えてなくなる！',
    tags: ['VANISH'],
    color: '#c084fc',
    accent: '#f3e8ff',
  },

  // === 船・服・石炭・ゴール ===
  COAT: {
    word: 'COAT',
    ja: 'コート',
    desc: '着ると吹雪エリアを通れるあたたかい服',
    tags: ['WEARABLE'],
    color: '#ec4899',
    accent: '#fbcfe8',
  },
  BOAT: {
    word: 'BOAT',
    ja: 'ふね（船）',
    desc: '水の上をスイスイ渡れるボート',
    tags: ['PUSH', 'FLOAT'],
    color: '#38bdf8',
    accent: '#bae6fd',
  },
  COAL: {
    word: 'COAL',
    ja: 'せきたん（石炭）',
    desc: '押せる黒い石炭。Cを変えると…？',
    tags: ['SOLID', 'PUSH'],
    color: '#334155',
    accent: '#94a3b8',
  },
  GOAL: {
    word: 'GOAL',
    ja: 'ゴール！',
    desc: '自ら創り出したゴール！触れるとクリア！',
    tags: ['GOAL'],
    color: '#facc15',
    accent: '#fef08a',
  },

  // === 重さ・氷・雪・熱 ===
  HOLD: {
    word: 'HOLD',
    ja: 'こてい（固定）',
    desc: 'ガッチリ固定されて動かせない塊',
    tags: ['SOLID', 'ANCHORED'],
    color: '#64748b',
    accent: '#cbd5e1',
  },
  COLD: {
    word: 'COLD',
    ja: 'こおり（冷気）',
    desc: '隣接する水を凍らせて歩ける氷にする',
    tags: ['SOLID', 'PUSH', 'FREEZE'],
    color: '#06b6d4',
    accent: '#a5f3fc',
  },
  GOLD: {
    word: 'GOLD',
    ja: 'きん（黄金）',
    desc: '超重い黄金ブロック。重いスイッチを押せる',
    tags: ['SOLID', 'PUSH', 'HEAVY', 'VERY_HEAVY'],
    color: '#facc15',
    accent: '#fef9c3',
  },
  HEART: {
    word: 'HEART',
    ja: 'はーと（心）',
    desc: 'あたたかい心。Rを削ると…？',
    tags: ['SOLID', 'PUSH'],
    color: '#f43f5e',
    accent: '#fecdd3',
  },
  HEAT: {
    word: 'HEAT',
    ja: 'ねつ（熱）',
    desc: '吹雪(BLIZZARD)を溶かして晴らす熱源！',
    tags: ['PUSH', 'WEATHER_FINE'],
    color: '#f97316',
    accent: '#fed7aa',
  },
  HAT: {
    word: 'HAT',
    ja: 'ぼうし（帽子）',
    desc: '押せるかわいい帽子',
    tags: ['PUSH'],
    color: '#8b5cf6',
    accent: '#ddd6fe',
  },

  // === 3文字連鎖・鍵・爆弾 ===
  BAR: {
    word: 'BAR',
    ja: 'てつごうし',
    desc: 'ガッチリ道を塞ぐ鉄格子',
    tags: ['SOLID'],
    color: '#71717a',
    accent: '#d4d4d8',
  },
  CAR: {
    word: 'CAR',
    ja: 'くるま（車）',
    desc: '変身した瞬間、右へ突進してヒビ壁を壊す',
    tags: ['SOLID', 'PUSH', 'AUTO_DASH'],
    color: '#ef4444',
    accent: '#fecaca',
  },
  CAT: {
    word: 'CAT',
    ja: 'ねこ（猫）',
    desc: '通路ですやすや寝て動かないネコ',
    tags: ['SOLID', 'SLEEP'],
    color: '#fb923c',
    accent: '#ffedd5',
  },
  BAT: {
    word: 'BAT',
    ja: 'こうもり',
    desc: 'パタパタと空へ飛び去って道が空く',
    tags: ['FLY_AWAY'],
    color: '#a855f7',
    accent: '#e9d5ff',
  },
  KEY: {
    word: 'KEY',
    ja: 'かぎ（鍵）',
    desc: '押してLOCKにぶつけると錠前を開けられる！',
    tags: ['SOLID', 'PUSH', 'KEY_ITEM'],
    color: '#eab308',
    accent: '#fef08a',
  },
  KEG: {
    word: 'KEG',
    ja: 'かやくたる（樽）',
    desc: '爆発して周囲のヒビ壁(C)を吹き飛ばす！',
    tags: ['BOMB_KEG'],
    color: '#dc2626',
    accent: '#fca5a5',
  },

  // === 錠・岩・バラ・音・公園 ===
  BLOCK: {
    word: 'BLOCK',
    ja: 'ぶろっく（塊）',
    desc: '重くて動かせない大きな塊。Bを削ると…？',
    tags: ['SOLID'],
    color: '#475569',
    accent: '#94a3b8',
  },
  LOCK: {
    word: 'LOCK',
    ja: 'じょうまえ（錠）',
    desc: 'カギがかかって動かないブロック。KEYで開く',
    tags: ['SOLID', 'LOCKED'],
    color: '#ca8a04',
    accent: '#fef08a',
  },
  ROCK: {
    word: 'ROCK',
    ja: 'いわ（岩）',
    desc: '押してスイッチに乗せられる岩',
    tags: ['SOLID', 'PUSH', 'HEAVY'],
    color: '#78716c',
    accent: '#d6d3d1',
  },
  ROSE: {
    word: 'ROSE',
    ja: 'ばら（トゲ）',
    desc: 'トゲだらけで通れないバラの茂み',
    tags: ['SOLID', 'HAZARD'],
    color: '#e11d48',
    accent: '#fda4af',
  },
  ROPE: {
    word: 'ROPE',
    ja: 'ろーぷ（縄）',
    desc: '押してスイッチに乗せられるロープ',
    tags: ['PUSH'],
    color: '#d97706',
    accent: '#fde68a',
  },
  LOSE: {
    word: 'LOSE',
    ja: 'うしなう（消滅）',
    desc: '変身した瞬間にスッと消えてなくなる',
    tags: ['VANISH'],
    color: '#c084fc',
    accent: '#f3e8ff',
  },
  STONE: {
    word: 'STONE',
    ja: 'きょせき（巨石）',
    desc: 'ビクともしない巨石。Sを削ると…？',
    tags: ['SOLID'],
    color: '#57534e',
    accent: '#a8a29e',
  },
  TONE: {
    word: 'TONE',
    ja: 'ねいろ（音色）',
    desc: '澄んだ音色でステージのゲートを開く！',
    tags: ['BELL_UNLOCK'],
    color: '#ec4899',
    accent: '#fbcfe8',
  },
  SPARK: {
    word: 'SPARK',
    ja: 'ひばな（火花）',
    desc: 'バチバチして通れない火花。Sを削ると…？',
    tags: ['SOLID', 'HAZARD'],
    color: '#f59e0b',
    accent: '#fef08a',
  },
  PARK: {
    word: 'PARK',
    ja: 'こうえん（公園）',
    desc: 'のどかな公園。そのまま通り抜けられる！',
    tags: [],
    color: '#22c55e',
    accent: '#bbf7d0',
  },

  // === 階段・星・旗・氷・ネズミ・米 ===
  STAIR: {
    word: 'STAIR',
    ja: 'かいだん（階段）',
    desc: 'ただの階段。あと1文字消せば…？',
    tags: ['SOLID', 'PUSH'],
    color: '#a3a3a3',
    accent: '#e5e5e5',
  },
  STAR: {
    word: 'STAR',
    ja: 'ほし（ゴール）',
    desc: 'キラキラ輝くゴール！触れるとクリア',
    tags: ['GOAL'],
    color: '#fde047',
    accent: '#fef9c3',
  },
  FLAG: {
    word: 'FLAG',
    ja: 'はた（ゴール）',
    desc: 'ゴールフラッグ！触れるとクリア',
    tags: ['GOAL'],
    color: '#facc15',
    accent: '#fef08a',
  },
  ICE: {
    word: 'ICE',
    ja: 'こおり（氷塊）',
    desc: 'つるつる押せる氷のブロック',
    tags: ['SOLID', 'PUSH', 'SLIPPERY'],
    color: '#67e8f9',
    accent: '#cffafe',
  },
  MICE: {
    word: 'MICE',
    ja: 'ねずみ',
    desc: '小さな穴をくぐって奥のスイッチを踏む！',
    tags: ['SMALL_MICE'],
    color: '#f472b6',
    accent: '#fbcfe8',
  },
  RICE: {
    word: 'RICE',
    ja: 'こめ（お米）',
    desc: '押してスイッチに乗せられる米袋',
    tags: ['SOLID', 'PUSH'],
    color: '#fef3c7',
    accent: '#fde68a',
  },
};

export function getWordDef(word: string): WordDefinition {
  const def = WORD_DEFINITIONS[word];
  if (!def) {
    return {
      word,
      ja: word,
      desc: '謎のオブジェクト',
      tags: ['SOLID'],
      color: '#9ca3af',
      accent: '#e5e7eb',
    };
  }
  return def;
}

export function hasTag(word: string, tag: WordTag): boolean {
  return getWordDef(word).tags.includes(tag);
}

export function isValidWord(word: string): boolean {
  return Object.prototype.hasOwnProperty.call(WORD_DEFINITIONS, word);
}

export interface ReplaceCandidate {
  slotIndex: number;
  replacedChar: string;
  toWord: string;
}

export function findReplaceCandidates(word: string, newChar: string): ReplaceCandidate[] {
  const upper = newChar.toUpperCase();
  const results: ReplaceCandidate[] = [];
  for (let i = 0; i < word.length; i++) {
    if (word[i] === upper) continue;
    const candidate = word.slice(0, i) + upper + word.slice(i + 1);
    if (isValidWord(candidate)) {
      results.push({
        slotIndex: i,
        replacedChar: word[i],
        toWord: candidate,
      });
    }
  }
  return results;
}

export interface InsertCandidate {
  insertIndex: number;
  toWord: string;
}

export function findInsertCandidates(word: string, newChar: string): InsertCandidate[] {
  const upper = newChar.toUpperCase();
  const seen = new Set<string>();
  const results: InsertCandidate[] = [];
  for (let i = 0; i <= word.length; i++) {
    const candidate = word.slice(0, i) + upper + word.slice(i);
    if (isValidWord(candidate) && !seen.has(candidate)) {
      seen.add(candidate);
      results.push({ insertIndex: i, toWord: candidate });
    }
  }
  return results;
}

export interface CutCandidate {
  cutIndex: number;
  removedChar: string;
  toWord: string;
}

export function findCutCandidates(word: string): CutCandidate[] {
  const seen = new Set<string>();
  const results: CutCandidate[] = [];
  for (let i = 0; i < word.length; i++) {
    const candidate = word.slice(0, i) + word.slice(i + 1);
    if (isValidWord(candidate) && !seen.has(candidate)) {
      seen.add(candidate);
      results.push({
        cutIndex: i,
        removedChar: word[i],
        toWord: candidate,
      });
    }
  }
  return results;
}

export interface SwapCandidate {
  slotIndex: number;
  toA: string;
  toB: string;
}

export function findSwapCandidates(wordA: string, wordB: string): SwapCandidate[] {
  const minLen = Math.min(wordA.length, wordB.length);
  const results: SwapCandidate[] = [];
  for (let i = 0; i < minLen; i++) {
    if (wordA[i] === wordB[i]) continue;
    const candA = wordA.slice(0, i) + wordB[i] + wordA.slice(i + 1);
    const candB = wordB.slice(0, i) + wordA[i] + wordB.slice(i + 1);
    if (isValidWord(candA) && isValidWord(candB)) {
      results.push({
        slotIndex: i,
        toA: candA,
        toB: candB,
      });
    }
  }
  return results;
}
