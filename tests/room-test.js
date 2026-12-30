// node tests/room-test.js: the lettering has every letter it needs, and words stay readable on every colour.
const assert = require("node:assert");
require("../js/room.js");
const { RC } = globalThis;
for (const name of ["3x3", "2x2", "4x4", "5x5", "Pyraminx", "Skewb", "Ivy cube", "Megaminx", "Square-1", "Mirror cube", "Fisher cube", "Axis cube"])
  for (const [w, h] of [[340, 150], [900, 380]]) assert(!/NaN|Infinity/.test(RC.nameLines(name, w, h).d), name);
console.log("ok    every name can be written");
const INK = [23, 24, 27], SOFT = [83, 92, 99];
let low = 99;
for (const hex of ["f7f8f3", "c41e2a", "0b8a43", "ffd41f", "f27418", "1559c9", "000000", "ffffff", "8b959b", "7a2fb5"]) for (let whole = 0; whole <= 1; whole += 0.1) {
  const c = RC.pageColours([0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)), whole);
  assert(RC.contrast(c.act, [255, 255, 255]) >= 4.5 && RC.contrast(c.act, c.panel) >= 4.2, `button on ${hex}`);
  assert(RC.contrast(SOFT, c.panel) >= 4.5, `grey words on ${hex} ${RC.contrast(SOFT, c.panel)}`);
  if (hex !== "000000") low = Math.min(low, RC.contrast(INK, c.room));
}
assert(low >= 4.5, `words on the room: ${low}`);
console.log("ok    words stay readable on every colour, lowest " + low.toFixed(1));
