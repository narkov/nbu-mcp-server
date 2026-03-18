import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

type Json =
  | null
  | boolean
  | number
  | string
  | Json[]
  | { [key: string]: Json };

class NbuApiError extends Error {
  constructor(message: string, readonly details?: unknown) {
    super(message);
    this.name = "NbuApiError";
  }
}

class NbuClient {
  private readonly baseUrl: string;
  private readonly apiBaseUrl: string;

  constructor() {
    this.baseUrl = this.normalizeBaseUrl(
      process.env.NBU_BASE_URL ?? "https://bank.gov.ua",
    );
    this.apiBaseUrl = this.normalizeBaseUrl(
      process.env.NBU_API_BASE_URL ?? "https://api.bank.gov.ua",
    );
  }

  // =============================================
  // Exchange Rates
  // =============================================

  async getExchangeRates(date?: string, valcode?: string): Promise<Json> {
    const query: Record<string, string> = { json: "" };
    if (date) query.date = date;
    if (valcode) query.valcode = valcode;
    return this.request("/NBUStatService/v1/statdirectory/exchange", query);
  }

  async getExchangeRatesRange(start: string, end: string, valcode: string): Promise<Json> {
    return this.request("/NBU_Exchange/exchange_site", {
      start,
      end,
      valcode,
      sort: "exchangedate",
      order: "asc",
      json: "",
    });
  }

  async getDollarReferenceRate(): Promise<Json> {
    return this.request("/NBUStatService/v1/statdirectory/dollar_info", { json: "" });
  }

  // =============================================
  // Interbank Rates
  // =============================================

  async getUonia(start?: string, end?: string): Promise<Json> {
    const query: Record<string, string> = { id_api: "UONIA_UnsecLoansDepo", sort: "dt", order: "desc", json: "" };
    if (start) query.start = start;
    if (end) query.end = end;
    return this.request("/NBU_uonia", query);
  }

  async getReferenceSwap(start?: string, end?: string): Promise<Json> {
    const query: Record<string, string> = { id_api: "REF-SWAP_Swaps", sort: "dt", order: "desc", json: "" };
    if (start) query.start = start;
    if (end) query.end = end;
    return this.request("/NBU_uonia", query);
  }

  // =============================================
  // NBU Policy & Interest Rates
  // =============================================

  async getKeyRate(date?: string): Promise<Json> {
    const query: Record<string, string> = { json: "" };
    if (date) query.date = date;
    return this.request("/NBUStatService/v1/statdirectory/key", query);
  }

  async getInterestRates(date?: string): Promise<Json> {
    const query: Record<string, string> = { json: "" };
    if (date) query.date = date;
    return this.request("/NBUStatService/v1/statdirectory/mir", query);
  }

  // =============================================
  // Government Securities
  // =============================================

  async getOvdpAuctions(date?: string, valCode?: string): Promise<Json> {
    const query: Record<string, string> = { json: "" };
    if (date) query.date = date;
    if (valCode) query.val_code = valCode;
    return this.request("/NBU_ovdp", query);
  }

  async getSecuritiesDirectory(): Promise<Json> {
    return this.request("/depo_securities", { json: "" });
  }

  // =============================================
  // Banking System Statistics
  // =============================================

  async getLoans(date?: string): Promise<Json> {
    return this.statRequest("/loan", date);
  }

  async getDeposits(date?: string): Promise<Json> {
    return this.statRequest("/deposit", date);
  }

  async getSecurities(date?: string): Promise<Json> {
    return this.statRequest("/securities", date);
  }

  async getLoansToPersons(date?: string): Promise<Json> {
    return this.statRequest("/klk", date);
  }

  async getBankTurnovers(date?: string): Promise<Json> {
    return this.statRequest("/osb", date);
  }

  async getLiquidity(date?: string): Promise<Json> {
    return this.statRequest("/liquidity", date);
  }

  async getMonetaryAggregates(date?: string): Promise<Json> {
    const query: Record<string, string> = { sort: "ind", order: "asc", json: "" };
    if (date) query.date = date;
    return this.request("/NBUStatService/v1/statdirectory/monetary", query);
  }

