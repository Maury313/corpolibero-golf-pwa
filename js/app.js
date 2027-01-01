// CorpoLibero Golf PWA — Main Application Controller
import {
  CATEGORY_LABELS,
  EXERCISES,
  EX_MAP,
  GOLF_GOALS,
  GOAL_MAP,
  DEFAULT_ROUTINES,
  PROGRESSION_LEVELS,
  INTENSITY_PRESETS,
  getYoutubeTutorialUrl,
  parseEmbedVideoUrl
} from './data.js';
import { saveVideoBlob, loadAllVideoIdsAndUrls, deleteVideoBlob } from './db.js';
import {
  ensureAudioCtx,
  chimeCountdown,
  chimeWorkStart,
  chimeRestStart,
  chimeHalfway,
  chimeComplete,
  createVoiceCoach
} from './voice.js';
import { demoState, ensureDemoLoop, redrawAllDemos, getExerciseSvg, isWebGLAvailable, setDemoCameraPreset, handleDemoResize } from './demo.js';

const STORAGE_KEY = 'corpolibero_golf_pwa_v1';
const RING_CIRC = 2 * Math.PI * 52;

const escapeHtml = str =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function loadState() {
  const defaultGoals = ['rotazione', 'distanza', 'stabilita', 'schiena'];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      const validGoals = Array.isArray(p.selectedGoals) ? p.selectedGoals.filter(id => GOAL_MAP[id]) : defaultGoals;
      const needsV4Upgrade = !p.v4Migrated;
      const needsV6Upgrade = !p.v6Migrated;
      const needsV8Upgrade = !p.v8Migrated;
      const needsV11Upgrade = !p.v11Migrated;
      const hist = Array.isArray(p.history) ? p.history : [];
      const earliestTs = hist.length > 0 ? Math.min(...hist.map(h => Number(h.ts) || Date.now())) : Date.now();
      return {
        theme: p.theme || 'auto',
        intensity: p.intensity || 'equilibrato',
        lowImpact: Boolean(p.lowImpact),
        audio: p.audio !== undefined ? Boolean(p.audio) : true,
        voiceEnabled: p.voiceEnabled !== undefined ? Boolean(p.voiceEnabled) : true,
        voiceEngine: needsV6Upgrade ? 'isabella' : (p.voiceEngine || 'isabella'),
        voiceStyle: needsV4Upgrade ? 'motivante' : (p.voiceStyle || 'motivante'),
        voiceRate: needsV4Upgrade ? 1.0 : (Number(p.voiceRate) || 1.0),
        voiceURI: p.voiceURI || '',
        weeklyGoal: Number(p.weeklyGoal) || 4,
        selectedGoals: validGoals.length > 0 ? validGoals : defaultGoals,
        showPlan: p.showPlan !== undefined ? Boolean(p.showPlan) : true,
        onboarded: Boolean(p.onboarded),
        preferRealVideo: needsV4Upgrade ? false : Boolean(p.preferRealVideo),
        v4Migrated: true,
        v6Migrated: true,
        v8Migrated: true,
        v11Migrated: true,
        autoWarmup: needsV11Upgrade ? true : (p.autoWarmup !== undefined ? Boolean(p.autoWarmup) : true),
        autoCooldown: needsV8Upgrade || needsV11Upgrade ? true : (p.autoCooldown !== undefined ? Boolean(p.autoCooldown) : true),
        progMode: p.progMode === 'manual' ? 'manual' : 'auto',
        programStartTs: Number(p.programStartTs) || earliestTs,
        manualLevel: Math.max(1, Math.min(4, Number(p.manualLevel) || 1)),
        manualWeek: Math.max(1, Math.min(4, Number(p.manualWeek) || 1)),
        installDismissed: Boolean(p.installDismissed),
        videoLinks: p.videoLinks && typeof p.videoLinks === 'object' ? p.videoLinks : {},
        customRoutines: Array.isArray(p.customRoutines) ? p.customRoutines : [],
        history: hist
      };
    }
  } catch { /* ignore */ }
  return {
    theme: 'auto',
    intensity: 'equilibrato',
    lowImpact: false,
    audio: true,
    voiceEnabled: true,
    voiceEngine: 'isabella',
    voiceStyle: 'motivante',
    voiceRate: 1.0,
    voiceURI: '',
    weeklyGoal: 4,
    selectedGoals: defaultGoals,
    showPlan: true,
    onboarded: false,
    preferRealVideo: false,
    v4Migrated: true,
    v6Migrated: true,
    v8Migrated: true,
    v11Migrated: true,
    autoWarmup: true,
    autoCooldown: true,
    progMode: 'auto',
    programStartTs: Date.now(),
    manualLevel: 1,
    manualWeek: 1,
    installDismissed: false,
    videoLinks: {},
    customRoutines: [],
    history: []
  };
}

const state = loadState();
const saveState = () => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
};

const coach = createVoiceCoach(() => state, escapeHtml);

// Runtime video blob URLs hydrated from IndexedDB
let customVideoUrls = {};
let routineFilter = 'tutti';
let exCatFilter = 'tutti';
let exSearchQuery = '';
let builderSelected = [];
let previewRoutine = null;
let previewRounds = 1;
let currentDetailExId = null;
let draftGoals = [];
let deferredInstallPrompt = null;

const player = {
  active: false,
  paused: false,
  routine: null,
  steps: [],
  index: 0,
  remaining: 0,
  stepTotal: 0,
  elapsedSec: 0,
  intervalId: null,
  effort: 'Ottimo',
  halfwayChimed: false
};
demoState.isPlayerActive = () => player.active;

/* =====================================================================
   THEME & PWA INSTALL
   ===================================================================== */
function applyTheme() {
  const root = document.documentElement;
  if (state.theme === 'dark' || state.theme === 'light') {
    root.setAttribute('data-theme', state.theme);
  } else {
    root.removeAttribute('data-theme');
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    const isDark = root.getAttribute('data-theme') === 'dark' ||
      (!root.hasAttribute('data-theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    metaTheme.setAttribute('content', isDark ? '#0f1412' : '#1f6f54');
  }
  redrawAllDemos();
}

function toggleTheme() {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const currentlyDark = state.theme === 'dark' || (state.theme === 'auto' && prefersDark);
  state.theme = currentlyDark ? 'light' : 'dark';
  saveState();
  applyTheme();
}

function initPwaInstall() {
  const banner = document.getElementById('installBanner');
  const text = document.getElementById('installBannerText');
  const btn = document.getElementById('installAppBtn');
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

  if (isStandalone || state.installDismissed) return;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    text.textContent = ' · Aggiungila alla schermata Home per usarla offline come una vera app.';
    btn.classList.remove('hidden');
    banner.classList.remove('hidden');
  });

  // Gentle iOS Safari instruction
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (isIos && !isStandalone) {
    text.textContent = ' · Su iPhone/iPad: tocca Condividi → Aggiungi alla schermata Home.';
    btn.classList.add('hidden');
    banner.classList.remove('hidden');
  }

  btn.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const res = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    if (res && res.outcome === 'accepted') banner.classList.add('hidden');
  });

  document.getElementById('dismissInstallBtn').addEventListener('click', () => {
    state.installDismissed = true;
    saveState();
    banner.classList.add('hidden');
  });

  window.addEventListener('appinstalled', () => {
    banner.classList.add('hidden');
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshed = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !refreshed) {
        refreshed = true;
        window.location.reload();
      }
    });
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => { reg.update().catch(() => {}); })
      .catch(() => {});
  }
}

/* =====================================================================
   HELPERS
   ===================================================================== */
const getAllRoutines = () => [...DEFAULT_ROUTINES, ...state.customRoutines];
const resolveExercise = id => EX_MAP[id] || null;

const getWarmupRoutine = () => DEFAULT_ROUTINES.find(r => r.id === 'golf_warmup_daily') || null;
const getCooldownRoutine = () => DEFAULT_ROUTINES.find(r => r.id === 'golf_stretching_finale') || null;
const supportsAutoWarmup = (r) => Boolean(r && !r.skipWarmup && !r.isWarmup && !r.isCooldown);
const supportsAutoCooldown = (r) => Boolean(r && !r.isCooldown && r.id !== 'golf_stretching_finale');

function getCurrentProgression() {
  const mode = state.progMode === 'manual' ? 'manual' : 'auto';
  let levelIdx = 0;
  let weekIdx = 0;
  let daysToNextLevel = 28;
  let elapsedDays = 0;

  if (mode === 'manual') {
    levelIdx = Math.max(0, Math.min(PROGRESSION_LEVELS.length - 1, (Number(state.manualLevel) || 1) - 1));
    weekIdx = Math.max(0, Math.min(3, (Number(state.manualWeek) || 1) - 1));
    daysToNextLevel = levelIdx < PROGRESSION_LEVELS.length - 1 ? (4 - weekIdx) * 7 : 0;
  } else {
    const startTs = Number(state.programStartTs) || Date.now();
    elapsedDays = Math.max(0, Math.floor((Date.now() - startTs) / 86400000));
    const totalWeeks = Math.floor(elapsedDays / 7);
    levelIdx = Math.min(PROGRESSION_LEVELS.length - 1, Math.floor(totalWeeks / 4));
    weekIdx = (levelIdx === PROGRESSION_LEVELS.length - 1 && totalWeeks >= 16) ? 3 : (totalWeeks % 4);
    const daysInCycle = elapsedDays % 28;
    daysToNextLevel = levelIdx < PROGRESSION_LEVELS.length - 1 ? (28 - daysInCycle) : 0;
  }

  const lvl = PROGRESSION_LEVELS[levelIdx];
  const wk = lvl.weeks[weekIdx];
  const preset = INTENSITY_PRESETS[state.intensity] || INTENSITY_PRESETS.equilibrato;
  const work = Math.max(30, Math.min(80, wk.work + (preset.deltaWork || 0)));
  const rest = Math.max(10, Math.min(25, wk.rest + (preset.deltaRest || 0)));
  const progressPct = Math.round(((weekIdx + 1) / 4) * 100);

  return {
    mode,
    level: lvl.level,
    levelName: lvl.name,
    levelDesc: lvl.desc,
    week: wk.week,
    weekLabel: wk.label,
    work,
    rest,
    bonusRounds: lvl.bonusRounds || 0,
    daysToNextLevel,
    progressPct,
    isMaxLevel: levelIdx === PROGRESSION_LEVELS.length - 1
  };
}

