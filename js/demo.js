// CorpoLibero Golf PWA — 3D WebGL Golfer Controller (Three.js) + 2D Canvas Fallback + SVG Thumbnails
import { isWebGLAvailable, render3DDemo, set3DCameraPreset, refresh3DTheme, resize3DCanvas } from './demo3d.js';

export { isWebGLAvailable };

export const demoState = {
  rafId: null,
  lastTs: 0,
  phaseTime: 0,
  speed: 1.0,
  paused: false,
  currentPlayerId: 'standing_t_turn',
  currentPlayerType: 'twist',
  currentDetailId: null,
  currentDetailType: null,
  isPlayerActive: null
};

// Base logical coordinate space: 480 x 300 (16:10)
const BW = 480;
const BH = 300;
const FLOOR_Y = 248;

function getTheme() {
  const cs = getComputedStyle(document.documentElement);
  const g = (name, fb) => (cs.getPropertyValue(name) || '').trim() || fb;
  const bg = g('--bg', '#f4f6f3');
  const isDark = /^#0|^#1|^rgb\(\s*[0-3]?\d,/.test(bg);
  return {
    isDark,
    bg,
    card: g('--card', '#ffffff'),
    border: g('--divider', '#d9e0d7'),
    fg: g('--fg', '#151d18'),
    muted: g('--muted', '#5a685f'),
    primary: g('--primary', isDark ? '#47c093' : '#1f6f54'),
    warning: g('--warning', '#d97706'),
    success: g('--success', '#1b7f4d'),
    // Anatomical athlete palette (consistent & crisp in light + dark themes)
    skin: '#deb08c',
    skinDark: '#b68663',
    skinRim: '#f0cdb0',
    shirt: isDark ? '#2ea57b' : '#1f6f54',
    shirtDark: isDark ? '#1e6e52' : '#144d3a',
    shirtCollar: '#eef4f0',
    shorts: isDark ? '#334155' : '#263442',
    shortsDark: isDark ? '#1e293b' : '#17212b',
    shoe: '#eef2ef',
    shoeDark: '#cfd8d2',
    sole: '#1e293b',
    cap: isDark ? '#e2e8f0' : '#1f2933',
    capVisor: isDark ? '#94a3b8' : '#0f172a',
    hair: '#3b2b20',
    matTop: isDark ? 'rgba(71, 192, 147, 0.16)' : 'rgba(31, 111, 84, 0.12)',
    matEdge: isDark ? 'rgba(71, 192, 147, 0.35)' : 'rgba(31, 111, 84, 0.30)',
    shadow: isDark ? 'rgba(0, 0, 0, 0.45)' : 'rgba(15, 28, 21, 0.16)'
  };
}

// Smooth 2-bone Inverse Kinematics solver (keeps feet planted, joints anatomical)
function solveIK(root, target, l1, l2, bendSign = 1) {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const distRaw = Math.hypot(dx, dy) || 0.0001;
  const maxD = (l1 + l2) * 0.996;
  const minD = Math.abs(l1 - l2) + 0.5;
  const d = Math.max(minD, Math.min(maxD, distRaw));
  const ux = dx / distRaw;
  const uy = dy / distRaw;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const px = root.x + a * ux;
  const py = root.y + a * uy;
  // Perpendicular vector
  const nx = -uy * bendSign;
  const ny = ux * bendSign;
  return { x: px + h * nx, y: py + h * ny };
}

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// Sculpted tapered anatomical limb segment (bulletproof solid endcaps, zero winding gaps)
function drawSegment(ctx, a, b, r1, r2, color, rimColor = null) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(a.x + nx * r1, a.y + ny * r1);
  ctx.lineTo(b.x + nx * r2, b.y + ny * r2);
  ctx.lineTo(b.x - nx * r2, b.y - ny * r2);
  ctx.lineTo(a.x - nx * r1, a.y - ny * r1);
  ctx.closePath();
  ctx.fill();

  // Solid rounded joint caps
  ctx.beginPath(); ctx.arc(a.x, a.y, r1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x, b.y, r2, 0, Math.PI * 2); ctx.fill();

  if (rimColor) {
    ctx.strokeStyle = rimColor;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x + nx * (r1 * 0.65), a.y + ny * (r1 * 0.65));
    ctx.lineTo(b.x + nx * (r2 * 0.65), b.y + ny * (r2 * 0.65));
    ctx.stroke();
  }
  ctx.restore();
}

function dot(ctx, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, rad);
    return;
  }
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawShoe(ctx, ankle, angle, facing, color, soleColor, accentColor) {
  ctx.save();
  ctx.translate(ankle.x, ankle.y);
  ctx.rotate(angle);
  ctx.scale(facing >= 0 ? 1 : -1, 1);
  // Upper shoe
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-9, -6);
  ctx.lineTo(5, -5);
  ctx.quadraticCurveTo(18, -2, 22, 5);
  ctx.lineTo(22, 8);
  ctx.lineTo(-10, 8);
  ctx.quadraticCurveTo(-12, 1, -9, -6);
  ctx.closePath();
  ctx.fill();
  // Emerald accent stripe
  ctx.fillStyle = accentColor;
  ctx.fillRect(-3, 0, 14, 3);
  // Dark rubber sole
  ctx.fillStyle = soleColor;
  ctx.beginPath();
  roundRectPath(ctx, -11, 6, 34, 4.5, 2);
  ctx.fill();
  ctx.restore();
}

