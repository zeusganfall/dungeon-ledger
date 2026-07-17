/**
 * Monster definition pools and monster generation.
 */

import { rand, randi, pick, clamp } from "../utils/math.js";

export const MONSTER_POOLS = [
  ["Sewer Rat", "Giant Rat", "Cave Spider", "Goblin Grunt", "Goblin Archer", "Bandit Thug"],
  ["Skeleton", "Skeleton Archer", "Shambling Zombie", "Orc Grunt", "Goblin Shaman", "Rabid Wolf"],
  ["Orc Brute", "Dark Cultist", "Wraith", "Venomous Serpent", "Ghoul", "Bandit Captain"],
  ["Troll Whelp", "Ogre", "Dark Knight", "Vampire Bat Swarm", "Stone Golem", "Shadow Assassin"],
  ["Wyvern", "Lich Acolyte", "Blood Knight", "Chimera", "Frost Wraith", "Iron Revenant"],
  ["Abyssal Hound", "Doom Knight", "Void Stalker", "Nightmare Construct", "Soul Reaver", "Ashen Colossus"],
];

export const BOSS_NAMES = {
  5: "Grukthar, the Goblin King",
  10: "Malrik, Lord of Bones",
  15: "Bruthok, the Orc Warlord",
  20: "Thessaly, the Vampire Countess",
  25: "Karnathax, the Troll Chieftain",
  30: "The Hollow Lich",
  35: "Ashkarion, Herald of Ruin",
  40: "The Devourer of Names",
};

export function makeMonster(floor, boss) {
  if (boss) {
    const nameKey = Object.keys(BOSS_NAMES)
      .map(Number)
      .filter((k) => k <= floor)
      .sort((a, b) => b - a)[0];
    let name = BOSS_NAMES[floor] || BOSS_NAMES[nameKey] || `The Nameless Horror, Lv.${floor}`;
    if (!BOSS_NAMES[floor] && nameKey) {
      name = `${BOSS_NAMES[nameKey]} (Ascended, Lv.${floor})`;
    }
    const hp = Math.round(60 + floor * 15);
    const atk = Math.round(8 + floor * 2.3);
    const def = Math.round(2 + floor * 1.15);
    return {
      name,
      hp,
      maxHp: hp,
      atk,
      def,
      isBoss: true,
      xp: Math.round(40 + floor * 10),
      gold: Math.round(30 + floor * 8),
      stunned: false,
    };
  }

  const tierIdx = clamp(Math.floor((floor - 1) / 5), 0, MONSTER_POOLS.length - 1);
  const pool = MONSTER_POOLS[tierIdx];
  const baseName = pick(pool);

  const subRoll = Math.random();
  let mult = 1;
  let prefix = "";
  if (subRoll < 0.2) {
    mult = 0.72;
    prefix = "Weakened ";
  } else if (subRoll > 0.85) {
    mult = 1.45;
    prefix = "Vicious ";
  }

  const hp = Math.max(6, Math.round((10 + floor * 3.3) * mult));
  const atk = Math.max(2, Math.round((3 + floor * 1.15) * mult));
  const def = Math.max(0, Math.round((floor * 0.45) * mult));
  const xp = Math.max(3, Math.round((5 + floor * 2) * mult));
  const gold = Math.max(1, Math.round((3 + floor * 2.5) * mult * rand(0.75, 1.25)));

  return {
    name: prefix + baseName,
    hp,
    maxHp: hp,
    atk,
    def,
    isBoss: false,
    xp,
    gold,
    stunned: false,
  };
}
