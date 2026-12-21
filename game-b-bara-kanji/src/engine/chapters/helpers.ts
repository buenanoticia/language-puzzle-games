import { KanjiEntity, StageDefinition } from '../types';

export function toJaNum(id: number): string {
  const digits = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  if (id <= 0 || id > 99) return `第${id}問`;
  if (id < 10) return `第${digits[id]}問`;
  const tens = Math.floor(id / 10);
  const ones = id % 10;
  const tenPart = tens === 1 ? '十' : `${digits[tens]}十`;
  return `第${tenPart}${digits[ones]}問`;
}

export function makeStage(
  id: number,
  title: string,
  tag: string,
  parMoves: number,
  hints: [string, string, string],
  layout: string[],
  playerStart: [number, number],
  entities: Array<Omit<KanjiEntity, 'id'>>,
  isDark = false
): StageDefinition {
  return {
    id,
    jaNumber: toJaNum(id),
    title,
    tag,
    parMoves,
    isDark,
    hints,
    layout,
    playerStart: { x: playerStart[0], y: playerStart[1] },
    entities,
  };
}
