import { Entity, GlyphId, ObjectType, StageDefinition } from './types';

function obj(objType: ObjectType, x: number, y: number): Omit<Entity, 'id'> {
  return { kind: 'OBJECT', objType, x, y };
}

function glyph(glyphId: GlyphId, x: number, y: number, locked = false): Omit<Entity, 'id'> {
  return { kind: 'GLYPH', glyphId, x, y, locked };
}

function wallBox(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  gaps: Array<[number, number]> = []
): Array<Omit<Entity, 'id'>> {
  const gapSet = new Set(gaps.map(([gx, gy]) => `${gx},${gy}`));
  const res: Array<Omit<Entity, 'id'>> = [];
  for (let x = x1; x <= x2; x++) {
    for (let y = y1; y <= y2; y++) {
      if (x === x1 || x === x2 || y === y1 || y === y2) {
        if (!gapSet.has(`${x},${y}`)) {
          res.push(obj('OBJ_WALL', x, y));
        }
      }
    }
  }
  return res;
}

export const STAGES: StageDefinition[] = [
  // =========================================================================
  // 01 - Awakening: 記号列＝世界のルールであることを体感
  // =========================================================================
  {
    id: 1,
    code: '01',
    title: '01 - Awakening',
    width: 11,
    height: 8,
    entities: [
      // 固定ルール
      glyph('N_SELF', 1, 0, true),
      glyph('OP_IS', 2, 0, true),
      glyph('P_YOU', 3, 0, true),

      glyph('N_WALL', 4, 0, true),
      glyph('OP_IS', 5, 0, true),
      glyph('P_STOP', 6, 0, true),

      glyph('N_STAR', 7, 0, true),
      glyph('OP_IS', 8, 0, true),
      glyph('P_WIN', 9, 0, true),

      // ステージ本体
      ...wallBox(1, 2, 9, 6),
      obj('OBJ_WALL', 5, 3),
      obj('OBJ_WALL', 5, 5),
      obj('OBJ_SELF', 3, 4),
      obj('OBJ_STAR', 7, 4),
    ],
  },

  // =========================================================================
  // 02 - Break: ルールを1マス崩すと壁をすり抜けられる！
  // =========================================================================
  {
    id: 2,
    code: '02',
    title: '02 - Break',
    width: 11,
    height: 8,
    entities: [
      glyph('N_SELF', 1, 0, true),
      glyph('OP_IS', 2, 0, true),
      glyph('P_YOU', 3, 0, true),

      glyph('N_STAR', 7, 0, true),
      glyph('OP_IS', 8, 0, true),
      glyph('P_WIN', 9, 0, true),

      // 動かせる WALL IS STOP！
      glyph('N_WALL', 2, 3),
      glyph('OP_IS', 3, 3),
      glyph('P_STOP', 4, 3),

      // 星を完全包囲する壁
      ...wallBox(6, 2, 9, 5),
      obj('OBJ_SELF', 2, 5),
      obj('OBJ_STAR', 8, 3),
    ],
  },

  // =========================================================================
  // 03 - Motion: 未知記号 P_PUSH を入れて赤い玉を押す！
  // =========================================================================
  {
    id: 3,
    code: '03',
    title: '03 - Motion',
    width: 11,
    height: 8,
    entities: [
      glyph('N_SELF', 1, 0, true),
      glyph('OP_IS', 2, 0, true),
      glyph('P_YOU', 3, 0, true),

      glyph('N_WALL', 4, 0, true),
      glyph('OP_IS', 5, 0, true),
      glyph('P_STOP', 6, 0, true),

      glyph('N_STAR', 7, 0, true),
      glyph('OP_IS', 8, 0, true),
      glyph('P_WIN', 9, 0, true),

      // 動かせる ORB IS STOP と、近くに落ちている P_PUSH
      glyph('N_ORB', 2, 2),
      glyph('OP_IS', 3, 2),
      glyph('P_STOP', 4, 2),
      glyph('P_PUSH', 4, 5),

      // 右側の壁と、狭い通路を塞ぐ赤い玉
      obj('OBJ_WALL', 6, 1),
      obj('OBJ_WALL', 6, 2),
      obj('OBJ_WALL', 6, 3),
      obj('OBJ_ORB', 6, 4),
      obj('OBJ_WALL', 6, 5),
      obj('OBJ_WALL', 6, 6),
      obj('OBJ_WALL', 6, 7),

      obj('OBJ_SELF', 2, 5),
      obj('OBJ_STAR', 9, 4),
    ],
  },

  // =========================================================================
  // 04 - Subject: 主語を入れ替えて ORB IS WIN を作る！
  // =========================================================================
  {
    id: 4,
    code: '04',
    title: '04 - Subject',
    width: 11,
    height: 8,
    entities: [
      glyph('N_SELF', 1, 0, true),
      glyph('OP_IS', 2, 0, true),
      glyph('P_YOU', 3, 0, true),

      glyph('N_WALL', 5, 0, true),
      glyph('OP_IS', 6, 0, true),
      glyph('P_STOP', 7, 0, true),

      // 動かせる STAR IS WIN と、落ちている N_ORB
      glyph('N_STAR', 3, 2),
      glyph('OP_IS', 4, 2),
      glyph('P_WIN', 5, 2),
      glyph('N_ORB', 3, 5),

      // 星は完全密室、赤い玉は手前にある！
      ...wallBox(7, 2, 10, 5),
      obj('OBJ_STAR', 9, 3),
      obj('OBJ_ORB', 5, 6),
      obj('OBJ_SELF', 2, 4),
    ],
  },

  // =========================================================================
  // 05 - Negation: 否定 OP_NOT で WALL IS NOT STOP を作る！
  // =========================================================================
  {
    id: 5,
    code: '05',
    title: '05 - Negation',
    width: 11,
    height: 8,
    entities: [
      glyph('N_SELF', 1, 0, true),
      glyph('OP_IS', 2, 0, true),
      glyph('P_YOU', 3, 0, true),

      // 固定の WALL IS STOP！これを打ち消すには NOT が必要！
      glyph('N_WALL', 4, 0, true),
      glyph('OP_IS', 5, 0, true),
      glyph('P_STOP', 6, 0, true),

      glyph('N_STAR', 7, 0, true),
      glyph('OP_IS', 8, 0, true),
      glyph('P_WIN', 9, 0, true),

      // 打ち消し文のパーツ: N_WALL, OP_IS, [空き], P_STOP と OP_NOT
      glyph('N_WALL', 2, 3),
      glyph('OP_IS', 3, 3),
      glyph('P_STOP', 5, 3),
      glyph('OP_NOT', 4, 5),

      // 完全密室の星
      ...wallBox(7, 2, 10, 5),
      obj('OBJ_STAR', 9, 3),
      obj('OBJ_SELF', 2, 5),
    ],
  },

  // =========================================================================
  // 06 - Surface: 沈む水 (SINK) を浮遊 (FLOAT) で渡る！
  // =========================================================================
  {
    id: 6,
    code: '06',
    title: '06 - Surface',
    width: 11,
    height: 8,
    entities: [
      glyph('N_SELF', 1, 0, true),
      glyph('OP_IS', 2, 0, true),
      glyph('P_YOU', 3, 0, true),

      glyph('N_WATER', 4, 0, true),
      glyph('OP_IS', 5, 0, true),
      glyph('P_SINK', 6, 0, true),

      glyph('N_STAR', 7, 0, true),
      glyph('OP_IS', 8, 0, true),
      glyph('P_WIN', 9, 0, true),

      // 組み立て用: N_SELF OP_IS P_FLOAT
      glyph('N_SELF', 2, 3),
      glyph('OP_IS', 3, 3),
      glyph('P_FLOAT', 4, 5),

      // 縦一列の川
      obj('OBJ_WATER', 6, 1),
      obj('OBJ_WATER', 6, 2),
      obj('OBJ_WATER', 6, 3),
      obj('OBJ_WATER', 6, 4),
      obj('OBJ_WATER', 6, 5),
      obj('OBJ_WATER', 6, 6),
      obj('OBJ_WATER', 6, 7),

      obj('OBJ_SELF', 2, 5),
      obj('OBJ_STAR', 9, 4),
    ],
  },

  // =========================================================================
  // 07 - Conjunction: 並列 OP_AND で SELF IS YOU AND FLOAT！
  // =========================================================================
  {
    id: 7,
    code: '07',
    title: '07 - Conjunction',
    width: 11,
    height: 8,
    entities: [
      glyph('N_WATER', 1, 0, true),
      glyph('OP_IS', 2, 0, true),
      glyph('P_SINK', 3, 0, true),

      glyph('N_STAR', 7, 0, true),
      glyph('OP_IS', 8, 0, true),
      glyph('P_WIN', 9, 0, true),

      // OP_IS はこれ1個だけ！崩すと動けなくなるので右に AND FLOAT を繋ぐ！
      glyph('N_SELF', 1, 3, true),
      glyph('OP_IS', 2, 3, true),
      glyph('P_YOU', 3, 3, true),

      glyph('OP_AND', 4, 5),
      glyph('P_FLOAT', 5, 5),

      // 縦一列の川
      obj('OBJ_WATER', 7, 1),
      obj('OBJ_WATER', 7, 2),
      obj('OBJ_WATER', 7, 3),
      obj('OBJ_WATER', 7, 4),
      obj('OBJ_WATER', 7, 5),
      obj('OBJ_WATER', 7, 6),
      obj('OBJ_WATER', 7, 7),

      obj('OBJ_SELF', 2, 6),
      obj('OBJ_STAR', 9, 4),
    ],
  },

  // =========================================================================
  // 08 - Condition: 位置条件 OP_ON (ORB ON WATER IS WIN)
  // =========================================================================
  {
    id: 8,
    code: '08',
    title: '08 - Condition',
    width: 11,
    height: 8,
    entities: [
      glyph('N_SELF', 1, 0, true),
      glyph('OP_IS', 2, 0, true),
      glyph('P_YOU', 3, 0, true),

      // 固定の条件付き勝利ルール: ORB ON WATER IS WIN！
      glyph('N_ORB', 5, 0, true),
      glyph('OP_ON', 6, 0, true),
      glyph('N_WATER', 7, 0, true),
      glyph('OP_IS', 8, 0, true),
      glyph('P_WIN', 9, 0, true),

      // 動かせる ORB IS PUSH（水の上に乗せたあと、これを崩して玉に乗るとクリア！）
      glyph('N_ORB', 2, 2),
      glyph('OP_IS', 3, 2),
      glyph('P_PUSH', 4, 2),

      obj('OBJ_SELF', 2, 5),
      obj('OBJ_ORB', 4, 5),
      obj('OBJ_WATER', 8, 5),
    ],
  },

  // =========================================================================
  // 09 - Mirror Dialect: 逆語順マーカー OP_REV（右→左読み方言！）
  // =========================================================================
  {
    id: 9,
    code: '09',
    title: '09 - Mirror Dialect',
    isMirrorArea: true,
    width: 11,
    height: 8,
    entities: [
      glyph('N_SELF', 1, 0, true),
      glyph('OP_IS', 2, 0, true),
      glyph('P_YOU', 3, 0, true),

      // 逆語順で WALL IS STOP が成立中！（OP_REVだけ押せる！）
      glyph('P_STOP', 1, 2, true),
      glyph('OP_IS', 2, 2, true),
      glyph('N_WALL', 3, 2, true),
      glyph('OP_REV', 4, 2),

      // まだ OP_REV が付いていない逆語順の STAR IS WIN！
      glyph('P_WIN', 1, 5, true),
      glyph('OP_IS', 2, 5, true),
      glyph('N_STAR', 3, 5, true),

      // 完全密室の星
      ...wallBox(7, 2, 10, 5),
      obj('OBJ_STAR', 9, 3),
      obj('OBJ_SELF', 5, 4),
    ],
  },

  // =========================================================================
  // 10 - Babel Cross: 逆語順(横) × 通常語順(縦) の十字クロス！
  // =========================================================================
  {
    id: 10,
    code: '10',
    title: '10 - Babel Cross',
    isMirrorArea: true,
    width: 11,
    height: 8,
    entities: [
      glyph('N_SELF', 0, 0, true),
      glyph('OP_IS', 1, 0, true),
      glyph('P_YOU', 2, 0, true),

      glyph('N_WALL', 3, 0, true),
      glyph('OP_IS', 4, 0, true),
      glyph('P_STOP', 5, 0, true),

      glyph('N_WATER', 6, 0, true),
      glyph('OP_IS', 7, 0, true),
      glyph('P_SINK', 8, 0, true),

      glyph('N_STAR', 8, 7, true),
      glyph('OP_IS', 9, 7, true),
      glyph('P_WIN', 10, 7, true),

      // 交差点の骨組み（固定部分）：
      // 横（右→左）： [P_FLOAT] [OP_IS] [N_SELF] [OP_REV] -> SELF IS FLOAT
      // 縦（上→下）： [N_WALL] / [OP_IS] / [OP_NOT] / [P_STOP] -> WALL IS NOT STOP
      glyph('P_FLOAT', 2, 3, true),
      glyph('OP_IS', 3, 3, true),
      glyph('N_SELF', 4, 3, true),

      glyph('N_WALL', 3, 2, true),
      glyph('P_STOP', 3, 5, true),

      // 動かせる2つの鍵記号：OP_REV を (5,3) へ、OP_NOT を (3,4) へ！
      glyph('OP_REV', 5, 5),
      glyph('OP_NOT', 2, 4),

      // 川＋壁の二重防衛の向こうに星！
      obj('OBJ_WATER', 7, 1),
      obj('OBJ_WATER', 7, 2),
      obj('OBJ_WATER', 7, 3),
      obj('OBJ_WATER', 7, 4),
      obj('OBJ_WATER', 7, 5),
      obj('OBJ_WATER', 7, 6),

      obj('OBJ_WALL', 8, 1),
      obj('OBJ_WALL', 8, 2),
      obj('OBJ_WALL', 8, 3),
      obj('OBJ_WALL', 8, 4),
      obj('OBJ_WALL', 8, 5),
      obj('OBJ_WALL', 8, 6),

      obj('OBJ_STAR', 9, 4),
      obj('OBJ_SELF', 1, 5),
    ],
  },
];
