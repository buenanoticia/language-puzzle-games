import {
  Direction,
  Entity,
  GlyphId,
  GridState,
  NotebookEntry,
  ObjectType,
  ParsedRule,
  PropGlyph,
  StageDefinition,
  VisualEffect,
} from './types';
import {
  ALL_OBJECT_TYPES,
  GLYPH_DEFINITIONS,
  isNounGlyph,
  NOUN_TO_OBJECT,
} from './glyphs';
import { STAGES } from './stages';

const DIR_DELTA: Record<Direction, { dx: number; dy: number }> = {
  UP: { dx: 0, dy: -1 },
  DOWN: { dx: 0, dy: 1 },
  LEFT: { dx: -1, dy: 0 },
  RIGHT: { dx: 1, dy: 0 },
};

export class GlyphGameEngine {
  private state: GridState;
  private undoStack: GridState[] = [];
  private effects: VisualEffect[] = [];
  private notebook = new Map<GlyphId, NotebookEntry>();

  constructor(stageId = 1) {
    this.state = this.createInitialState(stageId);
  }

  public getState(): GridState {
    return this.state;
  }

  public getStageDefinition(stageId = this.state.stageId): StageDefinition {
    return STAGES.find((s) => s.id === stageId) ?? STAGES[0];
  }

  public getNotebookEntries(): NotebookEntry[] {
    return Array.from(this.notebook.values());
  }

  public getNotebookEntry(glyphId: GlyphId): NotebookEntry | undefined {
    return this.notebook.get(glyphId);
  }

  public getConfirmedCount(): { confirmed: number; total: number } {
    const entries = this.getNotebookEntries();
    return {
      confirmed: entries.filter((e) => e.confirmed).length,
      total: entries.length,
    };
  }

  /**
   * 記号にピクトグラムを割り当て、3語以上正解が揃ったら自動確定！
   * 確定した記号ID一覧を返す
   */
  public assignIcon(glyphId: GlyphId, iconId: string | null): GlyphId[] {
    const entry = this.notebook.get(glyphId);
    if (!entry || entry.confirmed) return [];
    entry.assignedIcon = iconId;
    return this.checkBatchConfirmation();
  }

  public setMemo(glyphId: GlyphId, memo: string): void {
    const entry = this.notebook.get(glyphId);
    if (!entry) return;
    entry.memo = memo;
  }

  private checkBatchConfirmation(): GlyphId[] {
    const unconfirmed = this.getNotebookEntries().filter((e) => !e.confirmed);
    const correctOnes = unconfirmed.filter(
      (e) => e.assignedIcon !== null && e.assignedIcon === GLYPH_DEFINITIONS[e.glyphId].correctIcon
    );

    // 3語以上正解、または残り未確定が2語以下で全問正解したら確定！
    if (
      correctOnes.length >= 3 ||
      (unconfirmed.length > 0 && unconfirmed.length <= 2 && correctOnes.length === unconfirmed.length)
    ) {
      for (const e of correctOnes) {
        e.confirmed = true;
      }
      this.state.lastSound = 'CONFIRM';
      return correctOnes.map((e) => e.glyphId);
    }
    return [];
  }

  public getEffects(): VisualEffect[] {
    const now = Date.now();
    this.effects = this.effects.filter((e) => now - e.createdAt < 900);
    return this.effects;
  }

  private pushEffect(x: number, y: number, symbol: string, color = '#ca8a04'): void {
    this.effects.push({ x, y, symbol, color, createdAt: Date.now() });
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
    if (this.undoStack.length > 500) this.undoStack.shift();
  }

  private createInitialState(stageId: number): GridState {
    const def = this.getStageDefinition(stageId);
    const entities: Entity[] = def.entities.map((e, idx) => ({
      ...e,
      id: `g_${idx}`,
      facing: 'RIGHT',
    }));

    // 登場した記号を解読ノートに登録
    for (const ent of entities) {
      if (ent.kind === 'GLYPH' && ent.glyphId && !this.notebook.has(ent.glyphId)) {
        this.notebook.set(ent.glyphId, {
          glyphId: ent.glyphId,
          assignedIcon: null,
          memo: '',
          confirmed: false,
        });
      }
    }

    const state: GridState = {
      stageId: def.id,
      width: def.width,
      height: def.height,
      isMirrorArea: Boolean(def.isMirrorArea),
      entities,
      activeRules: [],
      moves: 0,
      won: false,
      lost: false,
      lastSound: 'NONE',
    };

    state.activeRules = this.parseAllRules(state);
    return state;
  }

