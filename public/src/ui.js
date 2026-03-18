/**
 * ui.js — All DOM manipulation & rendering functions
 *
 * Pure functions that take data and produce HTML/mutate DOM.
 * No API calls here.
 */

import { getArtworkUrl, flattenEvolutionChain, getFlavorText } from './api.js';

// ─────────────────────────────────────────────────────────────
//  Type color map
// ─────────────────────────────────────────────────────────────

export const TYPE_COLORS = {
  normal:   '#A8A77A',
  fire:     '#EE8130',
  water:    '#6390F0',
  electric: '#F7D02C',
  grass:    '#7AC74C',
  ice:      '#96D9D6',
  fighting: '#C22E28',
  poison:   '#A33EA1',
  ground:   '#E2BF65',
  flying:   '#A98FF3',
  psychic:  '#F95587',
  bug:      '#A6B91A',
  rock:     '#B6A136',
  ghost:    '#735797',
  dragon:   '#6F35FC',
  dark:     '#705746',
  steel:    '#B7B7CE',
  fairy:    '#D685AD',
};

// ─────────────────────────────────────────────────────────────
//  Stat helpers
// ─────────────────────────────────────────────────────────────

const STAT_NAMES = {
  hp:               'HP',
  attack:           'Attack',
  defense:          'Defense',
  'special-attack':  'Sp. Atk',
  'special-defense': 'Sp. Def',
  speed:            'Speed',
};

function statColor(value) {
  if (value >= 110) return '#4CAF50';
  if (value >= 80)  return '#8BC34A';
  if (value >= 60)  return '#FFC107';
  if (value >= 40)  return '#FF9800';
  return '#F44336';
}

// ─────────────────────────────────────────────────────────────
//  Skeleton Cards
// ─────────────────────────────────────────────────────────────

/**
 * Render N skeleton placeholder cards into the grid
 * @param {HTMLElement} grid
 * @param {number} count
 */
export function renderSkeletons(grid, count = 20) {
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'skeleton-card';
    fragment.appendChild(el);
  }
  grid.appendChild(fragment);
}

/**
 * Remove all skeleton cards from grid
 * @param {HTMLElement} grid
 */
export function clearSkeletons(grid) {
  const skeletons = grid.querySelectorAll('.skeleton-card');
  skeletons.forEach(s => s.remove());
}

// ─────────────────────────────────────────────────────────────
//  Pokémon Card
// ─────────────────────────────────────────────────────────────

/**
 * Create a Pokémon card element
 * @param {object} pokemon - Full Pokémon API data
 * @param {Set<number>} favorites - Set of favorited IDs
 * @param {Set<number>} compareList - Set of compare-selected IDs
 * @returns {HTMLElement}
 */
export function createPokemonCard(pokemon, favorites, compareList) {
  const id = pokemon.id;
  const name = pokemon.name;
  const types = pokemon.types.map(t => t.type.name);
  const primaryType = types[0];
  const typeColor = TYPE_COLORS[primaryType] || '#888';
  const artUrl = getArtworkUrl(id);
  const isFav = favorites.has(id);
  const isComparing = compareList.has(id);

  const card = document.createElement('article');
  card.className = 'poke-card';
  card.dataset.id = id;
  card.dataset.name = name;
  card.dataset.types = types.join(',');
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', `View details for ${name}`);

  card.innerHTML = `
    <div class="card-bg" style="background: radial-gradient(circle at 70% 30%, ${typeColor}, transparent 70%)"></div>
    <div class="card-bg-circle" style="background: ${typeColor}"></div>
    <div class="card-header">
      <span class="card-id">#${String(id).padStart(3, '0')}</span>
      <div class="card-actions">
        <button
          class="card-fav-btn compare-btn ${isComparing ? 'active' : ''}"
          data-action="compare"
          data-id="${id}"
          title="Add to compare"
          aria-label="${isComparing ? 'Remove from compare' : 'Add to compare'}"
          aria-pressed="${isComparing}"
        >
          <svg viewBox="0 0 24 24" fill="${isComparing ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="8" height="18" rx="1"/>
            <rect x="13" y="3" width="8" height="18" rx="1"/>
          </svg>
        </button>
        <button
          class="card-fav-btn ${isFav ? 'active' : ''}"
          data-action="favorite"
          data-id="${id}"
          title="${isFav ? 'Remove from favorites' : 'Add to favorites'}"
          aria-label="${isFav ? 'Remove from favorites' : 'Add to favorites'}"
          aria-pressed="${isFav}"
        >
          <svg viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
        </button>
      </div>
    </div>
    <div class="card-image-wrapper">
      <img
        class="card-image"
        src="${artUrl}"
        alt="${name}"
        loading="lazy"
        decoding="async"
        width="120"
        height="120"
      />
    </div>
    <div class="card-footer">
      <p class="card-name">${name}</p>
      <div class="card-types">
        ${types.map(t => `
          <span class="type-tag" style="background: ${TYPE_COLORS[t] || '#888'}">${t}</span>
        `).join('')}
      </div>
    </div>
  `;

  return card;
}

