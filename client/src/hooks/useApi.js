import { useEffect, useState } from 'react';
import { useLedger } from '../context/LedgerContext.jsx';

/**
 * Loads data for a screen and reloads it when `deps` change or when anything in the app
 * calls `refresh()` (for example after lending or returning an item).
 *
 *   const { data, error, loading } = useApi(() => itemsApi.get(id), [id]);
 *
 * `loading` is derived: we're loading whenever the last finished request was for a
 * different set of deps than the current one. Old data stays visible while new data loads.
 */
export function useApi(fetcher, deps = []) {
  const { version } = useLedger();
  const key = JSON.stringify([...deps, version]);
  const [state, setState] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    let cancelled = false; // ignore responses that arrive after the screen changed
    fetcher()
      .then((data) => !cancelled && setState({ key, data, error: null }))
      .catch((error) => !cancelled && setState((s) => ({ key, data: s.data, error })));
    return () => {
      cancelled = true;
    };
    // `key` captures deps + version; the fetcher is re-created every render on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { data: state.data, error: state.error, loading: state.key !== key };
}
