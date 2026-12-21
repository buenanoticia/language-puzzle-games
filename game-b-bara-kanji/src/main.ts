import './style.css';
import { KanjiGameEngine } from './engine/gameEngine';
import {
  BASIC_KANJI_LIST,
  COMPOUND_KANJI_LIST,
  findSplitRecipe,
  getKanjiInfo,
  KANJI_RECIPES,
  layoutLabel,
} from './engine/kanjiData';
import { formatSolverStep, SolveResult, solveStageBFS } from './engine/solver';
import { tileTypeToChar } from './engine/stages';
import { Direction, KanjiEntity, SplitOption, StageDefinition, TileType } from './engine/types';
import {
  CHAPTER_RANGES,
  createBlankStage,
  StageStore,
  toJaStageNumber,
} from './editor/stageStore';
import { KanjiCanvasRenderer, TILE_SIZE } from './renderer/canvasRenderer';
import { WafuSound } from './renderer/sound';
import { setupMobileTouchControls } from './renderer/touchControls';

// DOM参照
const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const tabPlay = document.getElementById('tab-play') as HTMLButtonElement;
const tabEditor = document.getElementById('tab-editor') as HTMLButtonElement;
const stageSelect = document.getElementById('stage-select') as HTMLSelectElement;
const stageNumberEl = document.getElementById('stage-number') as HTMLElement;
const stageTitleEl = document.getElementById('stage-title') as HTMLElement;
const stageTagEl = document.getElementById('stage-tag') as HTMLElement;
const moveCountEl = document.getElementById('move-count') as HTMLElement;
const parCountEl = document.getElementById('par-count') as HTMLElement;
const progressBadgeEl = document.getElementById('progress-badge') as HTMLElement;

const playSidebar = document.getElementById('play-sidebar') as HTMLElement;
const editorSidebar = document.getElementById('editor-sidebar') as HTMLElement;
const playActionBar = document.getElementById('play-action-bar') as HTMLElement;
const editorActionBar = document.getElementById('editor-action-bar') as HTMLElement;

const contextActionsEl = document.getElementById('context-actions') as HTMLElement;
const worldStatusEl = document.getElementById('world-status') as HTMLElement;
const hintBoxEl = document.getElementById('hint-box') as HTMLElement;
const kanjiLogEl = document.getElementById('kanji-log') as HTMLElement;
const dexCountEl = document.getElementById('dex-count') as HTMLElement;

const btnSplit = document.getElementById('btn-split') as HTMLButtonElement;
const btnUndo = document.getElementById('btn-undo') as HTMLButtonElement;
const btnReset = document.getElementById('btn-reset') as HTMLButtonElement;
const btnPlayToEditor = document.getElementById('btn-play-to-editor') as HTMLButtonElement;
const btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
const btnSound = document.getElementById('btn-sound') as HTMLButtonElement;
const btnLearn = document.getElementById('btn-learn') as HTMLButtonElement;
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
const btnBackEditor = document.getElementById('btn-back-editor') as HTMLButtonElement;
const btnNextStage = document.getElementById('btn-next-stage') as HTMLButtonElement;

// エディタ用DOM
const edSlotSelect = document.getElementById('ed-slot-select') as HTMLSelectElement;
const edProgressText = document.getElementById('ed-progress-text') as HTMLElement;
const btnEdNextEmpty = document.getElementById('btn-ed-next-empty') as HTMLButtonElement;
const btnEdClear = document.getElementById('btn-ed-clear') as HTMLButtonElement;
const btnEdSolve = document.getElementById('btn-ed-solve') as HTMLButtonElement;
const btnEdReplaySol = document.getElementById('btn-ed-replay-sol') as HTMLButtonElement;
const btnEdTestPlay = document.getElementById('btn-ed-testplay') as HTMLButtonElement;
const btnEdSave = document.getElementById('btn-ed-save') as HTMLButtonElement;
const btnEdApplyPar = document.getElementById('btn-ed-apply-par') as HTMLButtonElement;
const solverResultEl = document.getElementById('solver-result') as HTMLElement;
const solverStepsEl = document.getElementById('solver-steps') as HTMLElement;
const ptabTerrain = document.getElementById('ptab-terrain') as HTMLButtonElement;
const ptabBasic = document.getElementById('ptab-basic') as HTMLButtonElement;
const ptabCompound = document.getElementById('ptab-compound') as HTMLButtonElement;
const paletteGrid = document.getElementById('palette-grid') as HTMLElement;
const entityModifiers = document.getElementById('entity-modifiers') as HTMLElement;
const edTitle = document.getElementById('ed-title') as HTMLInputElement;
const edTag = document.getElementById('ed-tag') as HTMLInputElement;
const edPar = document.getElementById('ed-par') as HTMLInputElement;
const edDark = document.getElementById('ed-dark') as HTMLInputElement;
const edHint1 = document.getElementById('ed-hint-1') as HTMLInputElement;
const edHint2 = document.getElementById('ed-hint-2') as HTMLInputElement;
const edHint3 = document.getElementById('ed-hint-3') as HTMLInputElement;
const btnEdCopyTs = document.getElementById('btn-ed-copy-ts') as HTMLButtonElement;
const btnEdExportJson = document.getElementById('btn-ed-export-json') as HTMLButtonElement;
const btnEdImportJson = document.getElementById('btn-ed-import-json') as HTMLButtonElement;
const fileImportJson = document.getElementById('file-import-json') as HTMLInputElement;
const edToast = document.getElementById('ed-toast') as HTMLElement;

