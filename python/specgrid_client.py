"""
SpecGrid EU Compliance & e-Invoicing Python 3 Zero-Dependency Client (v1.1.0).
Portal: https://specgrid-eu-api.netlify.app
RapidAPI Hub: https://rapidapi.com/specgrid-specgrid-default/api/specgrid-eu-e-invoicing-verifactu-sepa-qr
"""
from __future__ import annotations

import json
import urllib.request
from typing import Any, Dict, List, Optional


class SpecGridClient:
    def __init__(
        self,
        api_key: Optional[str] = None,
        rapidapi_key: Optional[str] = None,
        rapidapi_host: str = "specgrid-eu-e-invoicing-verifactu-sepa-qr.p.rapidapi.com",
        base_url: str = "https://specgrid-eu-api.netlify.app",
    ) -> None:
        self.headers: Dict[str, str] = {"Content-Type": "application/json"}
        if rapidapi_key:
            self.base_url = f"https://{rapidapi_host}"
            self.headers["X-RapidAPI-Key"] = rapidapi_key
            self.headers["X-RapidAPI-Host"] = rapidapi_host
        else:
            self.base_url = base_url.rstrip("/")
            if api_key:
                self.headers["Authorization"] = f"Bearer {api_key}"

    def _post(self, path: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        req = urllib.request.Request(
            f"{self.base_url}{path}",
            data=json.dumps(payload).encode("utf-8"),
            headers=self.headers,
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            return json.loads(resp.read().decode("utf-8"))

    def verifactu_fingerprint(self, **kwargs: Any) -> Dict[str, Any]:
        return self._post("/api/v1/verifactu/fingerprint", kwargs)

    def verify_verifactu_chain(self, records: List[Dict[str, Any]]) -> Dict[str, Any]:
        return self._post("/api/v1/verifactu/verify-chain", {"records": records})

    def validate_einvoice(self, xml: str) -> Dict[str, Any]:
        return self._post("/api/v1/einvoice/validate", {"xml": xml})

    def generate_einvoice(self, **kwargs: Any) -> Dict[str, Any]:
        return self._post("/api/v1/einvoice/generate", kwargs)

    def generate_sepa_qr(self, **kwargs: Any) -> Dict[str, Any]:
        return self._post("/api/v1/sepa/epc-qr", kwargs)

    def validate_tax_id(
        self,
        spanish_tax_id: Optional[str] = None,
        eu_vat: Optional[str] = None,
        iban: Optional[str] = None,
    ) -> Dict[str, Any]:
        body: Dict[str, Any] = {}
        if spanish_tax_id:
            body["spanishTaxId"] = spanish_tax_id
        if eu_vat:
            body["euVat"] = eu_vat
        if iban:
            body["iban"] = iban
        return self._post("/api/v1/tax-id/validate", body)

    def generate_gpsr_pack(self, **kwargs: Any) -> Dict[str, Any]:
        return self._post("/api/v1/gpsr/compliance-pack", kwargs)
