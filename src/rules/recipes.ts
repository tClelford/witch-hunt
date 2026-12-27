export const INGREDIENTS = [
  'pondSlime', 'firecrackerPepper', 'apple', 'honey', 'feather', 'cloudPuff',
  'soapwort', 'frostMint', 'ghostMushroom', 'moonflower', 'stardust',
] as const
export type Ingredient = (typeof INGREDIENTS)[number]

export type Item = 'frog' | 'apple' | 'zeroGravity' | 'bubble' | 'icyGale' | 'invisibility' | 'fuel'

export type Bag = Partial<Record<Ingredient, number>>

/** Every recipe uses one of each ingredient listed. */
export const RECIPES: Record<Item, readonly Ingredient[]> = {
  frog: ['pondSlime', 'firecrackerPepper'],
  apple: ['apple', 'honey'],
  zeroGravity: ['feather', 'cloudPuff'],
  bubble: ['soapwort', 'pondSlime'],
  icyGale: ['frostMint', 'feather'],
  invisibility: ['ghostMushroom', 'moonflower'],
  fuel: ['firecrackerPepper', 'honey', 'stardust'],
}

export function countMakeable(bag: Bag, item: Item): number {
  return Math.min(...RECIPES[item].map((ingredient) => bag[ingredient] ?? 0))
}

/** The bag after making one item, or null if something is missing. */
export function mix(bag: Bag, item: Item): Bag | null {
  if (countMakeable(bag, item) < 1) return null
  const left: Bag = { ...bag }
  for (const ingredient of RECIPES[item]) {
    const remaining = (left[ingredient] ?? 0) - 1
    if (remaining > 0) left[ingredient] = remaining
    else delete left[ingredient]
  }
  return left
}

/** Leftovers from the last level, raised to at least the basic supply. */
export function topUp(leftovers: Bag, basicSupply: Bag): Bag {
  const bag: Bag = { ...leftovers }
  for (const ingredient of INGREDIENTS) {
    const amount = Math.max(leftovers[ingredient] ?? 0, basicSupply[ingredient] ?? 0)
    if (amount > 0) bag[ingredient] = amount
  }
  return bag
}
