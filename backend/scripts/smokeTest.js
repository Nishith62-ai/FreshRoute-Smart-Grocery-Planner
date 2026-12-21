/**
 * End-to-end API smoke test against a RUNNING backend with a real database.
 *   npm run smoke            (default http://localhost:5000)
 *   API=http://localhost:5000 npm run smoke
 * It creates one temporary shopping list for a throwaway user id and deletes it again.
 * It never modifies stores, products or prices.
 */
const API = process.env.API || "http://localhost:5000";
const USER = `smoke-${Date.now()}`;
let failed = 0;

const call = async (method, path, body) => {
  const res = await fetch(API + path, {
    method,
    headers: { "Content-Type": "application/json", "x-user-id": USER },
    body: body ? JSON.stringify(body) : undefined
  });
  let json = null;
  try { json = await res.json(); } catch (_) { /* non-JSON */ }
  return { status: res.status, json };
};

const check = (name, cond, extra = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  - " + extra : ""}`);
  if (!cond) failed++;
};

(async () => {
  let r = await call("GET", "/api/health");
  check("health: database connected", r.status === 200 && r.json?.database?.connected, JSON.stringify(r.json?.database));
  if (r.status !== 200) { console.log("Database not connected - stopping. Run: npm run diagnose:db"); process.exit(1); }

  r = await call("GET", "/api/stats");
  check("stats", r.status === 200 && r.json.stats.stores > 0, JSON.stringify(r.json?.stats));

  r = await call("GET", "/api/stores?limit=5");
  check("GET stores", r.status === 200 && r.json.stores.length > 0, `total=${r.json?.total}`);
  const s0 = r.json.stores[0];
  check("store has GeoJSON [lng,lat]", Array.isArray(s0?.location?.coordinates) && s0.location.coordinates.length === 2);

  r = await call("GET", `/api/stores/${s0._id}`);
  check("GET store by id", r.status === 200);
  r = await call("GET", "/api/stores/not-an-id");
  check("GET store invalid id -> 400", r.status === 400);
  r = await call("GET", "/api/stores/categories");
  check("GET store categories (route not shadowed by :id)", r.status === 200 && Array.isArray(r.json.categories));
  r = await call("GET", "/api/stores/nearby?lat=12.9716&lng=77.5946&radius=3");
  check("GET nearby stores", r.status === 200, `count=${r.json?.count}`);

  r = await call("GET", "/api/products");
  check("GET products", r.status === 200 && r.json.products.length > 0, `total=${r.json?.total}`);
  const products = r.json.products;
  r = await call("GET", "/api/products/categories");
  check("GET product categories", r.status === 200 && Array.isArray(r.json.categories));
  r = await call("GET", `/api/products?search=${encodeURIComponent(products[0].name)}`);
  check("product search", r.status === 200 && r.json.products.length >= 1);

  r = await call("GET", "/api/prices?limit=100");
  check("GET prices", r.status === 200 && r.json.prices.length > 0, `total=${r.json?.total}`);
  const withPrices = r.json.prices;
  const pid = withPrices[0].productId._id;
  r = await call("GET", `/api/prices/compare/${pid}`);
  check("price comparison for a product", r.status === 200 && r.json.result.lowestPrice !== null, `lowest=${r.json?.result?.lowestPrice}`);

  const priced = [...new Set(withPrices.map((p) => p.productId._id))].slice(0, 3);
  r = await call("POST", "/api/optimizer", { productIds: priced });
  check("optimizer POST", r.status === 200 && r.json.success, r.json?.message || `best=${r.json?.bestOptionType}`);
  check("optimizer states Haversine is straight-line", /straight-line/i.test(r.json?.methodology?.distanceMethod || ""));
  r = await call("POST", "/api/optimizer", { productIds: [] });
  check("optimizer rejects empty list -> 400", r.status === 400);
  r = await call("POST", "/api/optimizer", { productIds: ["abc"] });
  check("optimizer rejects bad id -> 400", r.status === 400);

  r = await call("POST", "/api/shopping-lists", { listName: "Smoke test list" });
  check("create shopping list", r.status === 201);
  const id = r.json.list._id;
  r = await call("GET", "/api/shopping-lists");
  check("list shopping lists", r.status === 200 && r.json.lists.some((l) => l._id === id));
  r = await call("POST", `/api/shopping-lists/${id}/items`, { productId: priced[0], quantity: 2 });
  check("add item", r.status === 201 && r.json.list.items.length === 1, `total=${r.json?.list?.totalEstimatedCost}`);
  const itemId = r.json.list.items[0]._id;
  r = await call("PUT", `/api/shopping-lists/${id}/items/${itemId}`, { quantity: 3 });
  check("update item quantity", r.status === 200 && r.json.list.items[0].quantity === 3);
  r = await call("PUT", `/api/shopping-lists/${id}`, { listName: "Smoke test renamed" });
  check("rename list", r.status === 200 && r.json.list.listName === "Smoke test renamed");
  r = await call("GET", `/api/shopping-lists/${id}`);
  check("get list by id", r.status === 200);
  r = await call("DELETE", `/api/shopping-lists/${id}/items/${itemId}`);
  check("remove item", r.status === 200 && r.json.list.items.length === 0 && r.json.list.totalEstimatedCost === 0);
  r = await call("DELETE", `/api/shopping-lists/${id}`);
  check("delete list", r.status === 200);
  r = await call("GET", `/api/shopping-lists/${id}`);
  check("deleted list -> 404", r.status === 404);

  console.log(failed ? `\n${failed} check(s) FAILED` : "\nAll checks passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error("Smoke test crashed:", e.message); process.exit(1); });
