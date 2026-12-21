export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type TileType =
  | 'FLOOR'
  | 'SOLID_WALL'
  | 'SWITCH'
  | 'HEAVY_SWITCH'
  | 'GATE'
  | 'POWER'
  | 'POWER_TARGET'
  | 'WATER'
  | 'ICE_FLOOR'
  | 'BLIZZARD'
  | 'CRACKED_WALL'
  | 'NARROW_HOLE'
  | 'SWAP_PAD'
  | 'CUT_PAD';

export type WordTag =
  | 'SOLID'
  | 'PUSH'
  | 'ROLL'
  | 'HEAVY'
  | 'VERY_HEAVY'
  | 'ANCHORED'
  | 'HAZARD'
  | 'HEAT'
  | 'CONDUCT'
  | 'FLAMMABLE'
  | 'FLOAT'
  | 'WEARABLE'
  | 'FREEZE'
  | 'AUTO_DASH'
  | 'WEATHER_RAIN'
  | 'WEATHER_FINE'
  | 'WEATHER_WIND'
  | 'BELL_UNLOCK'
  | 'BOMB_KEG'
  | 'KEY_ITEM'
  | 'ENEMY_WOLF'
  | 'ENEMY_BEAR'
  | 'EDIBLE'
  | 'EDIBLE_PEAR'
  | 'SLEEP'
  | 'FLY_AWAY'
  | 'SMALL_MICE'
  | 'VANISH'
  | 'GOAL'
  | 'LOCKED'
  | 'SLIPPERY';

export interface WordDefinition {
  word: string;
  ja: string;
  desc: string;
  tags: WordTag[];
  color: string;
  accent: string;
}

export interface WordEntity {
  id: string;
  word: string;
  x: number;
  y: number;
  facing?: Direction;
  /** 雨で消えない特殊な炎など */
  fireproof?: boolean;
  /** すでに食べ終わった／行動完了した状態 */
  satisfied?: boolean;
}

export interface LetterTile {
  id: string;
  char: string;
  /** trueなら置換ではなく1文字挿入（増字タイル） */
  isInsert?: boolean;
  x: number;
  y: number;
}

export interface HeldLetter {
  char: string;
  isInsert?: boolean;
}

export interface WordLogEntry {
  from: string;
  to: string;
  method: 'SHIFT' | 'SWAP' | 'CUT' | 'INSERT';
  ja: string;
}

export interface StageDefinition {
  id: number;
  code: string;
  title: string;
  tag: string;
  parMoves: number;
  hints: [string, string, string];
  layout: string[];
  playerStart: { x: number; y: number };
  entities: Array<Omit<WordEntity, 'id'>>;
  letters: Array<Omit<LetterTile, 'id'>>;
}

export type ActionOption =
  | {
      kind: 'REPLACE';
      entityId: string;
      fromWord: string;
      toWord: string;
      slotIndex: number;
      replacedChar: string;
      newChar: string;
      label: string;
    }
  | {
      kind: 'INSERT';
      entityId: string;
      fromWord: string;
      toWord: string;
      insertIndex: number;
      newChar: string;
      label: string;
    }
  | {
      kind: 'CUT';
      entityId: string;
      fromWord: string;
      toWord: string;
      cutIndex: number;
      removedChar: string;
      label: string;
    }
  | {
      kind: 'SWAP';
      entityAId: string;
      entityBId: string;
      fromA: string;
      toA: string;
      fromB: string;
      toB: string;
      slotIndex: number;
      label: string;
    }
  | {
      kind: 'WEAR_COAT';
      entityId: string;
      label: string;
    };

export interface VisualEffect {
  kind: 'TRANSFORM' | 'VANISH' | 'RAIN' | 'FREEZE' | 'BREAK' | 'CLEAR' | 'POWER' | 'COAT';
  x: number;
  y: number;
  text?: string;
  color?: string;
  createdAt: number;
}

export interface GridState {
  stageId: number;
  width: number;
  height: number;
  tiles: TileType[][];
  player: {
    x: number;
    y: number;
    facing: Direction;
    wearingCoat: boolean;
  };
  held: HeldLetter | null;
  entities: WordEntity[];
  letters: LetterTile[];
  moves: number;
  won: boolean;
  gatesOpen: boolean;
  powerLit: boolean;
  wordLog: WordLogEntry[];
  lastSound:
    | 'NONE'
    | 'MOVE'
    | 'PUSH'
    | 'PICK'
    | 'TRANSFORM'
    | 'SWAP'
    | 'CUT'
    | 'BREAK'
    | 'WIN'
    | 'UNDO'
    | 'BLOCKED';
}
