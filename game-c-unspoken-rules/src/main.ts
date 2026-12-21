import './style.css';
import { GlyphGameEngine } from './engine/gameEngine';
import { getPictogramSymbol, PICTOGRAM_PALETTE } from './engine/glyphs';
import { STAGES } from './engine/stages';
import { Direction, GlyphId } from './engine/types';
import { GlyphCanvasRenderer, TILE_SIZE } from './renderer/canvasRenderer';
import { drawGlyphSymbol } from './renderer/glyphDrawer';
import { NotebookSound } from './renderer/sound';
import { setupMobileTouchControls } from './renderer/touchControls';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const stageSelect = document.getElementById('stage-select') as HTMLSelectElement;
const stageNumberEl = document.getElementById('stage-number') as HTMLElement;
const stageTitleEl = document.getElementById('stage-title') as HTMLElement;
const moveCountEl = document.getElementById('move-count') as HTMLElement;
const ruleCountEl = document.getElementById('rule-count') as HTMLElement;
const decodedBadgeEl = document.getElementById('decoded-badge') as HTMLElement;
const glyphGridEl = document.getElementById('glyph-grid') as HTMLElement;
const pickerTitleEl = document.getElementById('picker-title') as HTMLElement;
const selectedPreviewEl = document.getElementById('selected-glyph-preview') as HTMLElement;
const previewCanvas = document.getElementById('preview-canvas') as HTMLCanvasElement;
const previewStatusEl = document.getElementById('preview-status') as HTMLElement;
const previewMemoEl = document.getElementById('preview-memo') as HTMLInputElement;
const iconPaletteEl = document.getElementById('icon-palette') as HTMLElement;
const confirmToastEl = document.getElementById('confirm-toast') as HTMLElement;

const btnUndo = document.getElementById('btn-undo') as HTMLButtonElement;
const btnReset = document.getElementById('btn-reset') as HTMLButtonElement;
const btnSound = document.getElementById('btn-sound') as HTMLButtonElement;
const btnNotebookFocus = document.getElementById('btn-notebook-focus') as HTMLButtonElement;

const clearOverlay = document.getElementById('clear-overlay') as HTMLElement;
const clearStageName = document.getElementById('clear-stage-name') as HTMLElement;
const clearStats = document.getElementById('clear-stats') as HTMLElement;
const btnReplay = document.getElementById('btn-replay') as HTMLButtonElement;
const btnNextStage = document.getElementById('btn-next-stage') as HTMLButtonElement;

const engine = new GlyphGameEngine(1);
const renderer = new GlyphCanvasRenderer(canvas);
const sound = new NotebookSound();

let selectedGlyph: GlyphId | null = 'N_SELF';
const clearedStages = new Set<number>();
let toastTimer: number | undefined;

function populateStageSelect(): void {
  const cur = engine.getState().stageId;
  stageSelect.innerHTML = '';
  for (const s of STAGES) {
    const opt = document.createElement('option');
    opt.value = String(s.id);
    const mark = clearedStages.has(s.id) ? '★ ' : '';
    opt.textContent = `${mark}${s.title}`;
    if (s.id === cur) opt.selected = true;
    stageSelect.appendChild(opt);
  }
}

function loadStage(id: number): void {
  engine.loadStage(id);
  clearOverlay.classList.add('hidden');
  populateStageSelect();
  syncUI();
}

function showConfirmToast(count: number): void {
  confirmToastEl.textContent = `✦ ${count} GLYPHS DECODED! ✦`;
  confirmToastEl.classList.remove('hidden');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    confirmToastEl.classList.add('hidden');
  }, 2400);
}

