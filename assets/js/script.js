$(document).ready(function() {
    // Variabili per la gestione dei dati Firebase in memoria
    let allUnits = [];        // Conterrà tutto il database scaricato
    let filteredUnits = [];   // Conterrà i risultati dopo aver applicato i filtri

    // Variabili per la gestione della paginazione
    let currentPage = 0;              
    const unitsPerPage = 78;          
    let totalUnits = 0;               
    let currentView = 'grid';         

    /**
     * INIZIALIZZAZIONE FIREBASE
     * Scarica tutte le unità all'avvio dell'app.
     */
    async function initDatabase() {
        try {
            // Mostra un caricamento visivo
            $('#units-grid').html('<div class="col-span-full text-center py-8">Caricamento database in corso...</div>');

            // Assicurati che db e getDocs siano stati esposti globalmente nell'HTML
            if (!window.db) {
                console.error("Firebase non è ancora pronto!");
                // Riprova tra un istante se lo script module non ha finito di caricare
                setTimeout(initDatabase, 100);
                return;
            }

            const unitsRef = window.collection(window.db, "dokkan_units");
            const snapshot = await window.getDocs(unitsRef);
            
            // Mappa i documenti in un array
            allUnits = snapshot.docs.map(doc => ({
                firebaseId: doc.id, // ID generato da Firebase (è una stringa)
                ...doc.data()
            }));

            console.log(`Caricate ${allUnits.length} unità da Firebase.`);

            // Ordinamento iniziale: Prima i "new", poi per ID originale decrescente
            allUnits.sort((a, b) => {
                if (a.new && !b.new) return -1;
                if (!a.new && b.new) return 1;
                return (b.id || 0) - (a.id || 0); 
            });

            // Applica i filtri iniziali (mostrerà tutto)
            applyFilters();
            
        } catch (error) {
            console.error('Errore nel caricamento da Firebase:', error);
            $('#units-grid').html('<div class="col-span-full text-center text-red-500 py-8">Errore di connessione al database. Controlla le regole di sicurezza di Firebase.</div>');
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

        // Filtra l'array completo
        filteredUnits = allUnits.filter(unit => {
            // Filtro ricerca testo (nome parziale)
            if (search && !(unit.name && unit.name.toLowerCase().includes(search))) return false;
            
            // Filtri esatti
            if (category && unit.category !== category) return false;
            if (type && unit.type !== type) return false;
            if (pullFilter && unit.pull !== pullFilter) return false;

            // Filtro EZA / SEZA
            if (ezaFilter) {
                const hasEza = unit.eza === true;
                const hasSeza = unit.seza === true;

                switch(ezaFilter) {
                    case 'eza': if (!hasEza) return false; break;
                    case 'seza': if (!hasSeza) return false; break;
                    case 'both': if (!hasEza && !hasSeza) return false; break;
                    case 'no': if (hasEza || hasSeza) return false; break;
                }
            }

            return true;
        });

        // Aggiorna totali e resetta la pagina
        totalUnits = filteredUnits.length;
        currentPage = 0; 
        
        updatePaginationControls();
        renderCurrentPage();
    }

    /**
     * Estrae solo le unità della pagina corrente e le visualizza
     */
    function renderCurrentPage() {
        const offset = currentPage * unitsPerPage;
        const pageData = filteredUnits.slice(offset, offset + unitsPerPage);
        displayUnits(pageData);
    }

    /**
     * Aggiorna i controlli di paginazione
     */
    function updatePaginationControls() {
        const totalPages = Math.ceil(totalUnits / unitsPerPage) || 1; // Previene "0 di 0"
        
        $('#current-page-num, #current-page-num-top').text(currentPage + 1);
        $('#total-pages, #total-pages-top').text(totalPages);
        
        const isFirstPage = currentPage === 0;
        const isLastPage = (currentPage + 1) >= totalPages;
        
        $('#first-page, #first-page-top').prop('disabled', isFirstPage);
        $('#prev-page, #prev-page-top').prop('disabled', isFirstPage);
        $('#next-page, #next-page-top').prop('disabled', isLastPage);
        $('#last-page, #last-page-top').prop('disabled', isLastPage);
    }

    /**
     * Visualizza le unità nella griglia
     */
    function displayUnits(units) {
        const grid = $('#units-grid');
        grid.empty();
        
        if (!units || units.length === 0) {
            const notFoundMessage = $(`
                <div class="text-center py-8 col-span-full">
                    <h3 class="text-2xl font-bold text-gray-800 mb-2">404 Not Found</h3>
                    <p class="text-gray-600">No results found for your search</p>
                </div>
            `);
            grid.append(notFoundMessage);
            return;
        }

        units.forEach(unit => {
            // Estrazione sicura delle statistiche dal nuovo formato Firebase
            const crit = unit.hidden_potential?.crit || 0;
            const add = unit.hidden_potential?.add || 0;
            const esc = unit.hidden_potential?.esc || 0;

            if (currentView === 'grid') {
                const card = $(`
                    <div class="bg-white p-2 sm:p-4 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 cursor-pointer"
                         onclick="window.location.href='pages/character.html?id=${unit.id}'">
                        <div class="relative aspect-square">
                            <img src="img/Units/${unit.category}/${unit.type}/${unit.image}" 
                                alt="${unit.name}" 
                                class="w-full h-full object-contain rounded-lg"
                            >
                            ${unit.seza ? `
                                <div class="sm:hidden">
                                    <img src="img/seza.webp" alt="SEZA" class="w-20 h-10 absolute bottom-0 right-0 translate-x-5 translate-y-1">
                                </div>
                                <div class="hidden sm:block">
                                    <img src="img/seza.webp" alt="SEZA" class="w-27 h-13 absolute bottom-0 right-0 translate-x-6 translate-y-2">
                                </div>
                            ` : unit.eza ? `
                                <div class="sm:hidden">
                                    <img src="img/EZA.webp" alt="EZA" class="w-5 h-5 absolute bottom-1 right-2">
                                </div>
                                <div class="hidden sm:block">
                                    <img src="img/EZA.webp" alt="EZA" class="w-7 h-7 absolute bottom-1 right-0 -translate-x-3">
                                </div>
                            ` : unit.new ? `
                                <div class="sm:hidden">
                                    <img src="img/new.webp" alt="NEW" class="w-12 h-12 absolute bottom-0 right-1 translate-y-3">
                                </div>
                                <div class="hidden sm:block">
                                    <img src="img/new.webp" alt="NEW" class="w-20 h-20 absolute bottom-0 right-1 translate-y-6">
                                </div>
                            ` : ''}
                        </div>
                    </div>
                `);
                grid.append(card);
            } else {
                const card = $(`
                    <div class="bg-white p-4 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 flex items-center cursor-pointer"
                         onclick="window.location.href='pages/character.html?id=${unit.id}'">
                        <div class="relative mr-4">
                            <img src="img/Units/${unit.category}/${unit.type}/${unit.image}" 
                                alt="${unit.name}" 
                                class="w-24 h-24 object-contain rounded-lg"
                            >
                            ${unit.seza ? `
                                <img src="img/seza.webp" alt="SEZA" class="w-20 h-10 absolute -bottom-2 -right-6">
                            ` : unit.eza ? `
                                <img src="img/EZA.webp" alt="EZA" class="w-5 h-5 absolute -bottom-0 -right-0 -translate-x-1 -translate-y-1">
                            ` : unit.new ? `
                                <img src="img/new.webp" alt="NEW" class="w-10 h-10 absolute -bottom-2 -right-0 -translate-x-1">
                            ` : ''}
                        </div>
                        <div class="flex-1">
                            <h3 class="font-bold text-lg mb-2">${unit.name}</h3>
                            ${crit === 0 && add === 0 && esc === 0 ? `
                                <div class="text-red-600 font-bold text-lg">Wait for EZA</div>
                            ` : `
                                <div class="flex gap-4">
                                    <div class="bg-gray-50 p-1.5 rounded-lg flex items-center gap-2 hover:bg-gray-100 transition-colors duration-200">
                                        <img src="img/Skill/Pot_skill_critical.webp" alt="Crit" class="w-8 h-8">
                                        <span class="font-medium">${crit}</span>
                                    </div>
                                    <div class="bg-gray-50 p-1.5 rounded-lg flex items-center gap-2 hover:bg-gray-100 transition-colors duration-200">
                                        <img src="img/Skill/Pot_skill_additional.webp" alt="Add" class="w-8 h-8">
                                        <span class="font-medium">${add}</span>
                                    </div>
                                    <div class="bg-gray-50 p-1.5 rounded-lg flex items-center gap-2 hover:bg-gray-100 transition-colors duration-200">
                                        <img src="img/Skill/Pot_skill_dodge.webp" alt="Escape" class="w-8 h-8">
                                        <span class="font-medium">${esc}</span>
                                    </div>
                                </div>
                            `}
                        </div>
                    </div>
                `);
                grid.append(card);
            }
        });

        updateViewButtons();
    }

    // ==========================================
    // EVENT LISTENERS 
    // ==========================================

    // Paginazione
    $('#first-page, #first-page-top').on('click', function() {
        if (currentPage !== 0) {
            currentPage = 0;
            updatePaginationControls();
            renderCurrentPage();
        }
    });

    $('#prev-page, #prev-page-top').on('click', function() {
        if (currentPage > 0) {
            currentPage--;
            updatePaginationControls();
            renderCurrentPage();
        }
    });

    $('#next-page, #next-page-top').on('click', function() {
        const totalPages = Math.ceil(totalUnits / unitsPerPage);
        if (currentPage + 1 < totalPages) {
            currentPage++;
            updatePaginationControls();
            renderCurrentPage();
        }
    });

    $('#last-page, #last-page-top').on('click', function() {
        const totalPages = Math.ceil(totalUnits / unitsPerPage);
        if (currentPage !== totalPages - 1) {
            currentPage = totalPages - 1;
            updatePaginationControls();
            renderCurrentPage();
        }
    });

    // Filtri e Ricerca
    $('#search-button').on('click', applyFilters);
    
    $('#search').on('keypress', function(e) {
        if (e.which === 13) applyFilters();
    });

    $('#category-filter, #type-filter, #eza-filter, #pull-filter').on('change', applyFilters);

    $('#clear-filters').on('click', function() {
        $('#search').val('');
        $('#category-filter').val('');
        $('#type-filter').val('');
        $('#eza-filter').val('');
        $('#pull-filter').val('');
        applyFilters();
    });

    // View Toggles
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

    // Toggle UI per Mobile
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

    $(window).on('resize', function() {
        if (window.innerWidth >= 1024) {
            $('#filters-container').show();
        } else {
            $('#filters-container').hide();
            $('#filter-arrow').removeClass('rotate-180');
        }
    });

    // Avvio del database con un ritardo maggiore per essere sicuri che i moduli di Firebase si siano caricati
    setTimeout(initDatabase, 200);
});