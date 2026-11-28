# SpecGrid EU e-Invoicing & Compliance SDK (Node/TypeScript · Python · n8n)

Zero-dependency official client SDKs and ready-to-import **n8n workflow templates** for the **[SpecGrid EU Compliance API](https://eu.specgrid-api.workers.dev)**:

- **Spanish AEAT VeriFactu (RD 1007/2023 & Orden HAC/1177/2024):** Exact 8-field canonical `SHA-256` `Huella` chaining, chain tamper verification, `ValidarQR` URLs, printable Tributary QR SVG, and `RegistroAlta` XML generation.
- **Peppol BIS Billing 3.0 (EN 16931 UBL 2.1) & Spanish Facturae 3.2.2:** JSON-to-UBL XML generation + cent-level mathematical & structural validation (`BR-CO-10..16`, XXE-hardened).
- **SEPA EPC069-12 v002 Payment QR (GiroCode):** Scan-to-pay European credit transfer QR payloads & SVGs.
- **EU-27 VAT, ISO 13616 Mod-97 IBAN & Spanish NIF/NIE/CIF Checksum Validation.**
- **EU GPSR (Regulation 2023/988) Compliance Pack:** Tracking-free Responsible Person & safety QR generator.

---

## Try Free or Subscribe (Global MoR · Zero Setup)

| Channel | Tier | Quota | Link |
| :--- | :--- | :--- | :--- |
| **Interactive Web Sandbox** | Free Browser Playground | Instant live JSON + SVG preview | [eu.specgrid-api.workers.dev](https://eu.specgrid-api.workers.dev) |
| **RapidAPI Hub** | Basic `$0` / Pro `$15` / Ultra `$39` | `50` / `5,000` / `50,000` calls/mo | [RapidAPI Hub Listing](https://rapidapi.com/specgrid-specgrid-default/api/specgrid-eu-e-invoicing-verifactu-sepa-qr) |
| **Direct API Key (Polar.sh)** | Starter `$15/mo` · Growth `$39/mo` | Instant `SPECGRID-...` Bearer Key | [Direct Polar Checkout](https://eu.specgrid-api.workers.dev/#pricing) |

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
  issueDate: '2026-11-28',
  supplier: { name: 'SpecGrid Systems SL', taxId: 'B85905495', countryCode: 'ES' },
  customer: { name: 'Nordic Automation GmbH', taxId: 'DE123456789', countryCode: 'DE' },
  lines: [{ description: 'Engineering Services', quantity: 2, unitPrice: 50, vatRate: 21 }]
});

console.log('AEAT SHA-256 Huella:', verifactu.fingerprintSha256);
console.log('AEAT ValidarQR URL:', verifactu.qrValidationUrl);
```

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

## Quickstart — n8n Automation Template & Postman Collection

1. **n8n Workflow:** Download [`n8n/verifactu-sepa-invoice-workflow.json`](./n8n/verifactu-sepa-invoice-workflow.json), open **Workflows → Import from File**, and replace `SPECGRID-REPLACE-WITH-YOUR-POLAR-KEY` with your live `SPECGRID-...` key (or `X-RapidAPI-Key`).
2. **Postman / Insomnia / Bruno / Hoppscotch:** Import [`postman/specgrid-eu-compliance.postman_collection.json`](./postman/specgrid-eu-compliance.postman_collection.json) (all 8 endpoints pre-populated with verified payloads) or load the CORS-enabled OpenAPI 3.0.3 schema directly from `https://eu.specgrid-api.workers.dev/openapi.json`.
3. **AI / LLM Documentation:** Machine-readable docs available at `https://eu.specgrid-api.workers.dev/llms.txt`.

---

## License

MIT License — Copyright (c) 2026 SpecGrid.