  private inBounds(state: GridState, x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < state.width && y < state.height;
  }

  private entitiesAt(state: GridState, x: number, y: number): Entity[] {
    return state.entities.filter((e) => e.x === x && e.y === y);
  }

  // =========================================================================
  // 動的ルールパーサー（横・縦スキャン + OP_REV 逆語順対応！）
  // =========================================================================
  public parseAllRules(state: GridState): ParsedRule[] {
    const rules: ParsedRule[] = [];

    // 1. 横方向スキャン
    for (let y = 0; y < state.height; y++) {
      let run: Entity[] = [];
      for (let x = 0; x <= state.width; x++) {
        const g =
          x < state.width
            ? state.entities.find((e) => e.kind === 'GLYPH' && e.x === x && e.y === y)
            : undefined;
        if (g) {
          run.push(g);
        } else {
          if (run.length >= 3) {
            rules.push(...this.parseGlyphRun(run));
          }
          run = [];
        }
      }
    }

    // 2. 縦方向スキャン
    for (let x = 0; x < state.width; x++) {
      let run: Entity[] = [];
      for (let y = 0; y <= state.height; y++) {
        const g =
          y < state.height
            ? state.entities.find((e) => e.kind === 'GLYPH' && e.x === x && e.y === y)
            : undefined;
        if (g) {
          run.push(g);
        } else {
          if (run.length >= 3) {
            rules.push(...this.parseGlyphRun(run));
          }
          run = [];
        }
      }
    }

    return rules;
  }

  private parseGlyphRun(run: Entity[]): ParsedRule[] {
    // 端（または列内）に OP_REV が含まれていれば逆語順（右→左／下→上）で解析！
    const hasRev = run.some((e) => e.glyphId === 'OP_REV');
    const tokens = hasRev
      ? [...run].reverse().filter((e) => e.glyphId !== 'OP_REV')
      : run;

    const results: ParsedRule[] = [];

    // OP_IS の位置ごとに文を解析
    for (let isIdx = 1; isIdx < tokens.length - 1; isIdx++) {
      if (tokens[isIdx].glyphId !== 'OP_IS') continue;

      // 左辺（主語句）を isIdx - 1 から遡って抽出
      const leftResult = this.parseLeftSubject(tokens, isIdx - 1);
      if (!leftResult || leftResult.subjects.length === 0) continue;

      // 右辺（述語句）を isIdx + 1 から前方へ抽出
      const rightResult = this.parseRightPredicates(tokens, isIdx + 1);
      if (rightResult.predicates.length === 0) continue;

      const usedCells = [
        ...leftResult.cells,
        { x: tokens[isIdx].x, y: tokens[isIdx].y },
        ...rightResult.cells,
      ];
      if (hasRev) {
        for (const r of run) {
          if (r.glyphId === 'OP_REV') usedCells.push({ x: r.x, y: r.y });
        }
      }

      for (const pred of rightResult.predicates) {
        results.push({
          subjects: leftResult.subjects,
          conditionOn: leftResult.conditionOn,
          prop: pred.prop,
          negatedProp: pred.negated,
          reversed: hasRev,
          cells: usedCells,
        });
      }
    }

    return results;
  }

