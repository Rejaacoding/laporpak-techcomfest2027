import test from "node:test";
import assert from "node:assert/strict";
import { __resetCacheFailFastStateForTest } from "../src/lib/redis.js";
import {
  enforceJurySessionBruteForceGuard,
  recordJurySessionFailure,
} from "../src/middlewares/security.middleware.js";

function runGuard(ip) {
  return new Promise((resolve) => {
    const req = { clientIp: ip, header: () => "" };
    enforceJurySessionBruteForceGuard(req, {}, (err) => resolve(err || null));
  });
}

test("jury brute-force guard allows >10 valid sessions from the same IP without 429", async () => {
  __resetCacheFailFastStateForTest();
  const ip = "203.0.113.10";
  for (let i = 0; i < 15; i++) {
    const err = await runGuard(ip);
    assert.equal(err, null, `Valid session #${i + 1} should not be blocked`);
  }
});

test("jury brute-force guard blocks IP with 429 after 10 failed token attempts", async () => {
  __resetCacheFailFastStateForTest();
  const ip = "203.0.113.20";
  const req = { clientIp: ip, header: () => "" };

  for (let i = 0; i < 10; i++) {
    const err = await runGuard(ip);
    assert.equal(err, null, `Attempt #${i + 1} before limit should pass`);
    await recordJurySessionFailure(req);
  }

  const blocked = await runGuard(ip);
  assert.ok(blocked, "11th attempt after 10 failures must be blocked");
  assert.equal(blocked.status, 429);
  assert.equal(blocked.code, "RATE_LIMITED");
});