// コアインスタンス
const store = new StageStore();
const engine = new KanjiGameEngine(store.getOrCreateStage(1));
const renderer = new KanjiCanvasRenderer(canvas);
const sound = new WafuSound();

type AppMode = 'PLAY' | 'EDITOR';
type PaintTool =
  | { kind: 'TILE'; tile: TileType; label: string; glyph: string }
  | { kind: 'PLAYER'; label: string; glyph: string }
  | { kind: 'ERASE'; label: string; glyph: string }
  | { kind: 'KANJI'; char: string };

const TERRAIN_TOOLS: PaintTool[] = [
  { kind: 'TILE', tile: 'FLOOR', label: '床', glyph: '□' },
  { kind: 'TILE', tile: 'SOLID_WALL', label: '壁', glyph: '■' },
  { kind: 'TILE', tile: 'GOAL', label: 'ゴール', glyph: '完' },
  { kind: 'TILE', tile: 'SWITCH', label: '押', glyph: '押' },
  { kind: 'TILE', tile: 'GATE', label: '封(門)', glyph: '封' },
  { kind: 'TILE', tile: 'TOXIC', label: '毒沼', glyph: '毒' },
  { kind: 'TILE', tile: 'FLAME_WALL', label: '炎壁', glyph: '炎' },
  { kind: 'TILE', tile: 'OLD_WALL', label: '石垣', glyph: '垣' },
  { kind: 'TILE', tile: 'CHASM', label: '谷', glyph: '谷' },
  { kind: 'TILE', tile: 'VINE_WALL', label: 'イバラ', glyph: '荊' },
  { kind: 'TILE', tile: 'QUICKSAND', label: 'ぬかるみ', glyph: '沼' },
  { kind: 'TILE', tile: 'FAKE_WALL', label: '偽壁', glyph: '偽' },
  { kind: 'PLAYER', label: 'ふで君', glyph: '🖌' },
  { kind: 'ERASE', label: '消しゴム', glyph: '⌫' },
];

let mode: AppMode = 'PLAY';
let testPlayingFromEditor = false;
let revealedHints = 0;
const clearedStages = new Set<number>();

// エディタ状態
let draftStage: StageDefinition = store.getOrCreateStage(1);
let activePaletteTab: 'TERRAIN' | 'BASIC' | 'COMPOUND' = 'TERRAIN';
let selectedTool: PaintTool = TERRAIN_TOOLS[1]; // 壁
let entityModifier: 'NORMAL' | 'ENEMY' | 'ALLY' | 'IRON' = 'NORMAL';
let hoverCell: { x: number; y: number } | null = null;
let isPainting = false;
let paintButton = 0;

// ソルバー＆自動再生状態
let lastSolveResult: SolveResult | null = null;
let replayTimer: number | null = null;
let replayIndex = 0;

function stopSolutionReplay(): void {
  if (replayTimer !== null) {
    window.clearInterval(replayTimer);
    replayTimer = null;
  }
  btnEdReplaySol.textContent = '▶ 解法を自動再生';
  // エディタ表示中なら編集中ドラフトへ戻す
  if (mode === 'EDITOR') {
    engine.loadCustomStage(draftStage);
  }
  renderSolverSteps(-1);
}

function showEditorToast(msg: string): void {
  edToast.textContent = msg;
  edToast.classList.remove('hidden');
  window.setTimeout(() => edToast.classList.add('hidden'), 2400);
}

function updateProgressBadges(): void {
  const { populated, verified, total } = store.getProgressCount();
  progressBadgeEl.textContent = `収録 ${populated} / ${total}`;
  edProgressText.textContent = `${populated} / ${total} 問 (検証済 ${verified})`;
}

