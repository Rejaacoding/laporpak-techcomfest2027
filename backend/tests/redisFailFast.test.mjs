import test from "node:test";
import assert from "node:assert/strict";
import {
  __resetCacheFailFastStateForTest,
  getPublicCacheVersion,
  redis,
} from "../src/lib/redis.js";

function withMockedUpstash(mockFetch, fn) {
  const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
  const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const prevFetch = globalThis.fetch;

  process.env.UPSTASH_REDIS_REST_URL = "https://mock-upstash.invalid";
  process.env.UPSTASH_REDIS_REST_TOKEN = "mock-token";
  globalThis.fetch = mockFetch;
  __resetCacheFailFastStateForTest();

  return Promise.resolve()
    .then(fn)
    .finally(() => {
      globalThis.fetch = prevFetch;
      if (prevUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
      else process.env.UPSTASH_REDIS_REST_URL = prevUrl;
      if (prevToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
      else process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
      __resetCacheFailFastStateForTest();
    });
}

test("safeGetJson fails fast via 1500ms AbortSignal timeout and activates cooldown", async () => {
  let fetchCalls = 0;
  await withMockedUpstash(
    (_url, init) => {
      fetchCalls += 1;
      return new Promise((_resolve, reject) => {
        init.signal.addEventListener("abort", () => {
          reject(init.signal.reason || new Error("Aborted"));
        });
      });
    },
    async () => {
      const t0 = performance.now();
      const first = await redis.safeGetJson("cache:v1:detail:seed-tkt-22");
      const firstMs = performance.now() - t0;

      assert.equal(first, null);
      assert.equal(fetchCalls, 1);
      assert.ok(firstMs >= 1300 && firstMs < 2500, `Expected ~1500ms fail-fast timeout, got ${firstMs.toFixed(0)}ms`);

      // Subsequent cache calls during cooldown must skip fetch completely (0 extra network calls)
      const t1 = performance.now();
      const second = await redis.safeGetJson("cache:v1:detail:seed-tkt-16");
      await redis.safeSetJson("cache:v1:detail:seed-tkt-16", { ok: true }, 30);
      const ver = await getPublicCacheVersion();
      const cooldownMs = performance.now() - t1;

      assert.equal(second, null);
      assert.equal(ver, "1");
      assert.equal(fetchCalls, 1, "Cooldown must prevent further Upstash cache calls");
      assert.ok(cooldownMs < 50, `Expected instant cooldown bypass, got ${cooldownMs.toFixed(1)}ms`);
    }
  );
});

test("safeSetJson still awaits Upstash write when healthy and does not affect incrWithTtl rate limiter", async () => {
  const calls = [];
  await withMockedUpstash(
    async (url, init) => {
      const body = JSON.parse(init.body);
      calls.push({ url, body });
      if (String(url).endsWith("/pipeline")) {
        return new Response(JSON.stringify([{ result: 3 }, { result: 1 }]), { status: 200 });
      }
      return new Response(JSON.stringify({ result: "OK" }), { status: 200 });
    },
    async () => {
      let resolved = false;
      await redis.safeSetJson("cache:v1:detail:seed-tkt-16", { id: "seed-tkt-16" }, 30);
      resolved = true;
      assert.equal(resolved, true);
      assert.equal(calls.length, 1);
      assert.equal(calls[0].body[0], "SET");

      // Rate limiter pipeline path remains untouched
      const count = await redis.incrWithTtl("rl:mut:test", 60);
      assert.equal(count, 3);
      assert.equal(calls.length, 2);
      assert.ok(String(calls[1].url).endsWith("/pipeline"));
    }
  );
});

test("rate limiter incrWithTtl still hits Upstash even while cache cooldown is active", async () => {
  const urls = [];
  await withMockedUpstash(
    async (url) => {
      urls.push(String(url));
      if (String(url).endsWith("/pipeline")) {
        return new Response(JSON.stringify([{ result: 1 }, { result: 1 }]), { status: 200 });
      }
      throw new Error("Simulated Upstash cache failure");
    },
    async () => {
      const missed = await redis.safeGetJson("cache:v1:detail:seed-tkt-22");
      assert.equal(missed, null);
      assert.equal(urls.length, 1);

      // Cache is now in cooldown, so next safeGetJson skips fetch
      const skipped = await redis.safeGetJson("cache:v1:detail:seed-tkt-22");
      assert.equal(skipped, null);
      assert.equal(urls.length, 1);

      // Rate limiter must NOT be affected by cache cooldown
      const count = await redis.incrWithTtl("rl:mut:user1", 60);
      assert.equal(count, 1);
      assert.equal(urls.length, 2);
      assert.ok(urls[1].endsWith("/pipeline"));
    }
  );
});

test("safeSetNx fails fast on Upstash timeout and falls back to local throttle without throwing", async () => {
  let fetchCalls = 0;
  await withMockedUpstash(
    (_url, init) => {
      fetchCalls += 1;
      return new Promise((_resolve, reject) => {
        init.signal.addEventListener("abort", () => {
          reject(init.signal.reason || new DOMException("The operation was aborted due to timeout", "TimeoutError"));
        });
      });
    },
    async () => {
      assert.equal(typeof redis.safeSetNx, "function", "redis.safeSetNx must exist");
      const t0 = performance.now();
      const first = await redis.safeSetNx("lazy:batch:throttle:test", "1", 30);
      const firstMs = performance.now() - t0;

      assert.equal(first, true, "First call on timeout must acquire local fallback throttle");
      assert.equal(fetchCalls, 1);
      assert.ok(firstMs >= 1300 && firstMs < 2500, `Expected ~1500ms fail-fast timeout, got ${firstMs.toFixed(0)}ms`);

      // Second call during cooldown + local TTL must return false immediately without calling Upstash
      const t1 = performance.now();
      const second = await redis.safeSetNx("lazy:batch:throttle:test", "1", 30);
      const secondMs = performance.now() - t1;

      assert.equal(second, false, "Second call within TTL must be throttled locally");
      assert.equal(fetchCalls, 1, "Cooldown must prevent second Upstash call");
      assert.ok(secondMs < 50, `Expected instant local throttle, got ${secondMs.toFixed(1)}ms`);
    }
  );
});
