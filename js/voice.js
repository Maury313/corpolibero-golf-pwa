// CorpoLibero Golf PWA — High-Energy Italian Voice Coach & Upbeat Web Audio Chimes

const synthSupported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
let availableVoices = [];
let audioCtx = null;
let captionTimer = null;

const PREPARE_PUNCHY = [
  name => `Ehi, ci siamo! Prepara ${name}! Carico!`,
  name => `Pronto a spingere? Prossimo: ${name}!`,
  name => `Focus totale! Si parte tra un attimo con ${name}!`
];

const START_PUNCHY = [
  'Dai così, energia e controllo!',
  'Spalle sciolte, ritmo vivo!',
  'Spingi bene! Ogni rep allunga il tuo drive!',
  'Forza! Fallo bello pulito e dinamico!',
  'Testa ferma, core attivo! Grande!'
];

const HALFWAY_PUNCHY = [
  'SEI A METÀ! Non mollare, stai andando forte!',
  'OTTIMO RITMO! Tieni alto il livello fino in fondo!',
  'FORZA, SEI GIÀ A METÀ! Postura bella solida!',
  'SPETTACOLO! Ancora pochi secondi così!'
];

const REST_PUNCHY = [
  'OTTIMO LAVORO! Scarica le spalle e respira!',
  'GRANDE! Un bel respiro e ricarica!',
  'BOOM, FATTO! Recupera veloce!'
];

const DONE_PUNCHY = [
  'CHE SESSIONE! Hai spaccato! Il tuo swing volerà!',
  'FANTASTICO! Costanza da campione, buonissimo gioco!',
  'GRANDISSIMO LAVORO! Oggi hai fatto la differenza sul tuo corpo!'
];

const pick = arr => arr[Math.floor(Math.random() * arr.length)];

export function ensureAudioCtx() {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
}

export function playTone(enabled, freq, duration = 0.12, type = 'sine', volume = 0.1, delay = 0) {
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
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch { /* ignore */ }
}

// Upbeat, bright athletic cues
export const chimeCountdown = on => playTone(on, 640, 0.08, 'triangle', 0.09);
export const chimeWorkStart = on => {
  playTone(on, 587, 0.10, 'triangle', 0.11, 0);
  playTone(on, 784, 0.10, 'triangle', 0.12, 0.08);
  playTone(on, 1046, 0.22, 'triangle', 0.13, 0.16);
};
export const chimeRestStart = on => {
  playTone(on, 523, 0.14, 'sine', 0.09, 0);
  playTone(on, 392, 0.24, 'sine', 0.08, 0.11);
};
export const chimeHalfway = on => {
  playTone(on, 740, 0.09, 'triangle', 0.10, 0);
  playTone(on, 880, 0.12, 'triangle', 0.11, 0.10);
};
export const chimeComplete = on => {
  playTone(on, 523, 0.14, 'triangle', 0.11, 0);
  playTone(on, 659, 0.14, 'triangle', 0.11, 0.10);
  playTone(on, 784, 0.16, 'triangle', 0.12, 0.20);
  playTone(on, 1046, 0.36, 'triangle', 0.13, 0.31);
  playTone(on, 1318, 0.45, 'sine', 0.09, 0.40);
};

export function createVoiceCoach(getState, escapeHtml) {
  function getItalianVoices() {
    return availableVoices
      .filter(v => (v.lang || '').toLowerCase().startsWith('it'))
      .sort((a, b) => {
        const sc = v => /natural|neural|google|alice|federica|eloisa|elsa|luca|diego|isabella/i.test(v.name) ? 1 : 0;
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
      ? `${it.length} ${it.length === 1 ? 'voce italiana disponibile' : 'voci italiane disponibili'}. Suggerimento: prova le voci "Google" o "Enhanced" per più espressività.`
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

  function speak(text, priority = 'normal', opts = {}) {
    const st = getState();
    const { forceEnabled = false, boost = 0 } = typeof opts === 'boolean' ? { forceEnabled: opts } : opts;
    if (text) showCaption(text);
    if ((!st.voiceEnabled && !forceEnabled) || !synthSupported || !text) return;
    try {
      if (priority === 'high') window.speechSynthesis.cancel();
      else if (window.speechSynthesis.speaking) return;

      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'it-IT';
      utter.volume = 1.0;

      const baseRate = Number(st.voiceRate) || 1.12;
      if (st.voiceStyle === 'motivante') {
        // Energetic, bright, lively trainer delivery!
        utter.rate = Math.max(0.85, Math.min(1.38, baseRate + boost * 0.04));
        utter.pitch = Math.min(1.32, 1.12 + boost * 0.08);
      } else if (st.voiceStyle === 'calmo') {
        utter.rate = Math.max(0.82, Math.min(1.2, baseRate - 0.08));
        utter.pitch = 0.99;
      } else {
        utter.rate = Math.max(0.85, Math.min(1.3, baseRate));
        utter.pitch = 1.06;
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
    onPrepare(ex) {
      const style = getState().voiceStyle;
      if (style === 'essenziale') speak(`Pronti: ${ex.name}!`, 'high', { boost: 0.5 });
      else if (style === 'calmo') speak(`Preparati con calma per ${ex.name}. Prendi postura e respira.`, 'high');
      else speak(pick(PREPARE_PUNCHY)(ex.name), 'high', { boost: 1 });
    },
    onWorkStart(ex) {
      const style = getState().voiceStyle;
      if (style === 'essenziale') speak(`Via! ${ex.name}!`, 'high', { boost: 1 });
      else if (style === 'calmo') speak(`Inizia ${ex.name}. ${ex.breath}.`, 'high');
      else speak(`VIA! ${ex.name}! ${pick(START_PUNCHY)}`, 'high', { boost: 1.4 });
    },
    onHalfway(ex, stepTotal) {
      const style = getState().voiceStyle;
      const bilateral = /metà|lato/i.test(ex.cue);
      if (bilateral) {
        speak(style === 'essenziale' ? 'Cambia lato!' : 'METÀ! Cambia lato adesso! Forza, ritmo!', 'high', { boost: 1.3 });
      } else if (style === 'motivante' && stepTotal >= 25) {
        speak(pick(HALFWAY_PUNCHY), 'normal', { boost: 1.2 });
      }
    },
    onRest(nextEx) {
      const style = getState().voiceStyle;
      if (style === 'essenziale') speak(`Stop! Poi ${nextEx.name}`, 'high');
      else if (style === 'calmo') speak(`Stop, rilassa le spalle. Respira lento. Tra poco: ${nextEx.name}.`, 'high');
      else speak(`${pick(REST_PUNCHY)} Prossimo: ${nextEx.name}!`, 'high', { boost: 0.8 });
    },
    onCountdown(sec) {
      if (getState().voiceStyle === 'essenziale') return;
      const w = sec === 3 ? 'Tre!' : sec === 2 ? 'Due!' : sec === 1 ? 'Uno!' : '';
      if (w) speak(w, 'normal', { boost: 1.6 });
    },
    onComplete(title) {
      speak(`WOW! Hai completato ${title}! ${pick(DONE_PUNCHY)}`, 'high', { boost: 1.5 });
    }
  };
}
