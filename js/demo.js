// CorpoLibero Golf PWA — Studio-Grade 60fps Biomechanical Animations (100% Offline, Zero Ads)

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

function getThemeColors() {
  const cs = getComputedStyle(document.documentElement);
  const g = (name, fb) => (cs.getPropertyValue(name) || '').trim() || fb;
  return {
    bg: g('--bg', '#f4f6f3'),
    card: g('--card', '#ffffff'),
    border: g('--divider', '#d9e0d7'),
    fg: g('--fg', '#151d18'),
    muted: g('--muted', '#5a685f'),
    primary: g('--primary', '#1f6f54'),
    success: g('--success', '#1b7f4d'),
    warning: g('--warning', '#b56d09')
  };
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function dot(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function glow(ctx, x, y, r, color, alpha = 0.22) {
  const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'transparent');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function arrow(ctx, x1, y1, x2, y2, color, lw = 2.4) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const head = 7;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(ang - 0.52), y2 - head * Math.sin(ang - 0.52));
  ctx.lineTo(x2 - head * Math.cos(ang + 0.52), y2 - head * Math.sin(ang + 0.52));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function dashedLine(ctx, x1, y1, x2, y2, color, lw = 1.6) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

// Smooth articulated head with slight directional cue
function drawHead(ctx, x, y, r, color, highlight) {
  dot(ctx, x, y, r, color);
  dot(ctx, x - r * 0.28, y - r * 0.28, r * 0.28, highlight);
}

// Grounded athletic shoe silhouette
function drawFoot(ctx, x, y, dir, color) {
  limb(ctx, x, y, x + dir * 11, y, 6.5, color);
}

// Draw clean tempo progress bar along the bottom of the canvas
function drawTempoBar(ctx, p, c) {
  const bx = 42, bw = 236, by = 186;
  ctx.save();
  ctx.strokeStyle = c.border;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx + bw, by);
  ctx.stroke();

  ctx.strokeStyle = c.primary;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx + bw * Math.max(0.03, Math.min(1, p)), by);
  ctx.stroke();
  ctx.restore();
}

