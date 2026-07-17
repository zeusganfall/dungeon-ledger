/**
 * Pools of heroic names, titles, epithets, and classes for generating past and present characters.
 */

import { pick } from "../utils/math.js";

export const FIRST_NAMES = [
  "Roland", "Mira", "Kaelen", "Lyra", "Garrick", "Talia", "Boran", "Elysia",
  "Valen", "Sariel", "Brant", "Myra", "Doran", "Selene", "Ulfric", "Vesper"
];

export const TITLES = [
  "Sir", "Dame", "Lady", "Lord", "Brother", "Sister", "Seeker", "Wanderer"
];

export const EPITHETS = [
  "the Bold", "the Swift", "the Brave", "the Silent", "the Unbroken",
  "the Wise", "the Grim", "the Lost", "the Valiant", "the Cunning"
];

export const CLASSES = [
  "Warrior", "Rogue", "Mage", "Cleric", "Paladin", "Ranger", "Sorcerer", "Bard"
];

export function generateHeroName() {
  const r = Math.random();
  const first = pick(FIRST_NAMES);
  if (r < 0.5) {
    const title = pick(TITLES);
    return `${title} ${first}`;
  } else {
    const epithet = pick(EPITHETS);
    return `${first} ${epithet}`;
  }
}

export function generateHeroClass() {
  return pick(CLASSES);
}