function populatePlayStageSelect(): void {
  const curId = engine.getState().stageId;
  stageSelect.innerHTML = '';
  for (const ch of CHAPTER_RANGES) {
    const group = document.createElement('optgroup');
    group.label = ch.label;
    let count = 0;
    for (let id = ch.from; id <= ch.to; id++) {
      const s = store.getStage(id);
      if (!s) continue;
      count++;
      const opt = document.createElement('option');
      opt.value = String(s.id);
      const star = clearedStages.has(s.id) ? '★ ' : '';
      const customMark = store.isCustom(s.id) ? '✎ ' : '';
      opt.textContent = `${star}${customMark}${s.id}問 ${s.title}`;
      if (s.id === curId) opt.selected = true;
      group.appendChild(opt);
    }
    if (count > 0) stageSelect.appendChild(group);
  }
}

function populateEditorSlotSelect(): void {
  edSlotSelect.innerHTML = '';
  for (const ch of CHAPTER_RANGES) {
    const group = document.createElement('optgroup');
    group.label = ch.label;
    for (let id = ch.from; id <= ch.to; id++) {
      const opt = document.createElement('option');
      opt.value = String(id);
      const existing = store.getStage(id);
      const verified = store.getVerifiedMoves(id);
      const badge = verified !== undefined ? `✅(${verified}手) ` : existing ? '● ' : '○ ';
      opt.textContent = `${badge}${id}. ${existing ? existing.title : '(空きスロット)'}`;
      if (id === draftStage.id) opt.selected = true;
      group.appendChild(opt);
    }
    edSlotSelect.appendChild(group);
  }
}

function loadPlayStage(id: number, fromEditor = false): void {
  stopSolutionReplay();
  testPlayingFromEditor = fromEditor;
  const def = store.getOrCreateStage(id);
  engine.loadCustomStage(def);
  revealedHints = 0;
  choiceOverlay.classList.add('hidden');
  clearOverlay.classList.add('hidden');
  btnBackEditor.classList.toggle('hidden', !fromEditor);
  populatePlayStageSelect();
  updateProgressBadges();
  syncUI();
}

function loadEditorSlot(id: number): void {
  stopSolutionReplay();
  draftStage = store.getOrCreateStage(id);
  lastSolveResult = null;
  engine.loadCustomStage(draftStage);
  syncEditorMetaInputs();
  renderSolverPanel();
  populateEditorSlotSelect();
  updateProgressBadges();
  syncUI();
}

function syncEditorMetaInputs(): void {
  edTitle.value = draftStage.title;
  edTag.value = draftStage.tag;
  edPar.value = String(draftStage.parMoves);
  edDark.checked = Boolean(draftStage.isDark);
  edHint1.value = draftStage.hints[0] ?? '';
  edHint2.value = draftStage.hints[1] ?? '';
  edHint3.value = draftStage.hints[2] ?? '';
}

function pullEditorMetaInputs(): void {
  draftStage.title = edTitle.value.trim() || `問題 ${draftStage.id}`;
  draftStage.tag = edTag.value.trim() || '自作';
  draftStage.parMoves = Math.max(1, Number(edPar.value) || 12);
  draftStage.isDark = edDark.checked;
  draftStage.hints = [edHint1.value, edHint2.value, edHint3.value];
  draftStage.jaNumber = toJaStageNumber(draftStage.id);
}

function setMode(nextMode: AppMode): void {
  stopSolutionReplay();
  mode = nextMode;
  const isEd = mode === 'EDITOR';
  tabPlay.classList.toggle('active', !isEd);
  tabEditor.classList.toggle('active', isEd);
  playSidebar.classList.toggle('hidden', isEd);
  editorSidebar.classList.toggle('hidden', !isEd);
  playActionBar.classList.toggle('hidden', isEd);
  editorActionBar.classList.toggle('hidden', !isEd);
  touchPadEl.classList.toggle('hidden', isEd);
  choiceOverlay.classList.add('hidden');
  clearOverlay.classList.add('hidden');

  if (isEd) {
    loadEditorSlot(engine.getState().stageId);
  } else {
    loadPlayStage(draftStage.id, false);
  }
}

