import { useEffect, useMemo, useState } from "react";
import { Search, Package } from "lucide-react";
import useFetch from "../components/useFetch";
import { Loading, ErrorBox, Empty, SourceBadge } from "../components/StateViews";
import "./Products.css";

export default function Products({ initialSearch = "" }) {
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState("All");

  useEffect(() => setSearch(initialSearch), [initialSearch]);

  const { data, loading, error, reload } = useFetch(
    (api, signal) => api.get("/products?limit=500", { signal }).then((r) => r.data),
    []
  );

  const products = useMemo(() => data?.products || [], [data]);
  const categories = useMemo(
    () => ["All", ...new Set(products.map((p) => p.category).filter(Boolean))],
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch = !q || `${p.name} ${p.brand || ""} ${p.category || ""}`.toLowerCase().includes(q);
      return matchesSearch && (category === "All" || p.category === category);
    });
  }, [products, search, category]);

  return (
    <div className="products-page">
      <div className="products-heading">
        <div>
          <h2>Product Catalogue</h2>
          <p>Browse grocery products stored in MongoDB.</p>
        </div>
        <span className="product-count">{filtered.length} products</span>
      </div>

      <div className="product-filters">
        <div className="product-search">
          <Search size={18} />
          <input type="text" placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
          {categories.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>

      {loading ? (
        <Loading label="Loading products..." />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : products.length === 0 ? (
        <Empty message="The product catalogue is empty. Run npm run seed:products in the backend." />
      ) : (
        <div className="product-grid">
          {filtered.map((product) => (
            <div className="product-card" key={product._id}>
              <div className="product-icon"><Package size={30} /></div>
              <span className="product-category">{product.category || "General"}</span>
              <h3>{product.name}</h3>
              <p>{product.brand || "Brand not specified"}</p>
              <div className="product-details">
                <span>Pack size: {product.quantity} {product.unit}</span>
                <SourceBadge source={product.source} />
              </div>
            </div>
          ))}
          {filtered.length === 0 && <Empty message="No matching products found." />}
        </div>
      )}
    </div>
  );
}
