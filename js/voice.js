// CorpoLibero Golf PWA — Natural, Warm & Energetic Italian Voice Coach (Anti-Robotic Tuning)

const synthSupported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
let availableVoices = [];
let audioCtx = null;
let captionTimer = null;

// Natural spoken Italian phrasing (avoid ALL-CAPS shouting which distorts Web Speech prosody)
const PREPARE_LINES = [
  name => `Ci siamo, prepara ${name}. Respira e prendi posizione.`,
  name => `Prossimo esercizio, ${name}. Prepara bene la postura.`,
  name => `Tra poco si parte con ${name}. Rilassa le spalle.`
];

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

// Novelty/robotic macOS/iOS voices to push to the bottom
const ROBOTIC_PATTERN = /eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley|albert|boing|bells|bubbles|cellos|espeak|compact/i;

function scoreItalianVoice(v) {
  const name = v.name || '';
  if (ROBOTIC_PATTERN.test(name)) return -10;
  let score = 0;
  if (/premium|enhanced|migliorata|neural|natural/i.test(name)) score += 50;
  if (/google\s+italiano/i.test(name)) score += 45;
  if (/federica|eloisa|isabella|elsa|diego|paola|alice|luca|cosimo/i.test(name)) score += 20;
  if (!v.localService) score += 8; // network neural voices generally sound smoother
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

// Clean, warm upbeat chimes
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

export function createVoiceCoach(getState, escapeHtml) {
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
    // Always pick the highest-ranked natural Italian voice
    return it[0] || availableVoices[0] || null;
  }

  function populateSelect() {
    const sel = document.getElementById('voiceSelect');
    const status = document.getElementById('voiceSupportStatus');
    if (!sel || !status) return;

    if (!synthSupported) {
      sel.innerHTML = `<option value="">Non supportato in questo browser</option>`;
      sel.disabled = true;
      status.textContent = 'Sintesi vocale non supportata qui: useremo i segnali sonori del timer.';
      return;
    }

    const it = getItalianVoices();
    const cleanIt = it.filter(v => !ROBOTIC_PATTERN.test(v.name || ''));
    const list = cleanIt.length > 0 ? cleanIt : (it.length > 0 ? it : availableVoices);

    if (list.length === 0) {
      sel.innerHTML = `<option value="">Voce predefinita di sistema</option>`;
      sel.disabled = false;
      status.textContent = 'Nessuna voce italiana elencata: verrà usata la voce predefinita o i segnali audio.';
      return;
    }
    sel.disabled = false;
    sel.innerHTML = list.map(v => {
      const hd = /premium|enhanced|migliorata|neural|natural|google\s+italiano/i.test(v.name || '') ? ' · HD' : '';
      return `<option value="${escapeHtml(v.voiceURI)}">${escapeHtml(v.name)}${hd}</option>`;
    }).join('');
    const chosen = getSelectedVoice();
    if (chosen) sel.value = chosen.voiceURI;
    status.textContent = 'Per la voce più umana su iPhone: Impostazioni → Accessibilità → Contenuto letto ad alta voce → Voci → Italiano → scarica "Federica" o "Alice (Migliorata)". Su Android scegli la voce "Google" in qualità alta.';
  }

  function refreshVoices() {
    if (!synthSupported) { availableVoices = []; return; }
    try { availableVoices = window.speechSynthesis.getVoices() || []; } catch { availableVoices = []; }
    populateSelect();
  }

  if (synthSupported) {
    refreshVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }
  }

  function showCaption(text) {
    const el = document.getElementById('coachLiveCaption');
    if (!el) return;
    el.textContent = text;
    clearTimeout(captionTimer);
    const holdMs = Math.max(5000, Math.min(11000, (text || '').length * 75));
    captionTimer = setTimeout(() => { if (el.textContent === text) el.textContent = ''; }, holdMs);
  }

  function normalizeForSpeech(text) {
    return String(text || '')
      .replace(/(\d+)\s*°/g, '$1 gradi')
      .replace(/\b1\s*s\b/gi, 'un secondo')
      .replace(/\b(\d+)\s*s\b/gi, '$1 secondi')
      .replace(/[«»"“”]/g, ' ')
      .replace(/(^|\s)'|'(\s|$)/g, '$1$2')
      .replace(/\s*\([^)]*\)/g, '') // remove terse parentheticals for smoother listening
      .replace(/\s+([,.;:!?])/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function buildSpokenHowTo(ex, durationSec = 15) {
    const clean = normalizeForSpeech(ex && ex.cue ? ex.cue : '');
    if (!clean) return '';
    // Keep pace comfortable inside the rest/prepare countdown window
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

  function stop() {
    if (!synthSupported) return;
    try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
  }

  function speak(text, priority = 'normal', opts = {}) {
    const st = getState();
    const { forceEnabled = false } = typeof opts === 'boolean' ? { forceEnabled: opts } : opts;
    if (text) showCaption(text);
    if ((!st.voiceEnabled && !forceEnabled) || !synthSupported || !text) return;
    try {
      if (priority === 'high') window.speechSynthesis.cancel();
      else if (window.speechSynthesis.speaking) return;

      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'it-IT';
      utter.volume = 1.0;

      // Keep pitch & rate in natural human sweet-spot to avoid metallic/robotic distortion!
      const userRate = Number(st.voiceRate) || 1.02;
      if (st.voiceStyle === 'motivante') {
        utter.rate = Math.max(0.90, Math.min(1.18, userRate));
        utter.pitch = 1.02;
      } else if (st.voiceStyle === 'calmo') {
        utter.rate = Math.max(0.86, Math.min(1.06, userRate - 0.06));
        utter.pitch = 0.98;
      } else {
        utter.rate = Math.max(0.92, Math.min(1.15, userRate));
        utter.pitch = 1.0;
      }

      const v = getSelectedVoice();
      if (v) utter.voice = v;
      window.speechSynthesis.speak(utter);
    } catch { /* ignore */ }
  }

  return {
    refreshVoices,
    stop,
    speak,
    buildSpokenHowTo,
    onPrepare(ex, durationSec = 12) {
      const style = getState().voiceStyle;
      const howTo = buildSpokenHowTo(ex, durationSec);
      if (style === 'essenziale') {
        speak(`Preparati, ${ex.name}. ${howTo}`, 'high');
      } else if (style === 'calmo') {
        speak(`Preparati con calma per ${ex.name}. ${howTo}`, 'high');
      } else {
        speak(`Ci siamo, primo esercizio: ${ex.name}. ${howTo}`, 'high');
      }
    },
    onWorkStart(ex) {
      const style = getState().voiceStyle;
      if (style === 'essenziale') speak(`Via, ${ex.name}.`, 'high');
      else if (style === 'calmo') speak(`Inizia ${ex.name}. ${ex.breath}.`, 'high');
      else speak(`Si parte, ${ex.name}. ${pick(START_LINES)}`, 'high');
    },
    onHalfway(ex, stepTotal) {
      const style = getState().voiceStyle;
      const bilateral = /metà|lato/i.test(ex.cue);
      if (bilateral) {
        speak(style === 'essenziale' ? 'Cambia lato.' : 'Metà tempo, cambia lato con controllo.', 'high');
      } else if (style === 'motivante' && stepTotal >= 25) {
        speak(pick(HALFWAY_LINES), 'normal');
      }
    },
    onRest(nextEx, durationSec = 15) {
      const style = getState().voiceStyle;
      const howTo = buildSpokenHowTo(nextEx, durationSec);
      if (style === 'essenziale') {
        speak(`Stop. Prossimo: ${nextEx.name}. ${howTo}`, 'high');
      } else if (style === 'calmo') {
        speak(`Rilassa le spalle. Prossimo esercizio: ${nextEx.name}. ${howTo}`, 'high');
      } else {
        speak(`${pick(REST_LINES)} Prossimo: ${nextEx.name}. ${howTo}`, 'high');
      }
    },
    onCountdown(sec) {
      if (getState().voiceStyle === 'essenziale') return;
      const w = sec === 3 ? 'Tre' : sec === 2 ? 'Due' : sec === 1 ? 'Uno' : '';
      if (w) speak(w, 'normal');
    },
    onComplete(title) {
      speak(`Ottimo, hai completato ${title}. ${pick(DONE_LINES)}`, 'high');
    }
  };
}
