import { Entity, GlyphId, NotebookEntry, VisualEffect } from '../engine/types';
import { getPictogramSymbol } from '../engine/glyphs';
import { GlyphGameEngine } from '../engine/gameEngine';
import { drawGlyphSymbol } from './glyphDrawer';

export const TILE_SIZE = 64;
const INK = '#242220';

function wobble(seed: number, frame: number, amp = 1.1): number {
  const s = Math.sin(seed * 12.9898 + frame * 78.233) * 43758.5453;
  return ((s - Math.floor(s)) * 2 - 1) * amp;
}

export class GlyphCanvasRenderer {
  private ctx: CanvasRenderingContext2D;

  constructor(private canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context unavailable');
    this.ctx = context;
  }

  public render(
    engine: GlyphGameEngine,
    selectedGlyph: GlyphId | null,
    effects: VisualEffect[],
    nowMs: number
  ): void {
    const state = engine.getState();
    const frame = Math.floor(nowMs / 230) % 3;
    const targetW = state.width * TILE_SIZE;
    const targetH = state.height * TILE_SIZE;
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    // 1. 冒険者の調査方眼手帳（異文化エリアは少し古文書色）
    this.drawFieldNotebook(targetW, targetH, state.isMirrorArea);

    // 成立中ルールのセル集合
    const activeCells = new Set<string>();
    const reversedCells = new Set<string>();
    for (const rule of state.activeRules) {
      for (const c of rule.cells) {
        activeCells.add(`${c.x},${c.y}`);
        if (rule.reversed) reversedCells.add(`${c.x},${c.y}`);
      }
    }

    // 2. オブジェクト描画（床系→他オブジェクト→YOUの順）
    const objects = state.entities.filter((e) => e.kind === 'OBJECT');
    objects.sort((a, b) => {
      const rank = (e: Entity) =>
        e.objType === 'OBJ_WATER' || e.objType === 'OBJ_FIRE'
          ? 0
          : e.objType === 'OBJ_SELF'
            ? 2
            : 1;
      return rank(a) - rank(b);
    });

    for (const ent of objects) {
      const props = engine.getEntityProps(state, ent);
      this.drawWorldObject(ent, props.has('P_WIN'), props.has('P_FLOAT'), frame);
    }

    // 3. 未知記号タイル（グリフ）描画
    const glyphs = state.entities.filter((e) => e.kind === 'GLYPH');
    for (const g of glyphs) {
      if (!g.glyphId) continue;
      const key = `${g.x},${g.y}`;
      const entry = engine.getNotebookEntry(g.glyphId);
      this.drawGlyphTile(
        g,
        entry,
        activeCells.has(key),
        reversedCells.has(key),
        selectedGlyph === g.glyphId,
        frame
      );
    }

    // 4. エフェクト
    for (const fx of effects) {
      this.drawEffect(fx, nowMs);
    }
  }

  private drawFieldNotebook(width: number, height: number, isMirrorArea: boolean): void {
    const ctx = this.ctx;
    ctx.fillStyle = isMirrorArea ? '#f4e7d3' : '#f8f2e4';
    ctx.fillRect(0, 0, width, height);

    const subStep = TILE_SIZE / 4;
    ctx.strokeStyle = isMirrorArea
      ? 'rgba(155, 110, 85, 0.16)'
      : 'rgba(110, 145, 170, 0.18)';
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

    ctx.strokeStyle = isMirrorArea
      ? 'rgba(155, 110, 85, 0.30)'
      : 'rgba(95, 130, 155, 0.32)';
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

    // 異文化（逆語順方言）エリアにはうっすら透かし模様
    if (isMirrorArea) {
      ctx.save();
      ctx.fillStyle = 'rgba(147, 51, 234, 0.08)';
      ctx.font = 'bold 72px serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('⇐', width - 16, height - 6);
      ctx.restore();
    }
  }

