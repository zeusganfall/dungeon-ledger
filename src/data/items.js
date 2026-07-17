/**
 * Weapon, armor, and potion definitions.
 */

export const WEAPONS = [
  { name: "Rusty Dagger", atk: 2 },
  { name: "Short Sword", atk: 4 },
  { name: "Iron Sword", atk: 6 },
  { name: "War Axe", atk: 9 },
  { name: "Steel Longsword", atk: 12 },
  { name: "Enchanted Blade", atk: 16 },
  { name: "Dragon Fang", atk: 22 },
  { name: "Godslayer Edge", atk: 29 },
];

export const ARMORS = [
  { name: "Cloth Rags", def: 1 },
  { name: "Leather Vest", def: 2 },
  { name: "Studded Leather", def: 4 },
  { name: "Chainmail", def: 6 },
  { name: "Reinforced Plate", def: 9 },
  { name: "Dragonscale Mail", def: 13 },
  { name: "Runed Aegis Plate", def: 18 },
  { name: "Aegis of the First King", def: 24 },
];

export const POTIONS = [
  { name: "Minor Healing Potion", heal: 20, desc: "Mends light wounds." },
  { name: "Healing Potion", heal: 40, desc: "Mends serious wounds." },
  { name: "Greater Healing Potion", heal: 75, desc: "Knits flesh and bone." },
  { name: "Elixir of Vigor", heal: 9999, desc: "Restores you fully." },
];
