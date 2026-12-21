import { Direction } from '../engine/types';

export interface TouchPadHandlers {
  onMove: (dir: Direction) => void;
  onCenterAction?: () => void;
  centerLabel?: string;
  isDisabled?: () => boolean;
}

/**
 * スマホ向け：Canvasスワイプ操作＋画面下タッチ十字キーを自動セットアップ
 */
export function setupMobileTouchControls(
  canvas: HTMLCanvasElement,
  mountAfterEl: HTMLElement,
  handlers: TouchPadHandlers
): HTMLElement {
  canvas.style.touchAction = 'none';
  let startX = 0;
  let startY = 0;
  let tracking = false;

  canvas.addEventListener(
    'touchstart',
    (e) => {
      if (handlers.isDisabled?.() || e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      tracking = true;
    },
    { passive: true }
  );

  canvas.addEventListener(
    'touchend',
    (e) => {
      if (!tracking || handlers.isDisabled?.() || e.changedTouches.length === 0) return;
      tracking = false;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      const threshold = 24;
      if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

      if (Math.abs(dx) > Math.abs(dy)) {
        handlers.onMove(dx > 0 ? 'RIGHT' : 'LEFT');
      } else {
        handlers.onMove(dy > 0 ? 'DOWN' : 'UP');
      }
    },
    { passive: true }
  );

  const pad = document.createElement('div');
  pad.className = 'touch-dpad';
  pad.setAttribute('aria-label', 'タッチ操作パッド');
  const centerBtnHtml = handlers.onCenterAction
    ? `<button type="button" class="dpad-btn dpad-center" data-act="center">${handlers.centerLabel ?? '✂'}</button>`
    : `<div class="dpad-spacer"></div>`;

  pad.innerHTML = `
    <div class="dpad-grid">
      <div></div>
      <button type="button" class="dpad-btn" data-dir="UP" aria-label="上">▲</button>
      <div></div>
      <button type="button" class="dpad-btn" data-dir="LEFT" aria-label="左">◀</button>
      ${centerBtnHtml}
      <button type="button" class="dpad-btn" data-dir="RIGHT" aria-label="右">▶</button>
      <div></div>
      <button type="button" class="dpad-btn" data-dir="DOWN" aria-label="下">▼</button>
      <div></div>
    </div>
    <p class="dpad-hint">📱 盤面スワイプまたは十字キーで操作できます</p>
  `;

  pad.addEventListener('click', (e) => {
    if (handlers.isDisabled?.()) return;
    const target = (e.target as HTMLElement).closest('button');
    if (!target) return;
    const dir = target.dataset.dir as Direction | undefined;
    if (dir) {
      handlers.onMove(dir);
    } else if (target.dataset.act === 'center' && handlers.onCenterAction) {
      handlers.onCenterAction();
    }
  });

  mountAfterEl.insertAdjacentElement('afterend', pad);
  return pad;
}
