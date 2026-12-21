import './style.css';
import { GameEngine } from './engine/gameEngine';
import { CHAPTER_RANGES, STAGES } from './engine/stages';
import { ActionOption, Direction } from './engine/types';
import { CanvasRenderer, TILE_SIZE } from './renderer/canvasRenderer';
import { RetroSound } from './renderer/sound';
import { setupMobileTouchControls } from './renderer/touchControls';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const stageSelect = document.getElementById('stage-select') as HTMLSelectElement;
const stageNumberEl = document.getElementById('stage-number') as HTMLElement;
const stageTitleEl = document.getElementById('stage-title') as HTMLElement;
const stageTagEl = document.getElementById('stage-tag') as HTMLElement;
const moveCountEl = document.getElementById('move-count') as HTMLElement;
const parCountEl = document.getElementById('par-count') as HTMLElement;
const heldSlotEl = document.getElementById('held-slot') as HTMLElement;
const heldDescEl = document.getElementById('held-desc') as HTMLElement;
const contextActionsEl = document.getElementById('context-actions') as HTMLElement;
const hintBoxEl = document.getElementById('hint-box') as HTMLElement;
const wordLogEl = document.getElementById('word-log') as HTMLElement;

const btnAction = document.getElementById('btn-action') as HTMLButtonElement;
const btnDrop = document.getElementById('btn-drop') as HTMLButtonElement;
const btnUndo = document.getElementById('btn-undo') as HTMLButtonElement;
const btnReset = document.getElementById('btn-reset') as HTMLButtonElement;
const btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
const btnSound = document.getElementById('btn-sound') as HTMLButtonElement;
const btnJp = document.getElementById('btn-jp') as HTMLButtonElement;

const choiceOverlay = document.getElementById('choice-overlay') as HTMLElement;
const choiceButtons = document.getElementById('choice-buttons') as HTMLElement;
const choiceCancel = document.getElementById('choice-cancel') as HTMLButtonElement;

const clearOverlay = document.getElementById('clear-overlay') as HTMLElement;
const clearStageName = document.getElementById('clear-stage-name') as HTMLElement;
const clearStats = document.getElementById('clear-stats') as HTMLElement;
const clearWords = document.getElementById('clear-words') as HTMLElement;
const btnReplay = document.getElementById('btn-replay') as HTMLButtonElement;
const btnNextStage = document.getElementById('btn-next-stage') as HTMLButtonElement;

const engine = new GameEngine(1);
const renderer = new CanvasRenderer(canvas);
const sound = new RetroSound();

const STORAGE_KEY = 'one_letter_world_cleared_v1';
let revealedHints = 0;
const clearedStages = new Set<number>();

try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    const ids = JSON.parse(saved) as number[];
    for (const id of ids) clearedStages.add(id);
  }
} catch {
  // ignore storage errors
}

function saveClearedStages(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...clearedStages]));
  } catch {
    // ignore storage errors
  }
}

function populateStageSelect(): void {
  const current = engine.getState().stageId;
  stageSelect.innerHTML = '';
  for (const ch of CHAPTER_RANGES) {
    const group = document.createElement('optgroup');
    group.label = ch.label;
    for (const stage of STAGES.filter((s) => s.id >= ch.from && s.id <= ch.to)) {
      const opt = document.createElement('option');
      opt.value = String(stage.id);
      const mark = clearedStages.has(stage.id) ? '★ ' : '';
      opt.textContent = `${mark}${stage.id}. ${stage.title}`;
      if (stage.id === current) opt.selected = true;
      group.appendChild(opt);
    }
    stageSelect.appendChild(group);
  }
}

function loadStage(id: number): void {
  engine.loadStage(id);
  revealedHints = 0;
  closeChoiceModal();
  clearOverlay.classList.add('hidden');
  populateStageSelect();
  syncUI();
}

function openChoiceModal(actions: ActionOption[]): void {
  choiceButtons.innerHTML = '';
  for (const act of actions) {
    const btn = document.createElement('button');
    btn.className = 'primary-btn';
    btn.textContent = act.label;
    btn.addEventListener('click', () => {
      closeChoiceModal();
      runAction(act);
    });
    choiceButtons.appendChild(btn);
  }
  choiceOverlay.classList.remove('hidden');
}

function closeChoiceModal(): void {
  choiceOverlay.classList.add('hidden');
}

function runAction(act: ActionOption): void {
  engine.executeAction(act);
  sound.play(engine.getState().lastSound);
  syncUI();
}

function triggerPrimaryAction(): void {
  const actions = engine.getAvailableActions();
  if (actions.length === 0) {
    sound.play('BLOCKED');
    return;
  }
  if (actions.length === 1) {
    runAction(actions[0]);
  } else {
    openChoiceModal(actions);
  }
}