function renderPalette(): void {
  paletteGrid.innerHTML = '';
  let tools: PaintTool[] = [];
  if (activePaletteTab === 'TERRAIN') {
    tools = TERRAIN_TOOLS;
    entityModifiers.classList.add('hidden');
  } else if (activePaletteTab === 'BASIC') {
    tools = BASIC_KANJI_LIST.map((char) => ({ kind: 'KANJI', char }));
    entityModifiers.classList.remove('hidden');
  } else {
    tools = COMPOUND_KANJI_LIST.map((char) => ({ kind: 'KANJI', char }));
    entityModifiers.classList.remove('hidden');
  }

  for (const t of tools) {
    const btn = document.createElement('button');
    btn.className = 'pal-btn';
    const isSel =
      t.kind === selectedTool.kind &&
      ((t.kind === 'TILE' && selectedTool.kind === 'TILE' && t.tile === selectedTool.tile) ||
        (t.kind === 'KANJI' && selectedTool.kind === 'KANJI' && t.char === selectedTool.char) ||
        t.kind === 'PLAYER' ||
        t.kind === 'ERASE');
    if (isSel) btn.classList.add('selected');

    if (t.kind === 'KANJI') {
      const info = getKanjiInfo(t.char);
      btn.title = `${t.char} (${info.reading} / ${info.en}): ${info.meaning}`;
      btn.innerHTML = `<span class="pal-glyph">${t.char}</span><span class="pal-label">${info.reading.slice(0, 4)}</span>`;
    } else {
      btn.innerHTML = `<span class="pal-glyph">${t.glyph}</span><span class="pal-label">${t.label}</span>`;
    }

    btn.addEventListener('click', () => {
      selectedTool = t;
      renderPalette();
    });
    paletteGrid.appendChild(btn);
  }
}

function applyPaintAt(gx: number, gy: number, rightClick: boolean): void {
  if (gx < 0 || gy < 0 || gx >= 11 || gy >= 8) return;
  stopSolutionReplay();
  lastSolveResult = null;

  const setTile = (tile: TileType) => {
    const ch = tileTypeToChar(tile);
    const row = draftStage.layout[gy];
    draftStage.layout[gy] = row.slice(0, gx) + ch + row.slice(gx + 1);
  };

  if (rightClick || selectedTool.kind === 'ERASE') {
    const entIdx = draftStage.entities.findIndex((e) => e.x === gx && e.y === gy);
    if (entIdx >= 0) {
      draftStage.entities.splice(entIdx, 1);
    } else {
      setTile('FLOOR');
    }
  } else if (selectedTool.kind === 'TILE') {
    setTile(selectedTool.tile);
    if (selectedTool.tile === 'SOLID_WALL') {
      draftStage.entities = draftStage.entities.filter((e) => !(e.x === gx && e.y === gy));
    }
  } else if (selectedTool.kind === 'PLAYER') {
    draftStage.playerStart = { x: gx, y: gy };
    setTile('FLOOR');
  } else if (selectedTool.kind === 'KANJI') {
    // 同じ位置の既存漢字を置き換え
    draftStage.entities = draftStage.entities.filter((e) => !(e.x === gx && e.y === gy));
    const newEnt: Omit<KanjiEntity, 'id'> = { char: selectedTool.char, x: gx, y: gy };
    if (selectedTool.char === '人' && entityModifier === 'ENEMY') {
      newEnt.role = 'ENEMY';
    } else if (selectedTool.char === '人' && entityModifier === 'ALLY') {
      newEnt.role = 'ALLY';
    } else if (selectedTool.char === '男') {
      newEnt.role = 'STRONG_UNIT';
    } else if (selectedTool.char === '岩' && entityModifier === 'IRON') {
      newEnt.isHard = true;
      newEnt.isHeavyIron = true;
    }
    draftStage.entities.push(newEnt);
    // 壁の上に漢字を置いたら自動で床にする
    if (draftStage.layout[gy][gx] === '#') {
      setTile('FLOOR');
    }
  }

  engine.loadCustomStage(draftStage);
  renderSolverPanel();
  syncUI();
}

function renderSolverSteps(playingIdx: number): void {
  if (!lastSolveResult || lastSolveResult.status !== 'SOLVED') {
    solverStepsEl.classList.add('hidden');
    solverStepsEl.innerHTML = '';
    return;
  }
  solverStepsEl.classList.remove('hidden');
  solverStepsEl.innerHTML = '';
  lastSolveResult.steps.forEach((step, idx) => {
    const span = document.createElement('span');
    span.className = idx === playingIdx ? 'step-chip playing' : 'step-chip';
    span.textContent = formatSolverStep(step);
    solverStepsEl.appendChild(span);
  });
}