  private drawWobblyRect(
    x: number,
    y: number,
    w: number,
    h: number,
    seed: number,
    frame: number,
    amp = 1.0
  ): void {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x + wobble(seed + 1, frame, amp), y + wobble(seed + 2, frame, amp));
    ctx.lineTo(x + w + wobble(seed + 3, frame, amp), y + wobble(seed + 4, frame, amp));
    ctx.lineTo(x + w + wobble(seed + 5, frame, amp), y + h + wobble(seed + 6, frame, amp));
    ctx.lineTo(x + wobble(seed + 7, frame, amp), y + h + wobble(seed + 8, frame, amp));
    ctx.closePath();
  }

  private drawGlyphTile(
    ent: Entity,
    entry: NotebookEntry | undefined,
    isActiveRule: boolean,
    isReversedRule: boolean,
    isSelected: boolean,
    frame: number
  ): void {
    const ctx = this.ctx;
    const x = ent.x * TILE_SIZE;
    const y = ent.y * TILE_SIZE;
    const cx = x + TILE_SIZE / 2;
    const cy = y + TILE_SIZE / 2;
    const seed = ent.x * 23 + ent.y * 19;

    ctx.save();

    // ルール成立中の金色光彩！
    if (isActiveRule) {
      ctx.fillStyle = isReversedRule
        ? 'rgba(192, 132, 252, 0.34)'
        : 'rgba(250, 204, 21, 0.36)';
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4, 10);
      ctx.fill();
    }

    // 石板タイル背景（固定石板は少し濃い色＋四隅の鋲）
    ctx.fillStyle = ent.locked ? '#e4dccb' : '#fffdf7';
    this.drawWobblyRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12, seed, frame, 0.9);
    ctx.fill();

    ctx.strokeStyle = isSelected
      ? '#db2777'
      : entry?.confirmed
        ? '#ca8a04'
        : isActiveRule
          ? '#b45309'
          : INK;
    ctx.lineWidth = isSelected ? 3.2 : isActiveRule || entry?.confirmed ? 2.6 : 2;
    ctx.stroke();

    // 固定石板の四隅リベット
    if (ent.locked) {
      ctx.fillStyle = '#8b7e6a';
      for (const [rx, ry] of [
        [x + 11, y + 11],
        [x + TILE_SIZE - 11, y + 11],
        [x + 11, y + TILE_SIZE - 11],
        [x + TILE_SIZE - 11, y + TILE_SIZE - 11],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 未知記号本体（少し揺らぐ万年筆インク！）
    drawGlyphSymbol(
      ctx,
      ent.glyphId!,
      cx + wobble(seed, frame, 0.5),
      cy + wobble(seed + 3, frame, 0.5),
      0.92
    );

    // プレイヤーが解読ノートで割り当てたピクトグラムふせんを右下に小さく表示！
    if (entry?.assignedIcon) {
      const sym = getPictogramSymbol(entry.assignedIcon);
      const bx = x + TILE_SIZE - 14;
      const by = y + TILE_SIZE - 14;
      ctx.fillStyle = entry.confirmed ? '#fef08a' : '#ffffff';
      ctx.strokeStyle = entry.confirmed ? '#b45309' : '#64748b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(bx - 10, by - 10, 20, 20, 5);
      ctx.fill();
      ctx.stroke();
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = INK;
      ctx.fillText(sym, bx, by + 0.5);
    }

    ctx.restore();
  }

  private drawWorldObject(
    ent: Entity,
    isWin: boolean,
    isFloat: boolean,
    frame: number
  ): void {
    const ctx = this.ctx;
    const x = ent.x * TILE_SIZE;
    const y = ent.y * TILE_SIZE;
    const cx = x + TILE_SIZE / 2;
    const floatLift = isFloat ? -5 + Math.sin(frame * 2.1) * 2 : 0;
    const cy = y + TILE_SIZE / 2 + floatLift;
    const seed = ent.x * 31 + ent.y * 11;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 勝利対象（P_WIN）にはキラキラ輝く黄金リング！
    if (isWin) {
      ctx.strokeStyle = frame % 2 === 0 ? '#eab308' : '#f59e0b';
      ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 24 + (frame % 2) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 浮遊中の足元影
    if (isFloat) {
      ctx.fillStyle = 'rgba(13, 148, 136, 0.25)';
      ctx.beginPath();
      ctx.ellipse(cx, y + TILE_SIZE - 10, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    switch (ent.objType) {
      case 'OBJ_WALL': {
        ctx.fillStyle = '#cbd5e1';
        this.drawWobblyRect(x + 5, y + 5, TILE_SIZE - 10, TILE_SIZE - 10, seed, frame, 0.9);
        ctx.fill();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2.3;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 7, y + TILE_SIZE / 2);
        ctx.lineTo(x + TILE_SIZE - 7, y + TILE_SIZE / 2);
        ctx.moveTo(x + TILE_SIZE / 2, y + 7);
        ctx.lineTo(x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        ctx.stroke();
        break;
      }

      case 'OBJ_ORB': {
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(cx + wobble(seed, frame, 0.8), cy + wobble(seed + 2, frame, 0.8), 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fee2e2';
        ctx.beginPath();
        ctx.arc(cx - 6, cy - 6, 4.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'OBJ_STAR': {
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 19 : 8.5;
          const a = (Math.PI / 5) * i - Math.PI / 2 + frame * 0.08;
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

      case 'OBJ_WATER': {
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2.4;
        for (let row = 0; row < 2; row++) {
          const wy = y + 20 + row * 22;
          const shift = frame * 3;
          ctx.beginPath();
          ctx.moveTo(x + 8, wy);
          ctx.quadraticCurveTo(x + 20 + shift, wy - 5, x + 32, wy);
          ctx.quadraticCurveTo(x + 44 + shift, wy + 5, x + 56, wy);
          ctx.stroke();
        }
        break;
      }

      case 'OBJ_FIRE': {
        ctx.fillStyle = '#f97316';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 18);
        ctx.quadraticCurveTo(cx + 18, cy, cx + 12, cy + 16);
        ctx.quadraticCurveTo(cx, cy + 20, cx - 12, cy + 16);
        ctx.quadraticCurveTo(cx - 18, cy, cx, cy - 18);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'OBJ_SELF': {
        // 新主人公：ゆるい「調査員くん（探検帽＋丸眼鏡！）」
        const wy = wobble(55, frame, 1.2);
        // ちょこちょこ足
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(cx - 5, cy + 13 + wy);
        ctx.lineTo(cx - 6, cy + 19);
        ctx.moveTo(cx + 5, cy + 13 + wy);
        ctx.lineTo(cx + 6, cy + 19);
        ctx.stroke();

        // マント・胴体（落ち着いたネイビー）
        ctx.fillStyle = '#3b82f6';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.roundRect(cx - 13, cy - 5 + wy, 26, 20, 10);
        ctx.fill();
        ctx.stroke();

        // 顔
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(cx, cy - 4 + wy, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // カーキ色の探検帽
        ctx.fillStyle = '#a1805b';
        ctx.beginPath();
        ctx.arc(cx, cy - 12 + wy, 11, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 16, cy - 12 + wy);
        ctx.lineTo(cx + 16, cy - 12 + wy);
        ctx.stroke();

        // 丸眼鏡（調査員のトレードマーク！）
        const ex = ent.facing === 'LEFT' ? -2.5 : ent.facing === 'RIGHT' ? 2.5 : 0;
        ctx.fillStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx - 4.5 + ex, cy - 4 + wy, 4, 0, Math.PI * 2);
        ctx.arc(cx + 4.5 + ex, cy - 4 + wy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(cx - 4.5 + ex, cy - 4 + wy, 1.5, 0, Math.PI * 2);
        ctx.arc(cx + 4.5 + ex, cy - 4 + wy, 1.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }

    ctx.restore();
  }

  private drawEffect(fx: VisualEffect, nowMs: number): void {
    const ctx = this.ctx;
    const age = (nowMs - fx.createdAt) / 900;
    if (age < 0 || age > 1) return;
    const cx = fx.x * TILE_SIZE + TILE_SIZE / 2;
    const cy = fx.y * TILE_SIZE + TILE_SIZE / 2 - age * 26;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age);
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fx.color;
    ctx.fillText(fx.symbol, cx, cy);
    ctx.restore();
  }
}
