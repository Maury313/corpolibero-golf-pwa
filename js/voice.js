// CorpoLibero Golf PWA — High-Energy Neural Italian Coach (Web Audio API Mixing Over Background Music)

const synthSupported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
let availableVoices = [];
let audioCtx = null;
let voiceGain = null;
let captionTimer = null;

// Prefer ambient mixing so background music (Spotify, Apple Music, etc.) keeps playing on iOS 17+ / modern browsers
function configureAmbientAudioSession() {
  try {
    if (typeof navigator !== 'undefined' && navigator.audioSession && 'type' in navigator.audioSession) {
      navigator.audioSession.type = 'ambient';
    }
  } catch { /* ignore unsupported browsers */ }
}

const bufferCache = new Map(); // url -> Promise<AudioBuffer | null>
let activeSource = null;
let activePriority = 'none'; // 'none' | 'normal' | 'countdown' | 'high'
let activePlaying = false;
let audioManifest = null;
let manifestPromise = null;

const START_LINES = [
  'Via! Spingi forte, ritmo e controllo!',
  'Carica! Centro di ferro e massima fluidità!',
  'Andiamo! Spalle basse e spinta decisa!'
];
const HALFWAY_LINES = [
  'Forza, sei a metà! Non mollare!',
  'Metà tempo! Spingi ancora con controllo!'
];
const DONE_LINES = [
  'Grandissimo! Sessione completata alla grande!',
  'Fantastico lavoro! Il tuo swing oggi fa un salto di qualità!'
];
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const ROBOTIC_PATTERN = /eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley|albert|boing|bells|bubbles|cellos|espeak|compact/i;

function scoreItalianVoice(v) {
  const name = v.name || '';
  if (ROBOTIC_PATTERN.test(name)) return -10;
  let score = 0;
  if (/premium|enhanced|migliorata|neural|natural/i.test(name)) score += 50;
  if (/google\s+italiano/i.test(name)) score += 45;
  if (/federica|eloisa|isabella|elsa|diego|paola|alice|luca|cosimo/i.test(name)) score += 20;
  if (!v.localService) score += 8;
  return score;
}

