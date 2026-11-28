/**
 * @specgrid/eu-compliance-sdk v1.1.0 (Zero-Dependency Node 20+ / TypeScript Client)
 * Portal & Live Sandbox: https://specgrid-eu-api.netlify.app
 * RapidAPI Hub: https://rapidapi.com/specgrid-specgrid-default/api/specgrid-eu-e-invoicing-verifactu-sepa-qr
 */

export interface SpecGridClientOptions {
  apiKey?: string;
  rapidApiKey?: string;
  rapidApiHost?: string;
  baseUrl?: string;
}

export class SpecGridClient {
  private readonly baseUrl: string;
  private readonly headers: Record<string, string>;

  constructor(opts: SpecGridClientOptions) {
    this.headers = { 'Content-Type': 'application/json' };
    if (opts.rapidApiKey) {
      const host = opts.rapidApiHost || 'specgrid-eu-e-invoicing-verifactu-sepa-qr.p.rapidapi.com';
      this.baseUrl = `https://${host}`;
      this.headers['X-RapidAPI-Key'] = opts.rapidApiKey;
      this.headers['X-RapidAPI-Host'] = host;
    } else {
      this.baseUrl = (opts.baseUrl || 'https://specgrid-eu-api.netlify.app').replace(/\/+$/, '');
      if (opts.apiKey) {
        this.headers['Authorization'] = `Bearer ${opts.apiKey}`;
      }
    }
  }

  private async post<T = Record<string, unknown>>(path: string, body: Record<string, unknown>): Promise<T> {
    const resp = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(body)
    });
    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(`SpecGrid API HTTP ${resp.status}: ${(data as { error?: string }).error || 'Unknown error'}`);
    }
    return data as T;
  }

  verifactuFingerprint(payload: Record<string, unknown>) {
    return this.post('/api/v1/verifactu/fingerprint', payload);
  }

  verifyVerifactuChain(records: Array<Record<string, unknown>>) {
    return this.post('/api/v1/verifactu/verify-chain', { records });
  }

  validateElectronicInvoice(xml: string) {
    return this.post('/api/v1/einvoice/validate', { xml });
  }

  generateElectronicInvoice(payload: Record<string, unknown>) {
    return this.post('/api/v1/einvoice/generate', payload);
  }

  generateSepaQr(payload: Record<string, unknown>) {
    return this.post('/api/v1/sepa/epc-qr', payload);
  }

  validateTaxIdAndIban(payload: { spanishTaxId?: string; euVat?: string; iban?: string }) {
    return this.post('/api/v1/tax-id/validate', payload);
  }

  generateGpsrPack(payload: Record<string, unknown>) {
    return this.post('/api/v1/gpsr/compliance-pack', payload);
  }
}