/**
 * Update the favorite button state on an existing card
 * @param {HTMLElement} grid
 * @param {number} id
 * @param {boolean} isFav
 */
export function updateCardFavoriteState(grid, id, isFav) {
  const card = grid.querySelector(`.poke-card[data-id="${id}"]`);
  if (!card) return;
  const btn = card.querySelector('.card-fav-btn[data-action="favorite"]');
  if (!btn) return;
  btn.classList.toggle('active', isFav);
  btn.setAttribute('aria-pressed', String(isFav));
  btn.setAttribute('title', isFav ? 'Remove from favorites' : 'Add to favorites');
  const svg = btn.querySelector('svg');
  if (svg) svg.setAttribute('fill', isFav ? 'currentColor' : 'none');
}

/**
 * Update the compare button state on an existing card
 * @param {HTMLElement} grid
 * @param {number} id
 * @param {boolean} isComparing
 */
export function updateCardCompareState(grid, id, isComparing) {
  const card = grid.querySelector(`.poke-card[data-id="${id}"]`);
  if (!card) return;
  const btn = card.querySelector('.card-fav-btn[data-action="compare"]');
  if (!btn) return;
  btn.classList.toggle('active', isComparing);
  btn.setAttribute('aria-pressed', String(isComparing));
  const svg = btn.querySelector('svg');
  if (svg) svg.setAttribute('fill', isComparing ? 'currentColor' : 'none');
}

// ─────────────────────────────────────────────────────────────
//  Type Filter Buttons
// ─────────────────────────────────────────────────────────────

/**
 * Render all type filter buttons from a types array
 * @param {HTMLElement} container
 * @param {string[]} types
 * @param {string} activeType
 */
export function renderTypeFilters(container, types, activeType = 'all') {
  // Keep "All" button, add the rest
  const existingBtns = container.querySelectorAll('.type-btn[data-type]:not([data-type="all"])');
  existingBtns.forEach(b => b.remove());

  types.sort().forEach(type => {
    const btn = document.createElement('button');
    btn.className = `type-btn ${activeType === type ? 'active' : ''}`;
    btn.dataset.type = type;
    btn.textContent = type;
    container.appendChild(btn);
  });
}

// ─────────────────────────────────────────────────────────────
//  "No results" placeholder
// ─────────────────────────────────────────────────────────────

export function showNoResults(grid, query = '') {
  clearNoResults(grid);
  const el = document.createElement('div');
  el.className = 'no-results';
  el.innerHTML = `
    <span class="no-results-icon">&#x26A0;&#xFE0F;</span>
    <p>No Pokémon found${query ? ` for "${query}"` : ''}.</p>
    <small>Try a different name or clear the filters.</small>
  `;
  grid.appendChild(el);
}

export function clearNoResults(grid) {
  const el = grid.querySelector('.no-results');
  if (el) el.remove();
}

// ─────────────────────────────────────────────────────────────
//  Detail Modal
// ─────────────────────────────────────────────────────────────

/**
 * Render content into the detail modal
 * @param {HTMLElement} contentEl
 * @param {object} pokemon - Full Pokémon data
 * @param {object} species - Species data
 * @param {object} evolutionChain - Evolution chain data
 * @param {Set<number>} favorites
 */
