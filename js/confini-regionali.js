// =========================================================================
// [MODULO ESTERNO] Confini Regionali Offline con Interruttore sulla Mappa
// =========================================================================
(function initConfiniRegionaliModule() {
    const STORAGE_KEY = 'smarttruffle_show_regional_borders';
    const GEOJSON_PATH = 'data/limits_IT_regions.geojson.txt';

    let bordersLayer = null;
    let isEnabled = localStorage.getItem(STORAGE_KEY) !== 'false'; // Attivo di default

    function trovaIstanzaMappaLeaflet() {
        if (window.map && typeof window.map.addLayer === 'function') return window.map;
        const mapEl = document.getElementById('map');
        if (mapEl && mapEl._leaflet_id && window.L) {
            for (const key of Object.keys(window)) {
                if (window[key] && typeof window[key].addLayer === 'function' && typeof window[key].getCenter === 'function') {
                    return window[key];
                }
            }
        }
        return null;
    }

    async function caricaLayerConfini() {
        if (bordersLayer) return bordersLayer;
        const response = await fetch(GEOJSON_PATH);
        if (!response.ok) throw new Error('File confini regionali non trovato');
        const geojsonData = await response.json();

        bordersLayer = window.L.geoJSON(geojsonData, {
            interactive: false, // Non blocca i click sui punti GPS/tartufaie
            style: {
                color: '#ef4444',      // Linea rossa ben visibile su Street e Topo
                weight: 2.5,
                opacity: 0.9,
                dashArray: '7, 5',     // Linea tratteggiata
                fillOpacity: 0         // Interno 100% trasparente
            }
        });
        return bordersLayer;
    }

    function aggiornaStileBottone(btn) {
        if (!btn) return;
        btn.innerHTML = isEnabled ? '🗺️ Confini: ON' : '🗺️ Confini: OFF';
        btn.style.background = isEnabled ? '#14532d' : '#1f2937';
        btn.style.color = isEnabled ? '#4ade80' : '#d1d5db';
        btn.style.border = isEnabled ? '1px solid #22c55e' : '1px solid #4b5563';
    }

    async function applicaStatoConfini(mapInstance, btn) {
        try {
            const layer = await caricaLayerConfini();
            if (isEnabled) {
                if (!mapInstance.hasLayer(layer)) layer.addTo(mapInstance);
            } else if (mapInstance.hasLayer(layer)) {
                mapInstance.removeLayer(layer);
            }
            aggiornaStileBottone(btn);
        } catch (err) {
            console.warn('Confini regionali non caricati:', err);
        }
    }

    function aggiungiInterruttoreMappa(mapInstance) {
        if (document.getElementById('btn-toggle-confini-regionali')) return;

        const ToggleControl = window.L.Control.extend({
            options: { position: 'topright' },
            onAdd: function () {
                const btn = window.L.DomUtil.create('button', 'leaflet-bar');
                btn.id = 'btn-toggle-confini-regionali';
                btn.type = 'button';
                btn.style.padding = '6px 10px';
                btn.style.fontSize = '0.78rem';
                btn.style.fontWeight = 'bold';
                btn.style.borderRadius = '8px';
                btn.style.cursor = 'pointer';
                btn.style.boxShadow = '0 2px 6px rgba(0,0,0,0.4)';
                btn.style.marginTop = '8px';

                aggiornaStileBottone(btn);

                window.L.DomEvent.disableClickPropagation(btn);
                btn.addEventListener('click', async () => {
                    isEnabled = !isEnabled;
                    localStorage.setItem(STORAGE_KEY, String(isEnabled));
                    await applicaStatoConfini(mapInstance, btn);
                });

                applicaStatoConfini(mapInstance, btn);
                return btn;
            }
        });

        mapInstance.addControl(new ToggleControl());
    }

    const waitInterval = setInterval(() => {
        const mapInstance = trovaIstanzaMappaLeaflet();
        if (mapInstance && window.L) {
            clearInterval(waitInterval);
            aggiungiInterruttoreMappa(mapInstance);
        }
    }, 600);
})();