function getRoutineTiming(r) {
  const prog = getCurrentProgression();
  if (r.isWarmup) {
    return { work: r.workOverride || 30, rest: r.restOverride || 10, rounds: 1 };
  }
  if (r.isCooldown) {
    // Gentle progression for stretching (30s -> 35s -> 40s)
    const stWork = Math.min(40, 30 + (prog.level >= 3 ? 10 : prog.level === 2 ? 5 : 0));
    return { work: stWork, rest: r.restOverride || 10, rounds: 1 };
  }
  if (r.workOverride) {
    const gentleBonus = (prog.week - 1) * 5;
    return {
      work: r.workOverride + gentleBonus,
      rest: r.restOverride !== undefined ? r.restOverride : prog.rest,
      rounds: r.defaultRounds || 1
    };
  }
  return {
    work: prog.work,
    rest: r.restOverride !== undefined ? r.restOverride : prog.rest,
    rounds: (r.defaultRounds || 1) + prog.bonusRounds
  };
}

function estimateRoutineMinutes(r, roundsOverride, includeExtras = false) {
  if (!r) return 0;
  const t = getRoutineTiming(r);
  const rounds = roundsOverride || t.rounds;
  const steps = r.exercises.length * rounds;
  const prepDur = state.voiceEnabled ? 15 : 5;
  const restDur = t.rest > 0 ? (state.voiceEnabled ? Math.max(t.rest, 15) : t.rest) : 0;
  let totalSec = prepDur + steps * t.work + Math.max(0, steps - 1) * restDur;
  if (includeExtras) {
    if (state.autoWarmup && supportsAutoWarmup(r)) {
      const wr = getWarmupRoutine();
      if (wr) totalSec += estimateRoutineMinutes(wr, 1, false) * 60;
    }
    if (state.autoCooldown && supportsAutoCooldown(r)) {
      const cr = getCooldownRoutine();
      if (cr) totalSec += estimateRoutineMinutes(cr, 1, false) * 60;
    }
  }
  return Math.max(1, Math.round(totalSec / 60));
}

function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function computeStreak() {
  const days = new Set(state.history.map(h => h.day));
  if (days.size === 0) return 0;
  let streak = 0;
  const cursor = new Date();
  if (!days.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(dateKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function getWeekStart() {
  const d = new Date();
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + diff);
  return d;
}

function getWeeklyWorkoutsCount() {
  const start = getWeekStart().getTime();
  return state.history.filter(h => new Date(h.ts).getTime() >= start).length;
}

function updateVoiceLabels() {
  const on = Boolean(state.voiceEnabled);
  document.getElementById('headerVoiceLabel').textContent = on ? 'Coach ON' : 'Coach OFF';
  document.getElementById('playerVoiceLabel').textContent = on ? 'Voce ON' : 'Voce OFF';
}

function updateHeaderStats() {
  document.getElementById('headerStreakNum').textContent = computeStreak();
  document.getElementById('weeklyMiniStatus').textContent =
    `${getWeeklyWorkoutsCount()} di ${state.weeklyGoal} sessioni questa settimana`;
  document.getElementById('audioIconOn').classList.toggle('hidden', !state.audio);
  document.getElementById('audioIconOff').classList.toggle('hidden', state.audio);
  document.getElementById('pAudioOn').classList.toggle('hidden', !state.audio);
  document.getElementById('pAudioOff').classList.toggle('hidden', state.audio);
  updateVoiceLabels();
}

function updateGreeting() {
  const hr = new Date().getHours();
  const g = hr < 12 ? 'Buongiorno' : hr < 18 ? 'Buon pomeriggio' : 'Buonasera';
  document.getElementById('greetingLabel').textContent = `${g} · Specifico per il golf, zero attrezzi`;
}

/* =====================================================================
   VIDEO VISUAL SYNC (IndexedDB Blob MP4 > Pasted YouTube/MP4 URL > Live 60fps Canvas)
   ===================================================================== */
function updateVideoModeButtons() {
  const gl = isWebGLAvailable();
  const label = state.preferRealVideo ? (gl ? 'Torna a 3D' : 'Torna ad animazione') : 'YouTube (opz.)';
  const pBtn = document.getElementById('toggleVideoModeBtn');
  const dBtn = document.getElementById('detailVideoModeBtn');
  if (pBtn) pBtn.textContent = label;
  if (dBtn) dBtn.textContent = label;
  const speedBtn = document.getElementById('demoSpeedBtn');
  const pauseBtn = document.getElementById('demoVideoPlayBtn');
  const showCanvasControls = !state.preferRealVideo || !navigator.onLine;
  if (speedBtn) speedBtn.classList.toggle('hidden', !showCanvasControls && !customVideoUrls[player.steps[player.index]?.exercise?.id]);
  if (pauseBtn) pauseBtn.classList.toggle('hidden', !showCanvasControls && !customVideoUrls[player.steps[player.index]?.exercise?.id]);
  document.querySelectorAll('.cam-btn').forEach(b => b.classList.toggle('hidden', !gl || !showCanvasControls));
}

function syncVisual(ex, canvasEl, videoEl, iframeEl, ytLinkEl, modeBadgeEl) {
  if (!ex) return;
  if (ytLinkEl) ytLinkEl.href = getYoutubeTutorialUrl(ex);

  const creditEl = modeBadgeEl ? document.getElementById('playerVideoCredit') : document.getElementById('detailVideoCredit');
  const blobUrl = customVideoUrls[ex.id];
  const savedUrl = state.videoLinks[ex.id];
  const parsedCustom = savedUrl ? parseEmbedVideoUrl(savedUrl) : null;
  const builtinUrl = (state.preferRealVideo && navigator.onLine !== false && ex.defaultVideoId)
    ? `https://www.youtube-nocookie.com/embed/${ex.defaultVideoId}?rel=0&playsinline=1&modestbranding=1`
    : null;

  const setCredit = (msg) => {
    if (!creditEl) return;
    if (msg) {
      creditEl.textContent = msg;
      creditEl.classList.remove('hidden');
    } else {
      creditEl.textContent = '';
      creditEl.classList.add('hidden');
    }
  };

  if (blobUrl) {
    if (iframeEl) { iframeEl.classList.add('hidden'); iframeEl.src = 'about:blank'; }
    canvasEl.classList.add('hidden');
    if (videoEl.src !== blobUrl) videoEl.src = blobUrl;
    videoEl.playbackRate = demoState.speed;
    videoEl.classList.remove('hidden');
    videoEl.play().catch(() => {});
    if (modeBadgeEl) modeBadgeEl.textContent = 'MP4 OFFLINE';
    setCredit('Video personale salvato offline sul dispositivo.');
  } else if (parsedCustom && parsedCustom.kind === 'video') {
    if (iframeEl) { iframeEl.classList.add('hidden'); iframeEl.src = 'about:blank'; }
    canvasEl.classList.add('hidden');
    if (videoEl.src !== parsedCustom.src) videoEl.src = parsedCustom.src;
    videoEl.playbackRate = demoState.speed;
    videoEl.classList.remove('hidden');
    videoEl.play().catch(() => {});
    if (modeBadgeEl) modeBadgeEl.textContent = 'VIDEO URL';
    setCredit('Video personalizzato da URL diretto.');
  } else if (parsedCustom && parsedCustom.kind === 'iframe' && iframeEl) {
    videoEl.pause();
    videoEl.classList.add('hidden');
    canvasEl.classList.add('hidden');
    if (iframeEl.src !== parsedCustom.src) iframeEl.src = parsedCustom.src;
    iframeEl.classList.remove('hidden');
    if (modeBadgeEl) modeBadgeEl.textContent = 'YOUTUBE';
    setCredit('Video personalizzato da YouTube.');
  } else if (builtinUrl && iframeEl) {
    videoEl.pause();
    videoEl.classList.add('hidden');
    canvasEl.classList.add('hidden');
    if (iframeEl.src !== builtinUrl) iframeEl.src = builtinUrl;
    iframeEl.classList.remove('hidden');
    if (modeBadgeEl) modeBadgeEl.textContent = 'VIDEO REALE';
    setCredit(ex.videoAuthor ? `Video reale: ${ex.videoAuthor} (YouTube)` : 'Video dimostrativo reale (YouTube)');
  } else {
    videoEl.pause();
    videoEl.classList.add('hidden');
    if (iframeEl) { iframeEl.classList.add('hidden'); iframeEl.src = 'about:blank'; }
    canvasEl.classList.remove('hidden');
    const gl = isWebGLAvailable();
    if (modeBadgeEl) modeBadgeEl.textContent = gl ? '3D · v11' : '2D · v11';
    setCredit(gl ? 'Modello 3D interattivo: trascina per ruotare 360° o usa i tasti 3/4, Fronte e Lato.' : (navigator.onLine === false ? 'Modalità offline attiva: loop animato 60fps.' : ''));
  }
  updateVideoModeButtons();
}

/* =====================================================================
   NAVIGATION
   ===================================================================== */
function switchTab(tab) {
  ['schede', 'esercizi', 'crea', 'progressi'].forEach(id => {
    document.getElementById(`view-${id}`).classList.toggle('hidden', id !== tab);
  });
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.nav === tab));
  document.querySelectorAll('.mnav-btn').forEach(b => b.classList.toggle('active', b.dataset.nav === tab));
  if (tab === 'schede') renderRoutines();
  if (tab === 'esercizi') renderExercises();
  if (tab === 'crea') renderBuilder();
  if (tab === 'progressi') renderProgress();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* =====================================================================
   MULTI-GOAL WEEKLY PLAN & SCHEDE
   ===================================================================== */
function generateWeeklyPlan() {
  const selected = state.selectedGoals.length > 0 ? state.selectedGoals : ['rotazione', 'distanza'];
  const targetDays = Math.max(2, Math.min(7, Number(state.weeklyGoal) || 4));
  const slots = {
    2: ['Mar', 'Ven'],
    3: ['Lun', 'Mer', 'Ven'],
    4: ['Lun', 'Mer', 'Ven', 'Dom'],
    5: ['Lun', 'Mar', 'Gio', 'Sab', 'Dom'],
    6: ['Lun', 'Mar', 'Mer', 'Ven', 'Sab', 'Dom'],
    7: ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom']
  };
  const days = slots[targetDays] || slots[4];
  let pool = DEFAULT_ROUTINES.filter(r => !state.lowImpact || r.exercises.every(id => EX_MAP[id] && EX_MAP[id].standing));
  if (pool.length === 0) pool = DEFAULT_ROUTINES.slice(0, 1);

  const used = {};
  const covered = Object.fromEntries(selected.map(g => [g, 0]));
  const plan = [];
  let prevType = null;

  for (let i = 0; i < days.length; i++) {
    let best = pool[0];
    let bestScore = -999;
    pool.forEach(r => {
      const matches = (r.goals || []).filter(g => selected.includes(g));
      let sc = 0;
      matches.forEach(g => { sc += covered[g] === 0 ? 12 : 4 / (covered[g] + 1); });
      sc -= (used[r.id] || 0) * 7;
      if (prevType && r.effortType && r.effortType !== prevType) sc += 2.5;
      if (i === days.length - 1 && selected.includes('pregiro') && r.id === 'golf_pregiro') sc += 3;
      if (sc > bestScore) { bestScore = sc; best = r; }
    });
    used[best.id] = (used[best.id] || 0) + 1;
    prevType = best.effortType || null;
    const hitGoals = (best.goals || []).filter(g => selected.includes(g));
    hitGoals.forEach(g => { covered[g] = (covered[g] || 0) + 1; });
    plan.push({ day: days[i], routine: best, hitGoals });
  }
  return plan;
}

function renderGoalsAndPlan() {
  const n = state.selectedGoals.length;
  document.getElementById('activeGoalsCount').textContent = `${n} ${n === 1 ? 'selezionato' : 'selezionati'}`;

  const sel = document.getElementById('goalsSelector');
  sel.innerHTML = GOLF_GOALS.map(g => {
    const active = state.selectedGoals.includes(g.id);
    return `
      <button type="button" data-goal-id="${g.id}" aria-pressed="${active}" class="pill ${active ? 'active' : ''}">
        ${active ? `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>` : ''}
        <span>${escapeHtml(g.label)}</span>
      </button>`;
  }).join('');

  sel.querySelectorAll('[data-goal-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const gid = btn.dataset.goalId;
      const idx = state.selectedGoals.indexOf(gid);
      if (idx >= 0) {
        if (state.selectedGoals.length === 1) return;
        state.selectedGoals.splice(idx, 1);
      } else {
        state.selectedGoals.push(gid);
      }
      saveState();
      renderRoutines();
    });
  });

  document.getElementById('planDaysSelect').value = String(state.weeklyGoal);
  document.getElementById('weeklyPlanSection').classList.toggle('hidden', !state.showPlan);
  document.getElementById('togglePlanBtn').textContent = state.showPlan ? 'Nascondi piano' : 'Mostra piano';
  if (!state.showPlan) return;

  const plan = generateWeeklyPlan();
  const weekStart = getWeekStart().getTime();
  const doneCounts = {};
  state.history.filter(h => new Date(h.ts).getTime() >= weekStart).forEach(h => {
    if (h.routineId) doneCounts[h.routineId] = (doneCounts[h.routineId] || 0) + 1;
  });
  const assigned = {};
  const totalMins = plan.reduce((s, slot) => s + estimateRoutineMinutes(slot.routine, null, true), 0);
  document.getElementById('weeklyPlanSummary').textContent = `${plan.length} giorni · ~${totalMins} min/settimana`;

  const grid = document.getElementById('weeklyPlanGrid');
  grid.innerHTML = plan.map(slot => {
    const rid = slot.routine.id;
    assigned[rid] = (assigned[rid] || 0) + 1;
    const isDone = (doneCounts[rid] || 0) >= assigned[rid];
    const mins = estimateRoutineMinutes(slot.routine, null, true);
    const tags = slot.hitGoals.map(id => GOAL_MAP[id]?.short).filter(Boolean).slice(0, 2).join(' · ');
    return `
      <div class="plan-card ${isDone ? 'done' : ''}">
        <div style="display:flex;flex-direction:column;gap:4px;">
          <div class="flex-between text-xs">
            <strong class="${isDone ? 'text-success' : 'text-primary'}">${slot.day}</strong>
            <span class="muted tabular">${isDone ? 'Fatto' : `${mins} min`}</span>
          </div>
          <p class="text-xs font-semibold">${escapeHtml(slot.routine.title)}</p>
          <p class="text-xs muted truncate">${escapeHtml(tags || slot.routine.tag)}</p>
        </div>
        <button type="button" data-plan-start="${rid}" class="btn btn-sm ${isDone ? 'btn-outline' : 'btn-soft'}" style="width:100%;">
          ${isDone ? 'Ripeti' : 'Avvia'}
        </button>
      </div>`;
  }).join('');

  grid.querySelectorAll('[data-plan-start]').forEach(btn => {
    btn.addEventListener('click', () => {
      const r = DEFAULT_ROUTINES.find(x => x.id === btn.dataset.planStart);
      if (r) startWorkout(r, getRoutineTiming(r).rounds);
    });
  });
}

