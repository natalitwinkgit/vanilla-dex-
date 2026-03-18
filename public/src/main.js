/**
 * main.js — App initialization & orchestration
 *
 * Responsibilities:
 *   - Fetch & cache Pokémon data
 *   - State management (plain JS objects)
 *   - Infinite scroll
 *   - Search / filter / sort
 *   - Modal / panel toggling
 *   - Favorites (localStorage)
 *   - Compare tool
 *   - Theme toggle
 *   - Event delegation
 */

import {
  fetchPokemonList,
  fetchPokemon,
  fetchPokemonSpecies,
  fetchEvolutionChain,
  batchFetchPokemon,
} from './api.js';

import {
  TYPE_COLORS,
  renderSkeletons,
  clearSkeletons,
  createPokemonCard,
  updateCardFavoriteState,
  renderTypeFilters,
  showNoResults,
  clearNoResults,
  renderModal,
  renderFavoritesPanel,
  updateCompareBar,
  renderCompareModal,
  updateFavCount,
  updateCompareCount,
} from './ui.js';

// ─────────────────────────────────────────────────────────────
//  Constants
// ─────────────────────────────────────────────────────────────

const GEN1_LIMIT = 151;
const PAGE_SIZE  = 20;

// ─────────────────────────────────────────────────────────────
//  App State
// ─────────────────────────────────────────────────────────────

/** @type {object[]} All loaded Pokémon data (up to 151) */
let allPokemon = [];

/** @type {number} How many Pokémon have been fetched so far */
let loadedCount = 0;

/** @type {boolean} Whether we're currently loading a batch */
let isLoading = false;

/** @type {boolean} Whether all Gen1 Pokémon are loaded */
let allLoaded = false;

/** @type {Set<number>} Favorite Pokémon IDs */
let favorites = new Set();

/** @type {object[]} Compare list (max 2 Pokémon data objects) */
let compareList = [];

/** @type {boolean} Whether compare mode is active */
let compareMode = false;

/** Current search query */
let searchQuery = '';

/** Current active type filter */
let activeType = 'all';

/** Current sort order */
let sortOrder = 'id-asc';

/** Whether to show only favorites */
let favoritesOnly = false;

/** All observed types across loaded Pokémon */
const observedTypes = new Set();

// ─────────────────────────────────────────────────────────────
//  DOM References
// ─────────────────────────────────────────────────────────────

const pokemonGrid      = document.getElementById('pokemonGrid');
const loadSentinel     = document.getElementById('loadSentinel');
const loadingIndicator = document.getElementById('loadingIndicator');
const endMessage       = document.getElementById('endMessage');
const resultsCount     = document.getElementById('resultsCount');
const searchInput      = document.getElementById('searchInput');
const clearSearchBtn   = document.getElementById('clearSearch');
const typeFiltersEl    = document.getElementById('typeFilters');
const sortSelect       = document.getElementById('sortSelect');
const favoritesOnly_el = document.getElementById('favoritesOnly');

// Header actions
const favoritesToggle  = document.getElementById('favoritesToggle');
const compareToggle    = document.getElementById('compareToggle');
const themeToggle      = document.getElementById('themeToggle');
const favCount         = document.getElementById('favCount');
const compareCount     = document.getElementById('compareCount');

// Detail modal
const modalOverlay     = document.getElementById('modalOverlay');
const modalContent     = document.getElementById('modalContent');
const modalClose       = document.getElementById('modalClose');

// Favorites panel
const favoritesPanel   = document.getElementById('favoritesPanel');
const favoritesClose   = document.getElementById('favoritesClose');
const favoritesGrid    = document.getElementById('favoritesGrid');
const favoritesEmpty   = document.getElementById('favoritesEmpty');

// Compare bar
const compareBar       = document.getElementById('compareBar');
const compareSlot1     = document.getElementById('compareSlot1');
const compareSlot2     = document.getElementById('compareSlot2');
const compareGo        = document.getElementById('compareGo');
const compareClear     = document.getElementById('compareClear');

// Compare modal
const compareOverlay   = document.getElementById('compareOverlay');
const compareContent   = document.getElementById('compareContent');
const compareClose     = document.getElementById('compareClose');

