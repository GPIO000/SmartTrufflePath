/* ==========================================================================
   SmartTrufflePath — Google Plus Code Import Helper (Zero-Touch)
   Decodifica Plus Code completi (es. 8F7P3MR5+4CP) e brevi con località
   (es. 3MR5+4CP Montesarchio, Provincia di Benevento) nella schermata
   "Importa Punti Condivisi / SOS" senza toccare js/app.js.
   ========================================================================== */
(function initPlusCodeImportHelper() {
    'use strict';

    const CODE_ALPHABET = '23456789CFGHJMPQRVWX';
    const ENCODING_BASE = CODE_ALPHABET.length; // 20
    const LATITUDE_MAX = 90;
    const LONGITUDE_MAX = 180;
    const PAIR_CODE_LENGTH = 10;
    const GRID_COLUMNS = 4;
    const GRID_ROWS = 5;
    const SEPARATOR = '+';
    const SEPARATOR_POSITION = 8;
    const PADDING_CHARACTER = '0';

    function clipLatitude(lat) {
        return Math.min(90, Math.max(-90, lat));
    }

    function normalizeLongitude(lng) {
        let res = lng;
        while (res < -180) res += 360;
        while (res >= 180) res -= 360;
        return res;
    }

    function computeLatitudePrecision(codeLength) {
        if (codeLength <= 10) {
            return Math.pow(20, Math.floor(codeLength / -2 + 2));
        }
        return Math.pow(20, -3) / Math.pow(GRID_ROWS, codeLength - 10);
    }

    function isValidPlusCode(code) {
        if (!code || typeof code !== 'string') return false;
        const sepIdx = code.indexOf(SEPARATOR);
        if (sepIdx === -1 || sepIdx !== code.lastIndexOf(SEPARATOR)) return false;
        if (code.length === 1) return false;
        if (sepIdx > SEPARATOR_POSITION || sepIdx % 2 === 1) return false;

        if (code.indexOf(PADDING_CHARACTER) > -1) {
            if (sepIdx < SEPARATOR_POSITION) return false;
            if (code.indexOf(PADDING_CHARACTER) === 0) return false;
            if (code.length > sepIdx + 1) return false;
            const padMatch = code.match(new RegExp('(' + PADDING_CHARACTER + '+)', 'g'));
            if (!padMatch || padMatch.length > 1 || padMatch[0].length % 2 === 1) return false;
            if (padMatch[0].length > SEPARATOR_POSITION - 2) return false;
            if (code[code.length - 1] !== SEPARATOR) return false;
        }

        if (code.length - sepIdx - 1 === 1) return false;

        for (let i = 0; i < code.length; i++) {
            const ch = code[i].toUpperCase();
            if (ch !== SEPARATOR && ch !== PADDING_CHARACTER && CODE_ALPHABET.indexOf(ch) === -1) {
                return false;
            }
        }
        return true;
    }

    function isShortPlusCode(code) {
        if (!isValidPlusCode(code)) return false;
        const sepIdx = code.indexOf(SEPARATOR);
        return sepIdx >= 0 && sepIdx < SEPARATOR_POSITION;
    }

    function isFullPlusCode(code) {
        if (!isValidPlusCode(code)) return false;
        if (isShortPlusCode(code)) return false;
        const firstLat = CODE_ALPHABET.indexOf(code[0].toUpperCase()) * ENCODING_BASE;
        if (firstLat >= LATITUDE_MAX * 2) return false;
        if (code.length > 1) {
            const firstLng = CODE_ALPHABET.indexOf(code[1].toUpperCase()) * ENCODING_BASE;
            if (firstLng >= LONGITUDE_MAX * 2) return false;
        }
        return true;
    }

    function encodeFull(latitude, longitude, codeLength) {
        const len = Math.min(15, Math.max(2, codeLength || 10));
        let lat = clipLatitude(latitude);
        let lng = normalizeLongitude(longitude);
        if (lat === 90) {
            lat -= computeLatitudePrecision(len);
        }
        let code = '';
        let latVal = Math.floor(Math.round((lat + LATITUDE_MAX) * 8000 * 3125));
        let lngVal = Math.floor(Math.round((lng + LONGITUDE_MAX) * 8000 * 1024));

        if (len > PAIR_CODE_LENGTH) {
            for (let i = 0; i < 5; i++) {
                const latDigit = latVal % GRID_ROWS;
                const lngDigit = lngVal % GRID_COLUMNS;
                const ndx = latDigit * GRID_COLUMNS + lngDigit;
                code = CODE_ALPHABET[ndx] + code;
                latVal = Math.floor(latVal / GRID_ROWS);
                lngVal = Math.floor(lngVal / GRID_COLUMNS);
            }
        } else {
            latVal = Math.floor(latVal / Math.pow(GRID_ROWS, 5));
            lngVal = Math.floor(lngVal / Math.pow(GRID_COLUMNS, 5));
        }

        for (let i = 0; i < PAIR_CODE_LENGTH / 2; i++) {
            const latNdx = latVal % ENCODING_BASE;
            const lngNdx = lngVal % ENCODING_BASE;
            code = CODE_ALPHABET[latNdx] + CODE_ALPHABET[lngNdx] + code;
            latVal = Math.floor(latVal / ENCODING_BASE);
            lngVal = Math.floor(lngVal / ENCODING_BASE);
        }

        code = code.slice(0, SEPARATOR_POSITION) + SEPARATOR + code.slice(SEPARATOR_POSITION);
        if (len >= SEPARATOR_POSITION) {
            return code.slice(0, len + 1);
        }
        return code.slice(0, len) + PADDING_CHARACTER.repeat(SEPARATOR_POSITION - len) + SEPARATOR;
    }

    function decodeFull(fullCode) {
        if (!isFullPlusCode(fullCode)) return null;
        const clean = fullCode.replace(SEPARATOR, '').replace(new RegExp(PADDING_CHARACTER + '+', 'g'), '').toUpperCase();
        let normalLat = -LATITUDE_MAX * 8000 * 3125;
        let normalLng = -LONGITUDE_MAX * 8000 * 1024;
        let gridLat = 0;
        let gridLng = 0;

        const digits = Math.min(clean.length, PAIR_CODE_LENGTH);
        let pv = 8000 * 3125 * 20;
        let pvl = 8000 * 1024 * 20;
        for (let i = 0; i < digits; i += 2) {
            pv /= ENCODING_BASE;
            pvl /= ENCODING_BASE;
            normalLat += CODE_ALPHABET.indexOf(clean[i]) * pv;
            normalLng += CODE_ALPHABET.indexOf(clean[i + 1]) * pvl;
        }
        let latPrecision = pv / (8000 * 3125);
        let lngPrecision = pvl / (8000 * 1024);

        if (clean.length > PAIR_CODE_LENGTH) {
            let rowPv = Math.pow(GRID_ROWS, 5);
            let colPv = Math.pow(GRID_COLUMNS, 5);
            for (let i = PAIR_CODE_LENGTH; i < Math.min(clean.length, 15); i++) {
                rowPv /= GRID_ROWS;
                colPv /= GRID_COLUMNS;
                const dval = CODE_ALPHABET.indexOf(clean[i]);
                const row = Math.floor(dval / GRID_COLUMNS);
                const col = dval % GRID_COLUMNS;
                gridLat += row * rowPv;
                gridLng += col * colPv;
            }
            latPrecision = rowPv / (8000 * 3125);
            lngPrecision = colPv / (8000 * 1024);
        }

        const latLo = normalLat / (8000 * 3125) + gridLat / (8000 * 3125);
        const lngLo = normalLng / (8000 * 1024) + gridLng / (8000 * 1024);
        return {
            lat: Number((latLo + latPrecision / 2).toFixed(6)),
            lng: Number((lngLo + lngPrecision / 2).toFixed(6))
        };
    }

    function recoverNearest(shortCode, referenceLatitude, referenceLongitude) {
        if (!isShortPlusCode(shortCode)) {
            return shortCode.toUpperCase();
        }
        const refLat = clipLatitude(referenceLatitude);
        const refLng = normalizeLongitude(referenceLongitude);
        const cleanShort = shortCode.toUpperCase();
        const paddingLength = SEPARATOR_POSITION - cleanShort.indexOf(SEPARATOR);
        const resolution = Math.pow(20, 2 - paddingLength / 2);
        const halfResolution = resolution / 2.0;

        const refFull = encodeFull(refLat, refLng, 10);
        let code = refFull.slice(0, paddingLength) + cleanShort;
        const decoded = decodeFull(code);
        if (!decoded) return code;

        if (refLat + halfResolution < decoded.lat && decoded.lat - resolution >= -LATITUDE_MAX) {
            const latDigit = CODE_ALPHABET.indexOf(code[paddingLength - 2]) - 1;
            if (latDigit >= 0) {
                code = code.slice(0, paddingLength - 2) + CODE_ALPHABET[latDigit] + code.slice(paddingLength - 1);
            }
        } else if (refLat - halfResolution > decoded.lat && decoded.lat + resolution <= LATITUDE_MAX) {
            const latDigit = CODE_ALPHABET.indexOf(code[paddingLength - 2]) + 1;
            if (latDigit < ENCODING_BASE) {
                code = code.slice(0, paddingLength - 2) + CODE_ALPHABET[latDigit] + code.slice(paddingLength - 1);
            }
        }

        const decoded2 = decodeFull(code);
        if (!decoded2) return code;

        if (refLng + halfResolution < decoded2.lng) {
            const lngDigit = CODE_ALPHABET.indexOf(code[paddingLength - 1]) - 1;
            if (lngDigit >= 0) {
                code = code.slice(0, paddingLength - 1) + CODE_ALPHABET[lngDigit] + code.slice(paddingLength);
            }
        } else if (refLng - halfResolution > decoded2.lng) {
            const lngDigit = CODE_ALPHABET.indexOf(code[paddingLength - 1]) + 1;
            if (lngDigit < ENCODING_BASE) {
                code = code.slice(0, paddingLength - 1) + CODE_ALPHABET[lngDigit] + code.slice(paddingLength);
            }
        }
        return code;
    }

    function extractPlusCodeFromText(rawText) {
        if (!rawText || typeof rawText !== 'string') return null;
        let text = rawText.trim();
        try {
            if (text.includes('%')) text = decodeURIComponent(text);
        } catch {
            // ignora errori di decodeURIComponent
        }

        const regex = /\b([23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,5})\b/i;
        const match = text.match(regex);
        if (!match) return null;

        const code = match[1].toUpperCase();
        if (!isValidPlusCode(code)) return null;

        let locality = '';
        if (!/^https?:\/\//i.test(text)) {
            const after = text.slice(match.index + match[0].length).replace(/^[\s,;-]+/, '').trim();
            const before = text.slice(0, match.index).replace(/[\s,;-]+$/, '').trim();
            locality = after || before;
            locality = locality.replace(/https?:\/\/\S+/gi, '').trim();
        }
        return { code, locality };
    }

    const geocodeCache = new Map();

    async function geocodeLocality(locality) {
        if (!locality) return null;
        const key = locality.toLowerCase();
        if (geocodeCache.has(key)) return geocodeCache.get(key);

        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            return null;
        }

        try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 5000);
            const url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=it&q=' + encodeURIComponent(locality);
            const resp = await fetch(url, {
                signal: controller.signal,
                headers: { 'Accept-Language': 'it' }
            });
            clearTimeout(timer);
            if (!resp.ok) return null;
            const list = await resp.json();
            if (Array.isArray(list) && list.length > 0) {
                const coords = {
                    lat: parseFloat(list[0].lat),
                    lng: parseFloat(list[0].lon),
                    displayName: list[0].display_name || locality
                };
                if (Number.isFinite(coords.lat) && Number.isFinite(coords.lng)) {
                    geocodeCache.set(key, coords);
                    return coords;
                }
            }
        } catch {
            // fallback offline
        }
        return null;
    }

    function getFallbackReferenceCoords() {
        try {
            const savedLat = parseFloat(localStorage.getItem('last_lat') || localStorage.getItem('user_lat'));
            const savedLng = parseFloat(localStorage.getItem('last_lng') || localStorage.getItem('user_lng'));
            if (Number.isFinite(savedLat) && Number.isFinite(savedLng)) {
                return { lat: savedLat, lng: savedLng, source: 'GPS/mappa locale' };
            }
        } catch {
            // ignore
        }
        return { lat: 42.5, lng: 13.5, source: 'riferimento Italia' };
    }

    async function resolvePlusCode(rawText) {
        const extracted = extractPlusCodeFromText(rawText);
        if (!extracted) return null;

        const { code, locality } = extracted;

        if (isFullPlusCode(code)) {
            const coords = decodeFull(code);
            if (!coords) return null;
            return {
                lat: coords.lat,
                lng: coords.lng,
                code,
                locality: locality || code,
                method: 'Plus Code completo (offline)'
            };
        }

        if (isShortPlusCode(code)) {
            let ref = null;
            let method = '';
            if (locality) {
                const geo = await geocodeLocality(locality);
                if (geo) {
                    ref = { lat: geo.lat, lng: geo.lng };
                    method = 'Località: ' + locality;
                }
            }
            if (!ref) {
                const fb = getFallbackReferenceCoords();
                ref = { lat: fb.lat, lng: fb.lng };
                method = locality
                    ? 'Offline (' + fb.source + ')'
                    : 'Codice breve (' + fb.source + ')';
            }
            const fullCode = recoverNearest(code, ref.lat, ref.lng);
            const coords = decodeFull(fullCode);
            if (!coords) return null;
            return {
                lat: coords.lat,
                lng: coords.lng,
                code: fullCode,
                locality: locality || fullCode,
                method
            };
        }
        return null;
    }

    // FIX DEFINITIVO:
    // Il parser di app.js estrae le coordinate usando una regex che cerca 2 numeri con segno o
    // separati da virgola, ma se la stringa inizia con "https://" o ha testo misto potrebbe
    // interpretare male, OPPURE il formato nativo esportato dal tasto "Condividi" dell'app è:
    // "Lat: 41.090326, Lng: 14.658591" oppure "https://maps.google.com/?q=41.090326,14.658591"
    // Verifichiamo quale formato è scritto nel placeholder della textarea!
    function buildNativeFormat(textarea, resolved) {
        const latStr = Number(resolved.lat).toFixed(6);
        const lngStr = Number(resolved.lng).toFixed(6);
        const placeholder = (textarea.getAttribute('placeholder') || '').toLowerCase();

        // Se il placeholder mostra "lat:" e "lng:" usiamo quello esatto, altrimenti lat, lng puro senza altro testo!
        if (placeholder.includes('lat:') && placeholder.includes('lng:')) {
            return 'Lat: ' + latStr + ', Lng: ' + lngStr;
        }
        // Formato pulito "41.090326, 14.658591" SENZA testo aggiuntivo nella textarea
        // (il nome località viene messo nel campo "Da (mittente)" così non sporca il parser numerico!)
        return latStr + ', ' + lngStr;
    }

    function enhanceImportView(container) {
        if (!container) return;
        const textarea = container.querySelector('textarea');
        if (!textarea || textarea.dataset.pluscodeEnhanced === '1') return;

        const textContent = (container.textContent || '').toLowerCase();
        if (!textContent.includes('importa punti') && !textContent.includes('messaggio ricevuto')) {
            return;
        }

        textarea.dataset.pluscodeEnhanced = '1';

        const banner = document.createElement('div');
        banner.id = 'stp-pluscode-banner';
        banner.style.cssText = 'display:none;margin-top:8px;padding:10px 12px;border-radius:10px;background:#14532d;border:1px solid #22c55e;color:#dcfce7;font-size:0.9rem;line-height:1.4;';
        textarea.insertAdjacentElement('afterend', banner);

        let lastResolved = null;
        let debounceTimer = null;

        async function updatePreview() {
            const val = textarea.value || '';
            const extracted = extractPlusCodeFromText(val);
            if (!extracted) {
                lastResolved = null;
                banner.style.display = 'none';
                banner.textContent = '';
                return;
            }
            banner.style.display = 'block';
            banner.textContent = '⏳ Riconoscimento Plus Code ' + extracted.code + ' in corso...';

            const resolved = await resolvePlusCode(val);
            if (resolved) {
                lastResolved = resolved;
                banner.innerHTML = '📍 <strong>Plus Code riconosciuto:</strong> ' + resolved.lat.toFixed(6) + ', ' + resolved.lng.toFixed(6) +
                    '<br><span style="opacity:0.85;font-size:0.82rem;">' + resolved.method + '</span>';
            } else {
                lastResolved = null;
                banner.style.display = 'none';
            }
        }

        textarea.addEventListener('input', () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(updatePreview, 300);
        });
        textarea.addEventListener('paste', () => {
            setTimeout(updatePreview, 50);
        });

        const buttons = Array.from(container.querySelectorAll('button'));
        const importBtn = buttons.find((btn) => (btn.textContent || '').toLowerCase().includes('importa punto'));

        if (importBtn && !importBtn.dataset.pluscodeHooked) {
            importBtn.dataset.pluscodeHooked = '1';
            importBtn.addEventListener('click', async (event) => {
                const rawVal = textarea.value || '';
                if (!extractPlusCodeFromText(rawVal)) return;

                if (!lastResolved) {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    const resolved = await resolvePlusCode(rawVal);
                    if (!resolved) return;
                    lastResolved = resolved;
                    applyResolvedToInputs(container, textarea, lastResolved);
                    importBtn.click();
                    return;
                }

                applyResolvedToInputs(container, textarea, lastResolved);
            }, true);
        }
    }

    function applyResolvedToInputs(container, textarea, resolved) {
        if (!resolved) return;
        const textInputs = Array.from(container.querySelectorAll('input[type="text"], input:not([type])'));
        if (textInputs.length > 0 && !textInputs[0].value.trim() && resolved.locality) {
            textInputs[0].value = resolved.locality;
            textInputs[0].dispatchEvent(new Event('input', { bubbles: true }));
        }
        // Inserisce SOLO le coordinate numeriche pure nella textarea, senza parentesi o testo extra!
        textarea.value = buildNativeFormat(textarea, resolved);
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function bootObserver() {
        const activeView = document.getElementById('active-module-view');
        if (!activeView) return;
        enhanceImportView(activeView);
        const observer = new MutationObserver(() => {
            enhanceImportView(activeView);
        });
        observer.observe(activeView, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootObserver);
    } else {
        bootObserver();
    }
})();
