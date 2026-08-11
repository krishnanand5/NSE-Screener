import { config as loadEnv } from "dotenv";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import UpstoxSdk from "upstox-js-sdk";
import { Fundamentals } from "../types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
loadEnv({ path: join(__dirname, "../../../.env") });

const TOKEN = process.env.UPSTOX_ANALYTICS_TOKEN || "";

const { ApiClient, HistoryV3Api, InstrumentsApi, MarketQuoteApi, FundamentalsApi } = UpstoxSdk;

if (!TOKEN) {
  console.warn("[upstox] UPSTOX_ANALYTICS_TOKEN not set — Upstox calls will fail");
}

const defaultClient = ApiClient.instance;
defaultClient.authentications["OAUTH2"].accessToken = TOKEN;

export class UpstoxApiError extends Error {
  constructor(msg: string) {
    super(msg);
    this.name = "UpstoxApiError";
  }
}

function promisify<T>(invoke: (callback: (error: any, data: T) => void) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    invoke((error, data) => {
      if (error) reject(new UpstoxApiError(String(error?.message || error)));
      else resolve(data);
    });
  });
}

interface CachedInstrument {
  instrumentKey: string;
  isin: string;
  name: string;
}

export interface SearchHit {
  symbol: string;
  name: string;
  exchange: string;
}

export function normalizeFundamentals(raw: Record<string, unknown>): Fundamentals | null {
  const num = (v: unknown): number => {
    if (v === null || v === undefined) return NaN;
    const n = parseFloat(String(v).trim().replace(/%$/, ""));
    return Number.isNaN(n) ? NaN : n;
  };
  const pe_ttm = num(raw.pe_ttm);
  const pb = num(raw.pb);
  const roe = num(raw.roe);
  const roce = num(raw.roce);
  const ttm_pat = num(raw.ttm_pat);
  if ([pe_ttm, pb, roe, roce, ttm_pat].some(Number.isNaN)) return null;
  return { pe_ttm, pb, roe, roce, ttm_pat };
}

export class UpstoxClient {
  private historyV3: any;
  private instruments: any;
  private marketQuote: any;
  private fundamentals: any;
  private instrumentCache: Map<string, CachedInstrument>;
  private fundamentalsCache: Map<string, { data: Fundamentals | null; ts: number }>;
  private static FUND_TTL_MS = 86_400_000;

  constructor() {
    this.historyV3 = new HistoryV3Api(defaultClient);
    this.instruments = new InstrumentsApi(defaultClient);
    this.marketQuote = new MarketQuoteApi(defaultClient);
    this.fundamentals = new FundamentalsApi(defaultClient);
    this.instrumentCache = new Map();
    this.fundamentalsCache = new Map();
  }

  async isRunning(): Promise<boolean> {
    try {
      await promisify((cb) =>
        this.instruments.searchInstrument("NIFTY", { exchanges: "NSE", segments: "INDEX", records: 1 }, cb)
      );
      return true;
    } catch {
      return false;
    }
  }

  private async resolveInstrument(symbol: string): Promise<CachedInstrument> {
    const upper = symbol.toUpperCase();
    const cached = this.instrumentCache.get(upper);
    if (cached) return cached;

    const res: any = await promisify((cb) =>
      this.instruments.searchInstrument(upper, { exchanges: "NSE,BSE", segments: "EQ", records: 10 }, cb)
    );
    const items: any[] = res?.data || [];
    const match =
      items.find((i) => i.tradingSymbol?.toUpperCase() === upper) ||
      items.find((i) => i.shortName?.toUpperCase() === upper) ||
      items[0];

    if (!match) throw new UpstoxApiError(`No instrument found for symbol ${upper}`);

    const entry: CachedInstrument = {
      instrumentKey: match.instrumentKey,
      isin: match.isin || "",
      name: match.name || match.shortName || match.tradingSymbol || upper,
    };
    this.instrumentCache.set(upper, entry);
    return entry;
  }

  async getDailyData(symbol: string, start: string, end: string): Promise<any[]> {
    const { instrumentKey } = await this.resolveInstrument(symbol);
    const res: any = await promisify((cb) =>
      this.historyV3.getHistoricalCandleData1(instrumentKey, "days", "1", end, start, cb)
    );
    const candles: any[] = res?.data?.candles || [];

    return candles.map((c: any) => ({
      mtimestamp: c[0],
      chOpeningPrice: c[1],
      chTradeHighPrice: c[2],
      chTradeLowPrice: c[3],
      chClosingPrice: c[4],
      chTotTradedQty: c[5],
      chTotTradedVal: null,
    }));
  }

  async getAllSymbols(): Promise<string[]> {
    const res: any = await promisify((cb) =>
      this.instruments.searchInstrument("EQ", { exchanges: "NSE", segments: "EQ", records: 30, pageNumber: 1 }, cb)
    );
    const items: any[] = res?.data || [];
    return items.map((i) => i.tradingSymbol).filter(Boolean);
  }

  async getSymbolInfo(symbol: string): Promise<any> {
    const entry = await this.resolveInstrument(symbol);
    return { description: entry.name, instrument_key: entry.instrumentKey, isin: entry.isin };
  }

  async getEquityDetails(symbol: string): Promise<any> {
    const { instrumentKey } = await this.resolveInstrument(symbol);
    const res: any = await promisify((cb) =>
      this.marketQuote.getFullMarketQuote(instrumentKey, "2.0", cb)
    );
    return res?.data?.[instrumentKey] || null;
  }

  async getCorporateInfo(symbol: string): Promise<any> {
    const { isin } = await this.resolveInstrument(symbol);
    if (!isin) return null;
    const res: any = await promisify((cb) => this.fundamentals.getCompanyProfile(isin, cb));
    return res?.data || null;
  }

  async getFundamentals(symbol: string): Promise<Fundamentals | null> {
    const upper = symbol.toUpperCase();
    const cached = this.fundamentalsCache.get(upper);
    if (cached && Date.now() - cached.ts < UpstoxClient.FUND_TTL_MS) return cached.data;

    try {
      const { isin } = await this.resolveInstrument(upper);
      if (!isin) return null;
      const [kr, is] = await Promise.all([
        promisify((cb) => this.fundamentals.getKeyRatios(isin, cb)),
        promisify((cb) => this.fundamentals.getIncomeStatement(isin, { type: "consolidated" }, cb)),
      ]) as [any, any];
      const pick = (rows: any[], name: string) =>
        rows.find((r) => String(r?.name).toLowerCase() === name.toLowerCase())?.company_value;
      const raw = {
        pe_ttm: pick(kr?.data || [], "P/E"),
        pb: pick(kr?.data || [], "P/B"),
        roe: pick(kr?.data || [], "ROE"),
        roce: pick(kr?.data || [], "ROCE"),
        ttm_pat: (is?.data?.incomeStatement || []).find((r: any) => r?.category === "net_profit")?.history?.[0]?.value,
      };
      const out = normalizeFundamentals(raw);
      this.fundamentalsCache.set(upper, { data: out, ts: Date.now() });
      return out;
    } catch {
      return null;
    }
  }

  async searchInstruments(query: string): Promise<SearchHit[]> {
    const res: any = await promisify((cb) =>
      this.instruments.searchInstrument(query, { exchanges: "NSE,BSE", segments: "EQ", records: 10 }, cb)
    );
    const items: any[] = res?.data || [];
    return items
      .filter((i) => i.tradingSymbol)
      .map((i) => ({ symbol: i.tradingSymbol, name: i.shortName || i.name || "", exchange: i.exchange || "NSE" }));
  }
}
