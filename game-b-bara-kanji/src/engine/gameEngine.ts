import {
  Direction,
  GridState,
  KanjiEntity,
  SplitOption,
  StageDefinition,
  VisualEffect,
} from './types';
import {
  findMergeRecipe,
  findSplitRecipe,
  getKanjiInfo,
  layoutLabel,
} from './kanjiData';
import { parseTileChar, STAGES } from './stages';

const DIR_DELTA: Record<Direction, { dx: number; dy: number }> = {
  UP: { dx: 0, dy: -1 },
  DOWN: { dx: 0, dy: 1 },
  LEFT: { dx: -1, dy: 0 },
  RIGHT: { dx: 1, dy: 0 },
};

const ORTHO_DIRS: Direction[] = ['UP', 'RIGHT', 'DOWN', 'LEFT'];

export class KanjiGameEngine {
  private state: GridState;
  private currentDef: StageDefinition;
  private undoStack: GridState[] = [];
  private effects: VisualEffect[] = [];
  private globalDiscovered = new Set<string>();
  private nextSplitId = 1;

  constructor(stageOrDef: number | StageDefinition = 1) {
    if (typeof stageOrDef === 'number') {
      this.currentDef = STAGES.find((s) => s.id === stageOrDef) ?? STAGES[0];
    } else {
      this.currentDef = structuredClone(stageOrDef);
    }
    this.state = this.createInitialState(this.currentDef);
  }

  public getState(): GridState {
    return this.state;
  }

  public getStageDefinition(): StageDefinition {
    return this.currentDef;
  }

  public getDiscoveredKanji(): string[] {
    return Array.from(this.globalDiscovered);
  }

  public getEffects(): VisualEffect[] {
    const now = Date.now();
    this.effects = this.effects.filter((e) => now - e.createdAt < 950);
    return this.effects;
  }

  private pushEffect(x: number, y: number, text: string, color = '#dc2626'): void {
    this.effects.push({ x, y, text, color, createdAt: Date.now() });
  }

  public loadStage(stageId: number): void {
    const def = STAGES.find((s) => s.id === stageId) ?? STAGES[0];
    this.loadCustomStage(def);
  }

  public loadCustomStage(def: StageDefinition): void {
    this.currentDef = structuredClone(def);
    this.undoStack = [];
    this.effects = [];
    this.nextSplitId = 1;
    this.state = this.createInitialState(this.currentDef);
  }

  public reset(): void {
    this.loadCustomStage(this.currentDef);
  }

  public undo(): boolean {
    const prev = this.undoStack.pop();
    if (!prev) return false;
    this.state = prev;
    this.state.lastSound = 'UNDO';
    return true;
  }

  /**
   * BFSソルバー向け：現在のGridStateを軽量複製＆復元（structuredCloneより数倍高速）
   */
  public exportState(): GridState {
    const s = this.state;
    return {
      stageId: s.stageId,
      width: s.width,
      height: s.height,
      tiles: s.tiles.map((row) => row.slice()),
      isDarkBase: s.isDarkBase,
      isLit: s.isLit,
      toxicDiluted: s.toxicDiluted,
      quicksandSolid: s.quicksandSolid,
      chasmBridged: s.chasmBridged,
      player: { ...s.player },
      entities: s.entities.map((e) => ({ ...e })),
      moves: s.moves,
      won: s.won,
      gatesOpen: s.gatesOpen,
      kanjiLog: [],
      discoveredKanji: [],
      lastSound: 'NONE',
    };
  }

  public importState(snapshot: GridState): void {
    this.state = {
      stageId: snapshot.stageId,
      width: snapshot.width,
      height: snapshot.height,
      tiles: snapshot.tiles.map((row) => row.slice()),
      isDarkBase: snapshot.isDarkBase,
      isLit: snapshot.isLit,
      toxicDiluted: snapshot.toxicDiluted,
      quicksandSolid: snapshot.quicksandSolid,
      chasmBridged: snapshot.chasmBridged,
      player: { ...snapshot.player },
      entities: snapshot.entities.map((e) => ({ ...e })),
      moves: snapshot.moves,
      won: snapshot.won,
      gatesOpen: snapshot.gatesOpen,
      kanjiLog: [],
      discoveredKanji: [],
      lastSound: 'NONE',
    };
    this.undoStack = [];
    this.effects = [];
  }

