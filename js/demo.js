// CorpoLibero Golf PWA — 60fps Canvas Biomechanical Demo & SVG Thumbnails
export const demoState = {
  rafId: null,
  lastTs: 0,
  phaseTime: 0,
  speed: 1.0,
  paused: false,
  currentPlayerType: 'twist',
  currentPlayerExplosive: false,
  currentDetailType: null
};

function getThemeColors() {
      const cs = getComputedStyle(document.documentElement);
      const get = (name, fb) => (cs.getPropertyValue(name) || '').trim() || fb;
      return {
        bg: get('--bg', '#f4f6f3'),
        card: get('--card', '#ffffff'),
        border: get('--divider', '#d9e0d7'),
        fg: get('--fg', '#151d18'),
        muted: get('--muted', '#5a685f'),
        primary: get('--primary', '#1f6f54'),
        success: get('--success', '#1b7f4d'),
        warning: get('--warning', '#b56d09')
      };
    }

    function drawLimb(ctx, x1, y1, x2, y2, w, color) {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    function drawJoint(ctx, x, y, r, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawGlow(ctx, x, y, r, color, alpha = 0.2) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function renderCanvasDemo(canvas, type, tSec, labelEl) {
      if (!canvas) return { phase: '' };
      const ctx = canvas.getContext('2d');
      const W = canvas.width;
      const H = canvas.height;
      const c = getThemeColors();
      const s = W / 320; // crisp normalized scale (base 320x200)

      ctx.clearRect(0, 0, W, H);
      // Soft backdrop gradient
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, c.card);
      grad.addColorStop(1, c.bg);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Perspective floor mat
      const fy = 166 * s;
      ctx.fillStyle = c.border;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.ellipse(W * 0.5, fy + 4 * s, 118 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      drawLimb(ctx, 36 * s, fy, 284 * s, fy, 2 * s, c.border);

      // Normalized cycle k in [0..1]
      const cycle = (Math.sin(tSec * 2.1 - Math.PI / 2) + 1) / 2;
      const wave = Math.sin(tSec * 2.2);
      const fastWave = Math.sin(tSec * 4.2);

      let phaseText = 'Esegui con controllo';
      ctx.save();
      ctx.scale(s, s);

      const FG = c.fg;
      const PR = c.primary;
      const MU = c.muted;

      switch (type) {
        case 'squat': {
          phaseText = cycle > 0.55 ? 'Scendi · Inspira' : 'Spingi su · Espira';
          const hipY = 104 + cycle * 28;
          const kneeX = 160 - 20 - cycle * 14;
          const kneeX2 = 160 + 20 + cycle * 14;
          const kneeY = 132 + cycle * 8;
          const shoulderY = hipY - 48 + cycle * 8;
          const torsoLean = cycle * 16;
          drawGlow(ctx, 160, hipY, 20, PR, 0.16 + cycle * 0.12);
          drawLimb(ctx, 140, 164, kneeX, kneeY, 9, FG);
          drawLimb(ctx, kneeX, kneeY, 152, hipY, 9, FG);
          drawLimb(ctx, 180, 164, kneeX2, kneeY, 9, FG);
          drawLimb(ctx, kneeX2, kneeY, 168, hipY, 9, FG);
          drawLimb(ctx, 160, hipY, 160 + torsoLean * 0.3, shoulderY, 11, FG);
          drawLimb(ctx, 160 + torsoLean * 0.3, shoulderY + 4, 210 + cycle * 10, shoulderY + 10 - cycle * 10, 7, PR);
          drawJoint(ctx, 160 + torsoLean * 0.4, shoulderY - 16, 12, PR);
          break;
        }
        case 'lunge': {
          phaseText = cycle > 0.5 ? 'Carica gamba' : 'Spinta in alto';
          const drop = cycle * 22;
          const hipY = 102 + drop;
          const shY = hipY - 48;
          drawGlow(ctx, 188, hipY + 18, 22, PR, 0.16);
          // Front leg
          drawLimb(ctx, 198, 164, 202, 130 + drop * 0.3, 9, FG);
          drawLimb(ctx, 202, 130 + drop * 0.3, 162, hipY, 9, FG);
          // Back leg
          drawLimb(ctx, 108, 164, 128, 142 + drop * 0.7, 9, MU);
          drawLimb(ctx, 128, 142 + drop * 0.7, 154, hipY, 9, MU);
          // Torso & twisting arms
          drawLimb(ctx, 158, hipY, 160, shY, 11, FG);
          drawLimb(ctx, 160 - 26 * Math.cos(wave * 0.7), shY + 8 - wave * 4, 160 + 26 * Math.cos(wave * 0.7), shY + 8 + wave * 4, 7, PR);
          drawJoint(ctx, 160, shY - 15, 11.5, PR);
          break;
        }
        case 'hinge': {
          phaseText = cycle > 0.5 ? 'Inclina avanti · Equilibrio' : 'Torna su · Glutei';
          const ang = cycle * 1.15; // radians
          const hipX = 160, hipY = 104;
          const tx = hipX + Math.sin(ang) * 52;
          const ty = hipY - Math.cos(ang) * 52;
          const lx = hipX - Math.sin(ang) * 54;
          const ly = hipY + Math.cos(ang) * 20 - Math.sin(ang) * 26;
          drawGlow(ctx, hipX, hipY, 20, PR, 0.18);
          drawLimb(ctx, hipX, 164, hipX, hipY, 9, FG); // standing leg
          drawLimb(ctx, hipX, hipY, lx, ly, 8.5, PR); // floating back leg
          drawLimb(ctx, hipX, hipY, tx, ty, 11, FG); // torso
          drawLimb(ctx, tx, ty + 6, tx + 6, ty + 42, 6.5, PR); // arms down
          drawJoint(ctx, tx + Math.sin(ang) * 14, ty - Math.cos(ang) * 14, 11, PR);
          break;
        }
        case 'pelvic': {
          phaseText = wave > 0 ? 'Bacino in retroversione' : 'Bacino neutro';
          const tilt = wave * 0.25;
          const hipX = 152, hipY = 106;
          const shX = hipX + 24, shY = 58;
          drawLimb(ctx, 146, 164, hipX, hipY, 9, FG);
          drawLimb(ctx, 162, 164, hipX + 8, hipY, 9, FG);
          drawLimb(ctx, hipX, hipY, shX, shY, 11, FG);
          // Pelvis guide bar
          ctx.save();
          ctx.translate(hipX, hipY);
          ctx.rotate(tilt);
          drawLimb(ctx, -20, 0, 20, 0, 8, PR);
          drawGlow(ctx, 0, 0, 18, PR, 0.25);
          ctx.restore();
          drawJoint(ctx, shX + 8, shY - 14, 11, PR);
          drawLimb(ctx, shX, shY + 6, shX + 12, hipY - 4, 6.5, MU);
          break;
        }
        case 'openbook': {
          phaseText = cycle > 0.5 ? 'Apri il petto · Espira' : 'Richiudi piano';
          const hipX = 192, hipY = 148;
          drawLimb(ctx, 112, 152, hipX, hipY, 10, FG); // torso lying
          drawLimb(ctx, hipX, hipY, 224, 126, 9, FG); // knee bent
          drawLimb(ctx, 224, 126, 240, 162, 8.5, FG); // shin
          drawJoint(ctx, 100, 148, 11, PR); // head
          const armAng = -0.25 - cycle * 2.4;
          const ax = 128 + Math.cos(armAng) * 58;
          const ay = 148 + Math.sin(armAng) * 58;
          drawGlow(ctx, 128, 148, 18, PR, 0.18 + cycle * 0.15);
          drawLimb(ctx, 128, 148, ax, ay, 8, PR);
          break;
        }
        case 'hip90': {
          phaseText = wave > 0 ? 'Ruota ginocchia a destra' : 'Ruota ginocchia a sinistra';
          const shift = wave * 28;
          drawLimb(ctx, 160, 138, 160, 82, 11, FG);
          drawJoint(ctx, 160, 68, 11, PR);
          drawGlow(ctx, 160, 138, 22, PR, 0.18);
          // Legs shifting smoothly
          drawLimb(ctx, 152, 138, 116 + shift * 0.7, 132 - Math.abs(wave) * 18, 9, PR);
          drawLimb(ctx, 116 + shift * 0.7, 132 - Math.abs(wave) * 18, 98 + shift, 162, 8.5, PR);
          drawLimb(ctx, 168, 138, 206 + shift * 0.7, 132 - Math.abs(wave) * 18, 9, FG);
          drawLimb(ctx, 206 + shift * 0.7, 132 - Math.abs(wave) * 18, 224 + shift, 162, 8.5, FG);
          break;
        }
        case 'wallangel': {
          phaseText = cycle > 0.5 ? 'Sali a Y · Espira' : 'Scendi a W · Inspira';
          drawLimb(ctx, 160, 112, 160, 62, 11, FG);
          drawLimb(ctx, 160, 112, 142, 164, 9, FG);
          drawLimb(ctx, 160, 112, 178, 164, 9, FG);
          drawJoint(ctx, 160, 48, 11, PR);
          const slide = cycle * 26;
          drawGlow(ctx, 160, 64, 24, PR, 0.14);
          drawLimb(ctx, 160, 68, 128, 72 - slide * 0.5, 7.5, PR);
          drawLimb(ctx, 128, 72 - slide * 0.5, 118 + cycle * 6, 48 - slide, 7.5, PR);
          drawLimb(ctx, 160, 68, 192, 72 - slide * 0.5, 7.5, PR);
          drawLimb(ctx, 192, 72 - slide * 0.5, 202 - cycle * 6, 48 - slide, 7.5, PR);
          break;
        }
        case 'wrist': {
          phaseText = wave > 0 ? 'Chiudi / Ruota' : 'Apri / Allunga';
          const rx = Math.cos(tSec * 2.8) * 16;
          const ry = Math.sin(tSec * 2.8) * 16;
          drawGlow(ctx, 160, 100, 38, PR, 0.15 + cycle * 0.12);
          ctx.strokeStyle = c.border; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(160, 100, 42, 0, Math.PI * 2); ctx.stroke();
          drawLimb(ctx, 78, 104, 138, 100, 10, FG);
          drawLimb(ctx, 242, 104, 182, 100, 10, FG);
          drawJoint(ctx, 160 + rx * 0.6, 100 + ry * 0.6, 15, PR);
          drawJoint(ctx, 160 - rx * 0.6, 100 - ry * 0.6, 9, FG);
          break;
        }
        case 'bridge': {
          phaseText = cycle > 0.5 ? 'Spingi i glutei in alto' : 'Scendi piano';
          const lift = cycle * 30;
          drawJoint(ctx, 84, 152, 10.5, PR);
          drawLimb(ctx, 96, 156, 166, 156 - lift, 11, PR);
          drawGlow(ctx, 166, 156 - lift, 22, PR, 0.18 + cycle * 0.15);
          drawLimb(ctx, 166, 156 - lift, 212, 118 - lift * 0.3, 9.5, FG);
          drawLimb(ctx, 212, 118 - lift * 0.3, 232, 164, 9, FG);
          break;
        }
        case 'pushup': {
          phaseText = cycle > 0.5 ? 'Scendi controllato' : 'Spingi forte';
          const drop = cycle * 26;
          drawLimb(ctx, 106, 98 + drop, 236, 158, 11, PR);
          drawJoint(ctx, 92, 90 + drop, 10.5, PR);
          drawLimb(ctx, 118, 104 + drop, 116, 162, 8.5, FG);
          break;
        }
        case 'plank': {
          phaseText = 'Mantieni linea dritta · Respira';
          const breathe = wave * 2.5;
          drawGlow(ctx, 164, 128, 28, PR, 0.14 + cycle * 0.1);
          drawLimb(ctx, 98, 118 + breathe, 240, 156, 11, PR);
          drawJoint(ctx, 84, 112 + breathe, 10.5, PR);
          drawLimb(ctx, 116, 122 + breathe, 112, 160, 8.5, FG);
          drawLimb(ctx, 112, 160, 134, 160, 8, FG);
          break;
        }
        case 'superman': {
          phaseText = cycle > 0.5 ? 'Solleva scapole e gambe' : 'Rilassa';
          const lift = cycle * 18;
          drawLimb(ctx, 74, 144 - lift, 126, 154 - lift * 0.3, 7.5, PR);
          drawJoint(ctx, 128, 142 - lift * 0.5, 10, PR);
          drawLimb(ctx, 130, 156, 198, 156, 11, FG);
          drawLimb(ctx, 198, 156, 248, 142 - lift, 8.5, PR);
          break;
        }
        case 'deadbug': {
          phaseText = wave > 0 ? 'Stendi braccio/gamba opposti' : 'Rientra al centro';
          const ext = Math.max(0, wave);
          drawJoint(ctx, 96, 150, 10, PR);
          drawLimb(ctx, 108, 156, 186, 156, 11, FG);
          drawGlow(ctx, 148, 152, 22, PR, 0.18);
          drawLimb(ctx, 126, 154, 126 - ext * 54, 96 + ext * 38, 7.5, PR);
          drawLimb(ctx, 186, 154, 192 + ext * 44, 118 + ext * 26, 8.5, PR);
          drawLimb(ctx, 186, 154, 188, 114, 8, FG);
          drawLimb(ctx, 188, 114, 218, 114, 8, FG);
          break;
        }
        case 'birddog': {
          phaseText = wave > 0 ? 'Allunga in linea dritta' : 'Cambio lato';
          const ext = (wave + 1) / 2;
          drawJoint(ctx, 110, 96, 10, PR);
          drawLimb(ctx, 122, 108, 196, 108, 11, FG);
          drawLimb(ctx, 126, 108, 126, 162, 8.5, FG);
          drawLimb(ctx, 192, 108, 192, 162, 8.5, FG);
          drawLimb(ctx, 122, 106, 122 - 44 * ext, 106 - 6 * ext, 7.5, PR);
          drawLimb(ctx, 196, 108, 196 + 52 * ext, 108 - 6 * ext, 8.5, PR);
          break;
        }
        case 'crunch': {
          phaseText = wave > 0 ? 'Ruota il petto · Espira' : 'Controllo al centro';
          const r = cycle * 20;
          drawJoint(ctx, 102 + r * 0.6, 124 - r * 0.5, 10.5, PR);
          drawLimb(ctx, 112 + r * 0.5, 134 - r * 0.3, 168, 156, 11, PR);
          drawLimb(ctx, 168, 156, 206, 116 + wave * 12, 9, FG);
          drawLimb(ctx, 206, 116 + wave * 12, 238, 150, 8.5, FG);
          break;
        }
        case 'catcow': {
          phaseText = wave > 0 ? 'Gatto · Curva su · Espira' : 'Mucca · Inarca · Inspira';
          const arch = wave * 28;
          drawJoint(ctx, 106, 100 - arch * 0.25, 10.5, PR);
          drawLimb(ctx, 120, 116, 120, 164, 8.5, FG);
          drawLimb(ctx, 204, 116, 204, 164, 8.5, FG);
          ctx.strokeStyle = PR; ctx.lineWidth = 10; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(120, 116);
          ctx.quadraticCurveTo(162, 112 - arch, 204, 116);
          ctx.stroke();
          break;
        }
        case 'childpose': {
          phaseText = cycle > 0.5 ? 'Inspira nella schiena' : 'Rilassa le spalle';
          const breathe = wave * 5;
          drawGlow(ctx, 158, 136, 36, PR, 0.14 + cycle * 0.1);
          ctx.strokeStyle = PR; ctx.lineWidth = 10; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(92, 154);
          ctx.lineTo(176, 154);
          ctx.quadraticCurveTo(212, 152, 214, 128 - breathe);
          ctx.quadraticCurveTo(212, 112 - breathe, 178, 118 - breathe);
          ctx.lineTo(118, 150);
          ctx.stroke();
          drawJoint(ctx, 104, 140, 10, PR);
          break;
        }
        case 'breathe': {
          const insp = Math.sin(tSec * 1.2) > 0;
          phaseText = insp ? 'Inspira dal naso (4s)' : 'Espira dalla bocca (6s)';
          const r = 24 + cycle * 38;
          drawGlow(ctx, 160, 98, r + 14, PR, 0.12);
          drawGlow(ctx, 160, 98, r, PR, 0.24);
          drawJoint(ctx, 160, 98, 16 + cycle * 6, PR);
          break;
        }
        case 'twist_floor': {
          phaseText = wave > 0 ? 'Ginocchia a destra' : 'Ginocchia a sinistra';
          drawJoint(ctx, 90, 148, 10, PR);
          drawLimb(ctx, 104, 154, 176, 154, 11, FG);
          drawLimb(ctx, 176, 154, 198, 116 + wave * 18, 9, PR);
          drawLimb(ctx, 198, 116 + wave * 18, 232, 148, 8.5, PR);
          break;
        }
        case 'twist': {
          const isFast = demoState.currentPlayerExplosive;
          const w = isFast ? fastWave : wave;
          phaseText = w > 0 ? 'Ruota verso destra' : 'Ruota verso sinistra';
          drawLimb(ctx, 160, 112, 140, 164, 9, FG);
          drawLimb(ctx, 160, 112, 180, 164, 9, FG);
          drawLimb(ctx, 160, 112, 160, 62, 11, FG);
          drawGlow(ctx, 160, 74, 24, PR, 0.18);
          const span = 44 * Math.cos(w * 0.9);
          drawLimb(ctx, 160 - span, 74 + w * 8, 160 + span, 74 - w * 8, 8, PR);
          drawJoint(ctx, 160, 48, 11.5, PR);
          // Rotation arc guide
          ctx.strokeStyle = c.warning; ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(160, 74, 48, Math.PI * 0.15, Math.PI * 0.85, false);
          ctx.stroke();
          break;
        }
        default: { // bob_stand
          phaseText = cycle > 0.5 ? 'Sali sulle punte / Attiva' : 'Rilassa con controllo';
          const lift = cycle * 12;
          drawLimb(ctx, 160, 108 - lift, 144, 162 - lift * 0.2, 9, FG);
          drawLimb(ctx, 160, 108 - lift, 176, 162 - lift * 0.2, 9, FG);
          drawLimb(ctx, 160, 108 - lift, 160, 60 - lift, 11, FG);
          drawLimb(ctx, 160, 70 - lift, 128, 92 - lift, 7.5, PR);
          drawLimb(ctx, 160, 70 - lift, 192, 92 - lift, 7.5, PR);
          drawJoint(ctx, 160, 46 - lift, 11.5, PR);
          break;
        }
      }

      ctx.restore();
      if (labelEl) labelEl.textContent = phaseText;
    }

    function demoTick(ts) {
      if (!demoState.lastTs) demoState.lastTs = ts;
      const dt = Math.min(0.05, (ts - demoState.lastTs) / 1000);
      demoState.lastTs = ts;
      if (!demoState.paused) demoState.phaseTime += dt * demoState.speed;

      const pCanvas = document.getElementById('playerDemoCanvas');
      if (demoState.isPlayerActive && demoState.isPlayerActive() && pCanvas && !pCanvas.classList.contains('hidden')) {
        renderCanvasDemo(pCanvas, demoState.currentPlayerType, demoState.phaseTime, document.getElementById('demoPhaseBadge'));
      }
      const dCanvas = document.getElementById('exDetailCanvas');
      const dModal = document.getElementById('exDetailModal');
      if (dCanvas && dModal && !dModal.classList.contains('hidden') && !dCanvas.classList.contains('hidden') && demoState.currentDetailType) {
        renderCanvasDemo(dCanvas, demoState.currentDetailType, demoState.phaseTime, null);
      }

      if ((demoState.isPlayerActive && demoState.isPlayerActive()) || (dModal && !dModal.classList.contains('hidden'))) {
        demoState.rafId = requestAnimationFrame(demoTick);
      } else {
        demoState.rafId = null;
        demoState.lastTs = 0;
      }
    }

    function ensureDemoLoop() {
      if (!demoState.rafId) {
        demoState.lastTs = 0;
        demoState.rafId = requestAnimationFrame(demoTick);
      }
    }

    
export function redrawAllDemos() {
  const pCanvas = document.getElementById('playerDemoCanvas');
  if (demoState.isPlayerActive && demoState.isPlayerActive() && pCanvas && !pCanvas.classList.contains('hidden')) {
    renderCanvasDemo(pCanvas, demoState.currentPlayerType, demoState.phaseTime, document.getElementById('demoPhaseBadge'));
  }
  const dCanvas = document.getElementById('exDetailCanvas');
  if (dCanvas && demoState.currentDetailType) {
    renderCanvasDemo(dCanvas, demoState.currentDetailType, demoState.phaseTime, null);
  }
}

export { renderCanvasDemo, ensureDemoLoop };

export function getExerciseSvg(type) {
      const floor = `<line x1="18" y1="120" x2="142" y2="120" stroke="var(--divider)" stroke-width="2" stroke-linecap="round"/>`;
      const s = 'stroke="var(--fg)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"';
      const p = 'stroke="var(--primary)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"';
      const head = (cx, cy, r = 8.5) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--primary)" opacity="0.92"/>`;

      switch (type) {
        case 'squat':
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            <g class="ex-anim-squat">
              ${head(80, 28)}
              <line x1="80" y1="39" x2="80" y2="74" ${s}/>
              <line x1="80" y1="48" x2="108" y2="56" ${p}/>
              <line x1="80" y1="48" x2="54" y2="58" ${s}/>
              <path d="M80 74 L62 96 L64 118" ${s}/>
              <path d="M80 74 L98 96 L96 118" ${s}/>
            </g></svg>`;
        case 'lunge':
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            <g class="ex-anim-bob">
              ${head(76, 30)}
              <line x1="76" y1="41" x2="76" y2="76" ${s}/>
              <path d="M52 54 L102 50" ${p} class="ex-anim-twist"/>
              <path d="M76 76 L102 88 L104 118" ${s}/>
              <path d="M76 76 L50 100 L36 118" ${s}/>
            </g></svg>`;
        case 'hinge':
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            <line x1="82" y1="76" x2="82" y2="118" ${s}/>
            <g class="ex-anim-hinge">
              ${head(82, 32)}
              <line x1="82" y1="43" x2="82" y2="76" ${s}/>
              <line x1="82" y1="52" x2="82" y2="82" ${p}/>
              <line x1="82" y1="76" x2="56" y2="110" ${p}/>
            </g></svg>`;
        case 'pelvic':
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            <line x1="80" y1="76" x2="72" y2="117" ${s}/>
            <line x1="80" y1="76" x2="90" y2="117" ${s}/>
            <g class="ex-anim-pelvic">
              <line x1="66" y1="76" x2="94" y2="76" stroke="var(--primary)" stroke-width="6" stroke-linecap="round"/>
              <line x1="80" y1="76" x2="92" y2="42" ${s}/>
              ${head(96, 30)}
              <line x1="90" y1="50" x2="108" y2="72" ${s}/>
            </g></svg>`;
        case 'openbook':
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            ${head(42, 102, 7.5)}
            <line x1="50" y1="106" x2="100" y2="106" ${s}/>
            <path d="M100 106 L122 86 L130 116" ${s}/>
            <line x1="72" y1="104" x2="110" y2="104" ${p} class="ex-anim-openbook"/>
          </svg>`;
        case 'hip90':
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            ${head(80, 42)}
            <line x1="80" y1="53" x2="80" y2="92" ${s}/>
            <g class="ex-anim-hip90">
              <path d="M80 92 L50 96 L46 117" ${p}/>
              <path d="M80 92 L112 96 L116 117" ${s}/>
            </g></svg>`;
        case 'wallangel':
          return `<svg viewBox="0 0 160 135" class="ex-svg">
            <line x1="28" y1="18" x2="132" y2="18" stroke="var(--divider)" stroke-width="2" stroke-dasharray="4 4"/>
            ${floor}
            ${head(80, 38)}
            <line x1="80" y1="49" x2="80" y2="86" ${s}/>
            <line x1="80" y1="86" x2="68" y2="118" ${s}/>
            <line x1="80" y1="86" x2="92" y2="118" ${s}/>
            <g class="ex-anim-arm-slide">
              <path d="M80 54 L54 62 L52 38" ${p}/>
              <path d="M80 54 L106 62 L108 38" ${p}/>
            </g></svg>`;
        case 'wrist':
          return `<svg viewBox="0 0 160 135" class="ex-svg">
            <circle cx="80" cy="68" r="34" fill="var(--primary)" opacity="0.1"/>
            <g class="ex-anim-wrist">
              <line x1="40" y1="68" x2="72" y2="68" ${s}/>
              <line x1="120" y1="68" x2="88" y2="68" ${s}/>
              <circle cx="80" cy="68" r="10" fill="var(--primary)"/>
            </g>
            <text x="80" y="122" text-anchor="middle" fill="var(--muted)" font-size="12">Ruota lentamente</text>
          </svg>`;
        case 'bridge':
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            <g class="ex-anim-bridge">
              ${head(32, 108, 8)}
              <line x1="40" y1="112" x2="86" y2="108" ${p}/>
              <path d="M86 108 L114 88 L128 117" ${s}/>
            </g></svg>`;
        case 'pushup':
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            <g class="ex-anim-pushup">
              ${head(38, 66, 8)}
              <line x1="46" y1="73" x2="124" y2="112" ${p}/>
              <line x1="54" y1="78" x2="52" y2="117" ${s}/>
            </g></svg>`;
        case 'plank':
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            <g class="ex-anim-bob">
              ${head(36, 80, 8)}
              <line x1="44" y1="86" x2="126" y2="110" ${p}/>
              <path d="M54 88 L50 115 L64 115" ${s}/>
            </g></svg>`;
        case 'superman':
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            <g class="ex-anim-superman">
              <line x1="26" y1="98" x2="54" y2="104" ${p}/>
              ${head(56, 94, 7.5)}
              <path d="M58 104 Q84 114 112 104" ${s}/>
              <line x1="112" y1="104" x2="136" y2="95" ${p}/>
            </g></svg>`;
        case 'deadbug':
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            ${head(42, 108, 7.5)}
            <line x1="50" y1="113" x2="100" y2="113" ${s}/>
            <line x1="60" y1="112" x2="56" y2="70" ${p} class="ex-anim-twist"/>
            <path d="M100 113 L100 84 L126 84" ${s}/>
            <path d="M100 113 L106 82 L134 68" ${p} class="ex-anim-bob"/>
          </svg>`;
        case 'birddog':
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            ${head(50, 74, 7.5)}
            <line x1="58" y1="82" x2="106" y2="82" ${s}/>
            <line x1="62" y1="82" x2="62" y2="118" ${s}/>
            <line x1="104" y1="82" x2="104" y2="118" ${s}/>
            <line x1="58" y1="80" x2="26" y2="72" ${p} class="ex-anim-bob"/>
            <line x1="106" y1="82" x2="138" y2="74" ${p} class="ex-anim-bob"/>
          </svg>`;
        case 'crunch':
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            <g class="ex-anim-crunch">
              ${head(48, 86, 7.5)}
              <line x1="56" y1="94" x2="88" y2="112" ${p}/>
            </g>
            <path d="M88 112 L112 88 L130 112" ${s}/>
          </svg>`;
        case 'catcow':
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            ${head(48, 72, 7.5)}
            <line x1="56" y1="86" x2="56" y2="117" ${s}/>
            <line x1="108" y1="86" x2="108" y2="117" ${s}/>
            <path d="M56 84 Q82 58 108 84" ${p} class="ex-anim-cat"/>
          </svg>`;
        case 'childpose':
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            <g class="ex-anim-bob">
              <path d="M36 112 L88 112 Q108 112 114 96 Q116 84 96 86 Q76 88 52 108" ${p}/>
              ${head(42, 102, 7.5)}
            </g></svg>`;
        case 'breathe':
          return `<svg viewBox="0 0 160 135" class="ex-svg">
            <circle cx="80" cy="64" r="34" fill="var(--primary)" opacity="0.16" class="ex-anim-pulse-circle"/>
            <circle cx="80" cy="64" r="22" fill="var(--primary)" opacity="0.26" class="ex-anim-pulse-circle"/>
            <circle cx="80" cy="64" r="9" fill="var(--primary)"/>
            <text x="80" y="122" text-anchor="middle" fill="var(--muted)" font-size="12">4s inspira · 6s espira</text>
          </svg>`;
        case 'twist_floor':
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            ${head(38, 106, 7.5)}
            <line x1="46" y1="112" x2="96" y2="112" ${s}/>
            <path d="M96 112 L106 86 L128 102" ${p} class="ex-anim-hip90"/>
          </svg>`;
        case 'twist':
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            <line x1="80" y1="84" x2="66" y2="117" ${s}/>
            <line x1="80" y1="84" x2="94" y2="117" ${s}/>
            <g class="ex-anim-twist">
              ${head(80, 34)}
              <line x1="80" y1="45" x2="80" y2="84" ${s}/>
              <line x1="52" y1="60" x2="108" y2="60" ${p}/>
            </g></svg>`;
        default: // bob_stand
          return `<svg viewBox="0 0 160 135" class="ex-svg">${floor}
            <g class="ex-anim-bob">
              ${head(80, 28)}
              <line x1="80" y1="39" x2="80" y2="78" ${s}/>
              <line x1="80" y1="48" x2="62" y2="68" ${p}/>
              <line x1="80" y1="48" x2="98" y2="68" ${p}/>
              <line x1="80" y1="78" x2="72" y2="116" ${s}/>
              <line x1="80" y1="78" x2="88" y2="116" ${s}/>
            </g></svg>`;
      }
    }
