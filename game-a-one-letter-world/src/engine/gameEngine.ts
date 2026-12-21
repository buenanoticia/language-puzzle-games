import {
  ActionOption,
  Direction,
  GridState,
  StageDefinition,
  VisualEffect,
  WordEntity,
} from './types';
import { parseTileChar, STAGES } from './stages';
import {
  findCutCandidates,
  findInsertCandidates,
  findReplaceCandidates,
  findSwapCandidates,
  getWordDef,
  hasTag,
} from './words';

const DIR_DELTA: Record<Direction, { dx: number; dy: number }> = {
  UP: { dx: 0, dy: -1 },
  DOWN: { dx: 0, dy: 1 },
  LEFT: { dx: -1, dy: 0 },
  RIGHT: { dx: 1, dy: 0 },
};

const ORTHO_DIRS: Direction[] = ['UP', 'RIGHT', 'DOWN', 'LEFT'];

export class GameEngine {
  private state: GridState;
  private currentDef: StageDefinition;
  private undoStack: GridState[] = [];
  private effects: VisualEffect[] = [];
  private nextDropId = 1;
  public solverMode = false;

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

  public getEffects(): VisualEffect[] {
    const now = Date.now();
    this.effects = this.effects.filter((e) => now - e.createdAt < 950);
    return this.effects;
  }

  private pushEffect(effect: Omit<VisualEffect, 'createdAt'>): void {
    if (this.solverMode) return;
    this.effects.push({ ...effect, createdAt: Date.now() });
  }

  public loadStage(stageId: number): void {
    const def = STAGES.find((s) => s.id === stageId) ?? STAGES[0];
    this.loadCustomStage(def);
  }

  public loadCustomStage(def: StageDefinition): void {
    this.currentDef = structuredClone(def);
    this.undoStack = [];
    this.effects = [];
    this.nextDropId = 1;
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

  public exportState(): GridState {
    const s = this.state;
    return {
      stageId: s.stageId,
      width: s.width,
      height: s.height,
      tiles: s.tiles.map((row) => row.slice()),
      player: { ...s.player },
      held: s.held ? { ...s.held } : null,
      entities: s.entities.map((e) => ({ ...e })),
      letters: s.letters.map((l) => ({ ...l })),
      moves: s.moves,
      won: s.won,
      gatesOpen: s.gatesOpen,
      powerLit: s.powerLit,
      wordLog: [],
      lastSound: 'NONE',
    };
  }

  public importState(snapshot: GridState): void {
    this.state = {
      stageId: snapshot.stageId,
      width: snapshot.width,
      height: snapshot.height,
      tiles: snapshot.tiles.map((row) => row.slice()),
      player: { ...snapshot.player },
      held: snapshot.held ? { ...snapshot.held } : null,
      entities: snapshot.entities.map((e) => ({ ...e })),
      letters: snapshot.letters.map((l) => ({ ...l })),
      moves: snapshot.moves,
      won: snapshot.won,
      gatesOpen: snapshot.gatesOpen,
      powerLit: snapshot.powerLit,
      wordLog: [],
      lastSound: 'NONE',
    };
    this.undoStack = [];
    this.effects = [];
  }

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

    const state: GridState = {
      stageId: def.id,
      width,
      height,
      tiles,
      player: {
        x: def.playerStart.x,
        y: def.playerStart.y,
        facing: 'RIGHT',
        wearingCoat: false,
      },
      held: null,
      entities: def.entities.map((e, idx) => ({
        ...e,
        id: `e_${idx}`,
      })),
      letters: def.letters.map((l, idx) => ({
        ...l,
        id: `l_${idx}`,
      })),
      moves: 0,
      won: false,
      gatesOpen: false,
      powerLit: false,
      wordLog: [],
      lastSound: 'NONE',
    };

    this.evaluateWorld(state, false);
    return state;
  }

  private inBounds(state: GridState, x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < state.width && y < state.height;
  }

  private entityAt(state: GridState, x: number, y: number): WordEntity | undefined {
    const list = state.entities.filter((e) => e.x === x && e.y === y);
    const solid = list.find((e) => hasTag(e.word, 'SOLID') || hasTag(e.word, 'PUSH') || hasTag(e.word, 'GOAL'));
    return solid ?? list[0];
  }