  private parseLeftSubject(
    tokens: Entity[],
    endIdx: number
  ): { subjects: ObjectType[]; conditionOn?: ObjectType; cells: Array<{ x: number; y: number }> } | null {
    const cells: Array<{ x: number; y: number }> = [];
    let idx = endIdx;
    let conditionOn: ObjectType | undefined;

    // 末尾が `NOUN OP_ON NOUN` パターンか確認
    if (
      idx >= 2 &&
      tokens[idx].glyphId &&
      isNounGlyph(tokens[idx].glyphId!) &&
      tokens[idx - 1].glyphId === 'OP_ON' &&
      tokens[idx - 2].glyphId &&
      isNounGlyph(tokens[idx - 2].glyphId!)
    ) {
      conditionOn = NOUN_TO_OBJECT[tokens[idx].glyphId as keyof typeof NOUN_TO_OBJECT];
      cells.push(
        { x: tokens[idx].x, y: tokens[idx].y },
        { x: tokens[idx - 1].x, y: tokens[idx - 1].y }
      );
      idx -= 2;
    }

    const subjects: ObjectType[] = [];
    while (idx >= 0) {
      const g = tokens[idx].glyphId;
      if (!g || !isNounGlyph(g)) break;
      const objType = NOUN_TO_OBJECT[g];
      cells.push({ x: tokens[idx].x, y: tokens[idx].y });

      // 直前に OP_NOT があるか？（主語否定：〜以外すべて）
      if (idx - 1 >= 0 && tokens[idx - 1].glyphId === 'OP_NOT') {
        cells.push({ x: tokens[idx - 1].x, y: tokens[idx - 1].y });
        for (const t of ALL_OBJECT_TYPES) {
          if (t !== objType) subjects.push(t);
        }
        idx -= 2;
      } else {
        subjects.push(objType);
        idx -= 1;
      }

      // さらに前に OP_AND があれば継続
      if (idx >= 0 && tokens[idx].glyphId === 'OP_AND') {
        cells.push({ x: tokens[idx].x, y: tokens[idx].y });
        idx -= 1;
      } else {
        break;
      }
    }

    if (subjects.length === 0) return null;
    return { subjects: Array.from(new Set(subjects)), conditionOn, cells };
  }

  private parseRightPredicates(
    tokens: Entity[],
    startIdx: number
  ): {
    predicates: Array<{ prop: PropGlyph; negated: boolean }>;
    cells: Array<{ x: number; y: number }>;
  } {
    const predicates: Array<{ prop: PropGlyph; negated: boolean }> = [];
    const cells: Array<{ x: number; y: number }> = [];
    let idx = startIdx;

    while (idx < tokens.length) {
      let negated = false;
      if (tokens[idx].glyphId === 'OP_NOT' && idx + 1 < tokens.length) {
        negated = true;
        cells.push({ x: tokens[idx].x, y: tokens[idx].y });
        idx += 1;
      }

      const g = tokens[idx]?.glyphId;
      if (!g || GLYPH_DEFINITIONS[g].category !== 'PROP') break;
      predicates.push({ prop: g as PropGlyph, negated });
      cells.push({ x: tokens[idx].x, y: tokens[idx].y });
      idx += 1;

      if (idx < tokens.length && tokens[idx].glyphId === 'OP_AND') {
        cells.push({ x: tokens[idx].x, y: tokens[idx].y });
        idx += 1;
      } else {
        break;
      }
    }

    return { predicates, cells };
  }

  /**
   * あるエンティティが現在持っている性質集合（位置条件・否定をすべて考慮）
   */
  public getEntityProps(state: GridState, ent: Entity): Set<PropGlyph> {
    const props = new Set<PropGlyph>();
    if (ent.kind === 'GLYPH') {
      if (!ent.locked) props.add('P_PUSH');
      else props.add('P_STOP');
      return props;
    }

    const objType = ent.objType!;
    const negated = new Set<PropGlyph>();

    for (const rule of state.activeRules) {
      if (!rule.subjects.includes(objType)) continue;
      if (rule.conditionOn) {
        const hasBase = state.entities.some(
          (other) =>
            other.id !== ent.id &&
            other.kind === 'OBJECT' &&
            other.objType === rule.conditionOn &&
            other.x === ent.x &&
            other.y === ent.y
        );
        if (!hasBase) continue;
      }

      if (rule.negatedProp) {
        negated.add(rule.prop);
      } else {
        props.add(rule.prop);
      }
    }

    for (const n of negated) {
      props.delete(n);
    }
    return props;
  }

  private hasProp(state: GridState, ent: Entity, prop: PropGlyph): boolean {
    return this.getEntityProps(state, ent).has(prop);
  }

