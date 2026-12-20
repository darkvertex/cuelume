import assert from "node:assert/strict";
import test from "node:test";
import * as audio from "cuelume";

test("a scoped player can use built-ins without registering a pack", async () => {
  const player = audio.createPlayer([]);
  player.setTheme("mech");
  player.play("tap");
  assert.equal(await player.unlock(), false);
});

import { definePack, combinePacks } from "cuelume/authoring";
import { recordingContext } from "./recording.mjs";

const { Context, log } = recordingContext();
const tone = frequency => ({ kind: "tone", waveform: "sine", frequency, attack: 0.01, decay: 0.05, peak: 0.1 });
const cue = frequency => ({ masterGain: 1, layers: [tone(frequency)] });
const wood = definePack({ name: "wood", sounds: { tap: cue(300) } });
const glass = definePack({ name: "glass", extends: wood, sounds: { ping: { ...cue(600), release: [tone(700)] } } });
const desk = combinePacks("desk", [wood, glass]);
const base = definePack({ name: "base", sounds: { tap: cue(200), success: cue(400) } });

test("nested packs carry explicit changes only, with the first pack as base", () => {
  globalThis.window = { AudioContext: Context };
  const overlay = combinePacks("overlay", [base, glass]);
  const nested = combinePacks("nested", [base, desk]);
  const player = audio.createPlayer([overlay, nested, glass]);
  player.setTheme("overlay");
  player.play("tap");
  player.play("tap", { theme: "nested" });
  player.play("success", { theme: "nested" });
  player.play("tap", { theme: "glass" });
  player.press("ping");
  player.setTheme("default");
  player.release("ping");
  assert.deepEqual(log.sources.map(p => p.frequency.value), [200, 300, 400, 300, 600, 700]);
});
