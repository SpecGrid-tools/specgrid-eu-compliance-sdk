// Run: SPECGRID_API_KEY=SPECGRID-YOUR-KEY node examples/verifactu-quickstart.mjs
const apiKey = process.env.SPECGRID_API_KEY;
if (!apiKey) {
  console.error('Set SPECGRID_API_KEY (from https://specgrid-eu-api.netlify.app/#pricing) before running.');
  process.exit(1);
}

const resp = await fetch('https://eu.specgrid-api.workers.dev/api/v1/einvoice/generate', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`
  },
  body: JSON.stringify({
    format: 'verifactu_registro_alta',
    invoiceNumber: 'INV-2026/0105',
    issueDate: '2026-11-28',
    currency: 'EUR',
    supplier: { name: 'SpecGrid Systems SL', taxId: 'B85905495', countryCode: 'ES' },
    customer: { name: 'Nordic Automation GmbH', taxId: 'DE123456789', countryCode: 'DE' },
    lines: [{ description: 'Compliance API Subscription', quantity: 1, unitPrice: 100, vatRate: 21 }]
  })
});

const data = await resp.json();
console.log('HTTP', resp.status, 'SHA-256:', data.fingerprintSha256);
console.log('AEAT ValidarQR:', data.qrValidationUrl);
