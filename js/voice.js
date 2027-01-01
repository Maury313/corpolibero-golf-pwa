// CorpoLibero Golf PWA — Human Neural Italian Voice Coach (Isabella HD & Diego HD) + Web Speech Fallback

const synthSupported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
let availableVoices = [];
let audioCtx = null;
let captionTimer = null;

// Single persistent audio element unlocked on first user gesture (essential for iOS Safari / Android Chrome)
const voiceAudio = typeof Audio !== 'undefined' ? new Audio() : null;
if (voiceAudio) {
  voiceAudio.preload = 'auto';
  try { voiceAudio.playsInline = true; } catch { /* ignore */ }
}
const preloadAudio = typeof Audio !== 'undefined' ? new Audio() : null;
if (preloadAudio) {
  preloadAudio.preload = 'auto';
}

let activePriority = 'none';
let activeAudioPlaying = false;
let audioManifest = null;
let manifestPromise = null;
let unlocked = false;

// Tiny silent WAV data URI for reliable iOS audio element unlock on user gesture
const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

// Natural spoken Italian phrasing (used for Web Speech fallback)
const START_LINES = [
  'Ottimo ritmo, controllo e fluidità.',
  'Spingi bene e mantieni il centro saldo.',
  'Bene così, spalle basse e respiro regolare.',
  'Cerca la massima qualità in ogni movimento.',
  'Benissimo, senti lavorare il corpo per il tuo swing.'
];

const HALFWAY_LINES = [
  'Sei a metà, stai andando benissimo.',
  'Ottimo ritmo, continua così fino alla fine.',
  'A metà tempo. Mantieni la postura bella pulita.',
  'Perfetto, ultimi secondi con grande controllo.'
];

const REST_LINES = [
  'Stop, ottimo lavoro. Sciogli le spalle e respira.',
  'Ben fatto. Prendi un bel respiro profondo.',
  'Ottimo così. Recupera con calma.'
];

const DONE_LINES = [
  'Davvero un ottimo lavoro, il tuo swing ti ringrazierà.',
  'Sessione completata alla grande. Complimenti per la costanza.',
  'Benissimo, oggi hai fatto un bel passo avanti.'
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
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
}

