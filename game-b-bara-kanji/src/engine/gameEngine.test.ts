import { describe, expect, it } from 'vitest';
import { KanjiGameEngine } from './gameEngine';
import { STAGES } from './stages';
import { Direction } from './types';

function moveSeq(engine: KanjiGameEngine, dirs: Direction[]): void {
  for (const d of dirs) {
    engine.move(d);
  }
}

function doSplit(engine: KanjiGameEngine, char: string): void {
  const opts = engine.getAvailableSplits();
  const found = opts.find((o) => o.char === char);
  if (!found) {
    throw new Error(`Split "${char}" not available. Options: ${opts.map((o) => o.label).join(', ')}`);
  }
  engine.executeSplit(found);
}

describe('バラ漢字 — 全10ステージ完全クリア検証', () => {
  it('全ステージのマップサイズが 11x8 で統一されている', () => {
    for (const s of STAGES) {
      expect(s.layout.length).toBe(8);
      for (const row of s.layout) {
        expect(row.length).toBe(11);
      }
    }
  });

  it('第一問: 夜明け (日＋月＝明)', () => {
    const engine = new KanjiGameEngine(1);
    expect(engine.getState().isLit).toBe(false);
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT']); // 日(3,3)を右の月(5,3)へ押し当て「明」誕生！
    expect(engine.getState().isLit).toBe(true);
    moveSeq(engine, ['UP', 'UP', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'DOWN', 'DOWN', 'DOWN', 'DOWN', 'LEFT']);
    expect(engine.getState().won).toBe(true);
  });

  it('第二問: 岩を割る (岩→山＋石)', () => {
    const engine = new KanjiGameEngine(2);
    moveSeq(engine, ['RIGHT', 'RIGHT']); // (4,3) 岩(5,3)の隣
    doSplit(engine, '岩'); // 山(5,2)と石(5,3)に上下分解！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'DOWN', 'DOWN', 'RIGHT']); // 石をどかして(8,5)ゴールへ
    expect(engine.getState().won).toBe(true);
  });

  it('第三問: 木陰の休息 (林→木＋木、木＋人＝休)', () => {
    const engine = new KanjiGameEngine(3);
    moveSeq(engine, ['RIGHT']); // (2,3) 林(3,3)の隣
    doSplit(engine, '林'); // 木(3,3)と木(4,3)
    // 左の木(3,3)を下にどかしてから、右の木(4,3)を敵「人」(7,3)へ押し当てる！
    moveSeq(engine, ['UP', 'RIGHT', 'DOWN']); // 木(3,3)を(3,4)へ、自分(3,3)
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT']); // 木(4,3)を(7,3)人へ押し当て「休」誕生！
    expect(engine.getState().entities.some((e) => e.char === '休')).toBe(true);
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT']); // 休(7,3)をすり抜けて(9,3)ゴールへ
    expect(engine.getState().won).toBe(true);
  });

  it('第四問: 光とすき間 (明→日＋月、門＋日＝間)', () => {
    const engine = new KanjiGameEngine(4);
    expect(engine.getState().isLit).toBe(true);
    moveSeq(engine, ['RIGHT']); // (2,3) 明(3,3)の隣
    doSplit(engine, '明'); // 日(3,3)と月(4,3) -> 暗闇に！
    expect(engine.getState().isLit).toBe(false);
    // 月(4,3)を下にどかす
    moveSeq(engine, ['UP', 'RIGHT', 'RIGHT', 'DOWN']); // 月(4,3)を(4,4)へ、自分(4,3)
    // 日(3,3)の左(2,3)へ戻って門(6,3)へ押し込む！
    moveSeq(engine, ['UP', 'LEFT', 'LEFT', 'DOWN', 'RIGHT', 'RIGHT', 'RIGHT']); // 日を門(6,3)へ押し込み「間」
    expect(engine.getState().entities.some((e) => e.char === '間')).toBe(true);
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'RIGHT']); // 間(6,3)をすり抜けて(9,3)へ
    expect(engine.getState().won).toBe(true);
  });

  it('第五問: 囚われの番人 (口＋人＝囚 → スイッチ)', () => {
    const engine = new KanjiGameEngine(5);
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT']); // 口(3,3)を人(5,3)へ押し被せて「囚」(5,3)に！
    expect(engine.getState().entities.some((e) => e.char === '囚')).toBe(true);
    moveSeq(engine, ['UP', 'RIGHT', 'DOWN', 'DOWN']); // 囚を(5,5)へ
    moveSeq(engine, ['LEFT', 'DOWN', 'RIGHT']); // 囚をS(6,5)へ！
    expect(engine.getState().gatesOpen).toBe(true);
    moveSeq(engine, ['UP', 'UP', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT']); // GATE(7,3)抜け(9,3)ゴールへ
    expect(engine.getState().won).toBe(true);
  });

  it('第六問: 薄まる毒沼 (火＋火＝炎、水＋炎＝淡)', () => {
    const engine = new KanjiGameEngine(6);
    moveSeq(engine, ['DOWN', 'RIGHT', 'RIGHT', 'RIGHT', 'UP', 'UP']); // 炎(4,1)誕生！
    expect(engine.getState().entities.some((e) => e.char === '炎')).toBe(true);
    moveSeq(engine, ['LEFT', 'LEFT', 'LEFT', 'UP', 'RIGHT', 'RIGHT']); // 淡(4,1)誕生！
    expect(engine.getState().toxicDiluted).toBe(true);
    moveSeq(engine, ['DOWN', 'DOWN', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT']);
    expect(engine.getState().won).toBe(true);
  });

  it('第七問: 怪力無双 (田＋力＝男 → 連動で鉄の岩を押す)', () => {
    const engine = new KanjiGameEngine(7);
    // 力(3,4)を上の田(3,2)へ押し当て「男」(3,2)を誕生させる！自分(3,3)
    moveSeq(engine, ['RIGHT', 'UP', 'UP']);
    expect(engine.getState().entities.some((e) => e.char === '男')).toBe(true);
    // 下(3,4)→右(4,4)で自分を壁の下に潜らせ、UPで男だけを(3,2)へ戻す！
    moveSeq(engine, ['DOWN', 'RIGHT', 'UP']);
    // そこから右へ4回動くと、連動した男(3,2)が鉄の岩(6,2)をスイッチS(8,2)へ押し込む！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'RIGHT']);
    expect(engine.getState().gatesOpen).toBe(true);
    // そのまま開いたGATE(7,5)を抜けてゴール(9,5)へ！
    moveSeq(engine, ['DOWN', 'RIGHT', 'RIGHT', 'RIGHT']);
    expect(engine.getState().won).toBe(true);
  });

  it('第八問: 風化する壁 (十＋口＝古 → 石垣崩壊)', () => {
    const engine = new KanjiGameEngine(8);
    // 口(3,4)を上へ押して十(3,2)と合体させ「古」(3,2)に！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'UP', 'UP']);
    expect(engine.getState().entities.some((e) => e.char === '古')).toBe(true);
    // 古(3,2)を(3,3)へ下げてから右の石垣O(6,3)の隣(5,3)へ運ぶ！
    moveSeq(engine, ['LEFT', 'UP', 'UP', 'RIGHT', 'DOWN']); // 古(3,3)
    moveSeq(engine, ['LEFT', 'DOWN', 'RIGHT', 'RIGHT', 'RIGHT']); // 古(5,3) -> O(6,3)風化崩壊！
    expect(engine.getState().tiles[3][6]).toBe('FLOOR');
    // 古をさらに右(7,3)へ押してから回り込んで(9,3)ゴールへ！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'UP', 'RIGHT', 'RIGHT', 'DOWN', 'RIGHT']);
    expect(engine.getState().won).toBe(true);
  });

  it('第九問: 湧き水と仙人 (白＋水＝泉 消火 → 岩分解→山＋人＝仙 谷渡り)', () => {
    const engine = new KanjiGameEngine(9);
    // 水(2,4)を白(2,2)へ上押し -> 泉(2,2)誕生、炎の壁F(3,3)が消火！
    moveSeq(engine, ['RIGHT', 'UP', 'UP']);
    expect(engine.getState().tiles[3][3]).toBe('FLOOR');
    // 岩(5,3)の左(4,3)から分解 -> 山(5,2), 石(5,3)
    moveSeq(engine, ['RIGHT', 'RIGHT']);
    doSplit(engine, '岩');
    // 石(5,3)を右(6,3)へ押す -> 自分(5,3)
    moveSeq(engine, ['RIGHT']);
    // 上から回り込んで山(5,2)を(5,5)まで3マス押し下げる -> 自分(5,4)
    moveSeq(engine, ['LEFT', 'UP', 'UP', 'RIGHT', 'DOWN', 'DOWN', 'DOWN']);
    // 左(4,5)へ回って山(5,5)を分身の人(6,5)へ押し当て「仙」誕生！
    moveSeq(engine, ['LEFT', 'DOWN', 'RIGHT']);
    expect(engine.getState().player.isHermit).toBe(true);
    // 深い谷(x=7)を空飛んで(9,3)ゴールへ！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT', 'UP', 'UP', 'RIGHT']);
    expect(engine.getState().won).toBe(true);
  });

  it('第十問: 漢字創世 (全コンボ: 林分解→休→炎→淡→明分解→間)', () => {
    const engine = new KanjiGameEngine(10);
    expect(engine.getState().isLit).toBe(true);
    // 1. 林(2,3)を分解 -> 木(2,3), 木(3,3)
    doSplit(engine, '林');
    // 木(2,3)を下にどかす -> (1,3)->(1,2)->(2,2)->DOWNで木(2,3)を(2,4)へ、自分(2,3)
    moveSeq(engine, ['UP', 'RIGHT', 'DOWN']);
    // そのまま右の(3,3)の木を敵「人」(4,3)へ押し当て「休」に！
    moveSeq(engine, ['RIGHT']);
    expect(engine.getState().entities.some((e) => e.char === '休')).toBe(true);
    // 2. 下エリアへ進み、火(5,4)と火(5,6)を合体して「炎」に！
    // まず(3,3)->(4,3休)->(5,3)から火(5,4)を下に押して火(5,6)と合体 -> 炎(5,6)誕生！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'DOWN', 'DOWN']);
    expect(engine.getState().entities.some((e) => e.char === '炎')).toBe(true);
    // 3. 水(3,6)の左(2,6)へ回り、水(3,6)を右へ押して炎(5,6)と合体 -> 「淡」誕生で毒沼薄まる！
    moveSeq(engine, ['LEFT', 'LEFT', 'LEFT', 'DOWN', 'RIGHT', 'RIGHT']);
    expect(engine.getState().toxicDiluted).toBe(true);
    // 4. (5,2)の「明」を分解 -> 日(5,2), 月(6,2)（暗闇に！）
    moveSeq(engine, ['RIGHT', 'UP', 'UP', 'UP', 'LEFT']); // (4,3休)->いや淡が(5,6)なので(4,6)->UP(4,5)->RIGHT(5,5)->UP(5,4)->UP(5,3)
    engine.reset();
    // 1. 林(2,3)分解 -> 木(2,3), 木(3,3)
    doSplit(engine, '林');
    moveSeq(engine, ['UP', 'RIGHT', 'DOWN', 'RIGHT']); // 木(2,3)を(2,4)へどかし、木(3,3)を人(4,3)へ押し当て「休」に！
    expect(engine.getState().entities.some((e) => e.char === '休')).toBe(true);
    // 2. 火(5,4)を火(5,6)へ下押し -> 「炎」(5,6)
    moveSeq(engine, ['RIGHT', 'RIGHT', 'DOWN', 'DOWN']);
    expect(engine.getState().entities.some((e) => e.char === '炎')).toBe(true);
    // 3. 水(3,6)を炎(5,6)へ右押し -> 「淡」(5,6) で毒沼薄まる！
    moveSeq(engine, ['LEFT', 'LEFT', 'LEFT', 'DOWN', 'RIGHT', 'RIGHT']);
    expect(engine.getState().toxicDiluted).toBe(true);
    // 4. 明(5,2)の下(5,3)へ行って分解 -> 日(5,2), 月(6,2)（暗闇に！）
    moveSeq(engine, ['UP', 'RIGHT', 'UP', 'UP']); // (4,6)->(4,5)->(5,5)->(5,4)->(5,3)
    doSplit(engine, '明');
    expect(engine.getState().isLit).toBe(false);
    // 5. 日(5,2)を(5,3)へ押し下げ、右の門(8,3)へ一直線に押し込んで「間」誕生！
    moveSeq(engine, ['RIGHT', 'UP', 'UP', 'UP', 'LEFT', 'DOWN']); // 月(6,2)の上を回り(5,1)から日(5,2)を(5,3)へ！
    moveSeq(engine, ['DOWN']); // 確認
    // もっと簡単：(5,3)->LEFT(4,3)->UP(4,2は壁なのでLEFT->UP->RIGHT->RIGHT->RIGHT!)
    // → 毒沼(x=6)は薄まって通れるので、(5,3)->RIGHT(6,3)->RIGHT(7,3)->UP(7,2)->UP(7,1)->LEFT(6,1)->LEFT(5,1)->DOWN(日(5,2)を(5,3)へ！)
    engine.reset();
    doSplit(engine, '林');
    moveSeq(engine, ['UP', 'RIGHT', 'DOWN', 'RIGHT']); // 休
    moveSeq(engine, ['RIGHT', 'RIGHT', 'DOWN', 'DOWN']); // 炎
    moveSeq(engine, ['LEFT', 'LEFT', 'LEFT', 'DOWN', 'RIGHT', 'RIGHT']); // 淡 (自分(4,6))
    moveSeq(engine, ['UP', 'RIGHT', 'UP', 'UP']); // (5,3) 明(5,2)の下
    doSplit(engine, '明'); // 日(5,2), 月(6,2)
    // (5,3)->(6,3)->(7,3)->(7,2)->(7,1)->(6,1)->(5,1) へ回り込み、下押しで日(5,2)を(5,3)へ！
    moveSeq(engine, ['RIGHT', 'RIGHT', 'UP', 'UP', 'LEFT', 'LEFT', 'DOWN']);
    // いま日(5,3)、自分(5,2)！左へ回り込む：(5,2)->(5,1)->(4,1)->(3,1)->(3,2)->(3,3)→いや(4,2)が壁なので(2,1)経由不要、(4,1)は空いてるが(4,2)が#。
    // だから(5,2)->(6,2は月なので押せる！)→ いや(5,2)の左は(4,2=#)、右は月(6,2)。月(6,2)を右(7,2)へ押す→自分(6,2)→(6,3)→(5,3)は日！
    // もっと楽に：(5,2)で分解する前に(5,3)じゃなくて(5,1)から下向きに分解するか、日(5,3)の左(4,3)へ回るために「休」(4,3)経由で戻るだけ！
    // (5,2)->RIGHT(月を7,2へ)->DOWN(6,3)->DOWN(6,4)->LEFT(5,4)->LEFT(4,4は#)→(5,5)->(4,5)->(3,5)->(3,4)->(3,3)->(4,3休)から日(5,3)を門(8,3)へ押し込む！
    moveSeq(engine, ['RIGHT', 'DOWN', 'DOWN', 'LEFT', 'DOWN', 'LEFT', 'LEFT', 'UP', 'UP', 'RIGHT', 'RIGHT', 'RIGHT', 'RIGHT']);
    expect(engine.getState().entities.some((e) => e.char === '間')).toBe(true);
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT']); // 間(8,3)をすり抜けてゴール(9,3)！
    expect(engine.getState().won).toBe(true);
  });

  it('Undo / Reset が正しく状態を巻き戻せる', () => {
    const engine = new KanjiGameEngine(1);
    moveSeq(engine, ['RIGHT', 'RIGHT', 'RIGHT']);
    expect(engine.getState().isLit).toBe(true);
    engine.undo();
    expect(engine.getState().isLit).toBe(false);
    engine.reset();
    expect(engine.getState().moves).toBe(0);
  });
});