function renderNotebook(): void {
  const entries = engine.getNotebookEntries();
  const { confirmed, total } = engine.getConfirmedCount();
  decodedBadgeEl.textContent = `◈ ${confirmed} / ${total}`;

  glyphGridEl.innerHTML = '';
  for (const entry of entries) {
    const card = document.createElement('button');
    card.className = 'glyph-card';
    if (selectedGlyph === entry.glyphId) card.classList.add('selected');
    if (entry.confirmed) card.classList.add('confirmed');

    const c = document.createElement('canvas');
    c.width = 40;
    c.height = 40;
    const ctx = c.getContext('2d');
    if (ctx) {
      drawGlyphSymbol(ctx, entry.glyphId, 20, 20, 0.72);
    }
    card.appendChild(c);

    const iconDiv = document.createElement('div');
    iconDiv.className = 'glyph-card-icon';
    iconDiv.textContent = entry.assignedIcon ? getPictogramSymbol(entry.assignedIcon) : '·';
    card.appendChild(iconDiv);

    if (entry.confirmed) {
      const check = document.createElement('span');
      check.className = 'glyph-card-check';
      check.textContent = '✦';
      card.appendChild(check);
    }

    card.addEventListener('click', () => {
      selectedGlyph = entry.glyphId;
      renderNotebook();
    });
    glyphGridEl.appendChild(card);
  }

  // 選択中記号のピッカー更新
  if (!selectedGlyph || !engine.getNotebookEntry(selectedGlyph)) {
    pickerTitleEl.textContent = '記号を選択してください';
    selectedPreviewEl.classList.add('hidden');
    iconPaletteEl.innerHTML = '';
    return;
  }

  const selEntry = engine.getNotebookEntry(selectedGlyph)!;
  pickerTitleEl.textContent = selEntry.confirmed
    ? '✦ 解読確定済み（スタンプ済）'
    : '推測したピクトグラムを貼る';
  selectedPreviewEl.classList.remove('hidden');

  const pctx = previewCanvas.getContext('2d');
  if (pctx) {
    pctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    drawGlyphSymbol(pctx, selEntry.glyphId, 26, 26, 1.0);
  }

  previewStatusEl.className = selEntry.confirmed ? 'preview-status confirmed' : 'preview-status';
  previewStatusEl.textContent = selEntry.confirmed
    ? `✦ 確定: ${getPictogramSymbol(selEntry.assignedIcon)}`
    : selEntry.assignedIcon
      ? `仮ラベル: ${getPictogramSymbol(selEntry.assignedIcon)}`
      : '未割り当て（仮ラベルを選んでください）';

  previewMemoEl.value = selEntry.memo;

  iconPaletteEl.innerHTML = '';
  for (const pic of PICTOGRAM_PALETTE) {
    const btn = document.createElement('button');
    btn.className = 'icon-btn';
    if (selEntry.assignedIcon === pic.id) btn.classList.add('active');
    btn.disabled = selEntry.confirmed;
    btn.textContent = pic.symbol;
    btn.addEventListener('click', () => {
      if (!selectedGlyph) return;
      const nextIcon = selEntry.assignedIcon === pic.id ? null : pic.id;
      const newlyConfirmed = engine.assignIcon(selectedGlyph, nextIcon);
      if (newlyConfirmed.length > 0) {
        sound.play('CONFIRM');
        showConfirmToast(newlyConfirmed.length);
      } else {
        sound.play('MOVE');
      }
      renderNotebook();
    });
    iconPaletteEl.appendChild(btn);
  }
}

function syncUI(): void {
  const state = engine.getState();
  const def = engine.getStageDefinition();

  stageNumberEl.textContent = def.code;
  stageTitleEl.textContent = def.title;
  moveCountEl.textContent = String(state.moves);
  ruleCountEl.textContent = String(state.activeRules.length);

  renderNotebook();

  if (state.won && clearOverlay.classList.contains('hidden')) {
    clearedStages.add(def.id);
    populateStageSelect();
    clearStageName.textContent = def.title;
    clearStats.textContent = `STEPS: ${state.moves}`;
    btnNextStage.textContent = def.id < STAGES.length ? 'NEXT →' : '★ PAGE 01';
    clearOverlay.classList.remove('hidden');
  }
}

previewMemoEl.addEventListener('input', () => {
  if (selectedGlyph) {
    engine.setMemo(selectedGlyph, previewMemoEl.value);
  }
});

window.addEventListener('keydown', (e) => {
  // メモ入力中はゲームキーを無効化
  if (document.activeElement === previewMemoEl) return;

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
    sound.play('UNDO');
    syncUI();
  }
});

// 盤面の記号タイルをクリックすると、そのまま解読ノートで選択！
canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const gx = Math.floor(((e.clientX - rect.left) * (canvas.width / rect.width)) / TILE_SIZE);
  const gy = Math.floor(((e.clientY - rect.top) * (canvas.height / rect.height)) / TILE_SIZE);
  const state = engine.getState();

  const clickedGlyph = state.entities.find(
    (ent) => ent.kind === 'GLYPH' && ent.x === gx && ent.y === gy
  );
  if (clickedGlyph && clickedGlyph.glyphId) {
    selectedGlyph = clickedGlyph.glyphId;
    sound.play('MOVE');
    renderNotebook();
    return;
  }

  // 主人公の隣接マスをクリックしたら1歩移動
  const you = state.entities.find((ent) => ent.kind === 'OBJECT' && ent.objType === 'OBJ_SELF');
  if (you) {
    const dx = gx - you.x;
    const dy = gy - you.y;
    if (Math.abs(dx) + Math.abs(dy) === 1) {
      const dir: Direction = dx === 1 ? 'RIGHT' : dx === -1 ? 'LEFT' : dy === 1 ? 'DOWN' : 'UP';
      engine.move(dir);
      sound.play(engine.getState().lastSound);
      syncUI();
    }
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
  sound.play('UNDO');
  syncUI();
});
btnSound.addEventListener('click', () => {
  sound.enabled = !sound.enabled;
  btnSound.textContent = sound.enabled ? '🔊 SE ON' : '🔇 SE OFF';
});
btnNotebookFocus.addEventListener('click', () => {
  previewMemoEl.focus();
});
stageSelect.addEventListener('change', () => loadStage(Number(stageSelect.value)));
btnReplay.addEventListener('click', () => loadStage(engine.getState().stageId));
btnNextStage.addEventListener('click', () => {
  const next = engine.getState().stageId < STAGES.length ? engine.getState().stageId + 1 : 1;
  loadStage(next);
});

function loop(now: number): void {
  renderer.render(engine, selectedGlyph, engine.getEffects(), now);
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
  });
}

populateStageSelect();
syncUI();
requestAnimationFrame(loop);