  private isTilePassableForEntity(
    state: GridState,
    x: number,
    y: number,
    entity: WordEntity
  ): boolean {
    if (!this.inBounds(state, x, y)) return false;
    const tile = state.tiles[y][x];
    if (tile === 'SOLID_WALL' || tile === 'CRACKED_WALL') return false;
    if (tile === 'GATE' && !state.gatesOpen) return false;
    if (tile === 'NARROW_HOLE' && !hasTag(entity.word, 'SMALL_MICE')) return false;
    if (tile === 'WATER') {
      return hasTag(entity.word, 'FLOAT');
    }
    if (tile === 'BLIZZARD') return false;
    return true;
  }

  private isTilePassableForPlayer(state: GridState, x: number, y: number): boolean {
    if (!this.inBounds(state, x, y)) return false;
    const tile = state.tiles[y][x];
    if (tile === 'SOLID_WALL' || tile === 'CRACKED_WALL' || tile === 'NARROW_HOLE') {
      return false;
    }
    if (tile === 'GATE' && !state.gatesOpen) return false;
    if (tile === 'BLIZZARD' && !state.player.wearingCoat) return false;
    if (tile === 'WATER') {
      const ent = this.entityAt(state, x, y);
      if (ent && hasTag(ent.word, 'FLOAT')) return true;
      const riding = this.entityAt(state, state.player.x, state.player.y);
      if (riding && hasTag(riding.word, 'FLOAT') && !ent) return true;
      return false;
    }
    return true;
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

    const ridingBoat = this.entityAt(
      this.state,
      this.state.player.x,
      this.state.player.y
    );
    const isRidingBoat = ridingBoat && hasTag(ridingBoat.word, 'FLOAT');

    // 1. BOATに乗ったまま水上移動
    if (
      isRidingBoat &&
      this.state.tiles[ny][nx] === 'WATER' &&
      !this.entityAt(this.state, nx, ny)
    ) {
      this.saveUndoSnapshot();
      this.state.player.facing = dir;
      ridingBoat.x = nx;
      ridingBoat.y = ny;
      this.state.player.x = nx;
      this.state.player.y = ny;
      this.state.moves += 1;
      this.state.lastSound = 'MOVE';
      this.afterPlayerStep();
      return true;
    }

    const targetEntity = this.entityAt(this.state, nx, ny);

    // 2. 移動先にオブジェクトがある場合
    if (targetEntity) {
      if (hasTag(targetEntity.word, 'GOAL')) {
        this.saveUndoSnapshot();
        this.state.player.facing = dir;
        this.state.player.x = nx;
        this.state.player.y = ny;
        this.state.moves += 1;
        this.afterPlayerStep();
        return true;
      }

      if (hasTag(targetEntity.word, 'WEARABLE')) {
        this.saveUndoSnapshot();
        this.state.player.facing = dir;
        this.state.player.x = nx;
        this.state.player.y = ny;
        this.state.player.wearingCoat = true;
        this.state.entities = this.state.entities.filter((e) => e.id !== targetEntity.id);
        this.pushEffect({ kind: 'COAT', x: nx, y: ny, text: 'COAT ON!', color: '#f472b6' });
        this.state.moves += 1;
        this.state.lastSound = 'PICK';
        this.afterPlayerStep();
        return true;
      }

      if (
        hasTag(targetEntity.word, 'FLOAT') &&
        this.state.tiles[ny][nx] === 'WATER'
      ) {
        this.saveUndoSnapshot();
        this.state.player.facing = dir;
        this.state.player.x = nx;
        this.state.player.y = ny;
        this.state.moves += 1;
        this.state.lastSound = 'MOVE';
        this.afterPlayerStep();
        return true;
      }

      if (hasTag(targetEntity.word, 'PUSH')) {
        const px = nx + dx;
        const py = ny + dy;
        const blocker = this.entityAt(this.state, px, py);

        // KEY を LOCK に押し当てると両方消えて開錠！
        if (
          hasTag(targetEntity.word, 'KEY_ITEM') &&
          blocker &&
          hasTag(blocker.word, 'LOCKED')
        ) {
          this.saveUndoSnapshot();
          this.state.player.facing = dir;
          this.state.entities = this.state.entities.filter(
            (e) => e.id !== targetEntity.id && e.id !== blocker.id
          );
          this.state.player.x = nx;
          this.state.player.y = ny;
          this.state.moves += 1;
          this.state.lastSound = 'TRANSFORM';
          this.pushEffect({ kind: 'VANISH', x: px, y: py, text: 'UNLOCKED! 🔑', color: '#eab308' });
          this.afterPlayerStep();
          return true;
        }

        if (!blocker && this.isTilePassableForEntity(this.state, px, py, targetEntity)) {
          this.saveUndoSnapshot();
          this.state.player.facing = dir;

          if (hasTag(targetEntity.word, 'ROLL')) {
            let rx = px;
            let ry = py;
            while (true) {
              const nextX = rx + dx;
              const nextY = ry + dy;
              if (
                !this.entityAt(this.state, nextX, nextY) &&
                this.isTilePassableForEntity(this.state, nextX, nextY, targetEntity)
              ) {
                if (this.state.tiles[ry][rx] === 'SWITCH') {
                  break;
                }
                rx = nextX;
                ry = nextY;
              } else {
                break;
              }
            }
            targetEntity.x = rx;
            targetEntity.y = ry;
          } else {
            targetEntity.x = px;
            targetEntity.y = py;
          }

          this.state.player.x = nx;
          this.state.player.y = ny;
          this.state.moves += 1;
          this.state.lastSound = 'PUSH';
          this.afterPlayerStep();
          return true;
        }
      }

      if (hasTag(targetEntity.word, 'SOLID')) {
        this.state.player.facing = dir;
        this.state.lastSound = 'BLOCKED';
        return false;
      }
    }

    // 3. 通常移動
    if (!this.isTilePassableForPlayer(this.state, nx, ny)) {
      this.state.player.facing = dir;
      this.state.lastSound = 'BLOCKED';
      return false;
    }

    this.saveUndoSnapshot();
    this.state.player.facing = dir;
    this.state.player.x = nx;
    this.state.player.y = ny;
    this.state.moves += 1;
    this.state.lastSound = 'MOVE';
    this.afterPlayerStep();
    return true;
  }

