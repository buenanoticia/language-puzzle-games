import { Direction, GridState, StageDefinition } from './types';
import { KanjiGameEngine } from './gameEngine';

export type SolverStep =
  | { kind: 'MOVE'; dir: Direction }
  | { kind: 'SPLIT'; char: string; entityX: number; entityY: number };

export interface SolveResult {
  status: 'SOLVED' | 'UNSOLVABLE' | 'LIMIT_REACHED';
  steps: SolverStep[];
  exploredStates: number;
  elapsedMs: number;
}

const DIRS: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];

/**
 * 状態の一意キーを生成（対称なエンティティのID差を吸収して探索空間を大幅圧縮！）
 */
function serializeStateKey(s: GridState): string {
  // 破壊・変化し得る床タイルの状態のみコンパクトに記録
  const tileFlags: string[] = [];
  for (let y = 0; y < s.height; y++) {
    for (let x = 0; x < s.width; x++) {
      const t = s.tiles[y][x];
      if (
        t === 'FLAME_WALL' ||
        t === 'OLD_WALL' ||
        t === 'VINE_WALL' ||
        t === 'FAKE_WALL'
      ) {
        tileFlags.push(`${x},${y}${t[0]}`);
      }
    }
  }

  const ents = s.entities
    .map(
      (e) =>
        `${e.char}@${e.x},${e.y}${e.isHard ? 'H' : ''}${e.isHeavyIron ? 'I' : ''}${e.role ? e.role[0] : ''}`
    )
    .sort()
    .join(';');

  return `${s.player.x},${s.player.y},${s.player.isHermit ? 1 : 0},${s.toxicDiluted ? 1 : 0},${s.quicksandSolid ? 1 : 0},${s.chasmBridged ? 1 : 0}|${tileFlags.join(',')}|${ents}`;
}

export function formatSolverStep(step: SolverStep): string {
  if (step.kind === 'MOVE') {
    switch (step.dir) {
      case 'UP':
        return '↑';
      case 'DOWN':
        return '↓';
      case 'LEFT':
        return '←';
      case 'RIGHT':
        return '→';
    }
  }
  return `✂${step.char}`;
}

/**
 * BFS（幅優先探索）による最短手数自動ソルバー
 * - クリア可能性の数学的保証
 * - 最短手数（Par目安）の自動算出
 * - 意図しない抜け道（チーズ解）の早期発見
 */
export function solveStageBFS(
  stage: StageDefinition,
  maxStates = 60000
): SolveResult {
  const startMs = performance.now();
  const engine = new KanjiGameEngine(stage);
  engine.solverMode = true;
  const initialState = engine.exportState();

  if (initialState.won) {
    return {
      status: 'SOLVED',
      steps: [],
      exploredStates: 1,
      elapsedMs: Math.round(performance.now() - startMs),
    };
  }

  interface Node {
    state: GridState;
    parentIndex: number;
    step: SolverStep | null;
  }

  const visited = new Set<string>([serializeStateKey(initialState)]);
  const queue: Node[] = [{ state: initialState, parentIndex: -1, step: null }];
  let head = 0;

  const reconstructSteps = (nodeIndex: number): SolverStep[] => {
    const rev: SolverStep[] = [];
    let idx = nodeIndex;
    while (idx > 0) {
      const node = queue[idx];
      if (node.step) rev.push(node.step);
      idx = node.parentIndex;
    }
    return rev.reverse();
  };

  while (head < queue.length) {
    if (visited.size >= maxStates) {
      return {
        status: 'LIMIT_REACHED',
        steps: [],
        exploredStates: visited.size,
        elapsedMs: Math.round(performance.now() - startMs),
      };
    }

    const currentIdx = head++;
    const current = queue[currentIdx];

    // 1. 4方向移動を試行
    for (const dir of DIRS) {
      engine.importState(current.state);
      const moved = engine.move(dir);
      if (!moved) continue;
      const nextState = engine.exportState();

      if (nextState.won) {
        const steps = [...reconstructSteps(currentIdx), { kind: 'MOVE' as const, dir }];
        return {
          status: 'SOLVED',
          steps,
          exploredStates: visited.size + 1,
          elapsedMs: Math.round(performance.now() - startMs),
        };
      }

      const key = serializeStateKey(nextState);
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({
          state: nextState,
          parentIndex: currentIdx,
          step: { kind: 'MOVE', dir },
        });
      }
    }

    // 2. 隣接漢字の分解（SPLIT）を試行
    engine.importState(current.state);
    const splits = engine.getAvailableSplits();
    for (const opt of splits) {
      engine.importState(current.state);
      const targetEnt = engine.getState().entities.find((e) => e.id === opt.entityId);
      const ex = targetEnt?.x ?? 0;
      const ey = targetEnt?.y ?? 0;
      const ok = engine.executeSplit(opt);
      if (!ok) continue;
      const nextState = engine.exportState();
      const step: SolverStep = {
        kind: 'SPLIT',
        char: opt.char,
        entityX: ex,
        entityY: ey,
      };

      if (nextState.won) {
        const steps = [...reconstructSteps(currentIdx), step];
        return {
          status: 'SOLVED',
          steps,
          exploredStates: visited.size + 1,
          elapsedMs: Math.round(performance.now() - startMs),
        };
      }

      const key = serializeStateKey(nextState);
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({
          state: nextState,
          parentIndex: currentIdx,
          step,
        });
      }
    }
  }

  return {
    status: 'UNSOLVABLE',
    steps: [],
    exploredStates: visited.size,
    elapsedMs: Math.round(performance.now() - startMs),
  };
}