  /**
   * ソルバー探索モード時はUndoスナップショットやエフェクト生成を省略して高速化
   */
  public solverMode = false;

  private saveUndoSnapshot(): void {
    if (this.solverMode) return;
    this.undoStack.push(structuredClone(this.state));
    if (this.undoStack.length > 500) {
      this.undoStack.shift();
    }
  }

  private createInitialState(def: StageDefinition): GridState {
    const height = def.layout.length;
    const width = def.layout[0].length;
    const tiles = def.layout.map((row) =>
      row.split('').map((ch) => parseTileChar(ch))
    );

    const entities: KanjiEntity[] = def.entities.map((e, idx) => ({
      ...e,
      id: `k_${idx}`,
    }));

    for (const e of entities) {
      this.globalDiscovered.add(e.char);
    }

    const state: GridState = {
      stageId: def.id,
      width,
      height,
      tiles,
      isDarkBase: Boolean(def.isDark),
      isLit: !def.isDark,
      toxicDiluted: false,
      quicksandSolid: false,
      chasmBridged: false,
      player: {
        x: def.playerStart.x,
        y: def.playerStart.y,
        facing: 'RIGHT',
        isHermit: false,
      },
      entities,
      moves: 0,
      won: false,
      gatesOpen: false,
      kanjiLog: [],
      discoveredKanji: Array.from(this.globalDiscovered),
      lastSound: 'NONE',
    };

    this.evaluateWorld(state, false);
    return state;
  }

  private inBounds(state: GridState, x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < state.width && y < state.height;
  }

  private entityAt(state: GridState, x: number, y: number): KanjiEntity | undefined {
    const list = state.entities.filter((e) => e.x === x && e.y === y);
    const solid = list.find((e) => !getKanjiInfo(e.char).passable);
    return solid ?? list[0];
  }

  private isTilePassableForKanji(state: GridState, x: number, y: number): boolean {
    if (!this.inBounds(state, x, y)) return false;
    const t = state.tiles[y][x];
    if (
      t === 'SOLID_WALL' ||
      t === 'FLAME_WALL' ||
      t === 'OLD_WALL' ||
      t === 'VINE_WALL' ||
      t === 'FAKE_WALL'
    ) {
      return false;
    }
    if (t === 'CHASM' && !state.chasmBridged) return false;
    if (t === 'QUICKSAND' && !state.quicksandSolid) return false;
    if (t === 'TOXIC' && !state.toxicDiluted) return false;
    if (t === 'GATE' && !state.gatesOpen) return false;
    return true;
  }

  private isTilePassableForPlayer(state: GridState, x: number, y: number): boolean {
    if (!this.inBounds(state, x, y)) return false;
    const t = state.tiles[y][x];
    if (
      t === 'SOLID_WALL' ||
      t === 'FLAME_WALL' ||
      t === 'OLD_WALL' ||
      t === 'VINE_WALL' ||
      t === 'FAKE_WALL'
    ) {
      return false;
    }
    if (t === 'TOXIC' && !state.toxicDiluted) return false;
    if (t === 'QUICKSAND' && !state.quicksandSolid) return false;
    if (t === 'CHASM' && !state.player.isHermit && !state.chasmBridged) return false;
    if (t === 'GATE' && !state.gatesOpen) return false;
    return true;
  }

  private isPushableByPlayer(ent: KanjiEntity): boolean {
    if (ent.isHeavyIron) return false;
    if (ent.role === 'ENEMY' || ent.role === 'ALLY' || ent.role === 'STRONG_UNIT') {
      return false;
    }
    return getKanjiInfo(ent.char).pushable;
  }

