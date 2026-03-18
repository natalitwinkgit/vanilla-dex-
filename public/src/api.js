/**
 * api.js — All PokéAPI fetch logic
 *
 * Uses async/await with a simple in-memory cache to avoid redundant requests.
 */

const BASE_URL = 'https://pokeapi.co/api/v2';

// Simple in-memory cache: url → data
const cache = new Map();

/**
 * Generic cached fetch helper
 * @param {string} url
 * @returns {Promise<any>}
 */
async function fetchCached(url) {
  if (cache.has(url)) {
    return cache.get(url);
  }
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  }
  const data = await res.json();
  cache.set(url, data);
  return data;
}

/**
 * Fetch a paginated list of Pokémon
 * @param {number} limit  - number to fetch
 * @param {number} offset - starting index
 * @returns {Promise<{ results: Array<{name: string, url: string}>, count: number }>}
 */
export async function fetchPokemonList(limit = 20, offset = 0) {
  return fetchCached(`${BASE_URL}/pokemon?limit=${limit}&offset=${offset}`);
}

/**
 * Fetch full Pokémon data by name or id
 * @param {string|number} nameOrId
 * @returns {Promise<PokemonData>}
 */
export async function fetchPokemon(nameOrId) {
  return fetchCached(`${BASE_URL}/pokemon/${nameOrId}`);
}

/**
 * Fetch Pokémon species data (for evolution chain URL + flavor text)
 * @param {string|number} nameOrId
 * @returns {Promise<SpeciesData>}
 */
export async function fetchPokemonSpecies(nameOrId) {
  return fetchCached(`${BASE_URL}/pokemon-species/${nameOrId}`);
}

/**
 * Fetch evolution chain by URL
 * @param {string} url
 * @returns {Promise<EvolutionChain>}
 */
export async function fetchEvolutionChain(url) {
  return fetchCached(url);
}

/**
 * Batch fetch Pokémon data for a list of basic entries
 * @param {Array<{name: string, url: string}>} entries
 * @returns {Promise<PokemonData[]>}
 */
export async function batchFetchPokemon(entries) {
  return Promise.all(entries.map(entry => fetchPokemon(entry.name)));
}

/**
 * Get the official artwork URL for a Pokémon id
 * @param {number} id
 * @returns {string}
 */
export function getArtworkUrl(id) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
}

/**
 * Get the animated/home sprite URL for a Pokémon id (fallback to official art)
 * @param {number} id
 * @returns {string}
 */
export function getSpriteUrl(id) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/${id}.png`;
}

/**
 * Flatten an evolution chain into an array of stages.
 * Each stage: { name, id, trigger, minLevel }
 *
 * @param {object} chain - chain.chain from the evolution chain API
 * @returns {Array<Array<{ name: string, id: number|null, trigger: string, minLevel: number|null }>>}
 */
export function flattenEvolutionChain(chain) {
  const stages = [];

  function traverse(node, stage = 0) {
    const name = node.species.name;
    // Extract id from species url
    const urlParts = node.species.url.split('/').filter(Boolean);
    const id = parseInt(urlParts[urlParts.length - 1], 10);

    if (!stages[stage]) stages[stage] = [];
    const evoDetails = node.evolution_details?.[0] || null;
    stages[stage].push({
      name,
      id,
      trigger: evoDetails?.trigger?.name || null,
      minLevel: evoDetails?.min_level || null,
      item: evoDetails?.item?.name || null,
    });

    if (node.evolves_to && node.evolves_to.length > 0) {
      node.evolves_to.forEach(child => traverse(child, stage + 1));
    }
  }

  traverse(chain);
  return stages;
}

/**
 * Extract English flavor text from a species
 * @param {object} species
 * @returns {string}
 */
export function getFlavorText(species) {
  const entry = species.flavor_text_entries?.find(
    e => e.language.name === 'en'
  );
  if (!entry) return '';
  // Clean up form feed and newline characters
  return entry.flavor_text.replace(/[\f\n\r]/g, ' ').replace(/\s+/g, ' ').trim();
}