export function renderModal(contentEl, pokemon, species, evolutionChain, favorites) {
  const id = pokemon.id;
  const name = pokemon.name;
  const types = pokemon.types.map(t => t.type.name);
  const primaryType = types[0];
  const typeColor = TYPE_COLORS[primaryType] || '#888';
  const artUrl = getArtworkUrl(id);
  const isFav = favorites.has(id);

  const heightM = (pokemon.height / 10).toFixed(1);
  const weightKg = (pokemon.weight / 10).toFixed(1);
  const flavorText = getFlavorText(species);

  // Stats
  const statsHtml = pokemon.stats.map(s => {
    const statKey = s.stat.name;
    const val = s.base_stat;
    const pct = Math.min(100, (val / 255) * 100).toFixed(1);
    const color = statColor(val);
    return `
      <div class="stat-row">
        <span class="stat-name">${STAT_NAMES[statKey] || statKey}</span>
        <span class="stat-value">${val}</span>
        <div class="stat-bar-bg">
          <div
            class="stat-bar-fill"
            data-width="${pct}"
            style="background: ${color}; width: 0%"
          ></div>
        </div>
      </div>
    `;
  }).join('');

  // Abilities
  const abilitiesHtml = pokemon.abilities.map(a => `
    <span class="ability-tag ${a.is_hidden ? 'hidden-ability' : ''}">
      ${a.ability.name.replace(/-/g, ' ')}
    </span>
  `).join('');

  // Evolution chain
  const evoHtml = renderEvolutionChain(evolutionChain, id);

  contentEl.innerHTML = `
    <div class="modal-hero" style="background: linear-gradient(135deg, color-mix(in srgb, ${typeColor} 30%, var(--bg-modal)), var(--bg-modal))">
      <div class="modal-hero-bg" style="background: radial-gradient(circle at 80% 20%, ${typeColor}, transparent 60%)"></div>
      <img class="modal-hero-art" src="${artUrl}" alt="${name}" width="140" height="140" />
      <div class="modal-hero-info">
        <p class="modal-pokemon-id">#${String(id).padStart(3, '0')}</p>
        <h2 class="modal-pokemon-name" id="modalPokemonName">${name}</h2>
        <div class="modal-types">
          ${types.map(t => `
            <span class="modal-type-tag" style="background: ${TYPE_COLORS[t] || '#888'}">${t}</span>
          `).join('')}
        </div>
        <div class="modal-measurements">
          <div class="modal-measure">
            <strong>${heightM} m</strong>Height
          </div>
          <div class="modal-measure">
            <strong>${weightKg} kg</strong>Weight
          </div>
        </div>
      </div>
    </div>
    <div class="modal-body">
      ${flavorText ? `<p style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.7; font-style: italic;">"${flavorText}"</p>` : ''}

      <div>
        <p class="modal-section-title">Base Stats</p>
        <div class="stats-list">${statsHtml}</div>
      </div>

      <div>
        <p class="modal-section-title">Abilities</p>
        <div class="abilities-list">${abilitiesHtml}</div>
      </div>

      <div>
        <p class="modal-section-title">Evolution Chain</p>
        <div class="evolution-chain" id="evoChain">${evoHtml}</div>
      </div>
    </div>
  `;

  // Animate stat bars on next frame
  requestAnimationFrame(() => {
    const fills = contentEl.querySelectorAll('.stat-bar-fill[data-width]');
    fills.forEach(fill => {
      fill.style.width = fill.dataset.width + '%';
    });
  });
}

/**
 * Render evolution chain HTML
 * @param {object|null} chainData - Full chain data from API
 * @param {number} currentId - Currently viewed Pokémon's ID
 * @returns {string} HTML string
 */
function renderEvolutionChain(chainData, currentId) {
  if (!chainData) return '<p style="color: var(--text-muted); font-size: 0.85rem;">Evolution data unavailable.</p>';

  try {
    const stages = flattenEvolutionChain(chainData.chain);

    if (stages.length <= 1 && stages[0]?.length <= 1) {
      return '<p style="color: var(--text-muted); font-size: 0.85rem;">Does not evolve.</p>';
    }

    let html = '';
    stages.forEach((stage, stageIdx) => {
      if (stageIdx > 0) {
        // Arrow between stages
        const firstInStage = stage[0];
        let label = '';
        if (firstInStage.minLevel) label = `Lv. ${firstInStage.minLevel}`;
        else if (firstInStage.item) label = firstInStage.item.replace(/-/g, ' ');
        else if (firstInStage.trigger) label = firstInStage.trigger.replace(/-/g, ' ');

        html += `
          <div class="evo-arrow">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
            ${label ? `<span class="evo-arrow-label">${label}</span>` : ''}
          </div>
        `;
      }

      // Multiple branched evolutions in same stage
      if (stage.length > 1) {
        html += `<div style="display: flex; flex-direction: column; gap: 8px;">`;
      }

      stage.forEach(evo => {
        const isCurrent = evo.id === currentId;
        const evoArt = getArtworkUrl(evo.id);
        html += `
          <div class="evo-item ${isCurrent ? 'current' : ''}" data-action="open-pokemon" data-id="${evo.id}" data-name="${evo.name}">
            <img src="${evoArt}" alt="${evo.name}" width="72" height="72" loading="lazy" />
            <span class="evo-item-name">${evo.name}</span>
            <span class="evo-item-id">#${String(evo.id).padStart(3, '0')}</span>
          </div>
        `;
      });

      if (stage.length > 1) {
        html += `</div>`;
      }
    });

    return html;
  } catch {
    return '<p style="color: var(--text-muted); font-size: 0.85rem;">Evolution data unavailable.</p>';
  }
}

// ─────────────────────────────────────────────────────────────
//  Favorites Panel
// ─────────────────────────────────────────────────────────────

/**
 * Render favorites grid
 * @param {HTMLElement} grid
 * @param {HTMLElement} emptyEl
 * @param {object[]} pokemonList - array of full Pokémon data
 */
export function renderFavoritesPanel(grid, emptyEl, pokemonList) {
  grid.innerHTML = '';

  if (pokemonList.length === 0) {
    emptyEl.hidden = false;
    return;
  }

  emptyEl.hidden = true;
  const fragment = document.createDocumentFragment();

  pokemonList.forEach(pokemon => {
    const id = pokemon.id;
    const name = pokemon.name;
    const artUrl = getArtworkUrl(id);
    const types = pokemon.types.map(t => t.type.name);
    const typeColor = TYPE_COLORS[types[0]] || '#888';

    const card = document.createElement('div');
    card.className = 'mini-card';
    card.dataset.id = id;
    card.style.borderColor = `color-mix(in srgb, ${typeColor} 40%, var(--border-color))`;
    card.innerHTML = `
      <button class="mini-card-remove" data-action="unfavorite" data-id="${id}" aria-label="Remove ${name} from favorites">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
      <img src="${artUrl}" alt="${name}" width="64" height="64" loading="lazy" />
      <p class="mini-card-name">${name}</p>
      <p class="mini-card-id">#${String(id).padStart(3, '0')}</p>
    `;
    fragment.appendChild(card);
  });

  grid.appendChild(fragment);
}

// ─────────────────────────────────────────────────────────────
//  Compare Panel & Modal
// ─────────────────────────────────────────────────────────────

/**
 * Update the compare bar slots
 * @param {HTMLElement} slot1
 * @param {HTMLElement} slot2
 * @param {object[]} compareItems - up to 2 Pokémon data objects
 * @param {HTMLElement} goBtn
 */
export function updateCompareBar(slot1, slot2, compareItems, goBtn) {
  const slots = [slot1, slot2];
  slots.forEach((slot, idx) => {
    const pokemon = compareItems[idx];
    if (pokemon) {
      const artUrl = getArtworkUrl(pokemon.id);
      slot.classList.remove('empty');
      slot.classList.add('filled');
      slot.innerHTML = `
        <img src="${artUrl}" alt="${pokemon.name}" width="32" height="32" />
        <span>${pokemon.name}</span>
      `;
    } else {
      slot.classList.remove('filled');
      slot.classList.add('empty');
      slot.innerHTML = `<span>Slot ${idx + 1}</span>`;
    }
  });

  goBtn.disabled = compareItems.length < 2;
}

/**
 * Render the comparison modal content
 * @param {HTMLElement} contentEl
 * @param {object} p1 - Pokémon data 1
 * @param {object} p2 - Pokémon data 2
 */
export function renderCompareModal(contentEl, p1, p2) {
  const art1 = getArtworkUrl(p1.id);
  const art2 = getArtworkUrl(p2.id);

  const types1 = p1.types.map(t => t.type.name);
  const types2 = p2.types.map(t => t.type.name);

  const statKeys = ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'];

  function getStat(pokemon, key) {
    const s = pokemon.stats.find(s => s.stat.name === key);
    return s ? s.base_stat : 0;
  }

  const statsHtml = statKeys.map(key => {
    const v1 = getStat(p1, key);
    const v2 = getStat(p2, key);
    const pct1 = Math.min(100, (v1 / 255) * 100).toFixed(1);
    const pct2 = Math.min(100, (v2 / 255) * 100).toFixed(1);
    const color1 = statColor(v1);
    const color2 = statColor(v2);

    let cls1, cls2;
    if (v1 > v2) { cls1 = 'stat-winner'; cls2 = 'stat-loser'; }
    else if (v2 > v1) { cls1 = 'stat-loser'; cls2 = 'stat-winner'; }
    else { cls1 = 'stat-tie'; cls2 = 'stat-tie'; }

    return `
      <div class="compare-stat-row">
        <div>
          <div class="compare-stat-bar left">
            <div class="compare-stat-bar-fill" data-width="${pct1}" style="background: ${color1}; width: 0%"></div>
          </div>
          <div class="compare-stat-value-left ${cls1}">${v1}</div>
        </div>
        <div class="compare-stat-name">${STAT_NAMES[key] || key}</div>
        <div>
          <div class="compare-stat-bar">
            <div class="compare-stat-bar-fill" data-width="${pct2}" style="background: ${color2}; width: 0%"></div>
          </div>
          <div class="compare-stat-value-right ${cls2}">${v2}</div>
        </div>
      </div>
    `;
  }).join('');

  const total1 = statKeys.reduce((s, k) => s + getStat(p1, k), 0);
  const total2 = statKeys.reduce((s, k) => s + getStat(p2, k), 0);
  const totalCls1 = total1 > total2 ? 'stat-winner' : total1 < total2 ? 'stat-loser' : 'stat-tie';
  const totalCls2 = total2 > total1 ? 'stat-winner' : total2 < total1 ? 'stat-loser' : 'stat-tie';

  contentEl.innerHTML = `
    <div class="compare-header">
      <h2>Pokémon Comparison</h2>
    </div>
    <div class="compare-grid">
      <div class="compare-poke-hero">
        <img class="compare-poke-img" src="${art1}" alt="${p1.name}" />
        <p class="compare-poke-name">${p1.name}</p>
        <p class="compare-poke-id">#${String(p1.id).padStart(3, '0')}</p>
        <div style="display: flex; gap: 6px; justify-content: center; flex-wrap: wrap; margin-top: 6px;">
          ${types1.map(t => `<span class="modal-type-tag" style="background: ${TYPE_COLORS[t]}">${t}</span>`).join('')}
        </div>
      </div>
      <div class="compare-divider">VS</div>
      <div class="compare-poke-hero">
        <img class="compare-poke-img" src="${art2}" alt="${p2.name}" />
        <p class="compare-poke-name">${p2.name}</p>
        <p class="compare-poke-id">#${String(p2.id).padStart(3, '0')}</p>
        <div style="display: flex; gap: 6px; justify-content: center; flex-wrap: wrap; margin-top: 6px;">
          ${types2.map(t => `<span class="modal-type-tag" style="background: ${TYPE_COLORS[t]}">${t}</span>`).join('')}
        </div>
      </div>
    </div>
    <div class="compare-stats">
      ${statsHtml}
      <div class="compare-stat-row" style="border-top: 1px solid var(--border-color); padding-top: 12px; margin-top: 4px;">
        <div>
          <div class="compare-stat-value-left ${totalCls1}" style="font-size: 1rem;">${total1}</div>
        </div>
        <div class="compare-stat-name">TOTAL</div>
        <div>
          <div class="compare-stat-value-right ${totalCls2}" style="font-size: 1rem;">${total2}</div>
        </div>
      </div>
    </div>
  `;

  // Animate bars
  requestAnimationFrame(() => {
    const fills = contentEl.querySelectorAll('.compare-stat-bar-fill[data-width]');
    fills.forEach(fill => {
      fill.style.width = fill.dataset.width + '%';
    });
  });
}

// ─────────────────────────────────────────────────────────────
//  Misc helpers
// ─────────────────────────────────────────────────────────────

/**
 * Update favorites count badge
 */
export function updateFavCount(el, count) {
  el.textContent = count;
  el.dataset.count = count;
}

/**
 * Update compare count badge
 */
export function updateCompareCount(el, count) {
  el.textContent = count;
  el.dataset.count = count;
}