// ─────────────────────────────────────────────────────────────
//  localStorage helpers
// ─────────────────────────────────────────────────────────────

function loadFavorites() {
  try {
    const raw = localStorage.getItem('vd-favorites');
    if (raw) {
      const ids = JSON.parse(raw);
      favorites = new Set(ids.map(Number));
    }
  } catch { /* ignore */ }
}

function saveFavorites() {
  localStorage.setItem('vd-favorites', JSON.stringify([...favorites]));
}

function loadTheme() {
  const saved = localStorage.getItem('vd-theme');
  if (saved === 'light' || saved === 'dark') {
    document.documentElement.setAttribute('data-theme', saved);
  }
}

function saveTheme(theme) {
  localStorage.setItem('vd-theme', theme);
}

// ─────────────────────────────────────────────────────────────
//  Filtering / Sorting
// ─────────────────────────────────────────────────────────────

/**
 * Get the filtered + sorted list of Pokémon to display
 * @returns {object[]}
 */
function getFilteredPokemon() {
  let list = allPokemon.slice();

  // Favorites only
  if (favoritesOnly) {
    list = list.filter(p => favorites.has(p.id));
  }

  // Type filter
  if (activeType !== 'all') {
    list = list.filter(p => p.types.some(t => t.type.name === activeType));
  }

  // Search
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    list = list.filter(p =>
      p.name.includes(q) ||
      String(p.id).padStart(3, '0').includes(q) ||
      String(p.id).includes(q)
    );
  }

  // Sort
  list.sort((a, b) => {
    switch (sortOrder) {
      case 'id-asc':    return a.id - b.id;
      case 'id-desc':   return b.id - a.id;
      case 'name-asc':  return a.name.localeCompare(b.name);
      case 'name-desc': return b.name.localeCompare(a.name);
      default:          return a.id - b.id;
    }
  });

  return list;
}

// ─────────────────────────────────────────────────────────────
//  Rendering
// ─────────────────────────────────────────────────────────────

/**
 * Re-render the full grid with current filters/sort.
 * Only called when filters change, NOT on initial infinite scroll load.
 */
function renderGrid() {
  pokemonGrid.innerHTML = '';
  clearNoResults(pokemonGrid);

  const filtered = getFilteredPokemon();

  updateResultsCount(filtered.length);

  if (filtered.length === 0) {
    showNoResults(pokemonGrid, searchQuery);
    return;
  }

  const compareIdSet = new Set(compareList.map(p => p.id));
  const fragment = document.createDocumentFragment();
  filtered.forEach(pokemon => {
    const card = createPokemonCard(pokemon, favorites, compareIdSet);
    fragment.appendChild(card);
  });
  pokemonGrid.appendChild(fragment);
}

/**
 * Append newly-loaded Pokémon cards to the grid (used by infinite scroll)
 * @param {object[]} newPokemon
 */
function appendCards(newPokemon) {
  const compareIdSet = new Set(compareList.map(p => p.id));
  const fragment = document.createDocumentFragment();
  newPokemon.forEach(pokemon => {
    const card = createPokemonCard(pokemon, favorites, compareIdSet);
    fragment.appendChild(card);
  });
  pokemonGrid.appendChild(fragment);
  updateResultsCount(allPokemon.length);
}

function updateResultsCount(count) {
  const total = allLoaded ? GEN1_LIMIT : `${loadedCount}/${GEN1_LIMIT}`;
  const filterActive = searchQuery || activeType !== 'all' || favoritesOnly;
  if (filterActive) {
    resultsCount.textContent = `${count} Pokémon found`;
  } else {
    resultsCount.textContent = `${loadedCount} of ${GEN1_LIMIT} Pokémon loaded`;
  }
}

// ─────────────────────────────────────────────────────────────
//  Infinite Scroll / Data Loading
// ─────────────────────────────────────────────────────────────

