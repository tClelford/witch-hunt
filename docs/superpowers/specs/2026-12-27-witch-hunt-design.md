# Witch Hunt: design for the first version

Witch Hunt is a 3D platformer about sneaking up on easily distracted witches. The fun comes from working out how to reach each witch and catch her out, not from fast reactions.

Items marked **(proposed)** are calls made while writing this document. They haven't been discussed yet, so please check them.

## Why we're making it

It's a project to make together with the user's niece, based on her drawings. It should be fun for her, and for her younger siblings and cousins.

**The first version contains:** the intro, plus one complete demo level using every item. Later levels introduce the items gradually, so none of them needs to use everything.

**Not in the first version:** the boss fight, more levels, touch controls (proposed), multiplayer, and saving between visits (proposed).

**It has failed if:** the characters no longer look like her drawings, a small child gets stuck or upset, or a level can't be finished.

## The story

The Good Witch is at home baking. The boss Evil Witch arrives on her broomstick and blows up the house. The Good Witch is very cross, and sets off for revenge.

The intro is a short storybook of drawn pages with a line of text each. It can be skipped. Proposed pages:

1. The Good Witch baking
2. The Evil Witch arriving
3. The house exploding
4. The Good Witch, sooty and furious
5. The Good Witch setting off

The pages use the niece's own drawings. Simple stand-ins fill any page she hasn't drawn yet, and replacing one means swapping an image file.

## How a level works

1. She drops into an area with leftover ingredients from the last level, topped up to a basic supply.
2. She explores, gathers ingredients, and hunts for witches, who are spread out and never clustered.
3. She beats each witch with a frog, an apple or the cat.
4. When every witch is beaten and she has made broomstick fuel, she returns to her broomstick and flies away.

The demo level has six witches **(proposed)**. At least one is on a high ledge, one is across water, and one is behind fire, so each potion has a purpose.

The screen shows hearts, witches left, the selected item, and how many of each item she can make.

## Making new levels

New levels are described in plain English and turned into a level file by Claude, with no changes to the game's code. For example: "a foggy wood with three witches, one across a pond, and only frogs and bubbles".

- A level is a set of areas joined by paths, ledges, water or fire, plus its witches, ingredients, items and scenery.
- Each level chooses which items it uses. The spell book only shows those.
- An automatic checker rejects any level that can't be finished.
- `docs/making-levels.md` explains the format.

## Items

Mixing is automatic and happens **at the moment she uses an item**. Until then, shared ingredients stay available for any recipe. The handbag shows her ingredients. The spell book shows the recipes, in pictures as well as words.

| Item | Ingredients | Effect |
|---|---|---|
| Explosive frog | Pond slime + firecracker pepper | Thrown. Beats witches in the blast, but alerts others nearby |
| Golden apple | Apple + honey | Left on the ground. A witch who hasn't spotted her walks over, eats it and is beaten |
| Zero-gravity potion | Feather + cloud puff | She floats up to high ledges |
| Bubble potion | Soapwort + pond slime | She crosses water without getting wet |
| Icy gale potion | Frost mint + feather | Puts out fires close to her. They stay out |
| Invisibility potion | Ghost mushroom + moonflower | Witches can't see her, and any chasing her lose interest |
| Broomstick fuel | Firecracker pepper + honey + stardust | Lets her leave the level |

- Potions wear off after a short time, with a clear warning first.
- When zero gravity ends, she drifts down gently **(proposed)**.
- Touching water without a bubble, or running out of bubble, puts her back on the shore, cross but unhurt.
- Ingredients grow back. Stardust doesn't need to, because it's only used for fuel and each level has enough.

**The rule for every level:** the ingredients for a potion must be reachable without already needing that potion. This guarantees that nobody gets permanently stuck.

## Goon witches

| State | What she does |
|---|---|
| Busy | Stirs a cauldron, plots, or cooks a cat |
| Attacking | Sees the Good Witch and throws spiders at her |
| Distracted | Loses sight of her, shrugs, and goes back to work |