  // =============================================
  // Bank Financial Reporting
  // =============================================

  async getBankIncomeExpenses(date?: string, period?: string): Promise<Json> {
    return this.statRequest("/banksincexp", date, period);
  }

  async getBankKpi(date?: string, period?: string): Promise<Json> {
    return this.statRequest("/basindbank", date, period);
  }

  async getBankFinancialStatements(date?: string, period?: string): Promise<Json> {
    return this.statRequest("/banksfinrep", date, period);
  }

  // =============================================
  // Monetary Statistics (Surveys)
  // =============================================

  async getNbuBalanceSheet(date?: string): Promise<Json> {
    return this.statRequest("/sr1", date);
  }

  async getNbuSurvey(date?: string): Promise<Json> {
    return this.statRequest("/re", date);
  }

  async getDepositCorpBalanceSheet(date?: string): Promise<Json> {
    return this.statRequest("/sr2", date);
  }

  async getDepositCorpSurvey(date?: string): Promise<Json> {
    return this.statRequest("/depcor", date);
  }

  async getDepositCorpSurveyWithNbu(date?: string): Promise<Json> {
    return this.statRequest("/depcornbu", date);
  }

  async getOtherFinCorpBalanceSheet(date?: string): Promise<Json> {
    return this.statRequest("/sr4", date);
  }

  async getOtherFinCorpSurvey(date?: string): Promise<Json> {
    return this.statRequest("/ofcs", date);
  }

  async getFinancialCorpSurvey(date?: string): Promise<Json> {
    return this.statRequest("/fcs", date);
  }

  // =============================================
  // Macroeconomic Indicators
  // =============================================

  async getInflation(date?: string, period?: string): Promise<Json> {
    return this.statRequest("/inflation", date, period);
  }

  async getEconomicActivity(date?: string, period?: string): Promise<Json> {
    return this.statRequest("/economicactivity", date, period);
  }

  async getLaborMarket(date?: string, period?: string): Promise<Json> {
    return this.statRequest("/labormarket", date, period);
  }

  async getBudget(date?: string, period?: string): Promise<Json> {
    return this.statRequest("/budget", date, period);
  }

  async getBusinessSurvey(date?: string): Promise<Json> {
    const query: Record<string, string> = { period: "m", json: "" };
    if (date) query.date = date;
    return this.request("/NBUStatService/v1/statdirectory/survey", query);
  }

  // =============================================
  // Balance of Payments & External Sector
  // =============================================

  async getBalanceOfPayments(start?: string, end?: string): Promise<Json> {
    const query: Record<string, string> = { json: "" };
    if (start) query.start = start;
    if (end) query.end = end;
    return this.request("/NBUStatService/v1/statdirectory/balanceofpayments", query);
  }

  async getInternationalInvestmentPosition(date?: string): Promise<Json> {
    return this.statRequest("/interinvestpos", date);
  }

  async getFdiStocks(): Promise<Json> {
    return this.request("/NBUStatService/v1/statdirectory/fdis", { json: "" });
  }

  async getFdiFlows(): Promise<Json> {
    return this.request("/NBUStatService/v1/statdirectory/fdif", { json: "" });
  }

  async getGrossExternalDebt(date?: string): Promise<Json> {
    return this.statRequest("/grossextdebt", date);
  }

  async getShortTermExternalDebt(date?: string): Promise<Json> {
    return this.statRequest("/shotextdebt", date);
  }

  async getInternationalReserves(date?: string): Promise<Json> {
    return this.statRequest("/res", date);
  }

  // =============================================
  // FX Market
  // =============================================

  async getFxMarket(date?: string, period?: string): Promise<Json> {
    return this.statRequest("/kursf", date, period);
  }

  // =============================================
  // Bank Registry
  // =============================================

  async getBankRegistry(): Promise<Json> {
    return this.request("/NBU_BankInfo/get_data_branch", { typ: "0", json: "" });
  }