function renderSolverPanel(): void {
  if (!lastSolveResult) {
    solverResultEl.innerHTML =
      '<p class="panel-note">「🤖 自動ソルバーで検証」を押すと、クリア可否・最短手数・意図しない抜け道を自動チェックします。</p>';
    btnEdReplaySol.disabled = true;
    btnEdApplyPar.classList.add('hidden');
    renderSolverSteps(-1);
    return;
  }

  if (lastSolveResult.status === 'SOLVED') {
    solverResultEl.innerHTML = `<div class="solver-ok">✅ 最短 ${lastSolveResult.steps.length} 手でクリア可能！（探索 ${lastSolveResult.exploredStates.toLocaleString()} 状態 / ${lastSolveResult.elapsedMs}ms）</div>`;
    btnEdReplaySol.disabled = false;
    btnEdApplyPar.classList.remove('hidden');
    renderSolverSteps(-1);
  } else if (lastSolveResult.status === 'UNSOLVABLE') {
    solverResultEl.innerHTML = `<div class="solver-fail">❌ クリア不可（詰み）です（全 ${lastSolveResult.exploredStates.toLocaleString()} 状態を探索 / ${lastSolveResult.elapsedMs}ms）</div>`;
    btnEdReplaySol.disabled = true;
    btnEdApplyPar.classList.add('hidden');
    renderSolverSteps(-1);
  } else {
    solverResultEl.innerHTML = `<div class="solver-warn">⏱ 探索上限（${lastSolveResult.exploredStates.toLocaleString()} 状態）に到達。複雑すぎるか詰んでいる可能性があります。</div>`;
    btnEdReplaySol.disabled = true;
    btnEdApplyPar.classList.add('hidden');
    renderSolverSteps(-1);
  }
}

function runSolver(): void {
  stopSolutionReplay();
  pullEditorMetaInputs();
  solverResultEl.innerHTML = '<p class="panel-note">🤖 探索中…</p>';
  window.setTimeout(() => {
    lastSolveResult = solveStageBFS(draftStage, 70000);
    if (lastSolveResult.status === 'SOLVED') {
      store.saveStage(draftStage);
      store.setVerified(draftStage.id, lastSolveResult.steps.length);
      populateEditorSlotSelect();
      populatePlayStageSelect();
      updateProgressBadges();
      sound.play('MERGE');
    } else {
      sound.play('BLOCKED');
    }
    renderSolverPanel();
  }, 20);
}

function toggleSolutionReplay(): void {
  if (replayTimer !== null) {
    stopSolutionReplay();
    return;
  }
  if (!lastSolveResult || lastSolveResult.status !== 'SOLVED') return;
  const steps = lastSolveResult.steps;
  engine.loadCustomStage(draftStage);
  replayIndex = 0;
  btnEdReplaySol.textContent = '⏹ 再生を停止';

  replayTimer = window.setInterval(() => {
    if (replayIndex >= steps.length) {
      window.clearInterval(replayTimer!);
      replayTimer = null;
      btnEdReplaySol.textContent = '▶ 解法を自動再生';
      return;
    }
    const step = steps[replayIndex];
    renderSolverSteps(replayIndex);
    if (step.kind === 'MOVE') {
      engine.move(step.dir);
    } else {
      const opt = engine
        .getAvailableSplits()
        .find((o) => o.char === step.char);
      if (opt) engine.executeSplit(opt);
    }
    sound.play(engine.getState().lastSound);
    syncUI();
    replayIndex++;
  }, 280);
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
  // エディタ中でも全レシピを確認できるよう、全合成漢字＋発見済み基本漢字を表示
  const allChars = Array.from(
    new Set([...KANJI_RECIPES.map((r) => r.result), ...engine.getDiscoveredKanji()])
  );
  for (const ch of allChars) {
    const info = getKanjiInfo(ch);
    const recipe = findSplitRecipe(ch);
    const recipeLine = recipe
      ? `<div class="dex-recipe">${recipe.partA} ＋ ${recipe.partB}（${layoutLabel(recipe.layout)}）</div>`
      : '';
    const div = document.createElement('div');
    div.className = 'dex-item';
    div.innerHTML = `<div><span class="dex-char">${ch}</span><span class="dex-read">${info.reading} / ${info.en} (${info.jlpt})</span></div>${recipeLine}<p class="dex-desc">${info.meaning}</p>`;
    dexList.appendChild(div);
  }
  dexOverlay.classList.remove('hidden');
}

