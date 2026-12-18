import { test } from "node:test";
import assert from "node:assert/strict";
import { toFaces } from "../src/lib/faces";

test("face boxes get padded and stay inside the photo", () => {
  const [mid, edge] = toFaces([
    { BoundingBox: { Left: 0.4, Top: 0.4, Width: 0.1, Height: 0.2 } },
    { BoundingBox: { Left: 0.95, Top: 0, Width: 0.1, Height: 0.1 } },
  ]);
  assert.ok(Math.abs(mid.left - 0.38) < 1e-9 && Math.abs(mid.width - 0.14) < 1e-9);
  assert.ok(Math.abs(mid.top - 0.36) < 1e-9 && Math.abs(mid.height - 0.28) < 1e-9);
  assert.equal(edge.top, 0);
  assert.ok(edge.left + edge.width <= 1);
});

test("missing boxes are skipped", () => {
  assert.deepEqual(toFaces([{}, { BoundingBox: { Left: 0.1, Top: 0.1 } }]), []);
  assert.deepEqual(toFaces(undefined), []);
});