function renderProgressionCard() {
  const prog = getCurrentProgression();
  const lvlBadge = document.getElementById('progLevelBadge');
  const wkBadge = document.getElementById('progWeekBadge');
  const descEl = document.getElementById('progDesc');
  const statsEl = document.getElementById('progStatsLabel');
  const nextEl = document.getElementById('progNextLabel');
  const barEl = document.getElementById('progBarFill');
  const modeSel = document.getElementById('progModeSelect');
  const lvlSel = document.getElementById('progLevelSelect');
  const wkSel = document.getElementById('progWeekSelect');
  if (!lvlBadge) return;

  lvlBadge.textContent = `Livello ${prog.level} · ${prog.levelName}`;
  wkBadge.textContent = `Settimana ${prog.week}/4`;
  descEl.textContent = `${prog.weekLabel} — ${prog.levelDesc}`;
  statsEl.textContent = `${prog.work}s lavoro · ${prog.rest}s rec.${prog.bonusRounds > 0 ? ` · +${prog.bonusRounds} ${prog.bonusRounds === 1 ? 'giro' : 'giri'}` : ''}`;
  nextEl.textContent = prog.isMaxLevel
    ? 'Livello massimo attivo!'
    : (prog.mode === 'manual' ? 'Avanzamento manuale' : `Livello ${prog.level + 1} tra ${prog.daysToNextLevel} ${prog.daysToNextLevel === 1 ? 'giorno' : 'giorni'}`);
  barEl.style.width = `${prog.progressPct}%`;
  if (modeSel) modeSel.value = prog.mode;
  if (lvlSel) {
    lvlSel.value = String(prog.level);
    lvlSel.classList.toggle('hidden', prog.mode !== 'manual');
  }
  if (wkSel) {
    wkSel.value = String(prog.week);
    wkSel.classList.toggle('hidden', prog.mode !== 'manual');
  }
}

function renderIntensityBar() {
  const prog = getCurrentProgression();
  document.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset.intensity === state.intensity));
  document.getElementById('intensityHint').textContent = `${prog.work}s / ${prog.rest}s`;
  document.getElementById('lowImpactToggle').checked = state.lowImpact;
  document.getElementById('quickStartLabel').textContent = `Pre-giro rapido (${estimateRoutineMinutes(DEFAULT_ROUTINES[0], 1, true)} min)`;
  renderProgressionCard();
}

