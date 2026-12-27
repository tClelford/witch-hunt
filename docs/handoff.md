# Handoff: Witch Hunt, 27 December 2026

The demo level is playable from start to finish, and is waiting for its first playtest by the family. **Next: get their feedback, fix what they raise, then build the screens (step 9 of the plan).** Don't start step 9 before hearing how the playtest went.

Read these first:

1. [The design](superpowers/specs/2026-12-27-witch-hunt-design.md): what the game is and why. The user approved it.
2. [The build plan](superpowers/plans/2026-12-27-witch-hunt.md): steps 1 to 8 are done, 9 to 11 are left.
3. [Making levels](making-levels.md): how to turn a description into a level.
4. [The drawings](drawings/): the source for how everything looks.

## The game in brief

The boss Evil Witch blows up the Good Witch's house while she's baking, so she sets off for revenge. In each forest level she explores, gathers ingredients, and hunts down goon witches who are spread out and easily distracted. Potions get her to places, and frogs and apples beat witches. With every witch beaten and her broomstick fuelled, she flies to the next level.

It's a project the user is making with their niece, who drew the characters. Younger siblings and cousins should enjoy it too, so it must never be harsh or leave a small child stuck.

## Decided by the user

- **Characters are built in code** from rounded shapes, not modelled in Blender. The niece's real drawings are for the spell book and intro.
- **The cat fetches one remaining witch, once per level.** The "x5" note on the drawing is out of date.
- **Ingredients mix automatically**, using two- or three-ingredient recipes. Leftovers carry over to the next level, topped up to a basic supply.
- **The demo level uses every item on purpose.** Real levels should use only a few and introduce them gradually.
- **Levels are described in plain language and Claude builds them**, without changing the game's code.
- **The first set of levels is a cutesy forest.**
- **The boss is set aside for now.** Get the goon witch loop right first.
- **The Good Witch's colours** in `src/models/palette.ts` were chosen in the colour studio. Nobody has commented on her shape or expression.

## Details settled while building

These add to the design. The user hasn't commented on them, so they can change after the playtest.

- **Zero gravity:** hold jump to rise, let go to sink slowly. It can also carry her over water, which is harmless because the level checker makes sure she can get back from anywhere.
- **Icy gale:** can't be used unless a fire is near, so it's never wasted.
- **Fuel:** isn't used from the item bar. It's mixed when she reaches the broomstick and is ready to leave.
- **Apples:** a witch who sees the Good Witch ignores the apple, so the player has to hide after leaving one.
- **Potion times, blast size and similar numbers** are named constants at the top of `src/game/levelGame.ts`. Witches' sight and timing are in `src/game/goon.ts`, and running and jumping are in `src/game/player.ts`. Hearts, spider speed and aim help are in `src/rules/difficulty.ts`.

## How the code fits together

| Folder | What's in it |
|---|---|
| `src/rules` | Recipes, hearts, cat and leaving. No graphics or movement |
| `src/levels` | Level files, their format and the checker |
| `src/world` | Turns a level into ground, hedges and things to bump into |
| `src/game` | `LevelGame` runs a whole level without graphics. Also movement, witches, camera and controls |
| `src/models` | The 3D characters and items |
| `src/view` | Draws a `LevelGame`: forest, effects and on-screen counters |

`LevelGame` knows nothing about graphics, so tests can play entire levels. `tests/playthrough.test.ts` finishes the demo level from an empty bag in both modes. Add new rules there, not in the view.

## Running and checking it

- `npm run dev` starts it. `/` is the demo level, `/?mode=little` is little witch mode, and `/?view=witch` is the colour studio.
- `npm test` takes about 3 seconds. All 139 tests passed at the last commit, as did `npm run build`.
- In development, `window.witchHunt` holds the `game` and `follow` (camera) objects, so a browser script can move her around and take screenshots.
- Work is on the git branch `first-version`, with a commit after each step. `main` only has the project setup, and exists only on this computer.
- The user put `first-version` on GitHub, in a **public** repository. Ask before pushing, and keep names and personal details out of anything committed.

## Still to do

**Waiting on the family**
- Playtest feedback: difficulty, whether sneaking is fun, and whether anyone got lost.
- A drawing of a goon witch. The current ones are stand-ins.
- Five intro drawings: baking, the Evil Witch arriving, the explosion, the Good Witch covered in soot, and setting off.
- Colours for the cat and frog, which are guesses.

**Left in the plan**
- **Step 9:** title screen with a choice of mode, proper counters, handbag, spell book and storybook intro. The emoji and messages in `src/view/hud.ts` are temporary. Opening the book should pause the game.
- **Step 10:** sounds and tuning.
- **Step 11:** the user describes a small, easy level, and it's built using only a level file.
- One full review of the code at the end, which was part of the agreed plan.

**Known gaps**
- **Nothing moves on to a next level.** `src/game/play.ts` always loads the demo. `LevelGame` already accepts leftover ingredients and returns them in `finished`, but nothing passes them on. Step 11 needs this.
- After winning, the only way to play again is to refresh the page.
- It hasn't been tried with a real controller, and nobody has played it by hand yet.
- Handbag and spell book models haven't been built.
