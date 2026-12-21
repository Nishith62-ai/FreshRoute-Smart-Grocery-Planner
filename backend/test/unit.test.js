const test = require("node:test");
const assert = require("node:assert/strict");
const { haversineKm, shortestLoopKm } = require("../utils/geo");
const { computeOptions } = require("../utils/optimizerCore");

// Real Bengaluru landmarks, used only as coordinates for distance checks.
const MG_ROAD = { lat: 12.9756, lon: 77.6068 };
const LALBAGH = { lat: 12.9507, lon: 77.5848 };

test("haversine distance is symmetric and plausible", () => {
  const d = haversineKm(MG_ROAD, LALBAGH);
  assert.ok(d > 3 && d < 4.5, `expected ~3.6 km, got ${d}`);
  assert.equal(haversineKm(MG_ROAD, MG_ROAD), 0);
  assert.ok(Math.abs(d - haversineKm(LALBAGH, MG_ROAD)) < 1e-9);
});

test("shortestLoopKm: one store = 0, two stores = 2x distance", () => {
  assert.equal(shortestLoopKm([MG_ROAD]), 0);
  const d = haversineKm(MG_ROAD, LALBAGH);
  assert.ok(Math.abs(shortestLoopKm([MG_ROAD, LALBAGH]) - 2 * d) < 1e-9);
});

const stores = [
  { _id: "s1", name: "Store One", location: { coordinates: [MG_ROAD.lon, MG_ROAD.lat] } },
  { _id: "s2", name: "Store Two", location: { coordinates: [LALBAGH.lon, LALBAGH.lat] } }
];
const products = [{ _id: "p1", name: "Rice" }, { _id: "p2", name: "Milk" }];
const mk = (p, s, price, source = "sample") => ({ productId: p, storeId: s, price, source, updatedAt: new Date() });

test("multi-store wins when savings exceed travel cost", () => {
  const prices = [mk("p1", "s1", 100), mk("p2", "s1", 500), mk("p1", "s2", 50), mk("p2", "s2", 600)];
  const r = computeOptions({ products, prices, stores, perKm: 1 });
  // single: s1 = 600, s2 = 650. multi: 50 + 500 = 550 + travel(~7.2 km * 1) = ~557
  assert.equal(r.singleStoreOption.stores[0].name, "Store One");
  assert.equal(r.singleStoreOption.totalCost, 600);
  assert.equal(r.bestOptionType, "multi-store");
  assert.ok(r.savingsComparedWithSingleStore > 30);
  assert.ok(r.bestOption.estimatedTravelCost > 0);
});

test("single store wins when travel cost outweighs savings", () => {
  const prices = [mk("p1", "s1", 100), mk("p2", "s1", 500), mk("p1", "s2", 99), mk("p2", "s2", 600)];
  const r = computeOptions({ products, prices, stores, perKm: 10 });
  assert.equal(r.bestOptionType, "single-store");
  assert.equal(r.savingsComparedWithSingleStore, 0);
});

test("product with no price is reported, not invented", () => {
  const prices = [mk("p1", "s1", 100)];
  const r = computeOptions({ products, prices, stores, perKm: 10 });
  assert.equal(r.bestOption, null);
  assert.deepEqual(r.unavailableProducts.map((p) => p.name), ["Milk"]);
});

test("quantities multiply line totals and sample flag is propagated", () => {
  const prices = [mk("p1", "s1", 10), mk("p2", "s1", 20, "verified")];
  const r = computeOptions({ products, prices, stores, quantities: { p1: 3 }, perKm: 10 });
  assert.equal(r.singleStoreOption.productTotal, 50);
  assert.equal(r.singleStoreOption.containsSamplePrices, true);
});

test("latest price per store/product is used", () => {
  const old = { ...mk("p1", "s1", 999), updatedAt: new Date("2020-01-01") };
  const prices = [old, mk("p1", "s1", 10), mk("p2", "s1", 20)];
  const r = computeOptions({ products, prices, stores, perKm: 10 });
  assert.equal(r.singleStoreOption.productTotal, 30);
});