function renderRoutines() {
  renderIntensityBar();
  document.querySelectorAll('.filter-pill').forEach(b => b.classList.toggle('active', b.dataset.filter === routineFilter));
  updateHeaderStats();
  renderGoalsAndPlan();

  const filtered = getAllRoutines().filter(r => {
    if (state.lowImpact && !r.exercises.every(id => EX_MAP[id] && EX_MAP[id].standing)) return false;
    if (routineFilter === 'tutti') return true;
    if (routineFilter === 'personalizzate') return Boolean(r.isCustom);
    return r.category === routineFilter;
  });

  const matchCount = r => (r.goals || []).filter(g => state.selectedGoals.includes(g)).length;
  filtered.sort((a, b) => matchCount(b) - matchCount(a));

  const grid = document.getElementById('routinesGrid');
  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="card-dashed" style="grid-column:1/-1;">
        <p class="text-sm font-semibold">${routineFilter === 'personalizzate' ? 'Non hai ancora creato schede personalizzate' : 'Nessuna scheda in questa categoria'}</p>
        <p class="text-xs muted" style="margin:6px 0 12px;">Componi la tua routine golf nella sezione Crea.</p>
        <button id="emptyGoCreateBtn" type="button" class="btn btn-primary btn-sm">Crea una scheda</button>
      </div>`;
    const btn = document.getElementById('emptyGoCreateBtn');
    if (btn) btn.addEventListener('click', () => switchTab('crea'));
    return;
  }

  const prog = getCurrentProgression();
  grid.innerHTML = filtered.map(r => {
    const mins = estimateRoutineMinutes(r, null, true);
    const t = getRoutineTiming(r);
    const matched = matchCount(r);
    const firstSvg = (resolveExercise(r.exercises[0]) || {}).svgType || 'twist';
    const phasesLabel = (!r.isWarmup && !r.isCooldown && supportsAutoWarmup(r) && state.autoWarmup && state.autoCooldown) ? ' · Risc.+Stretch' : '';
    return `
      <article class="routine-card" data-routine-id="${r.id}">
        <div>
          <div class="routine-top">
            <div style="min-width:0;">
              <div class="flex-row" style="gap:6px;">
                <span class="badge">${r.isCustom ? 'Personalizzata' : r.tag}</span>
                ${!r.isWarmup && !r.isCooldown ? `<span class="badge tabular">Liv. ${prog.level}</span>` : ''}
                ${matched > 0 ? `<span class="badge badge-primary tabular">${matched} ${matched === 1 ? 'obiettivo' : 'obiettivi'}</span>` : ''}
              </div>
              <h3 class="routine-title">${escapeHtml(r.title)}</h3>
            </div>
            <div class="thumb-box">${getExerciseSvg(firstSvg)}</div>
          </div>
          <p class="routine-desc">${escapeHtml(r.description)}</p>
        </div>
        <div class="routine-foot">
          <div class="meta-row tabular">
            <span>${mins} min</span><span>·</span>
            <span>${r.exercises.length} es.</span><span>·</span>
            <span>${t.rounds} ${t.rounds === 1 ? 'giro' : 'giri'}${phasesLabel}</span>
          </div>
          <button type="button" data-start-id="${r.id}" class="btn btn-primary btn-sm">Inizia</button>
        </div>
      </article>`;
  }).join('');

  grid.querySelectorAll('[data-routine-id]').forEach(card => {
    card.addEventListener('click', (e) => {
      const startBtn = e.target.closest('[data-start-id]');
      const r = getAllRoutines().find(x => x.id === card.dataset.routineId);
      if (!r) return;
      if (startBtn) { e.stopPropagation(); startWorkout(r, getRoutineTiming(r).rounds); }
      else openPreviewModal(r);
    });
  });
}

/* =====================================================================
   PREVIEW MODAL
   ===================================================================== */
function openPreviewModal(routine) {
  previewRoutine = routine;
  previewRounds = getRoutineTiming(routine).rounds;
  renderPreviewContent();
  document.getElementById('previewModal').classList.remove('hidden');
}

function renderPreviewContent() {
  if (!previewRoutine) return;
  const r = previewRoutine;
  const t = getRoutineTiming(r);
  const prog = getCurrentProgression();
  const wuRow = document.getElementById('previewWarmupRow');
  const wuCheck = document.getElementById('previewWarmupCheck');
  const cdRow = document.getElementById('previewCooldownRow');
  const cdCheck = document.getElementById('previewCooldownCheck');
  const canWu = supportsAutoWarmup(r);
  const canCd = supportsAutoCooldown(r);
  if (wuRow) wuRow.classList.toggle('hidden', !canWu);
  if (wuCheck) wuCheck.checked = canWu && Boolean(state.autoWarmup);
  if (cdRow) cdRow.classList.toggle('hidden', !canCd);
  if (cdCheck) cdCheck.checked = canCd && Boolean(state.autoCooldown);
  const wuRoutine = canWu && state.autoWarmup ? getWarmupRoutine() : null;
  const cdRoutine = canCd && state.autoCooldown ? getCooldownRoutine() : null;
  const baseMins = estimateRoutineMinutes(r, previewRounds, false);
  const totalMins = baseMins + (wuRoutine ? estimateRoutineMinutes(wuRoutine, 1, false) : 0) + (cdRoutine ? estimateRoutineMinutes(cdRoutine, 1, false) : 0);

  document.getElementById('previewBadge').textContent = r.isCustom ? 'Personalizzata' : r.tag;
  document.getElementById('previewLevel').textContent = `Liv. ${prog.level} · Sett. ${prog.week}/4`;
  document.getElementById('previewTitle').textContent = r.title;
  document.getElementById('previewDesc').textContent = r.description;
  document.getElementById('previewRoundsVal').textContent = previewRounds;
  const effectiveRest = t.rest > 0 ? (state.voiceEnabled ? Math.max(t.rest, 15) : t.rest) : 0;
  document.getElementById('previewMetaSummary').textContent = `${totalMins} min tot. · ${t.work}s / ${effectiveRest}s`;
  document.getElementById('deleteCustomRoutineBtn').classList.toggle('hidden', !r.isCustom);

  document.getElementById('previewExerciseList').innerHTML = r.exercises.map((id, i) => {
    const ex = resolveExercise(id);
    if (!ex) return '';
    return `
      <div class="preview-ex-item">
        <span class="text-xs muted tabular" style="width:20px;text-align:center;">${i + 1}</span>
        <div class="thumb-box" style="width:50px;height:42px;">${getExerciseSvg(ex.svgType)}</div>
        <div style="min-width:0;flex:1;">
          <p class="text-sm font-medium truncate">${escapeHtml(ex.name)}</p>
          <p class="text-xs muted truncate">${escapeHtml(ex.target)}</p>
        </div>
        <span class="text-xs muted tabular">${t.work}s</span>
      </div>`;
  }).join('');
}

const closePreviewModal = () => {
  document.getElementById('previewModal').classList.add('hidden');
  previewRoutine = null;
};

/* =====================================================================
   EXERCISES LIBRARY
   ===================================================================== */
function renderExercises() {
  document.querySelectorAll('.cat-pill').forEach(b => b.classList.toggle('active', b.dataset.cat === exCatFilter));
  const q = exSearchQuery.trim().toLowerCase();
  const filtered = EXERCISES.filter(e => {
    if (state.lowImpact && !e.standing) return false;
    const matchCat = exCatFilter === 'tutti' || e.category === exCatFilter;
    const matchQ = !q || e.name.toLowerCase().includes(q) || e.target.toLowerCase().includes(q) || e.golf.toLowerCase().includes(q) || e.cue.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const grid = document.getElementById('exercisesGrid');
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="muted text-sm" style="grid-column:1/-1;text-align:center;padding:36px 0;">Nessun esercizio trovato per "${escapeHtml(exSearchQuery)}".</div>`;
    return;
  }

  grid.innerHTML = filtered.map(ex => {
    const hasVideo = Boolean(customVideoUrls[ex.id] || state.videoLinks[ex.id]);
    return `
      <article class="ex-card" data-ex-id="${ex.id}">
        <div class="ex-thumb">${getExerciseSvg(ex.svgType)}</div>
        <div class="ex-info">
          <div class="flex-row" style="gap:5px;">
            <span class="text-xs font-medium text-primary">${CATEGORY_LABELS[ex.category]}</span>
            ${ex.standing ? `<span class="text-xs muted">· In piedi</span>` : ''}
            ${ex.explosive ? `<span class="text-xs text-warning font-medium">· Esplosivo</span>` : ''}
            ${hasVideo ? `<span class="badge badge-success" style="padding:1px 6px;">Mio video</span>` : ''}
          </div>
          <h3 class="text-sm font-semibold truncate">${escapeHtml(ex.name)}</h3>
          <p class="text-xs muted truncate">${escapeHtml(ex.target)}</p>
        </div>
      </article>`;
  }).join('');

  grid.querySelectorAll('[data-ex-id]').forEach(el => {
    el.addEventListener('click', () => {
      const ex = EX_MAP[el.dataset.exId];
      if (!ex) return;
      currentDetailExId = ex.id;
      demoState.currentDetailId = ex.id;
      demoState.currentDetailType = ex.svgType;
      document.getElementById('exDetailCat').textContent = CATEGORY_LABELS[ex.category] + (ex.standing ? ' · In piedi' : ' · A terra');
      document.getElementById('exDetailTitle').textContent = ex.name;
      document.getElementById('exDetailTarget').textContent = ex.target;
      document.getElementById('detailVideoUrlInput').value = state.videoLinks[ex.id] || '';
      document.getElementById('detailVideoRemoveBtn').classList.toggle('hidden', !customVideoUrls[ex.id] && !state.videoLinks[ex.id]);
      document.getElementById('exDetailCue').textContent = ex.cue;
      document.getElementById('exDetailGolf').textContent = ex.golf;
      document.getElementById('exDetailBreath').textContent = ex.breath;
      document.getElementById('exDetailEasy').textContent = ex.easy;
      syncVisual(
        ex,
        document.getElementById('exDetailCanvas'),
        document.getElementById('exDetailVideo'),
        document.getElementById('exDetailIframe'),
        document.getElementById('detailYoutubeLink'),
        null
      );
      document.getElementById('exDetailModal').classList.remove('hidden');
      ensureDemoLoop();
    });
  });
}

function closeExDetailModal() {
  const v = document.getElementById('exDetailVideo');
  const f = document.getElementById('exDetailIframe');
  if (v) v.pause();
  if (f) f.src = 'about:blank';
  document.getElementById('exDetailModal').classList.add('hidden');
  demoState.currentDetailType = null;
}

/* =====================================================================
   CUSTOM ROUTINE BUILDER
   ===================================================================== */
function updateBuilderEstimate() {
  const w = Math.max(15, Number(document.getElementById('builderWork').value) || 35);
  const r = Math.max(5, Number(document.getElementById('builderRest').value) || 15);
  const rd = Math.max(1, Number(document.getElementById('builderRounds').value) || 2);
  const steps = builderSelected.length * rd;
  const mins = steps === 0 ? 0 : Math.max(1, Math.round((5 + steps * w + Math.max(0, steps - 1) * r) / 60));
  document.getElementById('builderCount').textContent = builderSelected.length;
  document.getElementById('builderDurationEst').textContent = `Durata stimata: ${mins} min`;
  document.getElementById('saveCustomRoutineBtn').disabled = builderSelected.length === 0;
}

function renderBuilder() {
  const listEl = document.getElementById('builderSelectedList');
  if (builderSelected.length === 0) {
    listEl.innerHTML = `<p class="text-xs muted" style="text-align:center;padding:22px 10px;border:1px dashed var(--border);border-radius:12px;">Aggiungi esercizi dalla lista accanto per iniziare.</p>`;
  } else {
    listEl.innerHTML = builderSelected.map((id, i) => `
      <div class="builder-item">
        <span class="text-xs muted tabular" style="width:18px;text-align:center;">${i + 1}</span>
        <span class="text-xs font-medium truncate" style="flex:1;">${escapeHtml(EX_MAP[id].name)}</span>
        <div class="flex-row" style="gap:2px;flex-wrap:nowrap;">
          <button type="button" data-up="${i}" class="mini-btn" ${i === 0 ? 'disabled' : ''} aria-label="Sposta su">↑</button>
          <button type="button" data-down="${i}" class="mini-btn" ${i === builderSelected.length - 1 ? 'disabled' : ''} aria-label="Sposta giù">↓</button>
          <button type="button" data-del="${i}" class="mini-btn del" aria-label="Rimuovi">×</button>
        </div>
      </div>`).join('');
    listEl.querySelectorAll('[data-up]').forEach(b => b.addEventListener('click', () => {
      const i = Number(b.dataset.up);
      [builderSelected[i - 1], builderSelected[i]] = [builderSelected[i], builderSelected[i - 1]];
      renderBuilder();
    }));
    listEl.querySelectorAll('[data-down]').forEach(b => b.addEventListener('click', () => {
      const i = Number(b.dataset.down);
      [builderSelected[i], builderSelected[i + 1]] = [builderSelected[i + 1], builderSelected[i]];
      renderBuilder();
    }));
    listEl.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      builderSelected.splice(Number(b.dataset.del), 1);
      renderBuilder();
    }));
  }

  const cat = document.getElementById('builderCatFilter').value;
  const picker = document.getElementById('builderPickerList');
  picker.innerHTML = EXERCISES.filter(e => cat === 'tutti' || e.category === cat).map(ex => {
    const cnt = builderSelected.filter(id => id === ex.id).length;
    return `
      <button type="button" data-add="${ex.id}" class="picker-btn">
        <div style="min-width:0;">
          <p class="text-xs font-semibold truncate">${escapeHtml(ex.name)}</p>
          <p class="text-xs muted truncate">${CATEGORY_LABELS[ex.category]}</p>
        </div>
        <span class="badge ${cnt > 0 ? 'badge-primary' : ''}" style="flex-shrink:0;">${cnt > 0 ? `+ (${cnt})` : '+ Aggiungi'}</span>
      </button>`;
  }).join('');
  picker.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => {
    builderSelected.push(b.dataset.add);
    renderBuilder();
  }));
  updateBuilderEstimate();
}

