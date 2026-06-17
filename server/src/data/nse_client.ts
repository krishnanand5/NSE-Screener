const NSE_SERVER_HOST = process.env.NSE_SERVER_HOST || "127.0.0.1";
const NSE_SERVER_PORT = parseInt(process.env.NSE_SERVER_PORT || "3001", 10);
const BASE = `http://${NSE_SERVER_HOST}:${NSE_SERVER_PORT}`;

export class NseServerError extends Error {
  constructor(msg: string) { super(msg); this.name = "NseServerError"; }
}

export class NseClient {
  private base: string;
  private timeout: number;

  constructor(timeout = 15) {
    this.base = BASE;
    this.timeout = timeout * 1000;
  }

  async isRunning(): Promise<boolean> {
    try {
      const r = await fetch(`${this.base}/health`, { signal: AbortSignal.timeout(2000) });
      return r.ok;
    } catch { return false; }
  }

  async request(path: string, params?: Record<string, string>): Promise<any> {
    let url = `${this.base}${path}`;
    if (params) {
      const qs = new URLSearchParams(params).toString();
      url += `?${qs}`;
    }
    const r = await fetch(url, { signal: AbortSignal.timeout(this.timeout) });
    if (!r.ok) throw new NseServerError(`${path}: ${r.status} ${await r.text().catch(() => "")}`);
    return r.json();
  }

  async getDailyData(symbol: string, start: string, end: string): Promise<any[]> {
    const data = await this.request(`/historical-daily/${symbol.toUpperCase()}`, { start, end });
    const entries: any[] = Array.isArray(data) ? data : [];
    const candles: any[] = [];
    for (const entry of entries) {
      if (entry?.data) candles.push(...entry.data);
    }
    return candles;
  }

  async getAllSymbols(): Promise<string[]> {
    return this.request("/symbols");
  }

  async getEquityDetails(symbol: string): Promise<any> {
    return this.request(`/equity/${symbol.toUpperCase()}`);
  }

  async getCorporateInfo(symbol: string): Promise<any> {
    return this.request(`/corporate/${symbol.toUpperCase()}`);
  }
}
