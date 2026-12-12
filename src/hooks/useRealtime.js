import { useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase.js';

/** Calls onChange whenever a row in the table changes. Rows are already limited by RLS. */
export function useRealtime(table, filter, onChange) {
  const callback = useRef(onChange);

  useEffect(() => {
    callback.current = onChange;
  });

  useEffect(() => {
    const channel = supabase
      .channel(`${table}:${filter ?? 'all'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table, filter }, () => callback.current())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [table, filter]);
}
