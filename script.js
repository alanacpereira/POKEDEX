// Armazena o estado global do app
const pokemonAtual = { id: 1 };
let modoShiny = false;
let dadosPokemonSalvos = null;
let musicaTocando = false;
let scWidget = null; // Controlador do SoundCloud

// Slots da arena de batalha de cartas
let cartaSlot1 = null;
let cartaSlot2 = null;

// Dicionário de cores dos Tipos para o CSS reativo
const typeColors = {
    grass: '#7ac74c', poison: '#a33ea1', fire: '#ee8130', water: '#6390f0',
    bug: '#a6b91a', flying: '#a98ff3', normal: '#a8a77a', electric: '#f7d02c',
    ground: '#e2bf65', fairy: '#d685ad', fighting: '#c22e28', psychic: '#f95587',
    rock: '#b6a136', ghost: '#735797', ice: '#96d9d6', dragon: '#6f35fc',
    dark: '#705746', steel: '#b7b7ce'
};

// Tradutor de Status
const tradutorStatus = {
    'hp': 'HP', 'attack': 'Ataque', 'defense': 'Defesa',
    'special-attack': 'Atq. Especial', 'special-defense': 'Def. Especial', 'speed': 'Velocidade'
};

// Tradutor de Habitats
const tradutorHabitats = {
    'cave': 'Caverna', 'forest': 'Floresta', 'grassland': 'Campos',
    'mountain': 'Montanha', 'rare': 'Raro', 'rough-terrain': 'Terreno Áspero',
    'sea': 'Mar', 'urban': 'Urbano', 'waters-edge': 'Beira da Água'
};

const elements = {
    image: document.getElementById('pokemon-image'),
    id: document.getElementById('poke-id'),
    name: document.getElementById('poke-name'),
    types: document.getElementById('types'),
    height: document.getElementById('height'),
    weight: document.getElementById('weight'),
    abilities: document.getElementById('abilities'),
    stats: document.getElementById('poke-stats'),
    flavor: document.getElementById('flavor-text'),
    generation: document.getElementById('poke-gen'),
    habitat: document.getElementById('poke-habitat'),
    scan: document.querySelector('.card'),
    error: document.getElementById('pokemon-error'),
    search: document.getElementById('search'),
    searchButton: document.getElementById('search-button'),
    prevButton: document.getElementById('prev-button'),
    nextButton: document.getElementById('next-button'),
    audioToggle: document.getElementById('audio-toggle'),
    cryBtn: document.getElementById('cry-button'),
    shinyBtn: document.getElementById('shiny-button'),
    battleSelectBtn: document.getElementById('battle-select-btn'),
    startBattleBtn: document.getElementById('start-battle-btn'),
    battleLog: document.getElementById('battle-log'),
    logText: document.getElementById('log-text')
};

// Controla o Player do SoundCloud
function setAudioState(play) {
    if (!scWidget || !elements.audioToggle) return;
    
    if (play) {
        scWidget.play();
        elements.audioToggle.textContent = 'Pausar música';
        musicaTocando = true;
    } else {
        scWidget.pause();
        elements.audioToggle.textContent = 'Tocar música';
        musicaTocando = false;
    }
}

function toggleAudio() { 
    setAudioState(!musicaTocando); 
}

function formatNumber(number) { return `#${String(number).padStart(3, '0')}`; }
function capitalize(text) { return text.charAt(0).toUpperCase() + text.slice(1); }
function clearError() { elements.error.textContent = ''; }
function showError(message) { elements.error.textContent = message; }

function triggerScan() {
    if (!elements.scan) return;
    elements.scan.classList.remove('scan');
    void elements.scan.offsetWidth;
    elements.scan.classList.add('scan');
}

function getFlavorText(entries) {
    const pt = entries.find(entry => entry.language.name === 'pt');
    if (pt) return pt.flavor_text.replace(/\n|\f/g, ' ');
    const en = entries.find(entry => entry.language.name === 'en');
    return en ? en.flavor_text.replace(/\n|\f/g, ' ') : 'Descrição não disponível em português.';
}

