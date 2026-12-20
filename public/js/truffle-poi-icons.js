/**
 * SmartTrufflePath - Icone vettoriali dedicate per tutte le 9 specie di tartufo (Legge 752/1985),
 * rilevamento garantito su Android di Comune e Provincia per ogni punto salvato sulla mappa
 * e sincronizzazione con lo stato in memoria di app.js.
 * Stile: Google Noto Color Emoji (100% Offline / SVG inline + Cache locale località)
 * Posizione nel repository: public/js/truffle-poi-icons.js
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

  const GEO_CACHE_KEY = 'smarttruffle_poi_geocache_v2';
  const PENDING_GEO_KEY = 'smarttruffle_poi_pending_geo_v2';
  const geoInFlight = new Set();

  // Ultime coordinate toccate sulla mappa o posizione GPS corrente
  let lastTouchedLatLng = null;

  function loadJsonStore(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJsonStore(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage quota errors
    }
  }

  function makeGeoKey(lat, lng) {
    return `${Number(lat).toFixed(4)},${Number(lng).toFixed(4)}`;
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

  // Legge eventuali dati già salvati in cache da app.js (che alimenta "GPS: Regione > Provincia > Comune")
  function lookupExistingAppGeoCache(lat, lng) {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || k === GEO_CACHE_KEY || k === PENDING_GEO_KEY || k === 'poi_list') continue;
        const raw = localStorage.getItem(k);
        if (!raw || raw.length > 50000) continue;
        if (raw.includes('Provincia') || raw.includes('Comune') || raw.includes('village') || raw.includes('town')) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            const entries = Array.isArray(parsed) ? parsed : Object.values(parsed);
            for (const item of entries) {
              if (!item || typeof item !== 'object') continue;
              const iLat = Number(item.lat ?? item.latitude);
              const iLng = Number(item.lng ?? item.lon ?? item.longitude);
              if (Number.isFinite(iLat) && Number.isFinite(iLng) &&
                  Math.abs(iLat - lat) < 0.003 && Math.abs(iLng - lng) < 0.003) {
                const c = item.comune || item.city || item.town || item.village || item.municipality || '';
                const p = item.provincia || item.province || item.county || '';
                const res = formatLocalityString(c, p);
                if (res) return res;
              }
            }
          }
        }
      }
    } catch {
      // ignore
    }
    return '';
  }

  // Stesso identico endpoint Nominatim già autorizzato su Android in pluscode-import-helper.js + BigDataCloud
  async function resolveComuneProvincia(lat, lng) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '';
    const key = makeGeoKey(lat, lng);
    const cache = loadJsonStore(GEO_CACHE_KEY, {});
    if (cache[key]) return cache[key];

    const fromAppCache = lookupExistingAppGeoCache(lat, lng);
    if (fromAppCache) {
      cache[key] = fromAppCache;
      saveJsonStore(GEO_CACHE_KEY, cache);
      return fromAppCache;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) return '';
    if (geoInFlight.has(key)) return '';

    geoInFlight.add(key);
    try {
      let formatted = '';

      // 1. Stesso dominio OpenStreetMap Nominatim già funzionante su Android in pluscode-import-helper.js
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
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

      // 2. Fallback BigDataCloud
      if (!formatted) {
        try {
          const controller2 = new AbortController();
          const timer2 = setTimeout(() => controller2.abort(), 5000);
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
        const latestCache = loadJsonStore(GEO_CACHE_KEY, {});
        latestCache[key] = formatted;
        saveJsonStore(GEO_CACHE_KEY, latestCache);
      }
      return formatted;
    } finally {
      geoInFlight.delete(key);
    }
  }

  function appendLocalityToNote(note, locality) {
    const cleanNote = String(note || '').trim();
    const cleanLoc = String(locality || '').trim();
    if (!cleanLoc) return cleanNote;
    const comuneOnly = cleanLoc.split(',')[0].trim();
    if (comuneOnly && cleanNote.toLowerCase().includes(comuneOnly.toLowerCase())) {
      return cleanNote;
    }
    if (!cleanNote || cleanNote === 'Punto di interesse') {
      return cleanLoc;
    }
    return `${cleanNote} — ${cleanLoc}`;
  }

  // Aggancia Leaflet per intercettare sempre le esatte coordinate toccate sulla mappa
  function hookLeafletMapClicks() {
    if (!window.L || !window.L.Map || window.L.Map._truffleClickHooked) return false;
    window.L.Map._truffleClickHooked = true;
    window.L.Map.addInitHook(function () {
      const recordLatLng = (e) => {
        if (e && e.latlng && Number.isFinite(e.latlng.lat) && Number.isFinite(e.latlng.lng)) {
          lastTouchedLatLng = { lat: Number(e.latlng.lat), lng: Number(e.latlng.lng), ts: Date.now() };
          // Avvia subito in anticipo il reverse geocoding mentre si apre la finestra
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
    // 1. Se l'utente ha appena toccato sulla mappa negli ultimi 15 secondi, usa quelle coordinate esatte
    if (lastTouchedLatLng && (Date.now() - lastTouchedLatLng.ts) < 15000) {
      return { lat: lastTouchedLatLng.lat, lng: lastTouchedLatLng.lng, fromMapTouch: true };
    }
    // 2. Altrimenti usa l'ultima posizione GPS salvata in localStorage
    const savedLat = parseFloat(localStorage.getItem('last_lat') || localStorage.getItem('user_lat'));
    const savedLng = parseFloat(localStorage.getItem('last_lng') || localStorage.getItem('user_lng'));
    if (Number.isFinite(savedLat) && Number.isFinite(savedLng)) {
      return { lat: savedLat, lng: savedLng, fromMapTouch: false };
    }
    return null;
  }

  // Pre-compila direttamente il campo #app-dialog-input quando si apre la finestra di salvataggio POI
  function prefillSaveDialogNote(dialogEl) {
    if (!dialogEl || dialogEl.dataset.trufflePrefilled === '1') return;
    const msgEl = document.getElementById('app-dialog-message');
    const inputEl = document.getElementById('app-dialog-input');
    const selectEl = document.getElementById('app-dialog-select');
    if (!msgEl || !inputEl || !selectEl) return;

    const msgText = msgEl.textContent || '';
    if (!/marker/i.test(msgText)) return;

    dialogEl.dataset.trufflePrefilled = '1';

    const target = getBestTargetCoords();

    // Se è un punto GPS (non tocco su mappa), possiamo leggere subito anche il banner in alto
    if (!target || !target.fromMapTouch) {
      const topBar = document.body.innerText || '';
      const bannerMatch = topBar.match(/GPS:\s*[^>\n]+\s*>\s*([^>\n]+)\s*>\s*([^\n]+)/i);
      if (bannerMatch) {
        const prov = bannerMatch[1].trim();
        const com = bannerMatch[2].trim();
        const fromBanner = formatLocalityString(com, prov);
        if (fromBanner && (!inputEl.value.trim() || inputEl.value.trim() === 'Punto di interesse')) {
          inputEl.value = fromBanner;
        }
      }
    }

    if (target) {
      resolveComuneProvincia(target.lat, target.lng).then((loc) => {
        if (!loc) return;
        const cur = inputEl.value.trim();
        if (!cur || cur === 'Punto di interesse') {
          inputEl.value = loc;
        }
      });
    }
  }

  // Coda persistente per aggiornare anche i punti salvati se la rete risponde dopo il clic su "Salva"
  function enqueuePendingGeo(poi) {
    if (!poi || !poi.id) return;
    const queue = loadJsonStore(PENDING_GEO_KEY, []);
    if (!Array.isArray(queue)) return;
    if (!queue.some((q) => q.id === poi.id)) {
      queue.push({ id: poi.id, lat: Number(poi.lat), lng: Number(poi.lng), ts: Date.now() });
      saveJsonStore(PENDING_GEO_KEY, queue.slice(-25));
    }
  }

  function applyPendingGeoEverywhere() {
    const queue = loadJsonStore(PENDING_GEO_KEY, []);
    if (!Array.isArray(queue) || queue.length === 0) return;

    queue.forEach((item) => {
      if (!item || !Number.isFinite(item.lat) || !Number.isFinite(item.lng)) return;
      resolveComuneProvincia(item.lat, item.lng).then((loc) => {
        if (!loc) return;

        // 1. Aggiorna localStorage('poi_list')
        try {
          const raw = localStorage.getItem('poi_list');
          const list = raw ? JSON.parse(raw) : [];
          if (Array.isArray(list)) {
            let changed = false;
            list.forEach((p) => {
              if (p && (p.id === item.id || (Math.abs(Number(p.lat) - item.lat) < 0.0002 && Math.abs(Number(p.lng) - item.lng) < 0.0002))) {
                const nextNote = appendLocalityToNote(p.note, loc);
                if (nextNote !== p.note) {
                  p.note = nextNote;
                  changed = true;
                }
              }
            });
            if (changed) {
              localStorage.setItem('poi_list', JSON.stringify(list));
            }
          }
        } catch {
          // ignore
        }

        // 2. Aggiorna IndexedDB se presente
        try {
          if (typeof indexedDB !== 'undefined' && typeof indexedDB.databases === 'function') {
            indexedDB.databases().then((dbs) => {
              (dbs || []).forEach((dbInfo) => {
                if (!dbInfo.name) return;
                const req = indexedDB.open(dbInfo.name);
                req.onsuccess = () => {
                  const db = req.result;
                  Array.from(db.objectStoreNames || []).forEach((storeName) => {
                    try {
                      const tx = db.transaction(storeName, 'readwrite');
                      const store = tx.objectStore(storeName);
                      const getAllReq = store.getAll();
                      getAllReq.onsuccess = () => {
                        (getAllReq.result || []).forEach((row) => {
                          if (row && (row.id === item.id || (Math.abs(Number(row.lat) - item.lat) < 0.0002 && Math.abs(Number(row.lng) - item.lng) < 0.0002))) {
                            const nextNote = appendLocalityToNote(row.note, loc);
                            if (nextNote !== row.note) {
                              row.note = nextNote;
                              store.put(row);
                            }
                          }
                        });
                      };
                    } catch {
                      // ignore
                    }
                  });
                };
              });
            }).catch(() => {});
          }
        } catch {
          // ignore
        }

        // 3. Aggiorna subito popup, bussola ed elenco nel DOM
        syncRenderedDomWithPoiList();
      });
    });
  }

  function syncRenderedDomWithPoiList() {
    let list = [];
    try {
      const raw = localStorage.getItem('poi_list');
      list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) list = [];
    } catch {
      list = [];
    }
    if (!list.length) return;

    const lastGeneric = [...list].reverse().find((p) => p && p.type !== 'auto' && p.type !== 'sos' && p.note && p.note !== 'Punto di interesse');

    // Popup Leaflet
    document.querySelectorAll('.leaflet-popup-content').forEach((popup) => {
      const small = popup.querySelector('small');
      const dateStr = small ? small.textContent.trim() : '';
      const matched = dateStr ? list.find((p) => p && p.date === dateStr) : lastGeneric;
      if (!matched || !matched.note || matched.note === 'Punto di interesse') return;

      for (const node of Array.from(popup.childNodes)) {
        if (node.nodeType === Node.TEXT_NODE && node.nodeValue && node.nodeValue.startsWith('Nota: ')) {
          const cur = node.nodeValue.slice(6).trim();
          if (cur === 'Punto di interesse' || cur.startsWith('Punto di interesse —')) {
            const suffix = cur.includes('—') ? cur.slice(cur.indexOf('—')) : '';
            node.nodeValue = suffix && !matched.note.includes('—')
              ? `Nota: ${matched.note} ${suffix}`
              : `Nota: ${matched.note}`;
          }
        }
      }
    });

    // Bussola in alto (#compass-box)
    const compass = document.getElementById('compass-box');
    if (compass && lastGeneric) {
      for (const node of Array.from(compass.childNodes)) {
        if (node.nodeType === Node.TEXT_NODE && node.nodeValue && node.nodeValue.includes('Punto di interesse:')) {
          node.nodeValue = node.nodeValue.replace('Punto di interesse:', `${lastGeneric.note}:`);
        }
      }
    }

    // Card Elenco Punti
    document.querySelectorAll('#active-module-view .module-card').forEach((card) => {
      const strong = card.querySelector('strong.text-accent');
      if (!strong) return;
      const pCoords = Array.from(card.querySelectorAll('p')).find((p) => (p.textContent || '').includes('Lat:'));
      const mCoords = pCoords ? pCoords.textContent.match(/Lat:\s*(-?\d+\.\d+),\s*Lng:\s*(-?\d+\.\d+)/) : null;
      if (!mCoords) return;
      const cLat = parseFloat(mCoords[1]);
      const cLng = parseFloat(mCoords[2]);
      const matched = list.find((p) => p && Math.abs(Number(p.lat) - cLat) < 0.0005 && Math.abs(Number(p.lng) - cLng) < 0.0005);
      if (!matched || !matched.note || matched.note === 'Punto di interesse') return;

      for (const node of Array.from(strong.childNodes)) {
        if (node.nodeType === Node.TEXT_NODE && node.nodeValue && node.nodeValue.includes('Punto di interesse')) {
          node.nodeValue = node.nodeValue.replace('Punto di interesse', matched.note);
        }
      }
    });
  }

  // Intercetta la scrittura su localStorage('poi_list') per applicare la cache istantanea o accodare il lookup
  function installStorageMonitor() {
    if (typeof localStorage === 'undefined' || localStorage.__truffleGeoMonitorV2) return;
    localStorage.__truffleGeoMonitorV2 = true;
    const origSetItem = localStorage.setItem.bind(localStorage);

    localStorage.setItem = function (key, value) {
      origSetItem(key, value);
      if (key !== 'poi_list') return;

      try {
        const list = JSON.parse(value);
        if (!Array.isArray(list)) return;
        const cache = loadJsonStore(GEO_CACHE_KEY, {});
        let modified = false;

        list.forEach((p) => {
          if (!p || p.type === 'auto' || p.type === 'sos') return;
          if (!Number.isFinite(Number(p.lat)) || !Number.isFinite(Number(p.lng))) return;
          const gKey = makeGeoKey(p.lat, p.lng);
          if (cache[gKey]) {
            const nextNote = appendLocalityToNote(p.note, cache[gKey]);
            if (nextNote !== p.note) {
              p.note = nextNote;
              modified = true;
            }
          } else if (!p.note || p.note === 'Punto di interesse') {
            enqueuePendingGeo(p);
          }
        });

        if (modified) {
          origSetItem('poi_list', JSON.stringify(list));
        }
        setTimeout(() => {
          applyPendingGeoEverywhere();
          syncRenderedDomWithPoiList();
        }, 50);
      } catch {
        // ignore
      }
    };

    // Controlla anche eventuali punti esistenti con "Punto di interesse" all'avvio
    try {
      const existing = JSON.parse(localStorage.getItem('poi_list') || '[]');
      if (Array.isArray(existing)) {
        existing.forEach((p) => {
          if (p && p.type !== 'auto' && p.type !== 'sos' && (!p.note || p.note === 'Punto di interesse')) {
            enqueuePendingGeo(p);
          }
        });
        applyPendingGeoEverywhere();
      }
    } catch {
      // ignore
    }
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

    syncRenderedDomWithPoiList();

    // 1. Card nell'Elenco Punti: <strong class="text-accent">[Token] Nota</strong>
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

    // 2. Popup sulla mappa Leaflet: <b>[Token] Titolo</b><br>Nota: ...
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
      if (node.classList && node.classList.contains('truffle-custom-icon-wrap')) return;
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
          if (!m.target.classList.contains('hidden')) {
            m.target.dataset.trufflePrefilled = '0';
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
      attributeFilter: ['class', 'style']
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
