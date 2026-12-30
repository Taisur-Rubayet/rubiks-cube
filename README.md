# Rubik's Cube Website

Play with twelve twisty puzzles in 3D, learn to solve them, or enter the colours of your own cube and follow the solve turn by turn on a 3D model.

- **Play**: drag the layers, mix the puzzle, race the clock, pull it apart. The room gets its colour back as you solve.
- **Learn**: parts, notation, solve stages and animated algorithms for the 3x3, 2x2, 4x4, 5x5, Pyraminx, Skewb, Ivy cube, Megaminx, Square-1, Mirror cube, Fisher cube and Axis cube.
- **Solve my cube**: enter the colours by hand or with the camera. The page checks that the cube is possible, then explains every step. Works for the 3x3, 2x2, Pyraminx, Skewb and Ivy cube.

Plain HTML, CSS and JavaScript. No libraries, no build step, no server code. Colours and camera pictures stay in the browser.

## Run it

Open `index.html` in a browser. For the camera, the page has to be on an `https` address or on `localhost`:

```
python -m http.server 8752
```

Then open `http://localhost:8752`.

## Put it online with GitHub Pages

In the repository: **Settings > Pages > Deploy from a branch**, choose `main` and `/ (root)`, then **Save**. After a minute or two the site is at `https://YOUR-NAME.github.io/YOUR-REPOSITORY/`.

## Tests

With Node installed, run any file in `tests`, for example:

```
node tests/engine-test.js
node tests/guides-test.js
```

`PLAN.md` lists what each file does.
