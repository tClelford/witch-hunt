# Witch Hunt: build plan

**Goal:** a playable browser game with the intro and one cutesy forest level using every item, built so new levels can be made from a plain-English description.

## What your changes mean
- The all-items level becomes the **demo level**. Later levels each choose which items, ingredients and spell book pages they use, so abilities can be introduced gradually.
- The first set of levels shares a **forest kit**: round trees, toadstools, flowers, streams, mossy ledges, bramble fires, cottages and soft sunlight.
- The design file on disk had no edits in it, so I've worked from your message. If you also changed the file, check that it saved.

## How new levels will work
- You describe one, such as "a foggy wood with three witches, one across a pond, and only frogs and bubbles". I turn that into one level file, with no changes to the game's code.
- A level is a set of areas joined by paths, ledges, water or fire, plus its witches, ingredients, items and scenery.
- An automatic checker rejects any level that can't be finished, such as one where the bubble ingredients are across the water.
- A short guide in the project records the format, so any future Claude session can make levels too.

## Build steps
1. (done) **Set up:** update the design with your changes, start a git repository, copy in the drawings, and set up Three.js, TypeScript, Vite and Vitest.
2. (done) **Rules, with tests first:** recipes, inventory, hearts, the cat, exit conditions and little witch mode.
3. (done) **Levels, with tests first:** the level format, the checker and the guide.
4. (done) **Moving around:** run, jump, collisions, follow camera, keyboard and controller, in a plain test area.
5. (done) **Good Witch:** her 3D model from the drawing, with a swinging braid. **Pause here for your niece's verdict on looks and colours.**
6. (done) **Forest kit and demo level:** scenery, ingredients that grow back, and six witches spread out.
7. (done) **Goon witches:** idle jobs, sight, spiders and short attention spans.
8. (done) **Items:** frog, apple, four potions, broomstick fuel and the cat rescue. **Pause here for a playtest.**
9. **Screens:** title, on-screen counters, handbag, spell book and storybook intro, with stand-in art.
10. **Finish:** sound effects, tuning, and full playthroughs in both modes, including after using up every ingredient.
11. **Prove it:** you describe a small, easy level in your own words, and I build it using only a level file.

## How we'll check it
- Automated tests cover the rules, witch behaviour and every level file. I'll also play the game in a browser and look at screenshots at each step.
- I can't test a physical controller, so that needs one of you.

## To confirm when you say go
- I'll create a git repository in the project folder and commit after each step. It stays on your computer.
- I recommend building it all in this session, because the steps lean heavily on each other, then doing one full review at the end.