  // =========================================================================
  // 移動・押し出し・相互作用処理
  // =========================================================================
  public move(dir: Direction): boolean {
    if (this.state.won || this.state.lost) return false;

    const youEntities = this.state.entities.filter(
      (e) => e.kind === 'OBJECT' && this.hasProp(this.state, e, 'P_YOU')
    );
    if (youEntities.length === 0) {
      this.state.lastSound = 'BLOCKED';
      return false;
    }

    const { dx, dy } = DIR_DELTA[dir];
    // 移動方向の先頭側から順に処理
    const ordered = [...youEntities].sort((a, b) => {
      if (dx !== 0) return (b.x - a.x) * dx;
      return (b.y - a.y) * dy;
    });

    const prevRuleCount = this.state.activeRules.length;
    this.saveUndoSnapshot();

    let anyMoved = false;
    let anyPushed = false;

    for (const ent of ordered) {
      ent.facing = dir;
      if (this.tryPushMove(ent, dx, dy)) {
        anyMoved = true;
        // 押した先で他エンティティが動いていればPUSH音
        if (this.lastTryPushed) anyPushed = true;
      }
    }

    if (!anyMoved) {
      this.undoStack.pop();
      this.state.lastSound = 'BLOCKED';
      return false;
    }

    this.state.moves += 1;
    this.state.activeRules = this.parseAllRules(this.state);
    this.resolveInteractions();

    if (this.state.won) {
      this.state.lastSound = 'WIN';
    } else if (this.state.activeRules.length !== prevRuleCount) {
      this.state.lastSound = 'RULE';
    } else {
      this.state.lastSound = anyPushed ? 'PUSH' : 'MOVE';
    }

    return true;
  }

  private lastTryPushed = false;

  private tryPushMove(mover: Entity, dx: number, dy: number): boolean {
    this.lastTryPushed = false;
    const chain: Entity[] = [mover];
    let cx = mover.x + dx;
    let cy = mover.y + dy;

    while (true) {
      if (!this.inBounds(this.state, cx, cy)) return false;
      const cellEnts = this.entitiesAt(this.state, cx, cy);

      // STOP があれば進めない
      if (cellEnts.some((e) => this.hasProp(this.state, e, 'P_STOP'))) {
        return false;
      }

      // PUSH があれば連鎖に追加
      const pushables = cellEnts.filter((e) => this.hasProp(this.state, e, 'P_PUSH'));
      if (pushables.length > 0) {
        for (const p of pushables) {
          if (!chain.includes(p)) chain.push(p);
        }
        this.lastTryPushed = true;
        cx += dx;
        cy += dy;
        continue;
      }

      break;
    }

    for (const item of chain) {
      item.x += dx;
      item.y += dy;
    }
    return true;
  }

  private resolveInteractions(): void {
    const toRemove = new Set<string>();

    // 1. SINK チェック（同じ浮遊状態のもの同士が重なると両方沈む！）
    for (const e of this.state.entities) {
      if (e.kind !== 'OBJECT' || !this.hasProp(this.state, e, 'P_SINK')) continue;
      const sinkFloat = this.hasProp(this.state, e, 'P_FLOAT');
      const others = this.entitiesAt(this.state, e.x, e.y).filter(
        (o) => o.id !== e.id && this.hasProp(this.state, o, 'P_FLOAT') === sinkFloat
      );
      if (others.length > 0) {
        toRemove.add(e.id);
        for (const o of others) toRemove.add(o.id);
        this.pushEffect(e.x, e.y, '⚓', '#0284c7');
        this.state.lastSound = 'SINK';
      }
    }

    // 2. DEFEAT チェック
    for (const e of this.state.entities) {
      if (e.kind !== 'OBJECT' || !this.hasProp(this.state, e, 'P_DEFEAT')) continue;
      const dFloat = this.hasProp(this.state, e, 'P_FLOAT');
      const victims = this.entitiesAt(this.state, e.x, e.y).filter(
        (o) =>
          o.id !== e.id &&
          this.hasProp(this.state, o, 'P_YOU') &&
          this.hasProp(this.state, o, 'P_FLOAT') === dFloat
      );
      for (const v of victims) {
        toRemove.add(v.id);
        this.pushEffect(v.x, v.y, '☠', '#b91c1c');
      }
    }

    if (toRemove.size > 0) {
      this.state.entities = this.state.entities.filter((e) => !toRemove.has(e.id));
      this.state.activeRules = this.parseAllRules(this.state);
    }

    // 3. WIN チェック（YOU と WIN が同じマスにあればクリア！）
    const youList = this.state.entities.filter(
      (e) => e.kind === 'OBJECT' && this.hasProp(this.state, e, 'P_YOU')
    );
    const winList = this.state.entities.filter(
      (e) => e.kind === 'OBJECT' && this.hasProp(this.state, e, 'P_WIN')
    );

    for (const y of youList) {
      if (winList.some((w) => w.x === y.x && w.y === y.y)) {
        this.state.won = true;
        this.pushEffect(y.x, y.y, '★', '#ca8a04');
        return;
      }
    }

    if (youList.length === 0) {
      this.state.lost = true;
    }
  }
}