  private afterPlayerStep(): void {
    if (!this.state.held) {
      const tileIdx = this.state.letters.findIndex(
        (l) => l.x === this.state.player.x && l.y === this.state.player.y
      );
      if (tileIdx >= 0) {
        const picked = this.state.letters.splice(tileIdx, 1)[0];
        this.state.held = { char: picked.char, isInsert: picked.isInsert };
        this.state.lastSound = 'PICK';
      }
    }

    this.evaluateWorld(this.state, true);
  }

  public dropOrPickupLetter(): boolean {
    if (this.state.won) return false;
    const px = this.state.player.x;
    const py = this.state.player.y;
    const floorIdx = this.state.letters.findIndex((l) => l.x === px && l.y === py);

    if (floorIdx >= 0 && this.state.held) {
      this.saveUndoSnapshot();
      const floorLetter = this.state.letters[floorIdx];
      const oldHeld = this.state.held;
      this.state.held = { char: floorLetter.char, isInsert: floorLetter.isInsert };
      this.state.letters[floorIdx] = {
        id: floorLetter.id,
        char: oldHeld.char,
        isInsert: oldHeld.isInsert,
        x: px,
        y: py,
      };
      this.state.lastSound = 'PICK';
      return true;
    }

    if (floorIdx >= 0 && !this.state.held) {
      this.saveUndoSnapshot();
      const picked = this.state.letters.splice(floorIdx, 1)[0];
      this.state.held = { char: picked.char, isInsert: picked.isInsert };
      this.state.lastSound = 'PICK';
      return true;
    }

    if (floorIdx < 0 && this.state.held) {
      this.saveUndoSnapshot();
      const drop = this.state.held;
      this.state.held = null;
      this.state.letters.push({
        id: `l_drop_${this.nextDropId++}`,
        char: drop.char,
        isInsert: drop.isInsert,
        x: px,
        y: py,
      });
      this.state.lastSound = 'PICK';
      return true;
    }

    return false;
  }