/* =====================================================================
   PROGRESS
   ===================================================================== */
function renderProgress() {
  updateHeaderStats();
  document.getElementById('statTotalWorkouts').textContent = state.history.length;
  document.getElementById('statTotalMinutes').textContent = state.history.reduce((s, h) => s + (h.minutes || 0), 0);
  document.getElementById('statStreak').textContent = computeStreak();
  document.getElementById('statWeeklyDone').textContent = getWeeklyWorkoutsCount();
  document.getElementById('statWeeklyGoal').textContent = state.weeklyGoal;
  document.getElementById('weeklyGoalSelect').value = String(state.weeklyGoal);

  const dayLabels = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
  const buckets = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = dateKey(d);
    const mins = state.history.filter(h => h.day === key).reduce((s, h) => s + (h.minutes || 0), 0);
    buckets.push({ label: dayLabels[d.getDay()], mins, today: i === 0 });
  }
  const maxM = Math.max(15, ...buckets.map(b => b.mins));
  document.getElementById('weekMinutesTotal').textContent = `${buckets.reduce((s, b) => s + b.mins, 0)} min totali`;
  document.getElementById('weeklyChart').innerHTML = buckets.map(b => {
    const pct = Math.max(b.mins > 0 ? 12 : 4, Math.round((b.mins / maxM) * 100));
    return `
      <div class="bar-col">
        <span class="text-xs tabular ${b.mins > 0 ? 'font-medium' : 'muted'}">${b.mins > 0 ? b.mins : ''}</span>
        <div class="bar-track"><div class="bar-fill ${b.mins > 0 ? (b.today ? 'today' : '') : 'empty'}" style="height:${pct}%"></div></div>
        <span class="text-xs ${b.today ? 'font-semibold text-primary' : 'muted'}">${b.label}</span>
      </div>`;
  }).join('');

  const twoWeeks = Date.now() - 14 * 86400000;
  const counts = Object.fromEntries(state.selectedGoals.map(g => [g, 0]));
  state.history.filter(h => new Date(h.ts).getTime() >= twoWeeks).forEach(h => {
    (h.goals || []).forEach(g => { if (counts[g] !== undefined) counts[g]++; });
  });
  const maxG = Math.max(2, ...Object.values(counts));
  document.getElementById('goalCoverageList').innerHTML = state.selectedGoals.map(g => {
    const c = counts[g] || 0;
    const pct = Math.min(100, Math.round((c / maxG) * 100));
    return `
      <div class="cov-card">
        <div class="flex-between text-xs">
          <span class="font-medium truncate">${escapeHtml(GOAL_MAP[g] ? GOAL_MAP[g].label : g)}</span>
          <span class="muted tabular">${c} ${c === 1 ? 'sessione' : 'sessioni'}</span>
        </div>
        <div class="track-h"><div class="track-fill" style="width:${pct}%"></div></div>
      </div>`;
  }).join('');

  const histEl = document.getElementById('historyList');
  if (state.history.length === 0) {
    histEl.innerHTML = `<p class="text-xs muted" style="text-align:center;padding:24px 0;">Nessuna sessione ancora registrata. Completa il riscaldamento pre-giro per iniziare!</p>`;
  } else {
    histEl.innerHTML = [...state.history].sort((a, b) => b.ts - a.ts).slice(0, 12).map(it => {
      const d = new Date(it.ts);
      return `
        <div class="history-item">
          <div style="min-width:0;">
            <p class="text-sm font-medium truncate">${escapeHtml(it.title)}</p>
            <p class="text-xs muted tabular">${d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })} · ${d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</p>
          </div>
          <div class="flex-row" style="flex-shrink:0;">
            ${it.effort ? `<span class="badge">${escapeHtml(it.effort)}</span>` : ''}
            <strong class="text-xs tabular">${it.minutes} min</strong>
          </div>
        </div>`;
    }).join('');
  }
}

/* =====================================================================
   WORKOUT PLAYER
   ===================================================================== */
function buildWorkoutSteps(routine, rounds, includeCooldown = false, includeWarmup = false) {
  const t = getRoutineTiming(routine);
  const wuRoutine = includeWarmup && supportsAutoWarmup(routine) ? getWarmupRoutine() : null;
  const cdRoutine = includeCooldown && supportsAutoCooldown(routine) ? getCooldownRoutine() : null;
  const firstEx = wuRoutine && wuRoutine.exercises.length
    ? resolveExercise(wuRoutine.exercises[0])
    : resolveExercise(routine.exercises[0]);
  const prepDur = state.voiceEnabled ? coach.getRecommendedPrepSec(firstEx, 15) : 5;
  const steps = [{ phase: 'prepare', duration: prepDur, exercise: firstEx, label: wuRoutine ? 'Preparati · Riscaldamento' : 'Preparati' }];

  // Phase 1: Active Warmup (~3-4 min)
  if (wuRoutine && wuRoutine.exercises.length) {
    const wuT = getRoutineTiming(wuRoutine);
    wuRoutine.exercises.forEach((id, i) => {
      const ex = resolveExercise(id);
      if (!ex) return;
      steps.push({ phase: 'work', duration: wuT.work, exercise: ex, label: `Riscaldamento · ${i + 1}/${wuRoutine.exercises.length}` });
      const lastWu = i === wuRoutine.exercises.length - 1;
      if (!lastWu && wuT.rest > 0) {
        const nextEx = resolveExercise(wuRoutine.exercises[i + 1]);
        if (nextEx) {
          const restDur = state.voiceEnabled ? coach.getRecommendedPrepSec(nextEx, Math.max(wuT.rest, 15)) : wuT.rest;
          steps.push({ phase: 'rest', duration: restDur, exercise: nextEx, label: 'Riscaldamento' });
        }
      }
    });
    const firstMain = resolveExercise(routine.exercises[0]);
    if (firstMain) {
      const transDur = state.voiceEnabled ? coach.getRecommendedPrepSec(firstMain, 15) : 10;
      steps.push({ phase: 'rest', duration: transDur, exercise: firstMain, label: 'Verso la serie principale' });
    }
  }

  // Phase 2: Main Progressive Series
  for (let r = 1; r <= rounds; r++) {
    routine.exercises.forEach((id, i) => {
      const ex = resolveExercise(id);
      if (!ex) return;
      steps.push({ phase: 'work', duration: t.work, exercise: ex, label: `Giro ${r}/${rounds} · Esercizio ${i + 1}/${routine.exercises.length}` });
      const last = r === rounds && i === routine.exercises.length - 1;
      if (!last && t.rest > 0) {
        const nextId = i + 1 < routine.exercises.length ? routine.exercises[i + 1] : routine.exercises[0];
        const nextEx = resolveExercise(nextId);
        const restDur = state.voiceEnabled ? coach.getRecommendedPrepSec(nextEx, Math.max(t.rest, 15)) : t.rest;
        steps.push({ phase: 'rest', duration: restDur, exercise: nextEx, label: 'Recupero' });
      }
    });
  }

  // Phase 3: Full-body post-workout stretching (5-6 min)
  if (cdRoutine && cdRoutine.exercises.length) {
    const cdT = getRoutineTiming(cdRoutine);
    const firstCd = resolveExercise(cdRoutine.exercises[0]);
    if (firstCd) {
      const transDur = state.voiceEnabled ? coach.getRecommendedPrepSec(firstCd, Math.max(cdT.rest, 15)) : cdT.rest;
      steps.push({ phase: 'rest', duration: transDur, exercise: firstCd, label: 'Verso lo stretching finale' });
    }
    cdRoutine.exercises.forEach((id, i) => {
      const ex = resolveExercise(id);
      if (!ex) return;
      steps.push({ phase: 'work', duration: cdT.work, exercise: ex, label: `Stretching finale · ${i + 1}/${cdRoutine.exercises.length}` });
      const lastCd = i === cdRoutine.exercises.length - 1;
      if (!lastCd && cdT.rest > 0) {
        const nextEx = resolveExercise(cdRoutine.exercises[i + 1]);
        if (nextEx) {
          const restDur = state.voiceEnabled ? coach.getRecommendedPrepSec(nextEx, Math.max(cdT.rest, 15)) : cdT.rest;
          steps.push({ phase: 'rest', duration: restDur, exercise: nextEx, label: 'Stretching finale' });
        }
      }
    });
  }
  return steps;
}

let wakeLockSentinel = null;
function setWakeLockBadge(active) {
  const badge = document.getElementById('wakeLockBadge');
  if (badge) badge.classList.toggle('hidden', !active);
}
async function requestWakeLock() {
  if (!('wakeLock' in navigator) || !navigator.wakeLock) return;
  if (wakeLockSentinel && !wakeLockSentinel.released) return;
  try {
    wakeLockSentinel = await navigator.wakeLock.request('screen');
    setWakeLockBadge(true);
    wakeLockSentinel.addEventListener('release', () => {
      wakeLockSentinel = null;
      setWakeLockBadge(false);
    });
  } catch {
    setWakeLockBadge(false);
  }
}
async function releaseWakeLock() {
  try {
    if (wakeLockSentinel && !wakeLockSentinel.released) await wakeLockSentinel.release();
  } catch { /* ignore */ }
  wakeLockSentinel = null;
  setWakeLockBadge(false);
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && player.active && !player.paused) {
    requestWakeLock();
  }
});

