# SpecGrid EU e-Invoicing & Compliance SDK + MCP Server (MCP · Node/TS · Python · PHP · n8n · Make.com)

[![npm version](https://img.shields.io/npm/v/specgrid-eu-compliance.svg)](https://www.npmjs.com/package/specgrid-eu-compliance)
[![PyPI version](https://img.shields.io/pypi/v/specgrid-eu-compliance.svg)](https://pypi.org/project/specgrid-eu-compliance/)
[![Glama MCP Connector](https://glama.ai/mcp/connectors/dev.workers.specgrid-api.eu/specgrid-eu-compliance/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.specgrid-api.eu/specgrid-eu-compliance)
[![SDK & Templates CI](https://github.com/SpecGrid-tools/specgrid-eu-compliance-sdk/actions/workflows/ci.yml/badge.svg)](https://github.com/SpecGrid-tools/specgrid-eu-compliance-sdk/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](./LICENSE)
[![OpenAPI 3.0.3](https://img.shields.io/badge/OpenAPI-3.0.3-blue.svg)](https://eu.specgrid-api.workers.dev/openapi.json)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](#)

### Quick Install (`0` Dependencies)

```bash
# Node.js / TypeScript SDK + MCP CLI
npm install specgrid-eu-compliance

# Python 3 SDK
pip install specgrid-eu-compliance

# Instant 1-command Stdio MCP Server (no clone required)
npx -y specgrid-eu-compliance
```

Zero-dependency official client SDKs, **Postman Collection v2.1**, and ready-to-import **n8n & Make.com automation templates** for the **[SpecGrid EU Compliance API](https://eu.specgrid-api.workers.dev)** (running on Cloudflare Workers with zero payload retention):

- **Spanish AEAT VeriFactu (RD 1007/2023 & Orden HAC/1177/2024):** Exact 8-field canonical `SHA-256` `Huella` chaining, multi-record tamper verification, `ValidarQR` URLs (prod & sandbox), printable Tributary QR SVG, and `<sf:RegistroAlta>` XML generation.
- **Peppol BIS Billing 3.0 (EN 16931 UBL 2.1 / XRechnung) & Spanish Facturae 3.2.2:** JSON-to-UBL XML generation + cent-level mathematical & structural validation (`BR-CO-10..16`, XXE-hardened).
- **SEPA EPC069-12 v002 Payment QR (GiroCode):** Scan-to-pay European credit transfer QR payloads & ECL-M SVGs with automatic ISO 13616 IBAN Mod-97 verification.
- **EU-27 VAT, ISO 13616 Mod-97 IBAN & Spanish NIF/NIE/CIF Checksum Validation.**
- **EU GPSR (Regulation 2023/988) Compliance Pack:** Manufacturer & EU-27 Responsible Person validation + tracking-free safety QR SVG generator.

---

## Try Free or Subscribe (Global MoR · Automated EU VAT Invoice)

| Channel | Tier | Quota | Link |
| :--- | :--- | :--- | :--- |
| **Interactive Web Sandbox** | Free Browser Playground | Instant live JSON + SVG preview | [eu.specgrid-api.workers.dev](https://eu.specgrid-api.workers.dev) |
| **RapidAPI Hub** | Basic `$0` / Pro `$15` / Ultra `$39` | `50` / `5,000` / `50,000` calls/mo | [RapidAPI Hub Listing](https://rapidapi.com/specgrid-specgrid-default/api/specgrid-eu-e-invoicing-verifactu-sepa-qr) |
| **Direct API Key (Polar.sh)** | Starter `$15/mo` · Growth `$39/mo` | Instant `SPECGRID-...` Bearer Key | [Direct Polar Checkout](https://eu.specgrid-api.workers.dev/#pricing) |

---

## AI Agent Integration — MCP Server (Cursor · Claude Desktop · Windsurf · Antigravity)

Give any LLM coding agent deterministic EU compliance tools (zero hash/math/XML hallucinations) using either **Remote Streamable HTTP** or our **Zero-Dependency Local Stdio Bridge**:

### Option A: Remote Streamable HTTP (Recommended — Zero Install)
```json
{
  "mcpServers": {
    "specgrid-eu-compliance": {
      "url": "https://eu.specgrid-api.workers.dev/mcp",
      "headers": {
        "Authorization": "Bearer SPECGRID-YOUR-POLAR-KEY"
      }
    }
  }
}
```

### Option B: Local Zero-Dependency Stdio MCP Bridge (1-Command `npx`, No Clone Required)
```json
{
  "mcpServers": {
    "specgrid-eu-compliance": {
      "command": "npx",
      "args": ["-y", "specgrid-eu-compliance"],
      "env": {
        "SPECGRID_API_KEY": "SPECGRID-YOUR-POLAR-KEY"
      }
    }
  }
}
```
Exposes all 7 deterministic MCP tools: `verifactu_fingerprint`, `verifactu_verify_chain`, `einvoice_validate`, `einvoice_generate`, `sepa_epc_qr`, `tax_id_validate`, and `gpsr_compliance_pack`.

### Glama MCP Directory & Online Inspector

[![SpecGrid EU Compliance MCP connector](https://glama.ai/mcp/connectors/dev.workers.specgrid-api.eu/specgrid-eu-compliance/badges/score.svg)](https://glama.ai/mcp/connectors/dev.workers.specgrid-api.eu/specgrid-eu-compliance)

Try **SpecGrid EU Compliance MCP** directly in your browser before installing it via our **[Glama MCP listing](https://glama.ai/mcp/connectors/dev.workers.specgrid-api.eu/specgrid-eu-compliance)**:
- Browse all 7 deterministic EU compliance tools and inspect the server's quality score & metadata.
- Test the live Streamable HTTP server online using **[Glama MCP Inspector](https://glama.ai/mcp/inspector)**.

---

## Quickstart — TypeScript / Node 20+ (`0` Dependencies)

```ts
import { SpecGridClient } from './src/index.ts';

// Option A: Direct Polar.sh Key (Authorization: Bearer ...)
const client = new SpecGridClient({ apiKey: process.env.SPECGRID_API_KEY });

// Option B: RapidAPI Hub Key
// const client = new SpecGridClient({ rapidApiKey: process.env.RAPIDAPI_KEY });

const verifactu = await client.generateElectronicInvoice({
  format: 'verifactu_registro_alta',
  invoiceNumber: 'INV-2026/0105',
  issueDate: '2026-11-29',
  supplier: { name: 'SpecGrid Systems SL', taxId: 'B85905495', countryCode: 'ES' },
  customer: { name: 'Nordic Automation GmbH', taxId: 'DE123456789', countryCode: 'DE' },
  lines: [{ description: 'Engineering Services', quantity: 2, unitPrice: 50, vatRate: 21 }]
});

console.log('AEAT SHA-256 Huella:', verifactu.fingerprintSha256);
console.log('AEAT ValidarQR URL:', verifactu.qrValidationUrl);
```

See runnable examples in [`examples/verifactu-quickstart.mjs`](./examples/verifactu-quickstart.mjs) and [`examples/peppol-ubl-quickstart.mjs`](./examples/peppol-ubl-quickstart.mjs).

## Quickstart — Python 3 (`0` Dependencies)

```python
import os
from python.specgrid_client import SpecGridClient

client = SpecGridClient(api_key=os.environ["SPECGRID_API_KEY"])
sepa = client.generate_sepa_qr(
    beneficiaryName="SpecGrid Systems SL",
    iban="ES9121000418450200051332",
    amountEur=121.00,
    remittanceText="Invoice INV-2026/0105"
)
print(sepa["payload"])
```

## Quickstart — PHP 8+ / Laravel / WooCommerce (`0` Dependencies)

```php
<?php
require_once __DIR__ . '/php/SpecGridClient.php';

$client = new \SpecGrid\SpecGridClient(apiKey: getenv('SPECGRID_API_KEY'));
$vf = $client->generateElectronicInvoice([
    'format' => 'verifactu_registro_alta',
    'invoiceNumber' => 'INV-2026/0105',
    'issueDate' => '2026-11-29',
    'supplier' => ['name' => 'SpecGrid Systems SL', 'taxId' => 'B85905495', 'countryCode' => 'ES'],
    'customer' => ['name' => 'Cliente SA', 'taxId' => 'A12345674', 'countryCode' => 'ES'],
    'lines' => [['description' => 'Suscripcion SaaS', 'quantity' => 1, 'unitPrice' => 100.0, 'vatRate' => 21]],
]);

echo $vf['fingerprintSha256'] . PHP_EOL;
echo $vf['qrValidationUrl'] . PHP_EOL;
```

## No-Code Templates & API Tools (1-Click Import)

- **n8n Workflow:** Import [`n8n/verifactu-sepa-invoice-workflow.json`](./n8n/verifactu-sepa-invoice-workflow.json) via **Workflows → Import from File** and replace `SPECGRID-REPLACE-WITH-YOUR-POLAR-KEY` with your live `SPECGRID-...` key (or `X-RapidAPI-Key`).
- **Make.com Scenario Blueprint:** Import [`make/verifactu-sepa-make-blueprint.json`](./make/verifactu-sepa-make-blueprint.json) into a new Make scenario to chain Webhook → VeriFactu XML + SHA-256 → SEPA EPC QR → JSON Response.
- **Postman / Insomnia / Bruno / Hoppscotch:** Import [`postman/specgrid-eu-compliance.postman_collection.json`](./postman/specgrid-eu-compliance.postman_collection.json) (all 8 endpoints pre-populated with verified payloads) or load the CORS-enabled OpenAPI 3.0.3 schema directly from `https://eu.specgrid-api.workers.dev/openapi.json`.
- **AI / LLM Documentation:** Machine-readable specs available at `https://eu.specgrid-api.workers.dev/llms.txt` and `/llms-full.txt`.

---

## Security & Technical Scope
SpecGrid processes invoice XMLs, tax identifiers, and IBANs synchronously in memory with **zero payload retention**. SpecGrid provides deterministic software validation and cryptographic/QR formatting tools based on published technical specifications and is not a law firm, tax advisor, or certified Peppol Access Point.

## License
MIT License — Copyright (c) 2026 SpecGrid.