  public getAvailableActions(): ActionOption[] {
    if (this.state.won) return [];
    const options: ActionOption[] = [];
    const px = this.state.player.x;
    const py = this.state.player.y;
    const currentTile = this.state.tiles[py][px];

    const orderedDirs = [
      this.state.player.facing,
      ...ORTHO_DIRS.filter((d) => d !== this.state.player.facing),
    ];

    const nearbyEntities: WordEntity[] = [];
    const seenIds = new Set<string>();
    for (const d of orderedDirs) {
      const { dx, dy } = DIR_DELTA[d];
      const ent = this.entityAt(this.state, px + dx, py + dy);
      if (ent && !seenIds.has(ent.id)) {
        seenIds.add(ent.id);
        nearbyEntities.push(ent);
      }
    }

    if (currentTile === 'SWAP_PAD') {
      const pairs: Array<[WordEntity | undefined, WordEntity | undefined]> = [
        [this.entityAt(this.state, px - 1, py), this.entityAt(this.state, px + 1, py)],
        [this.entityAt(this.state, px, py - 1), this.entityAt(this.state, px, py + 1)],
      ];
      for (const [entA, entB] of pairs) {
        if (!entA || !entB) continue;
        const cands = findSwapCandidates(entA.word, entB.word);
        for (const c of cands) {
          options.push({
            kind: 'SWAP',
            entityAId: entA.id,
            entityBId: entB.id,
            fromA: entA.word,
            toA: c.toA,
            fromB: entB.word,
            toB: c.toB,
            slotIndex: c.slotIndex,
            label: `⇄ スワップ: ${entA.word} → ${c.toA} ／ ${entB.word} → ${c.toB}`,
          });
        }
      }
    }

    if (currentTile === 'CUT_PAD') {
      for (const ent of nearbyEntities) {
        const cands = findCutCandidates(ent.word);
        for (const c of cands) {
          options.push({
            kind: 'CUT',
            entityId: ent.id,
            fromWord: ent.word,
            toWord: c.toWord,
            cutIndex: c.cutIndex,
            removedChar: c.removedChar,
            label: `✂ 削除(${c.removedChar}): ${ent.word} → ${c.toWord}`,
          });
        }
      }
    }

    if (this.state.held) {
      for (const ent of nearbyEntities) {
        if (this.state.held.isInsert) {
          const cands = findInsertCandidates(ent.word, this.state.held.char);
          for (const c of cands) {
            options.push({
              kind: 'INSERT',
              entityId: ent.id,
              fromWord: ent.word,
              toWord: c.toWord,
              insertIndex: c.insertIndex,
              newChar: this.state.held.char,
              label: `＋ 挿入(+${this.state.held.char}): ${ent.word} → ${c.toWord}`,
            });
          }
        } else {
          const cands = findReplaceCandidates(ent.word, this.state.held.char);
          for (const c of cands) {
            options.push({
              kind: 'REPLACE',
              entityId: ent.id,
              fromWord: ent.word,
              toWord: c.toWord,
              slotIndex: c.slotIndex,
              replacedChar: c.replacedChar,
              newChar: this.state.held.char,
              label: `✨ 変身(${c.replacedChar}⇄${this.state.held.char}): ${ent.word} → ${c.toWord}`,
            });
          }
        }
      }
    }

    for (const ent of nearbyEntities) {
      if (hasTag(ent.word, 'WEARABLE')) {
        options.push({
          kind: 'WEAR_COAT',
          entityId: ent.id,
          label: `🧥 ${ent.word} を着る（吹雪OK）`,
        });
      }
    }

    return options;
  }

  public getActionsForEntity(entityId: string): ActionOption[] {
    return this.getAvailableActions().filter((opt) => {
      if (opt.kind === 'SWAP') {
        return opt.entityAId === entityId || opt.entityBId === entityId;
      }
      return opt.entityId === entityId;
    });
  }

