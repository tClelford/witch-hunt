/** Every colour on the Good Witch. Change them here, or try them out at /?view=witch. */
export const PALETTE = {
  hat: '#7a4fa8',
  hatBand: '#3b2550',
  flowers: '#fff3f7',
  hair: '#9c4a28',
  skin: '#f8d3b8',
  freckles: '#c98560',
  eyes: '#3a2430',
  blouse: '#fff4df',
  bows: '#ef7fa6',
  skirt: '#a676cf',
  socks: '#fffaf0',
  shoes: '#6b4a5e',
}

export type ColourName = keyof typeof PALETTE
export type Colours = Record<ColourName, string>

const STORAGE_KEY = 'witch-hunt-colours'

/** Colours from saved text, using the usual colour for anything missing or unusable. */
export function readColours(saved: string | null): Colours {
  const colours: Colours = { ...PALETTE }
  let changes: unknown
  try {
    changes = JSON.parse(saved ?? '{}')
  } catch {
    return colours
  }
  if (typeof changes !== 'object' || changes === null) return colours
  for (const name of Object.keys(PALETTE) as ColourName[]) {
    const value = (changes as Record<string, unknown>)[name]
    if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) colours[name] = value
  }
  return colours
}

export function loadColours(): Colours {
  return readColours(localStorage.getItem(STORAGE_KEY))
}

export function saveColours(colours: Colours): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(colours))
}

export function forgetColours(): void {
  localStorage.removeItem(STORAGE_KEY)
}