  async getBankLicenseDetails(): Promise<Json> {
    return this.request("/NBU_BankInfo/get_data_branch_glbank", { json: "" });
  }

  async getMfoCodes(): Promise<Json> {
    return this.request("/NBU_BankInfo/rcukru", { json: "" });
  }

  async getForeignBankOffices(): Promise<Json> {
    return this.request("/NBU_BankInfo/foreing_office", { json: "" });
  }

  async getBankManagers(): Promise<Json> {
    return this.request("/files/from_api/bank_managers.json", {});
  }

  // =============================================
  // NBU ID Lookup
  // =============================================

  async lookupNbuId(edrpou: string): Promise<Json> {
    const url = new URL(`${this.apiBaseUrl}/id-nbu/find`);
    url.searchParams.set("edrpou", edrpou);

    const response = await fetch(url, {
      method: "GET",
      headers: { accept: "application/json" },
    });

    const text = await response.text();
    const data = text ? this.tryParseJson(text) : null;

    if (!response.ok) {
      throw new NbuApiError(`NBU API request failed with HTTP ${response.status}`, data ?? text);
    }

    return data;
  }

  // =============================================
  // Raw API
  // =============================================

  async callApi(path: string, query?: Record<string, string>): Promise<Json> {
    return this.request(path, { ...query, json: "" });
  }

  // =============================================
  // Private
  // =============================================

  private async statRequest(endpoint: string, date?: string, period?: string): Promise<Json> {
    const query: Record<string, string> = { json: "" };
    if (date) query.date = date;
    if (period) query.period = period;
    return this.request(`/NBUStatService/v1/statdirectory${endpoint}`, query);
  }

  private async request(path: string, query: Record<string, string>): Promise<Json> {
    const url = new URL(`${this.baseUrl}${this.normalizePath(path)}`);

    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null) continue;
      url.searchParams.set(key, value);
    }

    const response = await fetch(url, {
      method: "GET",
      headers: { accept: "application/json" },
    });

    const text = await response.text();
    const data = text ? this.tryParseJson(text) : null;

    if (!response.ok) {
      throw new NbuApiError(`NBU API request failed with HTTP ${response.status}`, data ?? text);
    }

    return data;
  }

  private normalizeBaseUrl(value: string): string {
    return value.replace(/\/+$/g, "");
  }

  private normalizePath(value: string): string {
    const normalized = value.replace(/^\/+/, "");
    return `/${normalized}`;
  }

  private tryParseJson(value: string): Json {
    try {
      return JSON.parse(value) as Json;
    } catch {
      return value;
    }
  }
}

// =============================================
// MCP Server
// =============================================

const server = new McpServer({
  name: "nbu-mcp-server",
  version: "0.1.0",
});

const client = new NbuClient();

