"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api, errMsg } from "./api";
import type { Stats } from "./types";

/**
 * Fetch data identified by `key`. Returns null while the data for the *current*
 * key is loading (no setState-in-effect reset needed), and `reload()` refetches
 * while keeping the old data on screen.
 */
export function useFetch<T>(key: string, fetcher: () => Promise<T>) {
  const [state, setState] = useState<{ key: string; data: T } | null>(null);
  const [tick, setTick] = useState(0);
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  useEffect(() => {
    let live = true;
    fetcherRef.current()
      .then((data) => live && setState({ key, data }))
      .catch((e) => live && toast.error(errMsg(e)));
    return () => {
      live = false;
    };
  }, [key, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data: state?.key === key ? state.data : null, reload };
}

export function useStats(siteId: string, month: string) {
  return useFetch(`${siteId}|${month}`, () => api.get<Stats>("/stats", { site_id: siteId, month })).data;
}
