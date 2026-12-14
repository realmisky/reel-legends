// The fish of Reel Legends, Fish It-shaped: 13 species in 7 rarity tiers,
// drawn blind from the spot's pool at the bite. Nothing in the water tells
// you what is coming — ambient shadows are atmosphere only. Luck biases
// the draw toward the rare end (see rollSpecies); mutations, shiny and big
// are a second independent roll on every catch.
//
// Luck model (documented, ours — Fish It's formula is unpublished):
//   weight(species) = baseWeight x affinityNorm x spotTierBias
//                     x (1 + totalLuck/100) ^ (tierIndex x 0.25)
// At 0% luck the tier shares match the table below. At +300% luck the
// multipliers are 1 / 1.41 / 2 / 2.83 / 4 / 5.66 / 8, which puts Secret
// near 1 in 177 — chaseable in a day, never guaranteed.
export const RARITY = [
  { name: 'Common',    color: '#b8c4cc', share: 0.55,  odds: 2,    valueMult: 1,   difficulty: 20 },
  { name: 'Uncommon',  color: '#7dd87d', share: 0.25,  odds: 4,    valueMult: 3,   difficulty: 32 },
  { name: 'Rare',      color: '#5db8ff', share: 0.12,  odds: 8,    valueMult: 8,   difficulty: 45 },
  { name: 'Epic',      color: '#c77dff', share: 0.055, odds: 18,   valueMult: 20,  difficulty: 62 },
  { name: 'Legendary', color: '#ffb703', share: 0.018, odds: 55,   valueMult: 60,  difficulty: 90 },
  { name: 'Mythic',    color: '#ff5d5d', share: 0.006, odds: 170,  valueMult: 180, difficulty: 105 },
  { name: 'Secret',    color: '#ff7ad9', share: 0.001, odds: 1000, valueMult: 600, difficulty: 120, rainbow: true },
];
export const LUCK_TIER_EXPONENT = 0.25;

// Cast luck meter zones, symmetric Miss-Good-Amazing-Perfect-Amazing-Good-Miss
// across marker position 0..1. Release zone = cast luck bonus for that cast.
export const CAST_ZONES = [
  { name: 'MISS',    bonus: 0,   upTo: 0.16, color: '#8a9aa6' },
  { name: 'GOOD',    bonus: 25,  upTo: 0.34, color: '#7dd87d' },
  { name: 'AMAZING', bonus: 75,  upTo: 0.44, color: '#5db8ff' },
  { name: 'PERFECT', bonus: 150, upTo: 0.56, color: '#ffd23a' },
  { name: 'AMAZING', bonus: 75,  upTo: 0.66, color: '#5db8ff' },
  { name: 'GOOD',    bonus: 25,  upTo: 0.84, color: '#7dd87d' },
  { name: 'MISS',    bonus: 0,   upTo: 1.01, color: '#8a9aa6' },
];
export function castZoneAt(marker) {
  return CAST_ZONES.find((z) => marker < z.upTo) || CAST_ZONES[CAST_ZONES.length - 1];
}

// Mutations: second roll per catch, sell multiplier + palette swap for the
// reveal. Chances sum to ~8.6% before mutation-chance bonuses scale them.
export const MUTATIONS = [
  { id: 'stone',     name: 'Stone',     mult: 2.2, chance: 0.03,  colors: ['#5a5a5e', '#8a8a90', '#c8c8cc', '#4a4a4e'] },
  { id: 'albino',    name: 'Albino',    mult: 2.3, chance: 0.02,  colors: ['#e8d8dc', '#f6ecee', '#ffffff', '#e8a8b8'] },
  { id: 'gold',      name: 'Gold',      mult: 3.8, chance: 0.012, colors: ['#b87f10', '#ffd23a', '#fff3c4', '#e8a81c'] },
  { id: 'ghost',     name: 'Ghost',     mult: 3.5, chance: 0.01,  colors: ['#a8c8d8', '#dceef6', '#ffffff', '#8ab8cc'] },
  { id: 'lightning', name: 'Lightning', mult: 4.2, chance: 0.006, colors: ['#2a3a8a', '#5db8ff', '#e8f6ff', '#ffd23a'] },
  { id: 'midnight',  name: 'Midnight',  mult: 4.8, chance: 0.005, colors: ['#14101e', '#2e2440', '#6a5a8a', '#1e1830'] },
  { id: 'galaxy',    name: 'Galaxy',    mult: 6.5, chance: 0.003, colors: ['#241040', '#6a2a9a', '#c77dff', '#ff7ad9'] },
];
export const SHINY = { mult: 2.5, chance: 0.03 };
export const BIG = { weightMult: 1.8, chance: 0.03 };

