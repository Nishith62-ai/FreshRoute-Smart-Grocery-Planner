import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import useFetch from "../components/useFetch";
import { Loading, ErrorBox, Empty, storeLabel } from "../components/StateViews";
import "./Stores.css";

const bengaluruCenter = [12.9716, 77.5946];
const PAGE_SIZE = 60;

function MapController({ stores, selected }) {
  const map = useMap();

  useEffect(() => {
    if (selected) {
      map.flyTo(selected.position, Math.max(map.getZoom(), 15), { duration: 0.6 });
    } else if (stores.length > 0) {
      map.fitBounds(stores.map((s) => s.position), { padding: [40, 40], maxZoom: 14 });
    }
  }, [stores, selected, map]);

  return null;
}

export default function Stores() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [namedOnly, setNamedOnly] = useState(true);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [selectedId, setSelectedId] = useState(null);

  const { data, loading, error, reload } = useFetch(
    (api, signal) => api.get("/stores?limit=2000", { signal }).then((r) => r.data),
    []
  );

  // GeoJSON stores [longitude, latitude]; Leaflet wants [latitude, longitude].
  const stores = useMemo(
    () =>
      (data?.stores || [])
        .map((store) => {
          const c = store.location?.coordinates;
          if (!Array.isArray(c) || c.length < 2 || !Number.isFinite(+c[0]) || !Number.isFinite(+c[1])) return null;
          return { ...store, position: [Number(c[1]), Number(c[0])] };
        })
        .filter(Boolean),
    [data]
  );

  const categories = useMemo(() => [...new Set(stores.map((s) => s.category).filter(Boolean))], [stores]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stores.filter((s) => {
      if (namedOnly && !s.name) return false;
      if (category !== "all" && s.category !== category) return false;
      return !q || `${s.name || ""} ${s.brand || ""} ${s.category || ""} ${s.address || ""}`.toLowerCase().includes(q);
    });
  }, [stores, search, category, namedOnly]);

  const selected = filtered.find((s) => s._id === selectedId) || null;
  const unnamedCount = stores.filter((s) => !s.name).length;

  return (
    <div className="stores-page">
      <div className="stores-heading">
        <div>
          <h2>Grocery Store Discovery</h2>
          <p>Explore grocery stores across Bengaluru.</p>
        </div>
        <span className="store-count">
          {filtered.length} of {data?.total ?? stores.length} stores shown
        </span>
      </div>

      <div className="store-filters">
        <input
          className="store-search"
          type="text"
          placeholder="Search by store name, category or address..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setVisible(PAGE_SIZE); setSelectedId(null); }}
        />
        <select className="select" value={category} onChange={(e) => { setCategory(e.target.value); setVisible(PAGE_SIZE); }}>
          <option value="all">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <label className="check">
          <input type="checkbox" checked={namedOnly} onChange={(e) => { setNamedOnly(e.target.checked); setVisible(PAGE_SIZE); }} />
          Named stores only{unnamedCount ? ` (${unnamedCount} have no name in OpenStreetMap)` : ""}
        </label>
      </div>

      {loading ? (
        <Loading label="Loading stores..." />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : (
        <div className="stores-layout">
          <div className="store-list">
            {filtered.slice(0, visible).map((store) => (
              <button
                type="button"
                className={`store-card ${store._id === selectedId ? "selected" : ""}`}
                key={store._id}
                onClick={() => setSelectedId(store._id)}
              >
                <h3>{storeLabel(store)}</h3>
                <p>{store.category || "grocery"}{store.brand && store.brand !== store.name ? ` · ${store.brand}` : ""}</p>
                <small>{store.address || "Address not available"}</small>
              </button>
            ))}

            {filtered.length > visible && (
              <button type="button" className="btn btn-light" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                Show more ({filtered.length - visible} remaining)
              </button>
            )}

            {filtered.length === 0 && <Empty message="No matching stores found." />}
          </div>

          <div className="store-map">
            <MapContainer center={bengaluruCenter} zoom={11} scrollWheelZoom style={{ height: "100%", width: "100%" }}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapController stores={filtered} selected={selected} />
              {filtered.map((store) => (
                <CircleMarker
                  key={store._id}
                  center={store.position}
                  radius={store._id === selectedId ? 11 : 6}
                  pathOptions={{
                    color: "#ffffff",
                    weight: 2,
                    fillColor: store._id === selectedId ? "#e2711d" : "#23834b",
                    fillOpacity: 0.95,
                  }}
                  eventHandlers={{ click: () => setSelectedId(store._id) }}
                >
                  <Popup>
                    <strong>{storeLabel(store)}</strong>
                    <br />
                    {store.category || "grocery"}
                    <br />
                    {store.address || "Address not available"}
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>
        </div>
      )}

      <p className="attribution">
        Store data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors,
        imported from OpenStreetMap (ODbL). Names are shown exactly as recorded; stores without a name are not given invented names.
      </p>
    </div>
  );
}
