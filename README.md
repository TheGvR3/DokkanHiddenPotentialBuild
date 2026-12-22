# Dokkan Battle Hidden Potential Database

Database web per Dokkan Battle: cerca i personaggi e mostra la build di Hidden Potential (Critical, Additional, Dodge).
Sito statico pubblicato su GitHub Pages: https://thegvr3.github.io/dokkan-database/

## Struttura

```
index.html                 # Lista con ricerca, filtri e paginazione
pages/                     # character.html, legend.html, credits.html
assets/js/                 # script.js (lista), character.js (dettaglio)
assets/css/input.css       # Sorgente Tailwind
assets/css/tailwind.css    # CSS compilato (generato, da committare)
data/units.json            # Export della collezione Firestore (generato, da committare)
scripts/                   # export-units.mjs (export Firestore), generate-icons.mjs (icone)
img/                       # Immagini unità, badge, icone
```

## Dati

I dati sono gestiti in **Firebase Firestore** (collezione `dokkan_units`), ma il sito **non legge Firestore a runtime**:
legge `data/units.json`, così ogni visita non consuma letture e la pagina carica subito.

Dopo aver modificato i dati su Firestore:

```bash
npm install            # solo la prima volta
npm run export:units   # rigenera data/units.json
git add data/units.json && git commit -m "update units" && git push
```

## Stile

Tailwind CSS v3 compilato (non più il CDN). Se aggiungi classi Tailwind nuove in HTML o JS:

```bash
npm run build:css      # oppure npm run watch:css durante lo sviluppo
```

`npm run build` esegue entrambi i passaggi.

## Icone e immagine social

Favicon, icone PWA e `assets/img/og-image.jpg` sono generate da `scripts/generate-icons.mjs`:

```bash
npm run build:icons
```

## Sviluppo locale

Serve un server statico (il `fetch` di `units.json` non funziona aprendo il file con `file://`):

```bash
npx http-server .
```

## Note Legali

**DRAGON BALL Z: DOKKAN BATTLE** è un marchio registrato di **BANDAI NAMCO Entertainment Inc.**
Questo è un fan site non ufficiale senza scopo di lucro. Tutti i contenuti appartengono ai rispettivi proprietari.