async function loadNextBatch() {
  if (isLoading || allLoaded) return;

  isLoading = true;
  loadingIndicator.hidden = false;

  // Show skeletons only if no pokemon yet
  const isInitialLoad = allPokemon.length === 0;
  if (isInitialLoad) {
    renderSkeletons(pokemonGrid, PAGE_SIZE);
  }

  try {
    const remaining = GEN1_LIMIT - loadedCount;
    const limit = Math.min(PAGE_SIZE, remaining);
    const offset = loadedCount;

    const listData = await fetchPokemonList(limit, offset);
    const newPokemon = await batchFetchPokemon(listData.results);

    // Track types
    newPokemon.forEach(p => {
      p.types.forEach(t => observedTypes.add(t.type.name));
    });

    if (isInitialLoad) {
      clearSkeletons(pokemonGrid);
      // Render type filters now that we have data
      renderTypeFilters(typeFiltersEl, [...observedTypes], activeType);
    } else {
      // Update type filters if new types appeared
      renderTypeFilters(typeFiltersEl, [...observedTypes], activeType);
    }

    allPokemon.push(...newPokemon);
    loadedCount += newPokemon.length;

    if (loadedCount >= GEN1_LIMIT) {
      allLoaded = true;
    }

    // Only append to grid if no filter is active
    const filterActive = searchQuery || activeType !== 'all' || favoritesOnly;
    if (!filterActive) {
      appendCards(newPokemon);
    } else {
      // Re-render to apply existing filters on newly loaded data
      renderGrid();
    }

    if (allLoaded) {
      endMessage.hidden = false;
    }

    updateResultsCount(getFilteredPokemon().length);

  } catch (err) {
    console.error('Failed to load Pokémon batch:', err);
    clearSkeletons(pokemonGrid);
  } finally {
    isLoading = false;
    loadingIndicator.hidden = true;
  }
}

// ─────────────────────────────────────────────────────────────
//  Intersection Observer (infinite scroll)
// ─────────────────────────────────────────────────────────────

const scrollObserver = new IntersectionObserver(
  (entries) => {
    const entry = entries[0];
    if (entry.isIntersecting && !isLoading && !allLoaded) {
      loadNextBatch();
    }
  },
  { rootMargin: '300px' }
);

// ─────────────────────────────────────────────────────────────
//  Detail Modal
// ─────────────────────────────────────────────────────────────

async function openPokemonModal(id) {
  modalOverlay.hidden = false;
  document.body.style.overflow = 'hidden';
  modalContent.innerHTML = `
    <div style="padding: 60px; display: flex; flex-direction: column; align-items: center; gap: 16px;">
      <div class="spinner"></div>
      <p style="color: var(--text-muted); font-size: 0.9rem;">Loading Pokémon data…</p>
    </div>
  `;

  try {
    const [pokemon, species] = await Promise.all([
      fetchPokemon(id),
      fetchPokemonSpecies(id),
    ]);

    let evolutionChain = null;
    if (species.evolution_chain?.url) {
      evolutionChain = await fetchEvolutionChain(species.evolution_chain.url);
    }

    renderModal(modalContent, pokemon, species, evolutionChain, favorites);

    // Handle clicking on evolution items to navigate to that Pokémon
    modalContent.addEventListener('click', handleModalContentClick);

  } catch (err) {
    console.error('Failed to load Pokémon details:', err);
    modalContent.innerHTML = `
      <div style="padding: 60px; text-align: center; color: var(--text-muted);">
        <p>Failed to load Pokémon data.</p>
        <p style="font-size: 0.8rem; margin-top: 8px;">${err.message}</p>
      </div>
    `;
  }
}

function handleModalContentClick(e) {
  const item = e.target.closest('[data-action="open-pokemon"]');
  if (item) {
    const newId = parseInt(item.dataset.id, 10);
    openPokemonModal(newId);
  }
}

function closeModal() {
  modalOverlay.hidden = true;
  document.body.style.overflow = '';
  modalContent.removeEventListener('click', handleModalContentClick);
}

// ─────────────────────────────────────────────────────────────
//  Favorites
// ─────────────────────────────────────────────────────────────