  public executeAction(option: ActionOption): boolean {
    if (this.state.won) return false;
    this.saveUndoSnapshot();

    if (option.kind === 'REPLACE') {
      const ent = this.state.entities.find((e) => e.id === option.entityId);
      if (!ent) return false;
      ent.word = option.toWord;
      this.state.held = { char: option.replacedChar, isInsert: false };
      this.state.moves += 1;
      this.state.lastSound = 'TRANSFORM';
      if (!this.solverMode) {
        this.state.wordLog.unshift({
          from: option.fromWord,
          to: option.toWord,
          method: 'SHIFT',
          ja: getWordDef(option.toWord).ja,
        });
      }
      this.pushEffect({
        kind: 'TRANSFORM',
        x: ent.x,
        y: ent.y,
        text: `${option.fromWord}→${option.toWord}`,
        color: getWordDef(option.toWord).color,
      });
      this.applyImmediateWordEffect(ent);
    } else if (option.kind === 'INSERT') {
      const ent = this.state.entities.find((e) => e.id === option.entityId);
      if (!ent) return false;
      ent.word = option.toWord;
      this.state.held = null;
      this.state.moves += 1;
      this.state.lastSound = 'TRANSFORM';
      if (!this.solverMode) {
        this.state.wordLog.unshift({
          from: option.fromWord,
          to: option.toWord,
          method: 'INSERT',
          ja: getWordDef(option.toWord).ja,
        });
      }
      this.pushEffect({
        kind: 'TRANSFORM',
        x: ent.x,
        y: ent.y,
        text: `+${option.newChar} → ${option.toWord}`,
        color: getWordDef(option.toWord).color,
      });
      this.applyImmediateWordEffect(ent);
    } else if (option.kind === 'CUT') {
      const ent = this.state.entities.find((e) => e.id === option.entityId);
      if (!ent) return false;
      ent.word = option.toWord;
      this.state.moves += 1;
      this.state.lastSound = 'CUT';
      if (!this.solverMode) {
        this.state.wordLog.unshift({
          from: option.fromWord,
          to: option.toWord,
          method: 'CUT',
          ja: getWordDef(option.toWord).ja,
        });
      }
      this.pushEffect({
        kind: 'TRANSFORM',
        x: ent.x,
        y: ent.y,
        text: `✂ ${option.toWord}`,
        color: getWordDef(option.toWord).color,
      });
      this.applyImmediateWordEffect(ent);
    } else if (option.kind === 'SWAP') {
      const entA = this.state.entities.find((e) => e.id === option.entityAId);
      const entB = this.state.entities.find((e) => e.id === option.entityBId);
      if (!entA || !entB) return false;
      entA.word = option.toA;
      entB.word = option.toB;
      this.state.moves += 1;
      this.state.lastSound = 'SWAP';
      if (!this.solverMode) {
        this.state.wordLog.unshift({
          from: `${option.fromA}/${option.fromB}`,
          to: `${option.toA}/${option.toB}`,
          method: 'SWAP',
          ja: `${getWordDef(option.toA).ja}・${getWordDef(option.toB).ja}`,
        });
      }
      this.pushEffect({
        kind: 'TRANSFORM',
        x: entA.x,
        y: entA.y,
        text: option.toA,
        color: getWordDef(option.toA).color,
      });
      this.pushEffect({
        kind: 'TRANSFORM',
        x: entB.x,
        y: entB.y,
        text: option.toB,
        color: getWordDef(option.toB).color,
      });
      this.applyImmediateWordEffect(entA);
      this.applyImmediateWordEffect(entB);
    } else if (option.kind === 'WEAR_COAT') {
      const ent = this.state.entities.find((e) => e.id === option.entityId);
      if (!ent) return false;
      this.state.player.wearingCoat = true;
      this.state.entities = this.state.entities.filter((e) => e.id !== ent.id);
      this.state.moves += 1;
      this.state.lastSound = 'PICK';
      this.pushEffect({
        kind: 'COAT',
        x: this.state.player.x,
        y: this.state.player.y,
        text: 'COAT ON!',
        color: '#f472b6',
      });
    }

    this.evaluateWorld(this.state, true);
    return true;
  }

