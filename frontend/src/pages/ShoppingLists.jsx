import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, Pencil, Check, X } from "lucide-react";
import api, { errorMessage } from "../api";
import useFetch from "../components/useFetch";
import { Loading, ErrorBox, Empty, SourceBadge, rupees, storeLabel } from "../components/StateViews";
import "./ShoppingLists.css";

export default function ShoppingLists() {
  const { data, loading, error, reload } = useFetch(
    (a, signal) => a.get("/shopping-lists?limit=100", { signal }).then((r) => r.data),
    []
  );
  const { data: productData } = useFetch(
    (a, signal) => a.get("/products?limit=500", { signal }).then((r) => r.data),
    []
  );

  const [lists, setLists] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");

  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [storeId, setStoreId] = useState("");
  const [storeOptions, setStoreOptions] = useState([]);

  useEffect(() => {
    if (data?.lists) {
      setLists(data.lists);
      setActiveId((id) => id || data.lists[0]?._id || null);
    }
  }, [data]);

  const products = useMemo(() => productData?.products || [], [productData]);
  const active = lists.find((l) => l._id === activeId) || null;

  // Which stores have a price for the chosen product (so the user can pick a store, or leave "cheapest").
  useEffect(() => {
    setStoreId("");
    setStoreOptions([]);
    if (!productId) return;
    let cancelled = false;
    api
      .get(`/prices?productId=${productId}&limit=100`)
      .then((r) => {
        if (!cancelled) setStoreOptions((r.data.prices || []).filter((p) => p.availability));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [productId]);

  const replaceList = (list) => setLists((ls) => ls.map((l) => (l._id === list._id ? list : l)));

  const act = async (fn) => {
    setBusy(true);
    setActionError("");
    try {
      await fn();
    } catch (err) {
      setActionError(errorMessage(err, "Action failed."));
    } finally {
      setBusy(false);
    }
  };

  const createList = (e) => {
    e.preventDefault();
    act(async () => {
      const res = await api.post("/shopping-lists", { listName: newName.trim() || "Shopping List" });
      setLists((ls) => [res.data.list, ...ls]);
      setActiveId(res.data.list._id);
      setNewName("");
    });
  };

  const saveName = () =>
    act(async () => {
      const res = await api.put(`/shopping-lists/${active._id}`, { listName: nameDraft });
      replaceList(res.data.list);
      setEditingName(false);
    });

  const setStatus = (status) =>
    act(async () => {
      const res = await api.put(`/shopping-lists/${active._id}`, { status });
      replaceList(res.data.list);
    });

  const deleteList = () => {
    if (!window.confirm(`Delete “${active.listName}”? This cannot be undone.`)) return;
    act(async () => {
      await api.delete(`/shopping-lists/${active._id}`);
      setLists((ls) => {
        const rest = ls.filter((l) => l._id !== active._id);
        setActiveId(rest[0]?._id || null);
        return rest;
      });
    });
  };

  const addItem = (e) => {
    e.preventDefault();
    if (!productId) return;
    act(async () => {
      const body = { productId, quantity: Number(quantity) };
      if (storeId) body.storeId = storeId;
      const res = await api.post(`/shopping-lists/${active._id}/items`, body);
      replaceList(res.data.list);
      setProductId("");
      setQuantity(1);
    });
  };

  const changeQty = (item, qty) => {
    if (qty < 1 || qty > 99) return;
    act(async () => {
      const res = await api.put(`/shopping-lists/${active._id}/items/${item._id}`, { quantity: qty });
      replaceList(res.data.list);
    });
  };

  const removeItem = (item) =>
    act(async () => {
      const res = await api.delete(`/shopping-lists/${active._id}/items/${item._id}`);
      replaceList(res.data.list);
    });

  return (
    <div className="lists-page">
      <div className="page-title">
        <div>
          <h2>Shopping Lists</h2>
          <p>Create lists, add products and see estimated totals where a price record exists.</p>
        </div>
        <span className="pill">{lists.length} lists</span>
      </div>

      {actionError && <div style={{ marginBottom: 14 }}><ErrorBox message={actionError} /></div>}

      {loading ? (
        <Loading label="Loading shopping lists..." />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : (
        <div className="lists-layout">
          <aside className="card lists-side">
            <form className="form-row" onSubmit={createList}>
              <input className="input" style={{ flex: 1, minWidth: 0 }} placeholder="New list name" value={newName} maxLength={80} onChange={(e) => setNewName(e.target.value)} />
              <button className="btn btn-sm" disabled={busy}><Plus size={14} /> Create</button>
            </form>

            <div className="lists-menu">
              {lists.map((l) => (
                <button
                  type="button" key={l._id}
                  className={`list-pick ${l._id === activeId ? "on" : ""}`}
                  onClick={() => { setActiveId(l._id); setEditingName(false); }}
                >
                  <strong>{l.listName}</strong>
                  <small>{l.summary?.itemCount ?? l.items.length} items · {l.status}</small>
                </button>
              ))}
              {lists.length === 0 && <Empty message="No lists yet. Create your first one above." />}
            </div>
          </aside>

          <section className="card lists-main">
            {!active ? (
              <Empty message="Select or create a list to see its items." />
            ) : (
              <>
                <div className="list-header">
                  {editingName ? (
                    <div className="form-row">
                      <input className="input" value={nameDraft} maxLength={80} onChange={(e) => setNameDraft(e.target.value)} autoFocus />
                      <button type="button" className="btn btn-sm" onClick={saveName} disabled={busy || !nameDraft.trim()}><Check size={14} /></button>
                      <button type="button" className="btn btn-light btn-sm" onClick={() => setEditingName(false)}><X size={14} /></button>
                    </div>
                  ) : (
                    <h3>
                      {active.listName}{" "}
                      <button type="button" className="icon-btn" aria-label="Rename list" onClick={() => { setNameDraft(active.listName); setEditingName(true); }}>
                        <Pencil size={14} />
                      </button>
                    </h3>
                  )}

                  <div className="form-row">
                    <select className="select" value={active.status} onChange={(e) => setStatus(e.target.value)} disabled={busy} aria-label="List status">
                      <option value="active">Active</option>
                      <option value="completed">Completed</option>
                      <option value="archived">Archived</option>
                    </select>
                    <button type="button" className="btn btn-danger btn-sm" onClick={deleteList} disabled={busy}>
                      <Trash2 size={14} /> Delete list
                    </button>
                  </div>
                </div>

                <form className="form-row add-row" onSubmit={addItem}>
                  <select className="select" value={productId} onChange={(e) => setProductId(e.target.value)} aria-label="Product">
                    <option value="">Add a product...</option>
                    {products.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.quantity} {p.unit}){p.brand ? ` · ${p.brand}` : ""}</option>)}
                  </select>
                  <select className="select" value={storeId} onChange={(e) => setStoreId(e.target.value)} disabled={!productId} aria-label="Store">
                    <option value="">Cheapest available</option>
                    {storeOptions.map((p) => (
                      <option key={p._id} value={p.storeId?._id}>{storeLabel(p.storeId)} - {rupees(p.price)}{p.source !== "verified" ? " (sample)" : ""}</option>
                    ))}
                  </select>
                  <input type="number" min="1" max="99" className="input input-qty" value={quantity} onChange={(e) => setQuantity(e.target.value)} aria-label="Quantity" />
                  <button className="btn" disabled={!productId || busy}><Plus size={14} /> Add</button>
                </form>

                {active.items.length === 0 ? (
                  <Empty message="This list is empty. Add a product above." />
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr><th>Product</th><th>Store</th><th className="num">Unit price</th><th>Qty</th><th className="num">Subtotal</th><th /></tr>
                      </thead>
                      <tbody>
                        {active.items.map((item) => {
                          const priced = typeof item.priceAtTimeOfAddition === "number";
                          return (
                            <tr key={item._id}>
                              <td>
                                <strong>{item.productId?.name || "Removed product"}</strong>
                                {item.productId?.quantity && <div className="muted">{item.productId.quantity} {item.productId.unit}</div>}
                              </td>
                              <td>{item.storeId ? storeLabel(item.storeId) : <span className="muted">No store / price</span>}</td>
                              <td className="num">
                                {priced ? rupees(item.priceAtTimeOfAddition) : "-"}
                                {priced && <div><SourceBadge source={item.priceSource} /></div>}
                              </td>
                              <td>
                                <div className="qty-ctl">
                                  <button type="button" onClick={() => changeQty(item, item.quantity - 1)} disabled={busy || item.quantity <= 1} aria-label="Decrease quantity">−</button>
                                  <span>{item.quantity}</span>
                                  <button type="button" onClick={() => changeQty(item, item.quantity + 1)} disabled={busy || item.quantity >= 99} aria-label="Increase quantity">+</button>
                                </div>
                              </td>
                              <td className="num">{priced ? rupees(item.priceAtTimeOfAddition * item.quantity) : "-"}</td>
                              <td className="num">
                                <button type="button" className="icon-btn" onClick={() => removeItem(item)} disabled={busy} aria-label={`Remove ${item.productId?.name || "item"}`}>
                                  <Trash2 size={15} />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="list-total">
                  <div>
                    <span className="muted">Estimated total ({active.summary.pricedItems} of {active.summary.itemCount} items priced)</span>
                    <h2>{active.summary.pricedItems ? rupees(active.totalEstimatedCost) : "-"}</h2>
                  </div>
                  <div className="list-total-notes">
                    {active.summary.unpricedItems > 0 && <p className="muted">{active.summary.unpricedItems} item(s) have no price record and are not included in the total.</p>}
                    {active.summary.containsSamplePrices && active.summary.pricedItems > 0 && <p className="muted">Total includes sample/demo prices, not live market prices.</p>}
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
