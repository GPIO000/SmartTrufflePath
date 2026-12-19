// =========================================================================
// [MODULO ESTERNO] Mappa Pulita + Pagina Meteo 2 Colonne (Dati Nativi App)
// =========================================================================
(function initMappaLayoutPulitoNativo() {
    const STYLE_ID = 'smarttruffle-mappa-2col-nativo-css';
    let paginaAperta = false;

    function iniettaStili() {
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
            .st-nascondi-su-mappa {
                display: none !important;
            }
            #st-meteo-pagina-dedicata {
                position: fixed;
                inset: 0;
                width: 100vw;
                height: 100dvh;
                background: #111827;
                color: #f3f4f6;
                z-index: 10005;
                overflow-y: auto;
                padding: 18px 10px 95px 10px;
                box-sizing: border-box;
                font-family: sans-serif;
            }
            .st-meteo-2col-wrapper {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 8px;
                align-items: start;
            }
            .st-meteo-col-box {
                background: #1b291e;
                border: 1px solid #2f4534;
                border-radius: 14px;
                padding: 12px 9px;
                font-size: 0.86rem;
                line-height: 1.45;
                overflow-wrap: break-word;
            }
            .st-meteo-col-header {
                font-size: 0.95rem;
                font-weight: 800;
                color: #eab308;
                margin-bottom: 8px;
                padding-bottom: 6px;
                border-bottom: 1px solid #2f4534;
                text-align: center;
            }
            .st-btn-chiudi-meteo {
                display: block;
                width: 100%;
                margin-top: 18px;
                padding: 14px;
                background: #22c55e;
                color: #ffffff;
                border: none;
                border-radius: 12px;
                font-size: 1.05rem;
                font-weight: 800;
                cursor: pointer;
                box-shadow: 0 4px 12px rgba(34, 197, 94, 0.35);
            }
        `;
        document.head.appendChild(style);
    }

    function trovaBadgeMeteo() {
        const els = Array.from(document.querySelectorAll('div, button, span'));
        let badgePos = null;
        let badgeDest = null;

        for (const el of els) {
            if (el.closest('#st-meteo-pagina-dedicata')) continue;
            const txt = (el.textContent || '').trim();
            if (el.offsetHeight < 16 || el.offsetHeight > 70) continue;

            if (txt.includes('Meteo destinazione')) {
                badgeDest = el;
            } else if (txt.includes('° Meteo') || txt.includes('Meteo posizione') || txt.includes('Meteo Cache')) {
                badgePos = el;
            }
        }
        return { badgePos, badgeDest };
    }

    function trovaPannelloDettaglio(tipo) {
        const divs = Array.from(document.querySelectorAll('div'));
        for (const el of divs) {
            if (el.closest('#st-meteo-pagina-dedicata')) continue;
            const txt = el.textContent || '';
            const isDettaglio = (txt.includes('Umidità') || txt.includes('cache locale') || txt.includes('km/h') || txt.includes('Gibbosa'))
                && el.offsetHeight > 120;

            if (!isDettaglio) continue;
            if (tipo === 'dest' && txt.includes('Meteo destinazione')) return el;
            if (tipo === 'pos' && (txt.includes('Meteo posizione') || (txt.includes('Meteo') && !txt.includes('Meteo destinazione')))) return el;
        }
        return null;
    }

    function pulisciHtmlNativo(el) {
        if (!el) return '';
        const clone = el.cloneNode(true);
        // Rimuove eventuali pulsanti '×' interni dal clone per pulizia
        clone.querySelectorAll('button, span').forEach(b => {
            if (b.textContent.trim() === '×' || b.textContent.trim() === '✕') b.remove();
        });
        return clone.innerHTML;
    }

    function apriPaginaDedicataNativa() {
        if (paginaAperta || document.getElementById('st-meteo-pagina-dedicata')) return;
        paginaAperta = true;

        const { badgePos, badgeDest } = trovaBadgeMeteo();

        // Assicura che i pannelli nativi dell'app siano aperti per leggerne il contenuto aggiornato
        if (badgePos && !trovaPannelloDettaglio('pos')) badgePos.click();
        if (badgeDest && !trovaPannelloDettaglio('dest')) badgeDest.click();

        setTimeout(() => {
            const pannelloPos = trovaPannelloDettaglio('pos');
            const pannelloDest = trovaPannelloDettaglio('dest');

            const htmlPos = pannelloPos
                ? pulisciHtmlNativo(pannelloPos)
                : '<div style="color:#9ca3af; text-align:center; padding:16px 4px;">Dati meteo posizione non ancora disponibili.</div>';

            const htmlDest = pannelloDest
                ? pulisciHtmlNativo(pannelloDest)
                : '<div style="color:#9ca3af; text-align:center; padding:16px 4px;">Nessuna destinazione attiva.<br><br>Imposta un punto sulla mappa per vedere qui le previsioni.</div>';

            // Nasconde i riquadri sovrapposti sulla mappa mentre la pagina dedicata è aperta
            if (pannelloPos) pannelloPos.classList.add('st-nascondi-su-mappa');
            if (pannelloDest) pannelloDest.classList.add('st-nascondi-su-mappa');

            const overlay = document.createElement('div');
            overlay.id = 'st-meteo-pagina-dedicata';
            overlay.innerHTML = `
                <div style="text-align:center; font-size:1.12rem; font-weight:800; color:#f9fafb; margin-bottom:12px;">
                    🌤️ Meteo Posizione & Destinazione
                </div>
                <div class="st-meteo-2col-wrapper">
                    <div class="st-meteo-col-box">
                        <div class="st-meteo-col-header">📍 Posizione</div>
                        <div>${htmlPos}</div>
                    </div>
                    <div class="st-meteo-col-box">
                        <div class="st-meteo-col-header">🎯 Destinazione</div>
                        <div>${htmlDest}</div>
                    </div>
                </div>
                <button id="st-btn-chiudi-meteo" class="st-btn-chiudi-meteo" type="button">
                    ✕ Torna alla Mappa
                </button>
            `;
            document.body.appendChild(overlay);

            document.getElementById('st-btn-chiudi-meteo').addEventListener('click', () => {
                // Chiude anche i pannelli nativi sottostanti simulando il clic sulla loro '×'
                [pannelloPos, pannelloDest].forEach(p => {
                    if (!p) return;
                    p.classList.remove('st-nascondi-su-mappa');
                    const closeX = Array.from(p.querySelectorAll('button, span, div')).find(
                        btn => btn.textContent.trim() === '×' || btn.textContent.trim() === '✕'
                    );
                    if (closeX) closeX.click();
                });
                overlay.remove();
                paginaAperta = false;
            });
        }, 120);
    }

    function aggiornaStatoMappa() {
        const { badgePos, badgeDest } = trovaBadgeMeteo();

        // Nasconde dalla mappa il badge "Meteo destinazione"
        if (badgeDest) {
            badgeDest.classList.add('st-nascondi-su-mappa');
        }

        // Intercetta il tocco sul badge "Meteo posizione" della mappa per aprire le 2 colonne
        if (badgePos && !badgePos._st2ColListener) {
            badgePos._st2ColListener = true;
            badgePos.style.cursor = 'pointer';
            badgePos.addEventListener('click', (e) => {
                if (!paginaAperta) {
                    e.stopImmediatePropagation();
                    apriPaginaDedicataNativa();
                }
            }, true);
        }

        // Se l'app apre da sola un pannello dettaglio sulla mappa, lo sposta nella pagina dedicata
        if (!paginaAperta && (trovaPannelloDettaglio('pos') || trovaPannelloDettaglio('dest'))) {
            apriPaginaDedicataNativa();
        }
    }

    iniettaStili();
    const observer = new MutationObserver(() => {
        iniettaStili();
        aggiornaStatoMappa();
    });
    observer.observe(document.body, { childList: true, subtree: true });
})();