  public move(dir: Direction): boolean {
    if (this.state.won) return false;

    const { dx, dy } = DIR_DELTA[dir];
    const nx = this.state.player.x + dx;
    const ny = this.state.player.y + dy;

    if (!this.inBounds(this.state, nx, ny)) {
      this.state.player.facing = dir;
      this.state.lastSound = 'BLOCKED';
      return false;
    }

    const targetEnt = this.entityAt(this.state, nx, ny);
    const axis: 'HORIZONTAL' | 'VERTICAL' =
      dir === 'LEFT' || dir === 'RIGHT' ? 'HORIZONTAL' : 'VERTICAL';

    let moved = false;
    let sound: GridState['lastSound'] = 'MOVE';

    if (targetEnt && !getKanjiInfo(targetEnt.char).passable) {
      if (!this.isPushableByPlayer(targetEnt)) {
        const hasStrong = this.state.entities.some((e) => e.role === 'STRONG_UNIT');
        if (hasStrong) {
          this.saveUndoSnapshot();
          this.state.player.facing = dir;
          const strongMoved = this.moveStrongUnits(dir);
          if (strongMoved) {
            this.state.moves += 1;
            this.state.lastSound = 'PUSH';
            this.evaluateWorld(this.state, true);
            return true;
          }
          this.undoStack.pop();
        }
        this.state.player.facing = dir;
        this.state.lastSound = 'BLOCKED';
        return false;
      }

      const px = nx + dx;
      const py = ny + dy;
      const behindEnt = this.entityAt(this.state, px, py);

      if (behindEnt && !getKanjiInfo(behindEnt.char).passable) {
        const firstChar = dir === 'RIGHT' || dir === 'DOWN' ? targetEnt.char : behindEnt.char;
        const secondChar = dir === 'RIGHT' || dir === 'DOWN' ? behindEnt.char : targetEnt.char;
        const recipe = findMergeRecipe(firstChar, secondChar, axis);

        if (recipe) {
          this.saveUndoSnapshot();
          this.state.player.facing = dir;
          this.performMerge(targetEnt, behindEnt, recipe.result);
          this.state.player.x = nx;
          this.state.player.y = ny;
          this.state.moves += 1;
          sound = 'MERGE';
          moved = true;
        } else {
          this.state.player.facing = dir;
          this.state.lastSound = 'BLOCKED';
          return false;
        }
      } else if (this.isTilePassableForKanji(this.state, px, py)) {
        this.saveUndoSnapshot();
        this.state.player.facing = dir;
        targetEnt.x = px;
        targetEnt.y = py;
        this.state.player.x = nx;
        this.state.player.y = ny;
        this.state.moves += 1;
        sound = 'PUSH';
        moved = true;
      } else {
        this.state.player.facing = dir;
        this.state.lastSound = 'BLOCKED';
        return false;
      }
    } else {
      if (!this.isTilePassableForPlayer(this.state, nx, ny)) {
        const hasStrong = this.state.entities.some((e) => e.role === 'STRONG_UNIT');
        if (hasStrong) {
          this.saveUndoSnapshot();
          this.state.player.facing = dir;
          const strongMoved = this.moveStrongUnits(dir);
          if (strongMoved) {
            this.state.moves += 1;
            this.state.lastSound = 'PUSH';
            this.evaluateWorld(this.state, true);
            return true;
          }
          this.undoStack.pop();
        }
        this.state.player.facing = dir;
        this.state.lastSound = 'BLOCKED';
        return false;
      }
      this.saveUndoSnapshot();
      this.state.player.facing = dir;
      this.state.player.x = nx;
      this.state.player.y = ny;
      this.state.moves += 1;
      moved = true;
    }

    if (moved) {
      if (sound !== 'MERGE') {
        this.moveStrongUnits(dir);
      }
      this.state.lastSound = sound;
      this.evaluateWorld(this.state, true);
    }

    return moved;
  }

  private performMerge(movingEnt: KanjiEntity, targetEnt: KanjiEntity, resultChar: string): void {
    const formula = `${movingEnt.char}＋${targetEnt.char}`;
    const info = getKanjiInfo(resultChar);

    targetEnt.char = resultChar;
    targetEnt.isHard = false;
    targetEnt.isHeavyIron = false;
    targetEnt.role = resultChar === '男' ? 'STRONG_UNIT' : undefined;

    this.state.entities = this.state.entities.filter((e) => e.id !== movingEnt.id);

    this.globalDiscovered.add(resultChar);
    this.state.discoveredKanji = Array.from(this.globalDiscovered);
    this.state.kanjiLog.unshift({
      kind: 'MERGE',
      formula,
      result: resultChar,
      meaning: info.meaning,
    });
    this.pushEffect(targetEnt.x, targetEnt.y, `${formula}＝${resultChar}！`, '#b91c1c');
  }