  private applyImmediateWordEffect(ent: WordEntity): void {
    // 1. VANISH (LOSE / FALL / FEAR)
    if (hasTag(ent.word, 'VANISH')) {
      this.pushEffect({
        kind: 'VANISH',
        x: ent.x,
        y: ent.y,
        text: 'POOF!',
        color: '#c084fc',
      });
      this.state.entities = this.state.entities.filter((e) => e.id !== ent.id);
      return;
    }

    // 2. FLY_AWAY (BAT)
    if (hasTag(ent.word, 'FLY_AWAY')) {
      this.pushEffect({
        kind: 'VANISH',
        x: ent.x,
        y: ent.y,
        text: 'FLAP! 🦇',
        color: '#a855f7',
      });
      this.state.entities = this.state.entities.filter((e) => e.id !== ent.id);
      return;
    }

    // 3. WEATHER_RAIN (RAIN) / WEATHER_WIND (WIND): 通常FIREをすべて消火！
    if (hasTag(ent.word, 'WEATHER_RAIN') || hasTag(ent.word, 'WEATHER_WIND')) {
      const isWind = hasTag(ent.word, 'WEATHER_WIND');
      this.pushEffect({
        kind: 'RAIN',
        x: ent.x,
        y: ent.y,
        text: isWind ? 'WIND! 💨' : 'RAIN! ☔',
        color: '#60a5fa',
      });
      this.state.entities = this.state.entities.filter((e) => {
        if (e.word === 'FIRE' && !e.fireproof) {
          this.pushEffect({
            kind: 'VANISH',
            x: e.x,
            y: e.y,
            text: 'OUT!',
            color: '#93c5fd',
          });
          return false;
        }
        return true;
      });
      return;
    }

    // 4. WEATHER_FINE (FINE / HEAT): 吹雪(BLIZZARD)をすべて晴らす！
    if (hasTag(ent.word, 'WEATHER_FINE')) {
      this.pushEffect({
        kind: 'TRANSFORM',
        x: ent.x,
        y: ent.y,
        text: 'CLEAR SKY! ☀',
        color: '#f59e0b',
      });
      for (let y = 0; y < this.state.height; y++) {
        for (let x = 0; x < this.state.width; x++) {
          if (this.state.tiles[y][x] === 'BLIZZARD') {
            this.state.tiles[y][x] = 'FLOOR';
          }
        }
      }
      return;
    }

    // 5. BOMB_KEG (KEG): 周囲1マス（上下左右）のCRACKED_WALLを爆破して消滅！
    if (hasTag(ent.word, 'BOMB_KEG')) {
      this.state.lastSound = 'BREAK';
      this.pushEffect({ kind: 'BREAK', x: ent.x, y: ent.y, text: 'BOOM! 💥', color: '#dc2626' });
      for (const d of ORTHO_DIRS) {
        const nx = ent.x + DIR_DELTA[d].dx;
        const ny = ent.y + DIR_DELTA[d].dy;
        if (this.inBounds(this.state, nx, ny) && this.state.tiles[ny][nx] === 'CRACKED_WALL') {
          this.state.tiles[ny][nx] = 'FLOOR';
        }
      }
      this.state.entities = this.state.entities.filter((e) => e.id !== ent.id);
      return;
    }

    // 6. AUTO_DASH (CAR): 向いている方向へ突進してCRACKED_WALLを破壊！
    if (hasTag(ent.word, 'AUTO_DASH')) {
      const dir: Direction = ent.facing ?? 'RIGHT';
      const { dx, dy } = DIR_DELTA[dir];
      while (true) {
        const nx = ent.x + dx;
        const ny = ent.y + dy;
        if (!this.inBounds(this.state, nx, ny)) break;
        const tile = this.state.tiles[ny][nx];
        if (tile === 'CRACKED_WALL') {
          this.state.tiles[ny][nx] = 'FLOOR';
          this.state.lastSound = 'BREAK';
          this.pushEffect({
            kind: 'BREAK',
            x: nx,
            y: ny,
            text: 'CRASH!',
            color: '#f97316',
          });
          ent.x = nx;
          ent.y = ny;
          continue;
        }
        if (
          this.entityAt(this.state, nx, ny) ||
          !this.isTilePassableForEntity(this.state, nx, ny, ent)
        ) {
          break;
        }
        ent.x = nx;
        ent.y = ny;
      }
      return;
    }

    // 7. SMALL_MICE (MICE): NARROW_HOLEを通って奥のSWITCHまで走る！
    if (hasTag(ent.word, 'SMALL_MICE')) {
      const visited = new Set<string>([`${ent.x},${ent.y}`]);
      const queue: Array<{ x: number; y: number }> = [{ x: ent.x, y: ent.y }];
      let foundSwitch: { x: number; y: number } | null = null;

      while (queue.length > 0) {
        const cur = queue.shift()!;
        if (this.state.tiles[cur.y][cur.x] === 'SWITCH') {
          foundSwitch = cur;
          break;
        }
        for (const d of ORTHO_DIRS) {
          const nx = cur.x + DIR_DELTA[d].dx;
          const ny = cur.y + DIR_DELTA[d].dy;
          const key = `${nx},${ny}`;
          if (visited.has(key)) continue;
          if (!this.inBounds(this.state, nx, ny)) continue;
          if (!this.isTilePassableForEntity(this.state, nx, ny, ent)) continue;
          const other = this.entityAt(this.state, nx, ny);
          if (other && other.id !== ent.id && hasTag(other.word, 'SOLID')) continue;
          visited.add(key);
          queue.push({ x: nx, y: ny });
        }
      }

      if (foundSwitch) {
        ent.x = foundSwitch.x;
        ent.y = foundSwitch.y;
        this.pushEffect({
          kind: 'TRANSFORM',
          x: foundSwitch.x,
          y: foundSwitch.y,
          text: 'SQUEAK! 🐭',
          color: '#f472b6',
        });
      }
    }
  }