function syncUI(): void {
  const state = engine.getState();
  const def = engine.getStageDefinition();
  const splits = engine.getAvailableSplits();

  stageNumberEl.textContent = mode === 'EDITOR' ? toJaStageNumber(draftStage.id) : def.jaNumber;
  stageTitleEl.textContent = mode === 'EDITOR' ? draftStage.title : def.title;
  stageTagEl.textContent = mode === 'EDITOR' ? draftStage.tag : def.tag;
  moveCountEl.textContent = String(state.moves);
  parCountEl.textContent = String(mode === 'EDITOR' ? draftStage.parMoves : def.parMoves);
  dexCountEl.textContent = String(KANJI_RECIPES.length);

  if (mode === 'EDITOR') return;

  btnSplit.disabled = splits.length === 0 || state.won;
  contextActionsEl.innerHTML = '';
  if (splits.length === 0) {
    contextActionsEl.innerHTML =
      '<p class="panel-note">合成漢字の隣に立つと分解できます（合体は漢字同士を押して挟み込みます）。</p>';
  } else {
    for (const s of splits) {
      const btn = document.createElement('button');
      btn.className = 'context-btn';
      btn.textContent = s.label;
      btn.addEventListener('click', () => runSplit(s));
      contextActionsEl.appendChild(btn);
    }
  }

  worldStatusEl.innerHTML = '';
  const chips: Array<{ text: string; cls: string }> = [];
  if (state.isDarkBase) {
    chips.push(
      state.isLit
        ? { text: '☀ 明かりあり', cls: 'active' }
        : { text: '🌙 暗闇', cls: 'warn' }
    );
  }
  if (state.toxicDiluted) chips.push({ text: '💧 毒沼が淡い', cls: 'active' });
  if (state.quicksandSolid) chips.push({ text: '🧱 ぬかるみが固い', cls: 'active' });
  if (state.chasmBridged) chips.push({ text: '🌿 森のツタ橋', cls: 'active' });
  if (state.player.isHermit) chips.push({ text: '☁ 仙人（飛行可）', cls: 'active' });
  if (state.entities.some((e) => e.role === 'STRONG_UNIT')) {
    chips.push({ text: '💪 男（連動怪力）', cls: 'active' });
  }
  if (chips.length === 0) chips.push({ text: '✨ 通常状態', cls: '' });
  for (const c of chips) {
    const span = document.createElement('span');
    span.className = `status-chip ${c.cls}`;
    span.textContent = c.text;
    worldStatusEl.appendChild(span);
  }

  hintBoxEl.innerHTML = '';
  if (revealedHints === 0) {
    hintBoxEl.innerHTML =
      '<p class="panel-note">困ったら「💡 ヒント (H)」を押すと、段階的にヒントが開きます（全3段階）。</p>';
  } else {
    for (let i = 0; i < revealedHints; i++) {
      const txt = def.hints[i] || '（ヒント未設定）';
      const div = document.createElement('div');
      div.className = 'hint-item';
      div.textContent = `ヒント ${i + 1}: ${txt}`;
      hintBoxEl.appendChild(div);
    }
  }

  kanjiLogEl.innerHTML = '';
  if (state.kanjiLog.length === 0) {
    kanjiLogEl.innerHTML = '<li class="log-empty">まだ漢字を変化させていません</li>';
  } else {
    for (const entry of state.kanjiLog.slice(0, 8)) {
      const li = document.createElement('li');
      const arrow =
        entry.kind === 'MERGE'
          ? `${entry.formula}＝${entry.result}`
          : `${entry.formula}→${entry.result}`;
      li.innerHTML = `<span class="log-formula">${arrow}</span><span>${entry.meaning.slice(0, 14)}</span>`;
      kanjiLogEl.appendChild(li);
    }
  }

  if (state.won && clearOverlay.classList.contains('hidden')) {
    clearedStages.add(def.id);
    populatePlayStageSelect();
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
    const allStages = store.getAllPopulatedStages();
    const curIdx = allStages.findIndex((s) => s.id === def.id);
    const hasNext = curIdx >= 0 && curIdx + 1 < allStages.length;
    btnNextStage.textContent = hasNext ? '次の問題へ →' : '🎉 第一問へ戻る';
    clearOverlay.classList.remove('hidden');
  }
}

// =========================================================================
// イベントバインディング
// =========================================================================
function getCanvasGridPos(e: MouseEvent): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: Math.floor(((e.clientX - rect.left) * (canvas.width / rect.width)) / TILE_SIZE),
    y: Math.floor(((e.clientY - rect.top) * (canvas.height / rect.height)) / TILE_SIZE),
  };
}

canvas.addEventListener('contextmenu', (e) => {
  if (mode === 'EDITOR') e.preventDefault();
});

