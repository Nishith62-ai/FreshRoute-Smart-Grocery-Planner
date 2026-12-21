import { Store, ShoppingBasket, Database, Wifi, Tags, ListChecks, MapPin, Route } from "lucide-react";
import useFetch from "../components/useFetch";
import { Loading, ErrorBox, Empty, storeLabel } from "../components/StateViews";

const shortcuts = [
  { page: "Stores", icon: Store, text: "Discover stores on the map" },
  { page: "Products", icon: ShoppingBasket, text: "Browse the product catalogue" },
  { page: "Price Comparison", icon: Tags, text: "Compare prices across stores" },
  { page: "Shopping Optimizer", icon: Route, text: "Single vs multi-store plan" },
  { page: "Shopping Lists", icon: ListChecks, text: "Create and manage lists" },
];

export default function Dashboard({ onNavigate }) {
  const { data, loading, error, reload } = useFetch(async (api, signal) => {
    // /health answers 503 when the DB is down, so read it without throwing.
    const healthPromise = api
      .get("/health", { signal, validateStatus: () => true })
      .then((r) => ({ reachable: true, ok: r.status === 200, body: r.data }));

    const health = await healthPromise;
    if (!health.ok) return { health, stats: null, stores: [], products: [] };

    const [stats, stores, products] = await Promise.all([
      api.get("/stats", { signal }),
      api.get("/stores?limit=5&named=true", { signal }),
      api.get("/products?limit=5", { signal }),
    ]);

    return {
      health,
      stats: stats.data.stats,
      stores: stores.data.stores || [],
      products: products.data.products || [],
    };
  }, []);

  const dbDown = data && !data.health.ok;
  const stats = data?.stats;

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">GROCERY MANAGEMENT</p>
          <h1>Dashboard</h1>
          <p className="subtitle">Plan smarter. Compare prices. Save on every trip.</p>
        </div>
        <div className="date-label">FreshRoute Workspace</div>
      </div>

      {loading && <Loading label="Loading your grocery data..." />}
      {error && <ErrorBox message={error} onRetry={reload} />}

      {dbDown && (
        <ErrorBox
          message={`The API is running but the database is not available. ${data.health.body?.database?.error || ""} ${data.health.body?.database?.hint || ""}`}
          onRetry={reload}
        />
      )}

      {stats && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <span>Store records</span>
              <h2>{stats.stores.toLocaleString("en-IN")}</h2>
              <p>
                Imported from OpenStreetMap ({stats.namedStores.toLocaleString("en-IN")} named,{" "}
                {stats.unnamedStores.toLocaleString("en-IN")} without a name)
              </p>
            </div>
            <div className="stat-card">
              <span>Products</span>
              <h2>{stats.products}</h2>
              <p>Products in your catalogue</p>
            </div>
            <div className="stat-card">
              <span>Price records</span>
              <h2>{stats.prices}</h2>
              <p>{stats.samplePrices} are sample/demo prices</p>
            </div>
            <div className="stat-card">
              <span>Backend status</span>
              <h2 className="online">
                <Wifi size={18} style={{ verticalAlign: "-3px" }} /> Connected
              </h2>
              <p>
                <Database size={11} /> MongoDB: {data.health.body?.database?.database || "connected"}
              </p>
            </div>
          </div>

          <div className="shortcut-grid">
            {shortcuts.map(({ page, icon: Icon, text }) => (
              <button key={page} type="button" className="shortcut" onClick={() => onNavigate(page)}>
                <Icon size={20} />
                <span>
                  <strong>{page}</strong>
                  <small>{text}</small>
                </span>
              </button>
            ))}
          </div>

          <div className="content-grid">
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Grocery Stores</h2>
                  <p>Named store records from your database</p>
                </div>
                <button type="button" onClick={() => onNavigate("Stores")}>View stores</button>
              </div>
              {data.stores.length === 0 && <Empty message="No stores found. Run the store import scripts." />}
              {data.stores.map((store) => (
                <div className="store-row" key={store._id}>
                  <div className="store-icon"><MapPin size={20} /></div>
                  <div>
                    <strong>{storeLabel(store)}</strong>
                    <p>{store.category || "grocery"}</p>
                  </div>
                </div>
              ))}
            </section>

            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Product Catalogue</h2>
                  <p>Available grocery products</p>
                </div>
                <button type="button" onClick={() => onNavigate("Products")}>View products</button>
              </div>
              {data.products.length === 0 && <Empty message="No products found. Run npm run seed:products." />}
              {data.products.map((product) => (
                <div className="product-row" key={product._id}>
                  <div className="product-icon"><ShoppingBasket size={19} /></div>
                  <div>
                    <strong>{product.name}</strong>
                    <p>{product.quantity} {product.unit}</p>
                  </div>
                </div>
              ))}
            </section>
          </div>

          <p className="attribution">
            Store data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors (ODbL).
            Prices marked “sample” are demo data, not live market prices.
          </p>
        </>
      )}
    </>
  );
}