  private evaluateWorld(state: GridState, emitEffects: boolean): void {
    // 1. FREEZE (COLD): 隣接するWATERをICE_FLOORへ凍結
    for (const ent of state.entities) {
      if (hasTag(ent.word, 'FREEZE')) {
        for (const d of ORTHO_DIRS) {
          const nx = ent.x + DIR_DELTA[d].dx;
          const ny = ent.y + DIR_DELTA[d].dy;
          if (this.inBounds(state, nx, ny) && state.tiles[ny][nx] === 'WATER') {
            state.tiles[ny][nx] = 'ICE_FLOOR';
            if (emitEffects) {
              this.pushEffect({
                kind: 'FREEZE',
                x: nx,
                y: ny,
                text: 'FREEZE ❄',
                color: '#67e8f9',
              });
            }
          }
        }
      }
    }

    // 2. ENEMY_WOLF (WOLF) + EDIBLE (FOOD)
    const foods = state.entities.filter((e) => hasTag(e.word, 'EDIBLE'));
    if (foods.length > 0) {
      for (const wolf of state.entities) {
        if (!hasTag(wolf.word, 'ENEMY_WOLF') || wolf.satisfied) continue;
        const targetFood = foods[0];
        wolf.x = targetFood.x;
        wolf.y = targetFood.y;
        wolf.satisfied = true;
        state.entities = state.entities.filter((e) => e.id !== targetFood.id);
        if (emitEffects) {
          this.pushEffect({
            kind: 'TRANSFORM',
            x: wolf.x,
            y: wolf.y,
            text: 'YUM! 🐺',
            color: '#fb923c',
          });
        }
      }
    }

    // 3. ENEMY_BEAR (BEAR) + EDIBLE_PEAR (PEAR)
    const pears = state.entities.filter((e) => hasTag(e.word, 'EDIBLE_PEAR'));
    if (pears.length > 0) {
      for (const bear of state.entities) {
        if (!hasTag(bear.word, 'ENEMY_BEAR') || bear.satisfied) continue;
        const targetPear = pears[0];
        bear.x = targetPear.x;
        bear.y = targetPear.y;
        bear.satisfied = true;
        state.entities = state.entities.filter((e) => e.id !== targetPear.id);
        if (emitEffects) {
          this.pushEffect({
            kind: 'TRANSFORM',
            x: bear.x,
            y: bear.y,
            text: 'YUM! 🐻',
            color: '#a3e635',
          });
        }
      }
    }

    // 4. 通電チェック（POWER -> WIRE* -> POWER_TARGET）
    const powerTiles: Array<{ x: number; y: number }> = [];
    const targetTiles: Array<{ x: number; y: number }> = [];
    for (let y = 0; y < state.height; y++) {
      for (let x = 0; x < state.width; x++) {
        if (state.tiles[y][x] === 'POWER') powerTiles.push({ x, y });
        if (state.tiles[y][x] === 'POWER_TARGET') targetTiles.push({ x, y });
      }
    }

    let powerSatisfied = true;
    if (powerTiles.length > 0 && targetTiles.length > 0) {
      const visited = new Set<string>();
      const queue = [...powerTiles];
      for (const p of powerTiles) visited.add(`${p.x},${p.y}`);

      while (queue.length > 0) {
        const cur = queue.shift()!;
        for (const d of ORTHO_DIRS) {
          const nx = cur.x + DIR_DELTA[d].dx;
          const ny = cur.y + DIR_DELTA[d].dy;
          const key = `${nx},${ny}`;
          if (visited.has(key) || !this.inBounds(state, nx, ny)) continue;
          const t = state.tiles[ny][nx];
          const ent = this.entityAt(state, nx, ny);
          const conductive =
            t === 'POWER' ||
            t === 'POWER_TARGET' ||
            (ent !== undefined && hasTag(ent.word, 'CONDUCT'));
          if (conductive) {
            visited.add(key);
            queue.push({ x: nx, y: ny });
          }
        }
      }

      powerSatisfied = targetTiles.every((t) => visited.has(`${t.x},${t.y}`));
      const wasLit = state.powerLit;
      state.powerLit = powerSatisfied;
      if (emitEffects && !wasLit && powerSatisfied) {
        this.pushEffect({
          kind: 'POWER',
          x: targetTiles[0].x,
          y: targetTiles[0].y,
          text: 'POWER ON! ⚡',
          color: '#fde047',
        });
      }
    } else {
      state.powerLit = false;
    }

    // 5. スイッチ＆重いスイッチ＆鐘(BELL/TONE)判定
    let hasSwitchOrHeavy = false;
    let switchesSatisfied = true;
    for (let y = 0; y < state.height; y++) {
      for (let x = 0; x < state.width; x++) {
        const tile = state.tiles[y][x];
        if (tile === 'SWITCH') {
          hasSwitchOrHeavy = true;
          const ent = this.entityAt(state, x, y);
          const onPlayer = state.player.x === x && state.player.y === y;
          if (!ent && !onPlayer) {
            switchesSatisfied = false;
          }
        } else if (tile === 'HEAVY_SWITCH') {
          hasSwitchOrHeavy = true;
          const ent = this.entityAt(state, x, y);
          if (!ent || !hasTag(ent.word, 'VERY_HEAVY')) {
            switchesSatisfied = false;
          }
        }
      }
    }

    const hasPowerSystem = powerTiles.length > 0 && targetTiles.length > 0;
    const hasRegularLock = hasSwitchOrHeavy || hasPowerSystem;
    const hasBellUnlock = state.entities.some((e) => hasTag(e.word, 'BELL_UNLOCK'));
    state.gatesOpen = (hasRegularLock && powerSatisfied && switchesSatisfied) || hasBellUnlock;

    // 6. ゴール判定（GOALタグのオブジェクトと重なったら勝利）
    const goalHere = state.entities.find(
      (e) =>
        hasTag(e.word, 'GOAL') &&
        e.x === state.player.x &&
        e.y === state.player.y
    );
    if (goalHere) {
      state.won = true;
      state.lastSound = 'WIN';
      if (emitEffects) {
        this.pushEffect({
          kind: 'CLEAR',
          x: goalHere.x,
          y: goalHere.y,
          text: 'CLEAR! ★',
          color: '#fde047',
        });
      }
    }
  }
}
