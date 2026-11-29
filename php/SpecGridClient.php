<?php

declare(strict_types=1);

namespace SpecGrid;

/**
 * SpecGrid EU Compliance & e-Invoicing Zero-Dependency PHP 8+ Client (v1.3.0)
 * Works out of the box with Laravel, Symfony, WordPress/WooCommerce, PrestaShop & Dolibarr.
 *
 * Portal & Interactive Sandbox: https://eu.specgrid-api.workers.dev
 * RapidAPI Hub: https://rapidapi.com/specgrid-specgrid-default/api/specgrid-eu-e-invoicing-verifactu-sepa-qr
 */
final class SpecGridClient
{
    private string $baseUrl;
    /** @var string[] */
    private array $headers;

    public function __construct(
        ?string $apiKey = null,
        ?string $rapidApiKey = null,
        string $rapidApiHost = 'specgrid-eu-e-invoicing-verifactu-sepa-qr.p.rapidapi.com',
        string $baseUrl = 'https://eu.specgrid-api.workers.dev'
    ) {
        $this->headers = ['Content-Type: application/json'];
        if ($rapidApiKey !== null && $rapidApiKey !== '') {
            $this->baseUrl = 'https://' . $rapidApiHost;
            $this->headers[] = 'X-RapidAPI-Key: ' . $rapidApiKey;
            $this->headers[] = 'X-RapidAPI-Host: ' . $rapidApiHost;
        } else {
            $this->baseUrl = rtrim($baseUrl, '/');
            if ($apiKey !== null && $apiKey !== '') {
                $this->headers[] = 'Authorization: Bearer ' . $apiKey;
            }
        }
    }

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    private function post(string $path, array $payload): array
    {
        $ch = curl_init($this->baseUrl . $path);
        if ($ch === false) {
            throw new \RuntimeException('Failed to initialize cURL session.');
        }

        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 15,
            CURLOPT_HTTPHEADER => $this->headers,
            CURLOPT_POSTFIELDS => json_encode($payload, JSON_THROW_ON_ERROR),
        ]);

        $raw = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlErr = curl_error($ch);
        curl_close($ch);

        if ($raw === false) {
            throw new \RuntimeException('SpecGrid cURL error: ' . $curlErr);
        }

        /** @var array<string, mixed> $decoded */
        $decoded = json_decode((string) $raw, true, 512, JSON_THROW_ON_ERROR);
        if ($status < 200 || $status >= 300) {
            $msg = isset($decoded['error']) ? (string) $decoded['error'] : 'Unknown API error';
            throw new \RuntimeException("SpecGrid API HTTP {$status}: {$msg}", $status);
        }

        return $decoded;
    }

    /** @param array<string, mixed> $payload */
    public function verifactuFingerprint(array $payload): array
    {
        return $this->post('/api/v1/verifactu/fingerprint', $payload);
    }

    /** @param array<int, array<string, mixed>> $records */
    public function verifyVerifactuChain(array $records): array
    {
        return $this->post('/api/v1/verifactu/verify-chain', ['records' => $records]);
    }

    public function validateElectronicInvoice(string $xml): array
    {
        return $this->post('/api/v1/einvoice/validate', ['xml' => $xml]);
    }

    /** @param array<string, mixed> $payload */
    public function generateElectronicInvoice(array $payload): array
    {
        return $this->post('/api/v1/einvoice/generate', $payload);
    }

    /** @param array<string, mixed> $payload */
    public function generateSepaQr(array $payload): array
    {
        return $this->post('/api/v1/sepa/epc-qr', $payload);
    }

    /** @param array<string, mixed> $payload */
    public function validateTaxIdAndIban(array $payload): array
    {
        return $this->post('/api/v1/tax-id/validate', $payload);
    }

    /** @param array<string, mixed> $payload */
    public function generateGpsrPack(array $payload): array
    {
        return $this->post('/api/v1/gpsr/compliance-pack', $payload);
    }
}
