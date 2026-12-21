import { useMemo, useState } from "react";
import { TrendingDown, Search } from "lucide-react";
import useFetch from "../components/useFetch";
import { Loading, ErrorBox, Empty, SourceBadge, rupees, storeLabel } from "../components/StateViews";
import "./PriceComparison.css";

// Load every page so totals and the lowest price are not silently limited to 100 rows.
const loadAllPrices = async (api, signal) => {
  const first = await api.get("/prices?limit=100&page=1", { signal });
  let prices = first.data.prices || [];
  const pages = first.data.totalPages || 1;
  for (let page = 2; page <= Math.min(pages, 20); page++) {
    const next = await api.get(`/prices?limit=100&page=${page}`, { signal });
    prices = prices.concat(next.data.prices || []);
  }
  return { prices, total: first.data.total || prices.length };
};

export default function PriceComparison() {
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("low");

  const { data, loading, error, reload } = useFetch(loadAllPrices, []);
  const prices = useMemo(() => data?.prices || [], [data]);

  // Lowest available price per product, to flag the best deal in each product group.
  const bestPerProduct = useMemo(() => {
    const best = {};
    prices.forEach((p) => {
      if (!p.availability || !p.productId?._id) return;
      const id = p.productId._id;
      if (best[id] === undefined || p.price < best[id]) best[id] = p.price;
    });
    return best;
  }, [prices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prices
      .filter((item) => !q || (item.productId?.name || "").toLowerCase().includes(q))
      .sort((a, b) => (sortOrder === "low" ? a.price - b.price : b.price - a.price));
  }, [prices, search, sortOrder]);

  const lowest = useMemo(() => {
    const available = filtered.filter((p) => p.availability);
    return available.length ? available.reduce((m, p) => (p.price < m.price ? p : m)) : null;
  }, [filtered]);

  const hasSample = prices.some((p) => p.source !== "verified");

  return (
    <div className="comparison-page">
      <div className="comparison-heading">
        <div>
          <h2>Price Comparison</h2>
          <p>Compare grocery prices across stores in the database.</p>
        </div>
        <span className="comparison-count">{filtered.length} price records</span>
      </div>

      <div className="comparison-summary">
        <div className="summary-icon"><TrendingDown size={25} /></div>
        <div>
          <p>Lowest listed price{search ? ` for “${search}”` : " (any product)"}</p>
          <h2>{lowest ? rupees(lowest.price) : "-"}</h2>
          <small>
            {lowest
              ? `${lowest.productId?.name || "Unknown product"} at ${storeLabel(lowest.storeId)}${lowest.source !== "verified" ? " · sample price" : ""}`
              : "No available price records"}
          </small>
        </div>
      </div>

      <div className="comparison-filters">
        <div className="comparison-search">
          <Search size={18} />
          <input type="text" placeholder="Search product..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} aria-label="Sort by price">
          <option value="low">Price: Low to High</option>
          <option value="high">Price: High to Low</option>
        </select>
      </div>

      {hasSample && (
        <div className="sample-notice">
          Prices labelled “Sample / demo” are placeholder data for demonstration. They are <strong>not</strong> verified live market prices.
        </div>
      )}

      {loading ? (
        <Loading label="Loading prices..." />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : prices.length === 0 ? (
        <Empty message="No price records found. Run npm run seed:prices in the backend." />
      ) : (
        <div className="comparison-table-wrapper">
          <table className="comparison-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Store reference</th>
                <th>Price</th>
                <th>Availability</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const isBest = item.availability && bestPerProduct[item.productId?._id] === item.price;
                return (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.productId?.name || "Unknown product"}</strong>
                      {item.productId?.quantity ? (
                        <div className="muted">{item.productId.quantity} {item.productId.unit}</div>
                      ) : null}
                    </td>
                    <td>
                      {storeLabel(item.storeId)}
                      {item.storeId?.category && <div className="muted">{item.storeId.category}</div>}
                    </td>
                    <td className="comparison-price">
                      {rupees(item.price)} {isBest && <span className="badge badge-verified">Lowest for product</span>}
                    </td>
                    <td>
                      <span className={item.availability ? "availability available" : "availability unavailable"}>
                        {item.availability ? "Available" : "Unavailable"}
                      </span>
                    </td>
                    <td><SourceBadge source={item.source} /></td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan="5">No matching prices found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
