/**
 * visit-poi-enhancer.js
 * 1) Assegna una numerazione progressiva (#1, #2, #3...) ai punti "Da visitare"
 *    mostrandola sia nell'elenco POI sia dentro i pin SVG azzurri/oro su entrambe le mappe.
 * 2) Pre-compila Comune e Provincia nella finestra di creazione "Da visitare".
 * 3) Quando si preme "Modifica" su un punto "Da visitare" e si salva con una specie di tartufo,
 *    lo converte a tutti gli effetti in una tartufaia ordinaria (icona originale della specie,
 *    rimozione prefisso "Da visitare" e numero progressivo, e recupero automatico di Comune e Provincia
 *    dalle coordinate esattamente come avviene nella mappa principale).
 */
(function () {
    'use strict';

    const POI_STORAGE_KEY = 'poi_list';
    const TRUFFLE_SPECIES_LIST = [
        'Bianco Pregiato (T. magnatum)',
        'Nero Pregiato (T. melanosporum)',
        'Scorzone Estivo (T. aestivum)',
        'Uncinato (T. uncinatum)',
        'Bianchetto (T. borchii)',
        'Nero Brumale (T. brumale)',
        'Moscato (T. brumale var. moschatum)',
        'Nero Liscio (T. macrosporum)',
        'Nero Ordinario (T. mesentericum)'
    ];

    let isInternalStorageWrite = false;
    let isMutatingDom = false;
    let lastKnownMunicipalitiesCache = null;

    function isFutureVisitPoi(poi) {
        if (!poi || typeof poi !== 'object') return false;
        if (poi.type === 'auto' || poi.type === 'sos') return false;
        if (poi.type === 'to_visit') return true;
        const note = String(poi.note || '');
        return /(^|\s)#?\d*\s*da\s+visitare\b/i.test(note);
    }

    function isConfirmedTruffleMarker(marker) {
        const m = String(marker || '').trim();
        if (!m || m === '📍' || m === '🧭') return false;
        return TRUFFLE_SPECIES_LIST.some((sp) => m === sp || m.toLowerCase().includes(sp.split(' ')[0].toLowerCase()));
    }

    function stripVisitPrefixes(text) {
        let clean = String(text || '').trim();
        clean = clean.replace(/^#?\d+\s*[-—:]?\s*/i, '');
        clean = clean.replace(/^da\s+visitare\s*[—:-]?\s*/i, '');
        clean = clean.replace(/^#?\d+\s*[-—:]?\s*/i, '');
        return clean.replace(/^[\s—:-]+/, '').trim();
    }

    function extractMunicipalityFromText(text) {
        const str = String(text || '').trim();
        const match = str.match(/([A-ZÀ-Ú][a-zà-ú''\s-]{1,32}\([A-Z]{2}\))/);
        return match ? match[1].trim() : '';
    }

    function extractUserNotesWithoutMunicipalityAndSpecies(rawNote, municipality) {
        let clean = stripVisitPrefixes(rawNote);
        if (municipality && clean.startsWith(municipality)) {
            clean = clean.slice(municipality.length).replace(/^[\s—:-]+/, '').trim();
        }
        TRUFFLE_SPECIES_LIST.forEach((sp) => {
            const suffix = '— ' + sp;
            const idx = clean.lastIndexOf(suffix);
            if (idx !== -1) {
                clean = clean.slice(0, idx).trim();
            }
            const suffixDash = '- ' + sp;
            const idx2 = clean.lastIndexOf(suffixDash);
            if (idx2 !== -1) {
                clean = clean.slice(0, idx2).trim();
            }
        });
        return clean.replace(/^[\s—:-]+/, '').trim();
    }

    function getNumberedVisitSvgHtml(visitNumber) {
        const numLabel = visitNumber ? String(visitNumber) : '';
        return (
            '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40" style="display:block;overflow:visible;">' +
            '<defs>' +
            '<linearGradient id="stVisitGradNum" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#0284c7"/>' +
            '<stop offset="100%" stop-color="#0369a1"/>' +
            '</linearGradient>' +
            '</defs>' +
            '<path d="M16 1C8.27 1 2 7.27 2 15c0 10.2 14 23.5 14 23.5S30 25.2 30 15C30 7.27 23.73 1 16 1z" fill="url(#stVisitGradNum)" stroke="#fbbf24" stroke-width="2.2"/>' +
            '<circle cx="16" cy="14.5" r="9.2" fill="#0f172a" stroke="#fbbf24" stroke-width="1.3"/>' +
            (numLabel
                ? '<text x="16" y="18.2" text-anchor="middle" fill="#fef08a" font-family="system-ui, -apple-system, sans-serif" font-size="' + (numLabel.length >= 2 ? '10.5' : '12') + '" font-weight="900">' + numLabel + '</text>'
                : '<polygon points="16,7.5 18.8,14.5 16,21.5 13.2,14.5" fill="#fbbf24"/>' +
                  '<circle cx="16" cy="14.5" r="1.6" fill="#0f172a"/>') +
            '</svg>'
        );
    }

    function getOriginalSpeciesSvgHtml(marker) {
        const m = String(marker || '').toLowerCase();
        let code = 'TP';
        let bg = '#d97706';
        let border = '#fef3c7';
        if (m.includes('magnatum') || m.includes('bianco')) {
            code = 'BP';
            bg = '#eab308';
            border = '#fef9c3';
        } else if (m.includes('melanosporum') || m.includes('nero pregiato')) {
            code = 'NP';
            bg = '#1e293b';
            border = '#f8fafc';
        } else if (m.includes('aestivum') || m.includes('scorzone')) {
            code = 'SC';
            bg = '#78350f';
            border = '#fde68a';
        } else if (m.includes('uncinatum') || m.includes('uncinato')) {
            code = 'UN';
            bg = '#4c1d95';
            border = '#ede9fe';
        } else if (m.includes('borchii') || m.includes('bianchetto')) {
            code = 'BI';
            bg = '#ca8a04';
            border = '#fef08a';
        } else if (m.includes('moschatum') || m.includes('moscato')) {
            code = 'BM';
            bg = '#581c87';
            border = '#f3e8ff';
        } else if (m.includes('brumale')) {
            code = 'BR';
            bg = '#334155';
            border = '#e2e8f0';
        } else if (m.includes('macrosporum') || m.includes('liscio')) {
            code = 'NL';
            bg = '#0f172a';
            border = '#cbd5e1';
        } else if (m.includes('mesentericum') || m.includes('ordinario')) {
            code = 'NO';
            bg = '#3f3f46';
            border = '#e4e4e7';
        }

        return (
            '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="38" viewBox="0 0 30 38" style="display:block;">' +
            '<path d="M15 1C7.82 1 2 6.82 2 14c0 9.5 13 22.5 13 22.5S28 23.5 28 14C28 6.82 22.18 1 15 1z" fill="' + bg + '" stroke="' + border + '" stroke-width="2"/>' +
            '<circle cx="15" cy="13.5" r="8.5" fill="rgba(0,0,0,0.28)"/>' +
            '<text x="15" y="17" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="10.5" font-weight="900">' + code + '</text>' +
            '</svg>'
        );
    }

    function readRawPoiList() {
        try {
            const raw = localStorage.getItem(POI_STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (_err) {
            return [];
        }
    }

    function writeRawPoiList(list) {
        try {
            isInternalStorageWrite = true;
            localStorage.setItem(POI_STORAGE_KEY, JSON.stringify(list));
            if (Array.isArray(window.poiList)) {
                window.poiList.length = 0;
                list.forEach((p) => window.poiList.push(p));
            }
            if (window.appState && Array.isArray(window.appState.poiList)) {
                window.appState.poiList.length = 0;
                list.forEach((p) => window.appState.poiList.push(p));
            }
        } catch (_err) {
            // ignore
        } finally {
            isInternalStorageWrite = false;
        }
    }

    function formatProvinciaSigla(provRaw) {
        const s = String(provRaw || '').trim();
        if (!s) return '';
        if (/^[A-Z]{2}$/.test(s)) return s;
        const map = {
            caserta: 'CE',
            napoli: 'NA',
            salerno: 'SA',
            avellino: 'AV',
            benevento: 'BN',
            isernia: 'IS',
            campobasso: 'CB',
            frosinone: 'FR',
            latina: 'LT',
            roma: 'RM',
            rieti: 'RI',
            viterbo: 'VT',
            "l'aquila": 'AQ',
            aquila: 'AQ',
            chieti: 'CH',
            pescara: 'PE',
            teramo: 'TE',
            potenza: 'PZ',
            matera: 'MT',
            foggia: 'FG',
            bari: 'BA',
            taranto: 'TA',
            brindisi: 'BR',
            lecce: 'LE',
            barletta: 'BT'
        };
        const lower = s.toLowerCase().replace(/^provincia\s+di\s+/i, '').trim();
        if (map[lower]) return map[lower];
        return s.slice(0, 2).toUpperCase();
    }

    function findNearestCachedMunicipality(lat, lng) {
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '';
        const list = readRawPoiList();
        let bestMun = '';
        let bestDist = Infinity;

        list.forEach((p) => {
            const pLat = Number(p.lat);
            const pLng = Number(p.lng);
            if (!Number.isFinite(pLat) || !Number.isFinite(pLng)) return;
            const mun = p.municipality || extractMunicipalityFromText(p.note || '');
            if (!mun) return;
            const d = Math.hypot(pLat - lat, pLng - lng);
            if (d < bestDist && d < 0.08) {
                bestDist = d;
                bestMun = mun;
            }
        });

        if (bestMun) return bestMun;
        if (lastKnownMunicipalitiesCache) return lastKnownMunicipalitiesCache;
        return '';
    }

    async function resolveMunicipalityAndProvince(lat, lng) {
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '';

        // 1. Prova funzioni globali di reverse geocoding già esposte dall'app
        const globalFns = [
            window.reverseGeocode,
            window.getLocationName,
            window.fetchLocationName,
            window.getMunicipalityFromCoords
        ];
        for (let i = 0; i < globalFns.length; i += 1) {
            if (typeof globalFns[i] === 'function') {
                try {
                    const res = await globalFns[i](lat, lng);
                    if (typeof res === 'string' && res.trim()) {
                        const extracted = extractMunicipalityFromText(res) || res.trim();
                        lastKnownMunicipalitiesCache = extracted;
                        return extracted;
                    }
                    if (res && typeof res === 'object') {
                        const city = res.city || res.town || res.village || res.municipality || res.comune || '';
                        const prov = formatProvinciaSigla(res.province || res.county || res.provincia || res.state_district || '');
                        if (city) {
                            const formatted = prov ? `${city} (${prov})` : city;
                            lastKnownMunicipalitiesCache = formatted;
                            return formatted;
                        }
                    }
                } catch (_err) {
                    // continua con il metodo successivo
                }
            }
        }

        // 2. Fallback di rete compatibile con l'API nominatim usata nell'app principale (se online)
        if (typeof navigator !== 'undefined' && navigator.onLine !== false) {
            try {
                const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
                const timer = controller ? setTimeout(() => controller.abort(), 4500) : null;
                const url =
                    'https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' +
                    encodeURIComponent(lat) +
                    '&lon=' +
                    encodeURIComponent(lng) +
                    '&zoom=14&addressdetails=1&accept-language=it';
                const resp = await fetch(url, {
                    signal: controller ? controller.signal : undefined,
                    headers: { Accept: 'application/json' }
                });
                if (timer) clearTimeout(timer);
                if (resp && resp.ok) {
                    const data = await resp.json();
                    const addr = data && data.address ? data.address : {};
                    const city =
                        addr.city ||
                        addr.town ||
                        addr.village ||
                        addr.municipality ||
                        addr.hamlet ||
                        '';
                    const provCode =
                        (addr['ISO3166-2-lvl6'] && addr['ISO3166-2-lvl6'].split('-')[1]) ||
                        formatProvinciaSigla(addr.county || addr.province || '');
                    if (city) {
                        const formatted = provCode ? `${city} (${provCode})` : city;
                        lastKnownMunicipalitiesCache = formatted;
                        return formatted;
                    }
                }
            } catch (_err) {
                // fallback offline sotto
            }
        }

        // 3. Fallback offline dai POI già salvati nelle vicinanze
        return findNearestCachedMunicipality(lat, lng);
    }

    function normalizePoiCollection(list) {
        if (!Array.isArray(list)) return { list: [], changed: false };
        let changed = false;
        let visitCounter = 0;

        const updated = list.map((item) => {
            if (!item || typeof item !== 'object') return item;
            const copy = Object.assign({}, item);

            // Caso A: Il punto era "Da visitare", ma l'utente lo ha modificato assegnandogli una specie di tartufo!
            // Lo promuoviamo a tartufaia ordinaria con le regole della mappa principale.
            const wasVisit = isFutureVisitPoi(copy);
            const hasConfirmedSpecies = isConfirmedTruffleMarker(copy.marker);
            const userRemovedVisitWord =
                copy.type === 'to_visit' &&
                typeof copy.note === 'string' &&
                copy.note.trim().length > 0 &&
                !/(^|\s)#?\d*\s*da\s+visitare\b/i.test(copy.note);

            if (wasVisit && (hasConfirmedSpecies || userRemovedVisitWord)) {
                delete copy.type;
                delete copy.visitNumber;
                const mun = copy.municipality || extractMunicipalityFromText(copy.note) || findNearestCachedMunicipality(Number(copy.lat), Number(copy.lng));
                const userNotes = extractUserNotesWithoutMunicipalityAndSpecies(copy.note, mun);
                const speciesLabel = hasConfirmedSpecies ? String(copy.marker).trim() : '';

                const parts = [];
                if (mun) parts.push(mun);
                if (userNotes) parts.push(userNotes);
                let baseText = parts.join(' - ');
                if (speciesLabel) {
                    baseText = baseText ? `${baseText} — ${speciesLabel}` : speciesLabel;
                }
                copy.note = baseText || speciesLabel || 'Tartufaia';
                if (mun) copy.municipality = mun;
                copy._needsMunicipalityLookup = !mun;
                changed = true;
                return copy;
            }

            // Caso B: Punto ancora "Da visitare" -> assegna numerazione progressiva #1, #2, #3...
            if (wasVisit) {
                visitCounter += 1;
                if (copy.type !== 'to_visit') {
                    copy.type = 'to_visit';
                    changed = true;
                }
                if (copy.visitNumber !== visitCounter) {
                    copy.visitNumber = visitCounter;
                    changed = true;
                }
                const mun = copy.municipality || extractMunicipalityFromText(copy.note);
                const cleanExtra = extractUserNotesWithoutMunicipalityAndSpecies(copy.note, mun);
                const expectedParts = [`#${visitCounter} Da visitare`];
                if (mun) expectedParts.push(mun);
                if (cleanExtra) expectedParts.push(cleanExtra);
                const expectedNote = expectedParts.join(' — ');

                if (copy.note !== expectedNote) {
                    copy.note = expectedNote;
                    changed = true;
                }
                if (mun && copy.municipality !== mun) {
                    copy.municipality = mun;
                    changed = true;
                }
                if (!mun) {
                    copy._needsMunicipalityLookup = true;
                }
            }

            return copy;
        });

        return { list: updated, changed };
    }

    async function enrichMissingMunicipalitiesAsync() {
        const list = readRawPoiList();
        let anyUpdated = false;

        for (let i = 0; i < list.length; i += 1) {
            const poi = list[i];
            if (!poi || typeof poi !== 'object') continue;
            const currentMun = poi.municipality || extractMunicipalityFromText(poi.note || '');
            if (!currentMun && (isFutureVisitPoi(poi) || poi._needsMunicipalityLookup)) {
                const lat = Number(poi.lat);
                const lng = Number(poi.lng);
                const resolvedMun = await resolveMunicipalityAndProvince(lat, lng);
                if (resolvedMun) {
                    poi.municipality = resolvedMun;
                    delete poi._needsMunicipalityLookup;
                    anyUpdated = true;
                }
            } else if (poi._needsMunicipalityLookup) {
                delete poi._needsMunicipalityLookup;
                anyUpdated = true;
            }
        }

        if (anyUpdated) {
            const normalized = normalizePoiCollection(list);
            writeRawPoiList(normalized.list);
            refreshAllEnhancedViews();
        }
    }

    function updateMapPinsWithNumbers() {
        const list = readRawPoiList();
        const visitPois = list.filter((p) => isFutureVisitPoi(p));
        if (!visitPois.length) return;

        const markerNodes = document.querySelectorAll('.st-future-visit-pin-icon');
        markerNodes.forEach((node) => {
            const container = node.closest('.leaflet-marker-icon');
            if (!container) return;
            const titleText = String(container.getAttribute('title') || '');
            let matched = null;

            for (let i = 0; i < visitPois.length; i += 1) {
                const vp = visitPois[i];
                if (titleText && vp.note && titleText.includes(vp.note.slice(0, 18))) {
                    matched = vp;
                    break;
                }
            }

            if (matched && matched.visitNumber) {
                const expectedHtml = getNumberedVisitSvgHtml(matched.visitNumber);
                if (node.getAttribute('data-visit-num') !== String(matched.visitNumber)) {
                    node.innerHTML = expectedHtml;
                    node.setAttribute('data-visit-num', String(matched.visitNumber));
                }
            }
        });

        // Aggiorna anche gli oggetti L.Marker direttamente sulle istanze Leaflet attive
        const maps = [];
        if (window._stMainLeafletMap && typeof window._stMainLeafletMap.eachLayer === 'function') {
            maps.push(window._stMainLeafletMap);
        }
        if (window._stGeologyLeafletMap && typeof window._stGeologyLeafletMap.eachLayer === 'function') {
            maps.push(window._stGeologyLeafletMap);
        }

        maps.forEach((mapInst) => {
            try {
                mapInst.eachLayer((layer) => {
                    if (!layer || typeof layer.getLatLng !== 'function' || typeof layer.setIcon !== 'function') return;
                    const ll = layer.getLatLng();
                    if (!ll) return;
                    const iconHtml =
                        layer.options && layer.options.icon && layer.options.icon.options
                            ? String(layer.options.icon.options.html || '')
                            : '';
                    if (!iconHtml.includes('st-future-visit-pin-icon')) return;

                    const matchedPoi = visitPois.find(
                        (vp) => Math.abs(Number(vp.lat) - ll.lat) < 0.00015 && Math.abs(Number(vp.lng) - ll.lng) < 0.00015
                    );
                    if (matchedPoi && matchedPoi.visitNumber && typeof window.L !== 'undefined') {
                        const targetTag = 'data-visit-num="' + matchedPoi.visitNumber + '"';
                        if (!iconHtml.includes(targetTag)) {
                            const newIcon = window.L.divIcon({
                                className: 'st-future-visit-leaflet-icon',
                                html:
                                    '<div class="st-future-visit-pin-icon" ' +
                                    targetTag +
                                    ' style="width:32px;height:40px;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.55));">' +
                                    getNumberedVisitSvgHtml(matchedPoi.visitNumber) +
                                    '</div>',
                                iconSize: [32, 40],
                                iconAnchor: [16, 39],
                                popupAnchor: [0, -34]
                            });
                            layer.setIcon(newIcon);
                        }
                    }
                });
            } catch (_err) {
                // ignore
            }
        });
    }

    function updatePoiListCardsWithNumbersAndPromotions() {
        const list = readRawPoiList();
        if (!list.length) return;

        const cards = document.querySelectorAll('.st-cloned-visit-card, .poi-item, .poi-card, [data-poi-id]');
        if (!cards.length) return;

        isMutatingDom = true;
        try {
            cards.forEach((card) => {
                const text = String(card.textContent || '');
                const coordMatch = text.match(/Lat:\s*(-?\d+\.\d+)\s*,\s*Lng:\s*(-?\d+\.\d+)/i);
                if (!coordMatch) return;

                const cLat = parseFloat(coordMatch[1]);
                const cLng = parseFloat(coordMatch[2]);
                const matchedPoi = list.find(
                    (p) => Math.abs(Number(p.lat) - cLat) < 0.00025 && Math.abs(Number(p.lng) - cLng) < 0.00025
                );
                if (!matchedPoi) return;

                const heading = card.querySelector('h3, h4, .poi-title, strong');
                if (!heading) return;

                if (isFutureVisitPoi(matchedPoi)) {
                    const num = matchedPoi.visitNumber || '';
                    const svgHolder = heading.querySelector('.st-visit-card-svg');
                    if (svgHolder) {
                        const expectedSvg = getNumberedVisitSvgHtml(num);
                        if (svgHolder.getAttribute('data-visit-num') !== String(num)) {
                            svgHolder.innerHTML = expectedSvg;
                            svgHolder.setAttribute('data-visit-num', String(num));
                        }
                    }
                    const titleSpan = heading.querySelector('.st-visit-card-title-text');
                    if (titleSpan && titleSpan.textContent !== matchedPoi.note) {
                        titleSpan.textContent = matchedPoi.note;
                    }
                } else if (card.classList.contains('st-cloned-visit-card') || heading.querySelector('.st-visit-card-svg')) {
                    // Il punto è stato promosso a tartufaia ordinaria! Aggiorna subito la card con l'icona originale
                    card.classList.remove('st-cloned-visit-card');
                    card.style.borderLeft = '';
                    const speciesSvg = getOriginalSpeciesSvgHtml(matchedPoi.marker);
                    heading.innerHTML =
                        '<span style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:30px;flex-shrink:0;">' +
                        speciesSvg +
                        '</span>' +
                        '<span>' +
                        String(matchedPoi.note || matchedPoi.marker || 'Tartufaia') +
                        '</span>';
                }
            });
        } finally {
            isMutatingDom = false;
        }
    }

    function enhanceCreateVisitDialogWithMunicipality() {
        const dialog = document.getElementById('st-visit-poi-dialog');
        if (!dialog || dialog.getAttribute('data-mun-enhanced') === '1') return;

        const coordEl = dialog.querySelector('#st-visit-dialog-coords');
        const noteInput = dialog.querySelector('#st-visit-dialog-note');
        const saveBtn = dialog.querySelector('#st-visit-dialog-save');
        if (!coordEl || !noteInput || !saveBtn) return;

        dialog.setAttribute('data-mun-enhanced', '1');

        const coordText = String(coordEl.textContent || '');
        const m = coordText.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
        const lat = m ? parseFloat(m[1]) : NaN;
        const lng = m ? parseFloat(m[2]) : NaN;

        const munWrapper = document.createElement('div');
        munWrapper.style.cssText = 'margin-bottom:10px;';
        munWrapper.innerHTML =
            '<label for="st-visit-dialog-municipality" style="display:block;font-size:12px;font-weight:700;color:#93c5fd;margin-bottom:4px;">Comune e Provincia (auto-rilevati)</label>' +
            '<input id="st-visit-dialog-municipality" type="text" placeholder="Rilevamento Comune (PR)..." style="width:100%;box-sizing:border-box;padding:9px 11px;border-radius:9px;border:1px solid rgba(56,189,248,0.45);background:#0f172a;color:#f8fafc;font-size:13.5px;outline:none;" />';

        noteInput.parentNode.insertBefore(munWrapper, noteInput);
        const munInput = munWrapper.querySelector('#st-visit-dialog-municipality');

        // Calcola il prossimo numero progressivo
        const existingVisits = readRawPoiList().filter((p) => isFutureVisitPoi(p));
        const nextNum = existingVisits.length + 1;
        const titleEl = dialog.querySelector('h3, h4, div');
        if (titleEl && titleEl.textContent && titleEl.textContent.includes('Da visitare')) {
            titleEl.textContent = `#${nextNum} Nuovo Punto Da Visitare`;
        }

        if (Number.isFinite(lat) && Number.isFinite(lng)) {
            const cachedMun = findNearestCachedMunicipality(lat, lng);
            if (cachedMun) {
                munInput.value = cachedMun;
            }
            resolveMunicipalityAndProvince(lat, lng).then((resolved) => {
                if (resolved && document.body.contains(munInput) && !munInput.dataset.userEdited) {
                    munInput.value = resolved;
                }
            });
        }

        munInput.addEventListener('input', () => {
            munInput.dataset.userEdited = '1';
        });

        saveBtn.addEventListener(
            'click',
            () => {
                const munVal = String(munInput.value || '').trim();
                const currentNote = String(noteInput.value || '').trim();
                if (munVal && !currentNote.toLowerCase().includes(munVal.toLowerCase())) {
                    noteInput.value = currentNote ? `${munVal} — ${currentNote}` : munVal;
                }
            },
            true
        );
    }

    function hookStorageAndLifecycle() {
        const origSetItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
            if (key === POI_STORAGE_KEY && !isInternalStorageWrite) {
                try {
                    const parsed = JSON.parse(value);
                    if (Array.isArray(parsed)) {
                        const normalized = normalizePoiCollection(parsed);
                        origSetItem.call(this, key, JSON.stringify(normalized.list));
                        setTimeout(() => {
                            refreshAllEnhancedViews();
                            enrichMissingMunicipalitiesAsync();
                        }, 60);
                        return;
                    }
                } catch (_err) {
                    // fallback standard
                }
            }
            origSetItem.call(this, key, value);
        };
    }

    function refreshAllEnhancedViews() {
        const current = readRawPoiList();
        const normalized = normalizePoiCollection(current);
        if (normalized.changed) {
            writeRawPoiList(normalized.list);
        }
        updatePoiListCardsWithNumbersAndPromotions();
        updateMapPinsWithNumbers();
    }

    function initEnhancer() {
        hookStorageAndLifecycle();
        refreshAllEnhancedViews();
        enrichMissingMunicipalitiesAsync();

        const observer = new MutationObserver(() => {
            if (isMutatingDom) return;
            enhanceCreateVisitDialogWithMunicipality();
            updatePoiListCardsWithNumbersAndPromotions();
            updateMapPinsWithNumbers();
        });

        if (document.body) {
            observer.observe(document.body, { childList: true, subtree: true });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initEnhancer);
    } else {
        initEnhancer();
    }
})();
