import './style.css';
import { KanjiGameEngine } from './engine/gameEngine';
import { getKanjiInfo } from './engine/kanjiData';
import { STAGES } from './engine/stages';
import { Direction, SplitOption } from './engine/types';
import { KanjiCanvasRenderer, TILE_SIZE } from './renderer/canvasRenderer';
import { WafuSound } from './renderer/sound';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const stageSelect = document.getElementById('stage-select') as HTMLSelectElement;
const stageNumberEl = document.getElementById('stage-number') as HTMLElement;
const stageTitleEl = document.getElementById('stage-title') as HTMLElement;
const stageTagEl = document.getElementById('stage-tag') as HTMLElement;
const moveCountEl = document.getElementById('move-count') as HTMLElement;
const parCountEl = document.getElementById('par-count') as HTMLElement;
const contextActionsEl = document.getElementById('context-actions') as HTMLElement;
const worldStatusEl = document.getElementById('world-status') as HTMLElement;
const hintBoxEl = document.getElementById('hint-box') as HTMLElement;
const kanjiLogEl = document.getElementById('kanji-log') as HTMLElement;
const dexCountEl = document.getElementById('dex-count') as HTMLElement;

const btnSplit = document.getElementById('btn-split') as HTMLButtonElement;
const btnUndo = document.getElementById('btn-undo') as HTMLButtonElement;
const btnReset = document.getElementById('btn-reset') as HTMLButtonElement;
const btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
const btnSound = document.getElementById('btn-sound') as HTMLButtonElement;
const btnDex = document.getElementById('btn-dex') as HTMLButtonElement;

const choiceOverlay = document.getElementById('choice-overlay') as HTMLElement;
const choiceButtons = document.getElementById('choice-buttons') as HTMLElement;
const choiceCancel = document.getElementById('choice-cancel') as HTMLButtonElement;

const dexOverlay = document.getElementById('dex-overlay') as HTMLElement;
const dexList = document.getElementById('dex-list') as HTMLElement;
const dexClose = document.getElementById('dex-close') as HTMLButtonElement;

const clearOverlay = document.getElementById('clear-overlay') as HTMLElement;
const clearStageName = document.getElementById('clear-stage-name') as HTMLElement;
const clearStats = document.getElementById('clear-stats') as HTMLElement;
const clearKanji = document.getElementById('clear-kanji') as HTMLElement;
const btnReplay = document.getElementById('btn-replay') as HTMLButtonElement;
const btnNextStage = document.getElementById('btn-next-stage') as HTMLButtonElement;

const engine = new KanjiGameEngine(1);
const renderer = new KanjiCanvasRenderer(canvas);
const sound = new WafuSound();

let revealedHints = 0;
const clearedStages = new Set<number>();

function populateStageSelect(): void {
  const current = engine.getState().stageId;
  stageSelect.innerHTML = '';
  for (const s of STAGES) {
    const opt = document.createElement('option');
    opt.value = String(s.id);
    const mark = clearedStages.has(s.id) ? '★ ' : '';
    opt.textContent = `${mark}${s.id}問 ${s.title}`;
    if (s.id === current) opt.selected = true;
    stageSelect.appendChild(opt);
  }
}

function loadStage(id: number): void {
  engine.loadStage(id);
  revealedHints = 0;
  choiceOverlay.classList.add('hidden');
  clearOverlay.classList.add('hidden');
  populateStageSelect();
  syncUI();
}

function runSplit(opt: SplitOption): void {
  engine.executeSplit(opt);
  sound.play(engine.getState().lastSound);
  syncUI();
}

function triggerSplit(): void {
  const splits = engine.getAvailableSplits();
  if (splits.length === 0) {
    sound.play('BLOCKED');
    return;
  }
  if (splits.length === 1) {
    runSplit(splits[0]);
  } else {
    choiceButtons.innerHTML = '';
    for (const s of splits) {
      const btn = document.createElement('button');
      btn.className = 'primary-btn';
      btn.textContent = s.label;
      btn.addEventListener('click', () => {
        choiceOverlay.classList.add('hidden');
        runSplit(s);
      });
      choiceButtons.appendChild(btn);
    }
    choiceOverlay.classList.remove('hidden');
  }
}

function openDex(): void {
  dexList.innerHTML = '';
  for (const ch of engine.getDiscoveredKanji()) {
    const info = getKanjiInfo(ch);
    const div = document.createElement('div');
    div.className = 'dex-item';
    div.innerHTML = `<div><span class="dex-char">${ch}</span><span class="dex-read">${info.reading}</span></div><p class="dex-desc">${info.origin || info.meaning}</p>`;
    dexList.appendChild(div);
  }
  dexOverlay.classList.remove('hidden');
}