  private moveStrongUnits(dir: Direction): boolean {
    const { dx, dy } = DIR_DELTA[dir];
    let anyMoved = false;
    const strongs = this.state.entities.filter((e) => e.role === 'STRONG_UNIT');

    for (const unit of strongs) {
      const nx = unit.x + dx;
      const ny = unit.y + dy;
      if (!this.inBounds(this.state, nx, ny)) continue;
      if (this.state.player.x === nx && this.state.player.y === ny) continue;

      const blocker = this.entityAt(this.state, nx, ny);
      if (blocker && !getKanjiInfo(blocker.char).passable) {
        const px = nx + dx;
        const py = ny + dy;
        if (
          (blocker.isHeavyIron || getKanjiInfo(blocker.char).pushable) &&
          !this.entityAt(this.state, px, py) &&
          !(this.state.player.x === px && this.state.player.y === py) &&
          this.isTilePassableForKanji(this.state, px, py)
        ) {
          blocker.x = px;
          blocker.y = py;
          unit.x = nx;
          unit.y = ny;
          anyMoved = true;
        }
      } else if (this.isTilePassableForKanji(this.state, nx, ny)) {
        unit.x = nx;
        unit.y = ny;
        anyMoved = true;
      }
    }
    return anyMoved;
  }

  public getAvailableSplits(): SplitOption[] {
    if (this.state.won) return [];
    const px = this.state.player.x;
    const py = this.state.player.y;
    const orderedDirs = [
      this.state.player.facing,
      ...ORTHO_DIRS.filter((d) => d !== this.state.player.facing),
    ];

    const options: SplitOption[] = [];
    const seen = new Set<string>();

    for (const d of orderedDirs) {
      const ex = px + DIR_DELTA[d].dx;
      const ey = py + DIR_DELTA[d].dy;
      const ent = this.entityAt(this.state, ex, ey);
      if (!ent || seen.has(ent.id) || ent.isHard) continue;
      seen.add(ent.id);

      const recipe = findSplitRecipe(ent.char);
      if (!recipe) continue;

      const preferredOffsets: Array<{ ax: number; ay: number; bx: number; by: number }> =
        recipe.layout === 'HORIZONTAL'
          ? [
              { ax: ex, ay: ey, bx: ex + 1, by: ey },
              { ax: ex - 1, ay: ey, bx: ex, by: ey },
              { ax: ex, ay: ey - 1, bx: ex, by: ey },
              { ax: ex, ay: ey, bx: ex, by: ey + 1 },
            ]
          : recipe.layout === 'VERTICAL'
            ? [
                { ax: ex, ay: ey - 1, bx: ex, by: ey },
                { ax: ex, ay: ey, bx: ex, by: ey + 1 },
                { ax: ex - 1, ay: ey, bx: ex, by: ey },
                { ax: ex, ay: ey, bx: ex + 1, by: ey },
              ]
            : [
                { ax: ex, ay: ey, bx: ex + 1, by: ey },
                { ax: ex, ay: ey, bx: ex - 1, by: ey },
                { ax: ex, ay: ey, bx: ex, by: ey - 1 },
                { ax: ex, ay: ey, bx: ex, by: ey + 1 },
              ];

      for (const cand of preferredOffsets) {
        const extra =
          cand.ax === ex && cand.ay === ey
            ? { x: cand.bx, y: cand.by }
            : { x: cand.ax, y: cand.ay };

        if (
          this.isTilePassableForKanji(this.state, extra.x, extra.y) &&
          !this.entityAt(this.state, extra.x, extra.y) &&
          !(this.state.player.x === extra.x && this.state.player.y === extra.y)
        ) {
          options.push({
            entityId: ent.id,
            char: ent.char,
            partA: recipe.partA,
            partB: recipe.partB,
            layout: recipe.layout,
            targetPosA: { x: cand.ax, y: cand.ay },
            targetPosB: { x: cand.bx, y: cand.by },
            label: `✂ 分解(${layoutLabel(recipe.layout)}): ${ent.char} → ${recipe.partA} ＋ ${recipe.partB}`,
          });
          break;
        }
      }
    }

    return options;
  }

