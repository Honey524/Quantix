from __future__ import annotations

import concurrent.futures
import csv
import io
import json
import string
import warnings
from pathlib import Path
from typing import Any
from zipfile import ZipFile

import requests

warnings.filterwarnings("ignore", message="Unverified HTTPS request")


ROOT_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT_DIR / "data"
BSE_UNIVERSE_FILE = DATA_DIR / "bse_universe.json"
BSE_MERGED_UNIVERSE_FILE = DATA_DIR / "bse_universe_merged.json"
BSE_SEARCH_URL = "https://api.bseindia.com/BseIndiaAPI/api/GetQuoteAllSearchDatabeta/w"
BSE_MASTER_URL = "https://www.bseindia.com/downloads/SCRIP.zip"


def _session() -> requests.Session:
    session = requests.Session()
    session.headers.update(
        {
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/126.0.0.0 Safari/537.36"
            ),
            "Accept": "application/json, text/plain, */*",
            "Referer": "https://www.bseindia.com/",
        }
    )
    return session


def _fetch_search_results(query: str) -> list[dict[str, Any]]:
    session = _session()
    response = session.get(
        BSE_SEARCH_URL,
        params={"searchString": query},
        timeout=45,
        verify=False,
    )
    response.raise_for_status()
    data = response.json()
    return data if isinstance(data, list) else []


def _normalize_record(item: dict[str, Any]) -> dict[str, Any]:
    symbol = str(item.get("shortName") or "").strip()
    name = str(item.get("scripName") or "").strip()
    bse_code = str(item.get("strSricpCode") or "").strip()

    return {
        "symbol": symbol or bse_code,
        "name": name or symbol or bse_code,
        "sector": "Unknown",
        "industry": "Unknown",
        "price": 0.0,
        "change": 0.0,
        "volume": 0,
        "pe": 0.0,
        "market_cap_cr": 0.0,
        "revenue_growth": 0.0,
        "dividend_yield": 0.0,
        "pb": 0.0,
        "bse_code": bse_code or None,
        "isin": str(item.get("Isin") or "").strip() or None,
        "quote_url": str(item.get("SEOUrl") or "").strip() or None,
        "exchange": str(item.get("Type") or "BSE").strip(),
    }


def _fetch_security_master() -> list[dict[str, Any]]:
    response = _session().get(
        BSE_MASTER_URL,
        timeout=60,
        verify=False,
        headers={"Referer": "https://www.bseindia.com/"},
    )
    response.raise_for_status()

    archive = ZipFile(io.BytesIO(response.content))
    csv_name = next(
        (name for name in archive.namelist() if name.lower().endswith(".csv")),
        None,
    )
    if not csv_name:
        return []

    raw = archive.read(csv_name).decode("utf-8", errors="ignore")
    reader = csv.DictReader(io.StringIO(raw))

    records: list[dict[str, Any]] = []
    for row in reader:
        if row.get("SctyTpFlg") != "EQ" or row.get("Xchg") != "BSE":
            continue
        bse_code = str(row.get("FinInstrmId") or "").strip()
        if not bse_code:
            continue
        records.append(
            {
                "symbol": str(row.get("TckrSymb") or bse_code).strip(),
                "name": str(row.get("FinInstrmNm") or row.get("TckrSymb") or bse_code).strip(),
                "sector": "Unknown",
                "industry": "Unknown",
                "price": 0.0,
                "change": 0.0,
                "volume": 0,
                "pe": 0.0,
                "market_cap_cr": 0.0,
                "revenue_growth": 0.0,
                "dividend_yield": 0.0,
                "pb": 0.0,
                "bse_code": bse_code,
                "isin": str(row.get("ISIN") or "").strip() or None,
                "quote_url": f"https://www.bseindia.com/stock-share-price/{str(row.get('FinInstrmNm') or '').lower().replace(' ', '-')}/{str(row.get('TckrSymb') or '').lower()}/{bse_code}/",
                "exchange": "BSE",
            }
        )

    return records


def build_universe() -> list[dict[str, Any]]:
    universe: dict[str, dict[str, Any]] = {
        item["bse_code"]: item for item in _fetch_security_master()
    }

    alphabet = string.ascii_lowercase + string.digits
    queries = list(alphabet)

    def run_queries(query_list: list[str]) -> None:
        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
            future_map = {executor.submit(_fetch_search_results, query): query for query in query_list}
            for future in concurrent.futures.as_completed(future_map):
                query = future_map[future]
                try:
                    results = future.result()
                except Exception as error:
                    print(f"Query failed for {query!r}: {error}")
                    continue

                for item in results:
                    bse_code = str(item.get("strSricpCode") or "").strip()
                    if not bse_code:
                        continue
                    record = _normalize_record(item)
                    existing = universe.get(bse_code, {})
                    for field in ("symbol", "name", "quote_url", "isin", "exchange"):
                        if record.get(field):
                            existing[field] = record[field]
                    universe[bse_code] = existing or record

    run_queries(queries)

    records = list(universe.values())
    records.sort(key=lambda item: item.get("symbol", ""))

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    BSE_MERGED_UNIVERSE_FILE.write_text(json.dumps(records, indent=2))
    return records


if __name__ == "__main__":
    records = build_universe()
    print(f"Saved {len(records)} BSE companies to {BSE_MERGED_UNIVERSE_FILE}")
