export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type TileType =
  | 'FLOOR'
  | 'SOLID_WALL'
  | 'SWITCH'
  | 'GATE'
  | 'TOXIC'
  | 'FLAME_WALL'
  | 'OLD_WALL'
  | 'CHASM'
  | 'VINE_WALL'
  | 'QUICKSAND'
  | 'FAKE_WALL'
  | 'GOAL';

export type MergeLayout = 'HORIZONTAL' | 'VERTICAL' | 'ENCLOSE';

export interface KanjiRecipe {
  result: string;
  layout: MergeLayout;
  partA: string; // 左 / 上 / 外枠
  partB: string; // 右 / 下 / 中身
}

export interface KanjiInfo {
  char: string;
  reading: string;
  en: string;
  jlpt: 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
  meaning: string;
  origin: string;
  pushable: boolean;
  passable?: boolean;
  color: string;
  inkColor?: string;
}

export interface KanjiEntity {
  id: string;
  char: string;
  x: number;
  y: number;
  /** trueなら分解不可（鉄の岩など） */
  isHard?: boolean;
  /** trueなら重すぎて男（怪力）でないと押せない */
  isHeavyIron?: boolean;
  /** 敵の「人」か分身の「人」か連動ユニットか */
  role?: 'ENEMY' | 'ALLY' | 'STRONG_UNIT';
}

export interface KanjiLogEntry {
  kind: 'MERGE' | 'SPLIT';
  formula: string;
  result: string;
  meaning: string;
}

export interface StageDefinition {
  id: number;
  jaNumber: string;
  title: string;
  tag: string;
  parMoves: number;
  isDark?: boolean;
  hints: [string, string, string];
  layout: string[];
  playerStart: { x: number; y: number };
  entities: Array<Omit<KanjiEntity, 'id'>>;
}

export interface SplitOption {
  entityId: string;
  char: string;
  partA: string;
  partB: string;
  layout: MergeLayout;
  targetPosA: { x: number; y: number };
  targetPosB: { x: number; y: number };
  label: string;
}

export interface VisualEffect {
  x: number;
  y: number;
  text: string;
  color: string;
  createdAt: number;
}

export interface GridState {
  stageId: number;
  width: number;
  height: number;
  tiles: TileType[][];
  isDarkBase: boolean;
  isLit: boolean;
  toxicDiluted: boolean;
  quicksandSolid: boolean;
  chasmBridged: boolean;
  player: {
    x: number;
    y: number;
    facing: Direction;
    isHermit: boolean;
  };
  entities: KanjiEntity[];
  moves: number;
  won: boolean;
  gatesOpen: boolean;
  kanjiLog: KanjiLogEntry[];
  discoveredKanji: string[];
  lastSound: 'NONE' | 'MOVE' | 'PUSH' | 'MERGE' | 'SPLIT' | 'EFFECT' | 'WIN' | 'UNDO' | 'BLOCKED';
}
