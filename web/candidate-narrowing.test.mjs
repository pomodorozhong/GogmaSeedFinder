import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { extendsObservations, narrowCandidates } from "./candidate-narrowing.js";
import { GogmaCounterSearchSession, initSync, predict_gogma_rolls } from "./pkg/gogma_wasm_search.js";

initSync({ module: readFileSync(new URL("./pkg/gogma_wasm_search_bg.wasm", import.meta.url)) });

const [live] = JSON.parse(readFileSync(
  new URL("../tests/fixtures/gogma_heavy_bowgun_reset_stream_live_2026-08-23.json", import.meta.url),
  "utf8",
)).cases;
const rolls = (count) => live.rolls.slice(0, count).flatMap((roll) => roll.bonusIds);
const predict = (candidate, rollCount) => predict_gogma_rolls(
  candidate.seed, live.weaponType, live.attributeForce, candidate.counter, live.counterGate, rollCount,
);

// Search a window around the live save, as the search tab's workers do.
function search(observations) {
  const session = new GogmaCounterSearchSession(
    live.weaponType, live.attributeForce, live.counterGate, live.gogmaCounter - 5, live.gogmaCounter + 5,
    new Uint8Array(observations), live.baseSeed - 200_000, live.baseSeed + 200_000,
  );
  const pairs = [];
  try {
    while (!session.done()) pairs.push(...session.search_next(100_000));
  } finally {
    session.free();
  }
  const candidates = [];
  for (let index = 0; index < pairs.length; index += 2) {
    candidates.push({ seed: pairs[index], counter: pairs[index + 1] });
  }
  return candidates;
}

test("one live roll leaves several candidates, and adding the second narrows them to the live save", () => {
  const firstRoll = search(rolls(1));
  assert.ok(firstRoll.length > 1, `expected several candidates, got ${firstRoll.length}`);
  assert.ok(firstRoll.some((c) => c.seed === live.baseSeed && c.counter === live.gogmaCounter));

  const narrowed = narrowCandidates(firstRoll, rolls(2), predict);
  assert.deepEqual(narrowed, [{ seed: live.baseSeed, counter: live.gogmaCounter }]);
  assert.deepEqual(narrowed, search(rolls(2)));
});

test("narrowing keeps every candidate a fresh search with the same rolls finds", () => {
  const firstRoll = search(rolls(1));
  for (const count of [1, 3, 6]) {
    assert.deepEqual(narrowCandidates(firstRoll, rolls(count), predict), search(rolls(count)));
  }
});

test("a roll no candidate produces leaves none", () => {
  const changed = rolls(2);
  changed[9] = changed[9] === 8 ? 12 : 8;
  assert.deepEqual(narrowCandidates(search(rolls(1)), changed, predict), []);
});

test("narrowing needs whole five-slot rolls", () => {
  assert.throws(() => narrowCandidates([], [], predict), /whole five-slot rolls/);
  assert.throws(() => narrowCandidates([], rolls(1).slice(0, 4), predict), /whole five-slot rolls/);
});

test("only rolls added after the searched ones can narrow", () => {
  assert.equal(extendsObservations(rolls(1), rolls(2)), true);
  assert.equal(extendsObservations(rolls(1), rolls(6)), true);
  assert.equal(extendsObservations(rolls(2), rolls(2)), false, "no new roll");
  assert.equal(extendsObservations(rolls(2), rolls(1)), false, "a roll was removed");
  const edited = rolls(2);
  edited[0] = 9;
  assert.equal(extendsObservations(rolls(1), edited), false, "a searched roll was changed");
});
