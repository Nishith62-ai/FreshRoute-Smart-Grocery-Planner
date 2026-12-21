import { useMemo, useState } from "react";
import { Route, Navigation, Info } from "lucide-react";
import api, { errorMessage } from "../api";
import useFetch from "../components/useFetch";
import { Loading, ErrorBox, Empty, SourceBadge, rupees } from "../components/StateViews";
import "./Optimizer.css";

function OptionCard({ title, option, highlight }) {
  if (!option) {
    return (
      <div className="card opt-card">
        <h3>{title}</h3>
        <p className="muted">Not available for this selection.</p>
      </div>
    );
  }

  return (
    <div className={`card opt-card ${highlight ? "opt-best" : ""}`}>
      <h3>{title}</h3>
      <p className="muted">{option.stores.map((s) => s.name).join(" + ")}</p>

      <dl className="opt-totals">
        <div><dt>Products</dt><dd>{rupees(option.productTotal)}</dd></div>
        <div>
          <dt>Est. travel</dt>
          <dd>{rupees(option.estimatedTravelCost)}</dd>
        </div>
        <div className="opt-total"><dt>Total</dt><dd>{rupees(option.totalCost)}</dd></div>
      </dl>

      <p className="muted">
        Straight-line trip: {option.straightLineDistanceKm} km
        {!option.travelEstimateComplete && " (some stores lack coordinates; travel not fully estimated)"}
      </p>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>Product</th><th>Buy at</th><th className="num">Qty</th><th className="num">Line</th><th>Source</th></tr>
          </thead>
          <tbody>
            {option.products.map((p) => (
              <tr key={p.productId}>
                <td>{p.productName}</td>
                <td>{p.assignedStore}</td>
                <td className="num">{p.quantity}</td>
                <td className="num">{rupees(p.lineTotal)}</td>
                <td><SourceBadge source={p.source} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Optimizer() {
  const [selected, setSelected] = useState({}); // productId -> quantity
  const [filter, setFilter] = useState("");
  const [perKm, setPerKm] = useState(10);
  const [origin, setOrigin] = useState(null);
  const [locError, setLocError] = useState("");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [runError, setRunError] = useState("");

  const { data, loading, error, reload } = useFetch(
    (a, signal) => a.get("/products?limit=500", { signal }).then((r) => r.data),
    []
  );
  const products = useMemo(() => data?.products || [], [data]);
  const shown = products.filter((p) => `${p.name} ${p.brand || ""}`.toLowerCase().includes(filter.trim().toLowerCase()));
  const ids = Object.keys(selected);

  const toggle = (id) =>
    setSelected((s) => {
      const next = { ...s };
      if (next[id]) delete next[id];
      else next[id] = 1;
      return next;
    });

  const useMyLocation = () => {
    setLocError("");
    if (!navigator.geolocation) return setLocError("Geolocation is not supported by this browser.");
    navigator.geolocation.getCurrentPosition(
      (pos) => setOrigin({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setLocError("Could not get your location (permission denied or unavailable)."),
      { timeout: 10000 }
    );
  };

  const run = async () => {
    setRunning(true);
    setRunError("");
    setResult(null);
    try {
      const body = { productIds: ids, quantities: selected, travelCostPerKm: Number(perKm) };
      if (origin) body.origin = origin;
      const res = await api.post("/optimizer", body);
      setResult(res.data);
    } catch (err) {
      setRunError(errorMessage(err, "Optimization failed."));
    } finally {
      setRunning(false);
    }
  };

  const m = result?.methodology;

  return (
    <div className="optimizer-page">
      <div className="page-title">
        <div>
          <h2>Shopping Optimizer</h2>
          <p>Compare buying everything at one store with splitting the list across up to three stores.</p>
        </div>
        <span className="pill">{ids.length} selected</span>
      </div>

      <div className="notice notice-info">
        <Info size={14} style={{ verticalAlign: "-2px" }} /> Travel cost uses <strong>straight-line (Haversine) distance, not road distance</strong>,
        multiplied by an assumed rate per km. No real-time prices or road routes are used.
      </div>

      <div className="optimizer-layout">
        <section className="card">
          <h3>1. Choose products</h3>
          <input className="input" style={{ width: "100%", marginBottom: 12 }} placeholder="Filter products..." value={filter} onChange={(e) => setFilter(e.target.value)} />

          {loading ? (
            <Loading label="Loading products..." />
          ) : error ? (
            <ErrorBox message={error} onRetry={reload} />
          ) : products.length === 0 ? (
            <Empty message="No products available." />
          ) : (
            <div className="pick-list">
              {shown.map((p) => (
                <label key={p._id} className={`pick-row ${selected[p._id] ? "on" : ""}`}>
                  <input type="checkbox" checked={Boolean(selected[p._id])} onChange={() => toggle(p._id)} />
                  <span className="pick-name">
                    <strong>{p.name}</strong>
                    <small>{p.brand || ""} · {p.quantity} {p.unit}</small>
                  </span>
                  {selected[p._id] && (
                    <input
                      type="number" min="1" max="99" className="input input-qty" aria-label={`Quantity of ${p.name}`}
                      value={selected[p._id]}
                      onChange={(e) => setSelected((s) => ({ ...s, [p._id]: Math.max(1, Math.min(99, parseInt(e.target.value, 10) || 1)) }))}
                      onClick={(e) => e.stopPropagation()}
                    />
                  )}
                </label>
              ))}
              {shown.length === 0 && <p className="muted">No matching products.</p>}
            </div>
          )}
        </section>

        <section className="card">
          <h3>2. Trip settings</h3>
          <div className="form-row" style={{ marginBottom: 12 }}>
            <label className="muted" htmlFor="perkm">Assumed travel cost per km (₹)</label>
            <input id="perkm" type="number" min="0" max="1000" step="0.5" className="input input-qty" value={perKm} onChange={(e) => setPerKm(e.target.value)} />
          </div>

          <div className="form-row" style={{ marginBottom: 12 }}>
            <button type="button" className="btn btn-light btn-sm" onClick={useMyLocation}>
              <Navigation size={14} /> Use my location as start/end
            </button>
            {origin && (
              <>
                <span className="muted">{origin.lat.toFixed(4)}, {origin.lng.toFixed(4)}</span>
                <button type="button" className="btn btn-light btn-sm" onClick={() => setOrigin(null)}>Clear</button>
              </>
            )}
          </div>
          {locError && <p className="muted" style={{ color: "#b42318" }}>{locError}</p>}
          <p className="muted" style={{ marginBottom: 14 }}>
            {origin
              ? "Trips start and end at your location, so even a single store has a travel cost."
              : "Without a start point, a single-store trip has no travel cost; multi-store trips are costed between the stores."}
          </p>

          <button type="button" className="btn" disabled={ids.length === 0 || running} onClick={run}>
            <Route size={16} /> {running ? "Optimizing..." : "Optimize my shopping"}
          </button>
          {ids.length === 0 && <p className="muted" style={{ marginTop: 8 }}>Select at least one product.</p>}
        </section>
      </div>

      {runError && <div style={{ marginTop: 18 }}><ErrorBox message={runError} /></div>}

      {result && (
        <div className="opt-results">
          <h3 className="section-title">Results</h3>

          {result.message && <div className="notice">{result.message}</div>}

          {result.bestOption && (
            <div className="opt-summary card">
              <div>
                <span className="muted">Best option</span>
                <h2>{result.bestOptionType === "multi-store" ? "Multiple stores" : "Single store"}: {rupees(result.bestOption.totalCost)}</h2>
              </div>
              <div>
                <span className="muted">Savings vs. best single store</span>
                <h2>{result.savingsComparedWithSingleStore === null ? "n/a (no single store has every item)" : rupees(result.savingsComparedWithSingleStore)}</h2>
              </div>
              {result.bestOption.containsSamplePrices && <span className="badge badge-sample">Based on sample / demo prices</span>}
            </div>
          )}

          {result.unavailableProducts?.length > 0 && (
            <div className="notice">
              No available price for: {result.unavailableProducts.map((p) => p.name).join(", ")}.
            </div>
          )}

          <div className="opt-grid">
            <OptionCard title="Best single-store option" option={result.singleStoreOption} highlight={result.bestOptionType === "single-store"} />
            <OptionCard title="Best multi-store option" option={result.bestMultiStoreOption || result.multiStoreOptions?.[0]} highlight={result.bestOptionType === "multi-store"} />
          </div>

          {result.multiStoreOptions?.length > 1 && (
            <div className="card" style={{ marginTop: 18 }}>
              <h3>Other multi-store combinations</h3>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Stores</th><th className="num">Products</th><th className="num">Travel</th><th className="num">Total</th></tr></thead>
                  <tbody>
                    {result.multiStoreOptions.map((o, i) => (
                      <tr key={i}>
                        <td>{o.stores.map((s) => s.name).join(" + ")}</td>
                        <td className="num">{rupees(o.productTotal)}</td>
                        <td className="num">{rupees(o.estimatedTravelCost)}</td>
                        <td className="num"><strong>{rupees(o.totalCost)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {m && (
            <div className="card method" style={{ marginTop: 18 }}>
              <h3>How this is calculated</h3>
              <ol>{m.steps.map((s) => <li key={s}>{s}</li>)}</ol>
              <p><strong>Distance:</strong> {m.distanceMethod}. {m.distanceDisclaimer}</p>
              <p><strong>Travel cost:</strong> {m.travelCostNote} Rate used: ₹{m.travelCostPerKm}/km.</p>
              <p><strong>Prices:</strong> {m.priceNote}</p>
              <p className="muted">{m.limits}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
