/**
 * SmartTrufflePath - Guida Semplice al Terreno Ideale e Fascia di Quota per Specie
 * Integrata nella card di "Previsione Uscita Tartufi" (100% offline-ready)
 */
(function () {
  'use strict';

  const SOIL_GUIDES = [
    {
      id: 0,
      name: 'Bianco Pregiato',
      altRange: '150–650 m s.l.m. (limite massimo 850 m)',
      soilType: 'Terreno soffice, fresco e leggero (sabbioso o limoso morbido, mai duro o compatto).',
      where: 'Fondovalle, vicino a fossi, ruscelli e boschi umidi con pioppi, salici, querce e tigli.',
      keys: ['magnatum', 'bianco pregiato', 'tartufo bianco']
    },
    {
      id: 1,
      name: 'Nero Pregiato',
      altRange: '350–950 m s.l.m. (limite massimo 1.250 m)',
      soilType: 'Terreno chiaro, calcareo, pietroso e molto drenante (l’acqua scivola via senza ristagni).',
      where: 'Versanti soleggiati con roverella e leccio, spesso nei classici "pianelli" senza erba.',
      keys: ['melanosporum', 'nero pregiato', 'norcia']
    },
    {
      id: 2,
      name: 'Nero Liscio',
      altRange: '200–750 m s.l.m. (limite massimo 1.000 m)',
      soilType: 'Terreno fresco di fondovalle, morbido e fertile ma mai paludoso.',
      where: 'Boschi umidi e ombrosi vicino a corsi d’acqua, sotto querce, noccioli, carpini e pioppi.',
      keys: ['macrosporum', 'nero liscio']
    },
    {
      id: 3,
      name: 'Nero Brumale',
      altRange: '450–1.200 m s.l.m. (limite massimo 1.600 m)',
      soilType: 'Terreno calcareo scuro e ricco di foglie decomposte (humus), più umido e compatto.',
      where: 'Nel fitto del bosco ombroso sotto querce, carpini, noccioli e faggi.',
      keys: ['brumale', 'invernale', 'moscatuto']
    },
    {
      id: 4,
      name: 'Brumale Moscato',
      altRange: '450–1.200 m s.l.m. (limite massimo 1.600 m)',
      soilType: 'Terreno calcareo scuro e ricco di humus, fresco e ben riparato.',
      where: 'Boschi ombrosi di faggio, carpino, nocciolo e quercia.',
      keys: ['moschatum', 'moscato']
    },
    {
      id: 5,
      name: 'Scorzone Estivo',
      altRange: '300–1.100 m s.l.m. (limite massimo 1.500 m)',
      soilType: 'Terreno calcareo, anche magro, sassoso e asciutto (molto adattabile).',
      where: 'Boschi radi e soleggiati di roverella, leccio, carpino e pino, spesso vicino ai pianelli.',
      keys: ['aestivum', 'scorzone estivo', 'scorzone']
    },
    {
      id: 6,
      name: 'Uncinato',
      altRange: '500–1.250 m s.l.m. (limite massimo 1.600 m)',
      soilType: 'Terreno calcareo di bosco, fresco e ricco di lettiera di foglie, mai arido.',
      where: 'Versanti freschi e ombrosi in boschi di faggio, carpino, nocciolo e roverella.',
      keys: ['uncinatum', 'uncinato']
    },
    {
      id: 7,
      name: 'Bianchetto / Marzuolo',
      altRange: '150–850 m s.l.m. (limite massimo 1.200 m)',
      soilType: 'Terreno sciolto, sabbioso o ghiaioso dove si scava facilmente, anche poco calcareo.',
      where: 'Pinete, boschi misti e radure sabbiose sotto pini, querce e noccioli.',
      keys: ['borchii', 'albidum', 'bianchetto', 'marzuolo']
    },
    {
      id: 8,
      name: 'Nero Ordinario / Bagnolese',
      altRange: '450–1.050 m s.l.m. (limite massimo 1.300 m)',
      soilType: 'Terreno calcareo-vulcanico fresco, soffice e ricco di humus.',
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
        'padding:10px 12px',
        'border-radius:10px',
        'background:rgba(212,175,55,0.09)',
        'border:1px solid rgba(212,175,55,0.32)',
        'font-size:0.84rem',
        'line-height:1.45',
        'color:#f1f5f9'
      ].join(';');
      targetCard.appendChild(box);
    }

    if (box.dataset.speciesId === String(guide.id)) return;
    box.dataset.speciesId = String(guide.id);

    box.innerHTML = `
      <div style="font-weight:700;color:#e6b83a;margin-bottom:5px;">
        🪨 Terreno e quota ideale per ${guide.name}
      </div>
      <div style="margin-bottom:4px;"><strong>⛰️ Quota ideale:</strong> ${guide.altRange}</div>
      <div style="margin-bottom:4px;"><strong>🌱 Come deve essere il terreno:</strong> ${guide.soilType}</div>
      <div><strong>🌲 Dove cercarlo:</strong> ${guide.where}</div>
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