function drawHand(ctx, wrist, angle, color, fist = false) {
  ctx.save();
  ctx.translate(wrist.x, wrist.y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  if (fist) {
    roundRectPath(ctx, -4, -5.5, 11, 11, 4.5);
  } else {
    ctx.ellipse(4, 0, 8.5, 5.2, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}

// Realistic golfer head with profile nose, ear, hair & golf cap visor
function drawHeadProfile(ctx, center, angle, facing, t) {
  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.rotate(angle);
  ctx.scale(facing >= 0 ? 1 : -1, 1);

  // Neck stub
  ctx.fillStyle = t.skinDark;
  ctx.beginPath();
  roundRectPath(ctx, -6, 10, 12, 14, 4);
  ctx.fill();

  // Cranium / jaw
  ctx.fillStyle = t.skin;
  ctx.beginPath();
  ctx.ellipse(1, -1, 14.5, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Chin/nose subtle profile
  ctx.beginPath();
  ctx.moveTo(12, -3);
  ctx.lineTo(17.5, 2);
  ctx.lineTo(13, 5);
  ctx.lineTo(11, 12);
  ctx.lineTo(2, 13);
  ctx.closePath();
  ctx.fill();

  // Eye dot
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(9.5, -1.5, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Hair back
  ctx.fillStyle = t.hair;
  ctx.beginPath();
  ctx.arc(-5, -3, 10.5, Math.PI * 0.6, Math.PI * 1.65);
  ctx.fill();

  // Ear
  ctx.fillStyle = t.skinDark;
  ctx.beginPath();
  ctx.arc(-3.5, 2, 3.3, 0, Math.PI * 2);
  ctx.fill();

  // Golf cap dome
  ctx.fillStyle = t.cap;
  ctx.beginPath();
  ctx.arc(0, -5, 15.2, Math.PI, 0, false);
  ctx.lineTo(15.5, -4);
  ctx.lineTo(-15.5, -4);
  ctx.closePath();
  ctx.fill();
  // Visor pointing in gaze direction
  ctx.fillStyle = t.capVisor;
  ctx.beginPath();
  ctx.moveTo(6, -6);
  ctx.quadraticCurveTo(22, -6.5, 27, -2);
  ctx.quadraticCurveTo(18, -1.5, 5, -2.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawHeadFront(ctx, center, turnAmt, t) {
  ctx.save();
  ctx.translate(center.x, center.y);
  // Neck
  ctx.fillStyle = t.skinDark;
  ctx.beginPath();
  roundRectPath(ctx, -6.5, 10, 13, 14, 4);
  ctx.fill();

  // Face oval
  ctx.fillStyle = t.skin;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14.5, 16.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ears
  ctx.fillStyle = t.skinDark;
  ctx.beginPath(); ctx.ellipse(-14.5, 1, 2.8, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(14.5, 1, 2.8, 4.5, 0, 0, Math.PI * 2); ctx.fill();

  // Eyes shifted subtly by turnAmt (-1..1)
  const gx = clamp(turnAmt, -1, 1) * 5.5;
  ctx.fillStyle = '#1e293b';
  ctx.beginPath(); ctx.arc(gx - 4.2, 0.5, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gx + 4.2, 0.5, 1.4, 0, Math.PI * 2); ctx.fill();

  // Subtle nose bridge
  ctx.strokeStyle = t.skinDark;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gx, 1); ctx.lineTo(gx * 1.1, 6); ctx.stroke();

  // Golf cap
  ctx.fillStyle = t.cap;
  ctx.beginPath();
  ctx.arc(0, -5, 15.6, Math.PI, 0, false);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = t.capVisor;
  ctx.beginPath();
  ctx.ellipse(gx * 0.85, -5.5, 16.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Draw full side-view articulated leg (thigh + calf + shoe)
function drawLegSide(ctx, hip, ankle, t, isFront, bendSign = 1, footAngle = 0, facing = 1, thighLen = 58, shinLen = 56) {
  const knee = solveIK(hip, ankle, thighLen, shinLen, bendSign);
  const shortCol = isFront ? t.shorts : t.shortsDark;
  const skinCol = isFront ? t.skin : t.skinDark;
  const shoeCol = isFront ? t.shoe : t.shoeDark;

  // Thigh (short upper + bare lower)
  const midThigh = { x: lerp(hip.x, knee.x, 0.62), y: lerp(hip.y, knee.y, 0.62) };
  drawSegment(ctx, hip, knee, 12.5, 9.5, skinCol, isFront ? t.skinRim : null);
  drawSegment(ctx, hip, midThigh, 14.5, 12.5, shortCol);
  // Calf
  drawSegment(ctx, knee, ankle, 9.5, 6.2, skinCol, isFront ? t.skinRim : null);
  // Sneaker
  drawShoe(ctx, ankle, footAngle, facing, shoeCol, t.sole, t.primary);
  return knee;
}

// Draw full side-view articulated arm (sleeve + bare forearm + hand)
function drawArmSide(ctx, shoulder, wrist, t, isFront, bendSign = -1, upperLen = 40, foreLen = 38, fist = false) {
  const elbow = solveIK(shoulder, wrist, upperLen, foreLen, bendSign);
  const sleeveCol = isFront ? t.shirt : t.shirtDark;
  const skinCol = isFront ? t.skin : t.skinDark;

  const midUpper = { x: lerp(shoulder.x, elbow.x, 0.6), y: lerp(shoulder.y, elbow.y, 0.6) };
  drawSegment(ctx, shoulder, elbow, 8.8, 7.2, skinCol, isFront ? t.skinRim : null);
  drawSegment(ctx, shoulder, midUpper, 10.6, 9.4, sleeveCol);
  drawSegment(ctx, elbow, wrist, 7.0, 5.2, skinCol, isFront ? t.skinRim : null);
  const handAng = Math.atan2(wrist.y - elbow.y, wrist.x - elbow.x);
  drawHand(ctx, wrist, handAng, skinCol, fist);
  return elbow;
}

// Sculpted side-view torso (polo shirt + shorts hip)
function drawTorsoSide(ctx, hip, shoulder, t, thickness = 1) {
  const dx = shoulder.x - hip.x;
  const dy = shoulder.y - hip.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const wTop = 15.5 * thickness;
  const wMid = 13.5 * thickness;
  const wBot = 13.0 * thickness;
  const waist = { x: lerp(hip.x, shoulder.x, 0.28), y: lerp(hip.y, shoulder.y, 0.28) };

  // Polo shirt torso
  ctx.fillStyle = t.shirt;
  ctx.beginPath();
  ctx.moveTo(shoulder.x + nx * wTop, shoulder.y + ny * wTop);
  ctx.lineTo(waist.x + nx * wMid, waist.y + ny * wMid);
  ctx.lineTo(waist.x - nx * wMid, waist.y - ny * wMid);
  ctx.lineTo(shoulder.x - nx * wTop, shoulder.y - ny * wTop);
  ctx.closePath();
  ctx.fill();

  // Back side subtle shade
  ctx.fillStyle = t.shirtDark;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.moveTo(shoulder.x - nx * (wTop * 0.2), shoulder.y - ny * (wTop * 0.2));
  ctx.lineTo(waist.x - nx * (wMid * 0.2), waist.y - ny * (wMid * 0.2));
  ctx.lineTo(waist.x - nx * wMid, waist.y - ny * wMid);
  ctx.lineTo(shoulder.x - nx * wTop, shoulder.y - ny * wTop);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Collar trim
  ctx.strokeStyle = t.shirtCollar;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(shoulder.x + nx * 8, shoulder.y + ny * 8);
  ctx.lineTo(shoulder.x - nx * 8, shoulder.y - ny * 8);
  ctx.stroke();

  // Shorts pelvis block
  drawSegment(ctx, hip, waist, wBot, wMid, t.shorts);
}

// Sculpted front-view athletic torso with shoulder rotation illusion
function drawTorsoFront(ctx, hip, shoulder, twistRad, t) {
  const cos = Math.cos(twistRad);
  const wSh = 24 * (0.48 + 0.52 * Math.abs(cos));
  const wWaist = 16;
  const wHip = 19;
  const waist = { x: lerp(hip.x, shoulder.x, 0.26), y: lerp(hip.y, shoulder.y, 0.26) };

  // Polo shirt
  ctx.fillStyle = t.shirt;
  ctx.beginPath();
  ctx.moveTo(shoulder.x - wSh, shoulder.y);
  ctx.lineTo(shoulder.x + wSh, shoulder.y);
  ctx.lineTo(waist.x + wWaist, waist.y);
  ctx.lineTo(waist.x - wWaist, waist.y);
  ctx.closePath();
  ctx.fill();

  // Subtle side shading when twisting to convey 3D volume
  if (Math.abs(twistRad) > 0.08) {
    ctx.fillStyle = t.shirtDark;
    ctx.globalAlpha = 0.45 * clamp(Math.abs(twistRad), 0, 1);
    ctx.beginPath();
    if (twistRad > 0) {
      ctx.moveTo(shoulder.x, shoulder.y);
      ctx.lineTo(shoulder.x + wSh, shoulder.y);
      ctx.lineTo(waist.x + wWaist, waist.y);
      ctx.lineTo(waist.x, waist.y);
    } else {
      ctx.moveTo(shoulder.x - wSh, shoulder.y);
      ctx.lineTo(shoulder.x, shoulder.y);
      ctx.lineTo(waist.x, waist.y);
      ctx.lineTo(waist.x - wWaist, waist.y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Collar V-neck detail
  ctx.strokeStyle = t.shirtCollar;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(shoulder.x - 7, shoulder.y);
  ctx.lineTo(shoulder.x + Math.sin(twistRad) * 5, shoulder.y + 8);
  ctx.lineTo(shoulder.x + 7, shoulder.y);
  ctx.stroke();

  // Shorts waistband & pelvis
  ctx.fillStyle = t.shorts;
  ctx.beginPath();
  ctx.moveTo(waist.x - wWaist, waist.y);
  ctx.lineTo(waist.x + wWaist, waist.y);
  ctx.lineTo(hip.x + wHip, hip.y + 8);
  ctx.lineTo(hip.x - wHip, hip.y + 8);
  ctx.closePath();
  ctx.fill();
}

function drawStudioStage(ctx, t, viewLabel) {
  ctx.clearRect(0, 0, BW, BH);
  const bg = ctx.createLinearGradient(0, 0, 0, BH);
  bg.addColorStop(0, t.card);
  bg.addColorStop(0.75, t.bg);
  bg.addColorStop(1, t.bg);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, BW, BH);

  // Subtle architectural studio wall line
  ctx.strokeStyle = t.border;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.55;
  ctx.beginPath(); ctx.moveTo(0, FLOOR_Y - 14); ctx.lineTo(BW, FLOOR_Y - 14); ctx.stroke();
  ctx.globalAlpha = 1;

  // Perspective exercise mat
  ctx.fillStyle = t.matTop;
  ctx.strokeStyle = t.matEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(86, FLOOR_Y - 12);
  ctx.lineTo(394, FLOOR_Y - 12);
  ctx.lineTo(436, FLOOR_Y + 20);
  ctx.lineTo(44, FLOOR_Y + 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Soft view label bottom-right (avoid overlapping demo chip)
  ctx.fillStyle = t.muted;
  ctx.font = '500 12px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(viewLabel, BW - 16, BH - 12);
}

function drawShadow(ctx, x, w, t, alpha = 1) {
  ctx.save();
  ctx.fillStyle = t.shadow;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.ellipse(x, FLOOR_Y + 5, w, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFocusRing(ctx, x, y, r, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawArrow(ctx, x1, y1, x2, y2, color, lw = 2.6) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const hl = 8;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - hl * Math.cos(ang - 0.5), y2 - hl * Math.sin(ang - 0.5));
  ctx.lineTo(x2 - hl * Math.cos(ang + 0.5), y2 - hl * Math.sin(ang + 0.5));
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawDashed(ctx, x1, y1, x2, y2, color, lw = 1.6) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.restore();
}

function drawTempoBar(ctx, p, t) {
  ctx.save();
  ctx.strokeStyle = t.border;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(16, BH - 14); ctx.lineTo(340, BH - 14); ctx.stroke();
  ctx.strokeStyle = t.primary;
  ctx.beginPath(); ctx.moveTo(16, BH - 14); ctx.lineTo(16 + 324 * clamp(p, 0.02, 1), BH - 14); ctx.stroke();
  ctx.restore();
}

export function renderCanvasDemo(canvas, type, tSec, labelEl, exId = '') {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const t = getTheme();
  const scaleX = canvas.width / BW;
  const scaleY = canvas.height / BH;

  ctx.save();
  ctx.scale(scaleX, scaleY);

  const key = exId || type;
  const cycle = (Math.sin(tSec * 2.0 - Math.PI / 2) + 1) / 2;
  const wave = Math.sin(tSec * 1.9);
  const fastWave = Math.sin(tSec * 4.2);
  const tempoPct = (tSec * 0.45) % 1;
  let phase = 'Esegui con controllo';

  // Choose view label per exercise
  const frontViews = new Set(['standing_t_turn', 'speed_swings', 'side_reach', 'neck_rotation', 'hip_9090', 'stork_turn', 'wall_angels', 'skater_hops', 'calf_raise', 'breathing', 'wrist_mobility', 'grip_endurance']);
  const viewLabel = frontViews.has(key) ? 'Vista frontale' : 'Vista laterale';
  drawStudioStage(ctx, t, viewLabel);

  switch (key) {
    /* -------------------- 1. SQUAT -------------------- */
    case 'squat': {
      phase = cycle > 0.55 ? '1. Scendi spingendo i fianchi indietro' : '2. Spingi su dai talloni';
      drawShadow(ctx, 236, 48 + cycle * 12, t);
      const ankle = { x: 244, y: FLOOR_Y - 8 };
      const hip = { x: 230 - cycle * 44, y: 142 + cycle * 52 };
      const shoulder = { x: hip.x + 12 + cycle * 32, y: hip.y - 68 + cycle * 12 };
      const head = { x: shoulder.x + 6 + cycle * 6, y: shoulder.y - 24 };
      const wrist = { x: shoulder.x + 42 + cycle * 18, y: shoulder.y + 22 - cycle * 26 };

      drawLegSide(ctx, { x: hip.x - 6, y: hip.y }, { x: ankle.x - 10, y: ankle.y }, t, false, -1, 0, 1);
      drawArmSide(ctx, { x: shoulder.x - 4, y: shoulder.y + 6 }, { x: wrist.x - 8, y: wrist.y - 2 }, t, false, 1);
      drawTorsoSide(ctx, hip, shoulder, t);
      drawHeadProfile(ctx, head, 0.14 + cycle * 0.18, 1, t);
      drawLegSide(ctx, hip, ankle, t, true, -1, 0, 1);
      drawArmSide(ctx, { x: shoulder.x + 4, y: shoulder.y + 6 }, wrist, t, true, 1);
      drawFocusRing(ctx, hip.x, hip.y, 20, t.primary);
      drawArrow(ctx, 324, cycle > 0.5 ? 120 : 196, 324, cycle > 0.5 ? 196 : 120, t.warning);
      break;
    }

    /* -------------------- 2. JUMP SQUAT -------------------- */
    case 'jump_squat': {
      const jp = (tSec * 2.4) % (Math.PI * 2);
      const lift = Math.max(0, Math.sin(jp)) * 24;
      const dip = Math.max(0, -Math.sin(jp)) * 28;
      phase = lift > 5 ? '2. Spingi esplosivo in alto!' : '1. Carica · Ammortizza piano';
      drawShadow(ctx, 236, 48 - lift * 0.45, t, 1 - lift / 70);
      const ankle = { x: 244, y: FLOOR_Y - 8 - lift };
      const hip = { x: 230 - dip * 0.85, y: 148 - lift + dip * 1.0 };
      const shoulder = { x: hip.x + 12 + dip * 0.5, y: hip.y - 62 + dip * 0.25 };
      const head = { x: shoulder.x + 6, y: shoulder.y - 22 };
      const wrist = lift > 5
        ? { x: shoulder.x + 14, y: shoulder.y - 46 }
        : { x: shoulder.x - 24 - dip * 0.35, y: shoulder.y + 38 };

      drawLegSide(ctx, { x: hip.x - 6, y: hip.y }, { x: ankle.x - 10, y: ankle.y }, t, false, -1, lift > 8 ? 0.35 : 0, 1);
      drawArmSide(ctx, { x: shoulder.x - 4, y: shoulder.y + 6 }, { x: wrist.x - 6, y: wrist.y }, t, false, 1);
      drawTorsoSide(ctx, hip, shoulder, t);
      drawHeadProfile(ctx, head, 0.08, 1, t);
      drawLegSide(ctx, hip, ankle, t, true, -1, lift > 8 ? 0.35 : 0, 1);
      drawArmSide(ctx, { x: shoulder.x + 4, y: shoulder.y + 6 }, wrist, t, true, 1);
      if (lift > 8) drawArrow(ctx, 326, 178, 326, 98, t.warning, 3);
      break;
    }

    /* -------------------- 3. STANDING T-TURN (GOLF POSTURE) -------------------- */
    case 'standing_t_turn':
    case 'twist': {
      const ang = wave * 0.95;
      phase = wave > 0.15 ? 'Ruota il petto a destra (Backswing)' : wave < -0.15 ? 'Ruota il petto a sinistra (Follow)' : 'Postura address · Anche ferme';
      drawShadow(ctx, 240, 56, t);
      const hip = { x: 240, y: 146 };
      const shoulder = { x: 240, y: 86 };
      // Stable golf legs (aligned thigh->knee->shin)
      const lk1 = { x: 214, y: 196 }, rk1 = { x: 266, y: 196 };
      drawSegment(ctx, { x: hip.x - 14, y: hip.y + 4 }, lk1, 13, 10.5, t.shortsDark);
      drawSegment(ctx, lk1, { x: 206, y: FLOOR_Y - 8 }, 9.5, 6.2, t.skinDark);
      drawShoe(ctx, { x: 204, y: FLOOR_Y - 8 }, 0, -1, t.shoeDark, t.sole, t.primary);
      drawSegment(ctx, { x: hip.x + 14, y: hip.y + 4 }, rk1, 13, 10.5, t.shorts);
      drawSegment(ctx, rk1, { x: 274, y: FLOOR_Y - 8 }, 9.5, 6.2, t.skin);
      drawShoe(ctx, { x: 276, y: FLOOR_Y - 8 }, 0, 1, t.shoe, t.sole, t.primary);

      drawDashed(ctx, 186, hip.y, 294, hip.y, t.warning, 1.8);
      drawTorsoFront(ctx, hip, shoulder, ang, t);
      drawHeadFront(ctx, { x: 240, y: 60 }, -ang * 0.15, t); // Head steady!

      // Crossed arms over shoulders showing rotation clearly
      const shW = 24 * Math.cos(ang);
      const shY = Math.sin(ang) * 7;
      const ls = { x: shoulder.x - shW, y: shoulder.y + 6 - shY };
      const rs = { x: shoulder.x + shW, y: shoulder.y + 6 + shY };
      const handCenter = { x: shoulder.x + Math.sin(ang) * 14, y: shoulder.y + 24 };
      drawSegment(ctx, ls, { x: handCenter.x + 10, y: handCenter.y }, 9, 6, t.shirtDark);
      drawSegment(ctx, rs, { x: handCenter.x - 10, y: handCenter.y }, 9, 6, t.skin);
      drawHand(ctx, { x: handCenter.x + 10, y: handCenter.y }, 0, t.skinDark);
      drawHand(ctx, { x: handCenter.x - 10, y: handCenter.y }, Math.PI, t.skin);

      drawArrow(ctx, wave > 0 ? 184 : 296, 98, wave > 0 ? 296 : 184, 98, t.warning, 2.2);
      break;
    }

    /* -------------------- 4. SPEED SWINGS (BILATERAL) -------------------- */
    case 'speed_swings': {
      const side = Math.floor(tSec * 0.25) % 2 === 0 ? 1 : -1;
      const swing = fastWave * 1.3 * side;
      phase = side > 0 ? 'Swing rapido a DESTRA · Scarica!' : 'Swing rapido a SINISTRA · Simmetria!';
      drawShadow(ctx, 240, 60, t);
      const hip = { x: 240, y: 146 };
      const shoulder = { x: 240 + fastWave * 8 * side, y: 88 };
      const lk2 = { x: 210, y: 196 }, rk2 = { x: 270, y: 196 };
      drawSegment(ctx, { x: 226, y: 150 }, lk2, 13, 10.5, t.shortsDark);
      drawSegment(ctx, lk2, { x: 202, y: FLOOR_Y - 8 }, 9.5, 6.2, t.skinDark);
      drawShoe(ctx, { x: 200, y: FLOOR_Y - 8 }, 0, -1, t.shoeDark, t.sole, t.primary);
      drawSegment(ctx, { x: 254, y: 150 }, rk2, 13, 10.5, t.shorts);
      drawSegment(ctx, rk2, { x: 278, y: FLOOR_Y - 8 }, 9.5, 6.2, t.skin);
      drawShoe(ctx, { x: 280, y: FLOOR_Y - 8 }, 0, 1, t.shoe, t.sole, t.primary);

      drawTorsoFront(ctx, hip, shoulder, swing * 0.55, t);
      drawHeadFront(ctx, { x: 240, y: 62 }, -fastWave * 0.1, t);

      // Swing motion trail arc
      ctx.save();
      ctx.strokeStyle = t.warning;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(shoulder.x, shoulder.y + 12, 76, -Math.PI * 0.88, Math.PI * 0.18, side < 0);
      ctx.stroke();
      ctx.restore();

      const hands = {
        x: shoulder.x + Math.sin(swing) * 62,
        y: shoulder.y + 28 - Math.cos(swing) * 20 - Math.abs(Math.sin(swing)) * 32
      };
      drawSegment(ctx, shoulder, hands, 8.5, 5.5, t.skin);
      drawHand(ctx, hands, Math.atan2(hands.y - shoulder.y, hands.x - shoulder.x), t.skin, true);
      // Imaginary club shaft guide
      const tip = { x: hands.x + Math.sin(swing * 1.2) * 38, y: hands.y - Math.cos(swing * 1.2) * 34 };
      ctx.strokeStyle = t.warning; ctx.lineWidth = 3; ctx.beginPath();
      ctx.moveTo(hands.x, hands.y); ctx.lineTo(tip.x, tip.y); ctx.stroke();
      break;
    }

    /* -------------------- 5. SIDE REACH -------------------- */
    case 'side_reach': {
      const bend = wave * 0.42;
      phase = wave > 0.15 ? 'Allunga bene il fianco sinistro' : wave < -0.15 ? 'Allunga bene il fianco destro' : 'Allunga verso l\'alto';
      drawShadow(ctx, 240, 48, t);
      const hip = { x: 240, y: 148 };
      drawSegment(ctx, { x: 226, y: 152 }, { x: 214, y: FLOOR_Y - 8 }, 12.5, 7, t.shortsDark);
      drawSegment(ctx, { x: 218, y: 196 }, { x: 214, y: FLOOR_Y - 8 }, 9.5, 6.2, t.skinDark);
      drawShoe(ctx, { x: 212, y: FLOOR_Y - 8 }, 0, -1, t.shoeDark, t.sole, t.primary);
      drawSegment(ctx, { x: 254, y: 152 }, { x: 266, y: FLOOR_Y - 8 }, 12.5, 7, t.shorts);
      drawSegment(ctx, { x: 262, y: 196 }, { x: 266, y: FLOOR_Y - 8 }, 9.5, 6.2, t.skin);
      drawShoe(ctx, { x: 268, y: FLOOR_Y - 8 }, 0, 1, t.shoe, t.sole, t.primary);

      ctx.save();
      ctx.translate(hip.x, hip.y);
      ctx.rotate(bend);
      drawTorsoFront(ctx, { x: 0, y: 0 }, { x: 0, y: -64 }, 0, t);
      drawHeadFront(ctx, { x: 0, y: -88 }, 0, t);
      if (wave >= 0) {
        drawSegment(ctx, { x: -20, y: -58 }, { x: -22, y: -112 }, 8.5, 6, t.skin);
        drawSegment(ctx, { x: -22, y: -112 }, { x: 18, y: -128 }, 6.5, 5, t.skin);
        drawSegment(ctx, { x: 20, y: -58 }, { x: 24, y: -2 }, 8.5, 5.5, t.skinDark);
      } else {
        drawSegment(ctx, { x: 20, y: -58 }, { x: 22, y: -112 }, 8.5, 6, t.skin);
        drawSegment(ctx, { x: 22, y: -112 }, { x: -18, y: -128 }, 6.5, 5, t.skin);
        drawSegment(ctx, { x: -20, y: -58 }, { x: -24, y: -2 }, 8.5, 5.5, t.skinDark);
      }
      ctx.restore();
      drawFocusRing(ctx, wave >= 0 ? 216 : 264, 122, 22, t.primary);
      break;
    }

    /* -------------------- 6. OPEN BOOK (THORACIC) -------------------- */
    case 'open_book':
    case 'openbook': {
      phase = cycle > 0.55 ? 'Apri petto e braccio · Espira' : 'Richiudi mano sopra mano';
      drawShadow(ctx, 232, 118, t);
      // Side-lying pelvis & bent knees pinned forward
      const hip = { x: 246, y: FLOOR_Y - 22 };
      const shoulder = { x: 156, y: FLOOR_Y - 26 };
      const knee = { x: 298, y: FLOOR_Y - 56 };
      const ankle = { x: 320, y: FLOOR_Y - 12 };
      // Support cushion line under head
      drawTorsoSide(ctx, hip, shoulder, t, 1.05);
      drawHeadProfile(ctx, { x: 130, y: FLOOR_Y - 30 }, -Math.PI / 2, 1, t);
      drawLegSide(ctx, { x: hip.x - 4, y: hip.y }, { x: ankle.x - 6, y: ankle.y }, t, false, -1, 0.4, 1, 56, 52);
      drawSegment(ctx, hip, knee, 14, 11, t.shorts);
      drawSegment(ctx, knee, ankle, 9.5, 6.5, t.skin);
      drawShoe(ctx, ankle, 0.5, 1, t.shoe, t.sole, t.primary);

      // Fixed bottom arm reaching forward
      drawArmSide(ctx, shoulder, { x: 222, y: FLOOR_Y - 16 }, t, false, 1, 36, 34);
      // Opening top arm arcing from right to left across chest!
      const openAng = -0.1 - cycle * 2.75;
      const topHand = { x: shoulder.x + Math.cos(openAng) * 76, y: shoulder.y - 4 + Math.sin(openAng) * 68 };
      drawArmSide(ctx, { x: shoulder.x, y: shoulder.y - 8 }, topHand, t, true, 1, 40, 38);
      drawFocusRing(ctx, shoulder.x, shoulder.y - 6, 24, t.primary);
      drawArrow(ctx, 212, 162, 112, 164, t.warning);
      break;
    }

    /* -------------------- 7. THREAD THE NEEDLE -------------------- */
    case 'thread_needle': {
      phase = wave > 0.15 ? 'Apri braccio in alto · Inspira' : wave < -0.15 ? 'Infila sotto il busto · Espira' : 'Posizione a 4 zampe';
      drawShadow(ctx, 236, 98, t);
      const hip = { x: 292, y: 158 };
      const shoulder = { x: 188, y: 158 };
      const knee = { x: 292, y: FLOOR_Y - 8 };
      const backHand = { x: 188, y: FLOOR_Y - 8 };

      // Quadruped base
      drawSegment(ctx, hip, knee, 13.5, 10, t.shortsDark);
      drawSegment(ctx, knee, { x: 344, y: FLOOR_Y - 8 }, 8.5, 6, t.skinDark);
      drawShoe(ctx, { x: 348, y: FLOOR_Y - 8 }, -1.2, 1, t.shoeDark, t.sole, t.primary);
      drawArmSide(ctx, { x: shoulder.x + 6, y: shoulder.y }, backHand, t, false, 1, 44, 42);
      drawTorsoSide(ctx, hip, shoulder, t);
      drawHeadProfile(ctx, { x: 158, y: 146 }, 0.35, -1, t);
      drawSegment(ctx, hip, { x: knee.x + 4, y: knee.y }, 13.5, 10, t.shorts);

      // Threading/opening front arm
      if (wave >= 0) {
        const up = wave;
        drawArmSide(ctx, shoulder, { x: shoulder.x - up * 16, y: shoulder.y - up * 78 }, t, true, -1, 42, 40);
        drawArrow(ctx, 162, 136, 152, 82, t.warning);
      } else {
        const th = -wave;
        drawArmSide(ctx, shoulder, { x: shoulder.x + th * 72, y: shoulder.y + th * 64 }, t, true, 1, 42, 40);
        drawArrow(ctx, 206, 198, 256, 224, t.warning);
      }
      drawFocusRing(ctx, shoulder.x, shoulder.y, 20, t.primary);
      break;
    }

    /* -------------------- 8. CAT-COW -------------------- */
    case 'cat_cow':
    case 'catcow': {
      const arch = wave * 34; // + cat (rounded up), - cow (arched down)
      phase = wave > 0.1 ? 'Gatto · Curva la schiena su · Espira' : 'Mucca · Inarca dolce · Inspira';
      drawShadow(ctx, 238, 100, t);
      const hip = { x: 294, y: 156 };
      const shoulder = { x: 184, y: 156 };
      drawSegment(ctx, hip, { x: 294, y: FLOOR_Y - 8 }, 13.5, 10, t.shorts);
      drawSegment(ctx, { x: 294, y: FLOOR_Y - 8 }, { x: 344, y: FLOOR_Y - 8 }, 8.5, 6, t.skin);
      drawShoe(ctx, { x: 348, y: FLOOR_Y - 8 }, -1.2, 1, t.shoe, t.sole, t.primary);
      drawArmSide(ctx, shoulder, { x: 184, y: FLOOR_Y - 8 }, t, true, 1, 44, 42);

      // Curved spine polo torso + smooth shorts hip cap
      ctx.save();
      ctx.strokeStyle = t.shirt;
      ctx.lineWidth = 28;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(shoulder.x, shoulder.y);
      ctx.quadraticCurveTo(239, 156 - arch, hip.x, hip.y);
      ctx.stroke();
      ctx.restore();
      drawSegment(ctx, { x: hip.x - 16, y: hip.y }, { x: hip.x + 2, y: hip.y + 4 }, 14, 14, t.shorts);
      drawHeadProfile(ctx, { x: 156, y: 148 + (wave > 0 ? 18 : -16) }, wave > 0 ? 0.65 : -0.35, -1, t);
      drawFocusRing(ctx, 239, 156 - arch * 0.6, 22, t.primary);
      drawArrow(ctx, 239, wave > 0 ? 156 : 140, 239, wave > 0 ? 102 : 196, t.warning);
      break;
    }

    /* -------------------- 9. PELVIC TILT (GOLF ADDRESS) -------------------- */
    case 'pelvic_tilt':
    case 'pelvic': {
      const tilt = wave * 0.28;
      phase = wave > 0.1 ? 'Retroversione · Appiattisci lombari' : 'Antiversione leggera · Trova neutro';
      drawShadow(ctx, 240, 48, t);
      drawDashed(ctx, 214, 154, 276, 62, t.warning, 1.8);
      const ankle = { x: 234, y: FLOOR_Y - 8 };
      const hip = { x: 224, y: 146 };
      const shoulder = { x: 258, y: 92 };
      drawLegSide(ctx, { x: hip.x - 4, y: hip.y }, { x: ankle.x - 8, y: ankle.y }, t, false, -1, 0, 1);
      drawTorsoSide(ctx, hip, shoulder, t);
      drawHeadProfile(ctx, { x: 268, y: 70 }, 0.48, 1, t);
      drawLegSide(ctx, hip, ankle, t, true, -1, 0, 1);
      drawArmSide(ctx, shoulder, { x: 274, y: 146 }, t, true, 1, 36, 32);

      // Clear tilting pelvis indicator bar
      ctx.save();
      ctx.translate(hip.x, hip.y);
      ctx.rotate(tilt);
      drawSegment(ctx, { x: -24, y: 0 }, { x: 24, y: 0 }, 5, 5, t.warning);
      ctx.restore();
      drawFocusRing(ctx, hip.x, hip.y, 24, t.warning);
      break;
    }

    /* -------------------- 10. 90/90 HIP SWITCHES -------------------- */
    case 'hip_9090':
    case 'hip90': {
      const sh = wave * 42;
      phase = wave > 0.1 ? 'Ruota ginocchia a destra (90/90)' : 'Ruota ginocchia a sinistra (90/90)';
      drawShadow(ctx, 240, 82, t);
      const hip = { x: 240, y: 186 };
      const shoulder = { x: 240, y: 122 };
      drawTorsoFront(ctx, hip, shoulder, 0, t);
      drawHeadFront(ctx, { x: 240, y: 94 }, wave * 0.1, t);
      // Hands lightly supporting behind
      drawSegment(ctx, { x: 218, y: 128 }, { x: 196, y: FLOOR_Y - 12 }, 7.5, 5.5, t.skinDark);
      drawSegment(ctx, { x: 262, y: 128 }, { x: 284, y: FLOOR_Y - 12 }, 7.5, 5.5, t.skinDark);
      // Switching 90/90 knees
      const lk = { x: 190 + sh * 0.85, y: 182 - Math.abs(wave) * 12 };
      const rk = { x: 290 + sh * 0.85, y: 182 - Math.abs(wave) * 12 };
      const lf = { x: 156 + sh * 1.15, y: FLOOR_Y - 10 };
      const rf = { x: 324 + sh * 1.15, y: FLOOR_Y - 10 };
      drawSegment(ctx, { x: hip.x - 14, y: hip.y }, lk, 13, 10, t.shorts);
      drawSegment(ctx, lk, lf, 9.5, 6.2, t.skin);
      drawShoe(ctx, lf, 0, -1, t.shoe, t.sole, t.primary);
      drawSegment(ctx, { x: hip.x + 14, y: hip.y }, rk, 13, 10, t.shorts);
      drawSegment(ctx, rk, rf, 9.5, 6.2, t.skin);
      drawShoe(ctx, rf, 0, 1, t.shoe, t.sole, t.primary);
      drawFocusRing(ctx, hip.x, hip.y, 24, t.primary);
      break;
    }

    /* -------------------- 11. FIGURE FOUR -------------------- */
    case 'figure_four': {
      const pull = cycle * 22;
      phase = cycle > 0.5 ? 'Avvicina coscia al petto · Glutei' : 'Rilassa e respira';
      drawShadow(ctx, 240, 118, t);
      const head = { x: 124, y: FLOOR_Y - 22 };
      const shoulder = { x: 154, y: FLOOR_Y - 18 };
      const hip = { x: 244, y: FLOOR_Y - 18 };
      drawHeadProfile(ctx, head, -Math.PI / 2, 1, t);
      drawTorsoSide(ctx, hip, shoulder, t);
      // Pulled supporting leg
      const sKnee = { x: 280 - pull, y: 170 - pull * 0.45 };
      const sAnkle = { x: 328 - pull, y: 192 - pull * 0.35 };
      drawSegment(ctx, hip, sKnee, 13.5, 10, t.shortsDark);
      drawSegment(ctx, sKnee, sAnkle, 9.5, 6.2, t.skinDark);
      drawShoe(ctx, sAnkle, 0.3, 1, t.shoeDark, t.sole, t.primary);
      // Crossed ankle figure-4 leg on top!
      const cKnee = { x: 256 - pull * 0.6, y: 194 - pull * 0.35 };
      const cAnkle = { x: sKnee.x - 4, y: sKnee.y + 8 };
      drawSegment(ctx, hip, cKnee, 14, 10.5, t.shorts);
      drawSegment(ctx, cKnee, cAnkle, 9.5, 6.2, t.skin);
      // Arms hugging behind thigh
      drawArmSide(ctx, shoulder, { x: sKnee.x - 10, y: sKnee.y + 22 }, t, true, 1, 46, 44);
      drawFocusRing(ctx, hip.x + 8, hip.y - 10, 22, t.primary);
      break;
    }

    /* -------------------- 12. DEAD BUG -------------------- */
    case 'dead_bug':
    case 'deadbug': {
      const ext = Math.max(0, wave);
      phase = ext > 0.2 ? 'Stendi opposti · Schiena incollata!' : 'Rientra ginocchia a 90°';
      drawShadow(ctx, 240, 122, t);
      const head = { x: 132, y: FLOOR_Y - 22 };
      const shoulder = { x: 164, y: FLOOR_Y - 18 };
      const hip = { x: 254, y: FLOOR_Y - 18 };
      drawHeadProfile(ctx, head, -Math.PI / 2, 1, t);
      drawTorsoSide(ctx, hip, shoulder, t);
      // Fixed bent leg + straight arm
      drawSegment(ctx, hip, { x: 254, y: 176 }, 13, 10, t.shortsDark);
      drawSegment(ctx, { x: 254, y: 176 }, { x: 298, y: 176 }, 9, 6, t.skinDark);
      drawArmSide(ctx, shoulder, { x: 164, y: 164 }, t, false, -1, 38, 36);
      // Extending opposite arm & leg
      const hand = { x: lerp(164, 96, ext), y: lerp(164, 218, ext) };
      const knee = { x: lerp(254, 306, ext), y: lerp(176, 206, ext) };
      const ankle = { x: lerp(298, 356, ext), y: lerp(176, 220, ext) };
      drawSegment(ctx, hip, knee, 13.5, 10, t.shorts);
      drawSegment(ctx, knee, ankle, 9.5, 6.2, t.skin);
      drawShoe(ctx, ankle, 0.2, 1, t.shoe, t.sole, t.primary);
      drawArmSide(ctx, shoulder, hand, t, true, 1, 38, 36);
      drawFocusRing(ctx, 208, FLOOR_Y - 18, 20, t.primary);
      break;
    }

    /* -------------------- 13. BIRD-DOG -------------------- */
    case 'bird_dog':
    case 'birddog': {
      const ext = clamp((wave + 1) / 2, 0, 1);
      phase = ext > 0.6 ? 'Allunga in linea retta · 1s pausa!' : 'Rientra senza ruotare bacino';
      drawShadow(ctx, 240, 106, t);
      const hip = { x: 292, y: 158 };
      const shoulder = { x: 188, y: 158 };
      drawSegment(ctx, hip, { x: 292, y: FLOOR_Y - 8 }, 13, 10, t.shortsDark);
      drawSegment(ctx, { x: 292, y: FLOOR_Y - 8 }, { x: 344, y: FLOOR_Y - 8 }, 8.5, 6, t.skinDark);
      drawArmSide(ctx, { x: shoulder.x + 6, y: shoulder.y }, { x: 192, y: FLOOR_Y - 8 }, t, false, 1, 44, 42);
      drawTorsoSide(ctx, hip, shoulder, t);
      drawHeadProfile(ctx, { x: 160, y: 146 }, 0.3, -1, t);
      // Extending leg & opposite arm straight out
      const fAnkle = { x: lerp(296, 394, ext), y: lerp(FLOOR_Y - 12, 158, ext) };
      drawLegSide(ctx, hip, fAnkle, t, true, 1, ext > 0.5 ? -0.2 : -1.2, 1, 54, 50);
      const fHand = { x: lerp(188, 106, ext), y: lerp(FLOOR_Y - 10, 152, ext) };
      drawArmSide(ctx, shoulder, fHand, t, true, -1, 42, 40);
      drawDashed(ctx, 98, 156, 404, 156, t.warning, 1.4);
      break;
    }

    /* -------------------- 14. SIDE PLANK -------------------- */
    case 'side_plank': {
      const b = wave * 3;
      phase = 'Fianchi alti · Corpo perfettamente dritto!';
      drawShadow(ctx, 240, 128, t);
      const shoulder = { x: 154, y: 170 + b };
      const hip = { x: 248, y: 192 + b };
      const ankle = { x: 356, y: FLOOR_Y - 10 };
      drawSegment(ctx, { x: shoulder.x, y: shoulder.y + 6 }, { x: 154, y: FLOOR_Y - 10 }, 9.5, 7, t.skin);
      drawSegment(ctx, { x: 154, y: FLOOR_Y - 10 }, { x: 186, y: FLOOR_Y - 10 }, 7, 5, t.skin);
      drawLegSide(ctx, hip, ankle, t, true, 1, 0.2, 1, 56, 54);
      drawTorsoSide(ctx, hip, shoulder, t);
      drawHeadFront(ctx, { x: 132, y: 158 + b }, 0.2, t);
      drawArmSide(ctx, shoulder, { x: 154, y: 98 + b }, t, true, 1, 36, 36);
      drawFocusRing(ctx, hip.x, hip.y, 24, t.warning);
      drawArrow(ctx, hip.x, hip.y + 30, hip.x, hip.y - 6, t.warning);
      break;
    }

    /* -------------------- 15. PUSHUP -------------------- */
    case 'pushup': {
      const drop = cycle * 38;
      phase = cycle > 0.5 ? 'Scendi lento · Gomiti a 45°' : 'Spingi su con forza!';
      drawShadow(ctx, 240, 126, t);
      const ankle = { x: 358, y: FLOOR_Y - 10 };
      const hip = { x: 254, y: 190 + drop * 0.55 };
      const shoulder = { x: 158, y: 152 + drop };
      const hand = { x: 162, y: FLOOR_Y - 10 };
      drawLegSide(ctx, hip, ankle, t, true, 1, 1.1, 1, 56, 54);
      drawTorsoSide(ctx, hip, shoulder, t);
      drawHeadProfile(ctx, { x: 130, y: 142 + drop }, 0.45, -1, t);
      drawArmSide(ctx, shoulder, hand, t, true, -1, 46, 44);
      drawArrow(ctx, 110, cycle > 0.5 ? 142 : 196, 110, cycle > 0.5 ? 196 : 142, t.warning);
      break;
    }

    /* -------------------- 16. SHOULDER TAPS -------------------- */
    case 'shoulder_taps': {
      const tap = wave > 0.25 ? 1 : wave < -0.25 ? -1 : 0;
      phase = tap === 0 ? 'Plank fermo · Core attivo!' : 'Tocca spalla opposta senza oscillare';
      drawShadow(ctx, 240, 126, t);
      const ankle = { x: 358, y: FLOOR_Y - 10 };
      const hip = { x: 254, y: 186 };
      const shoulder = { x: 158, y: 152 };
      drawLegSide(ctx, hip, ankle, t, true, 1, 1.1, 1, 56, 54);
      drawArmSide(ctx, { x: shoulder.x + 8, y: shoulder.y + 4 }, { x: 164, y: FLOOR_Y - 10 }, t, false, -1, 46, 44);
      drawTorsoSide(ctx, hip, shoulder, t);
      drawHeadProfile(ctx, { x: 130, y: 142 }, 0.45, -1, t);
      drawArmSide(ctx, shoulder, tap !== 0 ? { x: shoulder.x + 4, y: shoulder.y - 2 } : { x: 156, y: FLOOR_Y - 10 }, t, true, -1, 46, 44);
      drawFocusRing(ctx, hip.x, hip.y, 20, t.primary);
      break;
    }

    /* -------------------- 17. RUSSIAN TWIST -------------------- */
    case 'russian_twist': {
      const r = wave * 28;
      phase = wave > 0.1 ? 'Ruota il petto a destra' : 'Ruota il petto a sinistra';
      drawShadow(ctx, 232, 82, t);
      const hip = { x: 224, y: FLOOR_Y - 18 };
      const shoulder = { x: 182, y: 154 };
      const knee = { x: 278, y: 184 };
      const ankle = { x: 316, y: FLOOR_Y - 12 };
      drawTorsoSide(ctx, hip, shoulder, t);
      drawHeadProfile(ctx, { x: 170, y: 128 }, 0.35, 1, t);
      drawSegment(ctx, hip, knee, 14, 10.5, t.shorts);
      drawSegment(ctx, knee, ankle, 9.5, 6.2, t.skin);
      drawShoe(ctx, ankle, 0.2, 1, t.shoe, t.sole, t.primary);
      drawArmSide(ctx, shoulder, { x: 226 + r * 0.7, y: 182 + r * 0.25 }, t, true, 1, 38, 36, true);
      drawFocusRing(ctx, 206, 186, 22, t.primary);
      break;
    }

    /* -------------------- 18. BICYCLE CRUNCH -------------------- */
    case 'bicycle_crunch':
    case 'crunch': {
      const sw = wave;
      phase = sw > 0 ? 'Gomito al ginocchio opposto!' : 'Cambia lato con controllo';
      drawShadow(ctx, 236, 120, t);
      const hip = { x: 242, y: FLOOR_Y - 18 };
      const lift = Math.abs(sw) * 28;
      const shoulder = { x: 162 + lift * 0.55, y: FLOOR_Y - 22 - lift };
      drawTorsoSide(ctx, hip, shoulder, t);
      drawHeadProfile(ctx, { x: shoulder.x - 16, y: shoulder.y - 18 }, -0.8, 1, t);
      // Alternating legs
      const fKnee = { x: sw > 0 ? 276 : 312, y: sw > 0 ? 176 : 206 };
      const fAnkle = { x: sw > 0 ? 314 : 362, y: sw > 0 ? 178 : 216 };
      const bKnee = { x: sw > 0 ? 312 : 276, y: sw > 0 ? 206 : 176 };
      const bAnkle = { x: sw > 0 ? 362 : 314, y: sw > 0 ? 216 : 178 };
      drawSegment(ctx, hip, bKnee, 13, 10, t.shortsDark);
      drawSegment(ctx, bKnee, bAnkle, 9, 6, t.skinDark);
      drawSegment(ctx, hip, fKnee, 14, 10.5, t.shorts);
      drawSegment(ctx, fKnee, fAnkle, 9.5, 6.2, t.skin);
      drawShoe(ctx, fAnkle, 0.25, 1, t.shoe, t.sole, t.primary);
      // Elbow reaching
      drawArmSide(ctx, shoulder, { x: shoulder.x + 12, y: shoulder.y - 14 }, t, true, 1, 28, 26);
      drawFocusRing(ctx, 214, 198, 22, t.primary);
      break;
    }

    /* -------------------- 19. SINGLE-LEG HINGE (RDL) -------------------- */
    case 'single_leg_hinge':
    case 'hinge': {
      const a = cycle * 1.15;
      phase = cycle > 0.5 ? 'Inclina in avanti · Schiena piatta!' : 'Risali spingendo il gluteo!';
      drawShadow(ctx, 240, 42, t);
      drawDashed(ctx, 136, 144, 344, 144, t.border, 1.5);
      const ankle = { x: 240, y: FLOOR_Y - 8 };
      const hip = { x: 236 - cycle * 12, y: 144 };
      const shoulder = { x: hip.x + Math.sin(a) * 68, y: hip.y - Math.cos(a) * 68 };
      const head = { x: shoulder.x + Math.sin(a) * 24, y: shoulder.y - Math.cos(a) * 24 };
      const backFoot = { x: hip.x - Math.sin(a) * 102, y: hip.y + Math.cos(a) * 96 };
      drawLegSide(ctx, hip, backFoot, t, false, -1, 0.3, 1, 56, 54);
      drawLegSide(ctx, hip, ankle, t, true, -1, 0, 1, 56, 54);
      drawTorsoSide(ctx, hip, shoulder, t);
      drawHeadProfile(ctx, head, a * 0.85, 1, t);
      drawArmSide(ctx, shoulder, { x: shoulder.x + 4, y: shoulder.y + 62 }, t, true, 1, 38, 36);
      drawFocusRing(ctx, hip.x, hip.y, 20, t.primary);
      break;
    }

    /* -------------------- 20. STORK TURN -------------------- */
    case 'stork_turn': {
      const turn = wave * 28;
      phase = wave > 0.1 ? 'Ruota il bacino · Petto fermo!' : 'Equilibrio su una gamba!';
      drawShadow(ctx, 236, 36, t);
      const hip = { x: 240, y: 144 };
      const shoulder = { x: 240, y: 84 };
      // Standing leg
      drawSegment(ctx, { x: hip.x - 10, y: hip.y }, { x: 230, y: FLOOR_Y - 8 }, 13, 7, t.shorts);
      drawSegment(ctx, { x: 230, y: 196 }, { x: 230, y: FLOOR_Y - 8 }, 9.5, 6.2, t.skin);
      drawShoe(ctx, { x: 230, y: FLOOR_Y - 8 }, 0, 1, t.shoe, t.sole, t.primary);
      // Hooked rotating leg
      const rk = { x: 256 + turn, y: 174 };
      drawSegment(ctx, { x: hip.x + 12, y: hip.y }, rk, 13, 9.5, t.shortsDark);
      drawSegment(ctx, rk, { x: 234, y: 196 }, 9, 6, t.skinDark);
      drawTorsoFront(ctx, hip, shoulder, 0, t);
      drawHeadFront(ctx, { x: 240, y: 58 }, 0, t);
      drawSegment(ctx, { x: 218, y: 92 }, { x: 196, y: 118 }, 8.5, 6, t.skin);
      drawSegment(ctx, { x: 262, y: 92 }, { x: 284, y: 118 }, 8.5, 6, t.skin);
      drawFocusRing(ctx, 240, 146, 24, t.warning);
      break;
    }

    /* -------------------- 21. LUNGE + TWIST -------------------- */
    case 'lunge_twist':
    case 'lunge': {
      const drop = cycle * 30;
      phase = cycle > 0.5 ? 'Scendi in affondo e ruota il busto' : 'Spingi forte dal tallone avanti';
      drawShadow(ctx, 240, 82, t);
      const hip = { x: 236, y: 148 + drop };
      const shoulder = { x: 236, y: 86 + drop };
      drawLegSide(ctx, { x: hip.x - 6, y: hip.y }, { x: 162, y: FLOOR_Y - 8 }, t, false, -1, 0.9, 1, 56, 54);
      drawTorsoSide(ctx, hip, shoulder, t);
      drawHeadProfile(ctx, { x: 236, y: 62 + drop }, 0, 1, t);
      drawLegSide(ctx, hip, { x: 300, y: FLOOR_Y - 8 }, t, true, -1, 0, 1, 56, 54);
      const sp = 38 * Math.cos(wave * 0.8);
      drawArmSide(ctx, shoulder, { x: shoulder.x + sp, y: shoulder.y + 18 - wave * 6 }, t, true, 1, 34, 32);
      drawFocusRing(ctx, shoulder.x, shoulder.y + 10, 20, t.primary);
      break;
    }

    /* -------------------- 22. SPLIT DRIVE (KNEE UP) -------------------- */
    case 'split_drive': {
      const dr = cycle;
      phase = dr > 0.55 ? 'Spinta esplosiva ginocchio su!' : 'Carica affondo indietro';
      drawShadow(ctx, 240, 62, t);
      const hip = { x: 240, y: 166 - dr * 24 };
      const shoulder = { x: 240 + (1 - dr) * 10, y: hip.y - 62 };
      const fAnkle = { x: 248, y: FLOOR_Y - 8 };
      const bKnee = { x: lerp(194, 290, dr), y: lerp(218, 128, dr) };
      const bAnkle = { x: lerp(156, 282, dr), y: lerp(FLOOR_Y - 8, 178, dr) };
      drawSegment(ctx, hip, bKnee, 13, 10, t.shortsDark);
      drawSegment(ctx, bKnee, bAnkle, 9.5, 6.2, t.skinDark);
      drawShoe(ctx, bAnkle, 0.25, 1, t.shoeDark, t.sole, t.primary);
      drawLegSide(ctx, hip, fAnkle, t, true, -1, 0, 1, 56, 54);
      drawTorsoSide(ctx, hip, shoulder, t);
      drawHeadProfile(ctx, { x: shoulder.x + 6, y: shoulder.y - 24 }, 0, 1, t);
      drawArmSide(ctx, shoulder, { x: shoulder.x + 28, y: shoulder.y + (dr > 0.5 ? -8 : 34) }, t, true, 1, 36, 34);
      if (dr > 0.45) drawArrow(ctx, 326, 198, 326, 114, t.warning, 2.8);
      break;
    }

    /* -------------------- 23. SKATER HOPS -------------------- */
    case 'skater_hops': {
      const xShift = wave * 74;
      const hop = Math.abs(Math.cos(tSec * 1.9)) * 22;
      const dir = wave >= 0 ? 1 : -1;
      phase = wave > 0.15 ? 'Salta e stabilizza a destra!' : 'Salta e stabilizza a sinistra!';
      const px = 240 + xShift;
      drawShadow(ctx, px, 42 - hop * 0.4, t, 1 - hop / 80);
      const ankle = { x: px, y: FLOOR_Y - 8 - hop };
      const hip = { x: px - dir * 10, y: 148 - hop };
      const shoulder = { x: px + dir * 10, y: 92 - hop };
      drawSegment(ctx, hip, { x: px - dir * 48, y: 198 - hop }, 12, 8.5, t.shortsDark);
      drawLegSide(ctx, hip, ankle, t, true, -1, 0, dir, 56, 54);
      drawTorsoFront(ctx, hip, shoulder, -dir * 0.35, t);
      drawHeadFront(ctx, { x: shoulder.x, y: shoulder.y - 24 }, dir * 0.3, t);
      drawSegment(ctx, { x: shoulder.x - 16, y: shoulder.y + 6 }, { x: shoulder.x - 42, y: shoulder.y + 38 }, 8.5, 5.5, t.skin);
      drawSegment(ctx, { x: shoulder.x + 16, y: shoulder.y + 6 }, { x: shoulder.x + 42, y: shoulder.y + 38 }, 8.5, 5.5, t.skin);
      drawArrow(ctx, 240 - dir * 48, 178, 240 + dir * 48, 178, t.warning);
      break;
    }

    /* -------------------- 24. GLUTE BRIDGE -------------------- */
    case 'bridge':
    case 'glute_bridge_single': {
      const lift = cycle * 42;
      phase = cycle > 0.5 ? 'Spingi il bacino in alto · Glutei!' : 'Scendi piano vertebra dopo vertebra';
      drawShadow(ctx, 240, 120, t);
      const head = { x: 118, y: FLOOR_Y - 22 };
      const shoulder = { x: 150, y: FLOOR_Y - 18 };
      const hip = { x: 244, y: FLOOR_Y - 18 - lift };
      const ankle = { x: 326, y: FLOOR_Y - 8 };
      drawHeadProfile(ctx, head, -Math.PI / 2, 1, t);
      drawTorsoSide(ctx, hip, shoulder, t);
      drawLegSide(ctx, hip, ankle, t, true, -1, 0, 1, 56, 54);
      drawArmSide(ctx, shoulder, { x: 236, y: FLOOR_Y - 10 }, t, true, 1, 44, 42);
      drawFocusRing(ctx, hip.x, hip.y, 24, t.primary);
      drawArrow(ctx, hip.x, hip.y - 26, hip.x, hip.y - 62, t.warning);
      break;
    }

    /* -------------------- 25. CALF RAISE -------------------- */
    case 'calf_raise':
    case 'bob_stand': {
      const lift = cycle * 16;
      phase = cycle > 0.5 ? 'Sali sulle punte con controllo' : 'Scendi lentamente';
      drawShadow(ctx, 240, 42, t);
      const hip = { x: 240, y: 146 - lift };
      const shoulder = { x: 240, y: 84 - lift };
      drawSegment(ctx, { x: hip.x - 12, y: hip.y }, { x: 226, y: FLOOR_Y - 10 - lift * 0.7 }, 13, 8, t.shortsDark);
      drawSegment(ctx, { x: 226, y: 196 - lift }, { x: 226, y: FLOOR_Y - 10 - lift * 0.7 }, 9.5, 6.2, t.skinDark);
      drawShoe(ctx, { x: 226, y: FLOOR_Y - 8 }, 0, -1, t.shoeDark, t.sole, t.primary);
      drawSegment(ctx, { x: hip.x + 12, y: hip.y }, { x: 254, y: FLOOR_Y - 10 - lift * 0.7 }, 13, 8, t.shorts);
      drawSegment(ctx, { x: 254, y: 196 - lift }, { x: 254, y: FLOOR_Y - 10 - lift * 0.7 }, 9.5, 6.2, t.skin);
      drawShoe(ctx, { x: 254, y: FLOOR_Y - 8 }, 0, 1, t.shoe, t.sole, t.primary);
      drawTorsoFront(ctx, hip, shoulder, 0, t);
      drawHeadFront(ctx, { x: 240, y: 58 - lift }, 0, t);
      drawSegment(ctx, { x: 218, y: 92 - lift }, { x: 204, y: 148 - lift }, 8.5, 5.5, t.skin);
      drawSegment(ctx, { x: 262, y: 92 - lift }, { x: 276, y: 148 - lift }, 8.5, 5.5, t.skin);
      drawFocusRing(ctx, 240, FLOOR_Y - 30, 24, t.primary);
      drawArrow(ctx, 304, cycle > 0.5 ? 196 : 136, 304, cycle > 0.5 ? 136 : 196, t.warning);
      break;
    }

    /* -------------------- 26. WALL ANGELS -------------------- */
    case 'wall_angels':
    case 'wallangel': {
      const sl = cycle * 38;
      phase = cycle > 0.5 ? 'Sali a "Y" · Espira' : 'Scendi a "W" · Scapole chiuse';
      drawDashed(ctx, 180, 24, 180, FLOOR_Y, t.border, 2);
      drawDashed(ctx, 300, 24, 300, FLOOR_Y, t.border, 2);
      drawShadow(ctx, 240, 44, t);
      const hip = { x: 240, y: 148 };
      const shoulder = { x: 240, y: 88 };
      drawSegment(ctx, { x: 226, y: 150 }, { x: 222, y: FLOOR_Y - 8 }, 13, 7, t.shortsDark);
      drawSegment(ctx, { x: 224, y: 196 }, { x: 222, y: FLOOR_Y - 8 }, 9.5, 6.2, t.skinDark);
      drawShoe(ctx, { x: 220, y: FLOOR_Y - 8 }, 0, -1, t.shoeDark, t.sole, t.primary);
      drawSegment(ctx, { x: 254, y: 150 }, { x: 258, y: FLOOR_Y - 8 }, 13, 7, t.shorts);
      drawSegment(ctx, { x: 256, y: 196 }, { x: 258, y: FLOOR_Y - 8 }, 9.5, 6.2, t.skin);
      drawShoe(ctx, { x: 260, y: FLOOR_Y - 8 }, 0, 1, t.shoe, t.sole, t.primary);
      drawTorsoFront(ctx, hip, shoulder, 0, t);
      drawHeadFront(ctx, { x: 240, y: 62 }, 0, t);
      // W -> Y sliding arms
      const elL = { x: 194, y: 98 - sl * 0.45 };
      const hL = { x: 190 + cycle * 10, y: 62 - sl };
      const elR = { x: 286, y: 98 - sl * 0.45 };
      const hR = { x: 290 - cycle * 10, y: 62 - sl };
      drawSegment(ctx, { x: 218, y: 92 }, elL, 9, 7, t.shirt);
      drawSegment(ctx, elL, hL, 7, 5, t.skin);
      drawHand(ctx, hL, -Math.PI / 2, t.skin);
      drawSegment(ctx, { x: 262, y: 92 }, elR, 9, 7, t.shirt);
      drawSegment(ctx, elR, hR, 7, 5, t.skin);
      drawHand(ctx, hR, -Math.PI / 2, t.skin);
      break;
    }

    /* -------------------- 27. WRIST MOBILITY -------------------- */
    case 'wrist_mobility':
    case 'wrist': {
      const ang = tSec * 3.0;
      phase = 'Rotazioni ampie e lente dei polsi';
      const cx = 240, cy = 148;
      drawFocusRing(ctx, cx, cy, 56, t.primary);
      drawSegment(ctx, { x: 96, y: 158 }, { x: cx - 22, y: cy }, 18, 12, t.skin);
      drawSegment(ctx, { x: 384, y: 158 }, { x: cx + 22, y: cy }, 18, 12, t.skinDark);
      drawSegment(ctx, { x: 74, y: 162 }, { x: 122, y: 154 }, 22, 19, t.shirt);
      drawSegment(ctx, { x: 406, y: 162 }, { x: 358, y: 154 }, 22, 19, t.shirtDark);
      const rx = Math.cos(ang) * 18;
      const ry = Math.sin(ang) * 18;
      dot(ctx, cx + rx, cy + ry, 22, t.skin);
      dot(ctx, cx - rx * 0.6, cy - ry * 0.6, 15, t.skinDark);
      drawArrow(ctx, cx + 48, cy - 28, cx + 58, cy + 16, t.warning);
      break;
    }

    /* -------------------- 28. GRIP ENDURANCE (OPEN/CLOSE) -------------------- */
    case 'grip_endurance': {
      const open = cycle;
      phase = open > 0.5 ? 'Apri tutte le dita velocemente!' : 'Stringi il pugno con controllo!';
      const cx = 240, cy = 152;
      drawFocusRing(ctx, cx, cy, 58, open > 0.5 ? t.warning : t.primary);
      drawSegment(ctx, { x: 240, y: 244 }, { x: 240, y: 178 }, 20, 15, t.skin);
      dot(ctx, cx, cy, 28, t.skin);
      for (let i = -2; i <= 2; i++) {
        const a = -Math.PI / 2 + i * (0.25 + open * 0.14);
        const len = 24 + open * 38;
        drawSegment(ctx, { x: cx + Math.cos(a) * 16, y: cy + Math.sin(a) * 16 }, { x: cx + Math.cos(a) * len, y: cy + Math.sin(a) * len }, 7.5, 5.5, open > 0.5 ? t.skin : t.skinDark);
      }
      break;
    }

    /* -------------------- 29. SUPERMAN Y-T-W -------------------- */
    case 'superman_ytw':
    case 'superman': {
      const idx = Math.floor(tSec * 0.6) % 3;
      const labels = ['Posizione "Y" · Scapole alte', 'Posizione "T" · Apri lateralmente', 'Posizione "W" · Stringi scapole'];
      phase = labels[idx];
      drawShadow(ctx, 240, 124, t);
      const lift = cycle * 16;
      const hip = { x: 266, y: FLOOR_Y - 18 };
      const shoulder = { x: 168, y: FLOOR_Y - 22 - lift * 0.5 };
      drawTorsoSide(ctx, hip, shoulder, t);
      drawHeadProfile(ctx, { x: 144, y: FLOOR_Y - 30 - lift * 0.5 }, -1.25, 1, t);
      drawLegSide(ctx, hip, { x: 358, y: FLOOR_Y - 18 - lift }, t, true, 1, 0.2, 1, 52, 48);
      const wx = idx === 0 ? 104 : idx === 1 ? 144 : 162;
      const wy = idx === 0 ? 176 - lift : idx === 1 ? 196 - lift : 206 - lift;
      drawArmSide(ctx, shoulder, { x: wx, y: wy }, t, true, -1, 38, 36);
      drawFocusRing(ctx, shoulder.x + 8, shoulder.y, 22, t.primary);
      break;
    }

    /* -------------------- 30. SCORPION STRETCH -------------------- */
    case 'scorpion_stretch': {
      phase = wave > 0.1 ? 'Apri anca destra oltre il corpo' : 'Apri anca sinistra oltre il corpo';
      drawShadow(ctx, 240, 122, t);
      const shoulder = { x: 158, y: FLOOR_Y - 18 };
      const hip = { x: 258, y: FLOOR_Y - 18 };
      drawTorsoSide(ctx, hip, shoulder, t);
      drawHeadProfile(ctx, { x: 132, y: FLOOR_Y - 24 }, -Math.PI / 2, 1, t);
      drawSegment(ctx, shoulder, { x: 156, y: 190 }, 7.5, 5.5, t.skinDark);
      const lift = Math.abs(wave) * 68;
      const knee = { x: 312 - Math.abs(wave) * 28, y: FLOOR_Y - 18 - lift };
      const ankle = { x: 312 - wave * 42, y: FLOOR_Y - 12 - lift * 0.45 };
      drawSegment(ctx, hip, knee, 13.5, 10, t.shorts);
      drawSegment(ctx, knee, ankle, 9.5, 6.2, t.skin);
      drawShoe(ctx, ankle, 0.5, 1, t.shoe, t.sole, t.primary);
      drawFocusRing(ctx, hip.x, hip.y - 12, 24, t.primary);
      break;
    }

    /* -------------------- 31. NECK ROTATION -------------------- */
    case 'neck_rotation': {
      const look = wave;
      phase = look > 0.2 ? 'Ruota il capo a destra · Spalle ferme' : look < -0.2 ? 'Ruota il capo a sinistra · Spalle ferme' : 'Sguardo dritto avanti';
      drawShadow(ctx, 240, 44, t);
      const hip = { x: 240, y: 204 };
      const shoulder = { x: 240, y: 136 };
      drawTorsoFront(ctx, hip, shoulder, 0, t);
      drawSegment(ctx, { x: 214, y: 142 }, { x: 198, y: 208 }, 9, 6, t.skin);
      drawSegment(ctx, { x: 266, y: 142 }, { x: 282, y: 208 }, 9, 6, t.skin);
      // Close-up larger head to clearly read gaze turn!
      ctx.save();
      ctx.translate(240, 92);
      ctx.scale(1.38, 1.38);
      drawHeadFront(ctx, { x: 0, y: 0 }, look, t);
      ctx.restore();
      drawFocusRing(ctx, 240, 92, 34, t.primary);
      drawArrow(ctx, look > 0 ? 286 : 194, 92, look > 0 ? 316 : 164, 92, t.warning);
      break;
    }

    /* -------------------- 32. SPINAL TWIST -------------------- */
    case 'spinal_twist':
    case 'twist_floor': {
      phase = wave > 0.1 ? 'Ginocchia a destra · Spalle a terra' : 'Ginocchia a sinistra · Respira';
      drawShadow(ctx, 240, 122, t);
      const shoulder = { x: 152, y: FLOOR_Y - 18 };
      const hip = { x: 248, y: FLOOR_Y - 18 };
      drawHeadProfile(ctx, { x: 122, y: FLOOR_Y - 22 }, -Math.PI / 2, 1, t);
      drawTorsoSide(ctx, hip, shoulder, t);
      drawSegment(ctx, shoulder, { x: 146, y: 192 }, 7.5, 5.5, t.skinDark);
      const drop = wave * 24;
      const knee = { x: 290, y: 186 + Math.abs(drop) * 0.45 };
      const ankle = { x: 334, y: 214 + drop * 0.4 };
      drawSegment(ctx, hip, knee, 14, 10.5, t.shorts);
      drawSegment(ctx, knee, ankle, 9.5, 6.2, t.skin);
      drawShoe(ctx, ankle, 0.2, 1, t.shoe, t.sole, t.primary);
      drawFocusRing(ctx, hip.x, hip.y - 10, 24, t.primary);
      break;
    }

    /* -------------------- 33. CHILD'S POSE -------------------- */
    case 'child_pose':
    case 'childpose': {
      const b = wave * 6;
      phase = wave > 0 ? 'Inspira profondo nella schiena' : 'Rilassa petto e spalle';
      drawShadow(ctx, 240, 118, t);
      const hip = { x: 312, y: FLOOR_Y - 24 };
      const shoulder = { x: 212, y: FLOOR_Y - 26 - b };
      drawSegment(ctx, hip, { x: 282, y: FLOOR_Y - 10 }, 15, 11, t.shorts);
      drawSegment(ctx, { x: 282, y: FLOOR_Y - 10 }, { x: 344, y: FLOOR_Y - 10 }, 9, 6, t.skin);
      drawTorsoSide(ctx, hip, shoulder, t, 1.05);
      drawHeadProfile(ctx, { x: 188, y: FLOOR_Y - 18 - b * 0.4 }, -Math.PI * 0.52, -1, t);
      drawArmSide(ctx, shoulder, { x: 112, y: FLOOR_Y - 10 }, t, true, -1, 52, 50);
      drawFocusRing(ctx, 258, FLOOR_Y - 36, 26, t.primary);
      break;
    }

    /* -------------------- 34. BREATHING 4-6 -------------------- */
    case 'breathing':
    case 'breathe': {
      const insp = Math.sin(tSec * 1.15) > 0;
      const r = 34 + cycle * 48;
      phase = insp ? 'Inspira lento dal naso (4s)' : 'Espira morbido dalla bocca (6s)';
      ctx.save();
      ctx.fillStyle = insp ? t.primary : t.success;
      ctx.globalAlpha = 0.14;
      ctx.beginPath(); ctx.arc(240, 146, r + 18, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.25;
      ctx.beginPath(); ctx.arc(240, 146, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = insp ? t.primary : t.success;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(240, 146, r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = t.fg;
      ctx.font = '600 18px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(insp ? 'INSPIRA' : 'ESPIRA', 240, 152);
      break;
    }

    /* -------------------- 35. HIP CIRCLES -------------------- */
    case 'hip_circles': {
      const a = tSec * 2.4;
      phase = 'Disegna un cerchio ampio con il ginocchio';
      drawShadow(ctx, 236, 40, t);
      const hip = { x: 240, y: 146 };
      const shoulder = { x: 240, y: 84 };
      drawSegment(ctx, { x: hip.x - 10, y: hip.y }, { x: 230, y: FLOOR_Y - 8 }, 13, 7, t.shorts);
      drawSegment(ctx, { x: 230, y: 196 }, { x: 230, y: FLOOR_Y - 8 }, 9.5, 6.2, t.skin);
      drawShoe(ctx, { x: 230, y: FLOOR_Y - 8 }, 0, 1, t.shoe, t.sole, t.primary);
      const kx = 266 + Math.cos(a) * 24;
      const ky = 148 + Math.sin(a) * 22;
      drawFocusRing(ctx, 266, 148, 24, t.warning);
      drawSegment(ctx, { x: hip.x + 10, y: hip.y }, { x: kx, y: ky }, 13, 9.5, t.shortsDark);
      drawSegment(ctx, { x: kx, y: ky }, { x: kx + 4, y: ky + 44 }, 9, 6, t.skinDark);
      drawTorsoFront(ctx, hip, shoulder, 0, t);
      drawHeadFront(ctx, { x: 240, y: 58 }, 0, t);
      break;
    }

    /* -------------------- 36. HAMSTRING FORWARD FOLD -------------------- */
    case 'hamstring_fold':
    case 'forward_fold': {
      const f = cycle;
      phase = f > 0.55 ? 'Rilassa testa e spalle verso terra' : 'Risali lento una vertebra alla volta';
      drawShadow(ctx, 236, 44, t);
      const ankle = { x: 230, y: FLOOR_Y - 8 };
      const hip = { x: 222 - f * 6, y: 144 - f * 2 };
      const shoulder = { x: lerp(224, 278, f), y: lerp(88, 174, f) };
      const head = { x: shoulder.x + lerp(4, 12, f), y: shoulder.y + lerp(-22, 24, f) };
      const wrist = { x: shoulder.x + lerp(8, -2, f), y: shoulder.y + lerp(54, 62, f) };

      drawLegSide(ctx, { x: hip.x - 5, y: hip.y }, { x: ankle.x - 8, y: ankle.y }, t, false, -1, 0, 1, 50, 48);
      drawArmSide(ctx, { x: shoulder.x - 3, y: shoulder.y + 4 }, { x: wrist.x - 5, y: wrist.y }, t, false, 1, 34, 34);
      drawTorsoSide(ctx, hip, shoulder, t, 0.94);
      drawHeadProfile(ctx, head, lerp(0.06, Math.PI * 0.62, f), 1, t);
      drawLegSide(ctx, hip, ankle, t, true, -1, 0, 1, 50, 48);
      drawArmSide(ctx, { x: shoulder.x + 3, y: shoulder.y + 4 }, wrist, t, true, 1, 34, 34);
      drawFocusRing(ctx, 224, 176, 22, t.primary);
      drawArrow(ctx, 326, f > 0.5 ? 118 : 196, 326, f > 0.5 ? 196 : 118, t.warning);
      break;
    }

    /* -------------------- 37. STANDING QUAD STRETCH -------------------- */
    case 'quad_stretch': {
      const pull = cycle;
      phase = pull > 0.5 ? 'Tallone verso il gluteo · Bacino neutro' : 'Tieni le ginocchia vicine e respira';
      drawShadow(ctx, 238, 38, t);
      const standAnkle = { x: 242, y: FLOOR_Y - 8 };
      const hip = { x: 238, y: 146 };
      const shoulder = { x: 240, y: 92 };
      const head = { x: 243, y: 69 };

      // Standing leg (straight & steady)
      drawLegSide(ctx, hip, standAnkle, t, false, -1, 0, 1, 48, 47);
      // Forward stabilizing arm
      drawArmSide(ctx, { x: shoulder.x + 2, y: shoulder.y + 6 }, { x: shoulder.x + 34, y: shoulder.y + 24 }, t, false, 1, 32, 30);
      // Bent stretching leg pulled gently behind with knees aligned
      const knee = { x: 238, y: 192 };
      const heel = { x: 204 - pull * 12, y: 162 - pull * 12 };
      drawTorsoSide(ctx, hip, shoulder, t, 0.94);
      drawHeadProfile(ctx, head, 0.04, 1, t);
      // Front stretching thigh + shin + shoe
      drawSegment(ctx, hip, knee, 12.5, 9.5, t.shorts);
      drawSegment(ctx, knee, heel, 9, 5.8, t.skin, t.skinRim);
      drawShoe(ctx, heel, -1.9, 1, t.shoe, t.sole, t.primary);
      // Hand reaching back holding the ankle
      drawArmSide(ctx, { x: shoulder.x - 4, y: shoulder.y + 6 }, heel, t, true, 1, 40, 38);
      drawFocusRing(ctx, 234, 174, 21, t.primary);
      drawArrow(ctx, 180, 188, 194, 146, t.warning);
      break;
    }

    default: {
      // Fallback: standing athletic posture
      const lift = cycle * 12;
      drawShadow(ctx, 240, 44, t);
      const hip = { x: 240, y: 146 - lift };
      const shoulder = { x: 240, y: 86 - lift };
      drawSegment(ctx, { x: 226, y: hip.y }, { x: 222, y: FLOOR_Y - 8 }, 13, 7, t.shortsDark);
      drawSegment(ctx, { x: 254, y: hip.y }, { x: 258, y: FLOOR_Y - 8 }, 13, 7, t.shorts);
      drawTorsoFront(ctx, hip, shoulder, 0, t);
      drawHeadFront(ctx, { x: 240, y: 60 - lift }, 0, t);
      break;
    }
  }

  drawTempoBar(ctx, tempoPct, t);
  ctx.restore();
  if (labelEl) labelEl.textContent = phase;
}

function renderFrame(canvas, type, tSec, labelEl, exId) {
  if (!canvas) return;
  if (isWebGLAvailable()) {
    const ok = render3DDemo(canvas, exId || type, tSec, labelEl);
    if (ok) return;
  }
  renderCanvasDemo(canvas, type, tSec, labelEl, exId);
}

function demoTick(ts) {
  if (!demoState.lastTs) demoState.lastTs = ts;
  const dt = Math.min(0.05, Math.max(0, (ts - demoState.lastTs) / 1000));
  demoState.lastTs = ts;
  if (!demoState.paused) demoState.phaseTime += dt * demoState.speed;

  const pCanvas = document.getElementById('playerDemoCanvas');
  const dCanvas = document.getElementById('exDetailCanvas');
  const dModal = document.getElementById('exDetailModal');
  const playerActive = Boolean(demoState.isPlayerActive && demoState.isPlayerActive());
  const detailActive = Boolean(dModal && !dModal.classList.contains('hidden'));

  try {
    if (playerActive && pCanvas && !pCanvas.classList.contains('hidden')) {
      renderFrame(pCanvas, demoState.currentPlayerType, demoState.phaseTime, document.getElementById('demoPhaseBadge'), demoState.currentPlayerId);
    }
    if (detailActive && dCanvas && !dCanvas.classList.contains('hidden') && demoState.currentDetailType) {
      renderFrame(dCanvas, demoState.currentDetailType, demoState.phaseTime, null, demoState.currentDetailId);
    }
  } catch (err) {
    console.error('Demo render error:', err);
  }

  if (playerActive || detailActive) {
    demoState.rafId = requestAnimationFrame(demoTick);
  } else {
    demoState.rafId = null;
    demoState.lastTs = 0;
  }
}

export function setDemoCameraPreset(preset) {
  const pCanvas = document.getElementById('playerDemoCanvas');
  const dCanvas = document.getElementById('exDetailCanvas');
  if (pCanvas) set3DCameraPreset(pCanvas, preset);
  if (dCanvas) set3DCameraPreset(dCanvas, preset);
}

export function handleDemoResize() {
  const pCanvas = document.getElementById('playerDemoCanvas');
  const dCanvas = document.getElementById('exDetailCanvas');
  if (pCanvas) resize3DCanvas(pCanvas);
  if (dCanvas) resize3DCanvas(dCanvas);
}

export function ensureDemoLoop() {
  if (!demoState.rafId) {
    demoState.lastTs = 0;
    demoState.rafId = requestAnimationFrame(demoTick);
  }
}

export function redrawAllDemos() {
  const pCanvas = document.getElementById('playerDemoCanvas');
  if (pCanvas) refresh3DTheme(pCanvas);
  if (demoState.isPlayerActive && demoState.isPlayerActive() && pCanvas && !pCanvas.classList.contains('hidden')) {
    renderFrame(pCanvas, demoState.currentPlayerType, demoState.phaseTime, document.getElementById('demoPhaseBadge'), demoState.currentPlayerId);
  }
  const dCanvas = document.getElementById('exDetailCanvas');
  if (dCanvas) refresh3DTheme(dCanvas);
  if (dCanvas && demoState.currentDetailType) {
    renderFrame(dCanvas, demoState.currentDetailType, demoState.phaseTime, null, demoState.currentDetailId);
  }
}

// Crisp static SVG thumbnails for cards and lists
export function getExerciseSvg(type) {
  const floor = `<line x1="18" y1="120" x2="142" y2="120" stroke="var(--divider)" stroke-width="2" stroke-linecap="round"/>`;
  const s = 'stroke="var(--fg)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" fill="none"';
  const p = 'stroke="var(--primary)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" fill="none"';
  const h = (cx, cy, r = 8.5) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--primary)"/>`;

  switch (type) {
    case 'squat':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}${h(80,28)}<line x1="80" y1="39" x2="80" y2="74" ${s}/><line x1="80" y1="48" x2="108" y2="56" ${p}/><path d="M80 74 L62 96 L64 118" ${s}/><path d="M80 74 L98 96 L96 118" ${s}/></svg>`;
    case 'lunge':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}${h(76,30)}<line x1="76" y1="41" x2="76" y2="76" ${s}/><path d="M52 54 L102 50" ${p}/><path d="M76 76 L102 88 L104 118" ${s}/><path d="M76 76 L50 100 L36 118" ${s}/></svg>`;
    case 'hinge':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}<line x1="82" y1="76" x2="82" y2="118" ${s}/>${h(112,50)}<line x1="104" y1="58" x2="82" y2="76" ${s}/><line x1="82" y1="76" x2="46" y2="66" ${p}/></svg>`;
    case 'pelvic':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}<line x1="80" y1="76" x2="72" y2="117" ${s}/><line x1="80" y1="76" x2="90" y2="117" ${s}/><line x1="66" y1="76" x2="94" y2="76" ${p}/><line x1="80" y1="76" x2="92" y2="42" ${s}/>${h(96,30)}</svg>`;
    case 'openbook':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}${h(42,102,7.5)}<line x1="50" y1="106" x2="100" y2="106" ${s}/><path d="M100 106 L122 86 L130 116" ${s}/><line x1="72" y1="104" x2="100" y2="62" ${p}/></svg>`;
    case 'hip90':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}${h(80,42)}<line x1="80" y1="53" x2="80" y2="92" ${s}/><path d="M80 92 L50 96 L46 117" ${p}/><path d="M80 92 L112 96 L116 117" ${s}/></svg>`;
    case 'wallangel':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}${h(80,38)}<line x1="80" y1="49" x2="80" y2="86" ${s}/><line x1="80" y1="86" x2="68" y2="118" ${s}/><line x1="80" y1="86" x2="92" y2="118" ${s}/><path d="M80 54 L54 62 L52 38" ${p}/><path d="M80 54 L106 62 L108 38" ${p}/></svg>`;
    case 'wrist':
      return `<svg viewBox="0 0 160 135" class="ex-svg"><circle cx="80" cy="68" r="32" fill="var(--primary)" opacity="0.14"/><line x1="38" y1="68" x2="70" y2="68" ${s}/><line x1="122" y1="68" x2="90" y2="68" ${s}/>${h(80,68,12)}</svg>`;
    case 'bridge':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}${h(32,108,8)}<line x1="40" y1="112" x2="86" y2="90" ${p}/><path d="M86 90 L114 78 L128 117" ${s}/></svg>`;
    case 'pushup':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}${h(38,66,8)}<line x1="46" y1="73" x2="124" y2="112" ${p}/><line x1="54" y1="78" x2="52" y2="117" ${s}/></svg>`;
    case 'plank':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}${h(36,80,8)}<line x1="44" y1="86" x2="126" y2="110" ${p}/><path d="M54 88 L50 115 L64 115" ${s}/></svg>`;
    case 'superman':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}<line x1="26" y1="98" x2="54" y2="104" ${p}/>${h(56,94,7.5)}<path d="M58 104 Q84 114 112 104" ${s}/><line x1="112" y1="104" x2="136" y2="95" ${p}/></svg>`;
    case 'deadbug':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}${h(42,108,7.5)}<line x1="50" y1="113" x2="100" y2="113" ${s}/><line x1="60" y1="112" x2="56" y2="70" ${p}/><path d="M100 113 L100 84 L126 84" ${s}/></svg>`;
    case 'birddog':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}${h(50,74,7.5)}<line x1="58" y1="82" x2="106" y2="82" ${s}/><line x1="62" y1="82" x2="62" y2="118" ${s}/><line x1="104" y1="82" x2="104" y2="118" ${s}/><line x1="58" y1="80" x2="26" y2="72" ${p}/><line x1="106" y1="82" x2="138" y2="74" ${p}/></svg>`;
    case 'crunch':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}${h(48,86,7.5)}<line x1="56" y1="94" x2="88" y2="112" ${p}/><path d="M88 112 L112 88 L130 112" ${s}/></svg>`;
    case 'catcow':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}${h(48,72,7.5)}<line x1="56" y1="86" x2="56" y2="117" ${s}/><line x1="108" y1="86" x2="108" y2="117" ${s}/><path d="M56 84 Q82 58 108 84" ${p}/></svg>`;
    case 'childpose':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}<path d="M36 112 L88 112 Q108 112 114 96 Q116 84 96 86 Q76 88 52 108" ${p}/>${h(42,102,7.5)}</svg>`;
    case 'breathe':
      return `<svg viewBox="0 0 160 135" class="ex-svg"><circle cx="80" cy="68" r="34" fill="var(--primary)" opacity="0.16"/><circle cx="80" cy="68" r="20" fill="var(--primary)" opacity="0.3"/>${h(80,68,9)}</svg>`;
    case 'twist_floor':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}${h(38,106,7.5)}<line x1="46" y1="112" x2="96" y2="112" ${s}/><path d="M96 112 L106 86 L128 102" ${p}/></svg>`;
    case 'twist':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}<line x1="80" y1="84" x2="66" y2="117" ${s}/><line x1="80" y1="84" x2="94" y2="117" ${s}/>${h(80,34)}<line x1="80" y1="45" x2="80" y2="84" ${s}/><line x1="52" y1="60" x2="108" y2="60" ${p}/></svg>`;
    case 'forward_fold':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}<line x1="68" y1="117" x2="68" y2="62" ${s}/><path d="M68 62 Q94 64 102 92" ${p}/>${h(106,102,7.5)}<line x1="92" y1="80" x2="88" y2="114" ${p}/></svg>`;
    case 'quad_stretch':
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}<line x1="82" y1="117" x2="82" y2="68" ${s}/><line x1="82" y1="68" x2="82" y2="38" ${s}/>${h(82,26)}<path d="M82 68 L74 96 L56 76" ${p}/><path d="M82 46 L62 66 L56 76" ${p}/></svg>`;
    default:
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}${h(80,28)}<line x1="80" y1="39" x2="80" y2="78" ${s}/><line x1="80" y1="48" x2="62" y2="68" ${p}/><line x1="80" y1="48" x2="98" y2="68" ${p}/><line x1="80" y1="78" x2="72" y2="116" ${s}/><line x1="80" y1="78" x2="88" y2="116" ${s}/></svg>`;
  }
}
