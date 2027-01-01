// CorpoLibero Golf PWA — Italian Motivating Voice Coach & Web Audio Chimes

const synthSupported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
let availableVoices = [];
let audioCtx = null;
let captionTimer = null;

const MOTIVATION_START = [
  'Controllo e fluidità!',
  'Respira bene e ascolta il corpo.',
  'Ogni ripetizione costruisce uno swing migliore.',
  'Spalle basse, ritmo costante!'
];
const MOTIVATION_HALFWAY = [
  'Sei a metà, ottimo ritmo! Continua così!',
  'Perfetto! Restiamo fluidi e precisi fino in fondo.',
  'Grande energia! Mantieni la postura forte.',
  'A metà strada: senti la stabilità crescere.'
];
const MOTIVATION_REST = [
  'Ottimo lavoro! Sciogli le spalle.',
  'Bravissimo! Un bel respiro profondo.',
  'Ben fatto! Recupera e preparati al prossimo.'
];
const MOTIVATION_DONE = [
  'Fantastico! Il tuo swing ti ringrazierà.',
  'Sessione completata alla grande! Buona pratica.',
  'Ottima costanza! Un passo in più verso colpi più solidi.'
];

const pick = arr => arr[Math.floor(Math.random() * arr.length)];

export function ensureAudioCtx() {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
}

export function playTone(enabled, freq, duration = 0.12, type = 'sine', volume = 0.08, delay = 0) {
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
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch { /* ignore */ }
}

export const chimeCountdown = on => playTone(on, 520, 0.09, 'sine', 0.06);
export const chimeWorkStart = on => { playTone(on, 660, 0.14, 'triangle', 0.09, 0); playTone(on, 880, 0.22, 'triangle', 0.08, 0.1); };
export const chimeRestStart = on => { playTone(on, 440, 0.16, 'sine', 0.07, 0); playTone(on, 350, 0.22, 'sine', 0.06, 0.11); };
export const chimeHalfway   = on => { playTone(on, 587, 0.11, 'sine', 0.06, 0); playTone(on, 587, 0.11, 'sine', 0.06, 0.13); };
export const chimeComplete  = on => {
  playTone(on, 523, 0.18, 'triangle', 0.09, 0);
  playTone(on, 659, 0.18, 'triangle', 0.09, 0.12);
  playTone(on, 784, 0.28, 'triangle', 0.1, 0.24);
  playTone(on, 1046, 0.42, 'sine', 0.09, 0.38);
};

export function createVoiceCoach(getState, escapeHtml) {
  function getItalianVoices() {
    return availableVoices
      .filter(v => (v.lang || '').toLowerCase().startsWith('it'))
      .sort((a, b) => {
        const sc = v => /natural|neural|google|alice|federica|eloisa|luca|elsa/i.test(v.name) ? 1 : 0;
        return sc(b) - sc(a);
      });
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
    const status = document.getElementById('voiceSupportStatus');
    if (!sel || !status) return;

    if (!synthSupported) {
      sel.innerHTML = `<option value="">Non supportato in questo browser</option>`;
      sel.disabled = true;
      status.textContent = 'Sintesi vocale non supportata qui: useremo i segnali sonori del timer.';
      return;
    }

    const it = getItalianVoices();
    const list = it.length > 0 ? it : availableVoices;
    if (list.length === 0) {
      sel.innerHTML = `<option value="">Voce predefinita di sistema</option>`;
      sel.disabled = false;
      status.textContent = 'Nessuna voce italiana elencata: verrà usata la voce predefinita o i segnali audio.';
      return;
    }
    sel.disabled = false;
    sel.innerHTML = list.map(v =>
      `<option value="${escapeHtml(v.voiceURI)}">${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`
    ).join('');
    const chosen = getSelectedVoice();
    if (chosen) sel.value = chosen.voiceURI;
    status.textContent = it.length > 0
      ? `${it.length} ${it.length === 1 ? 'voce italiana disponibile' : 'voci italiane disponibili'} e pronte.`
      : 'Nessuna voce it-IT dedicata trovata: verrà usata quella del dispositivo.';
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
    captionTimer = setTimeout(() => { if (el.textContent === text) el.textContent = ''; }, 5000);
  }

  function stop() {
    if (!synthSupported) return;
    try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
  }

  function speak(text, priority = 'normal', forceEnabled = false) {
    const st = getState();
    if (text) showCaption(text);
    if ((!st.voiceEnabled && !forceEnabled) || !synthSupported || !text) return;
    try {
      if (priority === 'high') window.speechSynthesis.cancel();
      else if (window.speechSynthesis.speaking) return;

      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'it-IT';
      utter.rate = Math.max(0.8, Math.min(1.25, Number(st.voiceRate) || 1.0));
      utter.pitch = st.voiceStyle === 'motivante' ? 1.04 : 0.98;
      const v = getSelectedVoice();
      if (v) utter.voice = v;
      window.speechSynthesis.speak(utter);
    } catch { /* ignore */ }
  }

  return {
    refreshVoices,
    stop,
    speak,
    onPrepare(ex) {
      const style = getState().voiceStyle;
      if (style === 'essenziale') speak(`Preparati: ${ex.name}`, 'high');
      else if (style === 'calmo') speak(`Preparati con calma per ${ex.name}. Prendi postura e respira.`, 'high');
      else speak(`Pronto? Partiamo con ${ex.name}! Prepara la postura!`, 'high');
    },
    onWorkStart(ex) {
      const style = getState().voiceStyle;
      if (style === 'essenziale') speak(`Via! ${ex.name}`, 'high');
      else if (style === 'calmo') speak(`Inizia ${ex.name}. ${ex.breath}.`, 'high');
      else speak(`Via! ${ex.name}. ${pick(MOTIVATION_START)}`, 'high');
    },
    onHalfway(ex, stepTotal) {
      const style = getState().voiceStyle;
      const bilateral = /metà|lato/i.test(ex.cue);
      if (bilateral) {
        speak(style === 'essenziale' ? 'Cambia lato' : 'Metà tempo! Cambia lato con controllo.', 'high');
      } else if (style === 'motivante' && stepTotal >= 25) {
        speak(pick(MOTIVATION_HALFWAY), 'normal');
      }
    },
    onRest(nextEx) {
      const style = getState().voiceStyle;
      if (style === 'essenziale') speak(`Recupero. Poi ${nextEx.name}`, 'high');
      else if (style === 'calmo') speak(`Stop e rilassa le spalle. Respira lento. Tra poco: ${nextEx.name}.`, 'high');
      else speak(`${pick(MOTIVATION_REST)} Prossimo: ${nextEx.name}.`, 'high');
    },
    onCountdown(sec) {
      if (getState().voiceStyle === 'essenziale') return;
      const w = sec === 3 ? 'Tre' : sec === 2 ? 'Due' : sec === 1 ? 'Uno' : '';
      if (w) speak(w, 'normal');
    },
    onComplete(title) {
      speak(`Grande! Hai completato ${title}. ${pick(MOTIVATION_DONE)}`, 'high');
    }
  };
}