function startWorkout(routine, rounds, includeCooldownOverride, includeWarmupOverride) {
  if (!routine || !routine.exercises.length) return;
  const includeCooldown = includeCooldownOverride !== undefined
    ? Boolean(includeCooldownOverride)
    : (supportsAutoCooldown(routine) && Boolean(state.autoCooldown));
  const includeWarmup = includeWarmupOverride !== undefined
    ? Boolean(includeWarmupOverride)
    : (supportsAutoWarmup(routine) && Boolean(state.autoWarmup));
  ensureAudioCtx();
  coach.unlockAudio();
  closePreviewModal();
  player.active = true;
  player.paused = false;
  player.routine = routine;
  player.includedCooldown = includeCooldown || !supportsAutoCooldown(routine);
  player.steps = buildWorkoutSteps(routine, rounds || getRoutineTiming(routine).rounds, includeCooldown, includeWarmup);
  player.index = 0;
  player.elapsedSec = 0;
  player.effort = 'Ottimo';
  demoState.paused = false;
  requestWakeLock();

  document.getElementById('playerRoutineTitle').textContent = routine.title;
  const bodyEl = document.getElementById('playerActiveBody');
  bodyEl.classList.remove('hidden');
  bodyEl.scrollTop = 0;
  document.getElementById('playerControlsBar').classList.remove('hidden');
  document.getElementById('playerCompleteBody').classList.add('hidden');
  document.getElementById('workoutPlayer').classList.remove('hidden');
  document.body.style.overflow = 'hidden';

  loadStep(0);
  ensureDemoLoop();
  clearInterval(player.intervalId);
  player.intervalId = setInterval(() => {
    if (!player.active || player.paused) return;
    player.elapsedSec++;
    player.remaining--;
    const step = player.steps[player.index];
    if (step && step.phase === 'work' && !player.halfwayChimed && player.remaining === Math.floor(player.stepTotal / 2)) {
      if (/metà|lato/i.test(step.exercise.cue)) chimeHalfway(state.audio);
      coach.onHalfway(step.exercise, player.stepTotal);
      player.halfwayChimed = true;
    }
    if (player.remaining > 0 && player.remaining <= 3) {
      chimeCountdown(state.audio);
      coach.onCountdown(player.remaining);
    }
    if (player.remaining <= 0) loadStep(player.index + 1);
    else updateTimerDigits();
  }, 1000);
}

function loadStep(idx) {
  if (idx >= player.steps.length) { completeWorkout(); return; }
  player.index = Math.max(0, idx);
  const step = player.steps[player.index];
  player.remaining = step.duration;
  player.stepTotal = step.duration;
  player.halfwayChimed = false;
  if (step.phase === 'prepare') coach.onPrepare(step.exercise, step.duration);
  if (step.phase === 'work') {
    chimeWorkStart(state.audio);
    coach.onWorkStart(step.exercise);
    const nextRest = player.steps[player.index + 1];
    if (nextRest && nextRest.exercise) coach.preloadClip(`prep_${nextRest.exercise.id}`);
  }
  if (step.phase === 'rest') { chimeRestStart(state.audio); coach.onRest(step.exercise, step.duration); }
  const bodyEl = document.getElementById('playerActiveBody');
  if (bodyEl) bodyEl.scrollTop = 0;
  renderPlayerUI();
}

function renderPlayerUI() {
  const step = player.steps[player.index];
  if (!step) return;
  const pill = document.getElementById('playerPhasePill');
  const arc = document.getElementById('playerTimerArc');
  const addRest = document.getElementById('addRestBtn');

  if (step.phase === 'prepare') {
    pill.textContent = 'Preparati';
    pill.className = 'badge badge-warning';
    arc.setAttribute('stroke', 'var(--warning)');
    addRest.classList.add('hidden');
  } else if (step.phase === 'rest') {
    pill.textContent = 'Recupero';
    pill.className = 'badge badge-success';
    arc.setAttribute('stroke', 'var(--success)');
    addRest.classList.remove('hidden');
  } else {
    pill.textContent = 'Esercizio';
    pill.className = 'badge badge-primary';
    arc.setAttribute('stroke', 'var(--primary)');
    addRest.classList.add('hidden');
  }

  document.getElementById('playerStepProgress').textContent =
    step.phase === 'work' ? step.label : `${step.label} · Prossimo: ${step.exercise.name}`;
  document.getElementById('playerExName').textContent =
    step.phase === 'rest' ? `Prossimo: ${step.exercise.name}` : step.exercise.name;
  document.getElementById('playerExTarget').textContent =
    step.phase === 'rest'
      ? `Recupero · Prepara il movimento · ${CATEGORY_LABELS[step.exercise.category]} · ${step.exercise.target}`
      : `${CATEGORY_LABELS[step.exercise.category]} · ${step.exercise.target}${step.exercise.repsHint ? ` · ${step.exercise.repsHint}` : ''}`;

  demoState.currentPlayerId = step.exercise.id;
  demoState.currentPlayerType = step.exercise.svgType;
  demoState.currentPlayerExplosive = Boolean(step.exercise.explosive);
  syncVisual(
    step.exercise,
    document.getElementById('playerDemoCanvas'),
    document.getElementById('playerCustomVideo'),
    document.getElementById('playerCustomIframe'),
    document.getElementById('playerYoutubeLink'),
    document.getElementById('demoModeBadge')
  );
  ensureDemoLoop();

  document.getElementById('playerExCue').textContent =
    step.phase === 'rest' ? `Come eseguirlo: ${step.exercise.cue}` : step.exercise.cue;
  document.getElementById('playerExGolf').textContent = `Golf: ${step.exercise.golf}`;
  document.getElementById('playerExBreath').textContent = `Respiro: ${step.exercise.breath}`;
  document.getElementById('playerExEasy').textContent = `Più facile: ${step.exercise.easy}`;

  let next = null;
  for (let i = player.index + 1; i < player.steps.length; i++) {
    if (player.steps[i].phase === 'work') { next = player.steps[i]; break; }
  }
  document.getElementById('playerNextUp').textContent = next ? `Dopo: ${next.exercise.name}` : 'Ultimo esercizio della scheda!';
  document.getElementById('playerOverallBar').style.width = `${Math.round((player.index / Math.max(1, player.steps.length)) * 100)}%`;
  updateTimerDigits();
  updatePauseIcons();
}

function updateTimerDigits() {
  document.getElementById('playerTimeNum').textContent = Math.max(0, player.remaining);
  const frac = player.stepTotal > 0 ? player.remaining / player.stepTotal : 0;
  document.getElementById('playerTimerArc').setAttribute('stroke-dashoffset', (RING_CIRC * (1 - Math.max(0, Math.min(1, frac)))).toFixed(2));
}

function updatePauseIcons() {
  document.getElementById('pauseIcon').classList.toggle('hidden', player.paused);
  document.getElementById('playIcon').classList.toggle('hidden', !player.paused);
}

function togglePause() {
  player.paused = !player.paused;
  demoState.paused = player.paused;
  const v = document.getElementById('playerCustomVideo');
  if (v && !v.classList.contains('hidden')) {
    if (player.paused) v.pause();
    else v.play().catch(() => {});
  }
  if (player.paused) {
    releaseWakeLock();
    coach.onPause();
  } else {
    requestWakeLock();
    coach.onResume();
  }
  updatePauseIcons();
}

function completeWorkout() {
  clearInterval(player.intervalId);
  player.intervalId = null;
  const v = document.getElementById('playerCustomVideo');
  const f = document.getElementById('playerCustomIframe');
  if (v) v.pause();
  if (f) f.src = 'about:blank';
  chimeComplete(state.audio);
  coach.onComplete(player.routine ? player.routine.title : 'la sessione');
  const mins = Math.max(1, Math.round(player.elapsedSec / 60));
  document.getElementById('playerOverallBar').style.width = '100%';
  document.getElementById('playerActiveBody').classList.add('hidden');
  document.getElementById('playerControlsBar').classList.add('hidden');
  document.getElementById('playerCompleteBody').classList.remove('hidden');
  document.getElementById('completeSummaryText').textContent = `Hai completato "${player.routine.title}". Buon gioco!`;
  document.getElementById('completeDuration').textContent = `${mins} min`;
  document.getElementById('completeStreak').textContent = `${state.history.some(h => h.day === dateKey()) ? computeStreak() : computeStreak() + 1} gg`;
  const cdBtn = document.getElementById('startCooldownBtn');
  if (cdBtn) cdBtn.classList.toggle('hidden', Boolean(player.includedCooldown || !getCooldownRoutine()));
}

function finishAndSaveWorkout() {
  state.history.push({
    id: 'w_' + Date.now(),
    ts: Date.now(),
    day: dateKey(),
    routineId: player.routine ? player.routine.id : null,
    goals: player.routine && Array.isArray(player.routine.goals) ? [...player.routine.goals] : [],
    title: player.routine ? player.routine.title : 'Sessione golf',
    minutes: Math.max(1, Math.round(player.elapsedSec / 60)),
    effort: player.effort
  });
  saveState();
  exitPlayer();
  updateHeaderStats();
  switchTab('progressi');
}

function exitPlayer() {
  clearInterval(player.intervalId);
  player.intervalId = null;
  player.active = false;
  player.paused = false;
  demoState.paused = false;
  releaseWakeLock();
  coach.stop();
  const v = document.getElementById('playerCustomVideo');
  const f = document.getElementById('playerCustomIframe');
  if (v) v.pause();
  if (f) f.src = 'about:blank';
  document.getElementById('workoutPlayer').classList.add('hidden');
  document.body.style.overflow = '';
}

/* =====================================================================
   GOALS & VOICE MODALS
   ===================================================================== */
function renderModalGoals() {
  const grid = document.getElementById('modalGoalsGrid');
  grid.innerHTML = GOLF_GOALS.map(g => {
    const active = draftGoals.includes(g.id);
    return `
      <button type="button" data-modal-goal="${g.id}" aria-pressed="${active}" class="goal-choice ${active ? 'active' : ''}">
        <div class="flex-between" style="flex-wrap:nowrap;">
          <span class="text-xs font-semibold ${active ? 'text-primary' : ''}">${escapeHtml(g.label)}</span>
          <span class="check-box">${active ? `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><polyline points="20 6 9 17 4 12"></polyline></svg>` : ''}</span>
        </div>
        <p class="text-xs muted" style="margin-top:4px;">${escapeHtml(g.desc)}</p>
      </button>`;
  }).join('');
  grid.querySelectorAll('[data-modal-goal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const gid = btn.dataset.modalGoal;
      const idx = draftGoals.indexOf(gid);
      if (idx >= 0) { if (draftGoals.length === 1) return; draftGoals.splice(idx, 1); }
      else draftGoals.push(gid);
      renderModalGoals();
    });
  });
  const n = draftGoals.length;
  document.getElementById('modalGoalsHint').textContent = `${n} ${n === 1 ? 'obiettivo scelto' : 'obiettivi scelti'}`;
  document.getElementById('selectAllGoalsBtn').textContent = n === GOLF_GOALS.length ? 'Solo essenziale' : 'Seleziona tutti';
}