function jsonResponse(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

const dateSchema = z.string().regex(/^\d{8}$/, "Use YYYYMMDD format").optional().describe("Date in YYYYMMDD format");
const periodSchema = z.enum(["d", "m", "q", "y"]).optional().describe("Period: d=daily, m=monthly, q=quarterly, y=yearly");

// ============================================================
// Exchange Rates
// ============================================================

server.registerTool(
  "nbu_get_exchange_rates",
  {
    title: "Get exchange rates",
    description:
      "Returns official NBU hryvnia exchange rates. Without a date, returns today's rates. Use valcode to filter by currency (e.g., USD, EUR, PLN).",
    inputSchema: {
      date: dateSchema,
      valcode: z.string().optional().describe("ISO 4217 currency code (e.g., USD, EUR, GBP)"),
    },
  },
  async ({ date, valcode }) => jsonResponse(await client.getExchangeRates(date, valcode)),
);

server.registerTool(
  "nbu_get_exchange_rates_range",
  {
    title: "Get exchange rates for date range",
    description: "Returns exchange rates for a specific currency over a date range.",
    inputSchema: {
      start: z.string().regex(/^\d{8}$/, "YYYYMMDD").describe("Start date (YYYYMMDD)"),
      end: z.string().regex(/^\d{8}$/, "YYYYMMDD").describe("End date (YYYYMMDD)"),
      valcode: z.string().describe("ISO 4217 currency code (e.g., USD, EUR)"),
    },
  },
  async ({ start, end, valcode }) => jsonResponse(await client.getExchangeRatesRange(start, end, valcode)),
);

server.registerTool(
  "nbu_get_dollar_reference_rate",
  {
    title: "Get USD/UAH reference rate",
    description: "Returns the USD/UAH reference rate set by NBU at 12:00 daily.",
    inputSchema: {},
  },
  async () => jsonResponse(await client.getDollarReferenceRate()),
);

// ============================================================
// Interbank Rates
// ============================================================

server.registerTool(
  "nbu_get_uonia",
  {
    title: "Get UONIA rate",
    description: "Returns the Ukrainian Overnight Index Average (UONIA) — interbank unsecured lending rate.",
    inputSchema: {
      start: z.string().optional().describe("Start date (YYYYMMDD)"),
      end: z.string().optional().describe("End date (YYYYMMDD)"),
    },
  },
  async ({ start, end }) => jsonResponse(await client.getUonia(start, end)),
);

server.registerTool(
  "nbu_get_reference_swap",
  {
    title: "Get Reference Swap Index",
    description: "Returns the interbank swap reference rate.",
    inputSchema: {
      start: z.string().optional().describe("Start date (YYYYMMDD)"),
      end: z.string().optional().describe("End date (YYYYMMDD)"),
    },
  },
  async ({ start, end }) => jsonResponse(await client.getReferenceSwap(start, end)),
);

// ============================================================
// Policy & Interest Rates
// ============================================================

server.registerTool(
  "nbu_get_key_rate",
  {
    title: "Get NBU key policy rate",
    description: "Returns the NBU key policy rate and related transaction rates.",
    inputSchema: { date: dateSchema },
  },
  async ({ date }) => jsonResponse(await client.getKeyRate(date)),
);

server.registerTool(
  "nbu_get_interest_rates",
  {
    title: "Get interest rates on new business",
    description: "Returns interest rates on new loans and deposits by banks.",
    inputSchema: { date: dateSchema },
  },
  async ({ date }) => jsonResponse(await client.getInterestRates(date)),
);

// ============================================================
// Government Securities
// ============================================================

server.registerTool(
  "nbu_get_ovdp_auctions",
  {
    title: "Get OVDP auction results",
    description: "Returns domestic government debt securities (OVDP) auction results.",
    inputSchema: {
      date: z.string().optional().describe("Date (DD.MM.YYYY format)"),
      valCode: z.string().optional().describe("Currency: UAH, USD, EUR"),
    },
  },
  async ({ date, valCode }) => jsonResponse(await client.getOvdpAuctions(date, valCode)),
);

server.registerTool(
  "nbu_get_securities_directory",
  {
    title: "Get government securities directory",
    description: "Returns the directory of government securities in circulation.",
    inputSchema: {},
  },
  async () => jsonResponse(await client.getSecuritiesDirectory()),
);

// ============================================================
// Banking System Statistics
// ============================================================

server.registerTool(
  "nbu_get_loans",
  {
    title: "Get loans statistics",
    description: "Returns loans by deposit-taking corporations.",
    inputSchema: { date: dateSchema },
  },
  async ({ date }) => jsonResponse(await client.getLoans(date)),
);

server.registerTool(
  "nbu_get_deposits",
  {
    title: "Get deposits statistics",
    description: "Returns deposits with deposit-taking corporations.",
    inputSchema: { date: dateSchema },
  },
  async ({ date }) => jsonResponse(await client.getDeposits(date)),
);

server.registerTool(
  "nbu_get_bank_securities",
  {
    title: "Get bank securities holdings",
    description: "Returns debt securities and equity holdings by banks.",
    inputSchema: { date: dateSchema },
  },
  async ({ date }) => jsonResponse(await client.getSecurities(date)),
);

server.registerTool(
  "nbu_get_liquidity",
  {
    title: "Get banking system liquidity",
    description: "Returns banking system liquidity data.",
    inputSchema: { date: dateSchema },
  },
  async ({ date }) => jsonResponse(await client.getLiquidity(date)),
);

server.registerTool(
  "nbu_get_monetary_aggregates",
  {
    title: "Get monetary aggregates",
    description: "Returns monetary aggregates M0, M1, M2, M3.",
    inputSchema: { date: dateSchema },
  },
  async ({ date }) => jsonResponse(await client.getMonetaryAggregates(date)),
);

// ============================================================
// Bank Financial Reporting
// ============================================================

server.registerTool(
  "nbu_get_bank_income_expenses",
  {
    title: "Get bank income & expenses",
    description: "Returns income and expenses of Ukrainian banks.",
    inputSchema: { date: dateSchema, period: periodSchema },
  },
  async ({ date, period }) => jsonResponse(await client.getBankIncomeExpenses(date, period)),
);

server.registerTool(
  "nbu_get_bank_kpi",
  {
    title: "Get bank KPIs",
    description: "Returns key performance indicators of Ukrainian banks.",
    inputSchema: { date: dateSchema, period: periodSchema },
  },
  async ({ date, period }) => jsonResponse(await client.getBankKpi(date, period)),
);

server.registerTool(
  "nbu_get_bank_financial_statements",
  {
    title: "Get bank financial statements",
    description: "Returns financial statements and balance sheet data of banks.",
    inputSchema: { date: dateSchema, period: periodSchema },
  },
  async ({ date, period }) => jsonResponse(await client.getBankFinancialStatements(date, period)),
);

// ============================================================
// Macroeconomic Indicators
// ============================================================

server.registerTool(
  "nbu_get_inflation",
  {
    title: "Get inflation data",
    description: "Returns consumer price inflation data.",
    inputSchema: { date: dateSchema, period: periodSchema },
  },
  async ({ date, period }) => jsonResponse(await client.getInflation(date, period)),
);

server.registerTool(
  "nbu_get_economic_activity",
  {
    title: "Get economic activity",
    description: "Returns economic activity indicators (GDP, industrial production, etc.).",
    inputSchema: { date: dateSchema, period: periodSchema },
  },
  async ({ date, period }) => jsonResponse(await client.getEconomicActivity(date, period)),
);

server.registerTool(
  "nbu_get_labor_market",
  {
    title: "Get labor market statistics",
    description: "Returns labor market data (employment, wages, unemployment).",
    inputSchema: { date: dateSchema, period: periodSchema },
  },
  async ({ date, period }) => jsonResponse(await client.getLaborMarket(date, period)),
);

server.registerTool(
  "nbu_get_budget",
  {
    title: "Get state budget execution",
    description: "Returns state budget execution data (revenues, expenditures, deficit).",
    inputSchema: { date: dateSchema, period: periodSchema },
  },
  async ({ date, period }) => jsonResponse(await client.getBudget(date, period)),
);

server.registerTool(
  "nbu_get_business_survey",
  {
    title: "Get business outlook survey",
    description: "Returns NBU business outlook survey results (monthly).",
    inputSchema: { date: dateSchema },
  },
  async ({ date }) => jsonResponse(await client.getBusinessSurvey(date)),
);

// ============================================================
// Balance of Payments & External Sector
// ============================================================

server.registerTool(
  "nbu_get_balance_of_payments",
  {
    title: "Get balance of payments",
    description: "Returns Ukraine's balance of payments data.",
    inputSchema: {
      start: z.string().optional().describe("Start date (YYYYMMDD)"),
      end: z.string().optional().describe("End date (YYYYMMDD)"),
    },
  },
  async ({ start, end }) => jsonResponse(await client.getBalanceOfPayments(start, end)),
);

server.registerTool(
  "nbu_get_international_investment_position",
  {
    title: "Get international investment position",
    description: "Returns Ukraine's international investment position.",
    inputSchema: { date: dateSchema },
  },
  async ({ date }) => jsonResponse(await client.getInternationalInvestmentPosition(date)),
);

server.registerTool(
  "nbu_get_fdi_stocks",
  {
    title: "Get FDI stocks",
    description: "Returns foreign direct investment stocks data.",
    inputSchema: {},
  },
  async () => jsonResponse(await client.getFdiStocks()),
);

server.registerTool(
  "nbu_get_fdi_flows",
  {
    title: "Get FDI flows",
    description: "Returns foreign direct investment flows data.",
    inputSchema: {},
  },
  async () => jsonResponse(await client.getFdiFlows()),
);

server.registerTool(
  "nbu_get_gross_external_debt",
  {
    title: "Get gross external debt",
    description: "Returns Ukraine's gross external debt data.",
    inputSchema: { date: dateSchema },
  },
  async ({ date }) => jsonResponse(await client.getGrossExternalDebt(date)),
);

server.registerTool(
  "nbu_get_international_reserves",
  {
    title: "Get international reserves",
    description: "Returns Ukraine's international reserves data.",
    inputSchema: { date: dateSchema },
  },
  async ({ date }) => jsonResponse(await client.getInternationalReserves(date)),
);

// ============================================================
// FX Market
// ============================================================

server.registerTool(
  "nbu_get_fx_market",
  {
    title: "Get FX market indicators",
    description: "Returns interbank foreign exchange market indicators.",
    inputSchema: { date: dateSchema, period: periodSchema },
  },
  async ({ date, period }) => jsonResponse(await client.getFxMarket(date, period)),
);

// ============================================================
// Bank Registry
// ============================================================

server.registerTool(
  "nbu_get_bank_registry",
  {
    title: "Get bank registry",
    description: "Returns the directory of all Ukrainian banks with active licenses. Includes EDRPOU, MFO, addresses, status.",
    inputSchema: {},
  },
  async () => jsonResponse(await client.getBankRegistry()),
);

server.registerTool(
  "nbu_get_bank_license_details",
  {
    title: "Get bank license details",
    description: "Returns detailed banking license information for all banks.",
    inputSchema: {},
  },
  async () => jsonResponse(await client.getBankLicenseDetails()),
);

server.registerTool(
  "nbu_get_mfo_codes",
  {
    title: "Get MFO codes directory",
    description: "Returns the RCUKRU technological directory (MFO codes for interbank transfers).",
    inputSchema: {},
  },
  async () => jsonResponse(await client.getMfoCodes()),
);

server.registerTool(
  "nbu_get_foreign_bank_offices",
  {
    title: "Get foreign bank offices",
    description: "Returns accredited foreign bank subsidiaries and representative offices in Ukraine.",
    inputSchema: {},
  },
  async () => jsonResponse(await client.getForeignBankOffices()),
);

server.registerTool(
  "nbu_get_bank_managers",
  {
    title: "Get bank top managers",
    description: "Returns top managers of Ukrainian banks.",
    inputSchema: {},
  },
  async () => jsonResponse(await client.getBankManagers()),
);

// ============================================================
// NBU ID Lookup
// ============================================================

server.registerTool(
  "nbu_lookup_id",
  {
    title: "Look up NBU ID by EDRPOU",
    description: "Looks up an entity's internal NBU ID by its EDRPOU (tax registration) code.",
    inputSchema: {
      edrpou: z.string().min(1).describe("EDRPOU code of the entity"),
    },
  },
  async ({ edrpou }) => jsonResponse(await client.lookupNbuId(edrpou)),
);

// ============================================================
// Raw API
// ============================================================

server.registerTool(
  "nbu_call_api",
  {
    title: "Call NBU API",
    description: "Calls any NBU API endpoint directly. JSON format is added automatically.",
    inputSchema: {
      path: z.string().min(1).describe("API path (e.g., /NBUStatService/v1/statdirectory/exchange)"),
      query: z.record(z.string()).optional().describe("Query parameters (json is added automatically)"),
    },
  },
  async ({ path, query }) => jsonResponse(await client.callApi(path, query)),
);

// ============================================================
// Start
// ============================================================

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  const message =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : "Unknown startup error";
  console.error(message);
  process.exit(1);
});
