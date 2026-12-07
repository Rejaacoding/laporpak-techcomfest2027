import test from "node:test";
import assert from "node:assert/strict";
import {
  getHomePathForUser,
  hasMobileBottomNav,
  resolveBottomNavTab,
} from "../src/utils/mobileNav.ts";

test("hasMobileBottomNav hides bottom bar for guests and enables it for WARGA and ADMIN_DINAS", () => {
  assert.equal(hasMobileBottomNav(null), false);
  assert.equal(hasMobileBottomNav(undefined), false);
  assert.equal(hasMobileBottomNav({ role: "WARGA" }), true);
  assert.equal(hasMobileBottomNav({ role: "ADMIN_DINAS" }), true);
});

test("getHomePathForUser routes ADMIN_DINAS to /dinas and others to /", () => {
  assert.equal(getHomePathForUser(null), "/");
  assert.equal(getHomePathForUser({ role: "WARGA" }), "/");
  assert.equal(getHomePathForUser({ role: "ADMIN_DINAS" }), "/dinas");
});

test("resolveBottomNavTab resolves active tabs accurately for WARGA and ADMIN_DINAS", () => {
  const warga = { role: "WARGA" };
  const dinas = { role: "ADMIN_DINAS" };

  assert.equal(resolveBottomNavTab(warga, "/"), "beranda");
  assert.equal(resolveBottomNavTab(warga, "/peta"), "peta");
  assert.equal(resolveBottomNavTab(warga, "/lapor"), "lapor");
  assert.equal(resolveBottomNavTab(warga, "/catatan"), "rapor");
  assert.equal(resolveBottomNavTab(warga, "/profil"), "profil");
  assert.equal(resolveBottomNavTab(warga, "/tiket/tkt_123"), null);

  assert.equal(resolveBottomNavTab(dinas, "/dinas"), "antrean");
  assert.equal(resolveBottomNavTab(dinas, "/dinas/peta"), "peta");
  assert.equal(resolveBottomNavTab(dinas, "/dinas/catatan"), "rapor");
  assert.equal(resolveBottomNavTab(dinas, "/profil"), "profil");
  assert.equal(resolveBottomNavTab(dinas, "/tiket/tkt_123"), null);
  assert.equal(resolveBottomNavTab(dinas, "/dinas", "beranda"), "antrean");
});