function openGoalsModal() {
  draftGoals = state.selectedGoals.length > 0 ? [...state.selectedGoals] : ['rotazione', 'distanza'];
  document.getElementById('modalDaysSelect').value = String(state.weeklyGoal);
  document.getElementById('modalIntensitySelect').value = state.intensity;
  document.getElementById('modalStandingCheck').checked = state.lowImpact;
  renderModalGoals();
  document.getElementById('goalsModal').classList.remove('hidden');
}

const closeGoalsModal = () => document.getElementById('goalsModal').classList.add('hidden');

function openVoiceModal() {
  const engSel = document.getElementById('voiceEngineSelect');
  if (engSel) engSel.value = state.voiceEngine || 'isabella';
  coach.refreshVoices();
  document.getElementById('voiceEnabledCheck').checked = Boolean(state.voiceEnabled);
  document.getElementById('voiceStyleSelect').value = state.voiceStyle;
  document.getElementById('voiceRateRange').value = String(state.voiceRate);
  document.getElementById('voiceRateVal').textContent = `${Number(state.voiceRate).toFixed(2)}×`;
  document.getElementById('voiceModal').classList.remove('hidden');
}

const closeVoiceModal = () => document.getElementById('voiceModal').classList.add('hidden');

/* =====================================================================
   WIRE UP EVENTS
   ===================================================================== */
