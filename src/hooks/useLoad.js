import { useCallback, useEffect, useRef, useState } from 'react';

/** Runs an async loader on mount and again whenever a value in deps changes. */
export function useLoad(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const latest = useRef(loader);
  const key = JSON.stringify(deps);

  useEffect(() => {
    latest.current = loader;
  });

  const reload = useCallback(() => {
    return latest
      .current()
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((error) => setState((old) => ({ ...old, loading: false, error })));
  }, []);

  useEffect(() => {
    reload();
  }, [key, reload]);

  return { ...state, reload };
}