function syncUI(): void {
  const state = engine.getState();
  const def = engine.getStageDefinition();
  const splits = engine.getAvailableSplits();

  stageNumberEl.textContent = def.jaNumber;
  stageTitleEl.textContent = def.title;
  stageTagEl.textContent = def.tag;
  moveCountEl.textContent = String(state.moves);
  parCountEl.textContent = String(def.parMoves);
  dexCountEl.textContent = String(engine.getDiscoveredKanji().length);

  // 分解アクション
  btnSplit.disabled = splits.length === 0 || state.won;
  contextActionsEl.innerHTML = '';
  if (splits.length === 0) {
    contextActionsEl.innerHTML = `<p class="panel-note">合成漢字の隣に立つと分解できます（合体は漢字同士を押して挟み込みます）。</p>`;
  } else {
    for (const s of splits) {
      const btn = document.createElement('button');
      btn.className = 'context-btn';
      btn.textContent = s.label;
      btn.addEventListener('click', () => runSplit(s));
      contextActionsEl.appendChild(btn);
    }
  }

  // 世界のようす
  worldStatusEl.innerHTML = '';
  const chips: Array<{ text: string; cls: string }> = [];
  if (state.isDarkBase) {
    chips.push(
      state.isLit
        ? { text: '☀ 明かりあり', cls: 'active' }
        : { text: '🌙 暗闇', cls: 'warn' }
    );
  }
  if (state.toxicDiluted) chips.push({ text: '💧 毒沼が淡い（通行可）', cls: 'active' });
  if (state.player.isHermit) chips.push({ text: '☁ 仙人（谷を飛行可）', cls: 'active' });
  if (state.entities.some((e) => e.role === 'STRONG_UNIT')) {
    chips.push({ text: '💪 男（連動・怪力）', cls: 'active' });
  }
  if (chips.length === 0) {
    chips.push({ text: '✨ 通常状態', cls: '' });
  }
  for (const c of chips) {
    const span = document.createElement('span');
    span.className = `status-chip ${c.cls}`;
    span.textContent = c.text;
    worldStatusEl.appendChild(span);
  }

  // ヒント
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

  // ログ
  kanjiLogEl.innerHTML = '';
  if (state.kanjiLog.length === 0) {
    kanjiLogEl.innerHTML = `<li class="log-empty">まだ漢字を変化させていません</li>`;
  } else {
    for (const entry of state.kanjiLog.slice(0, 8)) {
      const li = document.createElement('li');
      const arrow = entry.kind === 'MERGE' ? `${entry.formula}＝${entry.result}` : `${entry.formula}→${entry.result}`;
      li.innerHTML = `<span class="log-formula">${arrow}</span><span>${entry.meaning.slice(0, 14)}</span>`;
      kanjiLogEl.appendChild(li);
    }
  }

  // クリアモーダル
  if (state.won && clearOverlay.classList.contains('hidden')) {
    clearedStages.add(def.id);
    populateStageSelect();
    clearStageName.textContent = `${def.jaNumber}：${def.title}`;
    const star = state.moves <= def.parMoves ? ' ★★★ 目標達成！' : '';
    clearStats.textContent = `クリア手数: ${state.moves} 手（目標 ${def.parMoves} 手）${star}`;
    clearKanji.innerHTML = '';
    for (const log of state.kanjiLog) {
      const chip = document.createElement('span');
      chip.className = 'clear-chip';
      chip.textContent =
        log.kind === 'MERGE' ? `${log.formula}＝${log.result}` : `${log.formula}→${log.result}`;
      clearKanji.appendChild(chip);
    }
    btnNextStage.textContent =
      def.id < STAGES.length ? '次の問題へ →' : '🎉 全十問制覇！第一問へ';
    clearOverlay.classList.remove('hidden');
  }
}

window.addEventListener('keydown', (e) => {
  if (!dexOverlay.classList.contains('hidden')) {
    if (e.key === 'Escape') dexOverlay.classList.add('hidden');
    return;
  }
  if (!choiceOverlay.classList.contains('hidden')) {
    if (e.key === 'Escape') choiceOverlay.classList.add('hidden');
    return;
  }
  if (!clearOverlay.classList.contains('hidden')) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const next = engine.getState().stageId < STAGES.length ? engine.getState().stageId + 1 : 1;
      loadStage(next);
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
    triggerSplit();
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

canvas.addEventListener('click', (e) => {
  if (engine.getState().won) return;
  const rect = canvas.getBoundingClientRect();
  const gx = Math.floor(((e.clientX - rect.left) * (canvas.width / rect.width)) / TILE_SIZE);
  const gy = Math.floor(((e.clientY - rect.top) * (canvas.height / rect.height)) / TILE_SIZE);
  const state = engine.getState();

  const ent = state.entities.find((item) => item.x === gx && item.y === gy);
  if (ent) {
    const splitOpt = engine.getSplitForEntity(ent.id);
    if (splitOpt) {
      runSplit(splitOpt);
      return;
    }
  }

  const dx = gx - state.player.x;
  const dy = gy - state.player.y;
  if (Math.abs(dx) + Math.abs(dy) === 1) {
    const dir: Direction = dx === 1 ? 'RIGHT' : dx === -1 ? 'LEFT' : dy === 1 ? 'DOWN' : 'UP';
    engine.move(dir);
    sound.play(engine.getState().lastSound);
    syncUI();
  }
});

btnSplit.addEventListener('click', () => triggerSplit());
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
  btnSound.textContent = sound.enabled ? '🔊 音 ON' : '🔇 音 OFF';
});
btnDex.addEventListener('click', () => openDex());
dexClose.addEventListener('click', () => dexOverlay.classList.add('hidden'));
choiceCancel.addEventListener('click', () => choiceOverlay.classList.add('hidden'));
stageSelect.addEventListener('change', () => loadStage(Number(stageSelect.value)));
btnReplay.addEventListener('click', () => loadStage(engine.getState().stageId));
btnNextStage.addEventListener('click', () => {
  const next = engine.getState().stageId < STAGES.length ? engine.getState().stageId + 1 : 1;
  loadStage(next);
});

function loop(now: number): void {
  renderer.render(engine.getState(), engine.getAvailableSplits(), engine.getEffects(), now);
  requestAnimationFrame(loop);
}

populateStageSelect();
syncUI();
requestAnimationFrame(loop);
