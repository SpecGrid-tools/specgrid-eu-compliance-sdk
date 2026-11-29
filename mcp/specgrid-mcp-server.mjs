#!/usr/bin/env node
/**
 * SpecGrid EU Compliance & e-Invoicing Zero-Dependency Stdio MCP Server (v1.5.3)
 * Compatible with Cursor, Claude Desktop, Windsurf, Claude Code & Antigravity.
 *
 * Bridges local stdio JSON-RPC 2.0 MCP calls directly to https://eu.specgrid-api.workers.dev/mcp
 * (or RapidAPI Hub when RAPIDAPI_KEY is configured).
 *
 * Auth env vars:
 *   SPECGRID_API_KEY   -> Direct Polar.sh license key (SPECGRID-..., $15/mo Starter or $39/mo Growth)
 *   RAPIDAPI_KEY       -> RapidAPI Hub subscription key (50 free Basic req/mo)
 *   SPECGRID_BASE_URL  -> Optional override (default: https://eu.specgrid-api.workers.dev)
 */

import readline from 'node:readline';

const BASE_URL = (process.env.SPECGRID_BASE_URL || 'https://eu.specgrid-api.workers.dev').replace(/\/+$/, '');
const RAPID_HOST = process.env.RAPIDAPI_HOST || 'specgrid-eu-e-invoicing-verifactu-sepa-qr.p.rapidapi.com';
const PROTOCOL_VERSION = '2025-03-26';

const TOOL_ROUTE_MAP = {
  verifactu_fingerprint: '/api/v1/verifactu/fingerprint',
  verifactu_verify_chain: '/api/v1/verifactu/verify-chain',
  einvoice_validate: '/api/v1/einvoice/validate',
  einvoice_generate: '/api/v1/einvoice/generate',
  sepa_epc_qr: '/api/v1/sepa/epc-qr',
  tax_id_validate: '/api/v1/tax-id/validate',
  gpsr_compliance_pack: '/api/v1/gpsr/compliance-pack'
};