function toggleFavorite(id) {
  if (favorites.has(id)) {
    favorites.delete(id);
  } else {
    favorites.add(id);
  }
  saveFavorites();
  updateFavCount(favCount, favorites.size);

  // Update card in grid
  updateCardFavoriteState(pokemonGrid, id, favorites.has(id));

  // If favorites panel is open, refresh it
  if (!favoritesPanel.hidden) {
    openFavoritesPanel();
  }

  // If favoritesOnly is on, re-render
  if (favoritesOnly) {
    renderGrid();
  }
}

function openFavoritesPanel() {
  const favPokemon = allPokemon.filter(p => favorites.has(p.id));
  renderFavoritesPanel(favoritesGrid, favoritesEmpty, favPokemon);
  favoritesPanel.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeFavoritesPanel() {
  favoritesPanel.hidden = true;
  document.body.style.overflow = '';
}

// ─────────────────────────────────────────────────────────────
//  Compare
// ─────────────────────────────────────────────────────────────

function toggleCompareMode() {
  compareMode = !compareMode;
  compareBar.hidden = !compareMode;

  if (!compareMode) {
    // Clear all compare selections
    clearCompare();
  } else {
    compareList = [];
    updateCompareBar(compareSlot1, compareSlot2, compareList, compareGo);
    updateCompareCount(compareCount, 0);
  }
}

function toggleCompareItem(pokemon) {
  const idx = compareList.findIndex(p => p.id === pokemon.id);
  if (idx !== -1) {
    // Already in list — remove
    compareList.splice(idx, 1);
  } else {
    if (compareList.length >= 2) {
      // Replace oldest
      compareList.shift();
    }
    compareList.push(pokemon);
  }

  updateCompareBar(compareSlot1, compareSlot2, compareList, compareGo);
  updateCompareCount(compareCount, compareList.length);

  // Update card states in grid
  const compareIdSet = new Set(compareList.map(p => p.id));
  pokemonGrid.querySelectorAll('.poke-card').forEach(card => {
    const cardId = parseInt(card.dataset.id, 10);
    const btn = card.querySelector('.card-fav-btn[data-action="compare"]');
    if (!btn) return;
    const isActive = compareIdSet.has(cardId);
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
    const svg = btn.querySelector('svg');
    if (svg) svg.setAttribute('fill', isActive ? 'currentColor' : 'none');
  });
}

function clearCompare() {
  compareList = [];
  compareMode = false;
  compareBar.hidden = true;
  updateCompareCount(compareCount, 0);
  // Clear all compare card states
  pokemonGrid.querySelectorAll('.card-fav-btn[data-action="compare"]').forEach(btn => {
    btn.classList.remove('active');
    btn.setAttribute('aria-pressed', 'false');
    const svg = btn.querySelector('svg');
    if (svg) svg.setAttribute('fill', 'none');
  });
}

function openCompareModal() {
  if (compareList.length < 2) return;
  renderCompareModal(compareContent, compareList[0], compareList[1]);
  compareOverlay.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeCompareModal() {
  compareOverlay.hidden = true;
  document.body.style.overflow = '';
}

// ─────────────────────────────────────────────────────────────
//  Theme Toggle
// ─────────────────────────────────────────────────────────────

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  saveTheme(next);
}

// ─────────────────────────────────────────────────────────────
//  Event Delegation — Grid
// ─────────────────────────────────────────────────────────────

pokemonGrid.addEventListener('click', async (e) => {
  // Prevent propagation to card click if button was clicked
  const favBtn = e.target.closest('[data-action="favorite"]');
  if (favBtn) {
    e.stopPropagation();
    const id = parseInt(favBtn.dataset.id, 10);
    toggleFavorite(id);
    return;
  }

  const compareBtn = e.target.closest('[data-action="compare"]');
  if (compareBtn) {
    e.stopPropagation();
    const id = parseInt(compareBtn.dataset.id, 10);
    const pokemon = allPokemon.find(p => p.id === id);
    if (pokemon) {
      if (!compareMode) {
        compareMode = true;
        compareBar.hidden = false;
      }
      toggleCompareItem(pokemon);
    }
    return;
  }

  // Card click → open modal
  const card = e.target.closest('.poke-card');
  if (card) {
    const id = parseInt(card.dataset.id, 10);
    openPokemonModal(id);
  }
});

// Keyboard: Enter/Space on card
pokemonGrid.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    const card = e.target.closest('.poke-card');
    if (card && e.target === card) {
      e.preventDefault();
      const id = parseInt(card.dataset.id, 10);
      openPokemonModal(id);
    }
  }
});

