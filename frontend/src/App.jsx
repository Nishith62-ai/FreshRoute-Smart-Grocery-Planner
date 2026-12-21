import { useEffect, useState } from "react";
import {
  LayoutDashboard, Store, ShoppingBasket, Tags, Route, ListChecks, MapPin, Settings, Search, Menu, X,
} from "lucide-react";

import Dashboard from "./pages/Dashboard.jsx";
import Stores from "./pages/Stores.jsx";
import Products from "./pages/Products.jsx";
import PriceComparison from "./pages/PriceComparison.jsx";
import Optimizer from "./pages/Optimizer.jsx";
import ShoppingLists from "./pages/ShoppingLists.jsx";
import "./App.css";
import "./components/shared.css";

const navigation = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Stores", icon: Store },
  { name: "Products", icon: ShoppingBasket },
  { name: "Price Comparison", icon: Tags },
  { name: "Shopping Optimizer", icon: Route },
  { name: "Shopping Lists", icon: ListChecks },
];

const slug = (name) => name.toLowerCase().replace(/\s+/g, "-");
const pageFromHash = () => {
  const hash = window.location.hash.replace("#/", "");
  return navigation.find((n) => slug(n.name) === hash)?.name || "Dashboard";
};

function App() {
  const [activePage, setActivePage] = useState(pageFromHash);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchDraft, setSearchDraft] = useState("");
  const [productSearch, setProductSearch] = useState("");

  // Keep the URL hash in sync so refresh and the browser back button work.
  useEffect(() => {
    const onHash = () => setActivePage(pageFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const navigate = (name) => {
    window.location.hash = `#/${slug(name)}`;
    setActivePage(name);
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  };

  const submitSearch = (e) => {
    e.preventDefault();
    setProductSearch(searchDraft.trim());
    navigate("Products");
  };

  return (
    <div className="app-layout">
      {menuOpen && <div className="scrim" onClick={() => setMenuOpen(false)} />}

      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">F</div>
          <div>
            <h2>FreshRoute</h2>
            <span>SMART GROCERY PLANNER</span>
          </div>
          <button type="button" className="drawer-close" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <p className="menu-label">WORKSPACE</p>

        <nav>
          {navigation.map(({ name, icon: Icon }) => (
            <button
              key={name}
              type="button"
              className={`nav-item ${activePage === name ? "active" : ""}`}
              aria-current={activePage === name ? "page" : undefined}
              onClick={() => navigate(name)}
            >
              <Icon size={19} />
              <span>{name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <Settings size={18} />
          <span>FreshRoute v1.0</span>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button type="button" className="mobile-menu" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
            <Menu size={22} />
          </button>

          <form className="search-box" onSubmit={submitSearch} role="search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search groceries (press Enter)..."
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              aria-label="Search groceries"
            />
          </form>

          <span className="location-label">
            <MapPin size={16} />
            Bengaluru
          </span>
        </header>

        <section className="page-content">
          {activePage === "Stores" ? (
            <Stores />
          ) : activePage === "Products" ? (
            <Products initialSearch={productSearch} />
          ) : activePage === "Price Comparison" ? (
            <PriceComparison />
          ) : activePage === "Shopping Optimizer" ? (
            <Optimizer />
          ) : activePage === "Shopping Lists" ? (
            <ShoppingLists />
          ) : (
            <Dashboard onNavigate={navigate} />
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
