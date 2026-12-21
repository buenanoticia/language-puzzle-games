import { describe, expect, it } from 'vitest';
import { solveStageBFS } from './solver';
import { STAGES } from './stages';
import { StageDefinition } from './types';

describe('バラ漢字 — BFS自動ソルバー検証', () => {
  it('公式ステージ 1〜9 を自動ソルバーがすべて最短手で解ける', () => {
    for (const stage of STAGES.slice(0, 9)) {
      const res = solveStageBFS(stage, 80000);
      expect(res.status, `Stage ${stage.id} (${stage.title})`).toBe('SOLVED');
      expect(res.steps.length).toBeGreaterThan(0);
    }
  });

  it('ゴールが壁で完全に塞がれた詰みステージを UNSOLVABLE として検出する', () => {
    const impossible: StageDefinition = {
      id: 98,
      jaNumber: '第九十八問',
      title: '詰みテスト',
      tag: 'テスト',
      parMoves: 5,
      hints: ['', '', ''],
      layout: [
        '###########',
        '#....#....#',
        '#....#....#',
        '#....#...*#',
        '#....#....#',
        '#....#....#',
        '#....#....#',
        '###########',
      ],
      playerStart: { x: 2, y: 3 },
      entities: [],
    };
    const res = solveStageBFS(impossible, 5000);
    expect(res.status).toBe('UNSOLVABLE');
  });

  it('新ギミック：宀＋元＝「完」で自力ゴール生成ステージを自動ソルバーが解ける', () => {
    const finale99: StageDefinition = {
      id: 99,
      jaNumber: '第九十九問',
      title: '免許皆伝・完の創世',
      tag: '最終問テスト',
      parMoves: 8,
      hints: ['ゴールがありません', '宀と元を上下に合体', '完を作って乗る'],
      layout: [
        '###########',
        '#.........#',
        '#.........#',
        '#.........#',
        '#.........#',
        '#.........#',
        '#.........#',
        '###########',
      ],
      playerStart: { x: 3, y: 5 },
      entities: [
        { char: '宀', x: 5, y: 2 },
        { char: '元', x: 5, y: 4 },
      ],
    };
    const res = solveStageBFS(finale99, 20000);
    expect(res.status).toBe('SOLVED');
    expect(res.steps.length).toBeLessThanOrEqual(10);
  });
});
