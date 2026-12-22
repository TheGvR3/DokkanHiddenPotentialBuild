$(document).ready(function () {
    // Dati letti da data/units.json (vedi scripts/export-units.mjs)

    // Ottieni l'ID del personaggio dai parametri dell'URL
    const urlParams = new URLSearchParams(window.location.search);
    const characterId = urlParams.get('id');

    if (!characterId) {
        $('#character-details').html('<p class="text-red-600 text-center text-xl mt-8 font-bold">Error: No character ID specified</p>');
        return;
    }

    // Escape dei valori inseriti nell'HTML
    function esc(value) {
        return String(value ?? '').replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[c]);
    }

    // Carica i dettagli del personaggio dall'export statico (stesso file della home, già in cache)
    async function loadCharacterDetails(id) {
        try {
            const response = await fetch('../data/units.json');
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const units = await response.json();
            const character = units.find(unit => String(unit.id) === String(id));

            if (character) {
                document.title = `${character.name} - Dokkan Battle Hidden Potential Database`;
                displayCharacterDetails(character);
            } else {
                $('#character-details').html('<p class="text-red-600 text-center text-xl mt-8 font-bold">Character not found</p>');
            }
        } catch (error) {
            console.error('Error loading character:', error);
            $('#character-details').html('<p class="text-red-600 text-center text-xl mt-8 font-bold">Error loading character details</p>');
        }
    }

    function displayCharacterDetails(character) {
        // 1. Statistiche Hidden Potential
        const crit = character.hidden_potential?.crit || 0;
        const add = character.hidden_potential?.add || 0;
        const dodge = character.hidden_potential?.esc || 0;

        // 2. Costruzione dell'HTML
        const detailsHtml = `
            <div class="flex flex-col lg:flex-row gap-8">
                <div class="relative mx-auto lg:mx-0">
                    <img src="../img/Units/${encodeURIComponent(character.category)}/${encodeURIComponent(character.type)}/${encodeURIComponent(character.image)}" 
                         alt="${esc(character.name)}"
                         class="w-48 h-48 md:w-64 md:h-64 object-contain rounded-lg shadow-lg"
                    >
                </div>

                <div class="flex-1">
                    <h1 class="text-2xl md:text-3xl font-bold mb-4 text-center lg:text-left">${esc(character.name)}</h1>
                    
                    <div class="grid grid-cols-3 gap-3 mb-6">
                        <div class="bg-gray-50 rounded-lg p-3 flex flex-col items-center text-center">
                            <h2 class="font-semibold text-sm mb-1">Category</h2>
                            <p class="text-gray-800">${character.category}</p>
                        </div>
                        <div class="bg-gray-50 rounded-lg p-3 flex flex-col items-center text-center">
                            <h2 class="font-semibold text-sm mb-1">Type</h2>
                            <p class="text-gray-800">${character.type}</p>
                        </div>
                        <div class="bg-gray-50 rounded-lg p-3 flex flex-col items-center text-center">
                        <h2 class="font-semibold text-sm mb-1">EZA</h2>
                        ${character.seza ? `
                            <img src="../img/super_extreme_z_awaken.webp" alt="SEZA" class="w-30 h-15 -bottom-2 -right-6">
                        ` : character.eza ? `
                            <img src="../img/extreme_z_awaken.webp" alt="EZA" class="w-15 h-12 -bottom-10 -right-1 ">
                        ` : 'None'}
                        </div>
                    </div>

                    <div class="grid grid-cols-3 gap-3 mb-6">
                        <div class="bg-gray-50 rounded-lg p-4 flex items-center justify-center col-span-2">
                            <img src="../img/Summon/${encodeURIComponent(character.pull)}.webp" 
                                 alt="${esc(character.pull)} Summon" 
                                 class="h-12 object-contain">
                        </div>

                        <div class="bg-gray-50 rounded-lg p-4 flex flex-col items-center justify-center col-span-1">
                            <h2 class="font-semibold text-sm mb-1">Farmable</h2>
                            <div class="text-gray-800 mt-1">${character.farmable || character.pull === 'F2p' ? 'Yes' : 'No'}</div>
                        </div>
                    </div>

                    <div class="bg-gray-50 p-4 rounded-lg">
                        <h2 class="text-xl font-bold mb-4 text-center lg:text-left">Hidden Potential Build</h2>
                        ${crit === 0 && add === 0 && dodge === 0 ? `
                            <p class="text-red-600 font-bold text-lg text-center">Wait for EZA</p>
                        ` : `
                            <div class="grid grid-cols-3 gap-2 sm:gap-3">
                                <div class="bg-white rounded-lg p-2 sm:p-3 flex flex-col items-center text-center">
                                    <div class="mb-1 sm:mb-2">
                                        <img src="../img/Skill/Pot_skill_critical.webp" alt="Critical" class="w-10 h-10 sm:w-8 sm:h-8 md:w-10 md:h-10">
                                    </div>
                                    <p class="font-bold text-base sm:text-lg">${crit}</p>
                                    <p class="text-[10px] sm:text-xs text-gray-600">Critical</p>
                                </div>
                                <div class="bg-white rounded-lg p-2 sm:p-3 flex flex-col items-center text-center">
                                    <div class="mb-1 sm:mb-2">
                                        <img src="../img/Skill/Pot_skill_additional.webp" alt="Additional" class="w-10 h-10 sm:w-8 sm:h-8 md:w-10 md:h-10">
                                    </div>
                                    <p class="font-bold text-base sm:text-lg">${add}</p>
                                    <p class="text-[10px] sm:text-xs text-gray-600">Additional</p>
                                </div>
                                <div class="bg-white rounded-lg p-2 sm:p-3 flex flex-col items-center text-center">
                                    <div class="mb-1 sm:mb-2">
                                        <img src="../img/Skill/Pot_skill_dodge.webp" alt="Dodge" class="w-10 h-10 sm:w-8 sm:h-8 md:w-10 md:h-10">
                                    </div>
                                    <p class="font-bold text-base sm:text-lg">${dodge}</p>
                                    <p class="text-[10px] sm:text-xs text-gray-600">Dodge</p>
                                </div>
                            </div>
                        `}
                    </div>
                </div>
            </div>
        `;

        $('#character-details').html(detailsHtml);
    }

    // Avvia la chiamata
    loadCharacterDetails(characterId);
});