export function ensureAudioCtx() {
  configureAmbientAudioSession();
  if (!audioCtx && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
    voiceGain = audioCtx.createGain();
    voiceGain.gain.value = 1.2; // crisp presence over background music
    voiceGain.connect(audioCtx.destination);
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(enabled, freq, duration = 0.12, type = 'sine', volume = 0.08, delay = 0) {
  if (!enabled) return;
  try {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch { /* ignore */ }
}

export const chimeCountdown = on => playTone(on, 659, 0.07, 'sine', 0.07);
export const chimeWorkStart = on => {
  playTone(on, 523, 0.09, 'triangle', 0.08, 0);
  playTone(on, 659, 0.09, 'triangle', 0.09, 0.07);
  playTone(on, 784, 0.20, 'triangle', 0.09, 0.14);
};
export const chimeRestStart = on => {
  playTone(on, 523, 0.12, 'sine', 0.07, 0);
  playTone(on, 392, 0.20, 'sine', 0.06, 0.10);
};
export const chimeHalfway = on => {
  playTone(on, 659, 0.08, 'sine', 0.08, 0);
  playTone(on, 880, 0.11, 'sine', 0.08, 0.09);
};
export const chimeComplete = on => {
  playTone(on, 523, 0.13, 'triangle', 0.09, 0);
  playTone(on, 659, 0.13, 'triangle', 0.09, 0.09);
  playTone(on, 784, 0.15, 'triangle', 0.10, 0.18);
  playTone(on, 1046, 0.34, 'sine', 0.10, 0.28);
};

// Strip leading/trailing silence in decoded PCM so countdown clips ("Tre!", "Due!", "Uno!") fire cleanly every second
function trimSilence(ctx, buffer, threshold = 0.012) {
  try {
    const ch = buffer.getChannelData(0);
    const len = ch.length;
    let start = 0;
    while (start < len && Math.abs(ch[start]) < threshold) start++;
    let end = len - 1;
    while (end > start && Math.abs(ch[end]) < threshold) end--;
    const pad = Math.floor(buffer.sampleRate * 0.03);
    start = Math.max(0, start - pad);
    end = Math.min(len - 1, end + pad);
    const newLen = Math.max(1, end - start + 1);
    if (newLen >= len * 0.92) return buffer;
    const out = ctx.createBuffer(buffer.numberOfChannels, newLen, buffer.sampleRate);
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      out.getChannelData(c).set(buffer.getChannelData(c).subarray(start, end + 1));
    }
    return out;
  } catch {
    return buffer;
  }
}

function loadManifest() {
  if (audioManifest) return Promise.resolve(audioManifest);
  if (manifestPromise) return manifestPromise;
  if (typeof fetch !== 'function') return Promise.resolve(null);
  manifestPromise = fetch('./audio/manifest.json')
    .then(r => (r.ok ? r.json() : null))
    .then(data => {
      audioManifest = data;
      return data;
    })
    .catch(() => null);
  return manifestPromise;
}

function fetchAndDecode(url, shouldTrim = false) {
  const key = shouldTrim ? `${url}#trim` : url;
  if (bufferCache.has(key)) return bufferCache.get(key);
  const p = (async () => {
    try {
      const ctx = ensureAudioCtx();
      if (!ctx) return null;
      const res = await fetch(url);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      return shouldTrim ? trimSilence(ctx, decoded) : decoded;
    } catch {
      return null;
    }
  })();
  bufferCache.set(key, p);
  return p;
}

if (typeof window !== 'undefined') {
  configureAmbientAudioSession();
  loadManifest();
}

export function createVoiceCoach(getState, escapeHtml) {
  function getEngine() {
    const eng = getState().voiceEngine || 'isabella';
    return (eng === 'isabella' || eng === 'diego' || eng === 'system') ? eng : 'isabella';
  }

  function getItalianVoices() {
    return availableVoices
      .filter(v => (v.lang || '').toLowerCase().startsWith('it'))
      .sort((a, b) => scoreItalianVoice(b) - scoreItalianVoice(a));
  }

  function getSelectedVoice() {
    const st = getState();
    const it = getItalianVoices();
    if (st.voiceURI) {
      const exact = availableVoices.find(v => v.voiceURI === st.voiceURI);
      if (exact) return exact;
    }
    return it[0] || availableVoices[0] || null;
  }

  function populateSelect() {
    const sel = document.getElementById('voiceSelect');
    const wrap = document.getElementById('systemVoiceWrap');
    const status = document.getElementById('voiceSupportStatus');
    const eng = getEngine();
    if (wrap) wrap.classList.toggle('hidden', eng !== 'system');

    if (eng !== 'system') {
      if (status) {
        status.textContent = eng === 'isabella'
          ? 'Voce coach Isabella HD ad alta energia: si sovrappone alla tua musica di sottofondo tramite Web Audio senza fermarla.'
          : 'Voce coach Diego HD ad alta energia: si sovrappone alla tua musica di sottofondo tramite Web Audio senza fermarla.';
      }
      return;
    }
    if (!sel || !status) return;
    if (!synthSupported) {
      sel.innerHTML = `<option value="">Non supportato</option>`;
      sel.disabled = true;
      status.textContent = 'Sintesi di sistema non supportata: scegli Isabella o Diego HD.';
      return;
    }
    const it = getItalianVoices();
    const cleanIt = it.filter(v => !ROBOTIC_PATTERN.test(v.name || ''));
    const list = cleanIt.length > 0 ? cleanIt : (it.length > 0 ? it : availableVoices);
    sel.disabled = false;
    sel.innerHTML = list.length
      ? list.map(v => `<option value="${escapeHtml(v.voiceURI)}">${escapeHtml(v.name)}</option>`).join('')
      : `<option value="">Voce predefinita di sistema</option>`;
    const chosen = getSelectedVoice();
    if (chosen) sel.value = chosen.voiceURI;
    status.textContent = 'Voce browser attiva (può interrompere la musica). Ti consigliamo Isabella o Diego HD.';
  }

  function refreshVoices() {
    if (!synthSupported) { availableVoices = []; populateSelect(); return; }
    try { availableVoices = window.speechSynthesis.getVoices() || []; } catch { availableVoices = []; }
    populateSelect();
  }

  if (synthSupported) {
    refreshVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }
  } else {
    populateSelect();
  }

  function showCaption(text) {
    const el = document.getElementById('coachLiveCaption');
    if (!el) return;
    el.textContent = text;
    clearTimeout(captionTimer);
    const holdMs = Math.max(4500, Math.min(12500, (text || '').length * 75));
    captionTimer = setTimeout(() => { if (el.textContent === text) el.textContent = ''; }, holdMs);
  }

  function cleanName(name) {
    return String(name || '').replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  }

  function normalizeForSpeech(text) {
    return String(text || '')
      .replace(/(\d+)\s*°/g, '$1 gradi')
      .replace(/\b1\s*s\b/gi, 'un secondo')
      .replace(/\b(\d+)\s*s\b/gi, '$1 secondi')
      .replace(/[«»"“”]/g, ' ')
      .replace(/(^|\s)'|'(\s|$)/g, '$1$2')
      .replace(/\s*\([^)]*\)/g, '')
      .replace(/\s+([,.;:!?])/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function buildSpokenHowTo(ex, durationSec = 15) {
    const clean = normalizeForSpeech(ex && ex.cue ? ex.cue : '');
    if (!clean) return '';
    const maxWords = durationSec <= 10 ? 19 : durationSec <= 14 ? 26 : durationSec <= 18 ? 36 : 50;
    const sentences = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
    const out = [];
    let words = 0;
    for (const s of sentences) {
      const w = s.split(/\s+/).length;
      if (out.length === 0 || words + w <= maxWords) { out.push(s); words += w; } else break;
    }
    return out.join(' ');
  }

  function getRecommendedPrepSec(ex, fallback = 14) {
    if (!ex || !getState().voiceEnabled) return fallback;
    const eng = getEngine();
    if (eng === 'system' || !audioManifest || !audioManifest.durations) return fallback;
    const dur = audioManifest.durations[eng]?.[`prep_${ex.id}`];
    if (!dur) return fallback;
    const rate = Math.max(0.88, Math.min(1.22, Number(getState().voiceRate) || 1.0));
    return Math.max(fallback, Math.min(20, Math.ceil(dur / rate + 2.4)));
  }

  function stopCurrentSource() {
    if (activeSource) {
      try { activeSource.onended = null; activeSource.stop(); } catch { /* ignore */ }
      try { activeSource.disconnect(); } catch { /* ignore */ }
      activeSource = null;
    }
    activePlaying = false;
    activePriority = 'none';
  }

  function unlockAudio() {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    // Play a 1-sample silent Web Audio buffer to unlock iOS AudioContext cleanly without stealing Spotify media focus
    try {
      const buf = ctx.createBuffer(1, 1, ctx.sampleRate);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch { /* ignore */ }
    // Pre-warm countdown clips immediately so 3-2-1 fires with zero network delay!
    const eng = getEngine();
    if (eng !== 'system') {
      ['c3', 'c2', 'c1', 'start', 'switch'].forEach(id => fetchAndDecode(`./audio/${eng}/${id}.mp3`, /^c[123]$/.test(id)));
    }
  }

  function stop() {
    stopCurrentSource();
    if (synthSupported) {
      try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
    }
    const el = document.getElementById('coachLiveCaption');
    if (el) el.textContent = '';
  }

  function speakSystem(text, priority = 'normal', opts = {}) {
    const st = getState();
    if (!st.voiceEnabled && !opts.forceEnabled) return;
    if (!text || !synthSupported) return;
    try {
      if (priority === 'high' || priority === 'countdown') window.speechSynthesis.cancel();
      else if (window.speechSynthesis.speaking) return;
      const utter = new SpeechSynthesisUtterance(text);
      const voice = getSelectedVoice();
      if (voice) { utter.voice = voice; utter.lang = voice.lang || 'it-IT'; }
      else utter.lang = 'it-IT';
      const baseRate = Math.max(0.88, Math.min(1.2, Number(st.voiceRate) || 1.04));
      utter.rate = st.voiceStyle === 'calmo' ? Math.max(0.9, baseRate - 0.04) : Math.min(1.22, baseRate + 0.06);
      utter.pitch = 1.03;
      utter.volume = 1.0;
      window.speechSynthesis.speak(utter);
    } catch { /* ignore */ }
  }

  function preloadClip(clipId) {
    const eng = getEngine();
    if (eng === 'system' || !clipId) return;
    fetchAndDecode(`./audio/${eng}/${clipId}.mp3`, /^c[123]$/.test(clipId));
  }

  async function playNeuralClip(clipId, captionText, priority = 'normal', opts = {}) {
    const st = getState();
    if (!st.voiceEnabled && !opts.forceEnabled) return;
    if (captionText) showCaption(captionText);

    const eng = getEngine();
    if (eng === 'system' || !clipId) {
      speakSystem(captionText, priority, opts);
      return;
    }

    // Priority arbitration:
    // - 'high' interrupts everything
    // - 'countdown' replaces a previous 'countdown' (so 3-2-1 NEVER stops at 3!), never interrupts 'high'
    // - 'normal' skips if anything is already playing
    if (activePlaying) {
      if (priority === 'normal') return;
      if (priority === 'countdown' && activePriority === 'high') return;
    }

    const ctx = ensureAudioCtx();
    if (!ctx) {
      speakSystem(captionText, priority, opts);
      return;
    }

    const url = `./audio/${eng}/${clipId}.mp3`;
    const isCountdown = /^c[123]$/.test(clipId);
    const buffer = await fetchAndDecode(url, isCountdown);
    if (!buffer) {
      speakSystem(captionText, priority, opts);
      return;
    }

    // Re-check state after async decode in case user paused/exited or a higher-priority clip started
    if (!getState().voiceEnabled && !opts.forceEnabled) return;
    if (activePlaying && priority === 'countdown' && activePriority === 'high') return;

    try {
      if (synthSupported) window.speechSynthesis.cancel();
      stopCurrentSource();
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const baseRate = Math.max(0.88, Math.min(1.22, Number(st.voiceRate) || 1.0));
      src.playbackRate.value = isCountdown ? 1.0 : (st.voiceStyle === 'calmo' ? Math.max(0.88, baseRate - 0.05) : baseRate);
      src.connect(voiceGain || ctx.destination);
      activeSource = src;
      activePriority = priority;
      activePlaying = true;
      src.onended = () => {
        if (activeSource === src) {
          activeSource = null;
          activePlaying = false;
          activePriority = 'none';
        }
      };
      src.start(0);
    } catch {
      stopCurrentSource();
      speakSystem(captionText, priority, opts);
    }
  }

  function speak(text, priority = 'normal', opts = {}) {
    const st = getState();
    if (!st.voiceEnabled && !opts.forceEnabled) return;
    if (!text) return;
    showCaption(text);
    if (opts.clipId && getEngine() !== 'system') {
      playNeuralClip(opts.clipId, text, priority, opts);
      return;
    }
    speakSystem(text, priority, opts);
  }

  return {
    supported: synthSupported || Boolean(typeof AudioContext !== 'undefined' || typeof webkitAudioContext !== 'undefined'),
    refreshVoices,
    unlockAudio,
    preloadClip,
    getRecommendedPrepSec,
    stop,
    speak,
    buildSpokenHowTo,
    onPrepare(ex, durationSec = 15) {
      const sname = cleanName(ex.name);
      const howTo = buildSpokenHowTo(ex, durationSec);
      const caption = `Prossimo esercizio: ${sname}! ${normalizeForSpeech(ex.cue || howTo)}`;
      playNeuralClip(`prep_${ex.id}`, caption, 'high');
    },
    onWorkStart(ex) {
      const style = getState().voiceStyle;
      if (style === 'essenziale') {
        playNeuralClip('start_ess', `Via! ${cleanName(ex.name)}!`, 'high');
      } else if (style === 'calmo') {
        playNeuralClip('start_calmo', `Si parte! ${cleanName(ex.name)}. ${ex.breath}.`, 'high');
      } else {
        playNeuralClip('start', `Via! ${cleanName(ex.name)}! ${pick(START_LINES)}`, 'high');
      }
    },
    onHalfway(ex, stepTotal) {
      const style = getState().voiceStyle;
      const bilateral = /metà|lato/i.test(ex.cue);
      if (bilateral) {
        playNeuralClip('switch', 'Metà tempo! Cambia lato subito, sempre con grinta!', 'high');
      } else if (style === 'motivante' && stepTotal >= 25) {
        playNeuralClip('halfway', pick(HALFWAY_LINES), 'normal');
      }
    },
    onRest(nextEx, durationSec = 15) {
      const sname = cleanName(nextEx.name);
      const howTo = buildSpokenHowTo(nextEx, durationSec);
      const caption = `Prossimo esercizio: ${sname}! ${normalizeForSpeech(nextEx.cue || howTo)}`;
      playNeuralClip(`prep_${nextEx.id}`, caption, 'high');
    },
    onCountdown(sec) {
      if (getState().voiceStyle === 'essenziale') return;
      if (sec === 3) playNeuralClip('c3', 'Tre!', 'countdown');
      else if (sec === 2) playNeuralClip('c2', 'Due!', 'countdown');
      else if (sec === 1) playNeuralClip('c1', 'Uno!', 'countdown');
    },
    onComplete(title) {
      playNeuralClip('complete', `Grandissimo! Hai completato ${title}! ${pick(DONE_LINES)}`, 'high');
    },
    onTest() {
      const eng = getEngine();
      const txt = eng === 'isabella'
        ? 'Andiamo! Sono Isabella, la tua coach! Spalle basse, centro di ferro e massima energia per far volare il tuo swing!'
        : 'Andiamo! Sono Diego, il tuo coach! Spalle basse, centro di ferro e massima energia per far volare il tuo swing!';
      playNeuralClip('test', txt, 'high', { forceEnabled: true });
    },
    onPause() { playNeuralClip('pause', 'Stop, in pausa!', 'high'); },
    onResume() { playNeuralClip('resume', 'Forza, si riparte!', 'high'); },
    onVoiceActivated() { playNeuralClip('voice_on', 'Voce coach attiva! Carica massima!', 'high', { forceEnabled: true }); }
  };
}
