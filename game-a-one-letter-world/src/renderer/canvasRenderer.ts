import { ActionOption, GridState, TileType, VisualEffect, WordEntity } from '../engine/types';
import { getWordDef } from '../engine/words';

export const TILE_SIZE = 64;

/**
 * Baba Is You 風の「3フレーム手描きワブル」用の決定論的ゆらぎオフセット
 */
function wobble(seed: number, frame: number, amp = 1.4): number {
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
    const ctx = this.ctx;
    // 約210msごとに切り替わる3フレームのゆるい揺れアニメ
    const frame = Math.floor(nowMs / 210) % 3;

    const targetW = state.width * TILE_SIZE;
    const targetH = state.height * TILE_SIZE;
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    // 背景
    ctx.fillStyle = '#121521';
    ctx.fillRect(0, 0, targetW, targetH);

    // 1. 床・地形タイル描画
    for (let y = 0; y < state.height; y++) {
      for (let x = 0; x < state.width; x++) {
        this.drawTile(x, y, state.tiles[y][x], state, frame);
      }
    }

    // 2. 床の文字タイル描画
    for (const lt of state.letters) {
      this.drawLetterTile(lt.x, lt.y, lt.char, Boolean(lt.isInsert), frame);
    }

    // アクティブな変身対象エンティティIDのマップ（強調表示用）
    const actionMap = new Map<string, ActionOption[]>();
    for (const act of availableActions) {
      if (act.kind === 'SWAP') {
        actionMap.set(act.entityAId, [...(actionMap.get(act.entityAId) ?? []), act]);
        actionMap.set(act.entityBId, [...(actionMap.get(act.entityBId) ?? []), act]);
      } else {
        actionMap.set(act.entityId, [...(actionMap.get(act.entityId) ?? []), act]);
      }
    }

    // 3. ワードオブジェクト描画
    for (const ent of state.entities) {
      this.drawWordEntity(ent, state, actionMap.get(ent.id) ?? [], frame);
    }

    // 4. プレイヤー（ゆるい白い生き物）描画
    this.drawPlayer(state, frame);

    // 5. ポップアップエフェクト描画
    for (const fx of effects) {
      this.drawEffect(fx, nowMs);
    }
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

    // ベース床（ほんのり市松模様）
    ctx.fillStyle = (gx + gy) % 2 === 0 ? '#171b2a' : '#1a1f30';
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

    switch (tile) {
      case 'SOLID_WALL': {
        ctx.fillStyle = '#282f46';
        this.drawWobblyRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6, seed, frame, 1.0);
        ctx.fill();
        ctx.strokeStyle = '#3b4463';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // ゆるいレンガ模様
        ctx.beginPath();
        ctx.moveTo(x + 6, y + TILE_SIZE / 2 + wobble(seed, frame, 0.8));
        ctx.lineTo(x + TILE_SIZE - 6, y + TILE_SIZE / 2 + wobble(seed + 2, frame, 0.8));
        ctx.moveTo(x + TILE_SIZE / 2, y + 6);
        ctx.lineTo(x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        ctx.strokeStyle = '#1f2538';
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }

      case 'CRACKED_WALL': {
        ctx.fillStyle = '#47363b';
        this.drawWobblyRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8, seed, frame, 1.3);
        ctx.fill();
        ctx.strokeStyle = '#9f5f5f';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // ヒビ割れ線
        ctx.beginPath();
        ctx.moveTo(x + 14, y + 10);
        ctx.lineTo(x + 32, y + 28);
        ctx.lineTo(x + 24, y + 40);
        ctx.lineTo(x + 48, y + 54);
        ctx.moveTo(x + 32, y + 28);
        ctx.lineTo(x + 50, y + 16);
        ctx.strokeStyle = '#1f1419';
        ctx.lineWidth = 3;
        ctx.stroke();
        break;
      }

      case 'WATER': {
        ctx.fillStyle = '#154d78';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        // ゆらゆら波線
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.4;
        for (let row = 0; row < 2; row++) {
          const wy = y + 20 + row * 24;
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
        ctx.fillStyle = '#1e5b72';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(165, 243, 252, 0.28)';
        this.drawWobblyRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8, seed, frame, 0.8);
        ctx.fill();
        ctx.strokeStyle = '#a5f3fc';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x + 14, y + 22);
        ctx.lineTo(x + 28, y + 12);
        ctx.moveTo(x + 36, y + 50);
        ctx.lineTo(x + 52, y + 36);
        ctx.stroke();
        break;
      }

      case 'BLIZZARD': {
        ctx.fillStyle = '#1d2d4a';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const sx = x + ((i * 17 + frame * 11) % 52) + 6;
          const sy = y + ((i * 19 + frame * 7) % 50) + 7;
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
        ctx.strokeStyle = '#f59e0b';
        ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE / 2, 20 + wobble(seed, frame, 0.8), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('SW', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        break;
      }

      case 'HEAVY_SWITCH': {
        ctx.strokeStyle = '#facc15';
        ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
        ctx.lineWidth = 3;
        this.drawWobblyRect(x + 10, y + 10, TILE_SIZE - 20, TILE_SIZE - 20, seed, frame, 0.9);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('HEAVY', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        break;
      }

      case 'GATE': {
        if (state.gatesOpen) {
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.55)';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.strokeRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12);
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(74, 222, 128, 0.7)';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('OPEN', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        } else {
          ctx.fillStyle = '#3f2e4f';
          this.drawWobblyRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8, seed, frame, 1.1);
          ctx.fill();
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          // 格子
          for (let i = 1; i <= 3; i++) {
            const bx = x + (TILE_SIZE / 4) * i;
            ctx.beginPath();
            ctx.moveTo(bx, y + 8);
            ctx.lineTo(bx, y + TILE_SIZE - 8);
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = 2.5;
            ctx.stroke();
          }
        }
        break;
      }

      case 'POWER': {
        ctx.fillStyle = '#422006';
        this.drawWobblyRect(x + 8, y + 8, TILE_SIZE - 16, TILE_SIZE - 16, seed, frame, 1.0);
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚡', x + TILE_SIZE / 2, y + TILE_SIZE / 2 + 1);
        break;
      }

      case 'POWER_TARGET': {
        ctx.fillStyle = state.powerLit ? '#14532d' : '#1f2937';
        this.drawWobblyRect(x + 8, y + 8, TILE_SIZE - 16, TILE_SIZE - 16, seed, frame, 1.0);
        ctx.fill();
        ctx.strokeStyle = state.powerLit ? '#4ade80' : '#64748b';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = state.powerLit ? '#86efac' : '#94a3b8';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(state.powerLit ? 'ON!' : 'OFF', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        break;
      }

      case 'NARROW_HOLE': {
        ctx.fillStyle = '#282f46';
        this.drawWobblyRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6, seed, frame, 0.9);
        ctx.fill();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.stroke();
        // 下に小さなネズミ穴のアーチ
        ctx.fillStyle = '#090b12';
        ctx.beginPath();
        ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE - 14, 13, Math.PI, 0);
        ctx.lineTo(x + TILE_SIZE / 2 + 13, y + TILE_SIZE - 4);
        ctx.lineTo(x + TILE_SIZE / 2 - 13, y + TILE_SIZE - 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        break;
      }

      case 'SWAP_PAD': {
        ctx.fillStyle = 'rgba(168, 85, 247, 0.22)';
        this.drawWobblyRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12, seed, frame, 1.1);
        ctx.fill();
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#e9d5ff';
        ctx.font = 'bold 24px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⇄', x + TILE_SIZE / 2, y + TILE_SIZE / 2 - 2);
        ctx.font = 'bold 9px monospace';
        ctx.fillText('SWAP', x + TILE_SIZE / 2, y + TILE_SIZE - 11);
        break;
      }

      case 'CUT_PAD': {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
        this.drawWobblyRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12, seed, frame, 1.1);
        ctx.fill();
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#fecdd3';
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✂', x + TILE_SIZE / 2, y + TILE_SIZE / 2 - 3);
        ctx.font = 'bold 9px monospace';
        ctx.fillText('CUT', x + TILE_SIZE / 2, y + TILE_SIZE - 11);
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
    const cy = gy * TILE_SIZE + TILE_SIZE / 2 + Math.sin(frame * 2.1) * 2;
    const size = 38;

    ctx.fillStyle = isInsert ? '#db2777' : '#d97706';
    this.drawWobblyRect(cx - size / 2, cy - size / 2, size, size, gx * 13 + gy * 7, frame, 1.2);
    ctx.fill();
    ctx.strokeStyle = isInsert ? '#fbcfe8' : '#fef08a';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = isInsert ? 'bold 19px monospace' : 'bold 23px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isInsert ? `+${char}` : char, cx, cy + 1);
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
    const cy = y + TILE_SIZE / 2 - 6;
    const def = getWordDef(ent.word);
    const seed = ent.x * 19 + ent.y * 23 + ent.word.charCodeAt(0);
    const isActionable = actions.length > 0;

    // 変身可能なとき、点滅ハイライト枠を表示！
    if (isActionable) {
      ctx.save();
      ctx.strokeStyle = frame % 2 === 0 ? '#fde047' : '#fb7185';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.restore();
    }

    // ゆるい手描き風スプライト描画
    ctx.save();
    this.drawCuteSprite(ent, cx, cy, def.color, def.accent, state.powerLit, seed, frame);
    ctx.restore();

    // 下部の英単語ラベル（変身スロットを黄色く強調！）
    const labelY = y + TILE_SIZE - 13;
    const word = ent.word;
    const labelW = Math.max(46, word.length * 10 + 12);
    ctx.fillStyle = 'rgba(10, 12, 20, 0.88)';
    ctx.beginPath();
    ctx.roundRect(cx - labelW / 2, labelY - 9, labelW, 18, 5);
    ctx.fill();
    ctx.strokeStyle = isActionable ? '#fde047' : def.accent;
    ctx.lineWidth = isActionable ? 1.8 : 1.2;
    ctx.stroke();

    // 変身対象スロットのインデックスを集める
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
      ctx.fillStyle = highlightSlots.has(i) ? '#fde047' : '#ffffff';
      ctx.fillText(word[i], startX + i * charStep, labelY + 0.5);
    }

    // 日本語ミニ訳（設定ON時、上部に小さく表示）
    if (this.showJapanese && isActionable) {
      ctx.fillStyle = 'rgba(15, 18, 30, 0.88)';
      ctx.beginPath();
      ctx.roundRect(cx - 28, y - 4, 56, 14, 4);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText(def.ja.split('（')[0], cx, y + 3);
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
    const wx = wobble(seed, frame, 1.3);
    const wy = wobble(seed + 5, frame, 1.3);

    switch (ent.word) {
      case 'WALL': {
        ctx.fillStyle = color;
        this.drawWobblyRect(cx - 20, cy - 16, 40, 32, seed, frame, 1.2);
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy);
        ctx.lineTo(cx + 18, cy);
        ctx.stroke();
        break;
      }

      case 'BALL': {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx + wx, cy + wy, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.8;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx - 6 + wx, cy - 6 + wy, 4, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'FIRE': {
        // 魔法の炎（fireproof）は青い炎で差別化！
        const outer = ent.fireproof ? '#8b5cf6' : '#ef4444';
        const inner = ent.fireproof ? '#67e8f9' : '#fde047';
        ctx.fillStyle = outer;
        ctx.beginPath();
        ctx.moveTo(cx + wx, cy - 20 + wy);
        ctx.quadraticCurveTo(cx + 20, cy - 2, cx + 14, cy + 14);
        ctx.quadraticCurveTo(cx, cy + 19, cx - 14, cy + 14);
        ctx.quadraticCurveTo(cx - 20, cy - 2, cx + wx, cy - 20 + wy);
        ctx.fill();
        ctx.fillStyle = inner;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 8 + wy);
        ctx.quadraticCurveTo(cx + 9, cy + 4, cx, cy + 12);
        ctx.quadraticCurveTo(cx - 9, cy + 4, cx, cy - 8 + wy);
        ctx.fill();
        break;
      }

      case 'WIRE': {
        ctx.strokeStyle = powerLit ? '#fde047' : '#ca8a04';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx - 24, cy + wy);
        ctx.lineTo(cx - 8, cy - 6 + wy);
        ctx.lineTo(cx + 8, cy + 6 + wy);
        ctx.lineTo(cx + 24, cy + wy);
        ctx.stroke();
        if (powerLit) {
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(cx, cy, 6 + (frame % 2) * 2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'WOOD': {
        ctx.fillStyle = color;
        this.drawWobblyRect(cx - 20, cy - 13, 40, 26, seed, frame, 1.3);
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx - 10, cy, 6, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }

      case 'FOOD': {
        // 美味しそうなプレート＆湯気
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 8, 20, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(cx, cy + 1, 12, Math.PI, 0);
        ctx.fill();
        // 湯気
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(cx + i * 7, cy - 9);
          ctx.quadraticCurveTo(cx + i * 7 + (frame - 1) * 3, cy - 15, cx + i * 7, cy - 20);
          ctx.stroke();
        }
        break;
      }

      case 'WOLF': {
        ctx.fillStyle = ent.satisfied ? '#86efac' : color;
        ctx.beginPath();
        ctx.arc(cx + wx, cy + 2 + wy, 15, 0, Math.PI * 2);
        ctx.fill();
        // とがった耳
        ctx.beginPath();
        ctx.moveTo(cx - 13, cy - 6);
        ctx.lineTo(cx - 16, cy - 20);
        ctx.lineTo(cx - 4, cy - 12);
        ctx.moveTo(cx + 13, cy - 6);
        ctx.lineTo(cx + 16, cy - 20);
        ctx.lineTo(cx + 4, cy - 12);
        ctx.fill();
        // 目
        ctx.fillStyle = '#0f172a';
        if (ent.satisfied) {
          ctx.font = 'bold 12px sans-serif';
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
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy - 16);
        ctx.lineTo(cx + 8, cy - 16);
        ctx.lineTo(cx + 20, cy + 10);
        ctx.lineTo(cx + 11, cy + 14);
        ctx.lineTo(cx + 9, cy + 2);
        ctx.lineTo(cx + 12, cy + 16);
        ctx.lineTo(cx - 12, cy + 16);
        ctx.lineTo(cx - 9, cy + 2);
        ctx.lineTo(cx - 11, cy + 14);
        ctx.lineTo(cx - 20, cy + 10);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }

      case 'BOAT': {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx - 22, cy - 2 + wy);
        ctx.lineTo(cx + 22, cy - 2 + wy);
        ctx.lineTo(cx + 14, cy + 14 + wy);
        ctx.lineTo(cx - 14, cy + 14 + wy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        // 帆
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 19 + wy);
        ctx.lineTo(cx + 13, cy - 5 + wy);
        ctx.lineTo(cx, cy - 5 + wy);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'HOLD': {
        ctx.fillStyle = color;
        this.drawWobblyRect(cx - 18, cy - 15, 36, 30, seed, frame, 0.8);
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3;
        ctx.stroke();
        // ×印の固定ボルト
        ctx.beginPath();
        ctx.moveTo(cx - 12, cy - 9);
        ctx.lineTo(cx + 12, cy + 9);
        ctx.moveTo(cx + 12, cy - 9);
        ctx.lineTo(cx - 12, cy + 9);
        ctx.stroke();
        break;
      }

      case 'COLD': {
        ctx.fillStyle = color;
        this.drawWobblyRect(cx - 17, cy - 15, 34, 30, seed, frame, 1.2);
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('❄', cx, cy + 1);
        break;
      }

      case 'GOLD': {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx - 14, cy - 12 + wy);
        ctx.lineTo(cx + 14, cy - 12 + wy);
        ctx.lineTo(cx + 21, cy + 12 + wy);
        ctx.lineTo(cx - 21, cy + 12 + wy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✦', cx + 10, cy - 8);
        break;
      }

      case 'BAR': {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 4;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(cx + i * 11, cy - 16);
          ctx.lineTo(cx + i * 11, cy + 14);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy - 8);
        ctx.lineTo(cx + 18, cy - 8);
        ctx.moveTo(cx - 18, cy + 6);
        ctx.lineTo(cx + 18, cy + 6);
        ctx.stroke();
        break;
      }

      case 'CAR': {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(cx - 21, cy - 4 + wy, 42, 16, 5);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(cx - 12, cy - 15 + wy, 24, 13, 5);
        ctx.fill();
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(cx - 8, cy - 12 + wy, 16, 7);
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(cx - 11, cy + 13 + wy, 5, 0, Math.PI * 2);
        ctx.arc(cx + 11, cy + 13 + wy, 5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'CAT': {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 4 + wy, 17, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx - 12, cy - 3);
        ctx.lineTo(cx - 14, cy - 15);
        ctx.lineTo(cx - 4, cy - 7);
        ctx.moveTo(cx + 2, cy - 3);
        ctx.lineTo(cx + 4, cy - 15);
        ctx.lineTo(cx - 4, cy - 7);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(frame === 0 ? 'z' : frame === 1 ? 'zz' : 'Zzz', cx + 12, cy - 11);
        break;
      }

      case 'LOCK': {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy - 8, 9, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = color;
        this.drawWobblyRect(cx - 15, cy - 6, 30, 22, seed, frame, 0.9);
        ctx.fill();
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(cx, cy + 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'ROCK': {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy + 12);
        ctx.lineTo(cx - 14, cy - 10);
        ctx.lineTo(cx + 2, cy - 16);
        ctx.lineTo(cx + 18, cy - 6);
        ctx.lineTo(cx + 16, cy + 13);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        break;
      }

      case 'ROSE': {
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 14);
        ctx.lineTo(cx, cy - 4);
        ctx.moveTo(cx, cy + 6);
        ctx.lineTo(cx - 10, cy + 1);
        ctx.moveTo(cx, cy + 2);
        ctx.lineTo(cx + 10, cy - 3);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx + wx, cy - 8 + wy, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }

      case 'TRAIN': {
        ctx.fillStyle = color;
        ctx.fillRect(cx - 22, cy - 8 + wy, 44, 20);
        ctx.fillStyle = accent;
        ctx.fillRect(cx - 16, cy - 17 + wy, 14, 10);
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(cx - 12, cy + 13 + wy, 4.5, 0, Math.PI * 2);
        ctx.arc(cx + 12, cy + 13 + wy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'RAIN': {
        ctx.fillStyle = '#93c5fd';
        ctx.beginPath();
        ctx.arc(cx - 8, cy - 6, 9, 0, Math.PI * 2);
        ctx.arc(cx + 2, cy - 10, 11, 0, Math.PI * 2);
        ctx.arc(cx + 12, cy - 6, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(cx + i * 9, cy + 4);
          ctx.lineTo(cx + i * 9 - 2, cy + 13 + (frame % 2) * 2);
          ctx.stroke();
        }
        break;
      }

      case 'STAIR': {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy + 14);
        ctx.lineTo(cx - 18, cy + 4);
        ctx.lineTo(cx - 6, cy + 4);
        ctx.lineTo(cx - 6, cy - 5);
        ctx.lineTo(cx + 6, cy - 5);
        ctx.lineTo(cx + 6, cy - 14);
        ctx.lineTo(cx + 18, cy - 14);
        ctx.lineTo(cx + 18, cy + 14);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }

      case 'ICE': {
        ctx.fillStyle = color;
        this.drawWobblyRect(cx - 16, cy - 14, 32, 28, seed, frame, 1.1);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        break;
      }

      case 'MICE': {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(cx + wx, cy + 3 + wy, 13, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx - 8, cy - 6, 6, 0, Math.PI * 2);
        ctx.arc(cx + 4, cy - 6, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(cx + 7, cy + 2, 2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'FLAG': {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy + 14);
        ctx.lineTo(cx - 10, cy - 17);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx - 9, cy - 16);
        ctx.lineTo(cx + 16, cy - 9 + wy);
        ctx.lineTo(cx - 9, cy - 1);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'STAR': {
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 18 : 8;
          const a = (Math.PI / 5) * i - Math.PI / 2 + frame * 0.1;
          const sx = cx + Math.cos(a) * r;
          const sy = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }

      default: {
        ctx.fillStyle = color;
        this.drawWobblyRect(cx - 16, cy - 14, 32, 28, seed, frame, 1.2);
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }
    }
  }

  private drawPlayer(state: GridState, frame: number): void {
    const ctx = this.ctx;
    const cx = state.player.x * TILE_SIZE + TILE_SIZE / 2;
    const cy = state.player.y * TILE_SIZE + TILE_SIZE / 2;
    const wy = wobble(99, frame, 1.5);

    ctx.save();

    // もこもこ体（Baba風のゆるい白い生き物）
    ctx.fillStyle = state.player.wearingCoat ? '#fbcfe8' : '#ffffff';
    ctx.strokeStyle = state.player.wearingCoat ? '#ec4899' : '#e2e8f0';
    ctx.lineWidth = 2.5;

    // ちょこんとした耳
    ctx.beginPath();
    ctx.ellipse(cx - 9, cy - 17 + wy, 4.5, 9, -0.25, 0, Math.PI * 2);
    ctx.ellipse(cx + 9, cy - 17 + wy, 4.5, 9, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 胴体
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1 + wy, 17, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // ちいさな足
    ctx.fillStyle = state.player.wearingCoat ? '#ec4899' : '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 8, cy + 15 + wy, 4, 0, Math.PI * 2);
    ctx.arc(cx + 8, cy + 15 + wy, 4, 0, Math.PI * 2);
    ctx.fill();

    // つぶらな目（向いている方向へ少し寄る）
    const eyeShiftX =
      state.player.facing === 'LEFT' ? -4 : state.player.facing === 'RIGHT' ? 4 : 0;
    const eyeShiftY =
      state.player.facing === 'UP' ? -3 : state.player.facing === 'DOWN' ? 3 : 0;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx - 5 + eyeShiftX, cy - 2 + eyeShiftY + wy, 2.7, 0, Math.PI * 2);
    ctx.arc(cx + 5 + eyeShiftX, cy - 2 + eyeShiftY + wy, 2.7, 0, Math.PI * 2);
    ctx.fill();

    // コート着用中マフラー
    if (state.player.wearingCoat) {
      ctx.strokeStyle = '#db2777';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy + 7 + wy);
      ctx.lineTo(cx + 12, cy + 7 + wy);
      ctx.stroke();
    }

    // 手元に持っている文字タイルを頭上にバッジ表示！
    if (state.held) {
      const bx = cx + 18;
      const by = cy - 19 + Math.sin(frame * 2) * 1.5;
      ctx.fillStyle = state.held.isInsert ? '#db2777' : '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(bx - 12, by - 12, 24, 24, 6);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = state.held.isInsert ? 'bold 12px monospace' : 'bold 14px monospace';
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
    ctx.strokeStyle = '#090b12';
    ctx.lineWidth = 4;
    const label = fx.text ?? '✨';
    ctx.strokeText(label, cx, cy);
    ctx.fillStyle = fx.color ?? '#fde047';
    ctx.fillText(label, cx, cy);
    ctx.restore();
  }
}
