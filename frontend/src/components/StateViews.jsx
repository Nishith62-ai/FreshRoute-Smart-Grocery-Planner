import { AlertTriangle, Inbox, Loader2 } from "lucide-react";

export function Loading({ label = "Loading..." }) {
  return (
    <div className="state-box" role="status">
      <Loader2 size={20} className="spin" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="state-box state-error" role="alert">
      <AlertTriangle size={20} />
      <div>
        <strong>Something went wrong</strong>
        <p>{message}</p>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-light" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Empty({ message, children }) {
  return (
    <div className="state-box state-empty">
      <Inbox size={20} />
      <div>
        <p>{message}</p>
        {children}
      </div>
    </div>
  );
}

export function SourceBadge({ source }) {
  const verified = source === "verified";
  return (
    <span className={`badge ${verified ? "badge-verified" : "badge-sample"}`}>
      {verified ? "Verified" : "Sample / demo"}
    </span>
  );
}

export const rupees = (n) =>
  n === null || n === undefined || Number.isNaN(Number(n))
    ? "-"
    : `₹${Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const storeLabel = (store) => {
  if (!store) return "Unknown store";
  if (store.name || store.brand) return store.name || store.brand;
  const tail = String(store._id || store.id || "").slice(-4);
  return `Unnamed ${store.category || "store"}${tail ? ` (…${tail})` : ""}`;
};
