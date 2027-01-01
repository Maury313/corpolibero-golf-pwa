# CorpoLibero Golf — Progressive Web App (PWA)

App web installabile per allenarsi a casa **senza attrezzi** in modo specifico per il **golf**: elasticità del tronco, distanza e potenza esplosiva, stabilità, equilibrio, prevenzione di schiena/spalle/polsi, **voce guida motivante in italiano** e **dimostrazioni video** (loop animato 60fps offline, caricamento MP4 persistenti in IndexedDB e embed YouTube/MP4).

Nessuna dipendenza esterna o build richiesta: funziona subito offline dopo la prima apertura.

## Struttura del progetto

```text
corpolibero-golf-pwa/
├── index.html             # Shell HTML installabile (meta PWA, temi, modali, player)
├── manifest.webmanifest   # Web App Manifest (nome, icone, scorciatoie Home)
├── sw.js                  # Service Worker offline-first (precache completa)
├── css/
│   └── styles.css         # Design system Vanilla CSS (tema chiaro/scuro automatico)
├── js/
│   ├── app.js             # Controller principale, piano multi-obiettivo, install prompt
│   ├── data.js            # 35 esercizi golf, 6 obiettivi, 9 schede complete
│   ├── db.js              # IndexedDB per salvare i tuoi video MP4 offline
│   ├── demo.js            # Motore animato 60fps Canvas + icone SVG
│   └── voice.js           # Voce guida italiana (Web Speech API) + segnali audio
├── icons/
│   ├── icon.svg
│   ├── icon-192.png
│   ├── icon-512.png
│   ├── icon-maskable-512.png
│   └── apple-touch-icon.png
└── README.md
```

## Avvio in locale

Le PWA e i Service Worker richiedono `http://localhost` o `https://` (non aprire `index.html` con doppio click `file://`).

Con Python 3:
```bash
cd corpolibero-golf-pwa
python3 -m http.server 8080
```
Oppure con Node.js:
```bash
npx serve corpolibero-golf-pwa -l 8080
```
Poi apri l'indirizzo mostrato nel terminale sul tuo browser locale.

## Pubblicazione gratuita e installazione su smartphone

Per installarla su **Android** o **iPhone** come una vera app serve pubblicarla su **HTTPS**:

1. **Netlify Drop** (più veloce, zero comandi): trascina la cartella `corpolibero-golf-pwa` su [app.netlify.com/drop](https://app.netlify.com/drop).
2. **GitHub Pages**: carica questa cartella su un repository GitHub e attiva *Settings → Pages → Deploy from branch*.
3. **Vercel**: importa la cartella/repository come sito statico (nessun comando di build).

### Come installarla
- **Android (Chrome)**: apri il link HTTPS e tocca il banner **Installa app** (oppure menu `⋮` → *Installa app*).
- **iPhone / iPad (Safari)**: apri il link HTTPS, tocca **Condividi** → **Aggiungi alla schermata Home**.
- **Scorciatoie**: tenendo premuta l'icona app puoi lanciare subito *Riscaldamento Pre-Giro* o *Elasticità Tronco*.

## Come usare i video reali degli esercizi

Apri qualsiasi esercizio in **Esercizi**:
- **Carica MP4 (salvato offline)**: seleziona un file video dal dispositivo (es. registrato dal tuo maestro); viene salvato in **IndexedDB** e resta disponibile offline anche dopo aver chiuso l'app.
- **Oppure incolla link YouTube / MP4 diretto**: incolla un URL `youtu.be/...`, `youtube.com/watch?v=...` o `.mp4` e premi **Salva**; comparirà direttamente incorporato nel player mentre ti alleni (quando sei online).
- **Senza video personalizzato**: resta sempre attivo il **loop animato 60fps** con badge di fase e rallentatore `0.5× / 1×`.
