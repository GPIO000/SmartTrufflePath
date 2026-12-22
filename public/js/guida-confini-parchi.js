// =========================================================================
// [MODULO ESTERNO] Card Introduttiva a Passaggi: Confini e Parchi
// =========================================================================
(function initGuidaConfiniParchiWizard() {
    const SLIDES = [
        {
            titolo: '🗺️ Confini Regionali',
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
            testo: 'I perimetri sono integrati nella mappa per funzionare sia con rete che in assenza di campo e hanno una tolleranza indicativa di circa 30–100 metri (oltre al margine del GPS nel bosco). In prossimità di un confine, verifica sempre la segnaletica sul posto e i regolamenti dell\'Ente Parco.'
        }
    ];

    let currentStep = 0;
    let disclaimerVisto = false;

    function isDisclaimerVisibile() {
        const allDivs = document.querySelectorAll('div');
        for (const el of allDivs) {
            if (el.id === 'smarttruffle-guida-confini-overlay') continue;
            const txt = el.textContent || '';
            if (txt.includes('Avviso e Limitazione di Responsabilità') || txt.includes('Natura dello Strumento')) {
                const style = window.getComputedStyle(el);
                if (style.display !== 'none' && style.visibility !== 'hidden' && parseFloat(style.opacity || '1') > 0.1 && el.offsetHeight > 120) {
                    return true;
                }
            }
        }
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
            'background:#1a241b',
            'color:#e8ede8',
            'border:1px solid #344636',
            'border-radius:16px',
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
                    <div style="font-size:1.3rem; font-weight:800; color:#e6b83a; line-height:1.25;">
                        ${slide.titolo}
                    </div>
                    <div style="font-size:0.9rem; font-weight:600; color:#9cb39e; white-space:nowrap; padding-top:4px;">
                        ${currentStep + 1} / ${SLIDES.length}
                    </div>
                </div>
                <div style="font-size:1.05rem; font-weight:700; color:#f9fafb; margin-bottom:10px;">
                    ${slide.sottotitolo}
                </div>
                <div style="font-size:0.98rem; line-height:1.55; color:#e8ede8; margin-bottom:24px;">
                    ${slide.testo}
                </div>
                <div style="display:flex; flex-direction:column; gap:10px;">
                    <button id="btn-guida-confini-next" type="button" style="width:100%; padding:14px; background:#5c7c54; color:#ffffff; border:none; border-radius:10px; font-size:1.05rem; font-weight:700; cursor:pointer; box-shadow:0 4px 12px rgba(0, 0, 0, 0.25);">
                        ${isLast ? 'Ho capito e Continua' : 'Avanti'}
                    </button>
                    ${currentStep > 0 ? `
                        <button id="btn-guida-confini-prev" type="button" style="width:100%; padding:11px; background:#2c3a2d; color:#e8ede8; border:1px solid #435645; border-radius:10px; font-size:0.95rem; font-weight:600; cursor:pointer;">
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

    let ticks = 0;
    const checkTimer = setInterval(() => {
        ticks++;
        const mapEl = document.getElementById('map');
        if (!mapEl) return;

        if (isDisclaimerVisibile()) {
            disclaimerVisto = true;
            return;
        }

        if (disclaimerVisto || ticks >= 4) {
            clearInterval(checkTimer);
            setTimeout(mostraCardGuida, 300);
        }
    }, 500);
})();