// ─────────────────────────────────────────────────────────────
//  Event Listeners — Controls
// ─────────────────────────────────────────────────────────────

// Live search
let searchDebounce;
searchInput.addEventListener('input', () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    searchQuery = searchInput.value.trim().toLowerCase();
    clearSearchBtn.hidden = !searchQuery;
    renderGrid();
  }, 200);
});

clearSearchBtn.addEventListener('click', () => {
  searchInput.value = '';
  searchQuery = '';
  clearSearchBtn.hidden = true;
  renderGrid();
  searchInput.focus();
});

// Type filter
typeFiltersEl.addEventListener('click', (e) => {
  const btn = e.target.closest('.type-btn');
  if (!btn) return;

  typeFiltersEl.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  activeType = btn.dataset.type;
  renderGrid();
});

// Sort
sortSelect.addEventListener('change', () => {
  sortOrder = sortSelect.value;
  renderGrid();
});

// Favorites only
favoritesOnly_el.addEventListener('change', () => {
  favoritesOnly = favoritesOnly_el.checked;
  renderGrid();
});

// ─────────────────────────────────────────────────────────────
//  Event Listeners — Header
// ─────────────────────────────────────────────────────────────

themeToggle.addEventListener('click', toggleTheme);
favoritesToggle.addEventListener('click', openFavoritesPanel);
compareToggle.addEventListener('click', toggleCompareMode);

// ─────────────────────────────────────────────────────────────
//  Event Listeners — Modal
// ─────────────────────────────────────────────────────────────

modalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});

// ─────────────────────────────────────────────────────────────
//  Event Listeners — Favorites Panel
// ─────────────────────────────────────────────────────────────

favoritesClose.addEventListener('click', closeFavoritesPanel);
favoritesPanel.addEventListener('click', (e) => {
  // Click on overlay background
  if (e.target === favoritesPanel) {
    closeFavoritesPanel();
    return;
  }

  // Unfavorite button
  const removeBtn = e.target.closest('[data-action="unfavorite"]');
  if (removeBtn) {
    const id = parseInt(removeBtn.dataset.id, 10);
    toggleFavorite(id);
    return;
  }

  // Mini card click → open modal
  const miniCard = e.target.closest('.mini-card');
  if (miniCard && !e.target.closest('[data-action]')) {
    const id = parseInt(miniCard.dataset.id, 10);
    closeFavoritesPanel();
    openPokemonModal(id);
  }
});

// ─────────────────────────────────────────────────────────────
//  Event Listeners — Compare
// ─────────────────────────────────────────────────────────────

compareGo.addEventListener('click', openCompareModal);
compareClear.addEventListener('click', clearCompare);

compareClose.addEventListener('click', closeCompareModal);
compareOverlay.addEventListener('click', (e) => {
  if (e.target === compareOverlay) closeCompareModal();
});

// ─────────────────────────────────────────────────────────────
//  Keyboard shortcuts
// ─────────────────────────────────────────────────────────────

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!compareOverlay.hidden) { closeCompareModal(); return; }
    if (!modalOverlay.hidden)   { closeModal(); return; }
    if (!favoritesPanel.hidden) { closeFavoritesPanel(); return; }
  }
  // Focus search on "/" key
  if (e.key === '/' && document.activeElement !== searchInput) {
    e.preventDefault();
    searchInput.focus();
  }
});

// ─────────────────────────────────────────────────────────────
//  Init
// ─────────────────────────────────────────────────────────────

async function init() {
  loadFavorites();
  loadTheme();
  updateFavCount(favCount, favorites.size);
  updateCompareCount(compareCount, 0);

  // Start observing the sentinel for infinite scroll
  scrollObserver.observe(loadSentinel);

  // Initial batch load
  await loadNextBatch();
}

init();
