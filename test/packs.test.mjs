import assert from "node:assert/strict";
import test from "node:test";
import { definePack, combinePacks, knock, contact } from "cuelume/authoring";

const tap = { masterGain: 0.5, layers: [contact(2000, 0.1), knock(300, 0.05, 0.2)] };

test("a published pack can extend an imported parent and combine with built-ins without registration", () => {
  const wood = definePack({ name: "wood", extends: "mech", sounds: { tap } });
  const glass = definePack({ name: "glass", extends: wood, sounds: { messageSent: tap } });
  const desk = combinePacks("desk", ["bubble", wood, glass]);
  assert.equal(desk.name, "desk");
  assert.deepEqual(Object.keys(desk), ["name"]);
});