// spots = affinity (relative pull inside the tier; normalized per tier so
// tier shares stay honest), times = light-phase affinity, archetype drives
// the fight, body picks a silhouette in fish-art.js, colors are
// [back, flank, belly, fin]. valueKg x kg x tier valueMult = base sell
// value before mutation/shiny. goldenOnly species leave the pool outside
// golden hour.
export const SPECIES = [
  {
    id: 'perch', name: 'Sunset Perch', rarity: 0,
    archetype: 'mixed', kg: [0.2, 0.9], cm: [14, 26], valueKg: 12,
    spots: { sunset: 1.3, reef: 1.0, misty: 0.8 }, times: { dawn: 1.1, day: 1.2, dusk: 1.0 },
    body: 'perch', pattern: 'bars',
    colors: ['#4a7a4a', '#9fc46a', '#e8f0c8', '#e88a3a'],
  },
  {
    id: 'bluegill', name: 'Copper Bluegill', rarity: 0,
    archetype: 'smooth', kg: [0.15, 0.7], cm: [12, 22], valueKg: 13,
    spots: { sunset: 1.2, reef: 0.8, misty: 1.1 }, times: { dawn: 1.0, day: 1.2, dusk: 1.1 },
    body: 'disc', pattern: 'gill',
    colors: ['#3a5a8a', '#c47a3a', '#f0d8a8', '#3a6a9a'],
  },
  {
    id: 'carp', name: 'Bubble Carp', rarity: 0,
    archetype: 'sinker', kg: [0.8, 3.2], cm: [30, 55], valueKg: 8,
    spots: { sunset: 1.0, reef: 0.8, misty: 1.3 }, times: { dawn: 1.2, day: 1.0, dusk: 1.1 },
    body: 'carp', pattern: 'scales',
    colors: ['#8a6a3a', '#c8a45a', '#f0e0b8', '#a8843f'],
  },
  {
    id: 'trout', name: 'Rainbow Trout', rarity: 1,
    archetype: 'dart', kg: [0.5, 2.4], cm: [28, 52], valueKg: 10,
    spots: { sunset: 0.8, reef: 1.3, misty: 1.0 }, times: { dawn: 1.2, day: 1.0, dusk: 1.1 },
    body: 'trout', pattern: 'rainbow',
    colors: ['#3a6a7a', '#e88aa8', '#f4f0e0', '#5a8a9a'],
  },
  {
    id: 'bass', name: 'Ember Bass', rarity: 1,
    archetype: 'mixed', kg: [0.7, 3.6], cm: [30, 58], valueKg: 10,
    spots: { sunset: 1.1, reef: 1.2, misty: 0.8 }, times: { dawn: 1.0, day: 1.2, dusk: 1.0 },
    body: 'bass', pattern: 'stripe',
    colors: ['#2f4a2f', '#6a9a4a', '#e0e8c0', '#c85a2a'],
  },
  {
    id: 'pike', name: 'Silver Pike', rarity: 1,
    archetype: 'dart', kg: [1.5, 6.5], cm: [55, 95], valueKg: 7,
    spots: { sunset: 0.9, reef: 1.2, misty: 1.0 }, times: { dawn: 1.0, day: 1.0, dusk: 1.1 },
    body: 'pike', pattern: 'spots',
    colors: ['#4a6a5a', '#a8c8b8', '#eef4ea', '#7aa88a'],
  },
  {
    id: 'catfish', name: 'Midnight Catfish', rarity: 2,
    archetype: 'sinker', kg: [2.0, 9.0], cm: [50, 105], valueKg: 7,
    spots: { sunset: 0.9, reef: 1.0, misty: 1.3 }, times: { dawn: 0.8, day: 0.8, dusk: 1.3 },
    body: 'catfish', pattern: 'mottle',
    colors: ['#2e2a3e', '#5a5470', '#b8b0c8', '#3e3852'],
  },
  {
    id: 'koi', name: 'Golden Koi', rarity: 2,
    archetype: 'smooth', kg: [1.2, 4.5], cm: [40, 75], valueKg: 9,
    spots: { sunset: 1.3, reef: 0.7, misty: 1.0 }, times: { dawn: 1.3, day: 1.0, dusk: 1.0 },
    body: 'carp', pattern: 'koi',
    colors: ['#e8930c', '#ffb703', '#fff3d6', '#fb8500'],
  },
  {
    id: 'eel', name: 'Starlight Eel', rarity: 3,
    archetype: 'dart', kg: [0.6, 2.2], cm: [60, 110], valueKg: 9,
    spots: { sunset: 0.7, reef: 1.1, misty: 1.3 }, times: { dawn: 0.8, day: 0.7, dusk: 1.4 },
    body: 'eel', pattern: 'stars',
    colors: ['#1e2a5e', '#3a5ac8', '#a8c8ff', '#ffd76a'],
  },
  {
    id: 'marlin', name: 'Golden Marlin', rarity: 3,
    archetype: 'dart', kg: [16, 42], cm: [180, 260], valueKg: 1.0,
    spots: { sunset: 1.3, reef: 1.1, misty: 0.5 }, times: { dawn: 1.1, day: 1.0, dusk: 1.3 },
    body: 'marlin', pattern: 'goldstripes',
    colors: ['#8a5a10', '#e8a81c', '#fff0c0', '#c47f12'],
  },
  {
    id: 'mossback', name: 'Old Mossback', rarity: 4,
    archetype: 'sinker', kg: [14, 22], cm: [130, 165], valueKg: 1.4,
    spots: { sunset: 0.7, reef: 1.0, misty: 1.4 }, times: { dawn: 1.1, day: 0.7, dusk: 1.3 },
    body: 'mossback', pattern: 'moss',
    colors: ['#2a3d2a', '#4a6a42', '#c8d0a8', '#38502f'],
  },
  {
    id: 'leviathan', name: 'Glass Leviathan', rarity: 5,
    archetype: 'sinker', kg: [30, 80], cm: [240, 360], valueKg: 0.6,
    spots: { sunset: 0.6, reef: 1.0, misty: 1.6 }, times: { dawn: 1.1, day: 0.8, dusk: 1.3 },
    body: 'eel', pattern: 'stars',
    colors: ['#b8d8e8', '#e8f6fc', '#ffffff', '#8ac8e0'],
  },
  {
    id: 'bloodmoon', name: 'Bloodmoon Koi', rarity: 6, goldenOnly: true,
    archetype: 'smooth', kg: [2.0, 6.0], cm: [55, 95], valueKg: 4.5,
    spots: { sunset: 1.2, reef: 0.8, misty: 1.4 }, times: { dawn: 1.4, day: 1.0, dusk: 1.4 },
    body: 'carp', pattern: 'koi',
    colors: ['#8a1020', '#e03040', '#ffe8d0', '#ffb703'],
  },
];
export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

