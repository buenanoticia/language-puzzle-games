import { describe, it, expect } from 'vitest';
import { STAGES } from './stages';
import { solveWordStageBFS } from './solver';
import { isValidWord } from './words';

describe('ONE LETTER WORLD — 全99ステージ構造＆BFSクリア検証', () => {
  it('ステージ数が正確に99問あり、IDが1〜99の連番であること', () => {
    expect(STAGES.length).toBe(99);
    STAGES.forEach((stage, idx) => {
      expect(stage.id).toBe(idx + 1);
      expect(stage.code).toBe(`A-${String(idx + 1).padStart(2, '0')}`);
    });
  });

  it('全99問のレイアウトが11x8で、壁上配置・重複座標・未定義単語がないこと', () => {
    const errors: string[] = [];

    for (const s of STAGES) {
      if (s.layout.length !== 8) {
        errors.push(`Stage ${s.id} (${s.title}): height=${s.layout.length} !== 8`);
        continue;
      }
      for (let y = 0; y < 8; y++) {
        if (s.layout[y].length !== 11) {
          errors.push(`Stage ${s.id} (${s.title}): row ${y} len=${s.layout[y].length} !== 11`);
        }
      }

      const tileAt = (x: number, y: number) => s.layout[y]?.[x];
      if (tileAt(s.playerStart.x, s.playerStart.y) === '#') {
        errors.push(`Stage ${s.id} (${s.title}): player on wall (${s.playerStart.x},${s.playerStart.y})`);
      }

      const entCoords = new Set<string>();
      for (const e of s.entities) {
        if (!isValidWord(e.word)) {
          errors.push(`Stage ${s.id} (${s.title}): invalid word '${e.word}'`);
        }
        if (tileAt(e.x, e.y) === '#') {
          errors.push(`Stage ${s.id} (${s.title}): entity ${e.word} on wall (${e.x},${e.y})`);
        }
        const key = `${e.x},${e.y}`;
        if (entCoords.has(key)) {
          errors.push(`Stage ${s.id} (${s.title}): duplicate entity at (${key})`);
        }
        entCoords.add(key);
        if (e.x === s.playerStart.x && e.y === s.playerStart.y) {
          errors.push(`Stage ${s.id} (${s.title}): entity ${e.word} overlaps player at (${key})`);
        }
      }

      const letCoords = new Set<string>();
      for (const l of s.letters) {
        if (tileAt(l.x, l.y) === '#') {
          errors.push(`Stage ${s.id} (${s.title}): letter ${l.char} on wall (${l.x},${l.y})`);
        }
        const key = `${l.x},${l.y}`;
        if (letCoords.has(key)) {
          errors.push(`Stage ${s.id} (${s.title}): duplicate letter at (${key})`);
        }
        letCoords.add(key);
      }
    }

    expect(errors).toEqual([]);
  });

  it('全99問がBFS自動ソルバーで100%クリア可能であること', () => {
    const failures: string[] = [];
    for (const s of STAGES) {
      const res = solveWordStageBFS(s, 100000);
      if (res.status !== 'SOLVED') {
        failures.push(
          `Stage ${s.id} (${s.title}): ${res.status} (states=${res.exploredStates}, ${res.elapsedMs}ms)`
        );
      }
    }
    expect(failures).toEqual([]);
  }, 120000);
});
