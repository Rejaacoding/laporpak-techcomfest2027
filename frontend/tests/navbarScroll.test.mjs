import test from "node:test";
import assert from "node:assert/strict";
import { computeNavbarScrollStep } from "../src/utils/navbarScroll.ts";

test("computeNavbarScrollStep activates scrolled backdrop, accumulates gentle downward scroll to hide, and reveals on upward scroll", () => {
  let state = { lastY: 0, anchorY: 0, direction: null, hidden: false, scrolled: false };

  // Gentle 2px smooth-scroll steps downward from 0 to 150px
  for (let y = 2; y <= 150; y += 2) {
    state = computeNavbarScrollStep(state, y);
    if (y === 20) {
      assert.equal(state.scrolled, true, "backdrop should activate past 16px");
      assert.equal(state.hidden, false, "navbar stays visible before hideThreshold");
    }
  }

  assert.equal(state.scrolled, true);
  assert.equal(state.hidden, true, "gentle 2px downward scroll past hideThreshold must hide navbar");

  // 2px micro-jitter upward stays hidden so bar does not flicker
  state = computeNavbarScrollStep(state, 148);
  assert.equal(state.hidden, true, "micro-jitter upward under threshold keeps bar hidden");

  // Gentle 3px steps upward totaling >= 8px reveals navbar with glass preserved
  state = computeNavbarScrollStep(state, 144);
  state = computeNavbarScrollStep(state, 140);
  assert.equal(state.hidden, false, "upward scroll past 8px reveals navbar");
  assert.equal(state.scrolled, true, "frosted glass stays active while y > 16");
});

test("computeNavbarScrollStep keeps navbar visible when lockedVisible or near top", () => {
  const locked = computeNavbarScrollStep(
    { lastY: 300, anchorY: 100, direction: "down", hidden: true },
    340,
    { lockedVisible: true }
  );
  assert.equal(locked.hidden, false);

  const nearTop = computeNavbarScrollStep(
    { lastY: 80, anchorY: 200, direction: "up", hidden: true },
    18
  );
  assert.equal(nearTop.hidden, false);
  assert.equal(nearTop.scrolled, true);
});