function syncUI(): void {
  const state = engine.getState();
  const def = engine.getStageDefinition();
  const actions = engine.getAvailableActions();

  stageNumberEl.textContent = `STAGE ${def.id} / ${STAGES.length}`;
  stageTitleEl.textContent = def.title;
  stageTagEl.textContent = def.tag;
  moveCountEl.textContent = String(state.moves);
  parCountEl.textContent = String(def.parMoves);

  // 手元の文字スロット
  heldSlotEl.className = 'held-slot';
  if (state.held) {
    heldSlotEl.classList.add('has-letter');
    if (state.held.isInsert) heldSlotEl.classList.add('is-insert');
    const badge = state.held.isInsert ? `+${state.held.char}` : state.held.char;
    const desc = state.held.isInsert
      ? '増字タイル（単語に1文字挿入できます）'
      : '置換タイル（変身すると元の文字が手元に残ります）';
    heldSlotEl.innerHTML = `<span class="held-tile-badge">${badge}</span><span>${state.held.isInsert ? '挿入モード' : '置換モード'}</span>`;
    heldDescEl.textContent = desc;
  } else {
    heldSlotEl.classList.add('empty');
    heldSlotEl.innerHTML = `<span class="held-empty-text">なし</span>`;
    heldDescEl.textContent = state.player.wearingCoat
      ? '🧥 コート着用中！吹雪エリアを歩けます。'
      : '床の文字タイルの上を歩くと自動で拾えます。';
  }

  // いま出来るアクション
  btnAction.disabled = actions.length === 0 || state.won;
  contextActionsEl.innerHTML = '';
  if (actions.length === 0) {
    contextActionsEl.innerHTML = `<p class="panel-note">変身できるオブジェクトやギミック床（⇄ / ✂）の隣に立ってみましょう。</p>`;
  } else {
    for (const act of actions) {
      const btn = document.createElement('button');
      btn.className = 'context-btn';
      btn.textContent = act.label;
      btn.addEventListener('click', () => runAction(act));
      contextActionsEl.appendChild(btn);
    }
  }

  // ヒント表示
  hintBoxEl.innerHTML = '';
  if (revealedHints === 0) {
    hintBoxEl.innerHTML = `<p class="panel-note">困ったら「💡 ヒント (H)」を押すと、段階的にヒントが開きます（全3段階）。</p>`;
  } else {
    for (let i = 0; i < revealedHints; i++) {
      const div = document.createElement('div');
      div.className = 'hint-item';
      div.textContent = `ヒント ${i + 1}: ${def.hints[i]}`;
      hintBoxEl.appendChild(div);
    }
  }

  // 変身ログ
  wordLogEl.innerHTML = '';
  if (state.wordLog.length === 0) {
    wordLogEl.innerHTML = `<li class="log-empty">まだ変身していません</li>`;
  } else {
    for (const entry of state.wordLog.slice(0, 8)) {
      const li = document.createElement('li');
      li.innerHTML = `<span class="log-word">${entry.from} → ${entry.to}</span><span class="log-ja">${entry.ja}</span>`;
      wordLogEl.appendChild(li);
    }
  }

  // クリアモーダル
  if (state.won && clearOverlay.classList.contains('hidden')) {
    clearedStages.add(def.id);
    saveClearedStages();
    populateStageSelect();
    clearStageName.textContent = `STAGE ${def.id}: ${def.title}`;
    const starText = state.moves <= def.parMoves ? ' ★★★ 目標手数クリア！' : '';
    clearStats.textContent = `クリア手数: ${state.moves} 手（目標 ${def.parMoves} 手）${starText}`;
    clearWords.innerHTML = '';
    for (const w of state.wordLog) {
      const chip = document.createElement('span');
      chip.className = 'clear-word-chip';
      chip.textContent = `${w.from}→${w.to}`;
      clearWords.appendChild(chip);
    }
    const hasNext = def.id < STAGES.length;
    btnNextStage.textContent = hasNext ? '次のステージへ →' : '🎉 全ステージ制覇！Stage 1へ';
    clearOverlay.classList.remove('hidden');
  }
}