- She sees a limited distance in front of her, and walls block her view.
- Spiders are slow enough to dodge.
- A noise from a frog makes nearby witches turn and look **(proposed)**. They only attack if they then see her.
- A beaten witch vanishes in a puff of smoke, leaving her hat **(proposed)**.

## The cat

One witch in the level is cooking a cat. Beating her frees it, always unharmed, and it becomes the player's helper. Once per level, the player can send it to find and beat one remaining witch, wherever she is.

The cat-cooking witch is easy to find, so the cat is available when it's needed **(proposed)**. This replaces the note on the original drawing, which had the cat beating five witches.

## Being hurt

She has five hearts, shown as flowers from her hat, and each spider costs one. When they run out, she returns to the start of the area with full hearts. Beaten witches stay beaten and she keeps her ingredients.

**Little witch mode**, chosen on the title screen, gives more hearts, slower spiders and help with aiming.

## Setting

The first set of levels takes place in a nice, cutesy forest: round trees, toadstools, flowers, streams, mossy ledges, bramble fires, cottages and soft sunlight. The levels share one kit of forest scenery.

## Look

Everything is built in code from simple rounded shapes, like chunky toys. These details from the drawings must survive:

- **Good Witch:** tall pointed hat with a very wide, tilted brim and flowers on the band; freckles; large dark eyes; fringe; one very long braid; big neck bow with trailing ribbons; short sleeves with frilled cuffs; plaid skirt with a scalloped hem; bows at the knees; chunky strapped shoes. The braid swings as she moves.
- **Cat:** striped, with a big head, long neck, whiskers and a curling tail.
- **Frog:** a square, squashy toy with round ears or eyes on top and a small sleepy smile.
- **Apple:** golden and shiny, with a leaf.
- **Potion:** a round bottle with a long neck and a label. Each potion has its own colour and picture.
- **Spell book:** open, with thick pages.
- **Handbag:** two front pockets, one with a heart and one with a bear face, plus an animal charm and a tall strap.

The drawings have no colour, so the cat and frog colours are starting points for the niece to change **(proposed)**: orange cat, green frog. She has chosen the Good Witch's: purple hat and skirt, black hair, cream blouse, pink bows. Colours live in one file so they can be changed together.

There are no drawings of the goon witches yet. Until there are, they wear crooked black hats and have green skin and long noses **(proposed)**.

## Controls (proposed)

| Action | Keyboard and mouse | Controller |
|---|---|---|
| Move | WASD or arrow keys | Left stick |
| Look | Mouse | Right stick |
| Jump | Space | Bottom button |
| Use selected item | Left click or E | Right trigger |
| Change item | Number keys or scroll wheel | Shoulder buttons |
| Send the cat | C | Top button |
| Spell book and handbag | Tab | Menu button |

Ingredients are picked up by walking into them. Opening the book pauses the game.

## Approaches considered

| Approach | Gains | Costs |
|---|---|---|
| **A. Build in code (chosen)** | Can start now; design changes are quick to make and see | Toy-like look, simpler movement |
| B. Model in Blender | Best look and animation | Needs a modeller; changes are slow |
| C. Paper cutouts | Unmistakably her art | Not the 3D versions requested; needs drawings from many angles |

The chosen version borrows from C by using her real drawings in the intro and spell book. Blender models could replace the code-built ones later.

## How it's built

It's a browser game in Three.js and TypeScript.

- **Rules are separate from graphics.** Recipes, hearts, witch behaviour and level completion can be tested without drawing anything.
- **Recipes, levels and difficulty settings are data**, so adding a level or changing a recipe doesn't mean changing the game's logic.
- **Each character is its own module**, so its look can change, or be replaced by a Blender model, without touching how it behaves.

**Left to the builder:** physics and collision approach, camera behaviour, potion durations, regrowth times, level layout and sound.

## How we'll know it works

- The level can be finished from start to finish on a keyboard and on a controller.
- It can be finished after using up every ingredient at any point.
- Automated tests cover the recipes, hearts, witch states, cat and exit conditions.
- The niece recognises her characters, and a younger child can beat a witch in little witch mode.
