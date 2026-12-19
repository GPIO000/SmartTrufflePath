// =========================================================================
// [MODULO ESTERNO] Layout Pulito Mappa + Meteo & Destinazione in Pagina Dedicata
// =========================================================================
(function initMappaLayoutPulito() {
    const STYLE_ID = 'smarttruffle-mappa-layout-pulito-css';

    function iniettaStiliLayout() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            .leaflet-top.leaflet-left {
                max-width: calc(100vw - 74px) !important;
                margin-left: 18px !important;
                z-index: 900 !important;
            }
            .leaflet-bottom.leaflet-left {
                bottom: 84px !important;
                left: 10px !important;
                z-index: 900 !important;
            }
            .st-badge-destinazione-nascosto {
                display: none !important;
            }
            .st-meteo-pagina-dedicata {
                position: fixed !important;
                inset: 0 !important;
                width: 100vw !important;
                height: 100dvh !important;
                max-width: 100vw !important;
                max-height: 100dvh !important;
                margin: 0 !important;
                padding: 22px 18px 100px 18px !important;
                background: #111827 !important;
                color: #f3f4f6 !important;
                border: none !important;
                border-radius: 0 !important;
                z-index: 10000 !important;
                overflow-y: auto !important;
                font-size: 1.05rem !important;
                line-height: 1.6 !important;
                box-sizing: border-box !important;
            }
            .st-meteo-destinazione-integrato {
                margin-top: 22px;
                padding: 16px;
                background: #1f2937;
                border: 1px solid #374151;
                border-radius: 14px;
                color: #f3f4f6;
            }
            .st-btn-chiudi-meteo-dedicato {
                display: block;
                width: 100%;
                margin-top: 24px;
                padding: 15px;
                background: #22c55e;
                color: #ffffff;
                border: none;
                border-radius: 12px;
                font-size: 1.05rem;
                font-weight: 800;
                cursor: pointer;
                text-align: center;
                box-shadow: 0 4px 12px rgba(34, 197, 94, 0.35);
            }
        `;
        document.head.appendChild(style);
    }

    function gestisciElementiMeteo() {
        const allEls = Array.from(document.querySelectorAll('div, button, span'));
        let infoDestinazione = '';

        // 1. Intercetta il badge "Meteo destinazione" sulla mappa, ne legge i dati e lo nasconde dalla mappa
        for (const el of allEls) {
            if (el.closest('.st-meteo-pagina-dedicata')) continue;
            const txt = (el.textContent || '').trim();
            if (txt.includes('Meteo destinazione') && el.offsetHeight > 16 && el.offsetHeight < 70) {
                infoDestinazione = txt.replace(/Cache/gi, '').trim();
                el.classList.add('st-badge-destinazione-nascosto');
            }
        }

        // 2. Intercetta QUALSIASI riquadro dettaglio meteo aperto ("Meteo ×" o "Meteo posizione ×")
        for (const el of allEls) {
            if (el.tagName !== 'DIV' || el.classList.contains('st-meteo-pagina-dedicata')) continue;
            const txt = el.textContent || '';
            const hasMeteoHeader = txt.includes('Meteo ×') || txt.includes('Meteo posizione');
            const hasForecastDetails = txt.includes('Umidità') || txt.includes('cache locale') || txt.includes('km/h') || txt.includes('Gibbosa');

            if (hasMeteoHeader && hasForecastDetails && el.offsetHeight > 140 && el.offsetWidth > 180) {
                el.classList.add('st-meteo-pagina-dedicata');

                // Se c'è una destinazione attiva, mostra il blocco Meteo Destinazione nella pagina dedicata
                if (infoDestinazione && !el.querySelector('.st-meteo-destinazione-integrato')) {
                    const destBox = document.createElement('div');
                    destBox.className = 'st-meteo-destinazione-integrato';
                    destBox.innerHTML = `
                        <div style="font-size:1.1rem; font-weight:800; color:#eab308; margin-bottom:6px;">
                            🎯 Meteo Destinazione
                        </div>
                        <div style="font-size:1rem; color:#e5e7eb;">
                            ${infoDestinazione}
                        </div>
                    `;
                    el.appendChild(destBox);
                }

                // Aggiunge il pulsante grande per tornare alla mappa
                if (!el.querySelector('.st-btn-chiudi-meteo-dedicato')) {
                    const closeTrigger = Array.from(el.querySelectorAll('button, span, div')).find(
                        btn => btn !== el && (btn.textContent.trim() === '×' || btn.textContent.trim() === '✕' || btn.textContent.includes('×'))
                    );
                    const backBtn = document.createElement('button');
                    backBtn.type = 'button';
                    backBtn.className = 'st-btn-chiudi-meteo-dedicato';
                    backBtn.textContent = '✕ Torna alla Mappa';
                    backBtn.addEventListener('click', () => {
                        el.classList.remove('st-meteo-pagina-dedicata');
                        if (closeTrigger) closeTrigger.click();
                        else el.style.display = 'none';
                    });
                    el.appendChild(backBtn);
                }
            }
        }
    }

    iniettaStiliLayout();
    const observer = new MutationObserver(() => {
        iniettaStiliLayout();
        gestisciElementiMeteo();
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
})();