function aplicarCoresDoTipo(tipo) {
    const corHex = typeColors[tipo] || '#ff2b5e';
    document.documentElement.style.setProperty('--type-theme-color', corHex);
    document.documentElement.style.setProperty('--type-theme-color-soft', corHex + '40');
}

function atualizarImagemFlipped(data) {
    const arteOficial = data.sprites.other['official-artwork'];
    if (modoShiny) {
        elements.image.src = arteOficial.front_shiny || data.sprites.front_shiny || '';
    } else {
        elements.image.src = arteOficial.front_default || data.sprites.front_default || '';
    }
}

function renderPokemon(data, species) {
    clearError();
    dadosPokemonSalvos = data;

    if (data.types && data.types.length > 0) {
        aplicarCoresDoTipo(data.types[0].type.name);
    }

    atualizarImagemFlipped(data);
    elements.image.alt = `Imagem de ${capitalize(data.name)}`;
    elements.id.textContent = formatNumber(data.id);
    elements.name.textContent = capitalize(data.name);

    elements.types.innerHTML = data.types
        .map(typeInfo => `<span class="type-badge type-${typeInfo.type.name}">${capitalize(typeInfo.type.name)}</span>`)
        .join('');

    elements.height.textContent = `${data.height / 10} m`;
    elements.weight.textContent = `${data.weight / 10} kg`;

    elements.flavor.textContent = getFlavorText(species.flavor_text_entries);
    
    const genNome = species.generation?.name.replace('generation-', 'Geração ').toUpperCase() || 'Geração Desconhecida';
    elements.generation.textContent = genNome;
    
    const habitatOriginal = species.habitat?.name;
    const habitatTraduzido = tradutorHabitats[habitatOriginal] || capitalize(habitatOriginal || 'Desconhecido');
    elements.habitat.textContent = `Habitat: ${habitatTraduzido}`;

    elements.abilities.innerHTML = data.abilities
        .map(abilityInfo => `<li>${capitalize(abilityInfo.ability.name.replace('-', ' '))}${abilityInfo.is_hidden ? ' (Oculta)' : ''}</li>`)
        .join('');

    elements.stats.innerHTML = data.stats
        .map(statInfo => {
            const value = statInfo.base_stat;
            const nomeTraduzido = tradutorStatus[statInfo.stat.name] || statInfo.stat.name.toUpperCase();
            return `
                <div class="stat-item">
                    <span>${nomeTraduzido}</span>
                    <strong>${value}</strong>
                    <div class="stat-bar">
                        <div class="stat-fill" style="width: ${Math.min(value, 150) / 150 * 100}%;"></div>
                    </div>
                </div>
            `;
        })
        .join('');

    triggerScan();
}

async function fetchSpeciesData(id) {
    const response = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}`);
    if (!response.ok) throw new Error('Erro ao carregar dados de espécie.');
    return response.json();
}

async function fetchPokemon(query) {
    try {
        const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${query.toString().toLowerCase().trim()}`);
        if (!response.ok) throw new Error('Pokémon não encontrado. Tente outro nome ou número.');

        const data = await response.json();
        const species = await fetchSpeciesData(data.id);

        pokemonAtual.id = data.id;
        renderPokemon(data, species);
    } catch (error) {
        showError(error.message);
    }
}

function buscarPokemon() {
    const query = elements.search.value || pokemonAtual.id;
    fetchPokemon(query);
}

function anterior() {
    if (pokemonAtual.id > 1) {
        pokemonAtual.id -= 1;
        fetchPokemon(pokemonAtual.id);
    }
}

function proximo() {
    pokemonAtual.id += 1;
    fetchPokemon(pokemonAtual.id);
}

