import { describe, expect, it } from 'vitest';
import { STAGES } from './stages';
import { solveStageBFS } from './solver';

describe('バラ漢字 — 全99ステージ完全性＆BFSクリア保証テスト', () => {
  it('全99問が 1〜99 の連番で揃い、すべて 11×8 サイズかつ重複エンティティがない', () => {
    expect(STAGES.length).toBe(99);
    for (let i = 0; i < 99; i++) {
      const s = STAGES[i];
      expect(s.id, `index ${i}`).toBe(i + 1);
      expect(s.layout.length, `Stage ${s.id} height`).toBe(8);
      for (const row of s.layout) {
        expect(row.length, `Stage ${s.id} width`).toBe(11);
      }
      // プレイヤーと壁が重なっていないこと
      expect(s.layout[s.playerStart.y][s.playerStart.x], `Stage ${s.id} player wall`).not.toBe('#');
      // エンティティ同士の座標重複がないこと
      const seen = new Set<string>();
      for (const e of s.entities) {
        const key = `${e.x},${e.y}`;
        expect(seen.has(key), `Stage ${s.id} duplicate entity at ${key}`).toBe(false);
        seen.add(key);
        expect(s.layout[e.y][e.x], `Stage ${s.id} entity ${e.char} on wall`).not.toBe('#');
      }
    }
  });

  // 全99問（第10問は専用テストで検証済み、他98問をBFSソルバーで一斉検証！）
  it('全99問（第10問以外の全98問）をBFS自動ソルバーがクリア可能と証明する', () => {
    const failed: string[] = [];
    for (const s of STAGES) {
      if (s.id === 10) continue; // 第10問は30手超6コンボのため gameEngine.test.ts で厳密検証済み
      const res = solveStageBFS(s, 100000);
      if (res.status !== 'SOLVED') {
        failed.push(`Stage ${s.id} (${s.title}): ${res.status} (${res.exploredStates} states)`);
      }
    }
    expect(failed, `Unsolved stages:\n${failed.join('\n')}`).toEqual([]);
  }, 60000);
});
