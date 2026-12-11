import { useCallback, useEffect, useState } from 'react';
import api, { errorText } from './api';

/** Loads a path, and again whenever study data changes anywhere in the app. */
export default function useApi(path) {
  const [state, setState] = useState({ data: null, error: null });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    window.addEventListener('lt:changed', reload);
    return () => window.removeEventListener('lt:changed', reload);
  }, [reload]);

  useEffect(() => {
    let stale = false;
    api.get(path).then(
      (res) => !stale && setState({ data: res.data, error: null }),
      (err) => !stale && setState((s) => ({ ...s, error: errorText(err) }))
    );
    return () => {
      stale = true;
    };
  }, [path, version]);

  return { ...state, reload };
}
