/**
 * SmartTrufflePath - Selettore visuale con icone SVG (Legge 752/1985)
 * per Registro Ritrovamenti (form e card dello storico), Previsione Uscita Tartufi,
 * Calendario Raccolta (GPS) / Editor Periodi e inserimento POI da Mappa.
 * Modulo esterno isolato (Zero-Touch su js/app.js e truffle-poi-icons.js).
 * Posizione nel repository: public/js/truffle-species-picker.js
 */
(function () {
  'use strict';

  const SPECIES_META = {
    '[Tartufo Bianco Pregiato]': {
      label: 'Bianco Pregiato',
      sub: 'T. magnatum',
      badge: 'BP',
      badgeBg: '#b58d58',
      badgeColor: '#fff',
      type: 'smooth',
      c1: '#fbf2de',
      c2: '#e3c89e',
      c3: '#b58d58',
      vein: '#9e7442',
      keywords: ['magnatum', 'bianco pregiato', 'pregiato bianco', 'tartufo bianco']
    },
    '[Tartufo Nero Pregiato]': {
      label: 'Nero Pregiato',
      sub: 'T. melanosporum',
      badge: 'NP',
      badgeBg: '#18181b',
      badgeColor: '#fbbf24',
      type: 'warty',
      c1: '#4b4744',
      c2: '#272422',
      c3: '#12100f',
      accent: '#9c7a54',
      keywords: ['melanosporum', 'nero pregiato', 'pregiato nero', 'nero di norcia', 'tartufo nero']
    },
    '[Tartufo Scorzone]': {
      label: 'Scorzone Estivo',
      sub: 'T. aestivum',
      badge: 'SE',
      badgeBg: '#3f3f46',
      badgeColor: '#e4e4e7',
      type: 'coarse_warty',
      c1: '#68625d',
      c2: '#423d3a',
      c3: '#24211f',
      accent: '#a89f96',
      keywords: ['aestivum', 'scorzone']
    },
    '[Tartufo Uncinato]': {
      label: 'Uncinato',
      sub: 'T. uncinatum',
      badge: 'UN',
      badgeBg: '#5c3a21',
      badgeColor: '#fde68a',
      type: 'coarse_warty',
      c1: '#593d2b',
      c2: '#382519',
      c3: '#1f140d',
      accent: '#c28b59',
      keywords: ['uncinatum', 'uncinato']
    },
    '[Tartufo Bianchetto]': {
      label: 'Bianchetto / Marzuolo',
      sub: 'T. borchii',
      badge: 'BM',
      badgeBg: '#d97706',
      badgeColor: '#fff',
      type: 'smooth',
      c1: '#f5dec2',
      c2: '#d89e68',
      c3: '#9c5a2c',
      vein: '#7c3f18',
      keywords: ['borchii', 'bianchetto', 'marzuolo']
    },
    '[Tartufo Nero Brumale]': {
      label: 'Nero Brumale',
      sub: 'T. brumale',
      badge: 'BR',
      badgeBg: '#312e81',
      badgeColor: '#e0e7ff',
      type: 'warty',
      c1: '#474957',
      c2: '#292b36',
      c3: '#15161c',
      accent: '#818cf8',
      keywords: ['brumale', 'nero brumale', 'moscatuto']
    },
    '[Tartufo Brumale Moscato]': {
      label: 'Brumale Moscato',
      sub: 'var. moschatum',
      badge: 'MO',
      badgeBg: '#6b21a8',
      badgeColor: '#f3e8ff',
      type: 'warty',
      c1: '#593b52',
      c2: '#362131',
      c3: '#1c1019',
      accent: '#d8b4fe',
      keywords: ['moschatum', 'moscato']
    },
    '[Tartufo Nero Liscio]': {
      label: 'Nero Liscio',
      sub: 'T. macrosporum',
      badge: 'NL',
      badgeBg: '#78350f',
      badgeColor: '#fef3c7',
      type: 'smooth_dark',
      c1: '#754c33',
      c2: '#4d301e',
      c3: '#2b190f',
      vein: '#1f1109',
      keywords: ['macrosporum', 'nero liscio']
    },
    '[Tartufo Nero Ordinario]': {
      label: 'Nero Ordinario',
      sub: 'T. mesentericum',
      badge: 'NM',
      badgeBg: '#065f46',
      badgeColor: '#d1fae5',
      type: 'warty_cavity',
      c1: '#434a44',
      c2: '#252b26',
      c3: '#131714',
      accent: '#6ee7b7',
      keywords: ['mesentericum', 'nero ordinario', 'bagnolese']
    }
  };

  // Mappa esatta degli ID Specie [ID Specie: 0..8] usati esclusivamente nelle card Calendario Raccolta / Editor Periodi
  const SPECIES_BY_CALENDAR_ID = {
    '0': '[Tartufo Bianco Pregiato]',   // Tuber magnatum Pico
    '1': '[Tartufo Nero Pregiato]',     // Tuber melanosporum Vitt.
    '2': '[Tartufo Nero Liscio]',       // Tuber macrosporum Vitt.
    '3': '[Tartufo Nero Brumale]',      // Tuber brumale Vitt.
    '4': '[Tartufo Brumale Moscato]',   // Tuber brumale var. moschatum
    '5': '[Tartufo Scorzone]',          // Tuber aestivum Vitt.
    '6': '[Tartufo Uncinato]',          // Tuber uncinatum Chatin
    '7': '[Tartufo Bianchetto]',        // Tuber borchii Vitt. / T. albidum
    '8': '[Tartufo Nero Ordinario]'     // Tuber mesentericum Vitt.
  };

  const GENERIC_POI_LABELS = {
    '📩': { label: 'Punto condiviso', sub: 'Condivisione' },
    '📍': { label: 'Segnaposto', sub: 'Generico' },
    '🚫': { label: 'Divieto', sub: 'Zona chiusa' },
    '🛃': { label: 'Controllo', sub: 'Accesso' },
    '🍄': { label: 'Fungaia', sub: 'Bosco' },
    '🏠': { label: 'Casa', sub: 'Base' },
    '🛖': { label: 'Rifugio', sub: 'Baita' },
    '🏪': { label: 'Negozio', sub: 'Punto vendita' },
    '🏨': { label: 'Alloggio', sub: 'Struttura' },
    '🏥': { label: 'Clinica', sub: 'Soccorso' }
  };

  const LEGACY_ALIASES = {
    '[Tartufo Bianco]': '[Tartufo Bianco Pregiato]',
    '[Tartufo Nero]': '[Tartufo Nero Pregiato]'
  };

  function resolveSpeciesKey(rawStr, allowCalendarId) {
    if (!rawStr) return null;
    const s = String(rawStr).trim();
    if (SPECIES_META[s]) return s;
    if (LEGACY_ALIASES[s]) return LEGACY_ALIASES[s];

    if (allowCalendarId) {
      const idMatch = s.match(/\[\s*ID\s*Specie\s*:\s*(\d+)\s*\]/i);
      if (idMatch && SPECIES_BY_CALENDAR_ID[idMatch[1]]) {
        return SPECIES_BY_CALENDAR_ID[idMatch[1]];
      }
    }

    const lower = s.toLowerCase();

    if (lower.includes('magnatum')) return '[Tartufo Bianco Pregiato]';
    if (lower.includes('melanosporum')) return '[Tartufo Nero Pregiato]';
    if (lower.includes('macrosporum')) return '[Tartufo Nero Liscio]';
    if (lower.includes('moschatum') || lower.includes('brumale moscato') || lower.includes('tartufo moscato')) {
      return '[Tartufo Brumale Moscato]';
    }
    if (lower.includes('brumale')) return '[Tartufo Nero Brumale]';
    if (lower.includes('aestivum')) return '[Tartufo Scorzone]';
    if (lower.includes('uncinatum')) return '[Tartufo Uncinato]';
    if (lower.includes('borchii') || lower.includes('albidum')) return '[Tartufo Bianchetto]';
    if (lower.includes('mesentericum')) return '[Tartufo Nero Ordinario]';

    for (const [key, meta] of Object.entries(SPECIES_META)) {
      if (meta.keywords && meta.keywords.some((kw) => lower.includes(kw))) {
        return key;
      }
    }
    return null;
  }

  function resolveMeta(token, allowCalendarId) {
    const resolvedKey = resolveSpeciesKey(token, allowCalendarId);
    return resolvedKey ? SPECIES_META[resolvedKey] : null;
  }

  function buildTruffleSvg(token, size) {
    const meta = resolveMeta(token, false);
    if (!meta) return '';

    const uid = 'tsp-' + meta.badge.toLowerCase() + '-' + Math.random().toString(36).slice(2, 7);
    let innerDetails = '';

    if (meta.type === 'smooth') {
      innerDetails = `
        <path d="M22 12c4-3 11-3 15 0 4-1 10 2 12 6 4 3 6 9 4 14 3 5 1 12-4 15-3 4-9 6-14 4-5 3-12 2-15-2-5-2-8-8-7-13-3-5-2-12 2-15 1-5 4-8 7-9z" fill="url(#${uid})"/>
        <path d="M21 20c3-2 7-1 9 1M37 18c3-1 6 1 7 4M18 33c3-2 7-1 9 2M34 31c4-2 8 0 10 3M25 43c3-2 7-1 9 1" stroke="${meta.vein}" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.65"/>
        <ellipse cx="25" cy="18" rx="3.5" ry="2" transform="rotate(-20 25 18)" fill="#fffaf0" opacity="0.72"/>
        <ellipse cx="38" cy="25" rx="2.5" ry="1.5" transform="rotate(-15 38 25)" fill="#fffaf0" opacity="0.55"/>`;
    } else if (meta.type === 'smooth_dark') {
      innerDetails = `
        <path d="M22 13c5-3 12-3 16 0 5 0 10 3 11 8 4 3 5 9 3 14 2 5 0 11-5 13-3 4-9 5-14 3-5 3-11 2-15-2-4-2-7-7-6-12-3-5-2-11 2-14 1-5 4-8 8-10z" fill="url(#${uid})"/>
        <path d="M20 23c4-1 8 0 10 2M35 21c3-1 6 0 8 2M19 35c4-1 8 0 11 2M33 34c4-1 7 0 9 2" stroke="${meta.vein}" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.6"/>
        <ellipse cx="26" cy="19" rx="4.2" ry="2.2" transform="rotate(-20 26 19)" fill="#d6a887" opacity="0.55"/>
        <ellipse cx="37" cy="27" rx="2.6" ry="1.4" transform="rotate(-15 37 27)" fill="#d6a887" opacity="0.4"/>`;
    } else if (meta.type === 'coarse_warty') {
      innerDetails = `
        <path d="M21 13c4-3 12-3 16 0 5-1 10 2 12 7 4 3 6 9 4 14 2 5 0 11-5 14-3 4-9 6-14 4-5 3-11 2-15-2-5-2-8-7-7-13-3-4-2-11 2-14 1-5 4-8 7-10z" fill="url(#${uid})"/>
        <g stroke="#0f0d0c" stroke-width="1.8" fill="none" opacity="0.88">
          <path d="M20 15l7 5-4 6-6-4zM31 14l8 4-3 7-7-4zM41 19l6 5-4 6-6-4z"/>
          <path d="M16 26l8 4-3 7-7-4zM27 25l8 4-3 7-7-4zM38 27l7 4-3 7-7-4z"/>
          <path d="M19 37l8 4-3 6-7-4zM30 36l8 4-3 7-7-4zM40 38l6 4-3 6-6-4z"/>
        </g>
        <polygon points="23,17 27,20 23,23" fill="${meta.accent}" opacity="0.5"/>
        <polygon points="34,16 38,19 34,22" fill="${meta.accent}" opacity="0.45"/>
        <polygon points="30,27 34,30 30,33" fill="${meta.accent}" opacity="0.45"/>`;
    } else if (meta.type === 'warty_cavity') {
      innerDetails = `
        <path d="M21 13c4-3 12-3 16 0 5-1 10 2 12 7 4 3 6 9 4 14 2 5 0 11-5 14-3 4-9 6-14 4-5 3-11 2-15-2-5-2-8-7-7-13-3-4-2-11 2-14 1-5 4-8 7-10z" fill="url(#${uid})"/>
        <g stroke="#101210" stroke-width="1.3" fill="none" opacity="0.82">
          <path d="M22 16l5 4-3 5-5-3zM31 15l6 3-2 6-6-3zM40 19l5 4-3 5-5-3z"/>
          <path d="M17 26l6 3-2 6-6-3zM37 27l6 3-2 6-6-3zM45 29l4 4-3 5-4-3z"/>
          <path d="M19 36l6 3-2 5-6-3zM39 37l5 4-3 5-5-3zM24 44l6 2-2 5-5-2z"/>
        </g>
        <ellipse cx="31" cy="33" rx="5.5" ry="4" fill="#090b09" stroke="${meta.accent}" stroke-width="1.2"/>`;
    } else {
      innerDetails = `
        <path d="M21 13c4-3 12-3 16 0 5-1 10 2 12 7 4 3 6 9 4 14 2 5 0 11-5 14-3 4-9 6-14 4-5 3-11 2-15-2-5-2-8-7-7-13-3-4-2-11 2-14 1-5 4-8 7-10z" fill="url(#${uid})"/>
        <g stroke="#12100f" stroke-width="1.3" fill="none" opacity="0.8">
          <path d="M22 16l5 4-3 5-5-3zM31 15l6 3-2 6-6-3zM40 19l5 4-3 5-5-3z"/>
          <path d="M17 26l6 3-2 6-6-3zM27 25l6 3-2 6-6-3zM37 27l6 3-2 6-6-3zM45 29l4 4-3 5-4-3z"/>
          <path d="M19 36l6 3-2 5-6-3zM29 35l6 3-2 6-6-3zM39 37l5 4-3 5-5-3zM24 44l6 2-2 5-5-2zM34 44l5 2-2 5-5-2z"/>
        </g>
        <polygon points="24,18 27,20 24,22" fill="#6e6864" opacity="0.55"/>
        <polygon points="34,17 37,19 34,21" fill="#6e6864" opacity="0.5"/>
        <circle cx="26" cy="24" r="1.2" fill="${meta.accent}" opacity="0.9"/>
        <circle cx="38" cy="33" r="1.1" fill="${meta.accent}" opacity="0.85"/>`;
    }

    const badgeSvg = `
      <rect x="35" y="39" width="26" height="19" rx="5" fill="${meta.badgeBg}" stroke="#ffffff" stroke-width="1.6"/>
      <text x="48" y="52.5" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="11.5" fill="${meta.badgeColor}">${meta.badge}</text>`;

    return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" style="display:inline-block;vertical-align:middle;flex-shrink:0;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.5));" aria-label="${meta.label}">
      <defs>
        <radialGradient id="${uid}" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="${meta.c1}"/>
          <stop offset="55%" stop-color="${meta.c2}"/>
          <stop offset="100%" stop-color="${meta.c3}"/>
        </radialGradient>
      </defs>
      ${innerDetails}
      ${badgeSvg}
    </svg>`;
  }

  function renderIconHtml(val, size) {
    if (resolveMeta(val, false)) return buildTruffleSvg(val, size);
    return `<span style="font-size:${size}px;line-height:1;display:inline-block;">${val}</span>`;
  }

  function getAnyMarkerInfo(val) {
    const meta = resolveMeta(val, false);
    if (meta) return { label: meta.label, sub: meta.sub };
    return GENERIC_POI_LABELS[val] || null;
  }

  function isLocationSelect(select) {
    if (!select) return false;
    if (select.id === 'app-dialog-select' || (select.id && select.id.startsWith('poi-edit-marker-'))) {
      return false;
    }

    const opts = Array.from(select.options);
    if (!opts.length) return false;

    const hasLatinSpecies = opts.some((o) => /Tuber\s+(magnatum|melanosporum|aestivum|uncinatum|borchii|brumale|macrosporum|mesentericum)/i.test(o.textContent || ''));
    if (hasLatinSpecies) return false;

    return opts.some((o) => {
      const txt = (o.textContent || '').trim();
      return /seleziona\s+(luogo|zona)|nessun\s+luogo|posizione\s+(attuale\s+)?gps/i.test(txt);
    });
  }

  function cleanAndDeduplicateLocationSelect(select) {
    if (!select || !isLocationSelect(select)) return;
    const opts = Array.from(select.options);
    const seenLocations = new Set();
    let selectedWasRemoved = false;

    opts.forEach((opt) => {
      const rawText = (opt.textContent || '').trim();
      if (!rawText) return;

      if (/^(📍\s*)?(posizione|seleziona|nessun|--|✏️)/i.test(rawText)) {
        return;
      }

      let cleaned = rawText.replace(/^(?:\[Tartufo[^\]]+\]|📩|📍|🚫|🛃|🍄|🏠|🛖|🏪|🏨|🏥)\s*/i, '').trim();
      cleaned = cleaned.replace(/\s*[—\-–]\s*(?:Tartufo\s+)?(?:Bianco\s+Pregiato|Nero\s+Pregiato|Scorzone(?:\s+Estivo)?|Uncinato|Bianchetto(?:\s*\/\s*Marzuolo)?|Nero\s+Brumale|Brumale\s+Moscato|Nero\s+Liscio|Nero\s+Ordinario|Tuber\s+[a-z]+)(?:\s*\([^)]*\))?\s*$/i, '').trim();

      if (cleaned && opt.textContent !== cleaned) {
        opt.textContent = cleaned;
      }

      const normKey = cleaned.toLowerCase().replace(/\s+/g, ' ');
      if (normKey && seenLocations.has(normKey)) {
        if (opt.selected) selectedWasRemoved = true;
        opt.remove();
      } else if (normKey) {
        seenLocations.add(normKey);
      }
    });

    if (selectedWasRemoved && select.options.length > 0) {
      select.selectedIndex = 0;
    }
  }

  function restoreLocationSelect(select) {
    select.style.removeProperty('display');
    if (select.style.display === 'none') {
      select.style.display = '';
    }
    delete select.dataset.truffleEnhanced;
    delete select.dataset.truffleSpeciesPicker;
    let next = select.nextElementSibling;
    while (next && next.classList && next.classList.contains('truffle-visual-picker')) {
      const toRemove = next;
      next = next.nextElementSibling;
      toRemove.remove();
    }
    cleanAndDeduplicateLocationSelect(select);
  }

  function buildOrRefreshGrid(select, wrapper, triggerContent, grid) {
    const opts = Array.from(select.options);
    const seenSpecies = new Set();
    const displayOpts = [];

    opts.forEach((opt) => {
      if (!opt.value || opt.value === '🥔') return;
      const spKey = resolveSpeciesKey(opt.value, false) || resolveSpeciesKey(opt.textContent, false);
      if (spKey) {
        if (seenSpecies.has(spKey)) return;
        seenSpecies.add(spKey);
        displayOpts.push({ opt, speciesKey: spKey });
      } else if (GENERIC_POI_LABELS[opt.value]) {
        displayOpts.push({ opt, speciesKey: null });
      }
    });

    if (!displayOpts.length) return;

    const optionsSignature = displayOpts.map((d) => d.opt.value).join('|');
    if (grid.dataset.optionsSig !== optionsSignature) {
      grid.dataset.optionsSig = optionsSignature;
      grid.innerHTML = '';

      displayOpts.forEach(({ opt, speciesKey }) => {
        const val = opt.value;
        const tokenForIcon = speciesKey || val;
        const info = getAnyMarkerInfo(tokenForIcon);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.val = val;
        if (speciesKey) btn.dataset.speciesKey = speciesKey;
        btn.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:7px 4px;border-radius:6px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.05);color:#f6f1e6;cursor:pointer;text-align:center;';
        btn.innerHTML = renderIconHtml(tokenForIcon, 28) + (
          info
            ? `<span style="font-size:0.7rem;font-weight:700;line-height:1.1;">${info.label}</span><span style="font-size:0.62rem;color:#b8b0a0;font-style:italic;line-height:1;">${info.sub}</span>`
            : ''
        );

        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          select.value = val;
          select.dispatchEvent(new Event('change', { bubbles: true }));
          if (typeof select._truffleSyncUI === 'function') select._truffleSyncUI();
          grid.style.display = 'none';
        });

        grid.appendChild(btn);
      });
    }

    let val = select.value;
    if (!val || val === '🥔' || LEGACY_ALIASES[val]) {
      const targetKey = LEGACY_ALIASES[val];
      const fallbackItem = targetKey
        ? displayOpts.find((d) => d.speciesKey === targetKey)
        : displayOpts[0];
      if (fallbackItem) {
        val = fallbackItem.opt.value;
        select.value = val;
      }
    }

    const selectedOpt = opts.find((o) => o.value === val);
    const spKey = resolveSpeciesKey(val, false) || (selectedOpt && resolveSpeciesKey(selectedOpt.textContent, false));
    const tokenForIcon = spKey || val;
    const info = getAnyMarkerInfo(tokenForIcon);

    triggerContent.innerHTML = renderIconHtml(tokenForIcon, 26) + (
      info
        ? `<span style="display:flex;flex-direction:column;line-height:1.15;"><strong style="font-size:0.86rem;color:#f6f1e6;">${info.label}</strong><small style="font-size:0.72rem;color:#b8b0a0;font-style:italic;">${info.sub}</small></span>`
        : `<span style="font-size:0.86rem;color:#f6f1e6;">${val}</span>`
    );

    Array.from(grid.children).forEach((btn) => {
      const active = btn.dataset.val === val || (spKey && btn.dataset.speciesKey === spKey);
      btn.style.background = active ? 'rgba(34,197,94,0.25)' : 'rgba(255,255,255,0.05)';
      btn.style.borderColor = active ? '#22c55e' : 'rgba(255,255,255,0.1)';
    });
  }

  function enhanceSpeciesSelect(select) {
    if (!select) return;

    if (isLocationSelect(select)) {
      restoreLocationSelect(select);
      return;
    }

    const opts = Array.from(select.options);
    if (!opts.length) return;

    if (opts.some((o) => /tutt[ei]\s+(le\s+)?(specie|fasi)/i.test(o.textContent || ''))) return;

    const matchedCount = opts.filter(
      (o) => Boolean(resolveMeta(o.value, false)) || Boolean(resolveMeta(o.textContent, false))
    ).length;
    const isPoiDialogSelect = select.id === 'app-dialog-select' || opts.some((o) => o.value === '📍');

    if (matchedCount < 2 && !isPoiDialogSelect) return;

    if (select.dataset.truffleSpeciesPicker === '1') {
      select.style.setProperty('display', 'none', 'important');
      let sibling = select.nextElementSibling;
      let firstWrapper = null;
      while (sibling) {
        const nextSib = sibling.nextElementSibling;
        if (sibling.classList && sibling.classList.contains('truffle-visual-picker')) {
          if (!firstWrapper) {
            firstWrapper = sibling;
          } else {
            sibling.remove();
          }
        }
        sibling = nextSib;
      }
      if (typeof select._truffleSyncUI === 'function') {
        select._truffleSyncUI();
      }
      return;
    }

    select.dataset.truffleEnhanced = '1';
    select.dataset.truffleSpeciesPicker = '1';
    select.style.setProperty('display', 'none', 'important');

    let sib = select.nextElementSibling;
    while (sib && sib.classList && sib.classList.contains('truffle-visual-picker')) {
      const toRemove = sib;
      sib = sib.nextElementSibling;
      toRemove.remove();
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'truffle-visual-picker';
    wrapper.style.cssText = 'position:relative;width:100%;margin-top:4px;margin-bottom:8px;user-select:none;';

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'mod-input';
    trigger.style.cssText = 'display:flex;align-items:center;justify-content:space-between;width:100%;cursor:pointer;text-align:left;padding:8px 12px;margin:0;';

    const triggerContent = document.createElement('span');
    triggerContent.style.cssText = 'display:flex;align-items:center;gap:10px;';

    const arrow = document.createElement('span');
    arrow.textContent = '▼';
    arrow.style.cssText = 'font-size:0.75rem;opacity:0.75;';

    trigger.appendChild(triggerContent);
    trigger.appendChild(arrow);

    const grid = document.createElement('div');
    grid.style.cssText = 'display:none;grid-template-columns:repeat(3,1fr);gap:6px;padding:8px;margin-top:4px;background:#161b14;border:1px solid rgba(255,255,255,0.18);border-radius:8px;box-shadow:0 8px 20px rgba(0,0,0,0.6);max-height:260px;overflow-y:auto;';

    const syncUI = () => buildOrRefreshGrid(select, wrapper, triggerContent, grid);
    select._truffleSyncUI = syncUI;
    select.addEventListener('change', syncUI);

    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      syncUI();
      grid.style.display = grid.style.display === 'none' ? 'grid' : 'none';
    });

    wrapper.appendChild(trigger);
    wrapper.appendChild(grid);
    select.parentNode.insertBefore(wrapper, select.nextSibling);
    syncUI();
  }

  function stripMushroomEmojiInElement(el) {
    if (!el) return;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.includes('🍄')) {
        node.nodeValue = node.nodeValue.replace(/🍄\s*/g, '');
      }
    }
  }

  // Deduplica sempre qualsiasi testo raddoppiato nelle card POI (senza mai aggiungere una seconda copia)
  function deduplicatePoiCardText(card) {
    const strong = card.querySelector('strong.text-accent');
    if (!strong) return;

    let rawText = '';
    strong.childNodes.forEach((n) => {
      if (n.nodeType === Node.TEXT_NODE) {
        rawText += ' ' + (n.nodeValue || '');
      } else if (n.nodeType === Node.ELEMENT_NODE && !n.classList.contains('truffle-custom-icon-wrap') && n.tagName !== 'SVG') {
        rawText += ' ' + (n.textContent || '');
      }
    });

    const clean = rawText.replace(/\s+/g, ' ').trim();
    if (!clean) return;

    const words = clean.split(' ');
    if (words.length >= 4 && words.length % 2 === 0) {
      const half = words.length / 2;
      const firstHalf = words.slice(0, half).join(' ');
      const secondHalf = words.slice(half).join(' ');
      if (firstHalf === secondHalf) {
        Array.from(strong.childNodes).forEach((n) => {
          if (n.nodeType === Node.TEXT_NODE) {
            n.remove();
          } else if (n.nodeType === Node.ELEMENT_NODE && !n.classList.contains('truffle-custom-icon-wrap') && n.tagName !== 'SVG') {
            n.remove();
          }
        });
        strong.appendChild(document.createTextNode(` ${firstHalf}`));
        return;
      }
    }

    const dupMatch = clean.match(/^(.{10,}?)\s+$/i);
    if (dupMatch) {
      const single = dupMatch[1].trim();
      Array.from(strong.childNodes).forEach((n) => {
        if (n.nodeType === Node.TEXT_NODE) {
          n.remove();
        } else if (n.nodeType === Node.ELEMENT_NODE && !n.classList.contains('truffle-custom-icon-wrap') && n.tagName !== 'SVG') {
          n.remove();
        }
      });
      strong.appendChild(document.createTextNode(` ${single}`));
    }
  }

  // Restituisce il colore del pallino semaforico in base all'indice / livello probabilità
  function getSemaphoreColor(cardText) {
    const lower = cardText.toLowerCase();
    const scoreMatch = lower.match(/indice\s*(\d+)\s*\/\s*100/);
    const score = scoreMatch ? parseInt(scoreMatch[1], 10) : null;

    if (lower.includes('alta') || lower.includes('ottim') || lower.includes('favorevole') && score !== null && score >= 70 || (score !== null && score >= 70)) {
      return { bg: '#22c55e', glow: 'rgba(34, 197, 94, 0.45)', title: 'Probabilità alta' };
    }
    if (lower.includes('medi') || lower.includes('discret') || (score !== null && score >= 40)) {
      return { bg: '#eab308', glow: 'rgba(234, 179, 8, 0.45)', title: 'Probabilità media' };
    }
    return { bg: '#9ca3af', glow: 'rgba(156, 163, 175, 0.35)', title: 'Probabilità bassa' };
  }

  // Nella card "Giorno più favorevole" mostra SIA l'icona del tartufo CHE il pallino semaforico (grigio/giallo/verde) con impaginazione pulita
  function renderForecastCardBadges(card) {
    const cardText = card.textContent || '';
    const spKey = resolveSpeciesKey(cardText, false);
    const sem = getSemaphoreColor(cardText);

    // Trova la riga dell'indice ("Indice 64/100 · probabilità media...")
    const candidates = Array.from(card.querySelectorAll('div, p, span'));
    let targetLine = null;
    for (const el of candidates) {
      if (el.classList && (el.classList.contains('truffle-custom-icon-wrap') || el.classList.contains('truffle-forecast-badges'))) continue;
      if (el.querySelector('div, p, h3, h4')) continue;
      const txt = (el.textContent || '').trim();
      if (/indice\s*\d+\s*\/\s*100/i.test(txt)) {
        targetLine = el;
        break;
      }
    }

    if (!targetLine) return;

    // Assicura flusso normale (no flex stretto che spezza le parole)
    targetLine.style.display = 'block';
    targetLine.style.lineHeight = '1.45';

    // Spazio pulito tra "Indice" e il numero se attaccati ("Indice64/100" -> "Indice 64/100")
    targetLine.childNodes.forEach((n) => {
      if (n.nodeType === Node.TEXT_NODE && n.nodeValue) {
        n.nodeValue = n.nodeValue.replace(/Indice(\d)/g, 'Indice $1');
      }
    });

    // Rimuove eventuali icone singole precedenti per sostituirle con il blocco combinato [Icona Tartufo + Pallino Semaforico]
    const oldSingle = targetLine.querySelector('.truffle-harvest-species-icon');
    if (oldSingle) oldSingle.remove();

    let badgeGroup = targetLine.querySelector('.truffle-forecast-badges');
    if (!badgeGroup) {
      badgeGroup = document.createElement('span');
      badgeGroup.className = 'truffle-custom-icon-wrap truffle-forecast-badges';
      badgeGroup.style.cssText = 'display:inline-flex;align-items:center;gap:6px;vertical-align:middle;margin-right:8px;';
      targetLine.insertBefore(badgeGroup, targetLine.firstChild);
    }

    const truffleHtml = spKey ? buildTruffleSvg(spKey, 26) : '';
    const dotHtml = `<span title="${sem.title}" style="display:inline-block;width:13px;height:13px;border-radius:50%;background:${sem.bg};box-shadow:0 0 6px ${sem.glow};border:1.5px solid rgba(255,255,255,0.85);flex-shrink:0;"></span>`;

    badgeGroup.innerHTML = truffleHtml + dotHtml;
  }

  function enrichHarvestCards(root) {
    if (!root || !root.querySelectorAll) return;

    const cards = root.classList && root.classList.contains('module-card')
      ? [root]
      : Array.from(root.querySelectorAll('.module-card'));

    cards.forEach((card) => {
      const cardText = card.textContent || '';

      if (cardText.includes('[Tartufo') || (cardText.includes('Lat:') && cardText.includes('Lng:'))) {
        deduplicatePoiCardText(card);
        return;
      }

      // Card "Giorno più favorevole": mantiene sia l'icona del tartufo che il pallino semaforico (grigio/giallo/verde)
      if (/giorno\s+pi[ùu]\s+favorevole/i.test(cardText)) {
        renderForecastCardBadges(card);
        return;
      }

      // Card giornaliere sotto in Previsione Uscita Tartufi: non tocca il pallino semaforico originale
      if (/indice\s*\d+\s*\/\s*100/i.test(cardText) && /probabilit[àa]/i.test(cardText)) {
        return;
      }

      const isCalendarCard = /\[\s*ID\s*Specie\s*:\s*\d+\s*\]/i.test(cardText);

      const candidates = Array.from(card.querySelectorAll('div, p, span, strong, b, h3, h4, label'));
      let targetEl = null;
      let matchedSpKey = null;

      for (const el of candidates) {
        if (el.classList && el.classList.contains('truffle-custom-icon-wrap')) continue;
        if (el.querySelector('div, p, h3, h4')) continue;
        const txt = (el.textContent || '').trim();
        if (!txt || txt.length > 110) continue;
        const spKey = resolveSpeciesKey(txt, isCalendarCard);
        if (spKey) {
          targetEl = el;
          matchedSpKey = spKey;
          break;
        }
      }

      if (!targetEl || !matchedSpKey) return;

      if (isCalendarCard) {
        stripMushroomEmojiInElement(targetEl);
      }

      const existingIcon = targetEl.querySelector('.truffle-harvest-species-icon') || card.querySelector('.truffle-custom-icon-wrap');
      if (existingIcon) {
        if (existingIcon.dataset.speciesKey !== matchedSpKey) {
          existingIcon.dataset.speciesKey = matchedSpKey;
          existingIcon.innerHTML = buildTruffleSvg(matchedSpKey, 28);
        }
        card.dataset.harvestIconAdded = '1';
        return;
      }

      card.dataset.harvestIconAdded = '1';

      const iconWrap = document.createElement('span');
      iconWrap.className = 'truffle-custom-icon-wrap truffle-harvest-species-icon';
      iconWrap.dataset.speciesKey = matchedSpKey;
      iconWrap.style.cssText = 'display:inline-flex;align-items:center;margin-right:8px;vertical-align:middle;flex-shrink:0;';
      iconWrap.innerHTML = buildTruffleSvg(matchedSpKey, 28);

      targetEl.style.display = 'block';
      targetEl.style.lineHeight = '1.4';
      targetEl.insertBefore(iconWrap, targetEl.firstChild);
    });
  }

  function scanTree(root) {
    if (!root || !root.querySelectorAll) return;
    if (root.tagName === 'SELECT') {
      enhanceSpeciesSelect(root);
    } else if (root.tagName === 'OPTION' && root.parentElement && root.parentElement.tagName === 'SELECT') {
      enhanceSpeciesSelect(root.parentElement);
    } else {
      root.querySelectorAll('select').forEach(enhanceSpeciesSelect);
    }
    enrichHarvestCards(root);
  }

  function init() {
    if (typeof document === 'undefined' || !document.body) return;
    scanTree(document.body);

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'attributes' && m.target) {
          if (m.target.id === 'app-dialog') {
            const dlgSelect = document.getElementById('app-dialog-select');
            if (dlgSelect) enhanceSpeciesSelect(dlgSelect);
          } else if (m.target.tagName === 'SELECT') {
            enhanceSpeciesSelect(m.target);
          }
        }
        if (m.target && m.target.tagName === 'SELECT') {
          enhanceSpeciesSelect(m.target);
        }
        for (const added of m.addedNodes) {
          if (added.nodeType === Node.ELEMENT_NODE) {
            scanTree(added);
          }
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style']
    });
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})();
