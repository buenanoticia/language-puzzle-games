export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type ObjectType =
  | 'OBJ_SELF'
  | 'OBJ_WALL'
  | 'OBJ_ORB'
  | 'OBJ_STAR'
  | 'OBJ_WATER'
  | 'OBJ_FIRE';

export type NounGlyph =
  | 'N_SELF'
  | 'N_WALL'
  | 'N_ORB'
  | 'N_STAR'
  | 'N_WATER'
  | 'N_FIRE';

export type OpGlyph = 'OP_IS' | 'OP_NOT' | 'OP_AND' | 'OP_ON' | 'OP_REV';

export type PropGlyph =
  | 'P_YOU'
  | 'P_WIN'
  | 'P_STOP'
  | 'P_PUSH'
  | 'P_SINK'
  | 'P_DEFEAT'
  | 'P_FLOAT';

export type GlyphId = NounGlyph | OpGlyph | PropGlyph;

export type GlyphCategory = 'NOUN' | 'OP' | 'PROP';

export interface GlyphDefinition {
  id: GlyphId;
  category: GlyphCategory;
  /** 正解のピクトグラムID（解読ノート確定判定用） */
  correctIcon: string;
  color: string;
}

export interface PictogramOption {
  id: string;
  symbol: string;
  category: GlyphCategory;
}

export interface Entity {
  id: string;
  kind: 'OBJECT' | 'GLYPH';
  objType?: ObjectType;
  glyphId?: GlyphId;
  x: number;
  y: number;
  facing?: Direction;
  /** trueなら固定石板で押せない */
  locked?: boolean;
}

export interface ParsedRule {
  subjects: ObjectType[];
  conditionOn?: ObjectType;
  prop: PropGlyph;
  negatedProp: boolean;
  reversed: boolean;
  cells: Array<{ x: number; y: number }>;
}

export interface NotebookEntry {
  glyphId: GlyphId;
  assignedIcon: string | null;
  memo: string;
  confirmed: boolean;
}

export interface StageDefinition {
  id: number;
  code: string;
  title: string;
  isMirrorArea?: boolean;
  width: number;
  height: number;
  entities: Array<Omit<Entity, 'id'>>;
}

export interface VisualEffect {
  x: number;
  y: number;
  symbol: string;
  color: string;
  createdAt: number;
}

export interface GridState {
  stageId: number;
  width: number;
  height: number;
  isMirrorArea: boolean;
  entities: Entity[];
  activeRules: ParsedRule[];
  moves: number;
  won: boolean;
  lost: boolean;
  lastSound: 'NONE' | 'MOVE' | 'PUSH' | 'RULE' | 'SINK' | 'CONFIRM' | 'WIN' | 'UNDO' | 'BLOCKED';
}
