import { WordDefinition, WordTag } from './types';

export const WORD_DEFINITIONS: Record<string, WordDefinition> = {
  WALL: {
    word: 'WALL',
    ja: 'かべ（壁）',
    desc: '通れないし動かせないカタイ壁',
    tags: ['SOLID'],
    color: '#6b7280',
    accent: '#9ca3af',
  },
  BALL: {
    word: 'BALL',
    ja: 'ボール',
    desc: '押すと壁に当たるまでコロコロ転がる',
    tags: ['SOLID', 'PUSH', 'ROLL'],
    color: '#f59e0b',
    accent: '#fde68a',
  },
  FALL: {
    word: 'FALL',
    ja: 'おちる',
    desc: 'ストンと落ちて消える',
    tags: ['VANISH'],
    color: '#818cf8',
    accent: '#c7d2fe',
  },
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
  WOLF: {
    word: 'WOLF',
    ja: 'おおかみ',
    desc: '道を塞ぐオオカミ。FOODがあると食べに動く',
    tags: ['SOLID', 'ENEMY_WOLF'],
    color: '#94a3b8',
    accent: '#e2e8f0',
  },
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
  LOCK: {
    word: 'LOCK',
    ja: 'じょうまえ（錠）',
    desc: 'カギがかかって動かないブロック',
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
  LOSE: {
    word: 'LOSE',
    ja: 'うしなう（消滅）',
    desc: '変身した瞬間にスッと消えてなくなる',
    tags: ['VANISH'],
    color: '#c084fc',
    accent: '#f3e8ff',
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
