/**
 * SmartTrufflePath - Visit POI Promotion (v2 - Direct Edit Fix & ESLint Clean)
 * Garantisce che il tasto Modifica funzioni sempre anche sui punti "#N Da visitare"
 * appena creati nella sessione corrente, recuperi Comune e Provincia in automatico
 * e promuova il punto a tartufaia accertata con formato identico ai POI ordinari.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'poi_list';
  let isMutating = false;
  let syncTimer = null;

  const SPECIES_OPTIONS = [
    { marker: 'Bianco Pregiato (T. magnatum)', code: 'BP', bg: '#f5f0e1', fg: '#3e2723', border: '#c8b99c', label: 'Bianco Pregiato (T. magnatum)' },
    { marker: 'Nero Pregiato (T. melanosporum)', code: 'NP', bg: '#212121', fg: '#ffd54f', border: '#ffd54f', label: 'Nero Pregiato (T. melanosporum)' },
    { marker: 'Scorzone Estivo (T. aestivum)', code: 'SC', bg: '#4e342e', fg: '#ffe082', border: '#a1887f', label: 'Scorzone Estivo (T. aestivum)' },
    { marker: 'Uncinato (T. uncinatum)', code: 'UN', bg: '#3e2723', fg: '#ffcc80', border: '#8d6e63', label: 'Uncinato (T. uncinatum)' },
    { marker: 'Bianchetto (T. borchii)', code: 'BI', bg: '#d7ccc8', fg: '#3e2723', border: '#8d6e63', label: 'Bianchetto (T. borchii)' },
    { marker: 'Brumale (T. brumale)', code: 'BR', bg: '#37474f', fg: '#eceff1', border: '#90a4ae', label: 'Brumale (T. brumale)' },
    { marker: 'Nero Liscio (T. macrosporum)', code: 'NL', bg: '#263238', fg: '#cfd8dc', border: '#78909c', label: 'Nero Liscio (T. macrosporum)' },
    { marker: 'Nero Ordinario (T. mesentericum)', code: 'NO', bg: '#1b1b1b', fg: '#bcaaa4', border: '#6d4c41', label: 'Nero Ordinario (T. mesentericum)' }
  ];

  function isVisitPoi(poi) {
    if (!poi || typeof poi !== 'object') return false;
    if (poi.type === 'to_visit' || poi.category === 'to_visit') return true;
    const text = String(poi.note || poi.name || '').toLowerCase();
    return text.includes('da visitare');
  }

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
      window.dispatchEvent(new Event('st-poi-list-updated'));
    } catch {
      // Ignora errori sincronizzazione memoria
    }
  }

  function createNumberedVisitSvg(visitNumber, sizePx) {
    const size = sizePx || 26;
    const label = String(visitNumber || '');
    const fontSize = label.length >= 3 ? '9.5' : label.length === 2 ? '11' : '12.5';

    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 36 36" style="display:inline-block;vertical-align:middle;flex-shrink:0;">` +
      '<defs>' +
      '<linearGradient id="stVisitPromoGrad" x1="0%" y1="0%" x2="100%" y2="100%">' +
      '<stop offset="0%" stop-color="#0288d1"/>' +
      '<stop offset="100%" stop-color="#01579b"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<path d="M18 2C10.82 2 5 7.82 5 15c0 9.25 13 19 13 19s13-9.75 13-19c0-7.18-5.82-13-13-13z" ' +
      'fill="url(#stVisitPromoGrad)" stroke="#ffd54f" stroke-width="2.2"/>' +
      '<circle cx="18" cy="14.5" r="8.2" fill="#0b2239" stroke="#ffd54f" stroke-width="1.2"/>' +
      `<text x="18" y="18.3" text-anchor="middle" fill="#ffd54f" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="${fontSize}">${label}</text>` +
      '</svg>'
    );
  }

  function findSpeciesOption(markerOrNote) {
    const text = String(markerOrNote || '').toLowerCase();
    for (let i = 0; i < SPECIES_OPTIONS.length; i += 1) {
      const opt = SPECIES_OPTIONS[i];
      if (text.includes(opt.marker.toLowerCase()) || text.includes(opt.label.split(' (')[0].toLowerCase())) {
        return opt;
      }
    }
    return SPECIES_OPTIONS[0];
  }

  function stripVisitPrefixes(rawText) {
    let s = String(rawText || '').trim();
    s = s.replace(/^#\d+\s*/i, '').trim();
    if (/^da visitare/i.test(s)) {
      s = s.slice('da visitare'.length).replace(/^[\s—:-]+/, '').trim();
    }
    return s;
  }

  function formatExtendedProvince(placeStr) {
    const clean = String(placeStr || '').trim();
    if (!clean) return '';
    const provMap = {
      CE: 'Provincia di Caserta',
      IS: 'Provincia di Isernia',
      AQ: "Provincia dell'Aquila",
      BN: 'Provincia di Benevento',
      AV: 'Provincia di Avellino',
      NA: 'Città Metropolitana di Napoli',
      SA: 'Provincia di Salerno',
      CB: 'Provincia di Campobasso',
      FR: 'Provincia di Frosinone',
      LT: 'Provincia di Latina',
      RM: 'Città Metropolitana di Roma',
      CH: 'Provincia di Chieti',
      PE: 'Provincia di Pescara',
      TE: 'Provincia di Teramo'
    };
    const match = clean.match(/^(.+?)\s*\(([A-Z]{2})\)$/);
    if (match) {
      const city = match[1].trim();
      const code = match[2].toUpperCase();
      const fullProv = provMap[code] || `Provincia di ${code}`;
      return `${city}, ${fullProv}`;
    }
    return clean;
  }

  function findNearestPlaceOffline(lat, lng, poiList) {
    let bestDist = Infinity;
    let bestPlace = '';
    for (let i = 0; i < poiList.length; i += 1) {
      const p = poiList[i];
      if (!p || !Number.isFinite(Number(p.lat)) || !Number.isFinite(Number(p.lng))) continue;
      const dLat = Number(p.lat) - lat;
      const dLng = Number(p.lng) - lng;
      const distSq = dLat * dLat + dLng * dLng;
      if (distSq < 1e-10) continue;

      const candidate = String(p.comuneProvincia || p.municipality || '').trim();
      if (candidate && distSq < bestDist) {
        bestDist = distSq;
        bestPlace = candidate;
      } else {
        const noteText = String(p.note || p.name || '');
        const extMatch = noteText.match(/^([A-ZÀ-Ú][a-zà-ú''\s-]+,\s*(?:Provincia|Città Metropolitana)[^—-]+)/);
        if (extMatch && distSq < bestDist) {
          bestDist = distSq;
          bestPlace = extMatch[1].trim();
        }
      }
    }
    if (bestDist <= 0.015 && bestPlace) {
      return bestPlace;
    }
    return '';
  }

  function lookupComuneProvinciaAsync(lat, lng, poiList) {
    const offlineFallback = findNearestPlaceOffline(lat, lng, poiList);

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
            return formatExtendedProvince(res.trim());
          }
          if (res && typeof res === 'object') {
            const city = res.city || res.town || res.village || res.municipality || res.comune || '';
            const prov = res.province || res.provincia || '';
            if (city && prov) {
              return prov.toLowerCase().includes('provincia')
                ? `${city}, ${prov}`
                : formatExtendedProvince(`${city} (${prov})`);
            }
            if (city) return String(city).trim();
          }
          return offlineFallback;
        })
        .catch(() => offlineFallback);
    }

    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=14&addressdetails=1`;
    return fetch(url, { headers: { 'Accept-Language': 'it' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || !data.address) return offlineFallback;
        const addr = data.address;
        const city = addr.city || addr.town || addr.village || addr.municipality || addr.hamlet || '';
        const county = addr.county || addr.province || addr.state_district || '';
        if (city && county) {
          return `${city}, ${county}`;
        }
        if (city) return city;
        return offlineFallback;
      })
      .catch(() => offlineFallback);
  }

  function buildStandardTruffleTitle(placeStr, userNote, speciesLabel) {
    const formattedPlace = formatExtendedProvince(placeStr);
    const cleanNote = stripVisitPrefixes(userNote);
    const leftParts = [];
    if (formattedPlace) leftParts.push(formattedPlace);
    if (cleanNote && cleanNote.toLowerCase() !== formattedPlace.toLowerCase()) {
      leftParts.push(cleanNote);
    }
    const left = leftParts.join(' - ');
    return left ? `${left} — ${speciesLabel}` : speciesLabel;
  }

  function findPoiByCoordsInList(lat, lng, list) {
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < list.length; i += 1) {
      const p = list[i];
      if (!p) continue;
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

  function extractCoordsFromCard(card) {
    if (!card) return null;
    const text = card.textContent || '';
    const latMatch = text.match(/Lat:\s*([-+]?\d+(?:\.\d+)?)/i);
    const lngMatch = text.match(/Lng:\s*([-+]?\d+(?:\.\d+)?)/i);
    if (!latMatch || !lngMatch) return null;
    return {
      lat: Number(latMatch[1]),
      lng: Number(lngMatch[1])
    };
  }

  function findCardFromElement(el) {
    let cur = el;
    while (cur && cur !== document.body) {
      const txt = cur.textContent || '';
      if (txt.includes('Lat:') && txt.includes('Lng:') && txt.includes('Elimina')) {
        return cur;
      }
      cur = cur.parentElement;
    }
    return null;
  }

  function findEditButtonFromTarget(target) {
    let cur = target;
    while (cur && cur !== document.body) {
      if (cur.tagName === 'BUTTON' || cur.getAttribute('role') === 'button') {
        const label = (cur.textContent || '').trim().toLowerCase();
        const action = (cur.getAttribute('data-action') || '').toLowerCase();
        if (label.includes('modifica') || action.includes('edit')) {
          return cur;
        }
      }
      cur = cur.parentElement;
    }
    return null;
  }

  function closeAnyNativeEditModal() {
    const modals = document.querySelectorAll('.modal, [role="dialog"], .popup-overlay');
    for (let i = 0; i < modals.length; i += 1) {
      const m = modals[i];
      if (m.id === 'st-visit-promote-modal') continue;
      if (m.id === 'st-geology-modal-overlay' || m.id === 'st-geology-visit-modal') continue;
      const txt = (m.textContent || '').toLowerCase();
      if (txt.includes('modifica') && (txt.includes('salva') || txt.includes('annulla'))) {
        m.style.display = 'none';
      }
    }
  }

  function openPromotionEditModal(poiIndex) {
    const existing = document.getElementById('st-visit-promote-modal');
    if (existing) existing.remove();

    const list = safeReadPoiList();
    const poi = list[poiIndex];
    if (!poi) return;

    const lat = Number(poi.lat);
    const lng = Number(poi.lng);
    const currentlyVisit = isVisitPoi(poi);
    const currentSpecies = findSpeciesOption(poi.marker || poi.note);
    const cleanedNote = stripVisitPrefixes(poi.note || '');
    const initialPlace = formatExtendedProvince(poi.comuneProvincia || '');

    const overlay = document.createElement('div');
    overlay.id = 'st-visit-promote-modal';
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:999999;background:rgba(5,12,18,0.84);' +
      'display:flex;align-items:center;justify-content:center;padding:16px;';

    const box = document.createElement('div');
    box.style.cssText =
      'width:100%;max-width:410px;background:#12221b;border:1px solid #3c5a47;border-radius:16px;' +
      'padding:18px;color:#f1f8e9;font-family:system-ui,-apple-system,sans-serif;box-shadow:0 16px 40px rgba(0,0,0,0.65);';

    const title = document.createElement('div');
    title.textContent = '✏️ Modifica Punto POI';
    title.style.cssText = 'font-size:17px;font-weight:700;color:#e6d58e;margin-bottom:4px;';

    const sub = document.createElement('div');
    sub.textContent = `Coordinate: ${lat.toFixed(5)}, ${lng.toFixed(5)}${poi.altitude ? ` • Quota: ${poi.altitude} m` : ''}`;
    sub.style.cssText = 'font-size:12px;color:#9eb3a6;margin-bottom:14px;';

    const modeLabel = document.createElement('label');
    modeLabel.textContent = 'Stato / Specie del punto';
    modeLabel.style.cssText = 'display:block;font-size:12px;color:#b9cbbd;margin-bottom:4px;';

    const select = document.createElement('select');
    select.style.cssText =
      'width:100%;padding:10px;border-radius:10px;border:1px solid #456952;background:#0c1712;' +
      'color:#ffffff;font-size:14px;margin-bottom:12px;';

    const optKeepVisit = document.createElement('option');
    optKeepVisit.value = '__KEEP_VISIT__';
    optKeepVisit.textContent = '🧭 Mantieni come "Da visitare"';
    if (currentlyVisit) optKeepVisit.selected = true;
    select.appendChild(optKeepVisit);

    for (let i = 0; i < SPECIES_OPTIONS.length; i += 1) {
      const sp = SPECIES_OPTIONS[i];
      const opt = document.createElement('option');
      opt.value = sp.marker;
      opt.textContent = `🍄 ${sp.label}`;
      if (!currentlyVisit && currentSpecies.marker === sp.marker) {
        opt.selected = true;
      }
      select.appendChild(opt);
    }

    const placeLabel = document.createElement('label');
    placeLabel.textContent = 'Comune e Provincia (rilevamento automatico)';
    placeLabel.style.cssText = 'display:block;font-size:12px;color:#b9cbbd;margin-bottom:4px;';

    const placeInput = document.createElement('input');
    placeInput.type = 'text';
    placeInput.placeholder = 'Ricerca Comune e Provincia...';
    placeInput.value = initialPlace;
    placeInput.style.cssText =
      'width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid #456952;' +
      'background:#0c1712;color:#ffffff;font-size:14px;margin-bottom:12px;';

    const noteLabel = document.createElement('label');
    noteLabel.textContent = 'Nota aggiuntiva (es. pianta simbionte, fosso, ecc.)';
    noteLabel.style.cssText = 'display:block;font-size:12px;color:#b9cbbd;margin-bottom:4px;';

    const noteInput = document.createElement('input');
    noteInput.type = 'text';
    noteInput.placeholder = 'Es. Roverella vicino al fosso';
    noteInput.value = cleanedNote;
    noteInput.style.cssText =
      'width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid #456952;' +
      'background:#0c1712;color:#ffffff;font-size:14px;margin-bottom:16px;';

    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.textContent = 'Annulla';
    cancelBtn.style.cssText =
      'padding:10px 14px;border-radius:10px;border:1px solid #456952;background:#1a2e25;' +
      'color:#cfd8dc;font-size:14px;font-weight:600;cursor:pointer;';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.textContent = 'Salva Modifiche';
    saveBtn.style.cssText =
      'padding:10px 16px;border-radius:10px;border:none;background:#689f38;' +
      'color:#ffffff;font-size:14px;font-weight:700;cursor:pointer;';

    btnRow.appendChild(cancelBtn);
    btnRow.appendChild(saveBtn);

    box.appendChild(title);
    box.appendChild(sub);
    box.appendChild(modeLabel);
    box.appendChild(select);
    box.appendChild(placeLabel);
    box.appendChild(placeInput);
    box.appendChild(noteLabel);
    box.appendChild(noteInput);
    box.appendChild(btnRow);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    if (!initialPlace && Number.isFinite(lat) && Number.isFinite(lng)) {
      lookupComuneProvinciaAsync(lat, lng, list).then((resolved) => {
        if (resolved && !placeInput.value.trim()) {
          placeInput.value = resolved;
        }
      });
    }

    cancelBtn.addEventListener('click', () => {
      overlay.remove();
    });

    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) {
        overlay.remove();
      }
    });

    saveBtn.addEventListener('click', () => {
      const chosenMode = select.value;
      const chosenPlace = formatExtendedProvince(placeInput.value.trim());
      const chosenNote = noteInput.value.trim();

      const currentList = safeReadPoiList();
      const targetIdx = findPoiByCoordsInList(lat, lng, currentList);
      const target = targetIdx >= 0 ? currentList[targetIdx] : currentList[poiIndex];
      if (!target) {
        overlay.remove();
        return;
      }

      if (chosenMode === '__KEEP_VISIT__') {
        target.type = 'to_visit';
        target.category = 'to_visit';
        if (chosenPlace) target.comuneProvincia = chosenPlace;
        const num = target.visitNumber || 1;
        const chunks = [`#${num} Da visitare`];
        if (chosenPlace) chunks.push(chosenPlace);
        if (chosenNote) chunks.push(chosenNote);
        target.note = chunks.join(' — ');
      } else {
        const sp = findSpeciesOption(chosenMode);
        delete target.type;
        delete target.category;
        delete target.visitNumber;
        target.marker = sp.marker;
        if (chosenPlace) target.comuneProvincia = chosenPlace;
        target.note = buildStandardTruffleTitle(chosenPlace, chosenNote, sp.label);
      }

      // Rinumera eventuali punti "Da visitare" rimanenti
      let visitCounter = 0;
      for (let i = 0; i < currentList.length; i += 1) {
        const item = currentList[i];
        if (!isVisitPoi(item)) continue;
        visitCounter += 1;
        item.visitNumber = visitCounter;
        const rest = stripVisitPrefixes(item.note || '');
        item.note = rest ? `#${visitCounter} Da visitare — ${rest}` : `#${visitCounter} Da visitare`;
      }

      safeWritePoiList(currentList);
      overlay.remove();
      scheduleDomSync();
    });
  }

  function styleCardInDom(card, poi, list) {
    if (!card || !poi) return;
    const headerEl = card.querySelector('h3, h4, strong, .poi-title');
    if (!headerEl) return;

    if (isVisitPoi(poi)) {
      let visitNum = poi.visitNumber;
      if (!visitNum) {
        let count = 0;
        for (let i = 0; i < list.length; i += 1) {
          if (isVisitPoi(list[i])) {
            count += 1;
            if (list[i] === poi) {
              visitNum = count;
              break;
            }
          }
        }
      }

      headerEl.style.color = '#e8f5e9';
      headerEl.style.display = 'flex';
      headerEl.style.alignItems = 'center';
      headerEl.style.gap = '8px';

      let svgHolder = headerEl.querySelector('.st-visit-promo-svg');
      if (!svgHolder) {
        svgHolder = document.createElement('span');
        svgHolder.className = 'st-visit-promo-svg';
        svgHolder.style.cssText = 'display:inline-flex;align-items:center;flex-shrink:0;';
        headerEl.insertBefore(svgHolder, headerEl.firstChild);
      }

      const numStr = String(visitNum || 1);
      if (svgHolder.getAttribute('data-num') !== numStr) {
        svgHolder.innerHTML = createNumberedVisitSvg(visitNum || 1, 26);
        svgHolder.setAttribute('data-num', numStr);
      }

      let titleSpan = headerEl.querySelector('.st-visit-promo-title');
      if (!titleSpan) {
        const existingText = headerEl.textContent.trim();
        headerEl.textContent = '';
        headerEl.appendChild(svgHolder);
        titleSpan = document.createElement('span');
        titleSpan.className = 'st-visit-promo-title';
        titleSpan.textContent = poi.note || existingText;
        headerEl.appendChild(titleSpan);
      } else if (titleSpan.textContent !== (poi.note || '')) {
        titleSpan.textContent = poi.note || '';
      }
      return;
    }

    // Card promossa a tartufaia accertata: formato identico alle card ordinarie
    const sp = findSpeciesOption(poi.marker || poi.note);
    const oldSvg = headerEl.querySelector('.st-visit-promo-svg, .st-visit-card-svg');
    if (oldSvg) oldSvg.remove();

    headerEl.style.color = '#d4c37a';
    headerEl.style.display = 'flex';
    headerEl.style.alignItems = 'center';
    headerEl.style.gap = '8px';

    let badge = headerEl.querySelector('.st-promoted-species-badge');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'st-promoted-species-badge';
      badge.style.cssText =
        `display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;` +
        `border-radius:50%;font-size:11px;font-weight:800;flex-shrink:0;` +
        `background:${sp.bg};color:${sp.fg};border:2px solid ${sp.border};`;
      badge.textContent = sp.code;
    }

    const expectedNote = poi.note || sp.label;
    let textSpan = headerEl.querySelector('.st-promoted-species-text');
    if (!textSpan || textSpan.textContent !== expectedNote) {
      headerEl.textContent = '';
      headerEl.appendChild(badge);
      textSpan = document.createElement('span');
      textSpan.className = 'st-promoted-species-text';
      textSpan.textContent = expectedNote;
      headerEl.appendChild(textSpan);
    }
  }

  function syncVisiblePoiCards() {
    if (isMutating) return;
    const list = safeReadPoiList();
    if (list.length === 0) return;

    isMutating = true;
    try {
      const candidates = document.querySelectorAll('[data-st-visit-card="1"], .poi-card, .card, div');
      for (let i = 0; i < candidates.length; i += 1) {
        const el = candidates[i];
        if (el.children.length === 0 || el.children.length > 12) continue;
        const coords = extractCoordsFromCard(el);
        if (!coords) continue;

        const txt = el.textContent || '';
        if (!txt.includes('Elimina')) continue;

        const idx = findPoiByCoordsInList(coords.lat, coords.lng, list);
        if (idx < 0) continue;

        const poi = list[idx];
        styleCardInDom(el, poi, list);
      }
    } finally {
      isMutating = false;
    }
  }

  function scheduleDomSync() {
    if (syncTimer) return;
    syncTimer = window.setTimeout(() => {
      syncTimer = null;
      syncVisiblePoiCards();
    }, 150);
  }

  function installGlobalEditInterceptor() {
    document.addEventListener(
      'click',
      (e) => {
        const editBtn = findEditButtonFromTarget(e.target);
        if (!editBtn) return;

        const card = findCardFromElement(editBtn);
        if (!card) return;

        const coords = extractCoordsFromCard(card);
        if (!coords) return;

        const list = safeReadPoiList();
        const idx = findPoiByCoordsInList(coords.lat, coords.lng, list);
        if (idx < 0) return;

        const poi = list[idx];
        const cardText = (card.textContent || '').toLowerCase();
        if (!isVisitPoi(poi) && !cardText.includes('da visitare') && !poi.comuneProvincia) {
          return;
        }

        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') {
          e.stopImmediatePropagation();
        }

        closeAnyNativeEditModal();
        openPromotionEditModal(idx);
      },
      true
    );
  }

  function init() {
    installGlobalEditInterceptor();
    syncVisiblePoiCards();

    const observer = new MutationObserver(() => {
      if (!isMutating) {
        scheduleDomSync();
      }
    });

    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }

    window.addEventListener('storage', (e) => {
      if (!e || e.key === STORAGE_KEY) {
        scheduleDomSync();
      }
    });

    window.addEventListener('st-poi-list-updated', scheduleDomSync);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
