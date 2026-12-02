import assert from "node:assert/strict";
import test from "node:test";
import { wrapCanvasLines } from "../src/utils/auditProofCard.ts";

test("wrapCanvasLines wraps long titles cleanly with ellipsis at maxLines", () => {
  const lines = wrapCanvasLines(
    "Kabel Menjuntai Rendah Berbahaya Di Jalan Raya Darmo Dekat Taman Bungkul Surabaya",
    24,
    2
  );
  assert.equal(lines.length, 2);
  assert.ok(lines[0].length <= 24);
  assert.ok(lines[1].endsWith("…"));
});

test("wrapCanvasLines keeps short titles on a single line without ellipsis", () => {
  const lines = wrapCanvasLines("Lampu PJU Padam", 28, 3);
  assert.deepEqual(lines, ["Lampu PJU Padam"]);
});
