import { createServer } from "node:http";
import { NseIndia } from "stock-nse-india";

const PORT = parseInt(process.env.NSE_SERVER_PORT || "3001", 10);
const nse = new NseIndia();

function json(res: any, status: number, data: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

function badRequest(res: any, msg: string): void {
  json(res, 400, { error: msg });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
  const parts = url.pathname.split("/").filter(Boolean);

  try {
    if (parts[0] === "health") {
      return json(res, 200, { status: "ok" });
    }

    if (parts[0] === "symbols") {
      const symbols = await nse.getAllStockSymbols() as string[];
      return json(res, 200, symbols);
    }

    if (parts[0] === "historical" && parts[1]) {
      const symbol = parts[1].toUpperCase();
      const start = url.searchParams.get("start");
      const end = url.searchParams.get("end");
      if (!start || !end) return badRequest(res, "start and end query params required");
      const timeInterval = url.searchParams.get("interval") || "1D";
      const chartType = url.searchParams.get("chartType") || "C";
      const data = await nse.getEquityChartHistoricalData(
        symbol,
        { start: new Date(start), end: new Date(end) },
        undefined,
        "Equity",
        chartType,
        timeInterval,
      );
      return json(res, 200, data);
    }

    if (parts[0] === "historical-daily" && parts[1]) {
      const symbol = parts[1].toUpperCase();
      const start = url.searchParams.get("start");
      const end = url.searchParams.get("end");
      if (!start || !end) return badRequest(res, "start and end query params required");
      const data = await nse.getEquityHistoricalData(symbol, {
        start: new Date(start),
        end: new Date(end),
      });
      return json(res, 200, data);
    }

    if (parts[0] === "symbol-info" && parts[1]) {
      const symbol = parts[1].toUpperCase();
      const data = await nse.getEquitySymbolInfo(symbol);
      return json(res, 200, data);
    }

    if (parts[0] === "equity" && parts[1]) {
      const symbol = parts[1].toUpperCase();
      const data = await nse.getEquityDetails(symbol);
      return json(res, 200, data);
    }

    if (parts[0] === "corporate" && parts[1]) {
      const symbol = parts[1].toUpperCase();
      const data = await nse.getEquityCorporateInfo(symbol);
      return json(res, 200, data);
    }

    json(res, 404, { error: "not found" });
  } catch (err: any) {
    console.error("nse-server error:", err);
    json(res, 500, { error: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`nse-server listening on http://localhost:${PORT}`);
});
