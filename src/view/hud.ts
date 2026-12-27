import { POTION_TIME, type GameEvent, type LastingPotion, type LevelGame } from '../game/levelGame'
import { RECIPES, type Ingredient, type Item } from '../rules/recipes'
import { WARNING_TIME } from './levelView'

export const ITEM_NAMES: Record<Item, string> = {
  frog: 'Explosive frog', apple: 'Golden apple', zeroGravity: 'Zero-gravity potion', bubble: 'Bubble potion',
  icyGale: 'Icy gale potion', invisibility: 'Invisibility potion', fuel: 'Broomstick fuel',
}
const ITEM_PICTURES: Record<Item, string> = { frog: '🐸', apple: '🍎', zeroGravity: '🪶', bubble: '🫧', icyGale: '❄️', invisibility: '👻', fuel: '🧹' }
const INGREDIENTS: Record<Ingredient, [picture: string, name: string]> = {
  pondSlime: ['🟢', 'pond slime'], firecrackerPepper: ['🌶️', 'firecracker pepper'], apple: ['🍎', 'apple'], honey: ['🍯', 'honey'],
  feather: ['🪶', 'feather'], cloudPuff: ['☁️', 'cloud puff'], soapwort: ['🌸', 'soapwort'], frostMint: ['🌿', 'frost mint'],
  ghostMushroom: ['🍄', 'ghost mushroom'], moonflower: ['🌼', 'moonflower'], stardust: ['✨', 'stardust'],
}
const USING: Partial<Record<Item, string>> = {
  zeroGravity: 'Zero gravity! Hold jump to float up',
  bubble: 'You can cross water while the bubble lasts',
  invisibility: "Witches can't see you",
  apple: 'Now hide, and let a witch find it',
}

/** Counters and messages for the playtest. Step 9 of the plan replaces these with proper artwork. */
export class Hud {
  private readonly hearts = element('div', 'hearts')
  private readonly status = element('div', 'status')
  private readonly bar = element('div', 'items')
  private readonly recipe = element('div', 'recipe')
  private readonly potions = element('div', 'potions')
  private readonly message = element('p', 'message')
  private readonly slots: Map<Item, HTMLElement>
  private messageLeft = 0
  /** What's drawn now, so the page is only touched when something changes. */
  private drawn = ''

  constructor(container: HTMLElement, private readonly game: LevelGame, items: readonly Item[]) {
    this.message.setAttribute('role', 'status')
    this.message.hidden = true
    this.slots = new Map(items.map((item, i) => {
      const slot = element('div', 'item')
      slot.title = ITEM_NAMES[item]
      slot.append(element('small', '', String(i + 1)), element('span', '', ITEM_PICTURES[item]), element('b', ''))
      this.bar.append(slot)
      return [item, slot]
    }))
    const bottom = element('div', 'bottom')
    bottom.append(this.potions, this.recipe, this.bar)
    container.append(this.hearts, this.status, bottom, this.message)
  }

  show(event: GameEvent): void {
    const { game } = this
    const left = game.goons.length
    const toGo = left === 0 ? 'Every witch is beaten! Make fuel and get to your broomstick' : `${left} to go`
    if (event.type === 'refused') this.say(event.reason)
    if (event.type === 'collected') this.say(`${INGREDIENTS[event.kind][0]} You found ${INGREDIENTS[event.kind][1]}`, 1.6)
    if (event.type === 'used' && USING[event.item]) this.say(USING[event.item]!)
    if (event.type === 'witchBeaten') this.say(event.byCat ? `The cat got one! ${toGo}` : left === 0 ? toGo : `Witch beaten! ${toGo}`)
    if (event.type === 'catFreed') this.say('You rescued the cat! Press C and it will catch one witch for you', 6)
    if (event.type === 'catSent') this.say("The cat's on the hunt!")
    if (event.type === 'splash') this.say("Not in these shoes! You'll need a bubble to cross")
    if (event.type === 'fainted') this.say('Too many spiders! Back to the start. Beaten witches stay beaten', 5)
    if (event.type === 'finished') this.say('You did it! Off you fly! Refresh the page to play again', 1000)
  }

  update(dt: number, selected: Item): void {
    this.messageLeft -= dt
    this.message.hidden = this.messageLeft <= 0

    const { run, goons, effects } = this.game
    const potions = (Object.keys(POTION_TIME) as LastingPotion[]).filter((potion) => effects[potion] > 0)
    const now = JSON.stringify([run.hearts, run.cat, run.bag, goons.length, selected, potions.map((potion) => [potion, Math.ceil(effects[potion])])])
    if (now === this.drawn) return
    this.drawn = now

    this.hearts.textContent = '🌸'.repeat(run.hearts)
    this.hearts.setAttribute('aria-label', `${run.hearts} hearts`)
    const cat = { none: '', captured: '', ready: '  🐈 C to send', used: '  🐈 napping' }[run.cat]
    this.status.textContent = `Witches left: ${goons.length}${cat}`
    for (const [item, slot] of this.slots) {
      const count = run.makeable(item)
      slot.classList.toggle('selected', item === selected)
      slot.classList.toggle('empty', count === 0)
      slot.querySelector('b')!.textContent = String(count)
    }
    const needs = (item: Item) => RECIPES[item].map((kind) => `${INGREDIENTS[kind][0]} ${INGREDIENTS[kind][1]} (${run.bag[kind] ?? 0})`).join('  +  ')
    this.recipe.textContent = goons.length === 0 ? `Broomstick fuel: ${needs('fuel')}` : `${ITEM_NAMES[selected]}: ${needs(selected)}`
    this.potions.replaceChildren(...potions.map((potion) => {
      const left = Math.ceil(effects[potion])
      return element('span', left <= WARNING_TIME ? 'ending' : '', `${ITEM_PICTURES[potion]} ${left}`)
    }))
  }

  private say(text: string, seconds = 3.2): void {
    this.message.textContent = text
    this.messageLeft = seconds
  }
}

function element(tag: string, className: string, text = ''): HTMLElement {
  const made = document.createElement(tag)
  made.className = className
  made.textContent = text
  return made
}
