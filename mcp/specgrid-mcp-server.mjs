#!/usr/bin/env node
/**
 * SpecGrid EU Compliance & e-Invoicing Zero-Dependency Stdio MCP Server (v1.5.0)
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
    name: 'verifactu_fingerprint',
    description: 'Compute AEAT VeriFactu (Orden HAC/1177/2024) 8-field canonical string, 64-hex SHA-256 Huella, ValidarQR URL & SVG QR.',
    inputSchema: { type: 'object', required: ['issuerNif', 'seriesNumber', 'issueDate', 'invoiceType', 'taxAmount', 'totalAmount', 'generationTimestamp'], properties: {} }
  },
  {
    name: 'verifactu_verify_chain',
    description: 'Audit an ordered sequence of chained AEAT VeriFactu records for hash integrity and link continuity.',
    inputSchema: { type: 'object', required: ['records'], properties: { records: { type: 'array' } } }
  },
  {
    name: 'einvoice_validate',
    description: 'Audit EN 16931 / Peppol BIS 3.0 UBL 2.1 (XRechnung) or Spanish Facturae 3.2.2 XML against BR-CO-10..16 rules and XXE threats.',
    inputSchema: { type: 'object', required: ['xml'], properties: { xml: { type: 'string' } } }
  },
  {
    name: 'einvoice_generate',
    description: 'Generate self-audited Peppol BIS 3.0 UBL 2.1 XML or AEAT VeriFactu <sf:RegistroAlta> XML + SHA-256 & QR SVG from JSON.',
    inputSchema: { type: 'object', required: ['format', 'invoiceNumber', 'issueDate', 'supplier', 'customer', 'lines'], properties: {} }
  },
  {
    name: 'sepa_epc_qr',
    description: 'Generate EPC069-12 v002 (GiroCode) SEPA Instant Payment QR payload & SVG with ISO 13616 IBAN Mod-97 verification.',
    inputSchema: { type: 'object', required: ['beneficiaryName', 'iban'], properties: {} }
  },
  {
    name: 'tax_id_validate',
    description: 'Validate Spanish DNI/NIE/CIF check digits, EU-27 VAT formats, and ISO 13616 IBAN Modulo-97.',
    inputSchema: { type: 'object', properties: { spanishTaxId: { type: 'string' }, euVat: { type: 'string' }, iban: { type: 'string' } } }
  },
  {
    name: 'gpsr_compliance_pack',
    description: 'Validate EU Regulation 2023/988 GPSR manufacturer & EU Responsible Person metadata and generate tracking-free safety QR SVG.',
    inputSchema: { type: 'object', required: ['productName', 'modelOrSku', 'manufacturer', 'euResponsiblePerson', 'safetySheetUrl', 'warningsByLang'], properties: {} }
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
        serverInfo: { name: 'specgrid-eu-compliance', version: '1.5.0' }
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