// 入力イベント
window.addEventListener('keydown', (e) => {
  if (!choiceOverlay.classList.contains('hidden')) {
    if (e.key === 'Escape') closeChoiceModal();
    return;
  }

  if (!clearOverlay.classList.contains('hidden')) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const nextId = engine.getState().stageId < STAGES.length ? engine.getState().stageId + 1 : 1;
      loadStage(nextId);
    }
    return;
  }

  const keyMap: Record<string, Direction> = {
    ArrowUp: 'UP',
    w: 'UP',
    W: 'UP',
    ArrowDown: 'DOWN',
    s: 'DOWN',
    S: 'DOWN',
    ArrowLeft: 'LEFT',
    a: 'LEFT',
    A: 'LEFT',
    ArrowRight: 'RIGHT',
    d: 'RIGHT',
    D: 'RIGHT',
  };

  const dir = keyMap[e.key];
  if (dir) {
    e.preventDefault();
    engine.move(dir);
    sound.play(engine.getState().lastSound);
    syncUI();
    return;
  }

  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    triggerPrimaryAction();
    return;
  }

  if (e.key === 'e' || e.key === 'E') {
    e.preventDefault();
    if (engine.dropOrPickupLetter()) {
      sound.play(engine.getState().lastSound);
      syncUI();
    }
    return;
  }

  if (e.key === 'z' || e.key === 'Z') {
    e.preventDefault();
    if (engine.undo()) {
      sound.play('UNDO');
      syncUI();
    }
    return;
  }

  if (e.key === 'r' || e.key === 'R') {
    e.preventDefault();
    engine.reset();
    revealedHints = 0;
    sound.play('UNDO');
    syncUI();
    return;
  }

  if (e.key === 'h' || e.key === 'H') {
    e.preventDefault();
    if (revealedHints < 3) {
      revealedHints += 1;
      syncUI();
    }
  }
});

// Canvasクリックで隣接オブジェクト直接変身（または隣接マス移動）
canvas.addEventListener('click', (e) => {
  if (engine.getState().won) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const gx = Math.floor(((e.clientX - rect.left) * scaleX) / TILE_SIZE);
  const gy = Math.floor(((e.clientY - rect.top) * scaleY) / TILE_SIZE);

  const state = engine.getState();
  const clickedEnt = state.entities.find((ent) => ent.x === gx && ent.y === gy);
  if (clickedEnt) {
    const acts = engine.getActionsForEntity(clickedEnt.id);
    if (acts.length === 1) {
      runAction(acts[0]);
      return;
    }
    if (acts.length > 1) {
      openChoiceModal(acts);
      return;
    }
  }

  // プレイヤー自身のマスをクリックしたら Space 相当のアクション
  if (gx === state.player.x && gy === state.player.y) {
    triggerPrimaryAction();
    return;
  }

  // 隣接マスをクリックしたら1歩移動
  const dx = gx - state.player.x;
  const dy = gy - state.player.y;
  if (Math.abs(dx) + Math.abs(dy) === 1) {
    const dir: Direction =
      dx === 1 ? 'RIGHT' : dx === -1 ? 'LEFT' : dy === 1 ? 'DOWN' : 'UP';
    engine.move(dir);
    sound.play(engine.getState().lastSound);
    syncUI();
  }
});

btnAction.addEventListener('click', () => triggerPrimaryAction());
btnDrop.addEventListener('click', () => {
  if (engine.dropOrPickupLetter()) {
    sound.play(engine.getState().lastSound);
    syncUI();
  }
});
btnUndo.addEventListener('click', () => {
  if (engine.undo()) {
    sound.play('UNDO');
    syncUI();
  }
});
btnReset.addEventListener('click', () => {
  engine.reset();
  revealedHints = 0;
  sound.play('UNDO');
  syncUI();
});
btnHint.addEventListener('click', () => {
  if (revealedHints < 3) {
    revealedHints += 1;
    syncUI();
  }
});
btnSound.addEventListener('click', () => {
  sound.enabled = !sound.enabled;
  btnSound.textContent = sound.enabled ? '🔊 SE ON' : '🔇 SE OFF';
});
btnJp.addEventListener('click', () => {
  renderer.showJapanese = !renderer.showJapanese;
  btnJp.textContent = renderer.showJapanese ? '🇯🇵 訳 ON' : '🇯🇵 訳 OFF';
});
stageSelect.addEventListener('change', () => {
  loadStage(Number(stageSelect.value));
});
choiceCancel.addEventListener('click', () => closeChoiceModal());
btnReplay.addEventListener('click', () => loadStage(engine.getState().stageId));
btnNextStage.addEventListener('click', () => {
  const nextId = engine.getState().stageId < STAGES.length ? engine.getState().stageId + 1 : 1;
  loadStage(nextId);
});

// レンダリングループ
function loop(now: number): void {
  renderer.render(
    engine.getState(),
    engine.getAvailableActions(),
    engine.getEffects(),
    now
  );
  requestAnimationFrame(loop);
}

const actionBarEl = document.querySelector('.action-bar') as HTMLElement;
if (actionBarEl) {
  setupMobileTouchControls(canvas, actionBarEl, {
    onMove: (dir) => {
      engine.move(dir);
      sound.play(engine.getState().lastSound);
      syncUI();
    },
    onCenterAction: () => triggerPrimaryAction(),
    centerLabel: '✨',
  });
}

populateStageSelect();
syncUI();
requestAnimationFrame(loop);