// LOGICA REATIVA DO VISUAL DA CARTA DE BATALHA
function atualizarVisualSlot(numeroSlot, pokemon) {
    const slotElement = document.getElementById(`slot-${numeroSlot}`);
    if (!pokemon) {
        slotElement.innerHTML = `<p>Busque um Pokémon acima e clique em "Usar na Batalha" para o Slot ${numeroSlot}</p>`;
        slotElement.classList.add('empty');
        return;
    }

    slotElement.classList.remove('empty');
    const arteOficial = pokemon.sprites.other['official-artwork'];
    const imgUrl = pokemon.isShiny ? (arteOficial.front_shiny || pokemon.sprites.front_shiny) : (arteOficial.front_default || pokemon.sprites.front_default);
    
    const tipoPrimario = pokemon.types[0].type.name;
    const corCard = typeColors[tipoPrimario] || '#475569';

    const hp = pokemon.stats.find(s => s.stat.name === 'hp').base_stat;
    const ataque = pokemon.stats.find(s => s.stat.name === 'attack').base_stat;
    const defesa = pokemon.stats.find(s => s.stat.name === 'defense').base_stat;

    slotElement.innerHTML = `
        <div class="tcg-card" style="border-color: ${corCard}">
            <div class="tcg-header">
                <span>${pokemon.name.toUpperCase()}</span>
                <span class="tcg-hp">HP ${hp}</span>
            </div>
            <img src="${imgUrl}" class="tcg-img" alt="${pokemon.name}">
            <div class="tcg-stats">
                <p>⚔️ ATAQUE: ${ataque}</p>
                <p>🛡️ DEFESA: ${defesa}</p>
            </div>
        </div>
    `;
}

// SIMULADOR DE BATALHA BASEADO NOS STATUS DO GAME
function executarLuta() {
    if (!cartaSlot1 || !cartaSlot2) return;

    elements.battleLog.style.display = 'block';
    elements.logText.innerHTML = '';

    // Mapeamento simplificado dos combatentes
    let p1 = {
        name: cartaSlot1.name.toUpperCase(),
        hp: cartaSlot1.stats.find(s => s.stat.name === 'hp').base_stat,
        atk: cartaSlot1.stats.find(s => s.stat.name === 'attack').base_stat,
        def: cartaSlot1.stats.find(s => s.stat.name === 'defense').base_stat,
        spd: cartaSlot1.stats.find(s => s.stat.name === 'speed').base_stat
    };

    let p2 = {
        name: cartaSlot2.name.toUpperCase(),
        hp: cartaSlot2.stats.find(s => s.stat.name === 'hp').base_stat,
        atk: cartaSlot2.stats.find(s => s.stat.name === 'attack').base_stat,
        def: cartaSlot2.stats.find(s => s.stat.name === 'defense').base_stat,
        spd: cartaSlot2.stats.find(s => s.stat.name === 'speed').base_stat
    };

    let logs = [];
    logs.push(`<p class="log-start">📢 Confronto iniciado! <strong>${p1.name}</strong> contra <strong>${p2.name}</strong>!</p>`);

    // Quem tiver mais velocidade inicia batendo
    let turno = p1.spd >= p2.spd ? 1 : 2;
    let rodada = 1;

    while (p1.hp > 0 && p2.hp > 0 && rodada <= 30) {
        logs.push(`<p class="log-round">⚔️ Rodada ${rodada}</p>`);
        
        if (turno === 1) {
            // P1 ataca P2
            let danoBase = Math.max(6, p1.atk - Math.floor(p2.def / 2));
            let variacao = 0.85 + Math.random() * 0.3; // Fator sorte de dano crítico ou raspando
            let danoFinal = Math.floor(danoBase * variacao);
            
            p2.hp -= danoFinal;
            logs.push(`<p>💥 <strong>${p1.name}</strong> desfere um ataque causando <strong>${danoFinal}</strong> de dano! (${p2.name} ficou com ${Math.max(0, p2.hp)} de HP)</p>`);
            turno = 2;
        } else {
            // P2 ataca P1
            let danoBase = Math.max(6, p2.atk - Math.floor(p1.def / 2));
            let variacao = 0.85 + Math.random() * 0.3;
            let danoFinal = Math.floor(danoBase * variacao);
            
            p1.hp -= danoFinal;
            logs.push(`<p>💥 <strong>${p2.name}</strong> contra-ataca com tudo gerando <strong>${danoFinal}</strong> de dano! (${p1.name} ficou com ${Math.max(0, p1.hp)} de HP)</p>`);
            turno = 1;
        }
        rodada++;
    }

    // Resultado final do combate
    if (p1.hp <= 0 && p2.hp <= 0) {
        logs.push(`<p class="log-winner">🤝 Empate técnico! Ambos os Pokémons desmaiaram juntos!</p>`);
    } else if (p1.hp <= 0) {
        logs.push(`<p class="log-winner">🏆 VITORIOSO: <strong>${p2.name}</strong> venceu o combate com maestria!</p>`);
    } else {
        logs.push(`<p class="log-winner">🏆 VITORIOSO: <strong>${p1.name}</strong> dominou a arena e venceu!</p>`);
    }

    elements.logText.innerHTML = logs.join('');
    
    // Rola a página automaticamente de forma suave até o log da luta
    elements.battleLog.scrollIntoView({ behavior: 'smooth' });
}

