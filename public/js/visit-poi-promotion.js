/**
 * SmartTrufflePath - Visit POI Promotion & Sync (v4 - ESLint Clean)
 * Gestisce:
 * 1. Icone originali delle tartufaie intatte e icona SVG azzurra/oro numerata per i punti "Da visitare".
 * 2. Modifica completa di un punto "Da visitare":
 *    - Se mantenuto "Da visitare", aggiorna nota e Comune/Provincia conservando il prefisso #N Da visitare.
 *    - Se promosso a tartufaia accertata, sostituisce l'elemento originale nello storage senza duplicati,
 *      acquisisce automaticamente Comune e Provincia delle coordinate (es. "Caiazzo, Provincia di Caserta"),
 *      assegna l'icona originale della specie e rinumera i punti "Da visitare" rimanenti.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'poi_list';
  let isMutating = false;
  let scheduledTimer = null;

  const SPECIES_OPTIONS = [
    {
      value: '__KEEP_VISIT__',
      label: '🧭 Mantieni "Da visitare" (da esplorare)',
      marker: '📍',
      shortName: ''
    },
    {
      value: 'Bianco Pregiato (T. magnatum)',
      label: '🥔 Bianco Pregiato (T. magnatum)',
      marker: 'Bianco Pregiato (T. magnatum)',
      shortName: 'Bianco Pregiato (T. magnatum)'
    },
    {
      value: 'Nero Pregiato (T. melanosporum)',
      label: '⚫ Nero Pregiato (T. melanosporum)',
      marker: 'Nero Pregiato (T. melanosporum)',
      shortName: 'Nero Pregiato (T. melanosporum)'
    },
    {
      value: 'Scorzone Estivo (T. aestivum)',
      label: '🟤 Scorzone Estivo (T. aestivum)',
      marker: 'Scorzone Estivo (T. aestivum)',
      shortName: 'Scorzone Estivo (T. aestivum)'
    },
    {
      value: 'Nero Uncinato (T. uncinatum)',
      label: '🍂 Nero Uncinato (T. uncinatum)',
      marker: 'Nero Uncinato (T. uncinatum)',
      shortName: 'Nero Uncinato (T. uncinatum)'
    },
    {
      value: 'Bianchetto / Marzuolo (T. borchii)',
      label: '⚪ Bianchetto / Marzuolo (T. borchii)',
      marker: 'Bianchetto / Marzuolo (T. borchii)',
      shortName: 'Bianchetto / Marzuolo (T. borchii)'
    },
    {
      value: 'Nero Brumale (T. brumale)',
      label: '🌑 Nero Brumale (T. brumale)',
      marker: 'Nero Brumale (T. brumale)',
      shortName: 'Nero Brumale (T. brumale)'
    },
    {
      value: 'Nero Liscio (T. macrosporum)',
      label: '🌰 Nero Liscio (T. macrosporum)',
      marker: 'Nero Liscio (T. macrosporum)',
      shortName: 'Nero Liscio (T. macrosporum)'
    },
    {
      value: 'Nero Ordinario (T. mesentericum)',
      label: '🍄 Nero Ordinario (T. mesentericum)',
      marker: 'Nero Ordinario (T. mesentericum)',
      shortName: 'Nero Ordinario (T. mesentericum)'
    }
  ];

  function safeReadPoiList() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function safeWritePoiList(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Ignora errori storage
    }

    try {
      if (Array.isArray(window.poiList)) {
        window.poiList.length = 0;
        for (let i = 0; i < list.length; i += 1) {
          window.poiList.push(list[i]);
        }
      }
      if (window.appState && Array.isArray(window.appState.poiList)) {
        window.appState.poiList.length = 0;
        for (let i = 0; i < list.length; i += 1) {
          window.appState.poiList.push(list[i]);
        }
      }
    } catch {
      // Ignora sync in RAM
    }
  }

  function isFutureVisitPoi(poi) {
    if (!poi || typeof poi !== 'object') return false;
    if (poi.type === 'to_visit' || poi.category === 'to_visit') return true;
    const note = String(poi.note || poi.name || '').toLowerCase();
    return note.includes('da visitare');
  }

  function formatItalianAdminLocation(comune, provincia) {
    const c = String(comune || '').trim();
    const p = String(provincia || '').trim();
    if (!c) return '';
    if (!p) return c;
    if (/^provincia di\s+/i.test(p)) {
      return `${c}, ${p}`;
    }
    const sigleMap = {
      CE: 'Caserta',
      IS: 'Isernia',
      AQ: "L'Aquila",
      BN: 'Benevento',
      AV: 'Avellino',
      NA: 'Napoli',
      SA: 'Salerno',
      CB: 'Campobasso',
      FR: 'Frosinone',
      LT: 'Latina',
      RM: 'Roma',
      CH: 'Chieti',
      PE: 'Pescara',
      TE: 'Teramo'
    };
    const upper = p.toUpperCase();
    if (sigleMap[upper]) {
      return `${c}, Provincia di ${sigleMap[upper]}`;
    }
    if (p.length > 2) {
      return `${c}, Provincia di ${p}`;
    }
    return `${c} (${upper})`;
  }

  function extractPlaceFromText(str) {
    const s = String(str || '').trim();
    if (!s) return '';
    const matchProv = s.match(/([A-ZÀ-Ú][A-Za-zÀ-ú''\s-]{1,35},\s*Provincia di\s+[A-ZÀ-Ú][A-Za-zÀ-ú''\s-]{1,30})/);
    if (matchProv) return matchProv[1].trim();
    const matchSigla = s.match(/([A-ZÀ-Ú][A-Za-zÀ-ú''\s-]{1,35}\([A-Z]{2}\))/);
    if (matchSigla) return matchSigla[1].trim();
    return '';
  }

  function findNearestPlaceFromStoredPois(lat, lng, list) {
    let bestDist = Infinity;
    let bestPlace = '';

    for (let i = 0; i < list.length; i += 1) {
      const p = list[i];
      if (!p || !Number.isFinite(Number(p.lat)) || !Number.isFinite(Number(p.lng))) continue;
      const dLat = Number(p.lat) - lat;
      const dLng = Number(p.lng) - lng;
      const distSq = dLat * dLat + dLng * dLng;
      if (distSq < 1e-10) continue;

      const candidate =
        String(p.comuneProvincia || p.municipality || p.locality || '').trim() ||
        extractPlaceFromText(p.note || p.name || '');

      if (candidate && distSq < bestDist) {
        bestDist = distSq;
        bestPlace = candidate;
      }
    }

    if (bestDist <= 0.015 && bestPlace) {
      return bestPlace;
    }
    return '';
  }

  function lookupComuneProvinciaAsync(lat, lng) {
    const list = safeReadPoiList();
    const fallbackPlace = findNearestPlaceFromStoredPois(lat, lng, list);

    const helperFns = [
      window.reverseGeocode,
      window.fetchLocationName,
      window.getPlaceNameFromCoords
    ].filter((fn) => typeof fn === 'function');

    if (helperFns.length > 0) {
      return Promise.resolve()
        .then(() => helperFns[0](lat, lng))
        .then((res) => {
          if (typeof res === 'string' && res.trim()) {
            return res.trim();
          }
          if (res && typeof res === 'object') {
            const c = res.city || res.town || res.village || res.municipality || res.comune || '';
            const p = res.province || res.provincia || res.province_code || '';
            const formatted = formatItalianAdminLocation(c, p);
            if (formatted) return formatted;
          }
          return fallbackPlace;
        })
        .catch(() => fallbackPlace);
    }

    if (typeof window.fetch === 'function') {
      const url =
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}` +
        `&lon=${encodeURIComponent(lng)}&zoom=14&addressdetails=1&accept-language=it`;

      return window
        .fetch(url, { headers: { Accept: 'application/json' } })
        .then((resp) => (resp && resp.ok ? resp.json() : null))
        .then((data) => {
          if (!data || !data.address) return fallbackPlace;
          const addr = data.address;
          const comune =
            addr.city ||
            addr.town ||
            addr.village ||
            addr.municipality ||
            addr.hamlet ||
            '';
          const provincia = addr.county || addr.province || addr.state_district || '';
          const formatted = formatItalianAdminLocation(comune, provincia);
          return formatted || fallbackPlace;
        })
        .catch(() => fallbackPlace);
    }

    return Promise.resolve(fallbackPlace);
  }

  function parseVisitNoteParts(rawNote) {
    let text = String(rawNote || '').trim();
    text = text.replace(/^#\d+\s*/i, '').trim();
    if (/^da visitare/i.test(text)) {
      text = text.slice('da visitare'.length).replace(/^[\s—:-]+/, '').trim();
    }
    const parts = text
      .split(/\s+[—-]\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    let place = '';
    let userNote = '';

    if (parts.length >= 2) {
      place = parts[0];
      userNote = parts.slice(1).join(' — ');
    } else if (parts.length === 1) {
      if (/\([A-Z]{2}\)/.test(parts[0]) || /Provincia di\s+/i.test(parts[0])) {
        place = parts[0];
      } else {
        userNote = parts[0];
      }
    }

    return { place, userNote };
  }

  function buildNumberedVisitTitle(visitNum, place, userNote) {
    const chunks = [`#${visitNum} Da visitare`];
    if (place) chunks.push(place);
    if (userNote) chunks.push(userNote);
    return chunks.join(' — ');
  }

  function buildPromotedTruffleNote(place, userNote, speciesName) {
    const cleanPlace = String(place || '').trim();
    const cleanNote = String(userNote || '').trim();
    const cleanSpecies = String(speciesName || '').trim();

    let locationAndNote = '';
    if (cleanPlace && cleanNote) {
      locationAndNote = `${cleanPlace} - ${cleanNote}`;
    } else if (cleanPlace) {
      locationAndNote = cleanPlace;
    } else if (cleanNote) {
      locationAndNote = cleanNote;
    }

    if (locationAndNote && cleanSpecies) {
      return `${locationAndNote} — ${cleanSpecies}`;
    }
    if (locationAndNote) {
      return locationAndNote;
    }
    return cleanSpecies || 'Tartufaia';
  }

  function createNumberedVisitSvgHtml(visitNumber, sizePx) {
    const size = sizePx || 30;
    const label = String(visitNumber || '');
    const fontSize = label.length >= 3 ? '9.5' : label.length === 2 ? '11' : '12.5';

    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 36 36" style="display:block;overflow:visible;">` +
      '<defs>' +
      '<linearGradient id="stVisitGradPromo" x1="0%" y1="0%" x2="100%" y2="100%">' +
      '<stop offset="0%" stop-color="#0288d1"/>' +
      '<stop offset="100%" stop-color="#01579b"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<path d="M18 2C10.82 2 5 7.82 5 15c0 9.25 13 19 13 19s13-9.75 13-19c0-7.18-5.82-13-13-13z" ' +
      'fill="url(#stVisitGradPromo)" stroke="#ffd54f" stroke-width="2.2"/>' +
      '<circle cx="18" cy="14.5" r="8.2" fill="#0b2239" stroke="#ffd54f" stroke-width="1.2"/>' +
      `<text x="18" y="18.3" text-anchor="middle" fill="#ffd54f" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="${fontSize}">${label}</text>` +
      '</svg>'
    );
  }

  function getSpeciesBadgeCode(marker) {
    const m = String(marker || '').toLowerCase();
    if (m.includes('magnatum') || m.includes('bianco pregiato')) return 'BP';
    if (m.includes('melanosporum') || m.includes('nero pregiato')) return 'NP';
    if (m.includes('aestivum') || m.includes('scorzone')) return 'SC';
    if (m.includes('uncinatum') || m.includes('uncinato')) return 'UN';
    if (m.includes('borchii') || m.includes('bianchetto') || m.includes('marzuolo')) return 'BI';
    if (m.includes('brumale')) return 'BM';
    if (m.includes('macrosporum') || m.includes('liscio')) return 'NL';
    if (m.includes('mesentericum') || m.includes('ordinario')) return 'NO';
    return 'BP';
  }

  function createTruffleSpeciesIconHtml(marker) {
    const code = getSpeciesBadgeCode(marker);
    return (
      '<span class="st-promoted-species-icon" style="display:inline-flex;align-items:center;justify-content:center;' +
      'width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 35% 30%, #f5e6c8, #c4a46b 70%, #8d6e3f);' +
      'color:#231709;font-weight:800;font-size:11px;border:1.5px solid #e6d29c;box-shadow:0 1px 3px rgba(0,0,0,0.45);flex-shrink:0;">' +
      `${code}</span>`
    );
  }

  function normalizePoiCollection(list) {
    let visitCounter = 0;
    let changed = false;

    for (let i = 0; i < list.length; i += 1) {
      const poi = list[i];
      if (!poi || typeof poi !== 'object') continue;

      if (isFutureVisitPoi(poi)) {
        visitCounter += 1;
        const parsed = parseVisitNoteParts(poi.note || poi.name || '');
        const place = String(poi.comuneProvincia || '').trim() || parsed.place;
        const expected = buildNumberedVisitTitle(visitCounter, place, parsed.userNote);

        if (poi.type !== 'to_visit') {
          poi.type = 'to_visit';
          changed = true;
        }
        if (poi.visitNumber !== visitCounter) {
          poi.visitNumber = visitCounter;
          changed = true;
        }
        if (place && poi.comuneProvincia !== place) {
          poi.comuneProvincia = place;
          changed = true;
        }
        if (poi.note !== expected) {
          poi.note = expected;
          changed = true;
        }
      } else {
        if (poi.type === 'to_visit') {
          delete poi.type;
          changed = true;
        }
        if (poi.category === 'to_visit') {
          delete poi.category;
          changed = true;
        }
        if (typeof poi.visitNumber !== 'undefined') {
          delete poi.visitNumber;
          changed = true;
        }
        const raw = String(poi.note || '').trim();
        if (/^#\d+\s*da visitare/i.test(raw) || /^da visitare/i.test(raw)) {
          const parsed = parseVisitNoteParts(raw);
          const place = String(poi.comuneProvincia || '').trim() || parsed.place;
          poi.note = buildPromotedTruffleNote(place, parsed.userNote, poi.marker);
          changed = true;
        }
      }
    }

    return changed;
  }

  function findMatchingPoiIndexByCoords(list, lat, lng) {
    let bestIdx = -1;
    let bestDist = Infinity;

    for (let i = 0; i < list.length; i += 1) {
      const p = list[i];
      if (!p || !Number.isFinite(Number(p.lat)) || !Number.isFinite(Number(p.lng))) continue;
      const dLat = Math.abs(Number(p.lat) - lat);
      const dLng = Math.abs(Number(p.lng) - lng);
      if (dLat < 0.0005 && dLng < 0.0005) {
        const dist = dLat * dLat + dLng * dLng;
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
    }
    return bestIdx;
  }

  function getRealCardElements() {
    const candidates = document.querySelectorAll('[data-st-visit-card="1"], .poi-card, .card, div');
    const result = [];
    for (let i = 0; i < candidates.length; i += 1) {
      const el = candidates[i];
      if (el.offsetParent === null) continue;
      const txt = el.textContent || '';
      if (!txt.includes('Lat:') || !txt.includes('Lng:')) continue;
      const hasDelete = Array.from(el.querySelectorAll('button')).some((b) =>
        (b.textContent || '').toLowerCase().includes('elimina')
      );
      if (!hasDelete) continue;
      const nestedCard = el.querySelector('[data-st-visit-card="1"], .poi-card');
      if (nestedCard && nestedCard !== el) continue;
      result.push(el);
    }
    return result;
  }

  function updateDomCardFromPoi(card, poi) {
    if (!card || !poi) return;

    const headerEl = card.querySelector('h3, h4, strong, .poi-title');
    if (!headerEl) return;

    let textSpan = headerEl.querySelector('.st-poi-title-text');
    if (!textSpan) {
      const existingIcon = headerEl.querySelector('.st-visit-card-svg, .st-promoted-species-icon, svg, img');
      const rawText = headerEl.textContent.trim();
      headerEl.innerHTML = '';
      headerEl.style.display = 'flex';
      headerEl.style.alignItems = 'center';
      headerEl.style.gap = '8px';
      if (existingIcon) {
        headerEl.appendChild(existingIcon);
      }
      textSpan = document.createElement('span');
      textSpan.className = 'st-poi-title-text';
      textSpan.textContent = rawText;
      headerEl.appendChild(textSpan);
    }

    if (isFutureVisitPoi(poi)) {
      card.setAttribute('data-st-visit-card', '1');
      textSpan.textContent = poi.note || `#${poi.visitNumber || 1} Da visitare`;
      textSpan.style.color = '#e8f5e9';

      const oldSpeciesIcon = headerEl.querySelector('.st-promoted-species-icon');
      if (oldSpeciesIcon) oldSpeciesIcon.remove();

      let svgHolder = headerEl.querySelector('.st-visit-card-svg');
      if (!svgHolder) {
        svgHolder = document.createElement('span');
        svgHolder.className = 'st-visit-card-svg';
        svgHolder.style.display = 'inline-flex';
        svgHolder.style.flexShrink = '0';
        headerEl.insertBefore(svgHolder, headerEl.firstChild);
      }
      const numStr = String(poi.visitNumber || 1);
      if (svgHolder.getAttribute('data-rendered-num') !== numStr) {
        svgHolder.innerHTML = createNumberedVisitSvgHtml(numStr, 28);
        svgHolder.setAttribute('data-rendered-num', numStr);
      }
    } else {
      card.removeAttribute('data-st-visit-card');
      textSpan.textContent = poi.note || poi.marker || 'Tartufaia';
      textSpan.style.color = '#d4c37a';

      const visitSvg = headerEl.querySelector('.st-visit-card-svg');
      if (visitSvg) visitSvg.remove();

      const hasNativeVisual = headerEl.querySelector('img, svg:not(.st-visit-svg-node)');
      if (!hasNativeVisual) {
        let speciesIcon = headerEl.querySelector('.st-promoted-species-icon');
        if (!speciesIcon) {
          const temp = document.createElement('span');
          temp.innerHTML = createTruffleSpeciesIconHtml(poi.marker);
          speciesIcon = temp.firstElementChild;
          if (speciesIcon) {
            headerEl.insertBefore(speciesIcon, headerEl.firstChild);
          }
        }
      }
    }
  }

  function refreshAllViews(updatedList) {
    const cards = getRealCardElements();
    for (let i = 0; i < cards.length; i += 1) {
      const card = cards[i];
      const txt = card.textContent || '';
      const latMatch = txt.match(/Lat:\s*([-+]?\d+(?:\.\d+)?)/i);
      const lngMatch = txt.match(/Lng:\s*([-+]?\d+(?:\.\d+)?)/i);
      if (!latMatch || !lngMatch) continue;

      const idx = findMatchingPoiIndexByCoords(
        updatedList,
        Number(latMatch[1]),
        Number(lngMatch[1])
      );
      if (idx >= 0) {
        updateDomCardFromPoi(card, updatedList[idx]);
      }
    }

    try {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: STORAGE_KEY,
          newValue: JSON.stringify(updatedList)
        })
      );
    } catch {
      // Fallback
    }
  }

  function closeNativeEditModalsIfAny() {
    const modals = document.querySelectorAll('.modal, [role="dialog"], .popup-overlay');
    for (let i = 0; i < modals.length; i += 1) {
      const m = modals[i];
      if (m.id === 'st-visit-promotion-modal') continue;
      const txt = (m.textContent || '').toLowerCase();
      if (txt.includes('modifica') || txt.includes('specie') || txt.includes('segnaposto')) {
        const closeBtn = m.querySelector('[data-action="close"], .close, button.cancel');
        if (closeBtn) closeBtn.click();
        else m.style.display = 'none';
      }
    }
  }

  function openPromotionEditModal(poiIndex) {
    const list = safeReadPoiList();
    if (poiIndex < 0 || poiIndex >= list.length) return;
    const targetPoi = list[poiIndex];
    if (!targetPoi) return;

    const existing = document.getElementById('st-visit-promotion-modal');
    if (existing) existing.remove();

    const lat = Number(targetPoi.lat);
    const lng = Number(targetPoi.lng);
    const parsed = parseVisitNoteParts(targetPoi.note || '');
    const initialPlace = String(targetPoi.comuneProvincia || '').trim() || parsed.place;
    const isCurrentlyVisit = isFutureVisitPoi(targetPoi);

    const overlay = document.createElement('div');
    overlay.id = 'st-visit-promotion-modal';
    overlay.style.position = 'fixed';
    overlay.style.inset = '0';
    overlay.style.zIndex = '999999';
    overlay.style.background = 'rgba(6, 16, 10, 0.84)';
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.padding = '16px';

    const box = document.createElement('div');
    box.style.width = '100%';
    box.style.maxWidth = '400px';
    box.style.background = '#17281e';
    box.style.border = '1.5px solid #4e6e58';
    box.style.borderRadius = '16px';
    box.style.padding = '18px';
    box.style.color = '#e8f5e9';
    box.style.boxShadow = '0 14px 36px rgba(0,0,0,0.65)';
    box.style.fontFamily = 'system-ui, -apple-system, sans-serif';

    const heading = document.createElement('div');
    heading.textContent = '✏️ Modifica Punto POI';
    heading.style.fontSize = '18px';
    heading.style.fontWeight = '700';
    heading.style.color = '#e6d29c';
    heading.style.marginBottom = '4px';

    const sub = document.createElement('div');
    const quotaTxt = targetPoi.altitude ? ` • Quota: ${Math.round(Number(targetPoi.altitude))} m` : '';
    sub.textContent = `Coordinate: ${lat.toFixed(5)}, ${lng.toFixed(5)}${quotaTxt}`;
    sub.style.fontSize = '12px';
    sub.style.color = '#9bb5a3';
    sub.style.marginBottom = '14px';

    const lblSpecies = document.createElement('label');
    lblSpecies.textContent = 'Stato / Specie del punto';
    lblSpecies.style.display = 'block';
    lblSpecies.style.fontSize = '12px';
    lblSpecies.style.color = '#b8d0c0';
    lblSpecies.style.marginBottom = '5px';

    const selectSpecies = document.createElement('select');
    selectSpecies.style.width = '100%';
    selectSpecies.style.padding = '10px 12px';
    selectSpecies.style.borderRadius = '10px';
    selectSpecies.style.border = '1px solid #4e6e58';
    selectSpecies.style.background = '#0f1c14';
    selectSpecies.style.color = '#ffffff';
    selectSpecies.style.fontSize = '14px';
    selectSpecies.style.marginBottom = '12px';

    for (let i = 0; i < SPECIES_OPTIONS.length; i += 1) {
      const optData = SPECIES_OPTIONS[i];
      const opt = document.createElement('option');
      opt.value = optData.value;
      opt.textContent = optData.label;
      opt.style.background = '#0f1c14';
      opt.style.color = '#ffffff';
      if (!isCurrentlyVisit && optData.value === targetPoi.marker) {
        opt.selected = true;
      }
      selectSpecies.appendChild(opt);
    }

    const lblPlace = document.createElement('label');
    lblPlace.textContent = 'Comune e Provincia (rilevamento automatico)';
    lblPlace.style.display = 'block';
    lblPlace.style.fontSize = '12px';
    lblPlace.style.color = '#b8d0c0';
    lblPlace.style.marginBottom = '5px';

    const inputPlace = document.createElement('input');
    inputPlace.type = 'text';
    inputPlace.value = initialPlace;
    inputPlace.placeholder = initialPlace ? '' : 'Rilevamento Comune e Provincia...';
    inputPlace.style.width = '100%';
    inputPlace.style.boxSizing = 'border-box';
    inputPlace.style.padding = '10px 12px';
    inputPlace.style.borderRadius = '10px';
    inputPlace.style.border = '1px solid #4e6e58';
    inputPlace.style.background = '#0f1c14';
    inputPlace.style.color = '#ffffff';
    inputPlace.style.fontSize = '14px';
    inputPlace.style.marginBottom = '12px';

    const lblNote = document.createElement('label');
    lblNote.textContent = 'Nota aggiuntiva (es. pianta simbionte, fosso, ecc.)';
    lblNote.style.display = 'block';
    lblNote.style.fontSize = '12px';
    lblNote.style.color = '#b8d0c0';
    lblNote.style.marginBottom = '5px';

    const inputNote = document.createElement('input');
    inputNote.type = 'text';
    inputNote.value = parsed.userNote;
    inputNote.placeholder = 'Es. Roverella vicino al fosso';
    inputNote.style.width = '100%';
    inputNote.style.boxSizing = 'border-box';
    inputNote.style.padding = '10px 12px';
    inputNote.style.borderRadius = '10px';
    inputNote.style.border = '1px solid #4e6e58';
    inputNote.style.background = '#0f1c14';
    inputNote.style.color = '#ffffff';
    inputNote.style.fontSize = '14px';
    inputNote.style.marginBottom = '16px';

    const btnRow = document.createElement('div');
    btnRow.style.display = 'flex';
    btnRow.style.gap = '10px';

    const btnCancel = document.createElement('button');
    btnCancel.type = 'button';
    btnCancel.textContent = '✕ Annulla';
    btnCancel.style.flex = '1';
    btnCancel.style.padding = '11px';
    btnCancel.style.borderRadius = '10px';
    btnCancel.style.border = '1px solid #4e6e58';
    btnCancel.style.background = '#1e3326';
    btnCancel.style.color = '#d0e2d6';
    btnCancel.style.fontWeight = '600';
    btnCancel.style.fontSize = '14px';

    const btnSave = document.createElement('button');
    btnSave.type = 'button';
    btnSave.textContent = '✓ Salva Modifiche';
    btnSave.style.flex = '1.3';
    btnSave.style.padding = '11px';
    btnSave.style.borderRadius = '10px';
    btnSave.style.border = 'none';
    btnSave.style.background = '#5f7c42';
    btnSave.style.color = '#ffffff';
    btnSave.style.fontWeight = '700';
    btnSave.style.fontSize = '14px';

    btnRow.appendChild(btnCancel);
    btnRow.appendChild(btnSave);

    box.appendChild(heading);
    box.appendChild(sub);
    box.appendChild(lblSpecies);
    box.appendChild(selectSpecies);
    box.appendChild(lblPlace);
    box.appendChild(inputPlace);
    box.appendChild(lblNote);
    box.appendChild(inputNote);
    box.appendChild(btnRow);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    let resolvedPlaceCache = initialPlace;
    const lookupPromise = lookupComuneProvinciaAsync(lat, lng).then((detected) => {
      if (detected) {
        resolvedPlaceCache = detected;
        if (!inputPlace.value.trim()) {
          inputPlace.value = detected;
        }
      }
      inputPlace.placeholder = 'Es. Caiazzo, Provincia di Caserta';
      return detected;
    });

    btnCancel.addEventListener('click', () => {
      overlay.remove();
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.remove();
      }
    });

    btnSave.addEventListener('click', () => {
      btnSave.disabled = true;
      btnSave.textContent = 'Salvataggio...';

      const selectedVal = selectSpecies.value;
      const chosenOption =
        SPECIES_OPTIONS.find((o) => o.value === selectedVal) || SPECIES_OPTIONS[0];
      const typedPlace = inputPlace.value.trim();
      const userNote = inputNote.value.trim();

      const finalizeSave = (finalPlace) => {
        const currentList = safeReadPoiList();
        let targetIdx = currentList.findIndex(
          (item) => item && targetPoi.id && String(item.id) === String(targetPoi.id)
        );
        if (targetIdx < 0) {
          targetIdx = findMatchingPoiIndexByCoords(currentList, lat, lng);
        }
        if (targetIdx < 0) {
          overlay.remove();
          return;
        }

        const updatedPoi = Object.assign({}, currentList[targetIdx]);

        if (chosenOption.value === '__KEEP_VISIT__') {
          updatedPoi.type = 'to_visit';
          updatedPoi.marker = '📍';
          if (finalPlace) updatedPoi.comuneProvincia = finalPlace;
          const vNum = updatedPoi.visitNumber || 1;
          updatedPoi.note = buildNumberedVisitTitle(vNum, finalPlace, userNote);
        } else {
          delete updatedPoi.type;
          delete updatedPoi.category;
          delete updatedPoi.visitNumber;
          updatedPoi.marker = chosenOption.marker;
          if (finalPlace) updatedPoi.comuneProvincia = finalPlace;
          updatedPoi.note = buildPromotedTruffleNote(
            finalPlace,
            userNote,
            chosenOption.shortName
          );
        }

        // Sostituisce il punto originale senza lasciare duplicati alle stesse coordinate
        const cleanedList = [];
        for (let i = 0; i < currentList.length; i += 1) {
          if (i === targetIdx) {
            cleanedList.push(updatedPoi);
            continue;
          }
          const other = currentList[i];
          if (
            other &&
            Math.abs(Number(other.lat) - lat) < 0.00025 &&
            Math.abs(Number(other.lng) - lng) < 0.00025
          ) {
            continue;
          }
          cleanedList.push(other);
        }

        normalizePoiCollection(cleanedList);
        isMutating = true;
        try {
          safeWritePoiList(cleanedList);
          refreshAllViews(cleanedList);
        } finally {
          isMutating = false;
        }

        overlay.remove();
      };

      if (typedPlace) {
        finalizeSave(typedPlace);
      } else if (resolvedPlaceCache) {
        finalizeSave(resolvedPlaceCache);
      } else {
        lookupPromise.then((fetchedPlace) => {
          finalizeSave(fetchedPlace || '');
        });
      }
    });
  }

  function installGlobalEditInterceptor() {
    document.addEventListener(
      'click',
      (e) => {
        const btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn) return;
        const btnText = (btn.textContent || '').trim().toLowerCase();
        if (!btnText.includes('modifica')) return;

        const card = btn.closest('[data-st-visit-card="1"], .poi-card, .card, div');
        if (!card) return;

        const txt = card.textContent || '';
        const latMatch = txt.match(/Lat:\s*([-+]?\d+(?:\.\d+)?)/i);
        const lngMatch = txt.match(/Lng:\s*([-+]?\d+(?:\.\d+)?)/i);
        if (!latMatch || !lngMatch) return;

        const lat = Number(latMatch[1]);
        const lng = Number(lngMatch[1]);
        const list = safeReadPoiList();
        const idx = findMatchingPoiIndexByCoords(list, lat, lng);
        if (idx < 0) return;

        const targetPoi = list[idx];
        const isVisitCard =
          card.getAttribute('data-st-visit-card') === '1' ||
          txt.toLowerCase().includes('da visitare') ||
          isFutureVisitPoi(targetPoi);

        if (!isVisitCard) return;

        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') {
          e.stopImmediatePropagation();
        }

        window.setTimeout(closeNativeEditModalsIfAny, 20);
        openPromotionEditModal(idx);
      },
      true
    );
  }

  function runSyncCycle() {
    if (isMutating) return;
    isMutating = true;
    try {
      const list = safeReadPoiList();
      if (list.length === 0) return;
      const changed = normalizePoiCollection(list);
      if (changed) {
        safeWritePoiList(list);
      }
      refreshAllViews(list);
    } finally {
      isMutating = false;
    }
  }

  function scheduleSync() {
    if (scheduledTimer) return;
    scheduledTimer = window.setTimeout(() => {
      scheduledTimer = null;
      runSyncCycle();
    }, 150);
  }

  function init() {
    installGlobalEditInterceptor();
    runSyncCycle();

    const observer = new MutationObserver(() => {
      if (!isMutating) {
        scheduleSync();
      }
    });

    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }

    window.addEventListener('storage', (e) => {
      if (!e || e.key === STORAGE_KEY) {
        scheduleSync();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
