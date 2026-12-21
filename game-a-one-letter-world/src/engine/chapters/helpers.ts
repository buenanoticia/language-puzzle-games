import { LetterTile, StageDefinition, WordEntity } from '../types';

export const CHAPTER_RANGES = [
  { chapter: 1, label: 'Ch.1 (1-10): First Shifts — 基本の変身', from: 1, to: 10 },
  { chapter: 2, label: 'Ch.2 (11-20): Walls & Bells — 壁・通路・鐘', from: 11, to: 20 },
  { chapter: 3, label: 'Ch.3 (21-30): Weather & Elements — 天気と元素', from: 21, to: 30 },
  { chapter: 4, label: 'Ch.4 (31-40): Wild Creatures — 生き物と食', from: 31, to: 40 },
  { chapter: 5, label: 'Ch.5 (41-50): Letter Conservation — 文字保存連鎖', from: 41, to: 50 },
  { chapter: 6, label: 'Ch.6 (51-60): Swap Magic — 1文字スワップ床', from: 51, to: 60 },
  { chapter: 7, label: 'Ch.7 (61-70): Cut & Trim — ハサミ床（削除）', from: 61, to: 70 },
  { chapter: 8, label: 'Ch.8 (71-80): Insert Spark — 増字タイル（挿入）', from: 71, to: 80 },
  { chapter: 9, label: 'Ch.9 (81-90): Round Trips — 往復変身と持ち替え', from: 81, to: 90 },
  { chapter: 10, label: 'Ch.10 (91-99): Create GOAL — ゴール創世・最終章', from: 91, to: 99 },
];

export function makeStage(
  id: number,
  title: string,
  tag: string,
  parMoves: number,
  hints: [string, string, string],
  layout: string[],
  playerStart: [number, number],
  letters: Array<Omit<LetterTile, 'id'>>,
  entities: Array<Omit<WordEntity, 'id'>>
): StageDefinition {
  return {
    id,
    code: `A-${String(id).padStart(2, '0')}`,
    title,
    tag,
    parMoves,
    hints,
    layout,
    playerStart: { x: playerStart[0], y: playerStart[1] },
    letters,
    entities,
  };
}
