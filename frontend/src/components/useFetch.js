import { useCallback, useEffect, useState } from "react";
import api, { errorMessage } from "../api";

// Small data-loading hook: { data, loading, error, reload }
export default function useFetch(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, error: "" }));

    loader(api, controller.signal)
      .then((data) => setState({ data, loading: false, error: "" }))
      .catch((err) => {
        const message = errorMessage(err, "Request failed.");
        if (message) setState({ data: null, loading: false, error: message });
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
