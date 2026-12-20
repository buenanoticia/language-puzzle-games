import { describe, expect, it } from 'vitest';
import { GameEngine } from './gameEngine';
import { STAGES } from './stages';
import { Direction } from './types';

function moveSeq(engine: GameEngine, dirs: Direction[]): void {
  for (const d of dirs) {
    engine.move(d);
  }
}

function doAction(engine: GameEngine, keyword: string): void {
  const actions = engine.getAvailableActions();
  const found = actions.find((a) => a.label.includes(keyword));
  if (!found) {
    throw new Error(
      `Action "${keyword}" not found. Available: ${actions.map((a) => a.label).join(', ')}`
    );
  }
  engine.executeAction(found);
}

describe('ONE LETTER WORLD — 全10ステージ完全クリア検証', () => {
  it('全ステージのマップ幅と高さが均一である', () => {
    for (const s of STAGES) {
      expect(s.layout.length).toBe(8);
      for (const row of s.layout) {
        expect(row.length).toBe(11);
      }
    }
  });

  it('Stage 1: First Shift (WALL -> BALL)', () => {
    const engine = new GameEngine(1);
    moveSeq(engine, ['RIGHT', 'RIGHT']); // B拾って (3,3) へ
    expect(engine.getState().held?.char).toBe('B');
    doAction(engine, 'BALL');
    expect(engine.getState().held?.char).toBe('W'); // 文字保存の法則！
    moveSeq(engine, ['RIGHT']); // BALLを押してS(9,3)へ転がす
    expect(engine.getState().gatesOpen).toBe(true);
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'DOWN', 'DOWN']);
    expect(engine.getState().won).toBe(true);
  });

  it('Stage 2: Chain Reaction (WALL -> BALL -> FIRE -> WIRE)', () => {
    const engine = new GameEngine(2);
    moveSeq(engine, ['RIGHT', 'RIGHT']); // B拾い (3,3)
    doAction(engine, 'BALL'); // W回収
    moveSeq(engine, ['RIGHT']); // BALLを右へ転がす
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'UP']); // (7,2) でFIREの下へ
    doAction(engine, 'WIRE'); // FIRE -> WIRE (F回収)
    expect(engine.getState().powerLit).toBe(true);
    expect(engine.getState().gatesOpen).toBe(true);
    moveSeq(engine, ['DOWN', 'RIGHT', 'DOWN', 'DOWN']);
    expect(engine.getState().won).toBe(true);
  });

  it('Stage 3: Feed the Beast (FIRE -> WIRE -> WOOD -> FOOD -> WOLF移動)', () => {
    const engine = new GameEngine(3);
    moveSeq(engine, ['RIGHT', 'RIGHT']); // W拾い (3,1)
    doAction(engine, 'WIRE'); // F回収
    moveSeq(engine, ['RIGHT', 'DOWN', 'DOWN', 'RIGHT', 'RIGHT', 'DOWN', 'DOWN']); // (6,5)でWOOD(7,5)の左隣へ
    doAction(engine, 'FOOD'); // WOOD -> FOOD -> WOLFが食べに動く！
    moveSeq(engine, ['UP', 'UP', 'RIGHT', 'RIGHT', 'RIGHT']); // (9,3) FLAGへ
    expect(engine.getState().won).toBe(true);
  });

  it('Stage 4: Cross & Wear (COAT -> BOAT -> 川渡り -> COAT -> 吹雪突破)', () => {
    const engine = new GameEngine(4);
    moveSeq(engine, ['RIGHT']); // B拾い (2,3)
    doAction(engine, 'BOAT'); // C回収
    expect(engine.getState().held?.char).toBe('C');
    // BOAT(3,3)を川(4,3)へ押し、乗って(5,3)へ渡り、右岸(6,3)へ降りる
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'RIGHT']);
    expect(engine.getState().player.x).toBe(6);
    // 右岸から水際のBOAT(5,3)にCを当ててCOATへ戻す
    doAction(engine, 'COAT');
    // 水上のCOATを着用！
    doAction(engine, '着る');
    expect(engine.getState().player.wearingCoat).toBe(true);
    // 吹雪(8,3)を抜けてFLAG(9,3)へ
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT']);
    expect(engine.getState().won).toBe(true);
  });

  it('Stage 5: Heavy Truth (HOLD -> COLD -> 凍結 -> G回収 -> GOLD -> 重スイッチ)', () => {
    const engine = new GameEngine(5);
    moveSeq(engine, ['RIGHT', 'RIGHT']); // C拾い (3,3)
    doAction(engine, 'COLD'); // HOLD -> COLD (H回収)、隣の水(5,3)が凍る！
    expect(engine.getState().tiles[3][5]).toBe('ICE_FLOOR');
    // COLD(4,3)を下に1マス押すために上から回り込む
    moveSeq(engine, ['UP', 'RIGHT', 'DOWN']); // COLDを(4,4)へ、自分は(4,3)
    // 氷を渡って対岸のG(8,3)へ
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'RIGHT']);
    engine.dropOrPickupLetter(); // HとGを交換！
    expect(engine.getState().held?.char).toBe('G');
    // 戻ってCOLD(4,4)をGOLDへ変身
    moveSeq(engine, ['LEFT', 'LEFT', 'LEFT', 'LEFT']); // (4,3)
    doAction(engine, 'GOLD');
    // 戻ってGOLD(4,4)を上のH(4,1)へ押すため下から回り込む
    moveSeq(engine, ['LEFT', 'DOWN', 'DOWN', 'RIGHT', 'UP', 'UP', 'UP']);
    expect(engine.getState().gatesOpen).toBe(true);
    // (4,2)から(4,3)へ降りて氷(5,3)を渡り、ゲート(8,5)を抜けFLAG(8,6)へ
    moveSeq(engine, ['DOWN', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'DOWN', 'DOWN', 'DOWN']);
    expect(engine.getState().won).toBe(true);
  });

  it('Stage 6: Three Letters (BAR -> CAR突進破壊 -> CAT -> BAT飛去)', () => {
    const engine = new GameEngine(6);
    moveSeq(engine, ['RIGHT']); // C拾い (2,3)
    doAction(engine, 'CAR'); // BAR -> CAR (B回収)、ヒビ壁(5,3)を壊して(7,3)まで突進！
    expect(engine.getState().tiles[3][5]).toBe('FLOOR');
    // CAR(7,3)をどかすため(6,3)->(6,2)->(7,2)へ回り込んで下に押す
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'UP', 'RIGHT', 'DOWN']);
    // 自分は(7,3)にいるので右隣のCAT(8,3)をBATへ！
    doAction(engine, 'BAT');
    moveSeq(engine, ['RIGHT', 'RIGHT']); // FLAG(9,3)へ
    expect(engine.getState().won).toBe(true);
  });

  it('Stage 7: Thorn & Lock (SWAP: LOCK/ROSE -> ROCK/LOSE)', () => {
    const engine = new GameEngine(7);
    // LOCK(3,3)を迂回してスワップ床X(4,3)へ
    moveSeq(engine, ['UP', 'RIGHT', 'RIGHT', 'RIGHT', 'DOWN']);
    doAction(engine, 'スワップ'); // LOCK->ROCK, ROSE->LOSE(消滅)
    // ROCK(3,3)を上(3,1)のSWITCHへ押すため(3,4)へ回り込む
    moveSeq(engine, ['DOWN', 'LEFT', 'UP', 'UP']);
    expect(engine.getState().gatesOpen).toBe(true);
    // トゲの消えた(5,3)を通ってGATE(8,4)->FLAG(8,5)へ
    moveSeq(engine, ['DOWN', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'DOWN', 'DOWN']);
    expect(engine.getState().won).toBe(true);
  });

  it('Stage 8: Cut to the Chase (TRAIN -> RAIN, STAIR -> STAR)', () => {
    const engine = new GameEngine(8);
    moveSeq(engine, ['RIGHT', 'RIGHT']); // 左ハサミ床K(3,3)へ
    doAction(engine, 'RAIN'); // TRAIN -> RAIN -> FIRE(5,3)消火！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT']); // 右ハサミ床K(8,3)へ
    doAction(engine, 'STAR'); // STAIR -> STAR（ゴール誕生）
    moveSeq(engine, ['UP']); // STAR(8,2)へ触れてクリア
    expect(engine.getState().won).toBe(true);
  });

  it('Stage 9: Add a Spark (ICE + M -> MICE が穴をくぐりスイッチを押す)', () => {
    const engine = new GameEngine(9);
    moveSeq(engine, ['RIGHT', 'UP', 'UP', 'UP']); // +M拾い (2,2) でICE(3,2)の隣へ
    expect(engine.getState().held?.isInsert).toBe(true);
    doAction(engine, 'MICE'); // ICE -> MICE、NARROW_HOLE(5,2)をくぐってS(8,2)へ！
    expect(engine.getState().gatesOpen).toBe(true);
    moveSeq(engine, ['DOWN', 'DOWN', 'DOWN', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT']); // GATE(5,5)を通ってFLAG(8,5)へ
    expect(engine.getState().won).toBe(true);
  });

  it('Stage 10: The Word Ladder (全6連鎖コンボ)', () => {
    const engine = new GameEngine(10);
    // 1. K(2,1)へ行ってTRAIN(2,2) -> RAIN (FIRE(2,4)消火)
    moveSeq(engine, ['UP', 'RIGHT']);
    doAction(engine, 'RAIN');
    // 2. B(1,5)を拾う
    moveSeq(engine, ['LEFT', 'DOWN', 'DOWN', 'RIGHT', 'DOWN', 'DOWN', 'LEFT']);
    expect(engine.getState().held?.char).toBe('B');
    // 3. WALL(5,3)の隣(4,3)へ行き BALLへ変身(W回収)して右へ転がす
    moveSeq(engine, ['RIGHT', 'UP', 'UP', 'UP', 'RIGHT', 'RIGHT', 'DOWN']);
    doAction(engine, 'BALL');
    moveSeq(engine, ['RIGHT']); // BALL転がる
    // 4. 魔法のFIRE(7,1)の下(7,2)へ行き WIREへ変身(F回収) -> 通電！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'UP']);
    doAction(engine, 'WIRE');
    expect(engine.getState().powerLit).toBe(true);
    // 5. WOOD(6,2)の隣(7,2)から FOODへ変身(W回収) -> WOLF(7,4)が食べに移動！
    doAction(engine, 'FOOD');
    // 6. 空いた(7,4)を通ってスワップ床X(7,5)へ
    moveSeq(engine, ['DOWN', 'DOWN', 'DOWN']);
    doAction(engine, 'スワップ'); // LOCK->ROCK(6,5), ROSE->LOSE(消滅)
    // 7. ROCK(6,5)を左のSWITCH(5,5)へ押す -> ゲート開門！
    moveSeq(engine, ['LEFT']);
    expect(engine.getState().gatesOpen).toBe(true);
    // 8. (8,5)->GATE(8,6)->FLAG(9,6)へ！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'DOWN', 'RIGHT']);
    expect(engine.getState().won).toBe(true);
  });

  it('Undo / Reset が正しく状態を巻き戻せる', () => {
    const engine = new GameEngine(1);
    moveSeq(engine, ['RIGHT', 'RIGHT']);
    doAction(engine, 'BALL');
    expect(engine.getState().held?.char).toBe('W');
    engine.undo();
    expect(engine.getState().held?.char).toBe('B');
    expect(engine.getState().entities.find((e) => e.word === 'WALL')).toBeDefined();
    engine.reset();
    expect(engine.getState().moves).toBe(0);
    expect(engine.getState().held).toBeNull();
  });
});
