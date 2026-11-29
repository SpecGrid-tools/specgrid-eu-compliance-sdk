// Run: SPECGRID_API_KEY=SPECGRID-YOUR-KEY node examples/peppol-ubl-quickstart.mjs
const apiKey = process.env.SPECGRID_API_KEY;
if (!apiKey) {
  console.error('Set SPECGRID_API_KEY (from https://eu.specgrid-api.workers.dev/#pricing) before running.');
  process.exit(1);
}

const headers = {
  'Content-Type': 'application/json',
  Authorization: `Bearer ${apiKey}`
};

// 1. Generate self-audited EN 16931 / Peppol BIS 3.0 UBL 2.1 XML from JSON
const genResp = await fetch('https://eu.specgrid-api.workers.dev/api/v1/einvoice/generate', {
  method: 'POST',
  headers,
  body: JSON.stringify({
    format: 'peppol_ubl_2_1',
    invoiceNumber: 'PEPPOL-2026-0042',
    issueDate: '2026-11-29',
    currency: 'EUR',
    supplier: { name: 'SpecGrid Systems SL', taxId: 'ESB85905495', countryCode: 'ES' },
    customer: { name: 'Nordic Automation GmbH', taxId: 'DE123456789', countryCode: 'DE' },
    lines: [{ description: 'B2B Compliance API Growth Plan', quantity: 1, unitPrice: 39.0, vatRate: 21 }],
    paymentIban: 'ES9121000418450200051332'
  })
});
const generated = await genResp.json();
console.log('Generated HTTP:', genResp.status, 'Self-Audit Valid:', generated.selfAuditValid, 'Totals:', generated.totals);

// 2. Generate companion SEPA EPC069-12 (GiroCode) payment QR SVG
const qrResp = await fetch('https://eu.specgrid-api.workers.dev/api/v1/sepa/epc-qr', {
  method: 'POST',
  headers,
  body: JSON.stringify({
    beneficiaryName: 'SpecGrid Systems SL',
    iban: 'ES9121000418450200051332',
    amountEur: generated.totals?.gross || 47.19,
    remittanceText: 'Invoice PEPPOL-2026-0042'
  })
});
const qr = await qrResp.json();
console.log('SEPA EPC QR HTTP:', qrResp.status, 'Payload lines:', qr.payload?.split('\n').length);