const TOOLS = [
  {
    "name": "verifactu_fingerprint",
    "title": "AEAT VeriFactu SHA-256 Fingerprint & QR",
    "description": "Compute a single Spanish AEAT VeriFactu (RD 1007/2023 & Orden HAC/1177/2024) 8-field canonical UTF-8 string, 64-char uppercase SHA-256 Huella, official ValidarQR URL, and print-ready framed SVG QR. Stateless, deterministic, read-only with zero data retention; returns canonicalPayload, fingerprintSha256, qrValidationUrl, qrSvg, and optional nifWarning (returns isError=true if date/timestamp/hash format is invalid). Use when signing one invoice record or chaining onto a known previousHash; use verifactu_verify_chain to audit multiple historical records, or einvoice_generate to emit full <sf:RegistroAlta> XML.",
    "annotations": {
      "readOnlyHint": true,
      "destructiveHint": false,
      "idempotentHint": true,
      "openWorldHint": false,
      "title": "AEAT VeriFactu SHA-256 Fingerprint & QR"
    },
    "inputSchema": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "issuerNif",
        "seriesNumber",
        "issueDate",
        "invoiceType",
        "taxAmount",
        "totalAmount",
        "generationTimestamp"
      ],
      "properties": {
        "issuerNif": {
          "type": "string",
          "description": "Spanish issuer tax ID (NIF/DNI/NIE/CIF without spaces, e.g. \"89890001K\" or \"B85905495\")."
        },
        "seriesNumber": {
          "type": "string",
          "description": "Invoice series and sequential number (NumSerieFactura, max 60 chars, e.g. \"INV-2026/0001\")."
        },
        "issueDate": {
          "type": "string",
          "description": "Invoice issue date (FechaExpedicionFactura) in strict DD-MM-YYYY format (e.g. \"29-11-2026\")."
        },
        "invoiceType": {
          "type": "string",
          "enum": [
            "F1",
            "F2",
            "F3",
            "R1",
            "R2",
            "R3",
            "R4",
            "R5"
          ],
          "description": "Official AEAT TipoFactura code: F1 standard, F2 simplified, F3 replacement, R1-R5 rectifying invoices."
        },
        "taxAmount": {
          "type": "number",
          "description": "Total VAT/tax quota (CuotaTotal) as decimal number; normalized to 2 decimal places with dot separator (e.g. 21.00)."
        },
        "totalAmount": {
          "type": "number",
          "description": "Total gross invoice amount including taxes (ImporteTotal); normalized to 2 decimal places (e.g. 121.00)."
        },
        "previousHash": {
          "type": "string",
          "default": "",
          "description": "Previous invoice 64-char uppercase hex SHA-256 Huella, or empty string \"\" for the first invoice in a series."
        },
        "generationTimestamp": {
          "type": "string",
          "description": "Exact record generation timestamp (FechaHoraHusoGenRegistro) in ISO-8601 format with timezone offset (e.g. \"2026-11-29T12:00:00+01:00\")."
        },
        "verifactuMode": {
          "type": "boolean",
          "default": true,
          "description": "True for VERI*FACTU mode (ValidarQR endpoint + \"VERI*FACTU\" caption); false for No-VERI*FACTU mode (ValidarQRNoVerifactu)."
        },
        "environment": {
          "type": "string",
          "enum": [
            "production",
            "sandbox"
          ],
          "default": "production",
          "description": "AEAT QR validation host: \"production\" (www2.agenciatributaria.gob.es) or \"sandbox\" (prewww2.aeat.es)."
        }
      }
    }
  },
  {
    "name": "verifactu_verify_chain",
    "title": "Audit AEAT VeriFactu Hash Chain",
    "description": "Audit an ordered batch of Spanish AEAT VeriFactu invoice records to verify every record SHA-256 Huella and cryptographic link to the preceding record. Stateless, deterministic, read-only with zero storage; returns chainValid (boolean), recordCount, and per-record hashMatches / chainLinkMatches flags (returns isError=true if records is empty or malformed). Use when inspecting historical invoice logs for tampering or broken links; use verifactu_fingerprint instead to compute a single new invoice hash.",
    "annotations": {
      "readOnlyHint": true,
      "destructiveHint": false,
      "idempotentHint": true,
      "openWorldHint": false,
      "title": "Audit AEAT VeriFactu Hash Chain"
    },
    "inputSchema": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "records"
      ],
      "properties": {
        "records": {
          "type": "array",
          "minItems": 1,
          "description": "Chronologically ordered list of VeriFactu invoice records; each record must include its stored expectedHash.",
          "items": {
            "type": "object",
            "required": [
              "issuerNif",
              "seriesNumber",
              "issueDate",
              "invoiceType",
              "taxAmount",
              "totalAmount",
              "generationTimestamp",
              "expectedHash"
            ],
            "properties": {
              "issuerNif": {
                "type": "string",
                "description": "Spanish issuer NIF/CIF (e.g. \"89890001K\")."
              },
              "seriesNumber": {
                "type": "string",
                "description": "Invoice series and number (e.g. \"INV-2026/0001\")."
              },
              "issueDate": {
                "type": "string",
                "description": "Issue date in strict DD-MM-YYYY format."
              },
              "invoiceType": {
                "type": "string",
                "enum": [
                  "F1",
                  "F2",
                  "F3",
                  "R1",
                  "R2",
                  "R3",
                  "R4",
                  "R5"
                ],
                "description": "AEAT TipoFactura code."
              },
              "taxAmount": {
                "type": "number",
                "description": "Total VAT amount (CuotaTotal)."
              },
              "totalAmount": {
                "type": "number",
                "description": "Total gross amount (ImporteTotal)."
              },
              "previousHash": {
                "type": "string",
                "description": "Previous 64-char SHA-256 Huella, or \"\" for the first record."
              },
              "generationTimestamp": {
                "type": "string",
                "description": "ISO-8601 timestamp with timezone offset."
              },
              "expectedHash": {
                "type": "string",
                "description": "Stored 64-char uppercase hex SHA-256 Huella to verify against recomputed value."
              }
            }
          }
        }
      }
    }
  },
  {
    "name": "einvoice_validate",
    "title": "Validate Peppol UBL & Facturae XML",
    "description": "Audit an existing OASIS UBL 2.1 (EN 16931 / Peppol BIS Billing 3.0 / XRechnung) or Spanish Facturae 3.2.2 XML invoice against mandatory business rules, cent-exact monetary math (BR-CO-10, BR-CO-13, BR-CO-15, BR-CO-16), and XXE security hazards. Stateless, read-only, deterministic with zero retention; auto-detects XML standard and returns valid (boolean), standard, errors[], warnings[], and extracted summary (returns isError=true on DOCTYPE/ENTITY XXE payloads or unparseable XML). Use before sending or ingesting third-party XML invoices; use einvoice_generate instead to build compliant XML from JSON.",
    "annotations": {
      "readOnlyHint": true,
      "destructiveHint": false,
      "idempotentHint": true,
      "openWorldHint": false,
      "title": "Validate Peppol UBL & Facturae XML"
    },
    "inputSchema": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "xml"
      ],
      "properties": {
        "xml": {
          "type": "string",
          "description": "Complete raw XML string of a UBL 2.1 Invoice/CreditNote (EN 16931 / Peppol / XRechnung) or Spanish Facturae 3.2.x document; must not contain DOCTYPE or ENTITY declarations."
        }
      }
    }
  },
  {
    "name": "einvoice_generate",
    "title": "Generate Peppol UBL or VeriFactu XML from JSON",
    "description": "Generate a complete, XML-escaped, cent-balanced EN 16931 Peppol BIS 3.0 UBL 2.1 XML invoice or Spanish AEAT VeriFactu <sf:RegistroAlta> XML block directly from JSON line items. Stateless, deterministic, read-only with zero storage; self-audits generated UBL XML and returns xml, totals {net, tax, gross, currency}, selfAuditValid, plus fingerprintSha256, qrValidationUrl, and qrSvg for VeriFactu format (returns isError=true if lines are empty or inputs invalid). Use when creating new compliant XML invoices from ERP/JSON data; use einvoice_validate to audit an existing XML, and pair with sepa_epc_qr for PDF payment QRs.",
    "annotations": {
      "readOnlyHint": true,
      "destructiveHint": false,
      "idempotentHint": true,
      "openWorldHint": false,
      "title": "Generate Peppol UBL or VeriFactu XML from JSON"
    },
    "inputSchema": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "format",
        "invoiceNumber",
        "issueDate",
        "supplier",
        "customer",
        "lines"
      ],
      "properties": {
        "format": {
          "type": "string",
          "enum": [
            "peppol_ubl_2_1",
            "verifactu_registro_alta"
          ],
          "description": "Target XML standard: \"peppol_ubl_2_1\" (EN 16931 / Peppol BIS 3.0 UBL 2.1) or \"verifactu_registro_alta\" (AEAT VeriFactu <sf:RegistroAlta> + SHA-256 + QR)."
        },
        "invoiceNumber": {
          "type": "string",
          "description": "Unique invoice series and identifier (e.g. \"INV-2026/0105\" or \"PEPPOL-2026-0042\")."
        },
        "issueDate": {
          "type": "string",
          "description": "Invoice issue date in ISO YYYY-MM-DD format (e.g. \"2026-11-29\"); automatically converted to DD-MM-YYYY for VeriFactu."
        },
        "currency": {
          "type": "string",
          "default": "EUR",
          "description": "ISO 4217 3-letter currency code (defaults to \"EUR\")."
        },
        "supplier": {
          "type": "object",
          "required": [
            "name",
            "taxId",
            "countryCode"
          ],
          "description": "Seller/issuer party metadata.",
          "properties": {
            "name": {
              "type": "string",
              "description": "Supplier legal company name."
            },
            "taxId": {
              "type": "string",
              "description": "Supplier NIF/CIF or EU VAT ID (e.g. \"B85905495\" or \"ESB85905495\")."
            },
            "countryCode": {
              "type": "string",
              "description": "ISO 3166-1 alpha-2 country code (e.g. \"ES\", \"DE\", \"BE\")."
            }
          }
        },
        "customer": {
          "type": "object",
          "required": [
            "name",
            "taxId",
            "countryCode"
          ],
          "description": "Buyer/recipient party metadata.",
          "properties": {
            "name": {
              "type": "string",
              "description": "Customer legal name."
            },
            "taxId": {
              "type": "string",
              "description": "Customer NIF/CIF or EU VAT ID (e.g. \"DE123456789\")."
            },
            "countryCode": {
              "type": "string",
              "description": "ISO 3166-1 alpha-2 country code (e.g. \"DE\", \"ES\", \"FR\")."
            }
          }
        },
        "lines": {
          "type": "array",
          "minItems": 1,
          "description": "One or more invoice line items used to compute exact net, VAT, and gross totals.",
          "items": {
            "type": "object",
            "required": [
              "description",
              "quantity",
              "unitPrice",
              "vatRate"
            ],
            "properties": {
              "description": {
                "type": "string",
                "description": "Line item product or service description."
              },
              "quantity": {
                "type": "number",
                "description": "Positive quantity (e.g. 2)."
              },
              "unitPrice": {
                "type": "number",
                "description": "Net unit price before VAT (e.g. 50.00)."
              },
              "vatRate": {
                "type": "number",
                "description": "VAT percentage rate as number (e.g. 21 for 21%, 0 for exempt)."
              }
            }
          }
        },
        "paymentIban": {
          "type": "string",
          "description": "Optional beneficiary SEPA IBAN included in UBL PaymentMeans (e.g. \"ES9121000418450200051332\")."
        },
        "previousHash": {
          "type": "string",
          "default": "",
          "description": "Optional previous 64-char VeriFactu SHA-256 Huella when format is \"verifactu_registro_alta\" (leave \"\" for first record)."
        },
        "generationTimestamp": {
          "type": "string",
          "description": "Optional ISO-8601 timestamp with timezone offset for VeriFactu FechaHoraHusoGenRegistro (defaults to current UTC/offset time)."
        }
      }
    }
  },
  {
    "name": "sepa_epc_qr",
    "title": "Generate SEPA EPC069-12 Payment QR (GiroCode)",
    "description": "Generate a European Payments Council EPC069-12 v002 (BCD/002/1/SCT GiroCode) SEPA Credit Transfer QR payload and print-ready ECL-M SVG with built-in ISO 13616 IBAN Modulo-97 validation. Stateless, deterministic, read-only with zero storage; enforces 331-byte cap, EUR formatting, and mutual exclusion between structuredRef and remittanceText, returning payload, byteLength, and qrSvg (returns isError=true on invalid IBAN or conflicting remittance fields). Use to embed scan-to-pay QRs on European PDF invoices; use tax_id_validate if you only need IBAN verification without a QR.",
    "annotations": {
      "readOnlyHint": true,
      "destructiveHint": false,
      "idempotentHint": true,
      "openWorldHint": false,
      "title": "Generate SEPA EPC069-12 Payment QR (GiroCode)"
    },
    "inputSchema": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "beneficiaryName",
        "iban"
      ],
      "properties": {
        "beneficiaryName": {
          "type": "string",
          "description": "Payee/beneficiary legal name (1-70 UTF-8 characters, e.g. \"SpecGrid Systems SL\")."
        },
        "iban": {
          "type": "string",
          "description": "Beneficiary SEPA IBAN; validated automatically via ISO 13616 Modulo-97 (spaces allowed, e.g. \"DE89370400440532013000\")."
        },
        "bic": {
          "type": "string",
          "description": "Optional 8- or 11-character SWIFT/BIC code (optional within EEA in EPC069-12 v002; leave omitted if unknown)."
        },
        "amountEur": {
          "type": "number",
          "description": "Optional transfer amount in EUR between 0.01 and 999999999.99 (omit to let the payer enter the amount in their banking app)."
        },
        "structuredRef": {
          "type": "string",
          "description": "Optional ISO 11649 RF Creditor Reference (max 35 chars, e.g. \"RF18539007547034\"); cannot be combined with remittanceText."
        },
        "remittanceText": {
          "type": "string",
          "description": "Optional unstructured payment reference text (max 140 chars, e.g. \"Invoice INV-2026-0042\"); cannot be combined with structuredRef."
        }
      }
    }
  },
  {
    "name": "tax_id_validate",
    "title": "Validate Spanish NIF/NIE/CIF, EU VAT & IBAN",
    "description": "Deterministically verify Spanish DNI/NIE/CIF check digits, EU-27 VAT regex/checksum formats, and ISO 13616 BigInt Modulo-97 IBAN checksums in one call. Stateless, offline-math, read-only with zero storage; supply one, two, or all three identifiers and receive normalized values plus valid/type/reason flags for each supplied field (never calls external government APIs or stores PII). Use at customer onboarding or before calling einvoice_generate / sepa_epc_qr; use sepa_epc_qr instead when you also need a scannable payment QR SVG.",
    "annotations": {
      "readOnlyHint": true,
      "destructiveHint": false,
      "idempotentHint": true,
      "openWorldHint": false,
      "title": "Validate Spanish NIF/NIE/CIF, EU VAT & IBAN"
    },
    "inputSchema": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "spanishTaxId": {
          "type": "string",
          "description": "Optional Spanish DNI, NIE (X/Y/Z), or company CIF to verify check letter/digit (e.g. \"89890001K\", \"X1234567L\", \"B85905495\")."
        },
        "euVat": {
          "type": "string",
          "description": "Optional EU-27 VAT identifier with 2-letter country prefix (e.g. \"ESB85905495\", \"DE123456789\", \"BE0123456789\")."
        },
        "iban": {
          "type": "string",
          "description": "Optional International Bank Account Number validated for exact country length and ISO 13616 Modulo-97 = 1 (e.g. \"ES9121000418450200051332\")."
        }
      }
    }
  },
  {
    "name": "gpsr_compliance_pack",
    "title": "EU GPSR (2023/988) Compliance Pack & Safety QR",
    "description": "Validate Regulation (EU) 2023/988 General Product Safety Regulation (GPSR) Art. 9/16/19 manufacturer and EU-27 Responsible Person records, block prohibited marketing tracking URL parameters (utm_*, fbclid, gclid, msclkid, _ga), and emit a clean tracking-free safety QR SVG. Stateless, deterministic, read-only with zero storage; returns valid, regulation, normalized complianceRecord, and printable qrSvg (returns isError=true if EU RP country is outside EU-27, URL is non-HTTPS, or tracking params exist). Use for Amazon EU, Shopify, and hardware product safety packaging labels; unrelated to tax invoicing tools.",
    "annotations": {
      "readOnlyHint": true,
      "destructiveHint": false,
      "idempotentHint": true,
      "openWorldHint": false,
      "title": "EU GPSR (2023/988) Compliance Pack & Safety QR"
    },
    "inputSchema": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "productName",
        "modelOrSku",
        "manufacturer",
        "euResponsiblePerson",
        "safetySheetUrl",
        "warningsByLang"
      ],
      "properties": {
        "productName": {
          "type": "string",
          "description": "Consumer or industrial product name shown on the GPSR compliance label (e.g. \"Industrial Sensor Hub X4\")."
        },
        "modelOrSku": {
          "type": "string",
          "description": "Product model number, SKU, or type identifier required by EU GPSR Art. 9(5) (e.g. \"SG-HUB-X4\")."
        },
        "batchOrSerial": {
          "type": "string",
          "default": "STANDARD",
          "description": "Optional batch, lot, or serial traceability code (e.g. \"BATCH-2026-11\")."
        },
        "manufacturer": {
          "type": "object",
          "required": [
            "name",
            "postalAddress",
            "electronicAddress"
          ],
          "description": "Product manufacturer contact details required by EU GPSR Art. 9(6).",
          "properties": {
            "name": {
              "type": "string",
              "description": "Manufacturer legal or registered trade name."
            },
            "postalAddress": {
              "type": "string",
              "description": "Full physical postal address of manufacturer."
            },
            "electronicAddress": {
              "type": "string",
              "description": "Email address or HTTPS contact URL for consumer safety inquiries."
            }
          }
        },
        "euResponsiblePerson": {
          "type": "object",
          "required": [
            "name",
            "postalAddress",
            "countryCode",
            "electronicAddress"
          ],
          "description": "Mandatory EU-27 economic operator / Responsible Person under EU GPSR Art. 16 & 19.",
          "properties": {
            "name": {
              "type": "string",
              "description": "EU Responsible Person legal name."
            },
            "postalAddress": {
              "type": "string",
              "description": "Full physical postal address inside the EU."
            },
            "countryCode": {
              "type": "string",
              "description": "ISO 3166-1 alpha-2 country code of an EU-27 Member State (e.g. \"DE\", \"ES\", \"FR\", \"NL\")."
            },
            "electronicAddress": {
              "type": "string",
              "description": "Email address or HTTPS contact URL of the EU Responsible Person."
            }
          }
        },
        "safetySheetUrl": {
          "type": "string",
          "description": "Clean HTTPS URL pointing to multilingual safety instructions; must not include utm_*, fbclid, gclid, msclkid, or _ga parameters."
        },
        "warningsByLang": {
          "type": "object",
          "additionalProperties": {
            "type": "string"
          },
          "description": "Map of ISO 639-1 EU language codes to mandatory safety warnings (at least 1 entry, e.g. {\"en\": \"Disconnect power before servicing.\", \"es\": \"Desconectar antes de manipular.\"})."
        }
      }
    }
  }
];

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