function drawStudioBackdrop(ctx, W, H, s, c) {
  ctx.clearRect(0, 0, W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, c.card);
  bg.addColorStop(1, c.bg);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle overhead studio spotlight
  glow(ctx, W * 0.5, H * 0.14, W * 0.45, c.primary, 0.08);

  // Perspective exercise mat
  const fy = 166 * s;
  ctx.save();
  ctx.fillStyle = c.primary;
  ctx.globalAlpha = 0.07;
  ctx.beginPath();
  ctx.ellipse(W * 0.5, fy + 4 * s, 122 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  limb(ctx, 30 * s, fy, 290 * s, fy, 2 * s, c.border);
}

export function renderCanvasDemo(canvas, type, tSec, labelEl, exId = '') {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const c = getThemeColors();
  const s = W / 320;

  drawStudioBackdrop(ctx, W, H, s, c);

  // Normalized timing curves
  const cycleSpeed = (exId === 'speed_swings' || exId === 'jump_squat' || exId === 'skater_hops') ? 3.2 : 2.05;
  const raw = (tSec * cycleSpeed) % (Math.PI * 2);
  const cycle = (Math.sin(raw - Math.PI / 2) + 1) / 2;   // 0 -> 1 -> 0 smooth
  const wave = Math.sin(tSec * 2.15);                      // -1 -> +1
  const fastWave = Math.sin(tSec * 4.4);
  const tempoPct = (tSec * 0.48) % 1;

  const FG = c.fg;
  const BACK = c.muted;
  const PR = c.primary;
  const WA = c.warning;
  const SU = c.success;
  const HI = c.card;

  let phase = 'Esegui con controllo';

  ctx.save();
  ctx.scale(s, s);

  const key = exId || type;

  switch (key) {
    /* -------------------- ROTAZIONE & TORACE -------------------- */
    case 'standing_t_turn':
    case 'twist': {
      const ang = wave * 0.85;
      phase = wave > 0.15 ? 'Ruota spalle a destra · Backswing' : wave < -0.15 ? 'Ruota spalle a sinistra · Follow' : 'Postura address neutra';
      // Stable hips/feet guide
      dashedLine(ctx, 128, 108, 192, 108, WA, 1.5);
      // Legs (solid golf stance)
      limb(ctx, 140, 162, 148, 108, 9.5, BACK); drawFoot(ctx, 140, 162, -1, BACK);
      limb(ctx, 180, 162, 172, 108, 9.5, FG);   drawFoot(ctx, 180, 162, 1, FG);
      // Pelvis stable
      limb(ctx, 146, 108, 174, 108, 10.5, FG);
      // Torso
      limb(ctx, 160, 108, 160, 62, 12, FG);
      // Thoracic glow & rotating shoulder line
      glow(ctx, 160, 72, 26, PR, 0.24);
      const sx = 32 * Math.cos(ang);
      const sy = 9 * Math.sin(ang);
      limb(ctx, 160 - sx, 70 - sy, 160 + sx, 70 + sy, 9, PR);
      // Crossed hands on chest
      limb(ctx, 160 - sx, 70 - sy, 160 + sx * 0.2, 82, 6, PR);
      limb(ctx, 160 + sx, 70 + sy, 160 - sx * 0.2, 82, 6, FG);
      // Head fixed
      drawHead(ctx, 160, 44, 11.5, FG, HI);
      // Rotation arc arrow
      ctx.strokeStyle = WA; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(160, 70, 42, Math.PI * 0.14, Math.PI * 0.86, false); ctx.stroke();
      arrow(ctx, wave > 0 ? 196 : 124, 92, wave > 0 ? 202 : 118, 76, WA, 2);
      break;
    }

    case 'speed_swings': {
      const w = fastWave;
      const side = Math.floor(tSec * 0.22) % 2 === 0 ? 1 : -1;
      phase = side > 0 ? 'Swing veloce · Lato DESTRO' : 'Swing veloce · Lato SINISTRO';
      const swingAng = w * 1.35 * side;
      // Golf stance
      limb(ctx, 136, 162, 148, 108, 9.5, BACK); drawFoot(ctx, 136, 162, -1, BACK);
      limb(ctx, 184, 162, 172, 108, 9.5, FG);   drawFoot(ctx, 184, 162, 1, FG);
      limb(ctx, 146, 108, 174, 108, 10, FG);
      // Slight athletic spine tilt
      const shX = 160 + w * 4 * side;
      limb(ctx, 160, 108, shX, 66, 12, FG);
      drawHead(ctx, 160, 46, 11.5, FG, HI);

      // Motion trail arc
      ctx.save();
      ctx.strokeStyle = WA;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(shX, 74, 54, -Math.PI * 0.9, Math.PI * 0.2, side < 0);
      ctx.stroke();
      ctx.restore();

      // Extended arms whipping through swing
      const hx = shX + Math.sin(swingAng) * 52;
      const hy = 74 - Math.cos(swingAng) * 28 + Math.abs(Math.sin(swingAng)) * 18;
      glow(ctx, hx, hy, 18, WA, 0.28);
      limb(ctx, shX, 72, hx, hy, 8, PR);
      // Imaginary club speed shaft
      const cx = hx + Math.sin(swingAng * 1.25) * 32;
      const cy = hy - Math.cos(swingAng * 1.25) * 24;
      limb(ctx, hx, hy, cx, cy, 3.2, WA);
      break;
    }

    case 'side_reach': {
      const bend = wave * 0.42;
      phase = wave > 0.15 ? 'Allunga il fianco sinistro' : wave < -0.15 ? 'Allunga il fianco destro' : 'Centro alto';
      limb(ctx, 144, 162, 150, 108, 9.5, BACK); drawFoot(ctx, 144, 162, -1, BACK);
      limb(ctx, 176, 162, 170, 108, 9.5, FG);   drawFoot(ctx, 176, 162, 1, FG);
      ctx.save();
      ctx.translate(160, 108);
      ctx.rotate(bend);
      glow(ctx, wave > 0 ? -10 : 10, -24, 24, PR, 0.25);
      limb(ctx, 0, 0, 0, -48, 12, FG);
      drawHead(ctx, 0, -64, 11.5, FG, HI);
      if (wave >= 0) {
        limb(ctx, -4, -42, -18, -78, 7.5, PR);
        limb(ctx, -18, -78, 12, -92, 7.5, PR);
        limb(ctx, 6, -42, 14, -4, 7, BACK);
      } else {
        limb(ctx, 4, -42, 18, -78, 7.5, PR);
        limb(ctx, 18, -78, -12, -92, 7.5, PR);
        limb(ctx, -6, -42, -14, -4, 7, BACK);
      }
      ctx.restore();
      arrow(ctx, wave >= 0 ? 158 : 162, 30, wave >= 0 ? 190 : 130, 42, WA, 2.2);
      break;
    }

    case 'open_book':
    case 'openbook': {
      phase = cycle > 0.55 ? 'Apri il petto · Segui la mano' : 'Richiudi con controllo';
      // Side-lying base
      drawHead(ctx, 90, 146, 11, FG, HI);
      limb(ctx, 102, 150, 182, 150, 11.5, BACK);
      // Bent knees glued forward
      limb(ctx, 182, 150, 214, 130, 10, FG);
      limb(ctx, 214, 130, 232, 162, 9, FG);
      // Bottom arm forward
      limb(ctx, 122, 152, 174, 152, 7, BACK);
      // Opening top arm arc
      const a = -0.18 - cycle * 2.55;
      const hx = 122 + Math.cos(a) * 62;
      const hy = 148 + Math.sin(a) * 58;
      dashedLine(ctx, 122, 148, 66, 138, c.border, 1.5);
      glow(ctx, 122, 148, 28, PR, 0.18 + cycle * 0.18);
      limb(ctx, 122, 148, hx, hy, 8.5, PR);
      dot(ctx, hx, hy, 5.5, WA);
      arrow(ctx, 148, 92, 96, 98, WA, 2);
      break;
    }

    case 'thread_needle': {
      const open = wave; // -1 threaded under, +1 open high
      phase = open > 0.15 ? 'Apri al soffitto · Inspira' : open < -0.15 ? 'Infila sotto il busto · Espira' : 'Posizione quadrupedia';
      // Quadruped base
      limb(ctx, 124, 114, 124, 162, 8.5, BACK);
      limb(ctx, 204, 114, 204, 162, 9, FG);
      limb(ctx, 204, 162, 224, 162, 7.5, FG);
      limb(ctx, 122, 114, 204, 114, 11.5, FG);
      drawHead(ctx, 104, 102, 10.5, FG, HI);
      glow(ctx, 134, 112, 24, PR, 0.22);
      if (open >= 0) {
        const up = open;
        limb(ctx, 130, 114, 130 - up * 16, 114 - up * 68, 8, PR);
        arrow(ctx, 142, 88, 124, 48, WA, 2);
      } else {
        const th = -open;
        limb(ctx, 130, 114, 130 + th * 52, 114 + th * 44, 8, PR);
        arrow(ctx, 138, 136, 184, 154, WA, 2);
      }
      break;
    }

    case 'cat_cow':
    case 'catcow': {
      const arch = wave * 28;
      phase = wave > 0.1 ? 'Gatto · Curva su · Espira' : 'Mucca · Inarca dolce · Inspira';
      limb(ctx, 118, 116, 118, 162, 9, FG);
      limb(ctx, 204, 116, 204, 162, 9, FG);
      limb(ctx, 204, 162, 224, 162, 7.5, FG);
      glow(ctx, 161, 110 - arch * 0.5, 28, PR, 0.22);
      ctx.strokeStyle = PR; ctx.lineWidth = 11.5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(118, 116);
      ctx.quadraticCurveTo(161, 116 - arch, 204, 116);
      ctx.stroke();
      drawHead(ctx, 102, 102 + (wave > 0 ? 12 : -8), 10.5, FG, HI);
      arrow(ctx, 161, wave > 0 ? 112 : 104, 161, wave > 0 ? 78 : 138, WA, 2.2);
      break;
    }

    case 'scorpion_stretch': {
      phase = wave > 0.1 ? 'Gamba destra oltre · Apri anca' : 'Gamba sinistra oltre · Apri anca';
      // Prone body with T arms
      limb(ctx, 110, 148, 210, 148, 11, BACK);
      drawHead(ctx, 94, 144, 10, FG, HI);
      limb(ctx, 130, 148, 130, 118, 7, BACK);
      // Reaching swinging leg arching over
      const lift = Math.abs(wave) * 52;
      const cross = wave * 34;
      glow(ctx, 198, 136, 24, PR, 0.22);
      limb(ctx, 198, 148, 220 - Math.abs(wave) * 16, 148 - lift, 9, PR);
      limb(ctx, 220 - Math.abs(wave) * 16, 148 - lift, 220 - cross * 0.6, 162 - lift * 0.35, 8.5, PR);
      arrow(ctx, 224, 118, 194, 88, WA, 2);
      break;
    }

    case 'neck_rotation': {
      const look = wave * 10;
      phase = wave > 0.2 ? 'Ruota sguardo a destra' : wave < -0.2 ? 'Ruota sguardo a sinistra' : 'Centro · Spalle basse';
      limb(ctx, 142, 162, 150, 108, 9.5, BACK);
      limb(ctx, 178, 162, 170, 108, 9.5, FG);
      limb(ctx, 160, 108, 160, 62, 12, FG);
      limb(ctx, 134, 70, 186, 70, 8.5, BACK); // stable shoulders
      glow(ctx, 160, 42, 22, PR, 0.25);
      drawHead(ctx, 160, 42, 14, PR, HI);
      // Gaze direction dot
      dot(ctx, 160 + look, 42, 3.8, FG);
      arrow(ctx, wave > 0 ? 178 : 142, 42, wave > 0 ? 198 : 122, 42, WA, 2);
      break;
    }

    case 'spinal_twist':
    case 'twist_floor': {
      phase = wave > 0.1 ? 'Ginocchia a destra · Spalle giù' : 'Ginocchia a sinistra · Respira';
      drawHead(ctx, 88, 146, 10.5, FG, HI);
      limb(ctx, 100, 150, 178, 150, 11.5, FG);
      limb(ctx, 120, 150, 120, 120, 7, BACK); // open arm
      glow(ctx, 176, 144, 24, PR, 0.24);
      const drop = wave * 20;
      limb(ctx, 178, 150, 200, 116 + Math.abs(drop) * 0.6, 9.5, PR);
      limb(ctx, 200, 116 + Math.abs(drop) * 0.6, 232, 146 + drop * 0.5, 9, PR);
      arrow(ctx, 200, 96, wave > 0 ? 226 : 174, 106, WA, 2);
      break;
    }

    /* -------------------- ANCHE & BACINO -------------------- */
    case 'pelvic_tilt':
    case 'pelvic': {
      const tilt = wave * 0.28;
      phase = wave > 0.1 ? 'Appiattisci lombari (retroversione)' : 'Leggero arco neutro';
      // Spine angle dashed guide
      dashedLine(ctx, 148, 116, 186, 40, c.border, 1.5);
      limb(ctx, 146, 162, 154, 108, 9.5, BACK);
      limb(ctx, 162, 162, 160, 108, 9.5, FG);
      drawFoot(ctx, 152, 162, 1, FG);
      // Slight angled golf posture torso
      limb(ctx, 156, 108, 178, 60, 12, FG);
      drawHead(ctx, 185, 42, 11.5, FG, HI);
      limb(ctx, 174, 68, 192, 92, 7, BACK);
      // Highlighted tilting pelvis bar
      ctx.save();
      ctx.translate(156, 108);
      ctx.rotate(tilt);
      glow(ctx, 0, 0, 24, PR, 0.28);
      limb(ctx, -20, 0, 20, 0, 9, PR);
      ctx.restore();
      arrow(ctx, 128, 110, 128, wave > 0 ? 90 : 130, WA, 2.2);
      break;
    }

    case 'hip_9090':
    case 'hip90': {
      const shift = wave * 30;
      phase = wave > 0.1 ? 'Ruota anche a destra (90/90)' : 'Ruota anche a sinistra (90/90)';
      limb(ctx, 160, 134, 160, 78, 12, FG);
      drawHead(ctx, 160, 62, 11.5, FG, HI);
      glow(ctx, 160, 134, 28, PR, 0.22);
      // Left and right knees sweeping side-to-side
      limb(ctx, 150, 134, 114 + shift * 0.75, 130 - Math.abs(wave) * 18, 9.5, PR);
      limb(ctx, 114 + shift * 0.75, 130 - Math.abs(wave) * 18, 94 + shift, 162, 8.5, PR);
      limb(ctx, 170, 134, 206 + shift * 0.75, 130 - Math.abs(wave) * 18, 9.5, FG);
      limb(ctx, 206 + shift * 0.75, 130 - Math.abs(wave) * 18, 226 + shift, 162, 8.5, FG);
      arrow(ctx, wave > 0 ? 116 : 204, 110, wave > 0 ? 148 : 172, 110, WA, 2.2);
      break;
    }

    case 'figure_four': {
      const pull = cycle * 16;
      phase = cycle > 0.5 ? 'Tira coscia verso il petto' : 'Rilassa e respira';
      drawHead(ctx, 88, 148, 10.5, FG, HI);
      limb(ctx, 100, 152, 176, 152, 11.5, FG);
      // Supporting leg pulled gently
      limb(ctx, 176, 152, 200 - pull, 116 - pull * 0.4, 9.5, BACK);
      limb(ctx, 200 - pull, 116 - pull * 0.4, 232 - pull, 134, 8.5, BACK);
      // Crossed ankle figure-4 leg
      glow(ctx, 186, 138, 24, PR, 0.26);
      limb(ctx, 176, 152, 212 - pull * 0.5, 138 - pull * 0.3, 9.5, PR);
      limb(ctx, 212 - pull * 0.5, 138 - pull * 0.3, 198 - pull, 118 - pull * 0.4, 8.5, PR);
      arrow(ctx, 210, 96, 174, 104, WA, 2);
      break;
    }

    case 'hip_circles': {
      const ang = tSec * 2.5;
      const kx = 178 + Math.cos(ang) * 18;
      const ky = 104 + Math.sin(ang) * 16;
      phase = 'Cerchio ampio con l\'anca';
      limb(ctx, 148, 162, 152, 108, 9.5, FG); drawFoot(ctx, 148, 162, -1, FG);
      limb(ctx, 156, 108, 156, 60, 12, FG);
      drawHead(ctx, 156, 44, 11.5, FG, HI);
      limb(ctx, 156, 70, 132, 96, 7, BACK);
      glow(ctx, 164, 108, 20, PR, 0.22);
      // Circling knee
      ctx.strokeStyle = WA; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(180, 106, 20, 17, 0, 0, Math.PI * 2); ctx.stroke();
      limb(ctx, 162, 108, kx, ky, 9, PR);
      limb(ctx, kx, ky, kx + 4, ky + 32, 8.5, PR);
      break;
    }

    case 'child_pose':
    case 'childpose': {
      const b = wave * 5;
      phase = wave > 0 ? 'Inspira nei dorsali' : 'Lascia andare le spalle';
      glow(ctx, 160, 136, 36, PR, 0.16 + cycle * 0.12);
      ctx.strokeStyle = PR; ctx.lineWidth = 11.5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(86, 156);
      ctx.lineTo(176, 156);
      ctx.quadraticCurveTo(214, 152, 218, 128 - b);
      ctx.quadraticCurveTo(214, 112 - b, 176, 118 - b);
      ctx.lineTo(118, 150);
      ctx.stroke();
      drawHead(ctx, 106, 142, 10.5, FG, HI);
      break;
    }

    /* -------------------- CORE & STABILITÀ -------------------- */
    case 'dead_bug':
    case 'deadbug': {
      const ext = Math.max(0, wave);
      phase = ext > 0.2 ? 'Stendi opposti · Schiena a terra!' : 'Rientra al centro';
      drawHead(ctx, 90, 148, 10.5, FG, HI);
      limb(ctx, 102, 154, 188, 154, 11.5, FG);
      glow(ctx, 148, 152, 26, PR, 0.26);
      // Fixed bent leg
      limb(ctx, 188, 154, 188, 114, 9, BACK);
      limb(ctx, 188, 114, 218, 114, 8.5, BACK);
      // Extending opposite arm & leg
      limb(ctx, 122, 152, 122 - ext * 56, 94 + ext * 44, 8, PR);
      limb(ctx, 188, 154, 192 + ext * 46, 114 + ext * 34, 9, PR);
      arrow(ctx, 118, 92, 74, 128, WA, 1.8);
      arrow(ctx, 210, 116, 246, 142, WA, 1.8);
      break;
    }

    case 'bird_dog':
    case 'birddog': {
      const ext = (wave + 1) / 2;
      phase = ext > 0.6 ? 'Tieni la linea dritta!' : 'Rientra senza ruotare';
      dashedLine(ctx, 64, 108, 256, 108, c.border, 1.4);
      drawHead(ctx, 108, 96, 10.5, FG, HI);
      limb(ctx, 120, 108, 198, 108, 11.5, FG);
      limb(ctx, 124, 108, 124, 162, 8.5, BACK);
      limb(ctx, 194, 108, 194, 162, 8.5, BACK);
      glow(ctx, 160, 108, 24, PR, 0.2);
      limb(ctx, 120, 108, 120 - ext * 52, 108 - ext * 2, 8, PR);
      limb(ctx, 198, 108, 198 + ext * 54, 108 - ext * 2, 9, PR);
      break;
    }

    case 'side_plank': {
      const b = wave * 2.5;
      phase = 'Fianchi alti · Obliqui attivi!';
      // Grounded forearm
      limb(ctx, 108, 126 + b, 108, 162, 9, FG);
      limb(ctx, 108, 162, 134, 162, 8, FG);
      // Straight side body
      glow(ctx, 164, 142 + b, 28, PR, 0.28);
      limb(ctx, 102, 118 + b, 242, 158, 12, PR);
      drawHead(ctx, 88, 108 + b, 10.5, FG, HI);
      // Top arm straight up
      limb(ctx, 116, 120 + b, 116, 74 + b, 7, FG);
      arrow(ctx, 166, 158, 166, 132, WA, 2.2);
      break;
    }

    case 'shoulder_taps': {
      const tap = wave > 0.2 ? 1 : wave < -0.2 ? -1 : 0;
      phase = tap === 0 ? 'Bacino immobile · Core forte' : 'Tocca spalla opposta!';
      limb(ctx, 104, 104, 240, 158, 11.5, FG);
      drawHead(ctx, 90, 92, 10.5, FG, HI);
      glow(ctx, 156, 126, 26, PR, 0.22);
      limb(ctx, 118, 110, 118, 162, 8.5, BACK);
      if (tap !== 0) {
        limb(ctx, 118, 110, 114 + tap * 6, 98, 8, PR);
        dot(ctx, 114 + tap * 6, 98, 5, WA);
      } else {
        limb(ctx, 126, 112, 126, 162, 8.5, FG);
      }
      break;
    }

    case 'russian_twist': {
      const r = wave * 28;
      phase = wave > 0.1 ? 'Ruota petto a destra' : 'Ruota petto a sinistra';
      // V-sit leaning back
      limb(ctx, 148, 152, 124, 96, 12, FG);
      drawHead(ctx, 118, 78, 11, FG, HI);
      limb(ctx, 148, 152, 194, 120, 9.5, FG);
      limb(ctx, 194, 120, 214, 162, 9, FG);
      glow(ctx, 136, 118, 24, PR, 0.26);
      // Twisting arms
      limb(ctx, 130, 104, 156 + r * 0.65, 114 + r * 0.2, 8, PR);
      dot(ctx, 156 + r * 0.65, 114 + r * 0.2, 6, WA);
      arrow(ctx, wave > 0 ? 142 : 178, 92, wave > 0 ? 178 : 142, 92, WA, 2);
      break;
    }

    case 'bicycle_crunch':
    case 'crunch': {
      const sw = wave;
      phase = sw > 0.1 ? 'Gomito al ginocchio opposto!' : 'Cambia gamba · Fluido';
      drawHead(ctx, 102 + Math.abs(sw) * 14, 126 - Math.abs(sw) * 14, 10.5, FG, HI);
      limb(ctx, 114 + Math.abs(sw) * 12, 136 - Math.abs(sw) * 10, 168, 154, 11.5, PR);
      glow(ctx, 150, 144, 24, PR, 0.24);
      // Alternating legs
      limb(ctx, 168, 154, sw > 0 ? 190 : 226, sw > 0 ? 116 : 144, 9.5, FG);
      limb(ctx, 168, 154, sw > 0 ? 226 : 190, sw > 0 ? 144 : 116, 9, BACK);
      break;
    }

    /* -------------------- GAMBE & EQUILIBRIO -------------------- */
    case 'squat': {
      phase = cycle > 0.55 ? 'Scendi · Petto alto' : 'Spingi forte dal pavimento!';
      const drop = cycle * 30;
      const hipY = 104 + drop;
      const kx = 160 + 20 + cycle * 14;
      const kx2 = 160 - 20 - cycle * 14;
      glow(ctx, 160, hipY, 24, PR, 0.2 + cycle * 0.14);
      limb(ctx, 140, 162, kx2, 132 + drop * 0.25, 9.5, BACK);
      limb(ctx, kx2, 132 + drop * 0.25, 152, hipY, 9.5, BACK);
      limb(ctx, 180, 162, kx, 132 + drop * 0.25, 9.5, FG);
      limb(ctx, kx, 132 + drop * 0.25, 168, hipY, 9.5, FG);
      limb(ctx, 160, hipY, 166 + cycle * 6, hipY - 48 + cycle * 6, 12, FG);
      limb(ctx, 164, hipY - 42 + cycle * 6, 208, hipY - 34, 7.5, PR);
      drawHead(ctx, 168 + cycle * 6, hipY - 64 + cycle * 6, 11.5, FG, HI);
      arrow(ctx, 224, cycle > 0.5 ? 92 : 138, 224, cycle > 0.5 ? 136 : 90, WA, 2.2);
      break;
    }

    case 'jump_squat': {
      // Half cycle squat load, half cycle explosive airborne jump!
      const jp = (tSec * 2.5) % (Math.PI * 2);
      const lift = Math.max(0, Math.sin(jp)) * 34;
      const dip = Math.max(0, -Math.sin(jp)) * 24;
      phase = lift > 4 ? 'ESPLODI IN ALTO!' : 'Carica e ammortizza';
      const footY = 162 - lift;
      const hipY = 104 - lift + dip;
      const shY = hipY - 46;
      glow(ctx, 160, 160, 32, WA, lift > 4 ? 0.28 : 0.12);
      limb(ctx, 142, footY, 148 - dip * 0.4, 134 - lift + dip * 0.5, 9.5, BACK);
      limb(ctx, 148 - dip * 0.4, 134 - lift + dip * 0.5, 152, hipY, 9.5, BACK);
      limb(ctx, 178, footY, 172 + dip * 0.4, 134 - lift + dip * 0.5, 9.5, FG);
      limb(ctx, 172 + dip * 0.4, 134 - lift + dip * 0.5, 168, hipY, 9.5, FG);
      limb(ctx, 160, hipY, 160, shY, 12, FG);
      limb(ctx, 160, shY + 6, 134, shY + (lift > 4 ? -28 : 26), 7.5, PR);
      limb(ctx, 160, shY + 6, 186, shY + (lift > 4 ? -28 : 26), 7.5, PR);
      drawHead(ctx, 160, shY - 15, 11.5, PR, HI);
      if (lift > 4) arrow(ctx, 218, 122, 218, 66, WA, 2.5);
      break;
    }

    case 'skater_hops': {
      const xShift = wave * 56;
      const hop = Math.abs(Math.cos(tSec * 2.15)) * 18;
      phase = wave > 0.15 ? 'Spingi e ferma a destra!' : 'Spingi e ferma a sinistra!';
      const px = 160 + xShift;
      const py = 162 - hop;
      glow(ctx, px, py - 46, 26, PR, 0.24);
      // Landing leg
      limb(ctx, px, py, px - Math.sign(wave || 1) * 10, py - 52, 10, FG);
      drawFoot(ctx, px, py, Math.sign(wave || 1), FG);
      // Trailing leg crossed
      limb(ctx, px - Math.sign(wave || 1) * 10, py - 52, px - Math.sign(wave || 1) * 34, py - 24, 8.5, BACK);
      // Torso + swinging arms
      limb(ctx, px - Math.sign(wave || 1) * 10, py - 52, px + Math.sign(wave || 1) * 6, py - 94, 12, FG);
      drawHead(ctx, px + Math.sign(wave || 1) * 10, py - 108, 11, PR, HI);
      limb(ctx, px, py - 86, px - 26, py - 68, 7, PR);
      limb(ctx, px, py - 86, px + 26, py - 68, 7, PR);
      arrow(ctx, 160 - Math.sign(wave || 1) * 32, 128, 160 + Math.sign(wave || 1) * 32, 128, WA, 2.2);
      break;
    }

    case 'split_drive': {
      const drive = cycle; // 0 lunge, 1 knee drive high
      phase = drive > 0.55 ? 'Spinta ginocchio su!' : 'Carica affondo indietro';
      const hipY = 122 - drive * 20;
      const shY = hipY - 46;
      // Front standing leg
      limb(ctx, 164, 162, 168, 134 - drive * 8, 10, FG);
      limb(ctx, 168, 134 - drive * 8, 160, hipY, 10, FG);
      // Back leg driving up into high knee
      const kx = 122 + drive * 68;
      const ky = 148 - drive * 64;
      glow(ctx, kx, ky, 18, PR, 0.24);
      limb(ctx, 156, hipY, kx, ky, 9.5, PR);
      limb(ctx, kx, ky, kx - 10 + drive * 6, ky + 34, 8.5, PR);
      limb(ctx, 160, hipY, 162, shY, 12, FG);
      drawHead(ctx, 164, shY - 15, 11.5, FG, HI);
      if (drive > 0.4) arrow(ctx, 214, 132, 214, 78, WA, 2.4);
      break;
    }

    case 'lunge_twist':
    case 'lunge': {
      const drop = cycle * 20;
      const hipY = 104 + drop;
      const shY = hipY - 48;
      phase = cycle > 0.5 ? 'Scendi e ruota sul ginocchio avanti' : 'Risali forte';
      limb(ctx, 198, 162, 200, 130 + drop * 0.25, 9.5, FG);
      limb(ctx, 200, 130 + drop * 0.25, 160, hipY, 9.5, FG);
      limb(ctx, 112, 162, 128, 142 + drop * 0.65, 9.5, BACK);
      limb(ctx, 128, 142 + drop * 0.65, 156, hipY, 9.5, BACK);
      limb(ctx, 158, hipY, 160, shY, 12, FG);
      glow(ctx, 160, shY + 8, 22, PR, 0.24);
      const sp = 30 * Math.cos(wave * 0.9);
      limb(ctx, 160 - sp, shY + 10 - wave * 4, 160 + sp, shY + 10 + wave * 4, 8, PR);
      drawHead(ctx, 160, shY - 14, 11.5, FG, HI);
      break;
    }

    case 'single_leg_hinge':
    case 'hinge': {
      const a = cycle * 1.18;
      const hx = 160, hy = 104;
      const tx = hx + Math.sin(a) * 52;
      const ty = hy - Math.cos(a) * 52;
      const lx = hx - Math.sin(a) * 56;
      const ly = hy + Math.cos(a) * 20 - Math.sin(a) * 28;
      phase = cycle > 0.5 ? 'Senti il femorale · Schiena piatta' : 'Torna su · Stringi il gluteo';
      dashedLine(ctx, 92, 102, 232, 102, c.border, 1.4);
      glow(ctx, hx, hy, 22, PR, 0.24);
      limb(ctx, hx, 162, hx, hy, 10, FG); drawFoot(ctx, hx, 162, 1, FG);
      limb(ctx, hx, hy, lx, ly, 9, PR);
      limb(ctx, hx, hy, tx, ty, 12, FG);
      limb(ctx, tx, ty + 6, tx + 6, ty + 42, 7, PR);
      drawHead(ctx, tx + Math.sin(a) * 14, ty - Math.cos(a) * 14, 11, FG, HI);
      break;
    }

    case 'stork_turn': {
      const turn = wave * 24;
      phase = wave > 0.15 ? 'Ruota il bacino · Petto fermo!' : 'Equilibrio su una gamba';
      // Standing leg
      limb(ctx, 156, 162, 156, 108, 10, FG); drawFoot(ctx, 156, 162, 1, FG);
      // Torso locked straight facing front
      limb(ctx, 156, 108, 156, 62, 12, FG);
      limb(ctx, 134, 70, 178, 70, 8, BACK);
      drawHead(ctx, 156, 44, 11.5, FG, HI);
      // Rotating hooked hip/leg
      glow(ctx, 156, 108, 24, PR, 0.28);
      limb(ctx, 162, 108, 170 + turn, 126, 9, PR);
      limb(ctx, 170 + turn, 126, 156, 138, 8.5, PR);
      arrow(ctx, wave > 0 ? 156 : 196, 126, wave > 0 ? 196 : 156, 126, WA, 2.2);
      break;
    }

    case 'glute_bridge_single':
    case 'bridge': {
      const lift = cycle * 30;
      phase = cycle > 0.5 ? 'Spingi il bacino in alto!' : 'Scendi piano';
      drawHead(ctx, 84, 150, 10.5, FG, HI);
      glow(ctx, 166, 154 - lift, 28, PR, 0.28);
      limb(ctx, 96, 154, 166, 154 - lift, 12, PR);
      limb(ctx, 166, 154 - lift, 212, 116 - lift * 0.25, 10, FG);
      limb(ctx, 212, 116 - lift * 0.25, 232, 162, 9.5, FG);
      arrow(ctx, 166, 138, 166, 96, WA, 2.2);
      break;
    }

    case 'calf_raise':
    case 'bob_stand': {
      const lift = cycle * 14;
      phase = cycle > 0.5 ? 'Sali sulle punte!' : 'Scendi controllato';
      dashedLine(ctx, 126, 162, 194, 162, c.border, 1.4);
      glow(ctx, 160, 152, 24, PR, 0.24);
      limb(ctx, 146, 162 - lift * 0.7, 148, 108 - lift, 9.5, BACK);
      limb(ctx, 174, 162 - lift * 0.7, 172, 108 - lift, 9.5, FG);
      drawFoot(ctx, 146, 162, -1, BACK);
      drawFoot(ctx, 174, 162, 1, FG);
      limb(ctx, 160, 108 - lift, 160, 60 - lift, 12, FG);
      limb(ctx, 160, 70 - lift, 134, 96 - lift, 7.5, PR);
      limb(ctx, 160, 70 - lift, 186, 96 - lift, 7.5, PR);
      drawHead(ctx, 160, 44 - lift, 11.5, FG, HI);
      arrow(ctx, 214, cycle > 0.5 ? 128 : 92, 214, cycle > 0.5 ? 88 : 128, WA, 2.2);
      break;
    }

    /* -------------------- SPALLE, POLSI & RESPIRO -------------------- */
    case 'wall_angels':
    case 'wallangel': {
      const sl = cycle * 26;
      phase = cycle > 0.5 ? 'Sali a "Y" · Espira' : 'Scendi a "W" · Inspira';
      dashedLine(ctx, 106, 22, 106, 164, c.border, 1.8);
      limb(ctx, 160, 112, 144, 162, 9.5, BACK);
      limb(ctx, 160, 112, 176, 162, 9.5, FG);
      limb(ctx, 160, 112, 160, 62, 12, FG);
      drawHead(ctx, 160, 46, 11.5, FG, HI);
      glow(ctx, 160, 66, 26, PR, 0.22);
      limb(ctx, 160, 68, 128, 72 - sl * 0.45, 8, PR);
      limb(ctx, 128, 72 - sl * 0.45, 118 + cycle * 6, 48 - sl, 8, PR);
      limb(ctx, 160, 68, 192, 72 - sl * 0.45, 8, PR);
      limb(ctx, 192, 72 - sl * 0.45, 202 - cycle * 6, 48 - sl, 8, PR);
      arrow(ctx, 226, cycle > 0.5 ? 88 : 44, 226, cycle > 0.5 ? 44 : 88, WA, 2.2);
      break;
    }

    case 'wrist_mobility':
    case 'wrist': {
      const rx = Math.cos(tSec * 2.8) * 16;
      const ry = Math.sin(tSec * 2.8) * 16;
      phase = 'Ruota polsi e sciogli avambracci';
      glow(ctx, 160, 98, 42, PR, 0.2);
      ctx.strokeStyle = c.border; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(160, 98, 42, 0, Math.PI * 2); ctx.stroke();
      limb(ctx, 72, 102, 136, 98, 11, FG);
      limb(ctx, 248, 102, 184, 98, 11, FG);
      dot(ctx, 160 + rx * 0.65, 98 + ry * 0.65, 15, PR);
      dot(ctx, 160 - rx * 0.65, 98 - ry * 0.65, 9, WA);
      break;
    }

    case 'grip_endurance': {
      const open = cycle;
      phase = open > 0.5 ? 'Apri forte tutte le dita!' : 'Stringi il pugno!';
      glow(ctx, 160, 98, 40, open > 0.5 ? WA : PR, 0.24);
      // Center palm
      dot(ctx, 160, 106, 20, PR);
      // 5 spreading fingers
      for (let i = -2; i <= 2; i++) {
        const ang = -Math.PI / 2 + i * (0.28 + open * 0.14);
        const len = 18 + open * 28;
        limb(ctx, 160 + Math.cos(ang) * 14, 106 + Math.sin(ang) * 14, 160 + Math.cos(ang) * len, 106 + Math.sin(ang) * len, 7.5, open > 0.5 ? WA : FG);
      }
      break;
    }

    case 'superman_ytw':
    case 'superman': {
      const idx = Math.floor(tSec * 0.7) % 3; // 0:Y, 1:T, 2:W
      const letters = ['Posizione Y · Scapole alte', 'Posizione T · Apri dietro', 'Posizione W · Stringi scapole'];
      phase = letters[idx];
      const lift = cycle * 14;
      limb(ctx, 100, 156, 210, 156, 11, FG);
      drawHead(ctx, 88, 146 - lift * 0.3, 10, FG, HI);
      glow(ctx, 128, 144, 24, PR, 0.25);
      const ax = idx === 0 ? 58 : idx === 1 ? 82 : 104;
      const ay = idx === 0 ? 114 - lift : idx === 1 ? 132 - lift : 138 - lift;
      limb(ctx, 112, 150, ax, ay, 8.5, PR);
      limb(ctx, 210, 156, 250, 144 - lift * 0.8, 8.5, PR);
      break;
    }

    case 'pushup': {
      const drop = cycle * 26;
      phase = cycle > 0.5 ? 'Scendi lento · Gomiti a 45°' : 'Spingi su con forza!';
      limb(ctx, 104, 98 + drop, 236, 158, 12, PR);
      drawHead(ctx, 90, 88 + drop, 10.5, FG, HI);
      limb(ctx, 116, 104 + drop, 116, 162, 9, FG);
      arrow(ctx, 216, cycle > 0.5 ? 84 : 124, 216, cycle > 0.5 ? 124 : 84, WA, 2.2);
      break;
    }

    case 'breathing':
    case 'breathe': {
      const insp = Math.sin(tSec * 1.15) > 0;
      phase = insp ? 'Inspira dal naso (4s)' : 'Espira dalla bocca (6s)';
      const r = 24 + cycle * 40;
      glow(ctx, 160, 96, r + 18, insp ? PR : SU, 0.2);
      ctx.strokeStyle = insp ? PR : SU;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(160, 96, r, 0, Math.PI * 2); ctx.stroke();
      dot(ctx, 160, 96, 14 + cycle * 7, insp ? PR : SU);
      break;
    }

    default: {
      phase = cycle > 0.5 ? 'Fase attiva' : 'Controllo';
      const lift = cycle * 10;
      limb(ctx, 146, 162, 150, 108 - lift, 9.5, BACK);
      limb(ctx, 174, 162, 170, 108 - lift, 9.5, FG);
      limb(ctx, 160, 108 - lift, 160, 60 - lift, 12, FG);
      limb(ctx, 160, 70 - lift, 130, 94 - lift, 7.5, PR);
      limb(ctx, 160, 70 - lift, 190, 94 - lift, 7.5, PR);
      drawHead(ctx, 160, 44 - lift, 11.5, FG, HI);
      break;
    }
  }

  // Bottom smooth tempo bar
  drawTempoBar(ctx, tempoPct, c);

  ctx.restore();
  if (labelEl) labelEl.textContent = phase;
}

function demoTick(ts) {
  if (!demoState.lastTs) demoState.lastTs = ts;
  const dt = Math.min(0.05, (ts - demoState.lastTs) / 1000);
  demoState.lastTs = ts;
  if (!demoState.paused) demoState.phaseTime += dt * demoState.speed;

  const pCanvas = document.getElementById('playerDemoCanvas');
  if (demoState.isPlayerActive && demoState.isPlayerActive() && pCanvas && !pCanvas.classList.contains('hidden')) {
    renderCanvasDemo(pCanvas, demoState.currentPlayerType, demoState.phaseTime, document.getElementById('demoPhaseBadge'), demoState.currentPlayerId);
  }
  const dCanvas = document.getElementById('exDetailCanvas');
  const dModal = document.getElementById('exDetailModal');
  if (dCanvas && dModal && !dModal.classList.contains('hidden') && !dCanvas.classList.contains('hidden') && demoState.currentDetailType) {
    renderCanvasDemo(dCanvas, demoState.currentDetailType, demoState.phaseTime, null, demoState.currentDetailId);
  }

  if ((demoState.isPlayerActive && demoState.isPlayerActive()) || (dModal && !dModal.classList.contains('hidden'))) {
    demoState.rafId = requestAnimationFrame(demoTick);
  } else {
    demoState.rafId = null;
    demoState.lastTs = 0;
  }
}

export function ensureDemoLoop() {
  if (!demoState.rafId) {
    demoState.lastTs = 0;
    demoState.rafId = requestAnimationFrame(demoTick);
  }
}

export function redrawAllDemos() {
  const pCanvas = document.getElementById('playerDemoCanvas');
  if (demoState.isPlayerActive && demoState.isPlayerActive() && pCanvas && !pCanvas.classList.contains('hidden')) {
    renderCanvasDemo(pCanvas, demoState.currentPlayerType, demoState.phaseTime, document.getElementById('demoPhaseBadge'), demoState.currentPlayerId);
  }
  const dCanvas = document.getElementById('exDetailCanvas');
  if (dCanvas && demoState.currentDetailType) {
    renderCanvasDemo(dCanvas, demoState.currentDetailType, demoState.phaseTime, null, demoState.currentDetailId);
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
    default:
      return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}${h(80,28)}<line x1="80" y1="39" x2="80" y2="78" ${s}/><line x1="80" y1="48" x2="62" y2="68" ${p}/><line x1="80" y1="48" x2="98" y2="68" ${p}/><line x1="80" y1="78" x2="72" y2="116" ${s}/><line x1="80" y1="78" x2="88" y2="116" ${s}/></svg>`;
  }
}