export function playTone(enabled, freq, duration = 0.12, type = 'sine', volume = 0.09, delay = 0) {
  if (!enabled) return;
  try {
    ensureAudioCtx();
    if (!audioCtx) return;
    const now = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch { /* ignore */ }
}

export const chimeCountdown = on => playTone(on, 587, 0.08, 'sine', 0.08);
export const chimeWorkStart = on => {
  playTone(on, 523, 0.10, 'triangle', 0.09, 0);
  playTone(on, 659, 0.10, 'triangle', 0.10, 0.08);
  playTone(on, 784, 0.22, 'triangle', 0.10, 0.16);
};
export const chimeRestStart = on => {
  playTone(on, 523, 0.14, 'sine', 0.08, 0);
  playTone(on, 392, 0.24, 'sine', 0.07, 0.11);
};
export const chimeHalfway = on => {
  playTone(on, 659, 0.09, 'sine', 0.09, 0);
  playTone(on, 784, 0.12, 'sine', 0.09, 0.10);
};
export const chimeComplete = on => {
  playTone(on, 523, 0.14, 'triangle', 0.10, 0);
  playTone(on, 659, 0.14, 'triangle', 0.10, 0.10);
  playTone(on, 784, 0.16, 'triangle', 0.11, 0.20);
  playTone(on, 1046, 0.36, 'sine', 0.11, 0.31);
};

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

if (typeof window !== 'undefined') {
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
          ? 'Voce neurale studio Isabella (Donna · Italiana HD): suono caldo e naturale su iPhone e Android, salvata in cache automaticamente.'
          : 'Voce neurale studio Diego (Uomo · Italiano HD): suono caldo e naturale su iPhone e Android, salvata in cache automaticamente.';
      }
      return;
    }

    if (!sel || !status) return;
    if (!synthSupported) {
      sel.innerHTML = `<option value="">Non supportato in questo browser</option>`;
      sel.disabled = true;
      status.textContent = 'Sintesi vocale di sistema non supportata qui: scegli Isabella o Diego (Neurali HD).';
      return;
    }

    const it = getItalianVoices();
    const cleanIt = it.filter(v => !ROBOTIC_PATTERN.test(v.name || ''));
    const list = cleanIt.length > 0 ? cleanIt : (it.length > 0 ? it : availableVoices);

    if (list.length === 0) {
      sel.innerHTML = `<option value="">Voce predefinita di sistema</option>`;
      sel.disabled = false;
      status.textContent = 'Nessuna voce italiana trovata sul dispositivo. Ti consigliamo Isabella o Diego (Neurali HD).';
      return;
    }
    sel.disabled = false;
    sel.innerHTML = list.map(v => {
      const hd = /premium|enhanced|migliorata|neural|natural|google\s+italiano/i.test(v.name || '') ? ' · HD' : '';
      return `<option value="${escapeHtml(v.voiceURI)}">${escapeHtml(v.name)}${hd}</option>`;
    }).join('');
    const chosen = getSelectedVoice();
    if (chosen) sel.value = chosen.voiceURI;
    status.textContent = 'Modalità browser attiva: se suona metallica sul telefono, scegli Isabella o Diego (Neurali HD) qui sopra.';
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

  if (voiceAudio) {
    voiceAudio.addEventListener('ended', () => {
      activeAudioPlaying = false;
      activePriority = 'none';
    });
    voiceAudio.addEventListener('error', () => {
      activeAudioPlaying = false;
      activePriority = 'none';
    });
    voiceAudio.addEventListener('pause', () => {
      activeAudioPlaying = false;
    });
  }

  function showCaption(text) {
    const el = document.getElementById('coachLiveCaption');
    if (!el) return;
    el.textContent = text;
    clearTimeout(captionTimer);
    const holdMs = Math.max(5000, Math.min(13000, (text || '').length * 80));
    captionTimer = setTimeout(() => { if (el.textContent === text) el.textContent = ''; }, holdMs);
  }

  function cleanName(name) {
    return String(name || '')
      .replace(/\s*\([^)]*\)/g, '')
      .replace(/\s+/g, ' ')
      .trim();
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
      if (out.length === 0 || words + w <= maxWords) {
        out.push(s);
        words += w;
      } else {
        break;
      }
    }
    return out.join(' ');
  }

  function getRecommendedPrepSec(ex, fallback = 15) {
    if (!ex || !getState().voiceEnabled) return fallback;
    const eng = getEngine();
    if (eng === 'system' || !audioManifest || !audioManifest.durations) return fallback;
    const dur = audioManifest.durations[eng]?.[`prep_${ex.id}`];
    if (!dur) return fallback;
    const rate = Math.max(0.85, Math.min(1.25, Number(getState().voiceRate) || 1.0));
    const adjusted = dur / rate;
    return Math.max(fallback, Math.min(22, Math.ceil(adjusted + 2.0)));
  }

  function unlockAudio() {
    ensureAudioCtx();
    if (!voiceAudio || unlocked) return;
    try {
      voiceAudio.muted = true;
      voiceAudio.src = SILENT_WAV;
      const p = voiceAudio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          voiceAudio.pause();
          voiceAudio.muted = false;
          unlocked = true;
        }).catch(() => {
          voiceAudio.muted = false;
        });
      } else {
        voiceAudio.muted = false;
        unlocked = true;
      }
    } catch {
      voiceAudio.muted = false;
    }
  }

  function stop() {
    if (voiceAudio) {
      try { voiceAudio.pause(); voiceAudio.currentTime = 0; } catch { /* ignore */ }
    }
    activeAudioPlaying = false;
    activePriority = 'none';
    if (synthSupported) {
      try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
    }
    const el = document.getElementById('coachLiveCaption');
    if (el) el.textContent = '';
  }

  function speakSystem(text, priority = 'normal', opts = {}) {
    const st = getState();
    if (!st.voiceEnabled && !opts.forceEnabled) return;
    if (!text) return;
    if (!synthSupported) return;
    try {
      if (priority === 'high') {
        window.speechSynthesis.cancel();
      } else if (window.speechSynthesis.speaking) {
        return;
      }
      const utter = new SpeechSynthesisUtterance(text);
      const voice = getSelectedVoice();
      if (voice) {
        utter.voice = voice;
        utter.lang = voice.lang || 'it-IT';
      } else {
        utter.lang = 'it-IT';
      }
      const baseRate = Math.max(0.88, Math.min(1.18, Number(st.voiceRate) || 1.0));
      utter.rate = st.voiceStyle === 'calmo' ? Math.max(0.88, baseRate - 0.04) : baseRate;
      utter.pitch = 1.0;
      utter.volume = 1.0;
      window.speechSynthesis.speak(utter);
    } catch { /* ignore */ }
  }

  function preloadClip(clipId) {
    const eng = getEngine();
    if (!preloadAudio || eng === 'system' || !clipId) return;
    const url = `./audio/${eng}/${clipId}.mp3`;
    if (preloadAudio.dataset.lastUrl === url) return;
    preloadAudio.dataset.lastUrl = url;
    try {
      preloadAudio.src = url;
      preloadAudio.load();
    } catch { /* ignore */ }
  }

  function playNeuralClip(clipId, captionText, priority = 'normal', opts = {}) {
    const st = getState();
    if (!st.voiceEnabled && !opts.forceEnabled) return;
    if (captionText) showCaption(captionText);

    const eng = getEngine();
    if (eng === 'system' || !voiceAudio || !clipId) {
      speakSystem(captionText, priority, opts);
      return;
    }

    const isSpeaking = activeAudioPlaying || (!voiceAudio.paused && !voiceAudio.ended && voiceAudio.currentTime > 0);
    if (priority !== 'high' && isSpeaking) return;

    const url = `./audio/${eng}/${clipId}.mp3`;
    try {
      if (synthSupported) window.speechSynthesis.cancel();
      voiceAudio.pause();
      voiceAudio.muted = false;
      voiceAudio.src = url;
      const baseRate = Math.max(0.88, Math.min(1.18, Number(st.voiceRate) || 1.0));
      voiceAudio.playbackRate = st.voiceStyle === 'calmo' ? Math.max(0.88, baseRate - 0.04) : baseRate;
      if ('preservesPitch' in voiceAudio) voiceAudio.preservesPitch = true;
      if ('webkitPreservesPitch' in voiceAudio) voiceAudio.webkitPreservesPitch = true;
      voiceAudio.volume = 1.0;
      activePriority = priority;
      activeAudioPlaying = true;
      const p = voiceAudio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          activeAudioPlaying = false;
          activePriority = 'none';
          // Seamless fallback to system speech if offline & uncached or blocked
          speakSystem(captionText, priority, opts);
        });
      }
    } catch {
      activeAudioPlaying = false;
      activePriority = 'none';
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
    supported: synthSupported || Boolean(voiceAudio),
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
      const caption = `Prossimo esercizio: ${sname}. ${normalizeForSpeech(ex.cue || howTo)}`;
      playNeuralClip(`prep_${ex.id}`, caption, 'high');
    },
    onWorkStart(ex) {
      const style = getState().voiceStyle;
      if (style === 'essenziale') {
        playNeuralClip('start_ess', `Via! ${cleanName(ex.name)}.`, 'high');
      } else if (style === 'calmo') {
        playNeuralClip('start_calmo', `Inizia con calma: ${cleanName(ex.name)}. ${ex.breath}.`, 'high');
      } else {
        playNeuralClip('start', `Via! ${cleanName(ex.name)}. ${pick(START_LINES)}`, 'high');
      }
    },
    onHalfway(ex, stepTotal) {
      const style = getState().voiceStyle;
      const bilateral = /metà|lato/i.test(ex.cue);
      if (bilateral) {
        playNeuralClip('switch', 'Metà tempo, cambia lato con controllo.', 'high');
      } else if (style === 'motivante' && stepTotal >= 25) {
        playNeuralClip('halfway', pick(HALFWAY_LINES), 'normal');
      }
    },
    onRest(nextEx, durationSec = 15) {
      const sname = cleanName(nextEx.name);
      const howTo = buildSpokenHowTo(nextEx, durationSec);
      const caption = `Prossimo esercizio: ${sname}. ${normalizeForSpeech(nextEx.cue || howTo)}`;
      playNeuralClip(`prep_${nextEx.id}`, caption, 'high');
    },
    onCountdown(sec) {
      if (getState().voiceStyle === 'essenziale') return;
      if (sec === 3) playNeuralClip('c3', 'Tre', 'normal');
      else if (sec === 2) playNeuralClip('c2', 'Due', 'normal');
      else if (sec === 1) playNeuralClip('c1', 'Uno', 'normal');
    },
    onComplete(title) {
      playNeuralClip('complete', `Ottimo lavoro, hai completato ${title}! ${pick(DONE_LINES)}`, 'high');
    },
    onTest() {
      const eng = getEngine();
      const txt = eng === 'isabella'
        ? 'Ciao! Sono la tua coach vocale. Spalle sciolte, respiro regolare e pronti per un grande allenamento di golf!'
        : 'Ciao! Sono il tuo coach vocale. Spalle sciolte, respiro regolare e pronti per un grande allenamento di golf!';
      playNeuralClip('test', txt, 'high', { forceEnabled: true });
    },
    onPause() {
      playNeuralClip('pause', 'In pausa.', 'high');
    },
    onResume() {
      playNeuralClip('resume', 'Si riparte!', 'high');
    },
    onVoiceActivated() {
      playNeuralClip('voice_on', 'Voce guida attiva! Pronto a dare il massimo.', 'high', { forceEnabled: true });
    }
  };
}
