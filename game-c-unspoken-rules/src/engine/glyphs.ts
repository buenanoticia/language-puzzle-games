import { GlyphDefinition, GlyphId, NounGlyph, ObjectType, PictogramOption } from './types';

export const ALL_OBJECT_TYPES: ObjectType[] = [
  'OBJ_SELF',
  'OBJ_WALL',
  'OBJ_ORB',
  'OBJ_STAR',
  'OBJ_WATER',
  'OBJ_FIRE',
];

export const NOUN_TO_OBJECT: Record<NounGlyph, ObjectType> = {
  N_SELF: 'OBJ_SELF',
  N_WALL: 'OBJ_WALL',
  N_ORB: 'OBJ_ORB',
  N_STAR: 'OBJ_STAR',
  N_WATER: 'OBJ_WATER',
  N_FIRE: 'OBJ_FIRE',
};

export const GLYPH_DEFINITIONS: Record<GlyphId, GlyphDefinition> = {
  // 名詞（枠付き象形）
  N_SELF: { id: 'N_SELF', category: 'NOUN', correctIcon: 'ICON_SELF', color: '#2563eb' },
  N_WALL: { id: 'N_WALL', category: 'NOUN', correctIcon: 'ICON_WALL', color: '#475569' },
  N_ORB: { id: 'N_ORB', category: 'NOUN', correctIcon: 'ICON_ORB', color: '#dc2626' },
  N_STAR: { id: 'N_STAR', category: 'NOUN', correctIcon: 'ICON_STAR', color: '#ca8a04' },
  N_WATER: { id: 'N_WATER', category: 'NOUN', correctIcon: 'ICON_WATER', color: '#0284c7' },
  N_FIRE: { id: 'N_FIRE', category: 'NOUN', correctIcon: 'ICON_FIRE', color: '#ea580c' },

  // 文法演算子
  OP_IS: { id: 'OP_IS', category: 'OP', correctIcon: 'ICON_IS', color: '#334155' },
  OP_NOT: { id: 'OP_NOT', category: 'OP', correctIcon: 'ICON_NOT', color: '#be123c' },
  OP_AND: { id: 'OP_AND', category: 'OP', correctIcon: 'ICON_AND', color: '#0f766e' },
  OP_ON: { id: 'OP_ON', category: 'OP', correctIcon: 'ICON_ON', color: '#7c3aed' },
  OP_REV: { id: 'OP_REV', category: 'OP', correctIcon: 'ICON_REV', color: '#9333ea' },

  // 性質
  P_YOU: { id: 'P_YOU', category: 'PROP', correctIcon: 'ICON_YOU', color: '#db2777' },
  P_WIN: { id: 'P_WIN', category: 'PROP', correctIcon: 'ICON_WIN', color: '#ca8a04' },
  P_STOP: { id: 'P_STOP', category: 'PROP', correctIcon: 'ICON_STOP', color: '#64748b' },
  P_PUSH: { id: 'P_PUSH', category: 'PROP', correctIcon: 'ICON_PUSH', color: '#ea580c' },
  P_SINK: { id: 'P_SINK', category: 'PROP', correctIcon: 'ICON_SINK', color: '#0369a1' },
  P_DEFEAT: { id: 'P_DEFEAT', category: 'PROP', correctIcon: 'ICON_DEFEAT', color: '#b91c1c' },
  P_FLOAT: { id: 'P_FLOAT', category: 'PROP', correctIcon: 'ICON_FLOAT', color: '#0d9488' },
};

/**
 * 言語非依存ピクトグラムパレット（文字説明なし・アイコンのみで直感的に推理できる！）
 */
export const PICTOGRAM_PALETTE: PictogramOption[] = [
  // 名詞アイコン
  { id: 'ICON_SELF', symbol: '🕵', category: 'NOUN' },
  { id: 'ICON_WALL', symbol: '🧱', category: 'NOUN' },
  { id: 'ICON_ORB', symbol: '🔴', category: 'NOUN' },
  { id: 'ICON_STAR', symbol: '★', category: 'NOUN' },
  { id: 'ICON_WATER', symbol: '🌊', category: 'NOUN' },
  { id: 'ICON_FIRE', symbol: '🔥', category: 'NOUN' },

  // 文法アイコン
  { id: 'ICON_IS', symbol: '＝', category: 'OP' },
  { id: 'ICON_NOT', symbol: '≠', category: 'OP' },
  { id: 'ICON_AND', symbol: '＆', category: 'OP' },
  { id: 'ICON_ON', symbol: '⊥', category: 'OP' },
  { id: 'ICON_REV', symbol: '⇐', category: 'OP' },

  // 性質アイコン
  { id: 'ICON_YOU', symbol: '🎮', category: 'PROP' },
  { id: 'ICON_WIN', symbol: '🏁', category: 'PROP' },
  { id: 'ICON_STOP', symbol: '⛔', category: 'PROP' },
  { id: 'ICON_PUSH', symbol: '✋', category: 'PROP' },
  { id: 'ICON_SINK', symbol: '⚓', category: 'PROP' },
  { id: 'ICON_DEFEAT', symbol: '☠', category: 'PROP' },
  { id: 'ICON_FLOAT', symbol: '🪶', category: 'PROP' },
];

export function getPictogramSymbol(iconId: string | null): string {
  if (!iconId) return '';
  return PICTOGRAM_PALETTE.find((p) => p.id === iconId)?.symbol ?? '';
}

export function isNounGlyph(g: GlyphId): g is NounGlyph {
  return GLYPH_DEFINITIONS[g].category === 'NOUN';
}