canvas.addEventListener('mousedown', (e) => {
  const pos = getCanvasGridPos(e);
  if (mode === 'EDITOR') {
    isPainting = true;
    paintButton = e.button;
    applyPaintAt(pos.x, pos.y, e.button === 2);
    return;
  }

  if (engine.getState().won) return;
  const state = engine.getState();
  const ent = state.entities.find((item) => item.x === pos.x && item.y === pos.y);
  if (ent) {
    const splitOpt = engine.getSplitForEntity(ent.id);
    if (splitOpt) {
      runSplit(splitOpt);
      return;
    }
  }
  const dx = pos.x - state.player.x;
  const dy = pos.y - state.player.y;
  if (Math.abs(dx) + Math.abs(dy) === 1) {
    const dir: Direction = dx === 1 ? 'RIGHT' : dx === -1 ? 'LEFT' : dy === 1 ? 'DOWN' : 'UP';
    engine.move(dir);
    sound.play(engine.getState().lastSound);
    syncUI();
  }
});

canvas.addEventListener('mousemove', (e) => {
  const pos = getCanvasGridPos(e);
  hoverCell = pos;
  if (mode === 'EDITOR' && isPainting) {
    applyPaintAt(pos.x, pos.y, paintButton === 2);
  }
});

window.addEventListener('mouseup', () => {
  isPainting = false;
});

canvas.addEventListener('mouseleave', () => {
  hoverCell = null;
});

