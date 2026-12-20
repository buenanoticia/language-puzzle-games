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
  private undoStack: GridState[] = [];
  private effects: VisualEffect[] = [];
  private globalDiscovered = new Set<string>();

  constructor(stageId = 1) {
    this.state = this.createInitialState(stageId);
  }

  public getState(): GridState {
    return this.state;
  }

  public getStageDefinition(stageId = this.state.stageId): StageDefinition {
    return STAGES.find((s) => s.id === stageId) ?? STAGES[0];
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
    this.undoStack = [];
    this.effects = [];
    this.state = this.createInitialState(stageId);
  }

  public reset(): void {
    this.loadStage(this.state.stageId);
  }

  public undo(): boolean {
    const prev = this.undoStack.pop();
    if (!prev) return false;
    this.state = prev;
    this.state.lastSound = 'UNDO';
    return true;
  }

  private saveUndoSnapshot(): void {
    this.undoStack.push(structuredClone(this.state));
    if (this.undoStack.length > 500) {
      this.undoStack.shift();
    }
  }

  private createInitialState(stageId: number): GridState {
    const def = this.getStageDefinition(stageId);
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
    // 通行不可エンティティを優先して返す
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
      t === 'CHASM'
    ) {
      return false;
    }
    if (t === 'TOXIC' && !state.toxicDiluted) return false;
    if (t === 'GATE' && !state.gatesOpen) return false;
    return true;
  }

  private isTilePassableForPlayer(state: GridState, x: number, y: number): boolean {
    if (!this.inBounds(state, x, y)) return false;
    const t = state.tiles[y][x];
    if (t === 'SOLID_WALL' || t === 'FLAME_WALL' || t === 'OLD_WALL') return false;
    if (t === 'TOXIC' && !state.toxicDiluted) return false;
    if (t === 'CHASM' && !state.player.isHermit) return false;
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

  /**
   * プレイヤーの移動（＋押し＋挟み込み合体＋連動ユニット「男」移動）
   */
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
        // 押せない場合でも、連動ユニット「男」がいるなら男だけ動かせるように試す！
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

      // 押し先のチェック
      const px = nx + dx;
      const py = ny + dy;
      const behindEnt = this.entityAt(this.state, px, py);

      if (behindEnt && !getKanjiInfo(behindEnt.char).passable) {
        // 押し先に別の漢字がある -> 合体判定！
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
      // 通常移動
      if (!this.isTilePassableForPlayer(this.state, nx, ny)) {
        // 連動ユニット「男」がいるなら男だけ試す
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
      // 連動ユニット「男」も同方向へ1マス移動（ただし今合体したばかりのターンは除く）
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

    // 合体先は targetEnt の座標に誕生する
    targetEnt.char = resultChar;
    targetEnt.isHard = false;
    targetEnt.isHeavyIron = false;
    targetEnt.role = resultChar === '男' ? 'STRONG_UNIT' : undefined;

    // movingEnt は消滅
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
        // 男は重い「鉄の岩」でも押せる！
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

  /**
   * 隣接する合成漢字の分解オプション一覧を取得（空間チェック付き）
   */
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

      // 分解先の空きマス候補を探す（layoutに応じた優先方向）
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
      id: `k_split_${Date.now()}_${Math.random()}`,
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
    // 1. 「明」があるか（暗闇ステージの照明）
    const hasLight = state.entities.some((e) => e.char === '明');
    const wasLit = state.isLit;
    state.isLit = !state.isDarkBase || hasLight;
    if (emitEffects && !wasLit && state.isLit) {
      const lightEnt = state.entities.find((e) => e.char === '明')!;
      this.pushEffect(lightEnt.x, lightEnt.y, '夜明け！☀', '#d97706');
    }

    // 2. 「淡」があるか（毒沼を薄める）
    const hasDilute = state.entities.some((e) => e.char === '淡');
    if (hasDilute && !state.toxicDiluted) {
      state.toxicDiluted = true;
      if (emitEffects) {
        const ent = state.entities.find((e) => e.char === '淡')!;
        this.pushEffect(ent.x, ent.y, '毒沼が薄まった！', '#0d9488');
      }
    }

    // 3. 「泉」があると燃える炎の壁（FLAME_WALL）をすべて消火！
    const springEnt = state.entities.find((e) => e.char === '泉');
    if (springEnt) {
      let extinguished = false;
      for (let y = 0; y < state.height; y++) {
        for (let x = 0; x < state.width; x++) {
          if (state.tiles[y][x] === 'FLAME_WALL') {
            state.tiles[y][x] = 'FLOOR';
            extinguished = true;
            if (emitEffects) {
              this.pushEffect(x, y, '消火！💧', '#0284c7');
            }
          }
        }
      }
      if (extinguished && emitEffects) {
        state.lastSound = 'EFFECT';
      }
    }

    // 4. 「古」が隣接する OLD_WALL（古い石垣）を風化崩壊！
    for (const ent of state.entities) {
      if (ent.char !== '古') continue;
      for (const d of ORTHO_DIRS) {
        const nx = ent.x + DIR_DELTA[d].dx;
        const ny = ent.y + DIR_DELTA[d].dy;
        if (this.inBounds(state, nx, ny) && state.tiles[ny][nx] === 'OLD_WALL') {
          state.tiles[ny][nx] = 'FLOOR';
          if (emitEffects) {
            state.lastSound = 'EFFECT';
            this.pushEffect(nx, ny, '風化崩壊！', '#78716c');
          }
        }
      }
    }

    // 5. 「仙」が誕生するとプレイヤーが浮遊能力（isHermit）を獲得！
    const hasHermit = state.entities.some((e) => e.char === '仙');
    if (hasHermit && !state.player.isHermit) {
      state.player.isHermit = true;
      if (emitEffects) {
        const ent = state.entities.find((e) => e.char === '仙')!;
        this.pushEffect(ent.x, ent.y, '仙人の術！☁', '#7c3aed');
      }
    }

    // 6. スイッチ判定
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
    state.gatesOpen = switchesOk;

    // 7. ゴール判定
    if (state.tiles[state.player.y][state.player.x] === 'GOAL') {
      state.won = true;
      state.lastSound = 'WIN';
      if (emitEffects) {
        this.pushEffect(state.player.x, state.player.y, '見事！', '#b91c1c');
      }
    }
  }
}
