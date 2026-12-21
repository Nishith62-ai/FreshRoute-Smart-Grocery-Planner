const { shortestLoopKm, combinations } = require("./geo");

const round2 = (n) => Math.round(n * 100) / 100;
const MAX_CANDIDATE_STORES = 12;
const MAX_STORES_PER_TRIP = 3;

/**
 * Pure optimizer logic (no database access) so it can be unit tested.
 *
 * products:   [{ _id, name }]
 * prices:     [{ productId, storeId, price, source, updatedAt }]  (available prices only)
 * stores:     [{ _id, name, brand, category, location:{coordinates:[lon,lat]} }]
 * quantities: { [productId]: number }   (defaults to 1)
 * origin:     { lat, lon } | null       (optional start/end point of the trip)
 * perKm:      travel cost per km of straight-line distance
 */
const computeOptions = ({ products, prices, stores, quantities = {}, origin = null, perKm = 10 }) => {
  const productIds = products.map((p) => String(p._id));
  const productInfo = Object.fromEntries(products.map((p) => [String(p._id), p]));

  const storeMap = {};
  const locations = {};
  stores.forEach((s) => {
    const id = String(s._id);
    storeMap[id] = {
      id,
      name: s.name || s.brand || "Unnamed grocery store",
      category: s.category || null,
      hasName: Boolean(s.name || s.brand)
    };
    const c = s.location?.coordinates;
    if (Array.isArray(c) && c.length === 2 && Number.isFinite(c[0]) && Number.isFinite(c[1])) {
      locations[id] = { lon: c[0], lat: c[1] };
    }
  });

  // Newest price per (product, store). Input may be unsorted.
  const priceMap = {};
  [...prices]
    .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0))
    .forEach((item) => {
      const pid = String(item.productId);
      const sid = String(item.storeId);
      priceMap[pid] = priceMap[pid] || {};
      if (!priceMap[pid][sid]) priceMap[pid][sid] = item;
    });

  const unavailableProducts = products
    .filter((p) => !priceMap[String(p._id)] || Object.keys(priceMap[String(p._id)]).length === 0)
    .map((p) => ({ productId: String(p._id), name: p.name }));

  const storeIds = [...new Set(prices.map((p) => String(p.storeId)))].filter((id) => storeMap[id]);

  const buildOption = (selected) => {
    const assignments = [];
    let productTotal = 0;
    const used = new Set();

    for (const pid of productIds) {
      let best = null;
      for (const sid of selected) {
        const rec = priceMap[pid]?.[sid];
        if (rec && (!best || rec.price < best.price)) best = { ...rec, storeId: sid };
      }
      if (!best) return null;

      const qty = quantities[pid] || 1;
      const lineTotal = round2(best.price * qty);
      productTotal += lineTotal;
      used.add(best.storeId);

      assignments.push({
        productId: pid,
        productName: productInfo[pid].name,
        quantity: qty,
        unitPrice: best.price,
        lineTotal,
        assignedStore: storeMap[best.storeId].name,
        storeId: best.storeId,
        source: best.source || "sample"
      });
    }

    const usedIds = [...used];
    const points = usedIds.map((id) => locations[id]).filter(Boolean);
    const missingCoordinates = points.length !== usedIds.length;

    // A trip needs a travel estimate when it has >1 store, or a start point is given.
    const needsTravel = usedIds.length > 1 || Boolean(origin);
    const distanceKm = needsTravel && !missingCoordinates ? shortestLoopKm(points, origin) : 0;
    const travelCost = round2(distanceKm * perKm);

    productTotal = round2(productTotal);

    return {
      productTotal,
      straightLineDistanceKm: round2(distanceKm),
      estimatedTravelCost: travelCost,
      travelEstimateComplete: !missingCoordinates,
      totalCost: round2(productTotal + travelCost),
      containsSamplePrices: assignments.some((a) => a.source !== "verified"),
      stores: usedIds.map((id) => storeMap[id]),
      products: assignments
    };
  };

  const singleStoreOptions = storeIds
    .map((id) => buildOption([id]))
    .filter(Boolean)
    .sort((a, b) => a.totalCost - b.totalCost);

  const candidates = storeIds
    .map((id) => ({ id, count: productIds.filter((pid) => priceMap[pid]?.[id]).length }))
    .sort((a, b) => b.count - a.count)
    .slice(0, MAX_CANDIDATE_STORES)
    .map((c) => c.id);

  const seen = new Set();
  const multiStoreOptions = [];
  for (let size = 2; size <= MAX_STORES_PER_TRIP; size++) {
    if (size > candidates.length) continue;
    for (const combo of combinations(candidates, size)) {
      const option = buildOption(combo);
      if (!option || option.stores.length < 2) continue;
      const key = option.stores.map((s) => s.id).sort().join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      multiStoreOptions.push(option);
    }
  }
  multiStoreOptions.sort((a, b) => a.totalCost - b.totalCost);

  const bestSingle = singleStoreOptions[0] || null;
  const bestMulti = multiStoreOptions[0] || null;
  const bestOverall = [bestSingle, bestMulti].filter(Boolean).sort((a, b) => a.totalCost - b.totalCost)[0] || null;

  return {
    singleStoreOptions: singleStoreOptions.slice(0, 5),
    singleStoreOption: bestSingle,
    multiStoreOptions: multiStoreOptions.slice(0, 5),
    bestMultiStoreOption: bestMulti,
    bestOption: bestOverall,
    bestOptionType: bestOverall ? (bestOverall === bestSingle ? "single-store" : "multi-store") : null,
    savingsComparedWithSingleStore:
      bestSingle && bestOverall ? round2(Math.max(0, bestSingle.totalCost - bestOverall.totalCost)) : null,
    unavailableProducts
  };
};

module.exports = { computeOptions };
