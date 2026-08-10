import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "nse-screener-watchlist";

async function getTauri() {
  try {
    const { invoke, isTauri } = await import("@tauri-apps/api/core");
    return { invoke, isTauri, ok: true };
  } catch {
    return { ok: false } as const;
  }
}

export interface UseWatchlist {
  symbols: string[];
  add: (symbol: string) => void;
  remove: (symbol: string) => void;
  includes: (symbol: string) => boolean;
}

export function useWatchlist(): UseWatchlist {
  const [symbols, setSymbols] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    getTauri().then(async (t) => {
      if (cancelled) return;
      if (t.ok && t.isTauri()) {
        const list = await (t as any).invoke("get_watchlist");
        setSymbols(list ?? []);
      } else {
        const raw = localStorage.getItem(STORAGE_KEY);
        let list: string[] = [];
        if (raw) {
          try {
            list = JSON.parse(raw);
          } catch {
            list = [];
          }
        }
        setSymbols(list);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const persist = useCallback(async (list: string[]) => {
    const t = await getTauri();
    if (t.ok && t.isTauri()) {
      await (t as any).invoke("set_watchlist", { symbols: list });
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }
  }, []);

  const add = useCallback(
    (symbol: string) => {
      const upper = symbol.toUpperCase();
      setSymbols((prev) => {
        if (prev.includes(upper)) return prev;
        const next = [...prev, upper];
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const remove = useCallback(
    (symbol: string) => {
      const upper = symbol.toUpperCase();
      setSymbols((prev) => {
        const next = prev.filter((s) => s !== upper);
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const includes = useCallback(
    (symbol: string) => symbols.includes(symbol.toUpperCase()),
    [symbols]
  );

  return { symbols, add, remove, includes };
}