# Making levels

Describe a level to Claude in your own words, and Claude writes the level file. Nothing else in the game needs to change.

## For the person describing it

Say as much or as little as you like. These help most:

- **The place:** "a foggy wood with a big pond in the middle"
- **The witches:** how many, what they're doing, and which are hard to reach
- **The items:** which ones she can make here
- **How hard it is:** "gentle, for someone's first go"

Each level should bring in one or two new ideas at most. The demo level uses everything because it's there to show the whole game.

## For Claude

1. Read `src/levels/types.ts` for the format and `src/levels/demo.ts` for a full example.
2. Create `src/levels/<id>.ts` and add it to the list in `src/levels/index.ts`.
3. Run `npm test`. The checker in `src/levels/check.ts` explains anything that would stop the level being finished.
4. Play it with `npm run dev`.

If the description leaves something out, choose something sensible and say what you chose. Don't change the game's code to suit one level. If a description needs something the format can't do, say so first.

### Links between areas

| Kind | What it is | Needs |
|---|---|---|
| `path` | Open ground | Nothing |
| `ledge` | A cliff 2.5 to 8 metres high | Zero-gravity potion to go up, nothing to come down |
| `water` | A stream or pond | Bubble potion, in both directions |
| `fire` | Burning brambles | Icy gale potion once, then it stays out |

### Rules that keep levels fair

- A potion's ingredients must be reachable without that potion.
- An area across water also needs bubble ingredients, for the way back.
- Every level needs fuel, stardust, and either frogs or apples.
- Only one witch should be cooking a cat, and she must be reachable without a potion.
- Witches stand at least 12 metres apart.
- Give each witch something nearby to hide behind, such as a bush, rock or log.
