// drawer-enhance.js
// Modulo autonomo per migliorare grafica, organizzazione e usabilità della barra laterale (#app-drawer)
// senza modificare app.js, style.css o la struttura HTML esistente.

(function () {
    'use strict';

    const STYLE_ID = 'smarttruffle-drawer-enhance-style';

    function injectDrawerStyles() {
        if (document.getElementById(STYLE_ID)) return;

        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            /* Adattamento header alla status bar Android */
            #app-drawer .drawer-header {
                min-height: calc(54px + var(--safe-area-top, 0px));
                padding: calc(var(--safe-area-top, 0px) + 6px) 16px 6px;
            }

            /* Spaziatura più compatta per l'area scorrevole */
            #app-drawer .drawer-content {
                padding: 12px 14px;
            }

            /* Sezioni a fisarmonica (accordion) in stile Verde Bosco Naturale */
            #app-drawer .drawer-section {
                margin-bottom: 10px;
                padding: 10px 12px;
                border-radius: 14px;
                background: #1a241b;
                border: 1px solid #344636;
            }

            #app-drawer .drawer-accordion-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                cursor: pointer;
                user-select: none;
                padding: 2px 2px 6px;
                margin-bottom: 6px;
                border-bottom: 1px solid rgba(156, 179, 158, 0.14);
            }

            #app-drawer .drawer-accordion-header h3 {
                margin: 0;
                font-size: 0.74rem;
                color: #e6b83a;
                letter-spacing: 0.08em;
                text-transform: uppercase;
            }

            #app-drawer .drawer-accordion-chevron {
                font-size: 0.75rem;
                color: #9cb39e;
                transition: transform 0.2s ease;
            }

            #app-drawer .drawer-section.is-collapsed .drawer-accordion-header {
                margin-bottom: 0;
                padding-bottom: 2px;
                border-bottom: none;
            }

            #app-drawer .drawer-section.is-collapsed .drawer-accordion-chevron {
                transform: rotate(-90deg);
            }

            #app-drawer .drawer-section.is-collapsed .drawer-section-body {
                display: none;
            }

            /* Pulsanti compatti e allineati */
            #app-drawer .drawer-section button {
                display: flex;
                align-items: center;
                gap: 10px;
                width: 100%;
                padding: 9px 12px;
                margin-bottom: 6px;
                border-radius: 12px;
                font-size: 0.85rem;
                line-height: 1.25;
                text-align: left;
                color: #e8ede8;
            }

            #app-drawer .drawer-section button:last-child {
                margin-bottom: 0;
            }

            /* Evidenziazione rossa per emergenza 112 */
            #app-drawer .drawer-section button[data-action*="emergency"],
            #app-drawer .drawer-section button[data-action-args*="emergency"] {
                background: linear-gradient(180deg, rgba(187, 93, 80, 0.42), rgba(159, 71, 59, 0.30)) !important;
                border-color: rgba(239, 68, 68, 0.55) !important;
                color: #fecaca !important;
                font-weight: 700;
            }

            /* Footer compatto */
            #app-drawer .drawer-version-footer {
                padding: 6px 16px;
                font-size: 0.7rem;
            }
        `;
        document.head.appendChild(style);
    }

    function splitLongMainSection(drawerContent) {
        const sections = Array.from(drawerContent.querySelectorAll('.drawer-section'));
        if (!sections.length) return;

        const firstSection = sections[0];
        const buttons = Array.from(firstSection.querySelectorAll('button'));
        // Divide la prima sezione solo se contiene molte voci (es. >= 8 pulsanti)
        if (buttons.length < 8) return;

        const fieldModules = new Set([
            'calendario',
            'previsione_tartufi',
            'dove_andare',
            'registro_giornaliero',
            'archivio_luoghi',
            'poilist',
            'punti_condivisi'
        ]);

        const fieldButtons = [];
        const docFiscalButtons = [];

        buttons.forEach((btn) => {
            let moduleName = '';
            try {
                const args = JSON.parse(btn.dataset.actionArgs || '[]');
                moduleName = Array.isArray(args) ? String(args[0] || '') : '';
            } catch {
                moduleName = '';
            }

            if (fieldModules.has(moduleName)) {
                fieldButtons.push(btn);
            } else {
                docFiscalButtons.push(btn);
            }
        });

        if (fieldButtons.length === 0 || docFiscalButtons.length === 0) return;

        const fieldSection = document.createElement('div');
        fieldSection.className = 'drawer-section';
        const fieldTitle = document.createElement('h3');
        fieldTitle.textContent = '🌲 Raccolta & Territorio';
        fieldSection.appendChild(fieldTitle);
        fieldButtons.forEach((btn) => fieldSection.appendChild(btn));

        const docSection = document.createElement('div');
        docSection.className = 'drawer-section';
        const docTitle = document.createElement('h3');
        docTitle.textContent = '📄 Documenti, Vendite & Fisco';
        docSection.appendChild(docTitle);
        docButtonsAppend(docSection, docFiscalButtons);

        firstSection.replaceWith(fieldSection, docSection);
    }

    function docButtonsAppend(container, list) {
        list.forEach((btn) => container.appendChild(btn));
    }

    function makeSectionsCollapsible(drawerContent) {
        const sections = Array.from(drawerContent.querySelectorAll('.drawer-section'));
        sections.forEach((section, index) => {
            if (section.dataset.enhanced === '1') return;
            const titleEl = section.querySelector('h3');
            if (!titleEl) return;

            const buttons = Array.from(section.querySelectorAll(':scope > button, :scope > .install-status-badge'));
            if (!buttons.length) return;

            const header = document.createElement('div');
            header.className = 'drawer-accordion-header';

            const chevron = document.createElement('span');
            chevron.className = 'drawer-accordion-chevron';
            chevron.textContent = '▾';

            titleEl.replaceWith(header);
            header.appendChild(titleEl);
            header.appendChild(chevron);

            const body = document.createElement('div');
            body.className = 'drawer-section-body';
            buttons.forEach((el) => body.appendChild(el));
            section.appendChild(body);

            // Mantiene aperte le prime due sezioni di default per accesso rapido
            if (index >= 2) {
                section.classList.add('is-collapsed');
            }

            header.addEventListener('click', () => {
                section.classList.toggle('is-collapsed');
            });

            section.dataset.enhanced = '1';
        });
    }

    function enhanceSidebar() {
        const drawerContent = document.querySelector('#app-drawer .drawer-content');
        if (!drawerContent) return;

        injectDrawerStyles();
        splitLongMainSection(drawerContent);
        makeSectionsCollapsible(drawerContent);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', enhanceSidebar, { once: true });
    } else {
        enhanceSidebar();
    }
})();