function bindEvents() {
  document.getElementById('brandBtn').addEventListener('click', () => switchTab('schede'));
  document.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.nav)));
  document.getElementById('themeToggleBtn').addEventListener('click', toggleTheme);

  const toggleAudio = () => {
    state.audio = !state.audio;
    saveState();
    updateHeaderStats();
    if (state.audio) chimeCountdown(true);
  };
  document.getElementById('audioToggleBtn').addEventListener('click', toggleAudio);
  document.getElementById('playerAudioBtn').addEventListener('click', toggleAudio);

  document.getElementById('voiceSettingsBtn').addEventListener('click', openVoiceModal);
  document.getElementById('playerVoiceBtn').addEventListener('click', () => {
    state.voiceEnabled = !state.voiceEnabled;
    if (!state.voiceEnabled) coach.stop();
    else { coach.unlockAudio(); coach.onVoiceActivated(); }
    saveState();
    updateVoiceLabels();
  });
  document.getElementById('closeVoiceModalBtn').addEventListener('click', closeVoiceModal);
  document.getElementById('doneVoiceBtn').addEventListener('click', closeVoiceModal);
  document.getElementById('voiceModal').addEventListener('click', e => { if (e.target.id === 'voiceModal') closeVoiceModal(); });
  document.getElementById('voiceEnabledCheck').addEventListener('change', e => {
    state.voiceEnabled = e.target.checked;
    if (!state.voiceEnabled) coach.stop();
    saveState();
    updateVoiceLabels();
  });
  const engSel = document.getElementById('voiceEngineSelect');
  if (engSel) {
    engSel.addEventListener('change', e => {
      state.voiceEngine = e.target.value || 'isabella';
      saveState();
      coach.refreshVoices();
    });
  }
  document.getElementById('voiceSelect').addEventListener('change', e => { state.voiceURI = e.target.value; saveState(); });
  document.getElementById('voiceStyleSelect').addEventListener('change', e => { state.voiceStyle = e.target.value; saveState(); });
  document.getElementById('voiceRateRange').addEventListener('input', e => {
    state.voiceRate = Number(e.target.value) || 1.0;
    document.getElementById('voiceRateVal').textContent = `${state.voiceRate.toFixed(2)}×`;
    saveState();
  });
  document.getElementById('testVoiceBtn').addEventListener('click', () => {
    coach.unlockAudio();
    coach.onTest();
  });

  document.getElementById('openGoalsModalBtn').addEventListener('click', openGoalsModal);
  document.getElementById('closeGoalsModalBtn').addEventListener('click', () => { state.onboarded = true; saveState(); closeGoalsModal(); });
  document.getElementById('goalsModal').addEventListener('click', e => { if (e.target.id === 'goalsModal') { state.onboarded = true; saveState(); closeGoalsModal(); } });
  document.getElementById('selectAllGoalsBtn').addEventListener('click', () => {
    draftGoals = draftGoals.length === GOLF_GOALS.length ? ['rotazione', 'schiena'] : GOLF_GOALS.map(g => g.id);
    renderModalGoals();
  });
  document.getElementById('saveGoalsModalBtn').addEventListener('click', () => {
    state.selectedGoals = draftGoals.length > 0 ? [...draftGoals] : ['rotazione'];
    state.weeklyGoal = Number(document.getElementById('modalDaysSelect').value) || 4;
    state.intensity = document.getElementById('modalIntensitySelect').value || 'equilibrato';
    state.lowImpact = document.getElementById('modalStandingCheck').checked;
    state.showPlan = true;
    state.onboarded = true;
    saveState();
    closeGoalsModal();
    renderRoutines();
  });

  document.getElementById('togglePlanBtn').addEventListener('click', () => { state.showPlan = !state.showPlan; saveState(); renderGoalsAndPlan(); });
  document.getElementById('planDaysSelect').addEventListener('change', e => {
    state.weeklyGoal = Number(e.target.value) || 4;
    saveState();
    updateHeaderStats();
    renderGoalsAndPlan();
  });

  document.getElementById('quickStartBtn').addEventListener('click', () => {
    const r = DEFAULT_ROUTINES[0];
    startWorkout(r, getRoutineTiming(r).rounds);
  });
  document.querySelectorAll('.seg-btn').forEach(b => b.addEventListener('click', () => {
    state.intensity = b.dataset.intensity;
    saveState();
    renderRoutines();
  }));
  document.getElementById('lowImpactToggle').addEventListener('change', e => {
    state.lowImpact = e.target.checked;
    saveState();
    renderRoutines();
  });
  document.querySelectorAll('.filter-pill').forEach(b => b.addEventListener('click', () => { routineFilter = b.dataset.filter; renderRoutines(); }));

  document.getElementById('closePreviewBtn').addEventListener('click', closePreviewModal);
  document.getElementById('previewModal').addEventListener('click', e => { if (e.target.id === 'previewModal') closePreviewModal(); });
  document.getElementById('previewRoundsDec').addEventListener('click', () => { if (previewRounds > 1) { previewRounds--; renderPreviewContent(); } });
  document.getElementById('previewRoundsInc').addEventListener('click', () => { if (previewRounds < 5) { previewRounds++; renderPreviewContent(); } });
  const progModeSel = document.getElementById('progModeSelect');
  const progLvlSel = document.getElementById('progLevelSelect');
  const progWkSel = document.getElementById('progWeekSelect');
  if (progModeSel) {
    progModeSel.addEventListener('change', e => {
      state.progMode = e.target.value === 'manual' ? 'manual' : 'auto';
      saveState();
      renderRoutines();
    });
  }
  if (progLvlSel) {
    progLvlSel.addEventListener('change', e => {
      state.manualLevel = Math.max(1, Math.min(4, Number(e.target.value) || 1));
      saveState();
      renderRoutines();
    });
  }
  if (progWkSel) {
    progWkSel.addEventListener('change', e => {
      state.manualWeek = Math.max(1, Math.min(4, Number(e.target.value) || 1));
      saveState();
      renderRoutines();
    });
  }

  const wuCheck = document.getElementById('previewWarmupCheck');
  if (wuCheck) {
    wuCheck.addEventListener('change', e => {
      state.autoWarmup = Boolean(e.target.checked);
      saveState();
      renderPreviewContent();
    });
  }
  const cdCheck = document.getElementById('previewCooldownCheck');
  if (cdCheck) {
    cdCheck.addEventListener('change', e => {
      state.autoCooldown = Boolean(e.target.checked);
      saveState();
      renderPreviewContent();
    });
  }
  document.getElementById('startFromPreviewBtn').addEventListener('click', () => {
    if (previewRoutine) {
      startWorkout(
        previewRoutine,
        previewRounds,
        Boolean(supportsAutoCooldown(previewRoutine) && state.autoCooldown),
        Boolean(supportsAutoWarmup(previewRoutine) && state.autoWarmup)
      );
    }
  });
  const startCdBtn = document.getElementById('startCooldownBtn');
  if (startCdBtn) {
    startCdBtn.addEventListener('click', () => {
      const cdRoutine = getCooldownRoutine();
      if (!cdRoutine) return;
      state.history.push({
        id: 'w_' + Date.now(),
        ts: Date.now(),
        day: dateKey(),
        routineId: player.routine ? player.routine.id : null,
        goals: player.routine && Array.isArray(player.routine.goals) ? [...player.routine.goals] : [],
        title: player.routine ? player.routine.title : 'Sessione golf',
        minutes: Math.max(1, Math.round(player.elapsedSec / 60)),
        effort: player.effort
      });
      saveState();
      updateHeaderStats();
      startWorkout(cdRoutine, 1, false);
    });
  }
  document.getElementById('deleteCustomRoutineBtn').addEventListener('click', () => {
    if (!previewRoutine || !previewRoutine.isCustom) return;
    state.customRoutines = state.customRoutines.filter(r => r.id !== previewRoutine.id);
    saveState();
    closePreviewModal();
    renderRoutines();
  });

  document.querySelectorAll('.cat-pill').forEach(b => b.addEventListener('click', () => { exCatFilter = b.dataset.cat; renderExercises(); }));
  document.getElementById('exerciseSearch').addEventListener('input', e => { exSearchQuery = e.target.value; renderExercises(); });
  document.getElementById('closeExDetailBtn').addEventListener('click', closeExDetailModal);
  document.getElementById('exDetailModal').addEventListener('click', e => { if (e.target.id === 'exDetailModal') closeExDetailModal(); });

  // Video uploads persisted in IndexedDB!
  async function attachVideoFile(exId, file) {
    if (!exId || !file) return;
    if (customVideoUrls[exId]) URL.revokeObjectURL(customVideoUrls[exId]);
    customVideoUrls[exId] = URL.createObjectURL(file);
    try { await saveVideoBlob(exId, file); } catch { /* in-memory fallback */ }
  }

  document.getElementById('playerVideoUpload').addEventListener('change', async e => {
    const file = e.target.files && e.target.files[0];
    const step = player.active ? player.steps[player.index] : null;
    if (!file || !step) return;
    await attachVideoFile(step.exercise.id, file);
    syncVisual(step.exercise, document.getElementById('playerDemoCanvas'), document.getElementById('playerCustomVideo'), document.getElementById('playerCustomIframe'), document.getElementById('playerYoutubeLink'), document.getElementById('demoModeBadge'));
    e.target.value = '';
  });

  document.getElementById('detailVideoUpload').addEventListener('change', async e => {
    const file = e.target.files && e.target.files[0];
    if (!file || !currentDetailExId) return;
    await attachVideoFile(currentDetailExId, file);
    const ex = EX_MAP[currentDetailExId];
    syncVisual(ex, document.getElementById('exDetailCanvas'), document.getElementById('exDetailVideo'), document.getElementById('exDetailIframe'), document.getElementById('detailYoutubeLink'), null);
    document.getElementById('detailVideoRemoveBtn').classList.remove('hidden');
    e.target.value = '';
  });

  document.getElementById('detailVideoUrlSaveBtn').addEventListener('click', () => {
    if (!currentDetailExId) return;
    const raw = document.getElementById('detailVideoUrlInput').value.trim();
    if (raw) state.videoLinks[currentDetailExId] = raw;
    else delete state.videoLinks[currentDetailExId];
    saveState();
    const ex = EX_MAP[currentDetailExId];
    syncVisual(ex, document.getElementById('exDetailCanvas'), document.getElementById('exDetailVideo'), document.getElementById('exDetailIframe'), document.getElementById('detailYoutubeLink'), null);
    document.getElementById('detailVideoRemoveBtn').classList.toggle('hidden', !customVideoUrls[ex.id] && !state.videoLinks[ex.id]);
    renderExercises();
  });

  document.getElementById('detailVideoRemoveBtn').addEventListener('click', async () => {
    if (!currentDetailExId) return;
    if (customVideoUrls[currentDetailExId]) {
      URL.revokeObjectURL(customVideoUrls[currentDetailExId]);
      delete customVideoUrls[currentDetailExId];
    }
    delete state.videoLinks[currentDetailExId];
    saveState();
    document.getElementById('detailVideoUrlInput').value = '';
    try { await deleteVideoBlob(currentDetailExId); } catch { /* ignore */ }
    const ex = EX_MAP[currentDetailExId];
    syncVisual(ex, document.getElementById('exDetailCanvas'), document.getElementById('exDetailVideo'), document.getElementById('exDetailIframe'), document.getElementById('detailYoutubeLink'), null);
    document.getElementById('detailVideoRemoveBtn').classList.add('hidden');
    ensureDemoLoop();
    renderExercises();
  });

  function toggleVideoMode() {
    state.preferRealVideo = !state.preferRealVideo;
    saveState();
    const step = player.active ? player.steps[player.index] : null;
    if (step) {
      syncVisual(step.exercise, document.getElementById('playerDemoCanvas'), document.getElementById('playerCustomVideo'), document.getElementById('playerCustomIframe'), document.getElementById('playerYoutubeLink'), document.getElementById('demoModeBadge'));
      ensureDemoLoop();
    }
    if (currentDetailExId && !document.getElementById('exDetailModal').classList.contains('hidden')) {
      const ex = EX_MAP[currentDetailExId];
      syncVisual(ex, document.getElementById('exDetailCanvas'), document.getElementById('exDetailVideo'), document.getElementById('exDetailIframe'), document.getElementById('detailYoutubeLink'), null);
      ensureDemoLoop();
    }
    updateVideoModeButtons();
  }
  document.getElementById('toggleVideoModeBtn').addEventListener('click', toggleVideoMode);
  document.getElementById('detailVideoModeBtn').addEventListener('click', toggleVideoMode);

  document.querySelectorAll('.cam-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setDemoCameraPreset(btn.dataset.cam);
      document.querySelectorAll('.cam-btn').forEach(b => {
        b.classList.toggle('btn-soft', b === btn);
        b.classList.toggle('btn-outline', b !== btn);
      });
    });
  });
  window.addEventListener('resize', handleDemoResize);

  document.getElementById('demoSpeedBtn').addEventListener('click', e => {
    demoState.speed = demoState.speed === 1.0 ? 0.5 : 1.0;
    e.currentTarget.textContent = demoState.speed === 1.0 ? '1×' : '0.5×';
    const v = document.getElementById('playerCustomVideo');
    if (v) v.playbackRate = demoState.speed;
  });

  document.getElementById('demoVideoPlayBtn').addEventListener('click', e => {
    demoState.paused = !demoState.paused;
    e.currentTarget.textContent = demoState.paused ? 'Riprendi' : 'Ferma';
    const v = document.getElementById('playerCustomVideo');
    if (v && !v.classList.contains('hidden')) {
      if (demoState.paused) v.pause();
      else v.play().catch(() => {});
    }
  });

  ['builderWork', 'builderRest', 'builderRounds'].forEach(id => document.getElementById(id).addEventListener('input', updateBuilderEstimate));
  document.getElementById('builderCatFilter').addEventListener('change', renderBuilder);
  document.getElementById('clearBuilderBtn').addEventListener('click', () => {
    builderSelected = [];
    document.getElementById('builderName').value = '';
    document.getElementById('builderFeedback').classList.add('hidden');
    renderBuilder();
  });
  document.getElementById('saveCustomRoutineBtn').addEventListener('click', () => {
    if (builderSelected.length === 0) return;
    const title = document.getElementById('builderName').value.trim() || `Scheda golf (${builderSelected.length} es.)`;
    const work = Math.max(15, Math.min(120, Number(document.getElementById('builderWork').value) || 35));
    const rest = Math.max(5, Math.min(90, Number(document.getElementById('builderRest').value) || 15));
    const rounds = Math.max(1, Math.min(5, Number(document.getElementById('builderRounds').value) || 2));
    state.customRoutines.unshift({
      id: 'custom_' + Date.now(), isCustom: true, title,
      description: `Scheda golf personalizzata da ${builderSelected.length} esercizi senza attrezzi.`,
      tag: 'Personalizzata', category: 'personalizzate', level: 'Su misura',
      defaultRounds: rounds, workOverride: work, restOverride: rest, exercises: [...builderSelected]
    });
    saveState();
    builderSelected = [];
    document.getElementById('builderName').value = '';
    const fb = document.getElementById('builderFeedback');
    fb.textContent = `Scheda "${title}" salvata! La trovi in Schede → Le mie.`;
    fb.className = 'text-xs text-success font-medium';
    renderBuilder();
    routineFilter = 'personalizzate';
  });

  document.getElementById('exitPlayerBtn').addEventListener('click', exitPlayer);
  document.getElementById('playPauseBtn').addEventListener('click', togglePause);
  document.getElementById('prevStepBtn').addEventListener('click', () => loadStep(Math.max(0, player.index - 1)));
  document.getElementById('nextStepBtn').addEventListener('click', () => loadStep(player.index + 1));
  document.getElementById('addRestBtn').addEventListener('click', () => { player.remaining += 15; player.stepTotal += 15; updateTimerDigits(); });
  document.querySelectorAll('.effort-btn').forEach(btn => btn.addEventListener('click', () => {
    player.effort = btn.dataset.effort;
    document.querySelectorAll('.effort-btn').forEach(b => b.classList.toggle('active', b.dataset.effort === player.effort));
  }));
  document.getElementById('finishSaveBtn').addEventListener('click', finishAndSaveWorkout);

  document.getElementById('weeklyGoalSelect').addEventListener('change', e => { state.weeklyGoal = Number(e.target.value) || 4; saveState(); renderProgress(); });
  document.getElementById('manualLogForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('manualLogName').value.trim();
    const mins = Math.max(1, Math.min(360, Number(document.getElementById('manualLogMins').value) || 45));
    if (!name) return;
    state.history.push({ id: 'm_' + Date.now(), ts: Date.now(), day: dateKey(), title: name, minutes: mins, effort: 'Campo' });
    saveState();
    document.getElementById('manualLogName').value = '';
    renderProgress();
  });

  let resetArmed = false;
  let resetTimer = null;
  document.getElementById('resetProgressBtn').addEventListener('click', e => {
    if (state.history.length === 0) return;
    const btn = e.currentTarget;
    if (!resetArmed) {
      resetArmed = true;
      btn.textContent = 'Conferma azzeramento';
      btn.classList.add('text-error', 'font-medium');
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        resetArmed = false;
        btn.textContent = 'Azzera storico';
        btn.classList.remove('text-error', 'font-medium');
      }, 4000);
      return;
    }
    clearTimeout(resetTimer);
    resetArmed = false;
    btn.textContent = 'Azzera storico';
    btn.classList.remove('text-error', 'font-medium');
    state.history = [];
    saveState();
    renderProgress();
  });

  window.addEventListener('keydown', e => {
    if (!player.active) {
      if (e.key === 'Escape') { closePreviewModal(); closeGoalsModal(); closeVoiceModal(); closeExDetailModal(); }
      return;
    }
    if (e.key === ' ') { e.preventDefault(); togglePause(); }
    else if (e.key === 'ArrowRight') loadStep(player.index + 1);
    else if (e.key === 'ArrowLeft') loadStep(Math.max(0, player.index - 1));
    else if (e.key === 'Escape') exitPlayer();
  });
}

/* =====================================================================
   INIT
   ===================================================================== */
async function init() {
  applyTheme();
  bindEvents();
  updateGreeting();
  updateHeaderStats();
  switchTab('schede');
  initPwaInstall();
  registerServiceWorker();

  // Hydrate offline MP4 videos saved in IndexedDB
  customVideoUrls = await loadAllVideoIdsAndUrls();

  // Support PWA shortcut deep-link (?start=golf_pregiro)
  const params = new URLSearchParams(window.location.search);
  const startId = params.get('start');
  if (startId) {
    const r = getAllRoutines().find(x => x.id === startId);
    if (r) { startWorkout(r, getRoutineTiming(r).rounds); return; }
  }

  if (!state.onboarded) openGoalsModal();
}

init();
