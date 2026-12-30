/**
 * SmartTrufflePath - Mappa Geologica Nativa ISPRA & Abbinamento Specie
 * Consultabile direttamente dalla card di "Previsione Uscita Tartufi"
 */
(function () {
  'use strict';

  const ISPRA_WMS_100K = 'https://sinacloud.isprambiente.it/arcgisgeo/services/geo/SGI_ISPRA_geologia100K/MapServer/WMSServer';
  const PROXY_SELECT_ID = 'st-truffle-forecast-location-proxy';
  const NATIVE_SELECT_ID = 'truffle-forecast-location';

  const GENERIC_COORDS = {
    'matese': { lat: 41.445, lon: 14.375, zoom: 12 },
    'taburno': { lat: 41.125, lon: 14.615, zoom: 12 },
    'camposauro': { lat: 41.155, lon: 14.605, zoom: 12 },
    'trebulani': { lat: 41.235, lon: 14.235, zoom: 12 },
    'roccamonfina': { lat: 41.295, lon: 13.985, zoom: 12 },
    'partenio': { lat: 40.945, lon: 14.705, zoom: 12 },
    'picentini': { lat: 40.785, lon: 15.055, zoom: 12 },
    'terminio': { lat: 40.845, lon: 14.935, zoom: 12 },
    'cervialto': { lat: 40.785, lon: 15.125, zoom: 12 },
    'cilento': { lat: 40.285, lon: 15.325, zoom: 11 },
    'alburni': { lat: 40.535, lon: 15.335, zoom: 12 },
    'sannita': { lat: 41.355, lon: 14.685, zoom: 11 },
    'irpinia': { lat: 40.915, lon: 15.085, zoom: 11 },
    'alta irpinia': { lat: 40.885, lon: 15.225, zoom: 11 },
    'bagnoli': { lat: 40.835, lon: 15.075, zoom: 12 },
    'molise': { lat: 41.585, lon: 14.485, zoom: 11 },
    'mainarde': { lat: 41.615, lon: 14.035, zoom: 12 },
    'abruzzo': { lat: 42.155, lon: 13.855, zoom: 11 },
    'norcia': { lat: 42.795, lon: 13.095, zoom: 12 },
    'alba': { lat: 44.695, lon: 8.035, zoom: 12 },
    'langhe': { lat: 44.615, lon: 8.015, zoom: 11 },
    'acqualagna': { lat: 43.615, lon: 12.675, zoom: 12 }
  };

  const GEO_LEGEND = [
    {
      color: '#60a5fa',
      title: 'Azzurro / Blu — Calcari e Dolomie (roccia carbonatica)',
      desc: 'Terreni calcarei chiari, drenanti e pietrosi (pH 7.4–8.5).',
      speciesList: ['Nero Pregiato', 'Scorzone Estivo', 'Uncinato', 'Nero Brumale'],
      speciesKeys: ['melanosporum', 'nero pregiato', 'aestivum', 'scorzone', 'uncinatum', 'uncinato', 'brumale']
    },
    {
      color: '#fbbf24',
      title: 'Giallo / Ocra — Depositi Alluvionali, Sabbie e Terrazzi Fluviali',
      desc: 'Suoli soffici, sabbiosi o franco-limosi di fondovalle e sponde.',
      speciesList: ['Bianco Pregiato', 'Nero Liscio', 'Bianchetto / Marzuolo'],
      speciesKeys: ['magnatum', 'bianco pregiato', 'macrosporum', 'nero liscio', 'borchii', 'albidum', 'bianchetto', 'marzuolo']
    },
    {
      color: '#34d399',
      title: 'Verde / Oliva — Marne, Flysch e Calcari Marnosi',
      desc: 'Suoli calcareo-argillosi freschi, porosi e fertili.',
      speciesList: ['Bianco Pregiato', 'Uncinato', 'Nero Brumale', 'Brumale Moscato'],
      speciesKeys: ['magnatum', 'bianco pregiato', 'uncinatum', 'uncinato', 'brumale', 'moschatum', 'moscato']
    },
    {
      color: '#f87171',
      title: 'Rosa / Rosso / Viola — Piroclastiti e Rocce Vulcaniche su Calcare',
      desc: 'Suoli scuri, andosolici, soffici e ricchi di humus (tipici dell’Appennino campano).',
      speciesList: ['Nero Ordinario / Bagnolese', 'Uncinato', 'Nero Brumale'],
      speciesKeys: ['mesentericum', 'bagnol', 'nero ordinario', 'uncinatum', 'uncinato', 'brumale']
    }
  ];

  const SVG_MAP_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>';

  let activeMap = null;
  let btnTimer = null;

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) ?? fallback) : fallback;
    } catch {
      return fallback;
    }
  }

  function resolveTargetCoords() {
    const activeSel = document.getElementById(PROXY_SELECT_ID) || document.getElementById(NATIVE_SELECT_ID);
    const val = activeSel ? activeSel.value : 'current_gps';
    const label = (activeSel?.selectedOptions?.[0]?.textContent || '').trim();
    const pois = readJSON('poi_list', []);

    if (val && val.startsWith('poi_')) {
      const idx = parseInt(val.split('_')[1], 10);
      const p = pois[idx];
      if (p && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lon || p.lng))) {
        return {
          lat: Number(p.lat),
          lon: Number(p.lon ?? p.lng),
          zoom: 14,
          title: p.name || label || 'Postazione Tartufaia'
        };
      }
    }

    const low = label.toLowerCase();
    for (const [k, coords] of Object.entries(GENERIC_COORDS)) {
      if (low.includes(k)) {
        return {
          lat: coords.lat,
          lon: coords.lon,
          zoom: coords.zoom,
          title: label.split('·')[0].trim()
        };
      }
    }

    const lastGps = readJSON('smarttruffle_last_gps', null);
    if (lastGps && Number.isFinite(Number(lastGps.lat)) && Number.isFinite(Number(lastGps.lon))) {
      return {
        lat: Number(lastGps.lat),
        lon: Number(lastGps.lon),
        zoom: 13,
        title: label || 'Posizione GPS corrente'
      };
    }

    return { lat: 41.125, lon: 14.615, zoom: 11, title: label || 'Area di ricerca' };
  }
  function closeGeologyModal() {
    if (activeMap) {
      try {
        activeMap.remove();
      } catch {
        // ignore cleanup error
      }
      activeMap = null;
    }
    const existing = document.getElementById('st-geology-modal-overlay');
    if (existing) existing.remove();
  }

  function openGeologyModal() {
    closeGeologyModal();

    const target = resolveTargetCoords();
    const speciesSel = document.getElementById('truffle-forecast-species');
    const spLabel = (speciesSel?.selectedOptions?.[0]?.textContent || '').trim() || 'Specie selezionata';

    const overlay = document.createElement('div');
    overlay.id = 'st-geology-modal-overlay';
    overlay.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:9999',
      'background:rgba(5,12,8,0.88)',
      'display:flex',
      'flex-direction:column',
      'padding:12px',
      'overflow-y:auto'
    ].join(';');

    const spLow = spLabel.toLowerCase();
    const legendHtml = GEO_LEGEND.map((item) => {
      const isMatch = item.speciesKeys.some((k) => spLow.includes(k));
      const badges = item.speciesList.map((spName) => {
        const activeBadge = spLow.includes(spName.toLowerCase().split('/')[0].trim());
        return `<span style="display:inline-block;padding:2px 7px;border-radius:999px;font-size:0.75rem;font-weight:700;margin:2px 4px 0 0;${
          activeBadge
            ? 'background:rgba(230,184,58,0.28);border:1px solid #e6b83a;color:#fde047;'
            : 'background:rgba(255,255,255,0.08);border:1px solid rgba(148,163,184,0.3);color:#e2e8f0;'
        }">${activeBadge ? '★ ' : ''}${spName}</span>`;
      }).join('');

      return `
        <div style="display:flex;align-items:flex-start;gap:8px;margin-bottom:8px;padding:7px 8px;border-radius:8px;font-size:0.82rem;line-height:1.38;${
          isMatch
            ? 'background:rgba(212,175,55,0.12);border:1px solid rgba(212,175,55,0.45);'
            : 'background:rgba(255,255,255,0.02);border:1px solid transparent;'
        }">
          <span style="width:14px;height:14px;border-radius:4px;background:${item.color};flex-shrink:0;margin-top:2px;border:1px solid rgba(255,255,255,0.4);"></span>
          <div style="flex:1;">
            <div style="font-weight:700;color:#f8fafc;">${item.title}</div>
            <div style="color:#cbd5e1;margin-bottom:4px;">${item.desc}</div>
            <div><span style="font-size:0.74rem;color:#94a3b8;margin-right:4px;">Specie adatte:</span>${badges}</div>
          </div>
        </div>
      `;
    }).join('');
    
    overlay.innerHTML = `
      <div style="background:#0f1f16;border:1px solid rgba(212,175,55,0.45);border-radius:14px;padding:12px;max-width:680px;width:100%;margin:auto;color:#f1f5f9;box-shadow:0 12px 32px rgba(0,0,0,0.6);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
          <div>
            <div style="font-weight:700;font-size:0.98rem;color:#e6b83a;">🗺️ Carta Geologica ISPRA · ${target.title}</div>
            <div style="font-size:0.78rem;color:#94a3b8;">Specie attiva: <strong style="color:#f8fafc;">${spLabel}</strong> · Coord: ${target.lat.toFixed(4)}, ${target.lon.toFixed(4)}</div>
          </div>
          <button type="button" id="st-geology-modal-close" style="background:rgba(239,68,68,0.2);border:1px solid rgba(239,68,68,0.5);color:#fca5a5;border-radius:8px;padding:6px 11px;font-weight:700;cursor:pointer;">✕ Chiudi</button>
        </div>

        <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;font-size:0.8rem;background:rgba(255,255,255,0.04);padding:6px 10px;border-radius:8px;">
          <label for="st-geology-opacity" style="white-space:nowrap;font-weight:600;color:#e2e8f0;">Trasparenza Geologia:</label>
          <input id="st-geology-opacity" type="range" min="0.2" max="1" step="0.05" value="0.72" style="flex:1;accent-color:#e6b83a;" />
          <span id="st-geology-opacity-val" style="min-width:34px;text-align:right;color:#e6b83a;font-weight:700;">72%</span>
        </div>

        <div id="st-geology-leaflet-box" style="width:100%;height:300px;border-radius:10px;overflow:hidden;border:1px solid rgba(212,175,55,0.3);background:#13261b;"></div>

        <div style="margin-top:10px;padding:10px;border-radius:10px;background:rgba(15,23,42,0.55);border:1px solid rgba(148,163,184,0.2);">
          <div style="font-weight:700;font-size:0.85rem;color:#e6b83a;margin-bottom:6px;">Guida rapida ai terreni sulla Carta Geologica:</div>
          ${legendHtml}
          <div style="font-size:0.75rem;color:#94a3b8;margin-top:4px;">Fonte cartografica: Servizio Geologico d’Italia – ISPRA (Carta Geologica 1:100.000). Richiede connessione dati attiva.</div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    document.getElementById('st-geology-modal-close')?.addEventListener('click', closeGeologyModal);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeGeologyModal();
    });

    if (window.L) {
      const mapEl = document.getElementById('st-geology-leaflet-box');
      activeMap = window.L.map(mapEl, { zoomControl: true }).setView([target.lat, target.lon], target.zoom);

      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; OpenStreetMap'
      }).addTo(activeMap);

      const ispraLayer = window.L.tileLayer.wms(ISPRA_WMS_100K, {
        layers: '0',
        format: 'image/png',
        transparent: true,
        opacity: 0.72,
        attribution: 'ISPRA Servizio Geologico d’Italia'
      }).addTo(activeMap);

      window.L.circleMarker([target.lat, target.lon], {
        radius: 8,
        color: '#e6b83a',
        weight: 2.5,
        fillColor: '#16a34a',
        fillOpacity: 0.85
      }).addTo(activeMap).bindPopup(`<strong>${target.title}</strong><br>${spLabel}`).openPopup();

      const slider = document.getElementById('st-geology-opacity');
      const valLabel = document.getElementById('st-geology-opacity-val');
      slider?.addEventListener('input', () => {
        const op = parseFloat(slider.value);
        ispraLayer.setOpacity(op);
        if (valLabel) valLabel.textContent = `${Math.round(op * 100)}%`;
      });

      setTimeout(() => {
        if (activeMap) activeMap.invalidateSize();
      }, 150);
    }
  }

  function injectGeologyButton() {
    const speciesSel = document.getElementById('truffle-forecast-species');
    if (!speciesSel) return;

    const root = document.getElementById('active-module-view') || document.body;
    const cards = Array.from(root.querySelectorAll('.module-card'));
    if (!cards.length) return;

    const targetCard =
      cards.find((c) => (c.querySelector('h3')?.textContent || '').includes('Parametri previsione')) || cards[0];
    if (!targetCard) return;

    if (targetCard.querySelector('#st-forecast-open-geology-btn')) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'st-forecast-open-geology-btn';
    btn.style.cssText = [
      'margin-top:9px',
      'width:100%',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'gap:8px',
      'padding:10px 12px',
      'border-radius:10px',
      'background:linear-gradient(135deg, rgba(22,101,52,0.55), rgba(20,83,45,0.75))',
      'border:1px solid rgba(212,175,55,0.45)',
      'color:#f8fafc',
      'font-weight:700',
      'font-size:0.86rem',
      'cursor:pointer'
    ].join(';');
    btn.innerHTML = `${SVG_MAP_ICON}<span>Consulta Carta Geologica & Terreni qui</span>`;
    btn.addEventListener('click', openGeologyModal);

    const soilBox = targetCard.querySelector('#st-forecast-soil-guide-box');
    if (soilBox && soilBox.parentNode === targetCard) {
      soilBox.insertAdjacentElement('afterend', btn);
    } else {
      targetCard.appendChild(btn);
    }
  }

  function scheduleBtn() {
    if (btnTimer) clearTimeout(btnTimer);
    btnTimer = setTimeout(injectGeologyButton, 180);
  }

  function init() {
    scheduleBtn();
    setInterval(injectGeologyButton, 1000);
    document.addEventListener('change', scheduleBtn, true);
    const obs = new MutationObserver(scheduleBtn);
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
