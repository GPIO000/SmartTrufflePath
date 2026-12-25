/**
 * SmartTrufflePath - Icone vettoriali dedicate per tutte le 9 specie di tartufo (Legge 752/1985),
 * rilevamento esatto per coordinate di Comune e Provincia (senza mai scambiare punti diversi)
 * e sincronizzazione su Popup, Bussola ed Elenco Punti (inclusi Posizione GPS e Segna Auto).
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
      vein: '#9e7442'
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
      vein: '#7c3f18'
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
      accent: '#9c7a54'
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
      accent: '#a89f96'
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
      accent: '#c28b59'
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
      accent: '#818cf8'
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
      accent: '#d8b4fe'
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
      vein: '#1f1109'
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
      accent: '#6ee7b7'
    }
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

  const GEO_CACHE_KEY = 'smarttruffle_poi_geocache_v3';
  const COORD_NOTES_KEY = 'smarttruffle_poi_coordnotes_v3';
  const geoInFlight = new Set();

  let lastTouchedLatLng = null;

  function loadJsonObj(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveJsonObj(key, obj) {
    try {
      localStorage.setItem(key, JSON.stringify(obj));
    } catch {
      // ignore storage quota errors
    }
  }

  function makeCoordKey(lat, lng) {
    const nLat = Number(lat);
    const nLng = Number(lng);
    if (!Number.isFinite(nLat) || !Number.isFinite(nLng)) return '';
    return `${nLat.toFixed(4)},${nLng.toFixed(4)}`;
  }

  function formatLocalityString(comune, provincia) {
    const c = String(comune || '').trim();
    const p = String(provincia || '').trim();
    if (c && p) {
      if (c.toLowerCase() === p.toLowerCase()) return c;
      const provFormatted = (/^provincia\b/i.test(p) || /^citt[àa]\s+metropolitana\b/i.test(p))
        ? p
        : `Provincia di ${p}`;
      return `${c}, ${provFormatted}`;
    }
    return c || p || '';
  }

  function getGpsBannerLocality() {
    const candidates = [
      document.getElementById('gps-location-banner'),
      document.querySelector('[id*="gps-banner"], [class*="gps-banner"], header, .top-bar, #top-bar')
    ].filter(Boolean);

    for (const el of candidates) {
      const txt = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
      const match = txt.match(/GPS:\s*[^>\n]+\s*>\s*([^>\n]+)\s*>\s*([^\n]+)/i);
      if (match) {
        const prov = match[1].trim();
        const comune = match[2].trim();
        const formatted = formatLocalityString(comune, prov);
        if (formatted) return formatted;
      }
    }

    const bodyTxt = (document.body && document.body.innerText) || '';
    const m = bodyTxt.match(/GPS:\s*[^>\n]+\s*>\s*([^>\n]+)\s*>\s*([^\n]+)/i);
    if (m) {
      return formatLocalityString(m[2].trim(), m[1].trim());
    }
    return '';
  }

  function getStoredGpsCoords() {
    try {
      const rawJson = localStorage.getItem('gps_last_known_position');
      if (rawJson) {
        const obj = JSON.parse(rawJson);
        const lat = Number(obj && obj.lat);
        const lng = Number(obj && obj.lng);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          return { lat, lng };
        }
      }
    } catch {
      // ignore
    }
    const savedLat = parseFloat(localStorage.getItem('last_lat') || localStorage.getItem('user_lat'));
    const savedLng = parseFloat(localStorage.getItem('last_lng') || localStorage.getItem('user_lng'));
    if (Number.isFinite(savedLat) && Number.isFinite(savedLng)) {
      return { lat: savedLat, lng: savedLng };
    }
    return null;
  }

  async function resolveComuneProvincia(lat, lng) {
    const key = makeCoordKey(lat, lng);
    if (!key) return '';

    const cache = loadJsonObj(GEO_CACHE_KEY);
    if (cache[key]) return cache[key];

    if (typeof navigator !== 'undefined' && navigator.onLine === false) return '';
    if (geoInFlight.has(key)) return '';

    geoInFlight.add(key);
    try {
      let formatted = '';

      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        const nomUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=14&addressdetails=1`;
        const resp = await fetch(nomUrl, {
          signal: controller.signal,
          headers: { 'Accept-Language': 'it' }
        });
        clearTimeout(timer);
        if (resp.ok) {
          const data = await resp.json();
          const addr = data && data.address ? data.address : {};
          const comune = addr.city || addr.town || addr.village || addr.municipality || addr.hamlet || '';
          const provincia = addr.province || addr.county || '';
          formatted = formatLocalityString(comune, provincia);
        }
      } catch {
        // fallback below
      }

      if (!formatted) {
        try {
          const controller2 = new AbortController();
          const timer2 = setTimeout(() => controller2.abort(), 6000);
          const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lng)}&localityLanguage=it`;
          const bdcRes = await fetch(bdcUrl, { signal: controller2.signal });
          clearTimeout(timer2);
          if (bdcRes.ok) {
            const bdc = await bdcRes.json();
            const comune = bdc.city || bdc.locality || '';
            const adminList = (bdc.localityInfo && Array.isArray(bdc.localityInfo.administrative)) ? bdc.localityInfo.administrative : [];
            const provObj = adminList.find((a) => a.adminLevel === 6) || adminList.find((a) => /provincia|citt[àa]\s+metropolitana/i.test(a.name || ''));
            const provincia = provObj && provObj.name ? provObj.name : '';
            formatted = formatLocalityString(comune, provincia);
          }
        } catch {
          // ignore
        }
      }

      if (formatted) {
        const latestCache = loadJsonObj(GEO_CACHE_KEY);
        latestCache[key] = formatted;
        saveJsonObj(GEO_CACHE_KEY, latestCache);

        const coordNotes = loadJsonObj(COORD_NOTES_KEY);
        if (!coordNotes[key]) {
          coordNotes[key] = formatted;
          saveJsonObj(COORD_NOTES_KEY, coordNotes);
        }
      }
      return formatted;
    } finally {
      geoInFlight.delete(key);
    }
  }

  function isGenericPlaceholderNote(note) {
    const clean = String(note || '').trim();
    if (!clean) return true;
    const base = clean.split('—')[0].trim();
    return (
      /^punto di interesse$/i.test(base) ||
      /^auto parcheggiata$/i.test(base) ||
      /^posizione auto$/i.test(base) ||
      /^parcheggio auto$/i.test(base) ||
      /^auto$/i.test(base) ||
      /^lat\s*lng$/i.test(base)
    );
  }

  function appendLocalityToNote(note, locality) {
    const cleanNote = String(note || '').trim();
    const cleanLoc = String(locality || '').trim();
    if (!cleanLoc) return cleanNote;
    const comuneOnly = cleanLoc.split(',')[0].trim();
    if (comuneOnly && cleanNote.toLowerCase().includes(comuneOnly.toLowerCase())) {
      return cleanNote;
    }

    const parts = cleanNote.split('—').map((s) => s.trim()).filter(Boolean);
    const base = parts[0] || '';
    const extraSuffix = parts.slice(1).join(' — ');

    if (/^punto di interesse$/i.test(base) || !base) {
      return extraSuffix ? `${cleanLoc} — ${extraSuffix}` : cleanLoc;
    }
    if (/^(auto parcheggiata|posizione auto|parcheggio auto|auto)$/i.test(base)) {
      return extraSuffix ? `${base} (${cleanLoc}) — ${extraSuffix}` : `${base} — ${cleanLoc}`;
    }
    return extraSuffix ? `${base} — ${cleanLoc} — ${extraSuffix}` : `${base} — ${cleanLoc}`;
  }

  function hookLeafletMapClicks() {
    if (!window.L || !window.L.Map || window.L.Map._truffleClickHookedV3) return false;
    window.L.Map._truffleClickHookedV3 = true;
    window.L.Map.addInitHook(function () {
      const recordLatLng = (e) => {
        if (e && e.latlng && Number.isFinite(e.latlng.lat) && Number.isFinite(e.latlng.lng)) {
          lastTouchedLatLng = { lat: Number(e.latlng.lat), lng: Number(e.latlng.lng), ts: Date.now() };
          resolveComuneProvincia(lastTouchedLatLng.lat, lastTouchedLatLng.lng);
        }
      };
      this.on('click', recordLatLng);
      this.on('contextmenu', recordLatLng);
      this.on('mousedown', recordLatLng);
      this.on('touchstart', (e) => {
        if (e && e.latlng) recordLatLng(e);
      });
    });
    return true;
  }

  if (!hookLeafletMapClicks()) {
    const leafletPoll = setInterval(() => {
      if (hookLeafletMapClicks()) clearInterval(leafletPoll);
    }, 100);
  }

  function getBestTargetCoords() {
    if (lastTouchedLatLng && (Date.now() - lastTouchedLatLng.ts) < 20000) {
      return { lat: lastTouchedLatLng.lat, lng: lastTouchedLatLng.lng, fromMapTouch: true };
    }
    const gps = getStoredGpsCoords();
    if (gps) {
      return { lat: gps.lat, lng: gps.lng, fromMapTouch: false };
    }
    return null;
  }

  function prefillSaveDialogNote(dialogEl) {
    if (!dialogEl) return;
    const msgEl = document.getElementById('app-dialog-message');
    const inputEl = document.getElementById('app-dialog-input');
    if (!msgEl || !inputEl) return;

    const msgText = (msgEl.textContent || '').trim();
    if (!msgText) return;
    const isInputVisible = inputEl.style.display !== 'none' && !inputEl.classList.contains('hidden');
    if (!isInputVisible) return;

    const sig = `${msgText}|${inputEl.value}`;
    if (dialogEl.dataset.trufflePrefilledSig === sig) return;
    dialogEl.dataset.trufflePrefilledSig = sig;

    const target = getBestTargetCoords();
    const bannerLoc = getGpsBannerLocality();

    if ((!target || !target.fromMapTouch) && bannerLoc && isGenericPlaceholderNote(inputEl.value)) {
      inputEl.value = bannerLoc;
      if (target) {
        const cKey = makeCoordKey(target.lat, target.lng);
        if (cKey) {
          const coordNotes = loadJsonObj(COORD_NOTES_KEY);
          coordNotes[cKey] = bannerLoc;
          saveJsonObj(COORD_NOTES_KEY, coordNotes);
        }
      }
    }

    if (target) {
      resolveComuneProvincia(target.lat, target.lng).then((loc) => {
        const bestLoc = loc || (!target.fromMapTouch ? bannerLoc : '');
        if (!bestLoc) return;
        if (isGenericPlaceholderNote(inputEl.value)) {
          inputEl.value = bestLoc;
        }
        const cKey = makeCoordKey(target.lat, target.lng);
        if (cKey) {
          const coordNotes = loadJsonObj(COORD_NOTES_KEY);
          coordNotes[cKey] = bestLoc;
          saveJsonObj(COORD_NOTES_KEY, coordNotes);
        }
      });
    }
  }

  function getExactNoteForCoords(lat, lng, fallbackNote) {
    const key = makeCoordKey(lat, lng);
    if (!key) return fallbackNote;

    const coordNotes = loadJsonObj(COORD_NOTES_KEY);
    const geoCache = loadJsonObj(GEO_CACHE_KEY);
    let saved = coordNotes[key] || geoCache[key] || '';

    if (!saved) {
      const gps = getStoredGpsCoords();
      if (gps && makeCoordKey(gps.lat, gps.lng) === key) {
        saved = getGpsBannerLocality();
      }
    }

    if (saved) {
      return appendLocalityToNote(fallbackNote, saved);
    }
    return fallbackNote;
  }

  function resolveAllSavedPoisByCoords() {
    let list = [];
    try {
      const raw = localStorage.getItem('poi_list');
      list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) list = [];
    } catch {
      list = [];
    }
    if (!list.length) return;

    const coordNotes = loadJsonObj(COORD_NOTES_KEY);
    const geoCache = loadJsonObj(GEO_CACHE_KEY);
    const gps = getStoredGpsCoords();
    const bannerLoc = getGpsBannerLocality();
    let storageUpdated = false;

    list.forEach((p) => {
      if (!p || p.type === 'sos') return;
      const lat = Number(p.lat);
      const lng = Number(p.lng);
      const key = makeCoordKey(lat, lng);
      if (!key) return;

      if (!isGenericPlaceholderNote(p.note)) {
        if (coordNotes[key] !== p.note) {
          coordNotes[key] = p.note;
          saveJsonObj(COORD_NOTES_KEY, coordNotes);
        }
        return;
      }

      let cachedLoc = coordNotes[key] || geoCache[key] || '';
      if (!cachedLoc && gps && bannerLoc && makeCoordKey(gps.lat, gps.lng) === key) {
        cachedLoc = bannerLoc;
        coordNotes[key] = bannerLoc;
        saveJsonObj(COORD_NOTES_KEY, coordNotes);
      }

      if (cachedLoc) {
        const updated = appendLocalityToNote(p.note, cachedLoc);
        if (updated !== p.note) {
          p.note = updated;
          storageUpdated = true;
        }
      } else {
        resolveComuneProvincia(lat, lng).then((loc) => {
          if (!loc) return;
          try {
            const curRaw = localStorage.getItem('poi_list');
            const curList = curRaw ? JSON.parse(curRaw) : [];
            if (!Array.isArray(curList)) return;
            let changed = false;
            curList.forEach((item) => {
              if (item && makeCoordKey(item.lat, item.lng) === key && isGenericPlaceholderNote(item.note)) {
                item.note = appendLocalityToNote(item.note, loc);
                changed = true;
              }
            });
            if (changed) {
              localStorage.setItem('poi_list', JSON.stringify(curList));
            }
          } catch {
            // ignore
          }
          syncRenderedDomStrictlyByCoords();
        });
      }
    });

    if (storageUpdated) {
      try {
        localStorage.setItem('poi_list', JSON.stringify(list));
      } catch {
        // ignore
      }
    }
  }

  function syncRenderedDomStrictlyByCoords() {
    let list = [];
    try {
      const raw = localStorage.getItem('poi_list');
      list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) list = [];
    } catch {
      list = [];
    }

    document.querySelectorAll('#active-module-view .module-card').forEach((card) => {
      const strong = card.querySelector('strong.text-accent');
      if (!strong) return;

      const pCoords = Array.from(card.querySelectorAll('p')).find((p) => (p.textContent || '').includes('Lat:'));
      const mCoords = pCoords ? pCoords.textContent.match(/Lat:\s*(-?\d+\.\d+),\s*Lng:\s*(-?\d+\.\d+)/) : null;
      if (!mCoords) return;

      const cLat = parseFloat(mCoords[1]);
      const cLng = parseFloat(mCoords[2]);
      const cKey = makeCoordKey(cLat, cLng);
      if (!cKey) return;

      const matchedPoi = list.find((p) => p && makeCoordKey(p.lat, p.lng) === cKey);
      const baseNote = matchedPoi ? matchedPoi.note : 'Punto di interesse';
      const resolvedNote = getExactNoteForCoords(cLat, cLng, baseNote);
      if (!resolvedNote || resolvedNote === baseNote && isGenericPlaceholderNote(resolvedNote)) return;

      for (const node of Array.from(strong.childNodes)) {
        if (node.nodeType === Node.TEXT_NODE && node.nodeValue) {
          if (node.nodeValue.includes('Punto di interesse')) {
            node.nodeValue = node.nodeValue.replace('Punto di interesse', resolvedNote);
          } else if (node.nodeValue.includes('Auto parcheggiata') && !node.nodeValue.includes('—')) {
            node.nodeValue = node.nodeValue.replace('Auto parcheggiata', resolvedNote);
          }
        }
      }
    });

    document.querySelectorAll('.leaflet-popup-content').forEach((popup) => {
      const small = popup.querySelector('small');
      const dateStr = small ? small.textContent.trim() : '';
      let matchedPoi = dateStr ? list.find((p) => p && p.date === dateStr) : null;

      if (!matchedPoi) {
        const titleTxt = (popup.querySelector('b')?.textContent || '').toLowerCase();
        if (titleTxt.includes('auto')) {
          matchedPoi = list.find((p) => p && p.type === 'auto');
        }
      }
      if (!matchedPoi) return;

      const resolvedNote = getExactNoteForCoords(matchedPoi.lat, matchedPoi.lng, matchedPoi.note);
      if (!resolvedNote || isGenericPlaceholderNote(resolvedNote)) return;

      for (const node of Array.from(popup.childNodes)) {
        if (node.nodeType === Node.TEXT_NODE && node.nodeValue && node.nodeValue.startsWith('Nota: ')) {
          const cur = node.nodeValue.slice(6).trim();
          if (isGenericPlaceholderNote(cur)) {
            const suffix = cur.includes('—') ? cur.slice(cur.indexOf('—')) : '';
            node.nodeValue = suffix && !resolvedNote.includes('—')
              ? `Nota: ${resolvedNote} ${suffix}`
              : `Nota: ${resolvedNote}`;
          }
        }
      }
    });
  }

  function installStorageMonitor() {
    if (typeof localStorage === 'undefined' || localStorage.__truffleGeoMonitorV3) return;
    localStorage.__truffleGeoMonitorV3 = true;
    const origSetItem = localStorage.setItem.bind(localStorage);

    localStorage.setItem = function (key, value) {
      origSetItem(key, value);
      if (key === 'gps_last_known_position') {
        try {
          const pos = JSON.parse(value);
          if (pos && Number.isFinite(Number(pos.lat)) && Number.isFinite(Number(pos.lng))) {
            const bannerLoc = getGpsBannerLocality();
            const cKey = makeCoordKey(pos.lat, pos.lng);
            if (bannerLoc && cKey) {
              const coordNotes = loadJsonObj(COORD_NOTES_KEY);
              coordNotes[cKey] = bannerLoc;
              saveJsonObj(COORD_NOTES_KEY, coordNotes);
            }
            void resolveComuneProvincia(Number(pos.lat), Number(pos.lng));
          }
        } catch {
          // ignore
        }
        return;
      }

      if (key !== 'poi_list') return;

      try {
        const list = JSON.parse(value);
        if (!Array.isArray(list)) return;
        const coordNotes = loadJsonObj(COORD_NOTES_KEY);
        const geoCache = loadJsonObj(GEO_CACHE_KEY);
        const gps = getStoredGpsCoords();
        const bannerLoc = getGpsBannerLocality();
        let modified = false;

        list.forEach((p) => {
          if (!p || p.type === 'sos') return;
          const cKey = makeCoordKey(p.lat, p.lng);
          if (!cKey) return;

          if (!isGenericPlaceholderNote(p.note)) {
            if (coordNotes[cKey] !== p.note) {
              coordNotes[cKey] = p.note;
              saveJsonObj(COORD_NOTES_KEY, coordNotes);
            }
          } else {
            let cached = coordNotes[cKey] || geoCache[cKey] || '';
            if (!cached && gps && bannerLoc && makeCoordKey(gps.lat, gps.lng) === cKey) {
              cached = bannerLoc;
              coordNotes[cKey] = bannerLoc;
              saveJsonObj(COORD_NOTES_KEY, coordNotes);
            }
            if (cached) {
              const nextNote = appendLocalityToNote(p.note, cached);
              if (nextNote !== p.note) {
                p.note = nextNote;
                modified = true;
              }
            }
          }
        });

        if (modified) {
          origSetItem('poi_list', JSON.stringify(list));
        }
        setTimeout(() => {
          resolveAllSavedPoisByCoords();
          syncRenderedDomStrictlyByCoords();
        }, 60);
      } catch {
        // ignore
      }
    };

    resolveAllSavedPoisByCoords();
  }

  function resolveMeta(token) {
    const resolvedKey = LEGACY_ALIASES[token] || token;
    return SPECIES_META[resolvedKey] || null;
  }

  function buildTruffleSvg(token, size) {
    const meta = resolveMeta(token);
    if (!meta) return '';

    const uid = 'tg-' + meta.badge.toLowerCase() + '-' + Math.random().toString(36).slice(2, 7);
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
    if (resolveMeta(val)) return buildTruffleSvg(val, size);
    return `<span style="font-size:${size}px;line-height:1;display:inline-block;">${val}</span>`;
  }

  function getAnyMarkerInfo(val) {
    const meta = resolveMeta(val);
    if (meta) return { label: meta.label, sub: meta.sub };
    return GENERIC_POI_LABELS[val] || null;
  }

  function getFullNoteLabel(val) {
    const info = getAnyMarkerInfo(val);
    if (!info) return '';
    return resolveMeta(val) ? `${info.label} (${info.sub})` : info.label;
  }

  function syncEditNoteInput(select, newVal) {
    if (!select || !select.id || !select.id.startsWith('poi-edit-marker-')) return;
    const idx = select.id.replace('poi-edit-marker-', '');
    const noteInput = document.getElementById(`poi-edit-note-${idx}`);
    const newLabel = getFullNoteLabel(newVal);
    if (!noteInput || !newLabel) return;

    let current = noteInput.value.trim();
    const allLabels = [...Object.keys(SPECIES_META), ...Object.keys(GENERIC_POI_LABELS)]
      .map(getFullNoteLabel)
      .filter(Boolean);

    for (const lbl of allLabels) {
      const suffix = ` — ${lbl}`;
      if (current.endsWith(suffix)) {
        current = current.slice(0, -suffix.length).trim();
        break;
      }
    }

    if (!current.toLowerCase().includes(newLabel.toLowerCase())) {
      noteInput.value = current ? `${current} — ${newLabel}` : newLabel;
    }
  }

  function enhanceMarkerSelect(select) {
    if (!select || select.dataset.truffleEnhanced === '1') return;
    if (select.nextElementSibling && select.nextElementSibling.classList && select.nextElementSibling.classList.contains('truffle-visual-picker')) {
      select.dataset.truffleEnhanced = '1';
      return;
    }

    const opts = Array.from(select.options);
    const hasTruffleMarkers = opts.some(
      (o) => Boolean(resolveMeta(o.value)) || o.value === '📍'
    );
    if (!hasTruffleMarkers) return;

    select.dataset.truffleEnhanced = '1';

    const displayOpts = opts.filter((o) => !LEGACY_ALIASES[o.value] && o.value !== '🥔');

    opts.forEach((opt) => {
      const info = getAnyMarkerInfo(opt.value);
      if (info) opt.textContent = `${info.label} (${info.sub})`;
    });

    select.style.display = 'none';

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

    function updateTrigger() {
      let val = select.value || (displayOpts[0] && displayOpts[0].value) || '[Tartufo Bianco Pregiato]';
      if (val === '🥔') {
        val = '[Tartufo Bianco Pregiato]';
        select.value = val;
      }
      const info = getAnyMarkerInfo(val);
      triggerContent.innerHTML = renderIconHtml(val, 26) + (
        info
          ? `<span style="display:flex;flex-direction:column;line-height:1.15;"><strong style="font-size:0.86rem;color:#f6f1e6;">${info.label}</strong><small style="font-size:0.72rem;color:#b8b0a0;font-style:italic;">${info.sub}</small></span>`
          : ''
      );
      Array.from(grid.children).forEach((btn) => {
        const active = btn.dataset.val === val || LEGACY_ALIASES[val] === btn.dataset.val;
        btn.style.background = active ? 'rgba(34,197,94,0.25)' : 'rgba(255,255,255,0.05)';
        btn.style.borderColor = active ? '#22c55e' : 'rgba(255,255,255,0.1)';
      });
    }

    displayOpts.forEach((opt) => {
      const val = opt.value;
      const info = getAnyMarkerInfo(val);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.val = val;
      btn.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:7px 4px;border-radius:6px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.05);color:#f6f1e6;cursor:pointer;text-align:center;';
      btn.innerHTML = renderIconHtml(val, 28) + (
        info
          ? `<span style="font-size:0.7rem;font-weight:700;line-height:1.1;">${info.label}</span><span style="font-size:0.62rem;color:#b8b0a0;font-style:italic;line-height:1;">${info.sub}</span>`
          : ''
      );
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        select.value = val;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        syncEditNoteInput(select, val);
        updateTrigger();
        grid.style.display = 'none';
      });
      grid.appendChild(btn);
    });

    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      grid.style.display = grid.style.display === 'none' ? 'grid' : 'none';
    });

    wrapper.appendChild(trigger);
    wrapper.appendChild(grid);
    select.parentNode.insertBefore(wrapper, select.nextSibling);
    updateTrigger();
  }

  function scanSelects(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('select').forEach(enhanceMarkerSelect);
  }

  function formatDisplayedPoiNote(rawNote, token) {
    const cleanNote = String(rawNote || '').trim();
    const label = getFullNoteLabel(token);
    if (!label || !cleanNote) return cleanNote;
    if (cleanNote.toLowerCase().includes(label.toLowerCase())) return cleanNote;
    const shortName = label.split('(')[0].trim();
    if (shortName && cleanNote.toLowerCase().includes(shortName.toLowerCase())) return cleanNote;
    return `${cleanNote} — ${label}`;
  }

  function enrichPoiRenderedText(root) {
    if (!root || !root.querySelectorAll) return;

    syncRenderedDomStrictlyByCoords();

    root.querySelectorAll('#active-module-view .module-card').forEach((card) => {
      const strong = card.querySelector('strong.text-accent');
      if (!strong || strong.dataset.poiEnriched === '1') return;
      const text = strong.textContent || '';
      const match = text.match(/^(\[Tartufo[^\]]+\]|📩|📍|🚫|🛃|🍄|🏠|🛖|🏪|🏨|🏥)\s+(.+)$/);
      if (!match) return;
      const token = match[1];
      const note = match[2];

      const enriched = formatDisplayedPoiNote(note, token);
      strong.textContent = `${token} ${enriched}`;
      strong.dataset.poiEnriched = '1';
    });

    root.querySelectorAll('.leaflet-popup-content').forEach((popup) => {
      if (popup.dataset.poiEnriched === '1') return;
      const bold = popup.querySelector('b');
      if (!bold) return;
      const titleText = bold.textContent || '';
      const match = titleText.match(/^(\[Tartufo[^\]]+\]|📩|📍|🚫|🛃|🍄|🏠|🛖|🏪|🏨|🏥)\s+/);
      if (!match) return;
      const token = match[1];

      for (const node of Array.from(popup.childNodes)) {
        if (node.nodeType === Node.TEXT_NODE && node.nodeValue && node.nodeValue.startsWith('Nota: ')) {
          const note = node.nodeValue.slice(6);
          const enriched = formatDisplayedPoiNote(note, token);
          node.nodeValue = `Nota: ${enriched}`;
          break;
        }
      }
      popup.dataset.poiEnriched = '1';
    });
  }

  const ALL_TOKENS = [...Object.keys(SPECIES_META), ...Object.keys(LEGACY_ALIASES)];

  function replaceTokensInNode(node) {
    if (!node) return;

    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.nodeValue;
      if (!text || !text.includes('[Tartufo')) return;
      if (!ALL_TOKENS.some((t) => text.includes(t))) return;
      if (!node.parentElement) return;
      if (node.parentElement.closest('.truffle-visual-picker')) return;

      const tag = node.parentElement.tagName;
      if (tag === 'OPTION' || tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SCRIPT' || tag === 'STYLE') return;

      const isMapMarker = Boolean(node.parentElement.closest('.leaflet-marker-icon'));
      const size = isMapMarker ? 30 : 24;
      const span = document.createElement('span');
      span.className = 'truffle-custom-icon-wrap';

      let html = text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

      for (const token of ALL_TOKENS) {
        if (html.includes(token)) {
          html = html.replaceAll(token, buildTruffleSvg(token, size));
        }
      }

      span.innerHTML = html;
      node.parentNode.replaceChild(span, node);
      return;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      if (node.classList && (node.classList.contains('truffle-custom-icon-wrap') || node.classList.contains('truffle-visual-picker'))) return;
      const children = Array.from(node.childNodes);
      for (const child of children) {
        replaceTokensInNode(child);
      }
    }
  }

  function processTree(root) {
    if (root && root.id === 'app-dialog') {
      prefillSaveDialogNote(root);
    } else if (root && root.querySelector) {
      const dlg = root.querySelector('#app-dialog');
      if (dlg) prefillSaveDialogNote(dlg);
    }
    scanSelects(root);
    enrichPoiRenderedText(root);
    replaceTokensInNode(root);
  }

  function startObserver() {
    installStorageMonitor();
    if (typeof document === 'undefined' || !document.body) return;

    processTree(document.body);

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'attributes' && m.target && m.target.id === 'app-dialog') {
          if (m.target.hasAttribute('open') && !m.target.classList.contains('hidden')) {
            prefillSaveDialogNote(m.target);
          }
        }
        for (const added of m.addedNodes) {
          if (added.nodeType === Node.ELEMENT_NODE) {
            processTree(added);
          } else if (added.nodeType === Node.TEXT_NODE) {
            if (added.parentElement) enrichPoiRenderedText(added.parentElement);
            replaceTokensInNode(added);
          }
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'open']
    });
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    installStorageMonitor();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startObserver);
    } else {
      startObserver();
    }
  }
})();