/**
 * Pool weights for one spot/light/luck. Affinity is normalized inside each
 * tier (mean 1), so at 0% luck and no spot tier bias the tier shares are
 * exactly RARITY[].share; the spot's tierBias then bends the pool
 * (Misty = Mythic/Secret water, Reef = Epic/Legendary water).
 */
export function poolWeights(spot, phase, golden, totalLuck) {
  const luckFactor = Math.max(0.1, 1 + totalLuck / 100);
  const tierMean = RARITY.map((_, tier) => {
    const inTier = SPECIES.filter((s) => s.rarity === tier);
    const mean = inTier.reduce(
      (sum, s) => sum + (s.spots[spot.id] ?? 1) * (s.times[phase] ?? 1), 0,
    ) / Math.max(1, inTier.length);
    return mean || 1;
  });
  return SPECIES.map((sp) => {
    if (sp.goldenOnly && !golden) return { species: sp, weight: 0 };
    const count = SPECIES.filter((s) => s.rarity === sp.rarity).length;
    const affinity = ((sp.spots[spot.id] ?? 1) * (sp.times[phase] ?? 1)) / tierMean[sp.rarity];
    const bias = (spot.tierBias && spot.tierBias[sp.rarity]) || 1;
    const weight = (RARITY[sp.rarity].share / count) * affinity * bias
      * Math.pow(luckFactor, sp.rarity * LUCK_TIER_EXPONENT);
    return { species: sp, weight };
  });
}

