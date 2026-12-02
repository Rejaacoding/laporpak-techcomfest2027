import assert from "node:assert/strict";
import test from "node:test";
import {
  DEPARTMENTS,
  detectRegionFromCoords,
  resolveDepartmentForTicket,
} from "../../backend/src/shared/constants.js";

test("detectRegionFromCoords splits Surabaya and Sidoarjo accurately", () => {
  assert.equal(detectRegionFromCoords(-7.2914, 112.7393), "SURABAYA"); // Taman Bungkul
  assert.equal(detectRegionFromCoords(-7.3285, 112.7615), "SURABAYA"); // Rungkut
  assert.equal(detectRegionFromCoords(-7.3502, 112.7289), "SIDOARJO"); // Bundaran Waru
  assert.equal(detectRegionFromCoords(-7.4468, 112.7183), "SIDOARJO"); // Alun-Alun Sidoarjo
});

test("resolveDepartmentForTicket routes category + GPS to exact regional department", () => {
  assert.equal(resolveDepartmentForTicket("PJU_MATI", -7.2914, 112.7393), "DISHUB_SBY");
  assert.equal(resolveDepartmentForTicket("PJU_MATI", -7.3762, 112.7654), "DISHUB_SDA");
  assert.equal(resolveDepartmentForTicket("JALAN_BERLUBANG", -7.4468, 112.7183), "DPU_SDA");
  assert.equal(resolveDepartmentForTicket("JALAN_AMBLES", -7.3167, 112.7351), "DPU_SBY");
  assert.equal(resolveDepartmentForTicket("SAMPAH_LIAR", -7.4601, 112.7142), "DLH_SDA");
  assert.equal(resolveDepartmentForTicket("REKLAME_LIAR", -7.2588, 112.7377), "SATPOLPP_SBY");
  assert.equal(resolveDepartmentForTicket("REKLAME_LIAR", -7.3585, 112.7282), "SATPOLPP_SDA");
  assert.equal(Object.keys(DEPARTMENTS).length, 8);
});