  public getSplitForEntity(entityId: string): SplitOption | undefined {
    return this.getAvailableSplits().find((o) => o.entityId === entityId);
  }

  public executeSplit(opt: SplitOption): boolean {
    if (this.state.won) return false;
    const ent = this.state.entities.find((e) => e.id === opt.entityId);
    if (!ent) return false;

    this.saveUndoSnapshot();

    ent.char = opt.partA;
    ent.x = opt.targetPosA.x;
    ent.y = opt.targetPosA.y;
    ent.role = undefined;

    this.state.entities.push({
      id: `k_split_${this.nextSplitId++}`,
      char: opt.partB,
      x: opt.targetPosB.x,
      y: opt.targetPosB.y,
    });

    this.globalDiscovered.add(opt.partA);
    this.globalDiscovered.add(opt.partB);
    this.state.discoveredKanji = Array.from(this.globalDiscovered);
    this.state.moves += 1;
    this.state.lastSound = 'SPLIT';
    this.state.kanjiLog.unshift({
      kind: 'SPLIT',
      formula: opt.char,
      result: `${opt.partA}＋${opt.partB}`,
      meaning: `${opt.char}を2つに分解`,
    });
    this.pushEffect(ent.x, ent.y, `✂ ${opt.partA}・${opt.partB}`, '#0369a1');
    this.evaluateWorld(this.state, true);
    return true;
  }

