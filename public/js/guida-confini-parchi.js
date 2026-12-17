// =========================================================================
// [MODULO ESTERNO] Card Introduttiva a Passaggi: Confini e Parchi Offline
// =========================================================================
(function initGuidaConfiniParchiWizard() {
    const STORAGE_KEY = 'smarttruffle_guida_confini_parchi_vista_v1';

    // Se l'utente l'ha già letta e confermata, non la mostra più
    if (localStorage.getItem(STORAGE_KEY) === 'true') return;

    const SLIDES = [
        {
            titolo: '🗺️ Confini Regionali Offline',
            sottotitolo: '1. Limiti Amministrativi',
            testo: 'La linea rossa tratteggiata indica i confini tra le regioni italiane. È utile nei boschi per sapere sempre in quale regione ti trovi ai fini del tesserino e dei calendari di raccolta. Puoi attivarla o nasconderla in qualsiasi momento dal tasto "Confini: ON/OFF" in basso a sinistra.'
        },
        {
            titolo: '🌲 Parchi Nazionali e Regionali',
            sottotitolo: '2. Aree Naturali Protette',
            testo: 'Le aree evidenziate in verde segnalano le aree protette (dataset ufficiale EUAP): il bordo continuo indica un Parco Nazionale, mentre il bordo tratteggiato indica un Parco Regionale. Tocca un\'area verde sulla mappa per visualizzarne il nome ufficiale.'
        },
        {
            titolo: '📏 Precisione e Avvertenze',
            sottotitolo: '3. Margine di Tolleranza sul Campo',
            testo: 'Per funzionare 100% offline su tutto il territorio nazionale, i perimetri hanno una tolleranza indicativa di circa 30–100 metri (oltre al margine del GPS nel bosco). In prossimità di un confine, verifica sempre la segnaletica sul posto e i regolamenti dell\'Ente Parco.'
        }
    ];

    let currentStep = 0;

    function altroModalAperto() {
        // Verifica se l'Avviso di Responsabilità o un altro overlay è ancora visibile
        const candidates = document.querySelectorAll('[id*="disclaimer"], [id*="modal"], [class*="modal"], [class*="overlay"]');
        for (const el of candidates) {
            if (el.id === 'smarttruffle-guida-confini-overlay') continue;
            const style = window.getComputedStyle(el);
            if (style.display !== 'none' && style.visibility !== 'hidden' && parseFloat(style.opacity || '1') > 0.1 && el.offsetHeight > 150) {
                return true;
            }
        }
        return false;
    }

    function mostraCardGuida() {
        if (document.getElementById('smarttruffle-guida-confini-overlay')) return;

        const overlay = document.createElement('div');
        overlay.id = 'smarttruffle-guida-confini-overlay';
        overlay.style.cssText = [
            'position:fixed',
            'inset:0',
            'background:rgba(0, 0, 0, 0.78)',
            'z-index:9998',
            'display:flex',
            'align-items:center',
            'justify-content:center',
            'padding:20px'
        ].join(';');

        const card = document.createElement('div');
        card.style.cssText = [
            'background:#1b291e',
            'color:#e5e7eb',
            'border:1px solid #2f4534',
            'border-radius:18px',
            'max-width:400px',
            'width:100%',
            'padding:24px 22px',
            'box-shadow:0 14px 35px rgba(0, 0, 0, 0.65)',
            'font-family:sans-serif'
        ].join(';');

        overlay.appendChild(card);
        document.body.appendChild(overlay);

        function renderStep() {
            const slide = SLIDES[currentStep];
            const isLast = currentStep === SLIDES.length - 1;

            card.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:16px;">
                    <div style="font-size:1.3rem; font-weight:800; color:#eab308; line-height:1.25;">
                        ${slide.titolo}
                    </div>
                    <div style="font-size:0.9rem; font-weight:600; color:#9ca3af; white-space:nowrap; padding-top:4px;">
                        ${currentStep + 1} / ${SLIDES.length}
                    </div>
                </div>
                <div style="font-size:1.05rem; font-weight:700; color:#f9fafb; margin-bottom:10px;">
                    ${slide.sottotitolo}
                </div>
                <div style="font-size:0.98rem; line-height:1.55; color:#d1d5db; margin-bottom:24px;">
                    ${slide.testo}
                </div>
                <div style="display:flex; flex-direction:column; gap:10px;">
                    <button id="btn-guida-confini-next" type="button" style="width:100%; padding:14px; background:#22c55e; color:#ffffff; border:none; border-radius:12px; font-size:1.05rem; font-weight:700; cursor:pointer; box-shadow:0 4px 12px rgba(34, 197, 94, 0.3);">
                        ${isLast ? 'Ho capito e Continua' : 'Avanti'}
                    </button>
                    ${currentStep > 0 ? `
                        <button id="btn-guida-confini-prev" type="button" style="width:100%; padding:11px; background:#374151; color:#e5e7eb; border:none; border-radius:12px; font-size:0.95rem; font-weight:600; cursor:pointer;">
                            Indietro
                        </button>
                    ` : ''}
                </div>
            `;

            document.getElementById('btn-guida-confini-next').addEventListener('click', () => {
                if (!isLast) {
                    currentStep++;
                    renderStep();
                } else {
                    localStorage.setItem(STORAGE_KEY, 'true');
                    overlay.remove();
                }
            });

            const prevBtn = document.getElementById('btn-guida-confini-prev');
            if (prevBtn) {
                prevBtn.addEventListener('click', () => {
                    currentStep--;
                    renderStep();
                });
            }
        }

        renderStep();
    }

    // Attende che l'app sia caricata e che l'Avviso di Responsabilità sia stato chiuso
    const checkTimer = setInterval(() => {
        const mapEl = document.getElementById('map');
        if (mapEl && !altroModalAperto()) {
            clearInterval(checkTimer);
            setTimeout(mostraCardGuida, 400);
        }
    }, 500);
})();
