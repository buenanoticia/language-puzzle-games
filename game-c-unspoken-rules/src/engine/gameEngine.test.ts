import { describe, expect, it } from 'vitest';
import { GlyphGameEngine } from './gameEngine';
import { Direction } from './types';

function moveSeq(engine: GlyphGameEngine, dirs: Direction[]): void {
  for (const d of dirs) {
    engine.move(d);
  }
}

describe('UNSPOKEN RULES — 全10ステージ完全クリア＆解読ノート検証', () => {
  it('01 - Awakening: 基本ルールで星へ到達', () => {
    const engine = new GlyphGameEngine(1);
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'RIGHT']);
    expect(engine.getState().won).toBe(true);
  });

  it('02 - Break: WALL IS STOP を崩して壁をすり抜ける', () => {
    const engine = new GlyphGameEngine(2);
    // (2,5) -> (2,3) の N_WALL を上へ押して文を崩す！
    moveSeq(engine, ['UP', 'UP']);
    // 壁をすり抜けて星(8,3)へ！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT']);
    expect(engine.getState().won).toBe(true);
  });

  it('03 - Motion: P_PUSH を入れて ORB IS PUSH にする', () => {
    const engine = new GlyphGameEngine(3);
    // まず (4,2) の P_STOP を上へ押してどかす
    moveSeq(engine, ['RIGHT', 'RIGHT', 'UP', 'UP', 'UP']); // P_STOP(4,1), 自分(4,2)
    // (4,5) の P_PUSH を上へ押して (4,2) へ入れる！
    moveSeq(engine, ['LEFT', 'DOWN', 'DOWN', 'DOWN', 'DOWN', 'RIGHT', 'UP', 'UP', 'UP']);
    // いま ORB IS PUSH 成立！赤い玉(6,4)を押して星(9,4)へ！
    moveSeq(engine, ['DOWN', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT']);
    expect(engine.getState().won).toBe(true);
  });

  it('04 - Subject: N_ORB を入れて ORB IS WIN を作る', () => {
    const engine = new GlyphGameEngine(4);
    // N_STAR(3,2)を上にどかす -> (2,4)->(3,4)->(3,3)->UPでN_STAR(3,1)
    moveSeq(engine, ['RIGHT', 'UP', 'UP']);
    // 下へ戻り N_ORB(3,5) を (3,2) へ押し上げる -> ORB IS WIN 成立！
    moveSeq(engine, ['LEFT', 'DOWN', 'DOWN', 'DOWN', 'DOWN', 'RIGHT', 'UP', 'UP', 'UP']);
    // 手前の赤い玉(5,6)へ触れてクリア！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'DOWN', 'DOWN', 'DOWN']);
    expect(engine.getState().won).toBe(true);
  });

  it('05 - Negation: OP_NOT を入れて WALL IS NOT STOP を作る', () => {
    const engine = new GlyphGameEngine(5);
    // OP_NOT(4,5) を (4,3) へ押し上げる！
    moveSeq(engine, ['DOWN', 'RIGHT', 'RIGHT', 'UP', 'UP']);
    // 固定の WALL IS STOP が打ち消され、(4,4)から右へ壁をすり抜けて星(9,3)へ！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'UP']);
    expect(engine.getState().won).toBe(true);
  });

  it('06 - Surface: SELF IS FLOAT を作って水を渡る', () => {
    const engine = new GlyphGameEngine(6);
    // P_FLOAT(4,5) を (4,3) へ押し上げる！
    moveSeq(engine, ['DOWN', 'RIGHT', 'RIGHT', 'UP', 'UP']);
    // 水の川(x=6)を浮いて渡り星(9,4)へ！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT']);
    expect(engine.getState().won).toBe(true);
  });

  it('07 - Conjunction: SELF IS YOU AND FLOAT を連結して水を渡る', () => {
    const engine = new GlyphGameEngine(7);
    // OP_AND(4,5) を (4,3) へ、P_FLOAT(5,5) を (5,3) へ押し上げる！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'UP', 'UP']); // OP_AND(4,3), 自分(4,4)
    moveSeq(engine, ['DOWN', 'DOWN', 'RIGHT', 'UP', 'UP']); // P_FLOAT(5,3), 自分(5,4)
    // 川(x=7)を浮いて渡って星(9,4)へ！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'RIGHT']);
    expect(engine.getState().won).toBe(true);
  });

  it('08 - Condition: ORB を WATER の上に乗せて ORB ON WATER IS WIN を起動！', () => {
    const engine = new GlyphGameEngine(8);
    // 赤い玉(4,5)を右の水(8,5)の上へ押す！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT']); // ORB(8,5), 自分(7,5)
    // 戻って ORB IS PUSH (2..4,2) を1マス押して崩す
    moveSeq(engine, ['LEFT', 'LEFT', 'LEFT', 'UP', 'UP', 'UP']); // P_PUSH(4,1)へ押して崩す！
    // 光っている赤い玉(8,5)の上に乗ってクリア！
    moveSeq(engine, ['DOWN', 'DOWN', 'DOWN', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT']);
    expect(engine.getState().won).toBe(true);
  });

  it('09 - Mirror Dialect: 逆語順マーカー OP_REV を移動して壁解除＆勝利起動！', () => {
    const engine = new GlyphGameEngine(9);
    // OP_REV(4,2) を上から (4,5) へ押し下げる！
    moveSeq(engine, ['UP', 'UP', 'UP', 'LEFT', 'DOWN', 'DOWN', 'DOWN']);
    // WALL IS STOP が解除され、同時に [P_WIN][OP_IS][N_STAR][OP_REV] -> STAR IS WIN 起動！
    // 壁をすり抜けて星(9,3)へ！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'UP']);
    expect(engine.getState().won).toBe(true);
  });

  it('10 - Babel Cross: 逆語順(横) × 通常語順(縦) の二言語クロス！', () => {
    const engine = new GlyphGameEngine(10);
    // 1. OP_NOT(2,4) を右へ1マス押して (3,4) へ！ -> 縦読み WALL IS NOT STOP 成立！
    moveSeq(engine, ['UP', 'RIGHT']); // OP_NOT(3,4), 自分(2,4)
    // 2. OP_REV(5,5) を上へ2マス押して (5,3) へ！ -> 横逆読み SELF IS FLOAT 成立！
    moveSeq(engine, ['DOWN', 'DOWN', 'RIGHT', 'RIGHT', 'RIGHT', 'UP', 'UP']); // OP_REV(5,3), 自分(5,4)
    // 3. 水(x=7)も壁(x=8)も突破して星(9,4)へ！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'RIGHT']);
    expect(engine.getState().won).toBe(true);
  });

  it('解読ノート：3語正解が揃うと自動で一括確定される', () => {
    const engine = new GlyphGameEngine(1);
    expect(engine.assignIcon('N_SELF', 'ICON_SELF')).toEqual([]); // 1語目：まだ未確定
    expect(engine.assignIcon('OP_IS', 'ICON_IS')).toEqual([]); // 2語目：まだ未確定
    const confirmed = engine.assignIcon('P_YOU', 'ICON_YOU'); // 3語目：一括確定！
    expect(confirmed).toHaveLength(3);
    expect(engine.getConfirmedCount().confirmed).toBe(3);
  });
});