/** Blind roll at the bite: one species from the spot pool, luck-biased. */
export function rollSpecies(rng, spot, phase, golden, totalLuck) {
  const pool = poolWeights(spot, phase, golden, totalLuck);
  const total = pool.reduce((s, p) => s + p.weight, 0);
  let roll = rng.next() * total;
  for (const p of pool) {
    roll -= p.weight;
    if (roll <= 0 && p.weight > 0) return p.species;
  }
  return pool[0].species;
}

/** Honest per-species odds at 0% luck (golden assumed so Secret is finite). */
export function speciesOdds(spot, phase, speciesId) {
  const pool = poolWeights(spot, phase, true, 0);
  const total = pool.reduce((s, p) => s + p.weight, 0);
  const entry = pool.find((p) => p.species.id === speciesId);
  if (!entry || entry.weight <= 0) return null;
  return Math.max(2, Math.round(total / entry.weight));
}

/**
 * Roll one landed fish: weight skews small, trophy rolls stretch it, then
 * mutation / shiny / big roll independently (bonuses are % chance added
 * multiplicatively: +20% mutation chance means each chance x1.2).
 * Sell value = kg x valueKg x tier valueMult x mutation x shiny.
 */
export function makeFish(rng, species, opts = {}) {
  const mutBonus = opts.mutationBonus || 0;
  const shinyBonus = opts.shinyBonus || 0;
  let t = Math.pow(rng.next(), 1.6);
  if (rng.chance(0.07)) t = 0.82 + rng.next() * 0.18;
  let kg = species.kg[0] + (species.kg[1] - species.kg[0]) * t;
  const cm = species.cm[0] + (species.cm[1] - species.cm[0]) * t;

  let mutation = null;
  let mutRoll = rng.next();
  for (const m of MUTATIONS) {
    const chance = m.chance * (1 + mutBonus / 100);
    if (mutRoll < chance) { mutation = m; break; }
    mutRoll -= chance;
  }
  const shiny = rng.chance(SHINY.chance * (1 + shinyBonus / 100));
  const big = rng.chance(BIG.chance);
  if (big) kg *= BIG.weightMult;

  const baseValue = Math.max(3, Math.round(
    kg * species.valueKg * RARITY[species.rarity].valueMult * (0.85 + rng.next() * 0.4),
  ));
  const value = Math.round(baseValue
    * (mutation ? mutation.mult : 1) * (shiny ? SHINY.mult : 1));
  const prefix = [big ? 'Big' : null, shiny ? 'Shiny' : null,
    mutation ? mutation.name : null].filter(Boolean).join(' ');
  return {
    species, kg, cm, value, baseValue,
    mutation: mutation ? mutation.id : null,
    mutationName: mutation ? mutation.name : null,
    mutationMult: mutation ? mutation.mult : 1,
    shiny, big, prefix,
    displayName: prefix ? `${prefix} ${species.name}` : species.name,
    trophy: t > 0.82, sizeT: t,
    difficulty: RARITY[species.rarity].difficulty,
  };
}

/** Species view with mutation palette swapped in, for reveal/fight art. */
export function fishArtSpecies(fish) {
  if (!fish || !fish.mutation) return fish ? fish.species : null;
  const m = MUTATIONS.find((x) => x.id === fish.mutation);
  return m ? { ...fish.species, colors: m.colors } : fish.species;
}

export function rarityOf(fish) {
  return RARITY[fish.species.rarity];
}
