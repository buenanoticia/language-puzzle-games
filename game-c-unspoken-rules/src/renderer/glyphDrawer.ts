import { GlyphId } from '../engine/types';
import { GLYPH_DEFINITIONS } from '../engine/glyphs';

/**
 * 未知の記号（グリフ）を万年筆インク風の象形パスで描画する共通関数
 * 盤面Canvasと解読ノートプレビューCanvasの両方で使用
 */
export function drawGlyphSymbol(
  ctx: CanvasRenderingContext2D,
  glyphId: GlyphId,
  cx: number,
  cy: number,
  scale = 1
): void {
  const def = GLYPH_DEFINITIONS[glyphId];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = def.color;
  ctx.fillStyle = def.color;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 品詞ごとの視覚ルール：名詞は必ず「閉じた枠」を持つ！
  if (def.category === 'NOUN') {
    ctx.beginPath();
    ctx.roundRect(-15, -15, 30, 30, 5);
    ctx.stroke();
  }

  switch (glyphId) {
    // --- 名詞（枠内象形） ---
    case 'N_SELF':
      ctx.beginPath();
      ctx.arc(0, -3, 5, 0, Math.PI * 2);
      ctx.moveTo(-7, 9);
      ctx.quadraticCurveTo(0, 2, 7, 9);
      ctx.stroke();
      break;

    case 'N_WALL':
      ctx.beginPath();
      ctx.moveTo(-10, -4);
      ctx.lineTo(10, -4);
      ctx.moveTo(-10, 4);
      ctx.lineTo(10, 4);
      ctx.moveTo(0, -11);
      ctx.lineTo(0, -4);
      ctx.moveTo(-5, 4);
      ctx.lineTo(-5, 11);
      ctx.moveTo(5, 4);
      ctx.lineTo(5, 11);
      ctx.stroke();
      break;

    case 'N_ORB':
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'N_STAR':
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 10);
      ctx.moveTo(-10, 0);
      ctx.lineTo(10, 0);
      ctx.moveTo(-6, -6);
      ctx.lineTo(6, 6);
      ctx.moveTo(6, -6);
      ctx.lineTo(-6, 6);
      ctx.stroke();
      break;

    case 'N_WATER':
      ctx.beginPath();
      ctx.moveTo(-10, -3);
      ctx.quadraticCurveTo(-5, -8, 0, -3);
      ctx.quadraticCurveTo(5, 2, 10, -3);
      ctx.moveTo(-10, 5);
      ctx.quadraticCurveTo(-5, 0, 0, 5);
      ctx.quadraticCurveTo(5, 10, 10, 5);
      ctx.stroke();
      break;

    case 'N_FIRE':
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(8, 8);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.stroke();
      break;

    // --- 文法演算子（対称図形・接続記号） ---
    case 'OP_IS':
      ctx.beginPath();
      ctx.moveTo(-13, -5);
      ctx.lineTo(13, -5);
      ctx.moveTo(-13, 5);
      ctx.lineTo(13, 5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(5, 0);
      ctx.lineTo(0, 11);
      ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.stroke();
      break;

    case 'OP_NOT':
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.moveTo(-12, 12);
      ctx.lineTo(12, -12);
      ctx.stroke();
      break;

    case 'OP_AND':
      ctx.beginPath();
      ctx.arc(-5, 0, 7, 0, Math.PI * 2);
      ctx.moveTo(12, 0);
      ctx.arc(5, 0, 7, 0, Math.PI * 2);
      ctx.stroke();
      break;

    case 'OP_ON':
      ctx.beginPath();
      ctx.moveTo(-13, 9);
      ctx.lineTo(13, 9);
      ctx.moveTo(0, -11);
      ctx.lineTo(9, 3);
      ctx.lineTo(-9, 3);
      ctx.closePath();
      ctx.stroke();
      break;

    case 'OP_REV':
      // 折り返し・反転を示す印象的な左向きループ矢印！
      ctx.beginPath();
      ctx.arc(2, 2, 10, -Math.PI * 0.75, Math.PI * 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-12, -5);
      ctx.lineTo(-5, -12);
      ctx.moveTo(-12, -5);
      ctx.lineTo(-4, -2);
      ctx.stroke();
      break;

    // --- 性質（開いた筆致のグリフ） ---
    case 'P_YOU':
      // 王冠・芽のような三又
      ctx.beginPath();
      ctx.moveTo(-11, 9);
      ctx.lineTo(-11, -6);
      ctx.lineTo(0, 3);
      ctx.lineTo(11, -6);
      ctx.lineTo(11, 9);
      ctx.moveTo(0, -12);
      ctx.lineTo(0, 3);
      ctx.stroke();
      break;

    case 'P_WIN':
      // 二重の太陽・栄光の輪
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 9, Math.sin(a) * 9);
        ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.stroke();
      }
      break;

    case 'P_STOP':
      // 立ち塞がる二重縦杭
      ctx.beginPath();
      ctx.moveTo(-7, -12);
      ctx.lineTo(-7, 12);
      ctx.moveTo(7, -12);
      ctx.lineTo(7, 12);
      ctx.moveTo(-13, 0);
      ctx.lineTo(13, 0);
      ctx.stroke();
      break;

    case 'P_PUSH':
      // 前方へ押し出す二重シェブロン
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(0, 0);
      ctx.lineTo(-10, 10);
      ctx.moveTo(1, -10);
      ctx.lineTo(11, 0);
      ctx.lineTo(1, 10);
      ctx.stroke();
      break;

    case 'P_SINK':
      // 下に沈み込む渦・錨
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(0, 11);
      ctx.moveTo(-11, 3);
      ctx.quadraticCurveTo(0, 15, 11, 3);
      ctx.moveTo(-6, -6);
      ctx.lineTo(6, -6);
      ctx.stroke();
      break;

    case 'P_DEFEAT':
      ctx.beginPath();
      ctx.moveTo(-11, -11);
      ctx.lineTo(11, 11);
      ctx.moveTo(11, -11);
      ctx.lineTo(-11, 11);
      ctx.stroke();
      break;

    case 'P_FLOAT':
      // ふわりと浮かぶ双翼の弧
      ctx.beginPath();
      ctx.moveTo(-13, 2);
      ctx.quadraticCurveTo(-6, -12, 0, -2);
      ctx.quadraticCurveTo(6, -12, 13, 2);
      ctx.moveTo(-9, 9);
      ctx.quadraticCurveTo(0, 4, 9, 9);
      ctx.stroke();
      break;
  }

  ctx.restore();
}
