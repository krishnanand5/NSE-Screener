import type { AnalyzeResponse, HealthResponse } from "./types";

const BASE = "/api";

export async function checkHealth(): Promise<HealthResponse> {
  const r = await fetch(`${BASE}/health`);
  if (!r.ok) throw new Error(`Health check failed: ${r.status}`);
  return r.json();
}

export interface SearchHit {
  symbol: string;
  name: string;
  exchange: string;
}

export async function searchSymbols(q: string): Promise<SearchHit[]> {
  if (q.length < 2) return [];
  try {
    const r = await fetch(`${BASE}/search?q=${encodeURIComponent(q)}`);
    if (!r.ok) return [];
    return r.json();
  } catch {
    return [];
  }
}

export async function validateSymbol(symbol: string): Promise<{ valid: boolean; name?: string }> {
  try {
    const r = await fetch(`${BASE}/validate/${encodeURIComponent(symbol)}`);
    if (!r.ok) return { valid: false };
    return r.json();
  } catch {
    return { valid: false };
  }
}
export async function analyzeSymbol(
  symbol: string,
  years: number = 2,
  timeframe: string = "daily"
): Promise<AnalyzeResponse> {
  const params = new URLSearchParams({ symbol, years: String(years), timeframe });
  const r = await fetch(`${BASE}/analyze?${params}`);
  if (r.status === 404) throw new Error(`Symbol "${symbol}" not found`);
  if (!r.ok) throw new Error(`Analysis failed: ${r.status}`);
  return r.json();
}
