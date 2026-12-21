import { Direction, GridState, StageDefinition } from './types';
import { GameEngine } from './gameEngine';

export interface SolveResult {
  status: 'SOLVED' | 'UNSOLVABLE' | 'LIMIT_REACHED';
  moves: number;
  exploredStates: number;
  elapsedMs: number;
}

const DIRS: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];

function serializeKey(s: GridState): string {
  const tileFlags: string[] = [];
  for (let y = 0; y < s.height; y++) {
    for (let x = 0; x < s.width; x++) {
      const t = s.tiles[y][x];
      if (t === 'ICE_FLOOR' || t === 'CRACKED_WALL' || t === 'BLIZZARD') {
        tileFlags.push(`${x},${y}${t[0]}`);
      }
    }
  }
  const heldKey = s.held ? `${s.held.isInsert ? '+' : ''}${s.held.char}` : '-';
  const ents = s.entities
    .map((e) => `${e.word}@${e.x},${e.y}${e.fireproof ? 'P' : ''}${e.satisfied ? 'S' : ''}`)
    .sort()
    .join(';');
  const lets = s.letters
    .map((l) => `${l.isInsert ? '+' : ''}${l.char}@${l.x},${l.y}`)
    .sort()
    .join(';');

  return `${s.player.x},${s.player.y},${s.player.wearingCoat ? 1 : 0},${heldKey}|${tileFlags.join(',')}|${ents}|${lets}`;
}

export function solveWordStageBFS(stage: StageDefinition, maxStates = 80000): SolveResult {
  const start = performance.now();
  const engine = new GameEngine(stage);
  engine.solverMode = true;
  const init = engine.exportState();

  if (init.won) {
    return { status: 'SOLVED', moves: 0, exploredStates: 1, elapsedMs: 0 };
  }

  const visited = new Set<string>([serializeKey(init)]);
  const queue: Array<{ state: GridState; depth: number }> = [{ state: init, depth: 0 }];
  let head = 0;

  while (head < queue.length) {
    if (visited.size >= maxStates) {
      return {
        status: 'LIMIT_REACHED',
        moves: -1,
        exploredStates: visited.size,
        elapsedMs: Math.round(performance.now() - start),
      };
    }

    const cur = queue[head++];

    // 1. 4方向移動
    for (const dir of DIRS) {
      engine.importState(cur.state);
      if (!engine.move(dir)) continue;
      const next = engine.exportState();
      if (next.won) {
        return {
          status: 'SOLVED',
          moves: cur.depth + 1,
          exploredStates: visited.size + 1,
          elapsedMs: Math.round(performance.now() - start),
        };
      }
      const key = serializeKey(next);
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ state: next, depth: cur.depth + 1 });
      }
    }

    // 2. 利用可能な言語アクション（置換/挿入/削除/スワップ/コート着用）
    engine.importState(cur.state);
    const actions = engine.getAvailableActions();
    for (const act of actions) {
      engine.importState(cur.state);
      if (!engine.executeAction(act)) continue;
      const next = engine.exportState();
      if (next.won) {
        return {
          status: 'SOLVED',
          moves: cur.depth + 1,
          exploredStates: visited.size + 1,
          elapsedMs: Math.round(performance.now() - start),
        };
      }
      const key = serializeKey(next);
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ state: next, depth: cur.depth + 1 });
      }
    }

    // 3. 足元に別の文字がある場合の持ち替え（Eキー）
    const floorHasLetter = cur.state.letters.some(
      (l) => l.x === cur.state.player.x && l.y === cur.state.player.y
    );
    if (floorHasLetter && cur.state.held) {
      engine.importState(cur.state);
      if (engine.dropOrPickupLetter()) {
        const next = engine.exportState();
        const key = serializeKey(next);
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({ state: next, depth: cur.depth + 1 });
        }
      }
    }
  }

  return {
    status: 'UNSOLVABLE',
    moves: -1,
    exploredStates: visited.size,
    elapsedMs: Math.round(performance.now() - start),
  };
}