  private evaluateWorld(state: GridState, emitEffects: boolean): void {
    // 1. 「明」または「焚」で暗闇を照らす
    const lightEnt = state.entities.find((e) => e.char === '明' || e.char === '焚');
    const wasLit = state.isLit;
    state.isLit = !state.isDarkBase || Boolean(lightEnt);
    if (emitEffects && !wasLit && state.isLit && lightEnt) {
      this.pushEffect(lightEnt.x, lightEnt.y, '夜明け！☀', '#d97706');
    }

    // 2. 「淡」で毒沼を薄める
    const diluteEnt = state.entities.find((e) => e.char === '淡');
    if (diluteEnt && !state.toxicDiluted) {
      state.toxicDiluted = true;
      if (emitEffects) {
        this.pushEffect(diluteEnt.x, diluteEnt.y, '毒沼が薄まった！', '#0d9488');
      }
    }

    // 3. 「固」でぬかるみ（流砂）を固める
    const solidEnt = state.entities.find((e) => e.char === '固');
    if (solidEnt && !state.quicksandSolid) {
      state.quicksandSolid = true;
      if (emitEffects) {
        this.pushEffect(solidEnt.x, solidEnt.y, '足場が固まった！', '#b45309');
      }
    }

    // 4. 「森」で深い谷にツタ橋が架かる
    const forestEnt = state.entities.find((e) => e.char === '森');
    if (forestEnt && !state.chasmBridged) {
      state.chasmBridged = true;
      if (emitEffects) {
        this.pushEffect(forestEnt.x, forestEnt.y, '森のツタ橋！🌿', '#15803d');
      }
    }

    // 5. 「泉」で炎の壁をすべて消火
    if (state.entities.some((e) => e.char === '泉')) {
      for (let y = 0; y < state.height; y++) {
        for (let x = 0; x < state.width; x++) {
          if (state.tiles[y][x] === 'FLAME_WALL') {
            state.tiles[y][x] = 'FLOOR';
            if (emitEffects) {
              state.lastSound = 'EFFECT';
              this.pushEffect(x, y, '消火！💧', '#0284c7');
            }
          }
        }
      }
    }

    // 6. 「枯」または「焚」でイバラ壁（VINE_WALL）を除去
    if (state.entities.some((e) => e.char === '枯' || e.char === '焚')) {
      for (let y = 0; y < state.height; y++) {
        for (let x = 0; x < state.width; x++) {
          if (state.tiles[y][x] === 'VINE_WALL') {
            state.tiles[y][x] = 'FLOOR';
            if (emitEffects) {
              state.lastSound = 'EFFECT';
              this.pushEffect(x, y, 'イバラ消滅！', '#65a30d');
            }
          }
        }
      }
    }

    // 7. 「聞」または「信」で偽物の壁（FAKE_WALL）を見破って消滅
    if (state.entities.some((e) => e.char === '聞' || e.char === '信')) {
      for (let y = 0; y < state.height; y++) {
        for (let x = 0; x < state.width; x++) {
          if (state.tiles[y][x] === 'FAKE_WALL') {
            state.tiles[y][x] = 'FLOOR';
            if (emitEffects) {
              state.lastSound = 'EFFECT';
              this.pushEffect(x, y, '見破った！✨', '#4338ca');
            }
          }
        }
      }
    }

    // 8. 「雷」でステージ上の「鉄の岩」をすべて砕く！
    if (state.entities.some((e) => e.char === '雷')) {
      const hadIron = state.entities.some((e) => e.isHeavyIron);
      if (hadIron) {
        if (emitEffects) {
          for (const iron of state.entities.filter((e) => e.isHeavyIron)) {
            this.pushEffect(iron.x, iron.y, '落雷粉砕！⚡', '#ca8a04');
          }
          state.lastSound = 'EFFECT';
        }
        state.entities = state.entities.filter((e) => !e.isHeavyIron);
      }
    }

    // 9. 「古」が隣接する OLD_WALL を風化崩壊、「破」が隣接する OLD_WALL / VINE_WALL / 鉄の岩を破壊
    for (const ent of state.entities) {
      if (ent.char !== '古' && ent.char !== '破') continue;
      for (const d of ORTHO_DIRS) {
        const nx = ent.x + DIR_DELTA[d].dx;
        const ny = ent.y + DIR_DELTA[d].dy;
        if (!this.inBounds(state, nx, ny)) continue;
        if (state.tiles[ny][nx] === 'OLD_WALL') {
          state.tiles[ny][nx] = 'FLOOR';
          if (emitEffects) {
            state.lastSound = 'EFFECT';
            this.pushEffect(nx, ny, ent.char === '破' ? '粉砕！' : '風化崩壊！', '#78716c');
          }
        }
        if (ent.char === '破') {
          if (state.tiles[ny][nx] === 'VINE_WALL') {
            state.tiles[ny][nx] = 'FLOOR';
          }
          const iron = state.entities.find((e) => e.x === nx && e.y === ny && e.isHeavyIron);
          if (iron) {
            state.entities = state.entities.filter((e) => e.id !== iron.id);
            if (emitEffects) {
              state.lastSound = 'EFFECT';
              this.pushEffect(nx, ny, '鉄岩粉砕！', '#dc2626');
            }
          }
        }
      }
    }

    // 10. 「仙」で浮遊能力獲得
    const hermitEnt = state.entities.find((e) => e.char === '仙');
    if (hermitEnt && !state.player.isHermit) {
      state.player.isHermit = true;
      if (emitEffects) {
        this.pushEffect(hermitEnt.x, hermitEnt.y, '仙人の術！☁', '#7c3aed');
      }
    }

    // 11. スイッチ判定（「音」があると離れたスイッチ1個分の役割は持たず、純粋にスイッチ＋「音」が全封開放になるのも面白い！）
    let switchesOk = true;
    for (let y = 0; y < state.height; y++) {
      for (let x = 0; x < state.width; x++) {
        if (state.tiles[y][x] === 'SWITCH') {
          const ent = this.entityAt(state, x, y);
          const onPlayer = state.player.x === x && state.player.y === y;
          if (!ent && !onPlayer) {
            switchesOk = false;
          }
        }
      }
    }
    const hasSoundUnlock = state.entities.some((e) => e.char === '音');
    state.gatesOpen = switchesOk || hasSoundUnlock;

    // 12. ゴール判定（GOALタイル、または自力合成した「完」の上に乗ったらクリア！）
    const onGoalTile = state.tiles[state.player.y][state.player.x] === 'GOAL';
    const onKanEntity = state.entities.some(
      (e) => e.char === '完' && e.x === state.player.x && e.y === state.player.y
    );
    if (onGoalTile || onKanEntity) {
      state.won = true;
      state.lastSound = 'WIN';
      if (emitEffects) {
        this.pushEffect(state.player.x, state.player.y, '見事！', '#b91c1c');
      }
    }
  }
}