// EVENT LISTENERS
elements.shinyBtn.addEventListener('click', () => {
    modoShiny = !modoShiny;
    if (modoShiny) {
        elements.shinyBtn.classList.add('active');
    } else {
        elements.shinyBtn.classList.remove('active');
    }
    if (dadosPokemonSalvos) {
        atualizarImagemFlipped(dadosPokemonSalvos);
    }
});

elements.cryBtn.addEventListener('click', () => {
    if (dadosPokemonSalvos && dadosPokemonSalvos.cries && dadosPokemonSalvos.cries.latest) {
        const somGrito = new Audio(dadosPokemonSalvos.cries.latest);
        somGrito.volume = 0.4;
        somGrito.play().catch(() => {});
    }
});

// Envia a carta do atual Pokémon para os slots de batalha sequencialmente
elements.battleSelectBtn.addEventListener('click', () => {
    if (!dadosPokemonSalvos) return;

    // Criamos uma cópia do Pokémon com as preferências atuais (ex: se é shiny)
    const clonePokemon = JSON.parse(JSON.stringify(dadosPokemonSalvos));
    clonePokemon.isShiny = modoShiny;

    if (!cartaSlot1) {
        cartaSlot1 = clonePokemon;
        atualizarVisualSlot(1, cartaSlot1);
    } else if (!cartaSlot2) {
        cartaSlot2 = clonePokemon;
        atualizarVisualSlot(2, cartaSlot2);
        elements.startBattleBtn.disabled = false; // Habilita o combate
    } else {
        // Se ambos já estavam cheios, reinicia colocando o novo no slot 1 e limpando o 2
        cartaSlot1 = clonePokemon;
        cartaSlot2 = null;
        atualizarVisualSlot(1, cartaSlot1);
        atualizarVisualSlot(2, null);
        elements.startBattleBtn.disabled = true;
        elements.battleLog.style.display = 'none';
    }
});

elements.startBattleBtn.addEventListener('click', executarLuta);
elements.searchButton.addEventListener('click', buscarPokemon);
elements.search.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') buscarPokemon();
});

elements.prevButton.addEventListener('click', anterior);
elements.nextButton.addEventListener('click', proximo);
if (elements.audioToggle) elements.audioToggle.addEventListener('click', toggleAudio);

// Carregamento Inicial
window.addEventListener('load', () => {
    fetchPokemon(pokemonAtual.id);
    
    const iframeElement = document.getElementById('bg-audio-sc');
    if (window.SC && iframeElement) {
        scWidget = SC.Widget(iframeElement);
        scWidget.bind(SC.Widget.Events.READY, () => {
            scWidget.setVolume(30);
        });
    }
});