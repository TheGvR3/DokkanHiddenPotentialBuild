$(document).ready(function() {
    // Dati in memoria
    let allUnits = [];        // Tutto il database
    let filteredUnits = [];   // Risultati dopo i filtri

    // Paginazione
    let currentPage = 0;
    const unitsPerPage = 78;
    let totalUnits = 0;
    let currentView = 'grid';

    /**
     * CARICAMENTO DATI
     * Legge l'export statico data/units.json (generato con `npm run export:units`),
     * così ogni visita non consuma letture Firestore.
     */
    async function initDatabase() {
        $('#units-grid').html('<div class="col-span-full text-center py-8">Loading database...</div>');
        try {
            const response = await fetch('data/units.json');
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            allUnits = await response.json();

            // Ordinamento iniziale: prima i "new", poi per ID decrescente
            allUnits.sort((a, b) => {
                if (a.new && !b.new) return -1;
                if (!a.new && b.new) return 1;
                return (b.id || 0) - (a.id || 0);
            });

            restoreStateFromUrl();
        } catch (error) {
            console.error('Error loading units:', error);
            $('#units-grid').html('<div class="col-span-full text-center text-red-500 py-8">Error loading the database. Please try again later.</div>');
        }
    }

    // Escape dei valori inseriti nell'HTML
    function esc(value) {
        return String(value ?? '').replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[c]);
    }

    function unitImage(unit) {
        return `img/Units/${encodeURIComponent(unit.category)}/${encodeURIComponent(unit.type)}/${encodeURIComponent(unit.image)}`;
    }

    function unitLink(unit) {
        return `pages/character.html?id=${encodeURIComponent(unit.id)}`;
    }

    /**
     * STATO NELL'URL
     * Filtri, pagina e vista finiscono nella query string (?type=AGL&page=2&view=list),
     * così si possono condividere e si ritrovano tornando indietro dal personaggio.
     */
    const FILTER_PARAMS = {
        q: '#search',
        category: '#category-filter',
        type: '#type-filter',
        eza: '#eza-filter',
        pull: '#pull-filter',
    };

    function restoreStateFromUrl() {
        const params = new URLSearchParams(window.location.search);

        for (const [param, selector] of Object.entries(FILTER_PARAMS)) {
            const value = params.get(param);
            if (value === null) continue;
            const $field = $(selector);
            // Per le select accetta solo valori esistenti
            if ($field.is('select') && !$field.find(`option[value="${CSS.escape(value)}"]`).length) continue;
            $field.val(value);
        }
        if (params.get('view') === 'list') currentView = 'list';

        applyFilters();

        const page = parseInt(params.get('page'), 10);
        if (page > 1) goToPage(page - 1);
    }

    function syncUrl() {
        const params = new URLSearchParams();
        for (const [param, selector] of Object.entries(FILTER_PARAMS)) {
            const value = String($(selector).val() ?? '').trim();
            if (value) params.set(param, value);
        }
        if (currentPage > 0) params.set('page', currentPage + 1);
        if (currentView !== 'grid') params.set('view', currentView);

        const query = params.toString();
        const url = window.location.pathname + (query ? `?${query}` : '') + window.location.hash;
        if (url !== window.location.pathname + window.location.search + window.location.hash) {
            history.replaceState(null, '', url);
        }
    }

    /**
     * Applica i filtri all'array locale e riavvia la paginazione
     */
    function applyFilters() {
        const search = $('#search').val().trim().toLowerCase();
        const category = $('#category-filter').val();
        const type = $('#type-filter').val();
        const ezaFilter = $('#eza-filter').val();
        const pullFilter = $('#pull-filter').val();

        filteredUnits = allUnits.filter(unit => {
            if (search && !(unit.name && unit.name.toLowerCase().includes(search))) return false;
            if (category && unit.category !== category) return false;
            if (type && unit.type !== type) return false;
            if (pullFilter && unit.pull !== pullFilter) return false;

            if (ezaFilter) {
                const hasEza = unit.eza === true;
                const hasSeza = unit.seza === true;
                switch (ezaFilter) {
                    case 'eza': if (!hasEza) return false; break;
                    case 'seza': if (!hasSeza) return false; break;
                    case 'both': if (!hasEza && !hasSeza) return false; break;
                    case 'no': if (hasEza || hasSeza) return false; break;
                }
            }
            return true;
        });

        totalUnits = filteredUnits.length;
        currentPage = 0;

        updatePaginationControls();
        renderCurrentPage();
    }

    function renderCurrentPage() {
        const offset = currentPage * unitsPerPage;
        displayUnits(filteredUnits.slice(offset, offset + unitsPerPage));
        syncUrl();
    }

    function totalPages() {
        return Math.ceil(totalUnits / unitsPerPage) || 1;
    }

    function updatePaginationControls() {
        const pages = totalPages();

        $('#current-page-num, #current-page-num-top').text(currentPage + 1);
        $('#total-pages, #total-pages-top').text(pages);

        const isFirstPage = currentPage === 0;
        const isLastPage = (currentPage + 1) >= pages;

        $('#first-page, #first-page-top, #prev-page, #prev-page-top').prop('disabled', isFirstPage);
        $('#next-page, #next-page-top, #last-page, #last-page-top').prop('disabled', isLastPage);
    }

    function goToPage(page) {
        page = Math.max(0, Math.min(page, totalPages() - 1));
        if (page === currentPage) return;
        currentPage = page;
        updatePaginationControls();
        renderCurrentPage();
    }

    /**
     * Rendering delle card
     */
    function gridBadge(unit) {
        if (unit.seza) return '<img src="img/seza.webp" alt="SEZA" class="w-20 h-10 absolute bottom-0 right-0 translate-x-5 translate-y-1 sm:w-auto sm:h-auto sm:translate-x-6 sm:translate-y-2">';
        if (unit.eza) return '<img src="img/EZA.webp" alt="EZA" class="w-5 h-5 absolute bottom-1 right-2 sm:w-7 sm:h-7 sm:right-0 sm:-translate-x-3">';
        if (unit.new) return '<img src="img/new.webp" alt="NEW" class="w-12 h-12 absolute bottom-0 right-1 translate-y-3 sm:w-20 sm:h-20 sm:translate-y-6">';
        return '';
    }

    function listBadge(unit) {
        if (unit.seza) return '<img src="img/seza.webp" alt="SEZA" class="w-20 h-10 absolute -bottom-2 -right-6">';
        if (unit.eza) return '<img src="img/EZA.webp" alt="EZA" class="w-5 h-5 absolute -bottom-0 -right-0 -translate-x-1 -translate-y-1">';
        if (unit.new) return '<img src="img/new.webp" alt="NEW" class="w-10 h-10 absolute -bottom-2 -right-0 -translate-x-1">';
        return '';
    }

    function gridCard(unit) {
        return `
            <a href="${unitLink(unit)}" class="block bg-white p-2 sm:p-4 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200">
                <div class="relative aspect-square">
                    <img src="${unitImage(unit)}" alt="${esc(unit.name)}" loading="lazy" decoding="async"
                         class="w-full h-full object-contain rounded-lg">
                    ${gridBadge(unit)}
                </div>
            </a>`;
    }

    function listCard(unit) {
        const crit = unit.hidden_potential?.crit || 0;
        const add = unit.hidden_potential?.add || 0;
        const dodge = unit.hidden_potential?.esc || 0;
        const stat = (icon, alt, value) => `
            <div class="bg-gray-50 p-1.5 rounded-lg flex items-center gap-2 hover:bg-gray-100 transition-colors duration-200">
                <img src="img/Skill/${icon}" alt="${alt}" class="w-8 h-8">
                <span class="font-medium">${value}</span>
            </div>`;

        return `
            <a href="${unitLink(unit)}" class="bg-white p-4 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 flex items-center">
                <div class="relative mr-4">
                    <img src="${unitImage(unit)}" alt="${esc(unit.name)}" loading="lazy" decoding="async"
                         class="w-24 h-24 object-contain rounded-lg">
                    ${listBadge(unit)}
                </div>
                <div class="flex-1">
                    <h3 class="font-bold text-lg mb-2">${esc(unit.name)}</h3>
                    ${crit === 0 && add === 0 && dodge === 0
                        ? '<div class="text-red-600 font-bold text-lg">Wait for EZA</div>'
                        : `<div class="flex gap-4">
                            ${stat('Pot_skill_critical.webp', 'Crit', crit)}
                            ${stat('Pot_skill_additional.webp', 'Add', add)}
                            ${stat('Pot_skill_dodge.webp', 'Escape', dodge)}
                           </div>`}
                </div>
            </a>`;
    }

    function displayUnits(units) {
        const grid = $('#units-grid');
        updateViewButtons();

        if (!units || units.length === 0) {
            grid.html(`
                <div class="text-center py-8 col-span-full">
                    <h3 class="text-2xl font-bold text-gray-800 mb-2">404 Not Found</h3>
                    <p class="text-gray-600">No results found for your search</p>
                </div>`);
            return;
        }

        // Un solo inserimento nel DOM invece di un append per card
        const render = currentView === 'grid' ? gridCard : listCard;
        grid.html(units.map(render).join(''));
    }

    // ==========================================
    // EVENT LISTENERS
    // ==========================================

    // Paginazione
    $('#first-page, #first-page-top').on('click', () => goToPage(0));
    $('#prev-page, #prev-page-top').on('click', () => goToPage(currentPage - 1));
    $('#next-page, #next-page-top').on('click', () => goToPage(currentPage + 1));
    $('#last-page, #last-page-top').on('click', () => goToPage(totalPages() - 1));

    // Filtri e ricerca
    $('#search-button').on('click', applyFilters);

    $('#search').on('keypress', function(e) {
        if (e.which === 13) applyFilters();
    });

    // Ricerca mentre si scrive (debounce)
    let searchTimer;
    $('#search').on('input', function() {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(applyFilters, 150);
    });

    $('#category-filter, #type-filter, #eza-filter, #pull-filter').on('change', applyFilters);

    $('#clear-filters').on('click', function() {
        $('#search, #category-filter, #type-filter, #eza-filter, #pull-filter').val('');
        applyFilters();
    });

    // Cambio vista
    $('#grid-view').on('click', function() {
        if (currentView !== 'grid') {
            currentView = 'grid';
            renderCurrentPage();
        }
    });

    $('#list-view').on('click', function() {
        if (currentView !== 'list') {
            currentView = 'list';
            renderCurrentPage();
        }
    });

    function updateViewButtons() {
        if (currentView === 'grid') {
            $('#grid-view').addClass('bg-blue-500 text-white').removeClass('hover:bg-blue-500 hover:text-white');
            $('#list-view').removeClass('bg-blue-500 text-white').addClass('hover:bg-blue-500 hover:text-white');
            $('#units-grid').removeClass('grid-cols-1').addClass('grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-4');
        } else {
            $('#list-view').addClass('bg-blue-500 text-white').removeClass('hover:bg-blue-500 hover:text-white');
            $('#grid-view').removeClass('bg-blue-500 text-white').addClass('hover:bg-blue-500 hover:text-white');
            $('#units-grid').removeClass('grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6').addClass('grid-cols-1 gap-4');
        }
    }

    // Toggle filtri su mobile
    $('#filter-toggle').on('click', function() {
        $('#filters-container').slideToggle();
        $('#filter-arrow').toggleClass('rotate-180');
    });

    $('#search-button').on('click', function() {
        if (window.innerWidth < 1024) {
            $('#filters-container').slideUp();
            $('#filter-arrow').removeClass('rotate-180');
        }
    });

    // Agisce solo quando si attraversa il breakpoint lg (1024px): su mobile l'evento
    // resize scatta anche durante lo scroll e chiudeva il pannello dei filtri.
    const desktopQuery = window.matchMedia('(min-width: 1024px)');
    desktopQuery.addEventListener('change', function(e) {
        // Rimuove lo stile inline lasciato da slideToggle: decidono le classi hidden/lg:flex
        $('#filters-container').stop(true, true).css('display', '');
        if (!e.matches) $('#filter-arrow').removeClass('rotate-180');
    });

    initDatabase();
});