async function callComplianceTool(name, args) {
  const route = TOOL_ROUTE_MAP[name];
  if (!route) {
    throw new Error(`Unknown tool: ${name}`);
  }

  const rapidKey = process.env.RAPIDAPI_KEY;
  const polarKey = process.env.SPECGRID_API_KEY;
  const headers = { 'Content-Type': 'application/json' };
  let url = `${BASE_URL}${route}`;

  if (rapidKey) {
    url = `https://${RAPID_HOST}${route}`;
    headers['X-RapidAPI-Key'] = rapidKey;
    headers['X-RapidAPI-Host'] = RAPID_HOST;
  } else if (polarKey) {
    headers['Authorization'] = `Bearer ${polarKey}`;
  } else {
    headers['X-SpecGrid-Sandbox'] = 'demo';
  }

  const resp = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(args || {})
  });
  const text = await resp.text();
  if (!resp.ok) {
    throw new Error(`SpecGrid HTTP ${resp.status}: ${text}`);
  }
  return text;
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let rpc;
  try {
    rpc = JSON.parse(trimmed);
  } catch {
    return;
  }

  const id = rpc.id;
  const method = rpc.method;

  if (method === 'notifications/initialized' || id === undefined) {
    return;
  }
  if (method === 'ping') {
    send({ jsonrpc: '2.0', id, result: {} });
    return;
  }
  if (method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: 'specgrid-eu-compliance', version: '1.5.3' }
      }
    });
    return;
  }
  if (method === 'tools/list') {
    send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    return;
  }
  if (method === 'tools/call') {
    const toolName = rpc.params?.name;
    const toolArgs = rpc.params?.arguments || {};
    try {
      const output = await callComplianceTool(toolName, toolArgs);
      send({
        jsonrpc: '2.0',
        id,
        result: { isError: false, content: [{ type: 'text', text: output }] }
      });
    } catch (err) {
      send({
        jsonrpc: '2.0',
        id,
        result: { isError: true, content: [{ type: 'text', text: String(err instanceof Error ? err.message : err) }] }
      });
    }
    return;
  }

  send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
});
