/**
 * SmartTrufflePath - Guida Semplice + Tecnica (Geologia, Suolo e Quota) per Specie
 * Con icone SVG dedicate (100% offline-ready e coerente con layer geologico ISPRA)
 */
(function () {
  'use strict';

  const SVG_ICONS = {
    soilBadge: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e6b83a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><path d="M2 18h20"/><path d="M4 14c3-2 6 2 8 0s5-2 8 0"/><path d="M6 10c2.5-1.5 5 1.5 6 0s3.5-1.5 6 0"/><circle cx="8" cy="16" r="0.8" fill="#e6b83a"/><circle cx="15" cy="15.5" r="0.8" fill="#e6b83a"/></svg>',
    altitude: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#e6b83a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:4px"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>',
    touch: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#d4a373" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:4px"><path d="M12 22c5 0 8-3 8-7 0-2.5-2-4-4-4H8c-2 0-4 1.5-4 4 0 4 3 7 8 7z"/><circle cx="9" cy="15" r="1" fill="#d4a373"/><circle cx="14" cy="16" r="1" fill="#d4a373"/><circle cx="12" cy="13" r="0.8" fill="#d4a373"/></svg>',
    geology: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#93c5fd" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:4px"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    water: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:4px"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
    habitat: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:4px"><path d="M12 3L4 14h5l-3 7h12l-3-7h5L12 3z"/></svg>'
  };

  const SOIL_GUIDES = [
    {
      id: 0,
      name: 'Bianco Pregiato',
      altRange: '150–650 m s.l.m. (limite massimo 850 m)',
      soilSimple: 'Terra chiara, soffice e sabbiosa o limosa, che si sbriciola facilmente tra le dita senza mai fare zolle dure.',
      geologyTech: 'Depositi alluvionali recenti, marne calcaree e arenarie tenere; tessitura franco-limosa/franco-sabbiosa porosa, pH 7.4–8.3 (calcareo).',
      waterBehavior: 'Terreno sempre fresco e umido in profondità, ben aerato e mai paludoso.',
      where: 'Fondovalle, vicino a fossi, ruscelli e boschi ripariali con pioppi, salici, querce e tigli.',
      keys: ['magnatum', 'bianco pregiato', 'tartufo bianco']
    },
    {
      id: 1,
      name: 'Nero Pregiato',
      altRange: '350–950 m s.l.m. (limite massimo 1.250 m)',
      soilSimple: 'Terra chiara, ricca di sassi calcarei e pietrisco, sciolta e povera di erba.',
      geologyTech: 'Calcari fratturati, dolomie, detriti di falda e brecce calcaree; tessitura sabbioso-calcarea ricoscheletrica, pH 7.5–8.5 (ricco di calcare attivo, povero di humus).',
      waterBehavior: 'Molto drenante: l’acqua piovana scivola via subito senza creare ristagni.',
      where: 'Versanti soleggiati (Sud/Ovest) con roverella e leccio, spesso nei classici "pianelli" brulli.',
      keys: ['melanosporum', 'nero pregiato', 'norcia']
    },
    {
      id: 2,
      name: 'Nero Liscio',
      altRange: '200–750 m s.l.m. (limite massimo 1.000 m)',
      soilSimple: 'Terra scura o bruna di fondovalle, morbida e fertile ma mai compatta o paludosa.',
      geologyTech: 'Depositi alluvionali antichi, terrazzi fluviali e marne calcareo-argillose; tessitura franco-argillosa/limosa ben strutturata, pH 7.2–8.1.',
      waterBehavior: 'Trattiene bene l’umidità di fondovalle restando fresca anche a fine estate.',
      where: 'Boschi ombrosi e umidi vicino a corsi d’acqua, sotto querce, noccioli, carpini e pioppi.',
      keys: ['macrosporum', 'nero liscio']
    },
    {
      id: 3,
      name: 'Nero Brumale',
      altRange: '450–1.200 m s.l.m. (limite massimo 1.600 m)',
      soilSimple: 'Terra scura e ricca di foglie decomposte (humus), più umida e compatta rispetto al Nero Pregiato.',
      geologyTech: 'Calcari marnosi, flysch calcareo-pelitici e suoli decarbonatati in superficie; tessitura franco-argillosa ricca di sostanza organica, pH 7.0–8.0.',
      waterBehavior: 'Buona ritenzione idrica: tollera terreni più umidi e freddi in inverno.',
      where: 'Nel fitto del bosco chiuso e ombroso sotto querce, carpini, noccioli e faggi.',
      keys: ['brumale', 'invernale', 'moscatuto']
    },
    {
      id: 4,
      name: 'Brumale Moscato',
      altRange: '450–1.200 m s.l.m. (limite massimo 1.600 m)',
      soilSimple: 'Terra scura di bosco, morbida in superficie e ricca di humus dolce sotto le foglie.',
      geologyTech: 'Substrati calcareo-marnosi e detriti carbonatici boschivi; tessitura franco-limosa/argillosa humifera, pH 7.0–8.0.',
      waterBehavior: 'Terreno fresco e umido ma ben protetto dal gelo grazie alla copertura di foglie.',
      where: 'Boschi ombrosi e freschi di faggio, carpino, nocciolo e quercia.',
      keys: ['moschatum', 'moscato']
    },
    {
      id: 5,
      name: 'Scorzone Estivo',
      altRange: '300–1.100 m s.l.m. (limite massimo 1.500 m)',
      soilSimple: 'Terra calcarea chiara, anche magra, sassosa o sabbiosa (molto adattabile a diversi terreni).',
      geologyTech: 'Calcari compatti, marne calcaree e conglomerati carbonatici; tessitura franco-sabbiosa o scheletrica poco profonda, pH 7.2–8.3.',
      waterBehavior: 'Terreno asciutto e ben drenante: resiste bene al caldo estivo senza soffrire.',
      where: 'Boschi radi e soleggiati di roverella, leccio, carpino nero e pino, spesso vicino ai pianelli.',
      keys: ['aestivum', 'scorzone estivo', 'scorzone']
    },
    {
      id: 6,
      name: 'Uncinato',
      altRange: '500–1.250 m s.l.m. (limite massimo 1.600 m)',
      soilSimple: 'Terra scura di bosco montano, ricoperta da uno strato soffice di foglie, mai spaccata dal sole.',
      geologyTech: 'Calcari stratificati, calcari marnosi e suoli bruni calcarei forestali; tessitura franco-limosa/argillosa humifera, pH 7.0–8.1.',
      waterBehavior: 'Costantemente fresca e umida grazie all’ombra del bosco, sensibile alla siccità estiva.',
      where: 'Versanti freschi e ombrosi (Nord/Est) in boschi di faggio, carpino, nocciolo e roverella.',
      keys: ['uncinatum', 'uncinato']
    },
    {
      id: 7,
      name: 'Bianchetto / Marzuolo',
      altRange: '150–850 m s.l.m. (limite massimo 1.200 m)',
      soilSimple: 'Terra molto sciolta, sabbiosa o ghiaiosa dove si scava facilmente, anche poco calcarea.',
      geologyTech: 'Sabbie plio-pleistoceniche, arenarie quarzoso-calcaree e depositi costieri/fluviali; tessitura sabbiosa o sabbioso-ghiaiosa permeabile, pH 6.8–8.2.',
      waterBehavior: 'Drenaggio rapido in superficie, con leggera umidità primaverile sotto lo strato sabbioso.',
      where: 'Pinete, boschi misti, macchia e radure sabbiose sotto pini, querce e noccioli.',
      keys: ['borchii', 'albidum', 'bianchetto', 'marzuolo']
    },
    {
      id: 8,
      name: 'Nero Ordinario / Bagnolese',
      altRange: '450–1.050 m s.l.m. (limite massimo 1.300 m)',
      soilSimple: 'Terra scura, soffice e friabile, molto ricca di humus sotto il bosco collinare e montano.',
      geologyTech: 'Calcari e dolomie con coperture piroclastiche/vulcaniche (tipiche dell’Appennino campano) o marne; tessitura franca/limoso-sabbiosa andosolica porosa, pH 6.8–7.9.',
      waterBehavior: 'Fresco e spugnoso: trattiene l’umidità montana senza mai creare ristagni asfittici.',
      where: 'Boschi freschi di faggio, cerro, nocciolo e castagno sui versanti collinari e montani.',
      keys: ['mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario']
    }
  ];

  let timer = null;

  function detectGuide(raw) {
    const s = String(raw || '').trim();
    if (!s) return SOIL_GUIDES[0];
    if (/^\d+$/.test(s)) return SOIL_GUIDES[parseInt(s, 10)] || SOIL_GUIDES[0];
    const low = s.toLowerCase();
    if (low.includes('mesentericum')) return SOIL_GUIDES[8];
    if (low.includes('magnatum')) return SOIL_GUIDES[0];
    if (low.includes('melanosporum')) return SOIL_GUIDES[1];
    if (low.includes('macrosporum')) return SOIL_GUIDES[2];
    if (low.includes('moschatum')) return SOIL_GUIDES[4];
    if (low.includes('brumale')) return SOIL_GUIDES[3];
    if (low.includes('aestivum')) return SOIL_GUIDES[5];
    if (low.includes('uncinatum')) return SOIL_GUIDES[6];
    if (low.includes('borchii') || low.includes('albidum')) return SOIL_GUIDES[7];
    return SOIL_GUIDES.find((g) => g.keys.some((k) => low.includes(k))) || SOIL_GUIDES[0];
  }

  function getSelectedSpeciesRaw(speciesSel) {
    const customBtn =
      speciesSel.parentElement?.querySelector('[aria-expanded], .st-species-picker-btn, button') ||
      document.querySelector('[data-target="truffle-forecast-species"]');
    const btnText = (customBtn?.textContent || '').trim();
    if (btnText && /T\.\s+[a-z]+/i.test(btnText)) {
      return btnText;
    }
    return speciesSel.selectedOptions?.[0]?.textContent || speciesSel.value;
  }

  function renderSoilBox() {
    const speciesSel = document.getElementById('truffle-forecast-species');
    if (!speciesSel) return;

    const root = document.getElementById('active-module-view') || document.body;
    const cards = Array.from(root.querySelectorAll('.module-card'));
    if (!cards.length) return;

    const targetCard =
      cards.find((c) => (c.querySelector('h3')?.textContent || '').includes('Parametri previsione')) || cards[0];
    if (!targetCard) return;

    const rawSp = getSelectedSpeciesRaw(speciesSel);
    const guide = detectGuide(rawSp);

    let box = targetCard.querySelector('#st-forecast-soil-guide-box');
    if (!box) {
      box = document.createElement('div');
      box.id = 'st-forecast-soil-guide-box';
      box.style.cssText = [
        'margin-top:10px',
        'padding:11px 12px',
        'border-radius:10px',
        'background:rgba(212,175,55,0.09)',
        'border:1px solid rgba(212,175,55,0.34)',
        'font-size:0.84rem',
        'line-height:1.45',
        'color:#f1f5f9'
      ].join(';');
      targetCard.appendChild(box);
    }

    if (box.dataset.speciesId === String(guide.id) && box.dataset.richSvgV5 === '1') return;
    box.dataset.speciesId = String(guide.id);
    box.dataset.richSvgV5 = '1';

    box.innerHTML = `
      <div style="font-weight:700;color:#e6b83a;margin-bottom:6px;display:flex;align-items:center;gap:6px;">
        ${SVG_ICONS.soilBadge}
        <span>Identikit terreno, geologia e quota: ${guide.name}</span>
      </div>
      <div style="margin-bottom:4px;">${SVG_ICONS.altitude}<strong>Fascia di quota:</strong> ${guide.altRange}</div>
      <div style="margin-bottom:4px;">${SVG_ICONS.touch}<strong>Com'è fatta la terra:</strong> ${guide.soilSimple}</div>
      <div style="margin-bottom:4px;">${SVG_ICONS.geology}<strong>Geologia e pedologia:</strong> ${guide.geologyTech}</div>
      <div style="margin-bottom:4px;">${SVG_ICONS.water}<strong>Umidità e drenaggio:</strong> ${guide.waterBehavior}</div>
      <div>${SVG_ICONS.habitat}<strong>Piante e micro-ambiente:</strong> ${guide.where}</div>
    `;
  }

  function schedule() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(renderSoilBox, 60);
  }

  function init() {
    schedule();
    setInterval(renderSoilBox, 600);
    document.addEventListener('change', schedule, true);
    document.addEventListener('click', schedule, true);
    document.addEventListener('touchend', schedule, true);
    const obs = new MutationObserver(schedule);
    if (document.body) obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
