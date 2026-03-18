# NBU MCP Server

Unofficial Model Context Protocol server for the [National Bank of Ukraine (NBU) API](https://bank.gov.ua/en/open-data/api-dev).

Provides 38 tools covering exchange rates, monetary policy, banking statistics, macroeconomic indicators, external sector data, bank registry, and more. No authentication required — all NBU APIs are public.

This repository is not affiliated with, endorsed by, or maintained by the National Bank of Ukraine.

## What It Covers

### Exchange Rates & FX
- official UAH exchange rates (current and historical)
- exchange rates for date ranges by currency
- USD/UAH reference rate (set daily at 12:00)
- interbank FX market indicators

### Interbank Rates
- UONIA (Ukrainian Overnight Index Average)
- Reference Swap Index

### Monetary Policy
- NBU key policy rate and transaction rates
- interest rates on new loans and deposits

### Government Securities
- OVDP (domestic government bond) auction results
- securities directory

### Banking System
- loans and deposits by deposit-taking corporations
- banking system liquidity
- monetary aggregates (M0, M1, M2, M3)
- bank income, expenses, and KPIs
- bank financial statements

### Macroeconomic Indicators
- consumer price inflation
- economic activity (GDP, industrial production)
- labor market statistics
- state budget execution
- business outlook surveys

### External Sector
- balance of payments
- international investment position
- foreign direct investment (stocks and flows)
- gross external debt
- international reserves

### Bank Registry
- directory of all Ukrainian banks with licenses
- bank license details
- MFO codes (for interbank transfers)
- foreign bank offices in Ukraine
- bank top managers

### Utilities
- NBU ID lookup by EDRPOU code
- raw API tool for any endpoint

## Real Use Cases

- finance dashboards: "what's the UAH/USD rate today?" or "show me how EUR/UAH changed over the last 6 months"
- economic research: "what's the current inflation rate?" or "show me monetary aggregates for 2025"
- banking analysis: "list all Ukrainian banks and their KPIs" or "which banks had the highest income last quarter?"
- investment research: "show OVDP auction results for this month" or "what's the NBU key rate history?"
- macro analysis: "what's Ukraine's balance of payments?" or "show FDI inflows for the last year"
- compliance/KYC: "look up NBU ID for EDRPOU 12345678" or "find bank details by MFO code"

## Tools (38 total)

### Exchange Rates (3)
- `nbu_get_exchange_rates` — official rates, current or historical
- `nbu_get_exchange_rates_range` — rates for a currency over a date range
- `nbu_get_dollar_reference_rate` — USD/UAH reference rate

### Interbank Rates (2)
- `nbu_get_uonia` — UONIA rate
- `nbu_get_reference_swap` — Reference Swap Index

### Policy & Interest Rates (2)
- `nbu_get_key_rate` — NBU key policy rate
- `nbu_get_interest_rates` — rates on new business

### Government Securities (2)
- `nbu_get_ovdp_auctions` — OVDP auction results
- `nbu_get_securities_directory` — securities directory

### Banking Statistics (5)
- `nbu_get_loans` — loans by deposit-taking corporations
- `nbu_get_deposits` — deposits
- `nbu_get_bank_securities` — securities holdings
- `nbu_get_liquidity` — banking system liquidity
- `nbu_get_monetary_aggregates` — M0, M1, M2, M3

### Bank Reporting (3)
- `nbu_get_bank_income_expenses` — income & expenses
- `nbu_get_bank_kpi` — key performance indicators
- `nbu_get_bank_financial_statements` — financial statements

### Macroeconomic (5)
- `nbu_get_inflation` — consumer price inflation
- `nbu_get_economic_activity` — GDP, production
- `nbu_get_labor_market` — employment, wages
- `nbu_get_budget` — state budget execution
- `nbu_get_business_survey` — business outlook

### External Sector (6)
- `nbu_get_balance_of_payments`
- `nbu_get_international_investment_position`
- `nbu_get_fdi_stocks` — FDI stocks
- `nbu_get_fdi_flows` — FDI flows
- `nbu_get_gross_external_debt`
- `nbu_get_international_reserves`

### FX Market (1)
- `nbu_get_fx_market` — interbank FX indicators

### Bank Registry (5)
- `nbu_get_bank_registry` — all banks with licenses
- `nbu_get_bank_license_details` — license details
- `nbu_get_mfo_codes` — MFO code directory
- `nbu_get_foreign_bank_offices` — foreign bank offices
- `nbu_get_bank_managers` — top managers

### Utilities (2)
- `nbu_lookup_id` — look up NBU ID by EDRPOU
- `nbu_call_api` — raw API call

## Environment

No authentication required. All NBU APIs are public.

Optional base URL overrides:

- `NBU_BASE_URL`: defaults to `https://bank.gov.ua`
- `NBU_API_BASE_URL`: defaults to `https://api.bank.gov.ua`

## Install

```bash
npm install
```

## Run

```bash
npm run build
npm start
```

Development mode:

```bash
npm run dev
```

## MCP Configuration Example

```json
{
  "mcpServers": {
    "nbu": {
      "command": "node",
      "args": [
        "/path/to/nbu-mcp-server/dist/index.js"
      ]
    }
  }
}
```

No environment variables needed — just point to the built file.

## Example Workflows

### 1. Check today's exchange rate

`What's the UAH/USD exchange rate today?`

### 2. Track currency over time

`Show me how EUR/UAH changed from January to March 2026.`

### 3. Research banking sector

`List all Ukrainian banks and show their KPIs for Q4 2025.`

### 4. Macroeconomic analysis

`What's the current inflation rate and how has it changed over the last year?`

### 5. Investment research

`Show the latest OVDP auction results and the current NBU key rate.`

## Official References

- NBU Open Data API: <https://bank.gov.ua/en/open-data/api-dev>
- NBU Statistics: <https://bank.gov.ua/en/statistic>
- Model Context Protocol: <https://modelcontextprotocol.io/introduction>

## License

MIT
