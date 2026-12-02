import test from "node:test";
import assert from "node:assert/strict";
import {
  createAuthStorageController,
  REMEMBER_SESSION_KEY,
} from "../src/utils/authStorage.ts";

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => {
      map.set(key, String(value));
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

test("authStorage writes to localStorage when rememberMe is true and clears sessionStorage", () => {
  const local = makeMemoryStorage();
  const session = makeMemoryStorage();
  const ctrl = createAuthStorageController(local, session);

  session.setItem("sb-token", "old-session-token");
  ctrl.setRememberSession(true);
  ctrl.storage.setItem("sb-token", "persisted-token");

  assert.equal(ctrl.getRememberSession(), true);
  assert.equal(local.getItem(REMEMBER_SESSION_KEY), "1");
  assert.equal(local.getItem("sb-token"), "persisted-token");
  assert.equal(session.getItem("sb-token"), null);
  assert.equal(ctrl.storage.getItem("sb-token"), "persisted-token");
});

test("authStorage writes to sessionStorage when rememberMe is false and clears localStorage", () => {
  const local = makeMemoryStorage();
  const session = makeMemoryStorage();
  const ctrl = createAuthStorageController(local, session);

  local.setItem("sb-token", "old-local-token");
  ctrl.setRememberSession(false);
  ctrl.storage.setItem("sb-token", "ephemeral-token");

  assert.equal(ctrl.getRememberSession(), false);
  assert.equal(local.getItem(REMEMBER_SESSION_KEY), "0");
  assert.equal(session.getItem("sb-token"), "ephemeral-token");
  assert.equal(local.getItem("sb-token"), null);
  assert.equal(ctrl.storage.getItem("sb-token"), "ephemeral-token");

  ctrl.storage.removeItem("sb-token");
  assert.equal(session.getItem("sb-token"), null);
  assert.equal(local.getItem("sb-token"), null);
});
