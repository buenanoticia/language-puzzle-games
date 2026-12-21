import { GridState, KanjiEntity, SplitOption, TileType, VisualEffect } from '../engine/types';
import { getKanjiInfo } from '../engine/kanjiData';

export const TILE_SIZE = 64;
const SUMI = '#262322';
const WASHI = '#faf4e6';
const SHU = '#c93a2b';

function wobble(seed: number, frame: number, amp = 1.2): number {
  const s = Math.sin(seed * 12.9898 + frame * 78.233) * 43758.5453;
  return ((s - Math.floor(s)) * 2 - 1) * amp;
}

export interface RenderOptions {
  editorMode?: boolean;
  hoverCell?: { x: number; y: number } | null;
}

export class KanjiCanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  public showLearningMeta = false;

  constructor(private canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context unavailable');
    this.ctx = context;
  }

  public render(
    state: GridState,
    splits: SplitOption[],
    effects: VisualEffect[],
    nowMs: number,
    options: RenderOptions = {}
  ): void {
    const frame = Math.floor(nowMs / 230) % 3;
    const targetW = state.width * TILE_SIZE;
    const targetH = state.height * TILE_SIZE;
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    // 1. 和紙・原稿用紙の背景
    this.drawGenkouyoushi(targetW, targetH, Boolean(options.editorMode));

    // 2. 地形タイル
    for (let y = 0; y < state.height; y++) {
      for (let x = 0; x < state.width; x++) {
        this.drawTile(x, y, state.tiles[y][x], state, frame);
      }
    }

    // 3. 漢字オブジェクト
    const splitSet = new Set(splits.map((s) => s.entityId));
    const sorted = [...state.entities].sort((a, b) => {
      const pa = getKanjiInfo(a.char).passable ? 0 : 1;
      const pb = getKanjiInfo(b.char).passable ? 0 : 1;
      return pa - pb;
    });
    for (const ent of sorted) {
      this.drawKanjiEntity(ent, !options.editorMode && splitSet.has(ent.id), frame);
    }

    // 4. 主人公「ゆるい ふで君」
    this.drawPlayer(state, frame);

    // 5. 暗闇ヴェール（エディタ編集中は視認性のため無効、代わりに暗闇バッジ表示）
    if (!state.isLit && !options.editorMode) {
      this.drawDarkness(state, targetW, targetH);
    } else if (state.isDarkBase && options.editorMode) {
      const ctx = this.ctx;
      ctx.save();
      ctx.fillStyle = 'rgba(38, 35, 34, 0.72)';
      ctx.beginPath();
      ctx.roundRect(10, 10, 132, 24, 6);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('🌙 暗闇ステージ設定中', 18, 22);
      ctx.restore();
    }

    // 6. エディタ用ホバーカーソル＆座標ガイド
    if (options.editorMode && options.hoverCell) {
      const { x: hx, y: hy } = options.hoverCell;
      if (hx >= 0 && hy >= 0 && hx < state.width && hy < state.height) {
        const ctx = this.ctx;
        ctx.save();
        ctx.strokeStyle = SHU;
        ctx.lineWidth = 3;
        ctx.strokeRect(hx * TILE_SIZE + 2, hy * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        ctx.fillStyle = 'rgba(201, 58, 43, 0.14)';
        ctx.fillRect(hx * TILE_SIZE + 2, hy * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        ctx.restore();
      }
    }

    // 7. エフェクト
    for (const fx of effects) {
      this.drawEffect(fx, nowMs);
    }
  }

  private drawGenkouyoushi(width: number, height: number, editorMode: boolean): void {
    const ctx = this.ctx;
    ctx.fillStyle = editorMode ? '#fffbf0' : WASHI;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = editorMode
      ? 'rgba(201, 58, 43, 0.25)'
      : 'rgba(104, 145, 102, 0.30)';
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

    ctx.save();
    ctx.strokeStyle = 'rgba(104, 145, 102, 0.12)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    for (let x = TILE_SIZE / 2; x < width; x += TILE_SIZE) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = TILE_SIZE / 2; y < height; y += TILE_SIZE) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawWobblyRect(
    x: number,
    y: number,
    w: number,
    h: number,
    seed: number,
    frame: number,
    amp = 1.1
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
    const seed = gx * 29 + gy * 13;

    switch (tile) {
      case 'SOLID_WALL': {
        ctx.fillStyle = '#ddd7cb';
        this.drawWobblyRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6, seed, frame, 0.9);
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = 'rgba(65, 58, 52, 0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let d = -TILE_SIZE; d < TILE_SIZE * 2; d += 11) {
          ctx.moveTo(x + d, y);
          ctx.lineTo(x + d - 24, y + TILE_SIZE);
        }
        ctx.stroke();
        ctx.restore();
        this.drawWobblyRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6, seed, frame, 0.9);
        ctx.strokeStyle = '#7c7369';
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }

      case 'GOAL': {
        const cx = x + TILE_SIZE / 2;
        const cy = y + TILE_SIZE / 2;
        ctx.fillStyle = 'rgba(201, 58, 43, 0.14)';
        this.drawWobblyRect(x + 8, y + 8, TILE_SIZE - 16, TILE_SIZE - 16, seed, frame, 1.0);
        ctx.fill();
        ctx.strokeStyle = SHU;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = SHU;
        ctx.font = '900 28px "Hiragino Mincho ProN", "Yu Mincho", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('完', cx, cy + 2);
        break;
      }

      case 'SWITCH': {
        const cx = x + TILE_SIZE / 2;
        const cy = y + TILE_SIZE / 2;
        ctx.fillStyle = '#fef3c7';
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 20 + wobble(seed, frame, 0.7), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#92400e';
        ctx.font = 'bold 14px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('押', cx, cy + 1);
        break;
      }

      case 'GATE': {
        if (state.gatesOpen) {
          ctx.fillStyle = 'rgba(134, 239, 172, 0.25)';
          ctx.fillRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12);
          ctx.strokeStyle = '#15803d';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12);
          ctx.setLineDash([]);
          ctx.fillStyle = '#15803d';
          ctx.font = 'bold 13px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('開', x + TILE_SIZE / 2, y + TILE_SIZE / 2 + 1);
        } else {
          ctx.fillStyle = '#ede9fe';
          this.drawWobblyRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8, seed, frame, 1.0);
          ctx.fill();
          ctx.strokeStyle = '#6d28d9';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.fillStyle = '#5b21b6';
          ctx.font = 'bold 20px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('封', x + TILE_SIZE / 2, y + TILE_SIZE / 2 + 1);
        }
        break;
      }

      case 'TOXIC': {
        if (state.toxicDiluted) {
          ctx.fillStyle = '#ccfbf1';
          ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          ctx.strokeStyle = '#14b8a6';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(x + 12, y + 26);
          ctx.quadraticCurveTo(x + 32, y + 20 + frame * 2, x + 52, y + 26);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#c084fc';
          ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          ctx.fillStyle = '#7e22ce';
          ctx.beginPath();
          ctx.arc(x + 20, y + 24 + frame * 1.5, 5, 0, Math.PI * 2);
          ctx.arc(x + 44, y + 42 - frame * 1.5, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 12px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('毒', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        }
        break;
      }

      case 'FLAME_WALL': {
        ctx.fillStyle = '#fed7aa';
        ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        const cx = x + TILE_SIZE / 2;
        const cy = y + TILE_SIZE / 2;
        ctx.fillStyle = '#f97316';
        ctx.strokeStyle = SUMI;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 20 + wobble(seed, frame, 2));
        ctx.quadraticCurveTo(cx + 20, cy, cx + 14, cy + 18);
        ctx.quadraticCurveTo(cx, cy + 22, cx - 14, cy + 18);
        ctx.quadraticCurveTo(cx - 20, cy, cx, cy - 20 + wobble(seed, frame, 2));
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'OLD_WALL': {
        ctx.fillStyle = '#d6c4b0';
        this.drawWobblyRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8, seed, frame, 1.3);
        ctx.fill();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = '#78350f';
        ctx.font = 'bold 14px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('石垣', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        break;
      }

      case 'CHASM': {
        if (state.chasmBridged) {
          ctx.fillStyle = '#bbf7d0';
          ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          ctx.strokeStyle = '#15803d';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(x + 6, y + 20);
          ctx.lineTo(x + TILE_SIZE - 6, y + 20);
          ctx.moveTo(x + 6, y + 44);
          ctx.lineTo(x + TILE_SIZE - 6, y + 44);
          ctx.stroke();
          ctx.fillStyle = '#166534';
          ctx.font = 'bold 11px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('橋', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        } else {
          ctx.fillStyle = '#334155';
          ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x + 10, y + 18);
          ctx.lineTo(x + 32, y + 36);
          ctx.lineTo(x + 54, y + 18);
          ctx.stroke();
          ctx.fillStyle = '#cbd5e1';
          ctx.font = 'bold 11px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('谷', x + TILE_SIZE / 2, y + TILE_SIZE - 14);
        }
        break;
      }

      case 'VINE_WALL': {
        ctx.fillStyle = '#dcfce7';
        this.drawWobblyRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8, seed, frame, 1.2);
        ctx.fill();
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        // イバラの曲線
        ctx.beginPath();
        ctx.moveTo(x + 10, y + 50);
        ctx.quadraticCurveTo(x + 32, y + 10, x + 54, y + 48);
        ctx.moveTo(x + 12, y + 18);
        ctx.quadraticCurveTo(x + 32, y + 54, x + 52, y + 16);
        ctx.stroke();
        ctx.fillStyle = '#14532d';
        ctx.font = 'bold 12px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('荊', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        break;
      }

      case 'QUICKSAND': {
        if (state.quicksandSolid) {
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12);
          ctx.fillStyle = '#92400e';
          ctx.font = 'bold 11px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('固', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        } else {
          ctx.fillStyle = '#d6b48a';
          ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE / 2, 16 - frame * 2, 0, Math.PI * 1.6);
          ctx.stroke();
          ctx.fillStyle = '#451a03';
          ctx.font = 'bold 11px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('沼', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        }
        break;
      }

      case 'FAKE_WALL': {
        ctx.fillStyle = '#e0e7ff';
        this.drawWobblyRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8, seed, frame, 1.1);
        ctx.fill();
        ctx.save();
        ctx.strokeStyle = '#4338ca';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#3730a3';
        ctx.font = 'bold 15px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('偽', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        break;
      }

      default:
        break;
    }
  }

  private drawKanjiEntity(ent: KanjiEntity, canSplit: boolean, frame: number): void {
    const ctx = this.ctx;
    const x = ent.x * TILE_SIZE;
    const y = ent.y * TILE_SIZE;
    const cx = x + TILE_SIZE / 2;
    const cy = y + TILE_SIZE / 2;
    const info = getKanjiInfo(ent.char);
    const seed = ent.x * 17 + ent.y * 23 + ent.char.charCodeAt(0);

    ctx.save();

    if (info.passable && ent.char !== '完') {
      ctx.globalAlpha = 0.72;
    }

    if (!info.passable || ent.char === '完') {
      ctx.fillStyle = 'rgba(38, 35, 34, 0.16)';
      ctx.fillRect(x + 9, y + 10, TILE_SIZE - 14, TILE_SIZE - 14);
    }

    if (ent.isHeavyIron) {
      ctx.fillStyle = '#64748b';
    } else if (ent.role === 'ENEMY') {
      ctx.fillStyle = '#fecdd3';
    } else if (ent.role === 'ALLY') {
      ctx.fillStyle = '#e0e7ff';
    } else if (ent.role === 'STRONG_UNIT') {
      ctx.fillStyle = '#fed7aa';
    } else {
      ctx.fillStyle = info.color;
    }

    this.drawWobblyRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12, seed, frame, 1.0);
    ctx.fill();

    ctx.strokeStyle =
      ent.char === '完'
        ? SHU
        : ent.role === 'ENEMY'
          ? SHU
          : ent.role === 'STRONG_UNIT'
            ? '#ea580c'
            : SUMI;
    ctx.lineWidth = ent.isHeavyIron || ent.char === '完' ? 3.2 : 2.3;
    ctx.stroke();

    if (ent.isHeavyIron) {
      ctx.fillStyle = '#cbd5e1';
      for (const [rx, ry] of [
        [x + 12, y + 12],
        [x + TILE_SIZE - 12, y + 12],
        [x + 12, y + TILE_SIZE - 12],
        [x + TILE_SIZE - 12, y + TILE_SIZE - 12],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 漢字本体（学習表示ON時は少し上に寄せて下にふりがな/英語を出す）
    const kanjiOffsetY = this.showLearningMeta ? -4 : 1;
    ctx.fillStyle = ent.isHeavyIron ? '#ffffff' : ent.char === '完' ? SHU : SUMI;
    ctx.font = this.showLearningMeta
      ? '900 26px "Hiragino Mincho ProN", "Yu Mincho", serif'
      : '900 31px "Hiragino Mincho ProN", "Yu Mincho", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ent.char, cx + wobble(seed, frame, 0.5), cy + kanjiOffsetY);

    // 学習モード（日本語初学者向け：ふりがな＆英語＋JLPT）
    if (this.showLearningMeta) {
      ctx.fillStyle = 'rgba(255, 253, 247, 0.92)';
      ctx.beginPath();
      ctx.roundRect(x + 7, y + TILE_SIZE - 19, TILE_SIZE - 14, 13, 3);
      ctx.fill();
      ctx.fillStyle = SUMI;
      ctx.font = 'bold 8.5px sans-serif';
      ctx.fillText(`${info.reading}/${info.en}`, cx, y + TILE_SIZE - 12);

      ctx.fillStyle = '#1e3a8a';
      ctx.font = 'bold 8px monospace';
      ctx.fillText(info.jlpt, x + 15, y + 13);
    }

    // 役割バッジ
    if (ent.role === 'ENEMY') {
      ctx.fillStyle = SHU;
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText('敵', x + TILE_SIZE - 14, y + 14);
    } else if (ent.role === 'ALLY') {
      ctx.fillStyle = '#4338ca';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText('分身', x + TILE_SIZE - 16, y + 14);
    } else if (ent.role === 'STRONG_UNIT') {
      ctx.fillStyle = '#c2410c';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText('連動', x + TILE_SIZE - 16, y + 14);
    } else if (ent.isHeavyIron) {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText('鉄', x + TILE_SIZE - 14, y + 14);
    } else if (info.passable && ent.char !== '完') {
      ctx.fillStyle = '#0f766e';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText('通', x + TILE_SIZE - 14, y + 14);
    }

    if (canSplit) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = frame % 2 === 0 ? SHU : '#ea580c';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.setLineDash([]);

      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = SHU;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x + TILE_SIZE - 9, y + 9, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = SHU;
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('✂', x + TILE_SIZE - 9, y + 10);
    }

    ctx.restore();
  }

  private drawPlayer(state: GridState, frame: number): void {
    const ctx = this.ctx;
    const cx = state.player.x * TILE_SIZE + TILE_SIZE / 2;
    const cy = state.player.y * TILE_SIZE + TILE_SIZE / 2;
    const wy = wobble(77, frame, 1.3);

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (state.player.isHermit) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#7c3aed';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx - 10, cy + 16, 7, 0, Math.PI * 2);
      ctx.arc(cx, cy + 18, 8, 0, Math.PI * 2);
      ctx.arc(cx + 10, cy + 16, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(38, 35, 34, 0.14)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 21, 13, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const swing = frame === 1 ? 1.5 : -1.5;
    ctx.strokeStyle = SUMI;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy + 12 + wy);
    ctx.lineTo(cx - 6, cy + 18 + swing);
    ctx.moveTo(cx + 5, cy + 12 + wy);
    ctx.lineTo(cx + 6, cy + 18 - swing);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = SUMI;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy - 8 + wy);
    ctx.quadraticCurveTo(cx - 11, cy - 22 + wy, cx, cy - 26 + wy);
    ctx.quadraticCurveTo(cx + 11, cy - 22 + wy, cx + 10, cy - 8 + wy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = SUMI;
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 19 + wy);
    ctx.quadraticCurveTo(cx, cy - 26 + wy, cx + 5, cy - 19 + wy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#d9b98b';
    ctx.beginPath();
    ctx.roundRect(cx - 12, cy - 10 + wy, 24, 24, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = SHU;
    ctx.fillRect(cx - 11, cy - 10 + wy, 22, 4);

    const ex = state.player.facing === 'LEFT' ? -3.5 : state.player.facing === 'RIGHT' ? 3.5 : 0;
    const ey = state.player.facing === 'UP' ? -2 : state.player.facing === 'DOWN' ? 2 : 0;
    ctx.fillStyle = SUMI;
    ctx.beginPath();
    ctx.arc(cx - 4.5 + ex, cy + 2 + ey + wy, 2.4, 0, Math.PI * 2);
    ctx.arc(cx + 4.5 + ex, cy + 2 + ey + wy, 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(201, 58, 43, 0.35)';
    ctx.beginPath();
    ctx.arc(cx - 8 + ex, cy + 5 + ey + wy, 2.2, 0, Math.PI * 2);
    ctx.arc(cx + 8 + ex, cy + 5 + ey + wy, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawDarkness(state: GridState, width: number, height: number): void {
    const ctx = this.ctx;
    const px = state.player.x * TILE_SIZE + TILE_SIZE / 2;
    const py = state.player.y * TILE_SIZE + TILE_SIZE / 2;

    ctx.save();
    const grad = ctx.createRadialGradient(px, py, TILE_SIZE * 0.9, px, py, TILE_SIZE * 2.7);
    grad.addColorStop(0, 'rgba(24, 22, 28, 0.0)');
    grad.addColorStop(0.65, 'rgba(24, 22, 28, 0.72)');
    grad.addColorStop(1, 'rgba(24, 22, 28, 0.92)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  private drawEffect(fx: VisualEffect, nowMs: number): void {
    const ctx = this.ctx;
    const age = (nowMs - fx.createdAt) / 950;
    if (age < 0 || age > 1) return;
    const cx = fx.x * TILE_SIZE + TILE_SIZE / 2;
    const cy = fx.y * TILE_SIZE + TILE_SIZE / 2 - age * 26;

    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age);
    ctx.font = 'bold 15px "Hiragino Mincho ProN", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5;
    ctx.strokeText(fx.text, cx, cy);
    ctx.fillStyle = fx.color;
    ctx.fillText(fx.text, cx, cy);
    ctx.restore();
  }
}