window.addEventListener('keydown', (e) => {
  if (!dexOverlay.classList.contains('hidden')) {
    if (e.key === 'Escape') dexOverlay.classList.add('hidden');
    return;
  }
  if (!choiceOverlay.classList.contains('hidden')) {
    if (e.key === 'Escape') choiceOverlay.classList.add('hidden');
    return;
  }
  // 入力欄フォーカス中やエディタモード中は移動キーを奪わない
  const tag = (document.activeElement?.tagName ?? '').toLowerCase();
  if (mode === 'EDITOR' || tag === 'input' || tag === 'textarea' || tag === 'select') {
    return;
  }

  if (!clearOverlay.classList.contains('hidden')) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const allStages = store.getAllPopulatedStages();
      const curIdx = allStages.findIndex((s) => s.id === engine.getState().stageId);
      const nextId = curIdx >= 0 && curIdx + 1 < allStages.length ? allStages[curIdx + 1].id : allStages[0].id;
      loadPlayStage(nextId, false);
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

// タブ＆共通ボタン
tabPlay.addEventListener('click', () => setMode('PLAY'));
tabEditor.addEventListener('click', () => setMode('EDITOR'));
btnPlayToEditor.addEventListener('click', () => setMode('EDITOR'));
btnBackEditor.addEventListener('click', () => setMode('EDITOR'));

btnLearn.addEventListener('click', () => {
  renderer.showLearningMeta = !renderer.showLearningMeta;
  btnLearn.textContent = renderer.showLearningMeta ? '🎓 学習 ON' : '🎓 学習 OFF';
  btnLearn.classList.toggle('active', renderer.showLearningMeta);
});
btnSound.addEventListener('click', () => {
  sound.enabled = !sound.enabled;
  btnSound.textContent = sound.enabled ? '🔊 音 ON' : '🔇 音 OFF';
});
btnDex.addEventListener('click', () => openDex());
dexClose.addEventListener('click', () => dexOverlay.classList.add('hidden'));
choiceCancel.addEventListener('click', () => choiceOverlay.classList.add('hidden'));

stageSelect.addEventListener('change', () => {
  const id = Number(stageSelect.value);
  if (mode === 'EDITOR') {
    loadEditorSlot(id);
  } else {
    loadPlayStage(id, false);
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
btnReplay.addEventListener('click', () => loadPlayStage(engine.getState().stageId, testPlayingFromEditor));
btnNextStage.addEventListener('click', () => {
  const allStages = store.getAllPopulatedStages();
  const curIdx = allStages.findIndex((s) => s.id === engine.getState().stageId);
  const nextId = curIdx >= 0 && curIdx + 1 < allStages.length ? allStages[curIdx + 1].id : allStages[0].id;
  loadPlayStage(nextId, false);
});

// エディタ固有イベント
edSlotSelect.addEventListener('change', () => loadEditorSlot(Number(edSlotSelect.value)));
btnEdNextEmpty.addEventListener('click', () => loadEditorSlot(store.findFirstEmptySlot(11)));
btnEdClear.addEventListener('click', () => {
  stopSolutionReplay();
  draftStage = createBlankStage(draftStage.id);
  lastSolveResult = null;
  engine.loadCustomStage(draftStage);
  syncEditorMetaInputs();
  renderSolverPanel();
  syncUI();
});

ptabTerrain.addEventListener('click', () => {
  activePaletteTab = 'TERRAIN';
  ptabTerrain.classList.add('active');
  ptabBasic.classList.remove('active');
  ptabCompound.classList.remove('active');
  renderPalette();
});
ptabBasic.addEventListener('click', () => {
  activePaletteTab = 'BASIC';
  ptabTerrain.classList.remove('active');
  ptabBasic.classList.add('active');
  ptabCompound.classList.remove('active');
  renderPalette();
});
ptabCompound.addEventListener('click', () => {
  activePaletteTab = 'COMPOUND';
  ptabTerrain.classList.remove('active');
  ptabBasic.classList.remove('active');
  ptabCompound.classList.add('active');
  renderPalette();
});

document.querySelectorAll<HTMLInputElement>('input[name="ent-mod"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    entityModifier = radio.value as typeof entityModifier;
  });
});

for (const input of [edTitle, edTag, edPar, edDark, edHint1, edHint2, edHint3]) {
  input.addEventListener('input', () => {
    pullEditorMetaInputs();
    engine.loadCustomStage(draftStage);
    syncUI();
  });
}

btnEdSolve.addEventListener('click', () => runSolver());
btnEdReplaySol.addEventListener('click', () => toggleSolutionReplay());
btnEdApplyPar.addEventListener('click', () => {
  if (lastSolveResult && lastSolveResult.status === 'SOLVED') {
    draftStage.parMoves = Math.max(1, lastSolveResult.steps.length);
    edPar.value = String(draftStage.parMoves);
    store.saveStage(draftStage);
    syncUI();
    showEditorToast(`目標手数を ${draftStage.parMoves} 手に反映しました！`);
  }
});

btnEdSave.addEventListener('click', () => {
  pullEditorMetaInputs();
  store.saveStage(draftStage);
  populateEditorSlotSelect();
  populatePlayStageSelect();
  updateProgressBadges();
  sound.play('MERGE');
  showEditorToast(`💾 第${draftStage.id}問をブラウザに保存しました！`);
});

btnEdTestPlay.addEventListener('click', () => {
  pullEditorMetaInputs();
  store.saveStage(draftStage);
  stopSolutionReplay();
  mode = 'PLAY';
  tabPlay.classList.add('active');
  tabEditor.classList.remove('active');
  playSidebar.classList.remove('hidden');
  editorSidebar.classList.add('hidden');
  playActionBar.classList.remove('hidden');
  editorActionBar.classList.add('hidden');
  touchPadEl.classList.remove('hidden');
  loadPlayStage(draftStage.id, true);
});

btnEdCopyTs.addEventListener('click', async () => {
  pullEditorMetaInputs();
  const code = store.formatStageAsTypeScript(draftStage);
  try {
    await navigator.clipboard.writeText(code);
    showEditorToast('📋 TypeScript ステージ定義をコピーしました！');
  } catch {
    showEditorToast('コピーに失敗しました（JSON書出をご利用ください）');
  }
});

btnEdExportJson.addEventListener('click', () => {
  pullEditorMetaInputs();
  store.saveStage(draftStage);
  const blob = new Blob([store.exportAllAsJson()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'bara-kanji-99-stages.json';
  a.click();
  URL.revokeObjectURL(url);
  showEditorToast('💾 JSONファイルを書き出しました！');
});

btnEdImportJson.addEventListener('click', () => fileImportJson.click());
fileImportJson.addEventListener('change', async () => {
  const file = fileImportJson.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const count = store.importFromJson(text);
    populateEditorSlotSelect();
    populatePlayStageSelect();
    updateProgressBadges();
    loadEditorSlot(draftStage.id);
    showEditorToast(`📂 ${count}問のステージを読み込みました！`);
  } catch {
    showEditorToast('❌ JSONの読み込みに失敗しました');
  }
  fileImportJson.value = '';
});

// レンダリングループ
function loop(now: number): void {
  renderer.render(
    engine.getState(),
    engine.getAvailableSplits(),
    engine.getEffects(),
    now,
    {
      editorMode: mode === 'EDITOR' && replayTimer === null,
      hoverCell: mode === 'EDITOR' ? hoverCell : null,
    }
  );
  requestAnimationFrame(loop);
}

const touchPadEl = setupMobileTouchControls(canvas, playActionBar, {
  onMove: (dir) => {
    engine.move(dir);
    sound.play(engine.getState().lastSound);
    syncUI();
  },
  onCenterAction: () => triggerSplit(),
  centerLabel: '✂',
  isDisabled: () => mode === 'EDITOR',
});

renderPalette();
populatePlayStageSelect();
populateEditorSlotSelect();
updateProgressBadges();
syncUI();
requestAnimationFrame(loop);
