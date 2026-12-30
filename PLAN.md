# Rubik's Cube Website

A static site with two parts. No server, no database, no libraries: open `index.html` and it runs.

- **Learn**: one page per puzzle (`learn.html?puzzle=skewb`), with its parts, notation, solve stages and animated algorithms.
- **Solve my cube**: enter your own cube's colours, check that it is a possible cube, then follow the solve step by step. The main solve is the human way (cross, first layer, second layer, last layer), with a short solve as an extra.

## Puzzles

| Puzzle | Learn page | Solver |
|---|---|---|
| 2x2 | yes | yes |
| 3x3 | yes | yes, first |
| 4x4 | yes | later, hard |
| 5x5 | yes | later, hard |
| Pyraminx | yes | yes |
| Skewb | yes | yes |
| Megaminx | yes | later, hard |
| Square-1 | yes | later, hard |
| Mirror cube | yes | later, needs size input instead of colours |
| Fisher cube | yes | later, input is awkward |
| Axis cube | yes | later, input is awkward |
| Ivy cube | yes | yes |

## Steps

1. (done) 3D 3x3 cube that can be rotated and turned
2. (done) Colour input and validity check
3. (done) 3x3 solver with an explanation for each step
4. (done) 3x3 Learn page
5. (done) 2x2, Pyraminx, Skewb, Ivy cube: guide and solver
6. (done) 4x4, 5x5, Megaminx, Square-1, Mirror, Fisher, Axis: guides
7. (done) Camera scan of the colours, for the five puzzles with a solver
8. Optional: short solve for the 3x3, solvers for the harder puzzles

One step at a time: finish it, check it, then stop for review.

## Code

- `js/engine/geometry.js`: cuts a solid into pieces with planes, makes stickers
- `js/engine/puzzle.js`: puzzle state, moves, notation (no drawing, runs in Node)
- `js/engine/view.js`: WebGL drawing, animation, dragging
- `js/engine/define.js`: turns a puzzle's description into numbered stickers and pieces
- `js/puzzles/`: one file per puzzle. The four small ones hold their shape, check and solver together
- `js/puzzles/kit.js`: what those four share, among it the "park one, then send both home" rule
- `js/puzzles/lessons.js`: their Learn pages
- `js/puzzles/bigcubes.js`, `megaminx.js`, `square1.js`, `shapes.js`: 4x4 and 5x5, Megaminx, Square-1, and the Mirror, Fisher and Axis cube. These have a guide but no solver, so only the Learn page loads them
- `js/puzzles/lessons-big.js`, `lessons-shape.js`: their Learn pages
- `js/puzzles/index.js`: the list of puzzles the pages offer. A new puzzle goes in here
- `js/page.js`: reads the puzzle from the address and builds the puzzle menu
- `js/puzzles/cube3-check.js`: finds colour mistakes and impossible 3x3 cubes
- `js/puzzles/cube3-solve.js`: the beginner's solve, in 9 stages, with the text for every step
- `js/puzzles/cube3-lesson.js`: text and demos of the 3x3 Learn page
- `js/engine/picture.js`: small still pictures of a puzzle
- `js/moves.js`: turns in words
- `js/player.js`, `js/learn.js`: build a Learn page from a lesson and play its demos
- `js/guide.js`: walks through a solve, one turn at a time
- `js/app.js`: controls for `index.html`
- `js/solve.js`: colour entry for `solve.html`
- `js/scan.js`: the camera screen of `solve.html`. Browsers allow the camera only on https and on localhost
- `js/colours.js`: works out the colours from what the camera saw (no page, runs in Node)
- `js/find.js`: finds the side in the camera picture and reads its stickers (no page, runs in Node)
- `tests/`: run with `node tests/engine-test.js`, `node tests/check-test.js`, `node tests/solve-test.js` and `node tests/lesson-test.js` for the 3x3, `node tests/puzzles-test.js` and `node tests/lessons-test.js` for the four small ones, `node tests/guides-test.js` for the seven with only a guide, `node tests/colours-test.js` and `node tests/find-test.js` for the camera
