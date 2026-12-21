import { ActionOption, GridState, TileType, VisualEffect, WordEntity } from '../engine/types';
import { getWordDef } from '../engine/words';

export const TILE_SIZE = 64;

const INK = '#222634';
const PAPER_BG = '#fbf6ea';

/**
 * 手描きノートの落書きが動くような「3フレームゆるいワブル」用オフセット
 */
function wobble(seed: number, frame: number, amp = 1.3): number {
  const s = Math.sin(seed * 12.9898 + frame * 78.233) * 43758.5453;
  return ((s - Math.floor(s)) * 2 - 1) * amp;
}

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  public showJapanese = true;

  constructor(private canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = context;
  }

  public render(
    state: GridState,
    availableActions: ActionOption[],
    effects: VisualEffect[],
    nowMs: number
  ): void {
    const frame = Math.floor(nowMs / 220) % 3;

    const targetW = state.width * TILE_SIZE;
    const targetH = state.height * TILE_SIZE;
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    // 1. 方眼ノートの紙面背景
    this.drawNotebookPaper(targetW, targetH);

    // 2. 床・地形タイル描画
    for (let y = 0; y < state.height; y++) {
      for (let x = 0; x < state.width; x++) {
        this.drawTile(x, y, state.tiles[y][x], state, frame);
      }
    }

    // 3. 床の文字ふせんタイル描画
    for (const lt of state.letters) {
      this.drawLetterTile(lt.x, lt.y, lt.char, Boolean(lt.isInsert), frame);
    }

    // アクティブな変身対象エンティティIDのマップ
    const actionMap = new Map<string, ActionOption[]>();
    for (const act of availableActions) {
      if (act.kind === 'SWAP') {
        actionMap.set(act.entityAId, [...(actionMap.get(act.entityAId) ?? []), act]);
        actionMap.set(act.entityBId, [...(actionMap.get(act.entityBId) ?? []), act]);
      } else {
        actionMap.set(act.entityId, [...(actionMap.get(act.entityId) ?? []), act]);
      }
    }

    // 4. ワードオブジェクト描画
    for (const ent of state.entities) {
      this.drawWordEntity(ent, state, actionMap.get(ent.id) ?? [], frame);
    }

    // 5. 新主人公：ゆるい「えんぴつ君」描画
    this.drawPlayer(state, frame);

    // 6. ポップアップエフェクト描画
    for (const fx of effects) {
      this.drawEffect(fx, nowMs);
    }
  }

  private drawNotebookPaper(width: number, height: number): void {
    const ctx = this.ctx;
    ctx.fillStyle = PAPER_BG;
    ctx.fillRect(0, 0, width, height);

    // 細かい方眼線（16px間隔）
    const subStep = TILE_SIZE / 4;
    ctx.strokeStyle = 'rgba(120, 170, 215, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= width; x += subStep) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = 0; y <= height; y += subStep) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();

    // タイル境界のやや濃い方眼線（64px間隔）
    ctx.strokeStyle = 'rgba(100, 150, 200, 0.36)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= width; x += TILE_SIZE) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = 0; y <= height; y += TILE_SIZE) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();

    // ノートの赤い縦マージン線（さりげないアクセント）
    ctx.strokeStyle = 'rgba(239, 100, 100, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(TILE_SIZE - 4, 0);
    ctx.lineTo(TILE_SIZE - 4, height);
    ctx.stroke();
  }

  private drawWobblyRect(
    x: number,
    y: number,
    w: number,
    h: number,
    seed: number,
    frame: number,
    amp = 1.2
  ): void {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x + wobble(seed + 1, frame, amp), y + wobble(seed + 2, frame, amp));
    ctx.lineTo(x + w + wobble(seed + 3, frame, amp), y + wobble(seed + 4, frame, amp));
    ctx.lineTo(x + w + wobble(seed + 5, frame, amp), y + h + wobble(seed + 6, frame, amp));
    ctx.lineTo(x + wobble(seed + 7, frame, amp), y + h + wobble(seed + 8, frame, amp));
    ctx.closePath();
  }

  private drawTile(
    gx: number,
    gy: number,
    tile: TileType,
    state: GridState,
    frame: number
  ): void {
    const ctx = this.ctx;
    const x = gx * TILE_SIZE;
    const y = gy * TILE_SIZE;
    const seed = gx * 31 + gy * 17;

    switch (tile) {
      case 'SOLID_WALL': {
        // ノートに鉛筆で斜線塗りしたようなゆるい壁
        ctx.fillStyle = '#dde3ec';
        this.drawWobblyRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6, seed, frame, 0.9);
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.26)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let d = -TILE_SIZE; d < TILE_SIZE * 2; d += 10) {
          ctx.moveTo(x + d, y);
          ctx.lineTo(x + d - 28, y + TILE_SIZE);
        }
        ctx.stroke();
        ctx.restore();
        this.drawWobblyRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6, seed, frame, 0.9);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }

      case 'CRACKED_WALL': {
        ctx.fillStyle = '#e7d5cc';
        this.drawWobblyRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8, seed, frame, 1.2);
        ctx.fill();
        ctx.strokeStyle = '#9a4e3d';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        // 濃いインクのヒビ割れ線
        ctx.beginPath();
        ctx.moveTo(x + 14, y + 10);
        ctx.lineTo(x + 32, y + 28);
        ctx.lineTo(x + 24, y + 40);
        ctx.lineTo(x + 48, y + 54);
        ctx.moveTo(x + 32, y + 28);
        ctx.lineTo(x + 50, y + 16);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        ctx.stroke();
        break;
      }

      case 'WATER': {
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        // 水色サインペンの波線
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2.3;
        for (let row = 0; row < 2; row++) {
          const wy = y + 21 + row * 22;
          const shift = frame * 3;
          ctx.beginPath();
          ctx.moveTo(x + 8, wy);
          ctx.quadraticCurveTo(x + 20 + shift, wy - 5, x + 32, wy);
          ctx.quadraticCurveTo(x + 44 + shift, wy + 5, x + 56, wy);
          ctx.stroke();
        }
        break;
      }

      case 'ICE_FLOOR': {
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        this.drawWobblyRect(x + 5, y + 5, TILE_SIZE - 10, TILE_SIZE - 10, seed, frame, 0.7);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 14, y + 24);
        ctx.lineTo(x + 28, y + 12);
        ctx.moveTo(x + 36, y + 50);
        ctx.lineTo(x + 52, y + 36);
        ctx.stroke();
        break;
      }

      case 'BLIZZARD': {
        ctx.fillStyle = '#dbeafe';
        ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        ctx.strokeStyle = '#2563eb';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const sx = x + ((i * 17 + frame * 11) % 50) + 7;
          const sy = y + ((i * 19 + frame * 7) % 48) + 8;
          ctx.beginPath();
          ctx.moveTo(sx - 4, sy);
          ctx.lineTo(sx + 4, sy);
          ctx.moveTo(sx, sy - 4);
          ctx.lineTo(sx, sy + 4);
          ctx.stroke();
        }
        break;
      }

      case 'SWITCH': {
        ctx.fillStyle = '#fef3c7';
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE / 2, 20 + wobble(seed, frame, 0.7), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#b45309';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('SW', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        break;
      }

      case 'HEAVY_SWITCH': {
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 2.8;
        this.drawWobblyRect(x + 9, y + 9, TILE_SIZE - 18, TILE_SIZE - 18, seed, frame, 0.9);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#92400e';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('HEAVY', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        break;
      }

      case 'GATE': {
        if (state.gatesOpen) {
          ctx.fillStyle = 'rgba(134, 239, 172, 0.25)';
          ctx.fillRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12);
          ctx.strokeStyle = '#16a34a';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.strokeRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12);
          ctx.setLineDash([]);
          ctx.fillStyle = '#15803d';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('OPEN', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        } else {
          ctx.fillStyle = '#f3e8ff';
          this.drawWobblyRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8, seed, frame, 1.0);
          ctx.fill();
          ctx.strokeStyle = '#7e22ce';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          for (let i = 1; i <= 3; i++) {
            const bx = x + (TILE_SIZE / 4) * i;
            ctx.beginPath();
            ctx.moveTo(bx, y + 8);
            ctx.lineTo(bx, y + TILE_SIZE - 8);
            ctx.strokeStyle = '#9333ea';
            ctx.lineWidth = 2.5;
            ctx.stroke();
          }
        }
        break;
      }

      case 'POWER': {
        ctx.fillStyle = '#fef08a';
        this.drawWobblyRect(x + 8, y + 8, TILE_SIZE - 16, TILE_SIZE - 16, seed, frame, 0.9);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        // くっきり手描き稲妻ポリゴン
        ctx.fillStyle = '#ea580c';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x + 35, y + 14);
        ctx.lineTo(x + 21, y + 34);
        ctx.lineTo(x + 31, y + 34);
        ctx.lineTo(x + 27, y + 50);
        ctx.lineTo(x + 43, y + 29);
        ctx.lineTo(x + 33, y + 29);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'POWER_TARGET': {
        ctx.fillStyle = state.powerLit ? '#bbf7d0' : '#f1f5f9';
        this.drawWobblyRect(x + 8, y + 8, TILE_SIZE - 16, TILE_SIZE - 16, seed, frame, 0.9);
        ctx.fill();
        ctx.strokeStyle = state.powerLit ? '#15803d' : '#64748b';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = state.powerLit ? '#166534' : '#475569';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(state.powerLit ? 'ON!' : 'OFF', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        break;
      }

      case 'NARROW_HOLE': {
        ctx.fillStyle = '#dde3ec';
        this.drawWobblyRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6, seed, frame, 0.9);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE - 14, 13, Math.PI, 0);
        ctx.lineTo(x + TILE_SIZE / 2 + 13, y + TILE_SIZE - 4);
        ctx.lineTo(x + TILE_SIZE / 2 - 13, y + TILE_SIZE - 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#db2777';
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }

      case 'SWAP_PAD': {
        ctx.fillStyle = '#f3e8ff';
        this.drawWobblyRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12, seed, frame, 1.0);
        ctx.fill();
        ctx.strokeStyle = '#9333ea';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = '#6b21a8';
        ctx.font = 'bold 21px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⇄', x + TILE_SIZE / 2, y + TILE_SIZE / 2 - 6);
        ctx.font = 'bold 9px monospace';
        ctx.fillText('SWAP', x + TILE_SIZE / 2, y + TILE_SIZE - 15);
        break;
      }

      case 'CUT_PAD': {
        // ノートの「キリトリ線（赤点線）」＋ハサミ！
        ctx.fillStyle = '#ffe4e6';
        ctx.fillRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12);
        ctx.save();
        ctx.strokeStyle = '#e11d48';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([5, 3]);
        ctx.strokeRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12);
        ctx.restore();
        ctx.fillStyle = '#be123c';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✂', x + TILE_SIZE / 2, y + TILE_SIZE / 2 - 6);
        ctx.font = 'bold 9px monospace';
        ctx.fillText('CUT', x + TILE_SIZE / 2, y + TILE_SIZE - 15);
        break;
      }

      default:
        break;
    }
  }

  private drawLetterTile(
    gx: number,
    gy: number,
    char: string,
    isInsert: boolean,
    frame: number
  ): void {
    const ctx = this.ctx;
    const cx = gx * TILE_SIZE + TILE_SIZE / 2;
    const cy = gy * TILE_SIZE + TILE_SIZE / 2 + Math.sin(frame * 2.1) * 1.8;
    const size = 38;

    // ふせんの影
    ctx.fillStyle = 'rgba(34, 38, 52, 0.16)';
    ctx.fillRect(cx - size / 2 + 3, cy - size / 2 + 4, size, size);

    // 黄色 or ピンクのふせん本体
    ctx.fillStyle = isInsert ? '#fbcfe8' : '#fef08a';
    this.drawWobblyRect(cx - size / 2, cy - size / 2, size, size, gx * 13 + gy * 7, frame, 1.1);
    ctx.fill();
    ctx.strokeStyle = isInsert ? '#be185d' : INK;
    ctx.lineWidth = 2.3;
    ctx.stroke();

    // 上部のテープ風ライン
    ctx.fillStyle = isInsert ? 'rgba(219, 39, 119, 0.25)' : 'rgba(217, 119, 6, 0.24)';
    ctx.fillRect(cx - size / 2 + 2, cy - size / 2 + 2, size - 4, 6);

    ctx.fillStyle = isInsert ? '#9d174d' : INK;
    ctx.font = isInsert ? 'bold 18px monospace' : 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isInsert ? `+${char}` : char, cx, cy + 3);
  }

  private drawWordEntity(
    ent: WordEntity,
    state: GridState,
    actions: ActionOption[],
    frame: number
  ): void {
    const ctx = this.ctx;
    const x = ent.x * TILE_SIZE;
    const y = ent.y * TILE_SIZE;
    const cx = x + TILE_SIZE / 2;
    const cy = y + TILE_SIZE / 2 - 7;
    const def = getWordDef(ent.word);
    const seed = ent.x * 19 + ent.y * 23 + ent.word.charCodeAt(0);
    const isActionable = actions.length > 0;

    // 変身可能なとき：蛍光ペンハイライト＋赤ペン点線枠！
    if (isActionable) {
      ctx.save();
      ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6, 8);
      ctx.fill();
      ctx.strokeStyle = frame % 2 === 0 ? '#e11d48' : '#ea580c';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6);
      ctx.restore();
    }

    // サインペン＆色鉛筆風のゆるいスプライト描画
    ctx.save();
    this.drawCuteSprite(ent, cx, cy, def.color, def.accent, state.powerLit, seed, frame);
    ctx.restore();

    // 下部の英単語ラベル（白い単語シール＋インク枠）
    const labelY = y + TILE_SIZE - 13;
    const word = ent.word;
    const labelW = Math.max(46, word.length * 10 + 12);

    ctx.fillStyle = 'rgba(34, 38, 52, 0.14)';
    ctx.beginPath();
    ctx.roundRect(cx - labelW / 2 + 1.5, labelY - 7.5, labelW, 18, 5);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cx - labelW / 2, labelY - 9, labelW, 18, 5);
    ctx.fill();
    ctx.strokeStyle = isActionable ? '#e11d48' : INK;
    ctx.lineWidth = isActionable ? 2 : 1.5;
    ctx.stroke();

    // 変身対象スロットを蛍光黄マーカー＋赤ペン文字で強調！
    const highlightSlots = new Set<number>();
    for (const act of actions) {
      if (act.kind === 'REPLACE' || act.kind === 'SWAP') {
        highlightSlots.add(act.slotIndex);
      } else if (act.kind === 'CUT') {
        highlightSlots.add(act.cutIndex);
      }
    }

    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const charStep = 9.5;
    const startX = cx - ((word.length - 1) * charStep) / 2;

    for (let i = 0; i < word.length; i++) {
      const chX = startX + i * charStep;
      if (highlightSlots.has(i)) {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(chX - 4.8, labelY - 7, 9.6, 14);
        ctx.fillStyle = '#dc2626';
      } else {
        ctx.fillStyle = INK;
      }
      ctx.fillText(word[i], chX, labelY + 0.5);
    }

    // 日本語ミニ訳（設定ON時、変身対象の上部にふせん表示）
    if (this.showJapanese && isActionable) {
      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(cx - 28, y - 5, 56, 14, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#92400e';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText(def.ja.split('（')[0], cx, y + 2);
    }
  }

  private drawCuteSprite(
    ent: WordEntity,
    cx: number,
    cy: number,
    color: string,
    accent: string,
    powerLit: boolean,
    seed: number,
    frame: number
  ): void {
    const ctx = this.ctx;
    const wx = wobble(seed, frame, 1.1);
    const wy = wobble(seed + 5, frame, 1.1);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    switch (ent.word) {
      case 'WALL': {
        ctx.fillStyle = '#cbd5e1';
        this.drawWobblyRect(cx - 20, cy - 15, 40, 30, seed, frame, 1.1);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 19, cy);
        ctx.lineTo(cx + 19, cy);
        ctx.moveTo(cx, cy - 14);
        ctx.lineTo(cx, cy);
        ctx.stroke();
        break;
      }

      case 'BALL': {
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(cx + wx, cy + wy, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = '#fff7ed';
        ctx.beginPath();
        ctx.arc(cx - 5 + wx, cy - 5 + wy, 4, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'FIRE': {
        const outer = ent.fireproof ? '#a855f7' : '#f97316';
        const inner = ent.fireproof ? '#a5f3fc' : '#fef08a';
        ctx.fillStyle = outer;
        ctx.beginPath();
        ctx.moveTo(cx + wx, cy - 19 + wy);
        ctx.quadraticCurveTo(cx + 19, cy - 2, cx + 13, cy + 13);
        ctx.quadraticCurveTo(cx, cy + 18, cx - 13, cy + 13);
        ctx.quadraticCurveTo(cx - 19, cy - 2, cx + wx, cy - 19 + wy);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = inner;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 7 + wy);
        ctx.quadraticCurveTo(cx + 8, cy + 4, cx, cy + 11);
        ctx.quadraticCurveTo(cx - 8, cy + 4, cx, cy - 7 + wy);
        ctx.fill();
        break;
      }

      case 'WIRE': {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(cx - 22, cy + wy);
        ctx.lineTo(cx - 7, cy - 6 + wy);
        ctx.lineTo(cx + 7, cy + 6 + wy);
        ctx.lineTo(cx + 22, cy + wy);
        ctx.stroke();
        ctx.strokeStyle = powerLit ? '#fde047' : '#fbbf24';
        ctx.lineWidth = 3.5;
        ctx.stroke();
        if (powerLit) {
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cx, cy, 5 + (frame % 2) * 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }

      case 'WOOD': {
        ctx.fillStyle = '#d97706';
        this.drawWobblyRect(cx - 19, cy - 12, 38, 24, seed, frame, 1.1);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.stroke();
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath();
        ctx.arc(cx - 9, cy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'FOOD': {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 8, 19, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(cx, cy + 2, 11, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // 湯気
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(cx + i * 7, cy - 9);
          ctx.quadraticCurveTo(cx + i * 7 + (frame - 1) * 3, cy - 14, cx + i * 7, cy - 19);
          ctx.stroke();
        }
        break;
      }

      case 'WOLF': {
        ctx.fillStyle = ent.satisfied ? '#86efac' : '#cbd5e1';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        // 耳
        ctx.beginPath();
        ctx.moveTo(cx - 12, cy - 5);
        ctx.lineTo(cx - 15, cy - 19);
        ctx.lineTo(cx - 3, cy - 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + 12, cy - 5);
        ctx.lineTo(cx + 15, cy - 19);
        ctx.lineTo(cx + 3, cy - 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // 顔
        ctx.beginPath();
        ctx.arc(cx + wx, cy + 2 + wy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        if (ent.satisfied) {
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('^ ^', cx, cy + 2);
        } else {
          ctx.beginPath();
          ctx.arc(cx - 5, cy, 2.5, 0, Math.PI * 2);
          ctx.arc(cx + 5, cy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'COAT': {
        ctx.fillStyle = '#f9a8d4';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy - 15);
        ctx.lineTo(cx + 8, cy - 15);
        ctx.lineTo(cx + 19, cy + 9);
        ctx.lineTo(cx + 11, cy + 13);
        ctx.lineTo(cx + 9, cy + 2);
        ctx.lineTo(cx + 12, cy + 15);
        ctx.lineTo(cx - 12, cy + 15);
        ctx.lineTo(cx - 9, cy + 2);
        ctx.lineTo(cx - 11, cy + 13);
        ctx.lineTo(cx - 19, cy + 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'BOAT': {
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(cx - 21, cy - 2 + wy);
        ctx.lineTo(cx + 21, cy - 2 + wy);
        ctx.lineTo(cx + 13, cy + 13 + wy);
        ctx.lineTo(cx - 13, cy + 13 + wy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 18 + wy);
        ctx.lineTo(cx + 13, cy - 4 + wy);
        ctx.lineTo(cx, cy - 4 + wy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'HOLD': {
        ctx.fillStyle = '#94a3b8';
        this.drawWobblyRect(cx - 17, cy - 14, 34, 28, seed, frame, 0.8);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 11, cy - 8);
        ctx.lineTo(cx + 11, cy + 8);
        ctx.moveTo(cx + 11, cy - 8);
        ctx.lineTo(cx - 11, cy + 8);
        ctx.stroke();
        break;
      }

      case 'COLD': {
        ctx.fillStyle = '#67e8f9';
        this.drawWobblyRect(cx - 16, cy - 14, 32, 28, seed, frame, 1.1);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.stroke();
        ctx.fillStyle = '#0e7490';
        ctx.font = 'bold 19px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('❄', cx, cy + 1);
        break;
      }

      case 'GOLD': {
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx - 13, cy - 11 + wy);
        ctx.lineTo(cx + 13, cy - 11 + wy);
        ctx.lineTo(cx + 20, cy + 11 + wy);
        ctx.lineTo(cx - 20, cy + 11 + wy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#b45309';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✦', cx + 12, cy - 10);
        break;
      }

      case 'BAR': {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.5;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(cx + i * 11, cy - 15);
          ctx.lineTo(cx + i * 11, cy + 13);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(cx - 17, cy - 7);
        ctx.lineTo(cx + 17, cy - 7);
        ctx.moveTo(cx - 17, cy + 5);
        ctx.lineTo(cx + 17, cy + 5);
        ctx.stroke();
        break;
      }

      case 'CAR': {
        ctx.fillStyle = '#f87171';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(cx - 20, cy - 4 + wy, 40, 15, 5);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.roundRect(cx - 11, cy - 14 + wy, 22, 12, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(cx - 7, cy - 11 + wy, 14, 6);
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(cx - 11, cy + 12 + wy, 4.5, 0, Math.PI * 2);
        ctx.arc(cx + 11, cy + 12 + wy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'CAT': {
        ctx.fillStyle = '#fdba74';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 4 + wy, 16, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 11, cy - 3);
        ctx.lineTo(cx - 13, cy - 14);
        ctx.lineTo(cx - 4, cy - 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#64748b';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(frame === 0 ? 'z' : frame === 1 ? 'zz' : 'Zzz', cx + 12, cy - 10);
        break;
      }

      case 'LOCK': {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(cx, cy - 7, 8, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        this.drawWobblyRect(cx - 14, cy - 5, 28, 20, seed, frame, 0.9);
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(cx, cy + 5, 3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'ROCK': {
        ctx.fillStyle = '#a8a29e';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx - 17, cy + 11);
        ctx.lineTo(cx - 13, cy - 9);
        ctx.lineTo(cx + 2, cy - 15);
        ctx.lineTo(cx + 17, cy - 5);
        ctx.lineTo(cx + 15, cy + 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'ROSE': {
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 13);
        ctx.lineTo(cx, cy - 3);
        ctx.moveTo(cx, cy + 5);
        ctx.lineTo(cx - 9, cy);
        ctx.moveTo(cx, cy + 2);
        ctx.lineTo(cx + 9, cy - 3);
        ctx.stroke();
        ctx.fillStyle = '#fb7185';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx + wx, cy - 8 + wy, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'TRAIN': {
        ctx.fillStyle = '#60a5fa';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.fillRect(cx - 20, cy - 7 + wy, 40, 18);
        ctx.strokeRect(cx - 20, cy - 7 + wy, 40, 18);
        ctx.fillStyle = '#93c5fd';
        ctx.fillRect(cx - 15, cy - 16 + wy, 13, 9);
        ctx.strokeRect(cx - 15, cy - 16 + wy, 13, 9);
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(cx - 11, cy + 12 + wy, 4.2, 0, Math.PI * 2);
        ctx.arc(cx + 11, cy + 12 + wy, 4.2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'RAIN': {
        ctx.fillStyle = '#bae6fd';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx - 8, cy - 6, 8, 0, Math.PI * 2);
        ctx.arc(cx + 2, cy - 9, 10, 0, Math.PI * 2);
        ctx.arc(cx + 11, cy - 6, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2.4;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(cx + i * 8, cy + 4);
          ctx.lineTo(cx + i * 8 - 2, cy + 12 + (frame % 2) * 2);
          ctx.stroke();
        }
        break;
      }

      case 'STAIR': {
        ctx.fillStyle = '#d6d3d1';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx - 17, cy + 13);
        ctx.lineTo(cx - 17, cy + 4);
        ctx.lineTo(cx - 6, cy + 4);
        ctx.lineTo(cx - 6, cy - 5);
        ctx.lineTo(cx + 6, cy - 5);
        ctx.lineTo(cx + 6, cy - 13);
        ctx.lineTo(cx + 17, cy - 13);
        ctx.lineTo(cx + 17, cy + 13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'ICE': {
        ctx.fillStyle = '#a5f3fc';
        this.drawWobblyRect(cx - 15, cy - 13, 30, 26, seed, frame, 1.0);
        ctx.fill();
        ctx.strokeStyle = '#0891b2';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        break;
      }

      case 'MICE': {
        ctx.fillStyle = '#fbcfe8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx + wx, cy + 3 + wy, 12, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx - 7, cy - 6, 5.5, 0, Math.PI * 2);
        ctx.arc(cx + 4, cy - 6, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(cx + 6, cy + 2, 2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'FLAG': {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy + 14);
        ctx.lineTo(cx - 10, cy - 16);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx - 9, cy - 15);
        ctx.lineTo(cx + 16, cy - 8 + wy);
        ctx.lineTo(cx - 9, cy - 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'STAR': {
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 17 : 7.5;
          const a = (Math.PI / 5) * i - Math.PI / 2 + frame * 0.1;
          const sx = cx + Math.cos(a) * r;
          const sy = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'HALL': {
        ctx.fillStyle = '#a7f3d0';
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy + 2, 16, Math.PI, 0);
        ctx.lineTo(cx + 16, cy + 14);
        ctx.lineTo(cx - 16, cy + 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy + 5, 9, Math.PI, 0);
        ctx.lineTo(cx + 9, cy + 14);
        ctx.lineTo(cx - 9, cy + 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'BELL': {
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx - 15, cy + 11 + wy);
        ctx.quadraticCurveTo(cx - 12, cy - 13 + wy, cx, cy - 15 + wy);
        ctx.quadraticCurveTo(cx + 12, cy - 13 + wy, cx + 15, cy + 11 + wy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.arc(cx, cy + 13 + wy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ea580c';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('♪', cx + 15, cy - 10 + (frame % 2) * -2);
        break;
      }

      case 'ALL': {
        ctx.fillStyle = '#cbd5e1';
        this.drawWobblyRect(cx - 16, cy - 14, 32, 28, seed, frame, 1.0);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.stroke();
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(cx - 6, cy - 4, 3, 0, Math.PI * 2);
        ctx.arc(cx + 6, cy - 4, 3, 0, Math.PI * 2);
        ctx.arc(cx, cy + 6, 3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'WINE': {
        ctx.fillStyle = '#be123c';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + wy, 15, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx - 13, cy - 4 + wy);
        ctx.lineTo(cx + 13, cy - 4 + wy);
        ctx.moveTo(cx - 13, cy + 4 + wy);
        ctx.lineTo(cx + 13, cy + 4 + wy);
        ctx.stroke();
        break;
      }

      case 'WIND': {
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 3;
        for (let i = -1; i <= 1; i++) {
          const yOff = cy + i * 8 + wy;
          ctx.beginPath();
          ctx.moveTo(cx - 18, yOff);
          ctx.quadraticCurveTo(cx, yOff - 5, cx + 14 + (frame % 2) * 3, yOff);
          ctx.stroke();
        }
        break;
      }

      case 'FINE': {
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI / 4) * i + frame * 0.15;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14);
          ctx.lineTo(cx + Math.cos(a) * 19, cy + Math.sin(a) * 19);
          ctx.stroke();
        }
        break;
      }

      case 'GOOD': {
        ctx.fillStyle = '#86efac';
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy + 1, 7, 0.2 * Math.PI, 0.8 * Math.PI);
        ctx.stroke();
        ctx.fillStyle = '#14532d';
        ctx.beginPath();
        ctx.arc(cx - 5, cy - 3, 2, 0, Math.PI * 2);
        ctx.arc(cx + 5, cy - 3, 2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'BEAR': {
        ctx.fillStyle = ent.satisfied ? '#86efac' : '#b45309';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        // 丸い耳
        ctx.beginPath();
        ctx.arc(cx - 11, cy - 10, 6, 0, Math.PI * 2);
        ctx.arc(cx + 11, cy - 10, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // 顔
        ctx.beginPath();
        ctx.arc(cx + wx, cy + 2 + wy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // 鼻まわり
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.ellipse(cx + wx, cy + 6 + wy, 6.5, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = INK;
        if (ent.satisfied) {
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('^ ^', cx, cy + 1);
        } else {
          ctx.beginPath();
          ctx.arc(cx - 5, cy - 1, 2.2, 0, Math.PI * 2);
          ctx.arc(cx + 5, cy - 1, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'PEAR': {
        ctx.fillStyle = '#bef264';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy + 5 + wy, 11, 0, Math.PI * 2);
        ctx.arc(cx, cy - 5 + wy, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(cx + 6, cy - 13 + wy, 6, 3, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'GEAR': {
        ctx.fillStyle = '#94a3b8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
          const r = i % 2 === 0 ? 16 : 11;
          const a = (Math.PI / 8) * i + frame * 0.12;
          const gx = cx + Math.cos(a) * r;
          const gy = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(gx, gy);
          else ctx.lineTo(gx, gy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = PAPER_BG;
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'FEAR': {
        ctx.fillStyle = '#e9d5ff';
        ctx.strokeStyle = '#7e22ce';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx + wx, cy - 2 + wy, 12, Math.PI, 0);
        ctx.lineTo(cx + 12 + wx, cy + 12 + wy);
        ctx.lineTo(cx + 4 + wx, cy + 8 + wy);
        ctx.lineTo(cx - 4 + wx, cy + 12 + wy);
        ctx.lineTo(cx - 12 + wx, cy + 8 + wy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#581c87';
        ctx.beginPath();
        ctx.arc(cx - 4 + wx, cy - 2 + wy, 2, 0, Math.PI * 2);
        ctx.arc(cx + 4 + wx, cy - 2 + wy, 2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'COAL': {
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(cx - 16, cy + 9);
        ctx.lineTo(cx - 12, cy - 10);
        ctx.lineTo(cx + 4, cy - 14);
        ctx.lineTo(cx + 17, cy - 4);
        ctx.lineTo(cx + 13, cy + 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.arc(cx - 4, cy - 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'GOAL': {
        // 黄金の王冠＋キラキラ星！
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx - 17, cy + 11 + wy);
        ctx.lineTo(cx - 19, cy - 8 + wy);
        ctx.lineTo(cx - 8, cy + 1 + wy);
        ctx.lineTo(cx, cy - 14 + wy);
        ctx.lineTo(cx + 8, cy + 1 + wy);
        ctx.lineTo(cx + 19, cy - 8 + wy);
        ctx.lineTo(cx + 17, cy + 11 + wy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(cx, cy + 4 + wy, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(frame % 2 === 0 ? '★' : '✦', cx + 16, cy - 13);
        break;
      }

      case 'HEART': {
        ctx.fillStyle = '#fb7185';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 13 + wy);
        ctx.bezierCurveTo(cx - 22, cy - 2 + wy, cx - 15, cy - 18 + wy, cx, cy - 7 + wy);
        ctx.bezierCurveTo(cx + 15, cy - 18 + wy, cx + 22, cy - 2 + wy, cx, cy + 13 + wy);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'HEAT': {
        ctx.fillStyle = '#fb923c';
        ctx.strokeStyle = '#c2410c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy + 2, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 2.4;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(cx + i * 8, cy - 10);
          ctx.quadraticCurveTo(cx + i * 8 + (frame - 1) * 3, cy - 15, cx + i * 8, cy - 20);
          ctx.stroke();
        }
        break;
      }

      case 'HAT': {
        ctx.fillStyle = '#a78bfa';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 8 + wy, 19, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.roundRect(cx - 11, cy - 12 + wy, 22, 19, [6, 6, 0, 0]);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(cx - 11, cy + 1 + wy, 22, 4);
        break;
      }

      case 'KEY': {
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.arc(cx - 9, cy + wy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = PAPER_BG;
        ctx.beginPath();
        ctx.arc(cx - 9, cy + wy, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx - 1, cy + wy);
        ctx.lineTo(cx + 17, cy + wy);
        ctx.moveTo(cx + 10, cy + wy);
        ctx.lineTo(cx + 10, cy + 7 + wy);
        ctx.moveTo(cx + 15, cy + wy);
        ctx.lineTo(cx + 15, cy + 7 + wy);
        ctx.stroke();
        break;
      }

      case 'KEG': {
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.roundRect(cx - 14, cy - 11 + wy, 28, 24, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('TNT', cx, cy + 2 + wy);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 11 + wy);
        ctx.quadraticCurveTo(cx + 5, cy - 18 + wy, cx + 10, cy - 16 + wy);
        ctx.stroke();
        break;
      }

      case 'BLOCK': {
        ctx.fillStyle = '#64748b';
        this.drawWobblyRect(cx - 19, cy - 15, 38, 30, seed, frame, 0.8);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.fillStyle = '#cbd5e1';
        for (const [rx, ry] of [[-12, -8], [12, -8], [-12, 8], [12, 8]]) {
          ctx.beginPath();
          ctx.arc(cx + rx, cy + ry, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'ROPE': {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy + wy, 14, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3.5;
        ctx.stroke();
        break;
      }

      case 'STONE': {
        ctx.fillStyle = '#78716c';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 2, 19, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#a8a29e';
        ctx.beginPath();
        ctx.ellipse(cx - 5, cy - 3, 6, 3.5, -0.3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'TONE': {
        ctx.fillStyle = '#f472b6';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx - 6, cy + 8 + wy, 5.5, 0, Math.PI * 2);
        ctx.arc(cx + 8, cy + 5 + wy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 1, cy + 8 + wy);
        ctx.lineTo(cx - 1, cy - 11 + wy);
        ctx.lineTo(cx + 13, cy - 14 + wy);
        ctx.lineTo(cx + 13, cy + 5 + wy);
        ctx.stroke();
        break;
      }

      case 'SPARK': {
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
          const r = i % 2 === 0 ? 17 : 7;
          const a = (Math.PI / 6) * i + frame * 0.25;
          const sx = cx + Math.cos(a) * r;
          const sy = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'PARK': {
        ctx.fillStyle = '#86efac';
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx - 6, cy - 4, 10, 0, Math.PI * 2);
        ctx.arc(cx + 6, cy - 2, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(cx - 6, cy + 5);
        ctx.lineTo(cx - 6, cy + 14);
        ctx.moveTo(cx + 6, cy + 6);
        ctx.lineTo(cx + 6, cy + 14);
        ctx.stroke();
        break;
      }

      case 'RICE': {
        ctx.fillStyle = '#fef3c7';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(cx - 14, cy - 11 + wy, 28, 24, 7);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx - 12, cy - 5 + wy);
        ctx.lineTo(cx + 12, cy - 5 + wy);
        ctx.stroke();
        break;
      }

      default: {
        ctx.fillStyle = color;
        this.drawWobblyRect(cx - 15, cy - 13, 30, 26, seed, frame, 1.1);
        ctx.fill();
        ctx.strokeStyle = accent || INK;
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }
    }
  }

  /**
   * 新主人公：ゆるい「えんぴつ君」（方眼ノート・シリーズの顔！）
   */
  private drawPlayer(state: GridState, frame: number): void {
    const ctx = this.ctx;
    const cx = state.player.x * TILE_SIZE + TILE_SIZE / 2;
    const cy = state.player.y * TILE_SIZE + TILE_SIZE / 2;
    const wy = wobble(99, frame, 1.3);

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 足元のちいさな影
    ctx.fillStyle = 'rgba(34, 38, 52, 0.14)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 21, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // ちょこちょこ足（2本）
    const footSwing = frame === 1 ? 1.5 : -1.5;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy + 13 + wy);
    ctx.lineTo(cx - 6, cy + 19 + footSwing);
    ctx.moveTo(cx + 5, cy + 13 + wy);
    ctx.lineTo(cx + 6, cy + 19 - footSwing);
    ctx.stroke();

    // 頭頂部：ピンクの丸い消しゴムキャップ！
    ctx.fillStyle = '#f472b6';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.roundRect(cx - 11, cy - 23 + wy, 22, 10, [8, 8, 2, 2]);
    ctx.fill();
    ctx.stroke();

    // 銀色の金具バンド
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(cx - 11, cy - 15 + wy, 22, 5);
    ctx.strokeRect(cx - 11, cy - 15 + wy, 22, 5);

    // 黄色い鉛筆ボディ（コート着用時はピンクのもこもこコート！）
    ctx.fillStyle = state.player.wearingCoat ? '#f9a8d4' : '#facc15';
    ctx.beginPath();
    ctx.roundRect(cx - 12, cy - 10 + wy, 24, 21, [2, 2, 7, 7]);
    ctx.fill();
    ctx.stroke();

    // 鉛筆の縦ライン（コート未着用時）
    if (!state.player.wearingCoat) {
      ctx.strokeStyle = 'rgba(180, 83, 9, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy - 9 + wy);
      ctx.lineTo(cx - 4, cy + 10 + wy);
      ctx.moveTo(cx + 4, cy - 9 + wy);
      ctx.lineTo(cx + 4, cy + 10 + wy);
      ctx.stroke();
    }

    // 下部の削り木＋黒芯ちょこん
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy + 10 + wy);
    ctx.lineTo(cx + 9, cy + 10 + wy);
    ctx.lineTo(cx, cy + 18 + wy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(cx - 3, cy + 15 + wy);
    ctx.lineTo(cx + 3, cy + 15 + wy);
    ctx.lineTo(cx, cy + 18.5 + wy);
    ctx.closePath();
    ctx.fill();

    // つぶらな目（向いている方向へ少し寄る）
    const eyeShiftX =
      state.player.facing === 'LEFT' ? -3.5 : state.player.facing === 'RIGHT' ? 3.5 : 0;
    const eyeShiftY =
      state.player.facing === 'UP' ? -2 : state.player.facing === 'DOWN' ? 2 : 0;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(cx - 4.5 + eyeShiftX, cy - 1 + eyeShiftY + wy, 2.4, 0, Math.PI * 2);
    ctx.arc(cx + 4.5 + eyeShiftX, cy - 1 + eyeShiftY + wy, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // ほんのりピンクのほっぺ
    ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.beginPath();
    ctx.arc(cx - 8 + eyeShiftX, cy + 3 + eyeShiftY + wy, 2.2, 0, Math.PI * 2);
    ctx.arc(cx + 8 + eyeShiftX, cy + 3 + eyeShiftY + wy, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // コート着用中マフラー
    if (state.player.wearingCoat) {
      ctx.strokeStyle = '#db2777';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy + 5 + wy);
      ctx.lineTo(cx + 12, cy + 5 + wy);
      ctx.stroke();
    }

    // 手元の文字タイルを小さな「ふせん」で右上に表示！
    if (state.held) {
      const bx = cx + 19;
      const by = cy - 18 + Math.sin(frame * 2) * 1.5;
      ctx.fillStyle = state.held.isInsert ? '#fbcfe8' : '#fef08a';
      ctx.beginPath();
      ctx.roundRect(bx - 12, by - 12, 24, 24, 4);
      ctx.fill();
      ctx.strokeStyle = state.held.isInsert ? '#be185d' : INK;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = state.held.isInsert ? '#9d174d' : INK;
      ctx.font = state.held.isInsert ? 'bold 11px monospace' : 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.held.isInsert ? `+${state.held.char}` : state.held.char, bx, by + 0.5);
    }

    ctx.restore();
  }

  private drawEffect(fx: VisualEffect, nowMs: number): void {
    const ctx = this.ctx;
    const age = (nowMs - fx.createdAt) / 950;
    if (age < 0 || age > 1) return;
    const cx = fx.x * TILE_SIZE + TILE_SIZE / 2;
    const cy = fx.y * TILE_SIZE + TILE_SIZE / 2 - age * 28;

    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age);
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5;
    const label = fx.text ?? '✨';
    ctx.strokeText(label, cx, cy);
    ctx.fillStyle = '#dc2626';
    ctx.fillText(label, cx, cy);
    ctx.restore();
  }
}
