// =========================================================================
// [MODULO ESTERNO] Parchi Nazionali e Regionali (EUAP) Offline
// =========================================================================
(function initParchiNazionaliModule() {
    const STORAGE_KEY = 'smarttruffle_show_national_parks';
    const GEOJSON_PATH = './parchi.geojson';

    let parksLayer = null;
    let isEnabled = localStorage.getItem(STORAGE_KEY) !== 'false';

    function getStileParco(feature) {
        const tipo = (feature?.properties?.tipo || '').toUpperCase();
        const isNazionale = tipo === 'PNZ';
        return {
            color: isNazionale ? '#15803d' : '#16a34a',
            weight: isNazionale ? 2.5 : 1.8,
            opacity: 0.9,
            dashArray: isNazionale ? null : '5, 5',
            fillColor: isNazionale ? '#22c55e' : '#4ade80',
            fillOpacity: isNazionale ? 0.22 : 0.14
        };
    }

    async function caricaLayerParchi() {
        if (parksLayer) return parksLayer;
        const response = await fetch(GEOJSON_PATH);
        if (!response.ok) throw new Error('File parchi non trovato: ' + response.status);
        const geojsonData = await response.json();

        parksLayer = window.L.geoJSON(geojsonData, {
            style: getStileParco,
            onEachFeature: (feature, layer) => {
                const props = feature.properties || {};
                const nome = props.nome_gazze || 'Area Protetta';
                const tipoCode = (props.tipo || '').toUpperCase();
                const etichettaTipo = tipoCode === 'PNZ' ? 'Parco Nazionale' : (tipoCode === 'PNR' ? 'Parco Regionale' : tipoCode);
                layer.bindPopup(`<strong>🌲 ${nome}</strong><br><small>${etichettaTipo}</small>`);
            }
        });
        return parksLayer;
    }

    function aggiornaStileBottone(btn) {
        if (!btn) return;
        btn.textContent = isEnabled ? '🌲 Parchi: ON' : '🌲 Parchi: OFF';
        btn.style.background = isEnabled ? '#14532d' : '#1f2937';
        btn.style.color = isEnabled ? '#4ade80' : '#d1d5db';
        btn.style.border = isEnabled ? '1px solid #22c55e' : '1px solid #4b5563';
    }

    async function applicaStatoParchi(mapInstance, btn) {
        try {
            const layer = await caricaLayerParchi();
            if (isEnabled) {
                if (!mapInstance.hasLayer(layer)) layer.addTo(mapInstance);
            } else if (mapInstance.hasLayer(layer)) {
                mapInstance.removeLayer(layer);
            }
            aggiornaStileBottone(btn);
        } catch (err) {
            console.warn('Parchi nazionali non caricati:', err);
            if (btn) btn.textContent = '⚠️ Parchi N/D';
        }
    }

    function collegaAMappa(mapInstance) {
        if (!mapInstance || mapInstance._parchiNazionaliCollegati) return;
        mapInstance._parchiNazionaliCollegati = true;

        const ToggleControl = window.L.Control.extend({
            options: { position: 'bottomleft' },
            onAdd: function () {
                const btn = window.L.DomUtil.create('button', 'leaflet-bar');
                btn.id = 'btn-toggle-parchi-nazionali';
                btn.type = 'button';
                btn.style.padding = '6px 10px';
                btn.style.fontSize = '0.78rem';
                btn.style.fontWeight = 'bold';
                btn.style.borderRadius = '8px';
                btn.style.cursor = 'pointer';
                btn.style.boxShadow = '0 2px 6px rgba(0,0,0,0.45)';
                btn.style.marginBottom = '8px';

                aggiornaStileBottone(btn);

                window.L.DomEvent.disableClickPropagation(btn);
                btn.addEventListener('click', async () => {
                    isEnabled = !isEnabled;
                    localStorage.setItem(STORAGE_KEY, String(isEnabled));
                    await applicaStatoParchi(mapInstance, btn);
                });

                applicaStatoParchi(mapInstance, btn);
                return btn;
            }
        });

        mapInstance.addControl(new ToggleControl());
    }

    function registraHookLeaflet() {
        if (!window.L || !window.L.Map || window.L.Map._parchiHookRegistrato) return false;
        window.L.Map._parchiHookRegistrato = true;
        window.L.Map.addInitHook(function () {
            collegaAMappa(this);
        });
        return true;
    }

    if (!registraHookLeaflet()) {
        const timer = setInterval(() => {
            if (registraHookLeaflet()) clearInterval(timer);
        }, 100);
    }
})();
