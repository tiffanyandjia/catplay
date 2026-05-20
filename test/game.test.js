import test from "node:test";
import assert from "node:assert/strict";

import {
  CRITTERS,
  adjustCritterCount,
  createGameState,
  findHitCritter,
  getCritterCounts,
  hitTestCritter,
  nextCritter,
  setCritterCount,
  stepCritter
} from "../src/game.js";

test("createGameState starts with one visible blue bug inside the play area", () => {
  const state = createGameState({ width: 1024, height: 768, seed: 12 });
  const bug = state.critters[0];

  assert.equal(bug.type, "bug");
  assert.equal(bug.accent, "#63c7ff");
  assert.equal(state.score, 0);
  assert.deepEqual(getCritterCounts(state), { bug: 1, fish: 0, snack: 0, rat: 0 });
  assert.ok(CRITTERS.map((critter) => critter.id).includes(bug.type));
  assert.ok(bug.x >= bug.radius);
  assert.ok(bug.x <= 1024 - bug.radius);
  assert.ok(bug.y >= bug.radius);
  assert.ok(bug.y <= 768 - bug.radius);
});

test("stepCritter keeps all critters inside bounds after movement", () => {
  const state = createGameState({ width: 320, height: 240, seed: 7 });
  setCritterCount(state, "fish", 2);
  for (const critter of state.critters) {
    critter.x = 315;
    critter.y = 235;
    critter.vx = 600;
    critter.vy = 500;
  }

  stepCritter(state, 0.5);

  for (const critter of state.critters) {
    assert.ok(critter.x <= 320 - critter.radius);
    assert.ok(critter.y <= 240 - critter.radius);
    assert.ok(critter.vx < 0);
    assert.ok(critter.vy < 0);
  }
});

test("hitTestCritter detects touches inside the target radius", () => {
  const state = createGameState({ width: 640, height: 480, seed: 3 });
  const { x, y, radius } = state.critters[0];

  assert.equal(hitTestCritter(state, x + radius * 0.5, y), true);
  assert.equal(hitTestCritter(state, x + radius * 2, y), false);
  assert.equal(findHitCritter(state, x, y)?.type, "bug");
});

test("critter counts can be increased and decreased per type", () => {
  const state = createGameState({ width: 640, height: 480, seed: 11 });

  setCritterCount(state, "fish", 3);
  adjustCritterCount(state, "snack", 2);
  adjustCritterCount(state, "bug", -1);

  assert.deepEqual(getCritterCounts(state), { bug: 0, fish: 3, snack: 2, rat: 0 });
  assert.equal(state.critters.length, 5);
});

test("count controls keep at least one critter on screen", () => {
  const state = createGameState({ width: 640, height: 480, seed: 13 });

  setCritterCount(state, "bug", 0);

  assert.deepEqual(getCritterCounts(state), { bug: 1, fish: 0, snack: 0, rat: 0 });
  assert.equal(state.critters.length, 1);
});

test("nextCritter advances score and replaces the tapped target", () => {
  const state = createGameState({ width: 640, height: 480, seed: 5 });
  setCritterCount(state, "rat", 1);
  const tapped = state.critters.find((critter) => critter.type === "rat");

  nextCritter(state, tapped);

  assert.equal(state.score, 1);
  assert.deepEqual(getCritterCounts(state), { bug: 1, fish: 0, snack: 0, rat: 1 });
  assert.notEqual(state.critters.find((critter) => critter.type === "rat").id, tapped.id);
});
