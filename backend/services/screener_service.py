from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any


class ScreenerService:
    DATA_DIR = Path(__file__).resolve().parents[1] / "data"
    BSE_UNIVERSE_FILE = DATA_DIR / "bse_universe_merged.json"
    BSE_UNIVERSE_FALLBACK_FILE = DATA_DIR / "bse_universe.json"
    DATA_FILE = DATA_DIR / "screener_data.json"

    SECTOR_SYNONYMS = {
        "IT": {"it", "tech", "technology", "software", "information technology"},
        "Banking": {"bank", "banking", "finance", "financial", "financials", "nbfc"},
        "FMCG": {"fmcg", "consumer", "consumer goods", "consumer defensive"},
        "Automobile": {"auto", "automobile", "automotive", "ev", "mobility"},
        "Pharma": {"pharma", "pharmaceutical", "healthcare", "drug"},
        "Energy": {"energy", "oil", "gas", "power", "utilities"},
        "Metals": {"metal", "metals", "mining", "steel"},
        "Chemicals": {"chemical", "chemicals", "specialty chemicals"},
        "Infrastructure": {"infra", "infrastructure", "construction", "engineering"},
        "Financials": {"financial", "financials", "investment", "asset management"},
    }

    FIELD_ALIASES = {
        "P/E": "pe",
        "PE": "pe",
        "PRICE": "price",
        "CLOSE": "price",
        "VOLUME": "volume",
        "MARKET CAP": "market_cap_cr",
        "MARKETCAP": "market_cap_cr",
        "CHANGE": "change",
        "DIVIDEND YIELD": "dividend_yield",
        "REVENUE GROWTH": "revenue_growth",
        "P/B": "pb",
        "PB": "pb",
    }

    def __init__(self) -> None:
        self._universe = self._load_universe()

    @staticmethod
    def _to_float(value: Any) -> float | None:
        if value in (None, "", "NA", "N/A", "null"):
            return None
        try:
            return float(str(value).replace(",", ""))
        except (TypeError, ValueError):
            return None

    @staticmethod
    def _normalize_text(value: Any, fallback: str = "Unknown") -> str:
        text = str(value or "").strip()
        return text if text else fallback

    def _normalize_record(self, record: dict[str, Any]) -> dict[str, Any]:
        return {
            "symbol": self._normalize_text(record.get("symbol")),
            "name": self._normalize_text(record.get("name")),
            "sector": self._normalize_text(record.get("sector")),
            "industry": self._normalize_text(record.get("industry")),
            "price": self._to_float(record.get("price")) or 0.0,
            "change": self._to_float(record.get("change")) or 0.0,
            "volume": int(self._to_float(record.get("volume")) or 0),
            "pe": self._to_float(record.get("pe")) or 0.0,
            "market_cap_cr": self._to_float(record.get("market_cap_cr")) or 0.0,
            "revenue_growth": self._to_float(record.get("revenue_growth")) or 0.0,
            "dividend_yield": self._to_float(record.get("dividend_yield")) or 0.0,
            "pb": self._to_float(record.get("pb")) or 0.0,
        }

    def _load_universe(self) -> list[dict[str, Any]]:
        def load_file(file_path: Path) -> list[dict[str, Any]]:
            if not file_path.exists():
                return []
            try:
                data = json.loads(file_path.read_text())
                if not isinstance(data, list):
                    return []
                return [self._normalize_record(item) for item in data if isinstance(item, dict)]
            except Exception:
                return []

        bse_records = load_file(self.BSE_UNIVERSE_FILE)
        if not bse_records:
            bse_records = load_file(self.BSE_UNIVERSE_FALLBACK_FILE)
        cached_records = load_file(self.DATA_FILE)

        if bse_records:
            merged: dict[str, dict[str, Any]] = {
                item["symbol"].upper(): item for item in bse_records
            }

            for item in cached_records:
                symbol = item["symbol"].upper()
                if symbol not in merged:
                    merged[symbol] = item
                    continue

                merged_item = merged[symbol]
                for field in (
                    "name",
                    "sector",
                    "industry",
                    "price",
                    "change",
                    "volume",
                    "pe",
                    "market_cap_cr",
                    "revenue_growth",
                    "dividend_yield",
                    "pb",
                ):
                    value = item.get(field)
                    if value in (None, "", 0, 0.0, "Unknown"):
                        continue
                    if field in {"name", "sector", "industry"}:
                        if merged_item.get(field) in (None, "", "Unknown"):
                            merged_item[field] = value
                        continue
                    if merged_item.get(field) in (None, "", 0, 0.0):
                        merged_item[field] = value

            return sorted(merged.values(), key=lambda item: item.get("symbol", ""))

        if cached_records:
            return sorted(cached_records, key=lambda item: item.get("symbol", ""))

        from data.screener_dataset import COMPANIES_DATASET

        return [self._normalize_record(item) for item in COMPANIES_DATASET]

    def _score_item(self, item: dict[str, Any], query: str) -> int:
        query = query.strip().lower()
        if not query:
            return 0

        symbol = item["symbol"].lower()
        name = item["name"].lower()
        sector = item["sector"].lower()
        industry = item["industry"].lower()

        score = 0
        if symbol == query:
            score += 120
        if name == query:
            score += 110
        if query in symbol:
            score += 80
        if query in name:
            score += 60
        if query in sector or query in industry:
            score += 30
        if any(token in query for token in symbol.split(".")):
            score += 10

        market_cap = item.get("market_cap_cr") or 0
        volume = item.get("volume") or 0
        score += min(int(market_cap / 1000), 20)
        score += min(int(volume / 1000000), 10)
        return score

    @staticmethod
    def _contains_phrase(haystack: str, needle: str) -> bool:
        needle = needle.strip().lower()
        haystack = haystack.lower()
        if not needle:
            return False
        if " " in needle:
            return needle in haystack
        if len(needle) <= 3:
            return bool(re.search(rf"\b{re.escape(needle)}\b", haystack))
        return needle in haystack

    def _parse_query_rules(self, query: str) -> dict[str, Any]:
        rules: dict[str, Any] = {}
        lowered = query.lower()

        sectors: set[str] = set()
        for canonical, keywords in self.SECTOR_SYNONYMS.items():
            if any(self._contains_phrase(lowered, keyword) for keyword in keywords):
                sectors.add(canonical)
        if sectors:
            rules["sectors"] = sorted(sectors)

        patterns = {
            "pe_under": [
                r"(?:p/e|pe|price to earnings)\s*(?:ratio\s*)?(?:under|below|less than|<)\s*(\d+(?:\.\d+)?)",
                r"under\s*(\d+(?:\.\d+)?)\s*(?:p/e|pe|price to earnings)",
            ],
            "pe_over": [
                r"(?:p/e|pe|price to earnings)\s*(?:ratio\s*)?(?:over|above|greater than|more than|>)\s*(\d+(?:\.\d+)?)",
            ],
            "price_under": [
                r"(?:price|close|last price)\s*(?:under|below|less than|<)\s*(\d+(?:\.\d+)?)",
            ],
            "price_over": [
                r"(?:price|close|last price)\s*(?:over|above|greater than|more than|>)\s*(\d+(?:\.\d+)?)",
            ],
            "market_cap_under": [
                r"(?:market cap|mcap|market capitalization)\s*(?:under|below|less than|<)\s*(\d+(?:\.\d+)?)",
            ],
            "market_cap_over": [
                r"(?:market cap|mcap|market capitalization)\s*(?:over|above|greater than|more than|>)\s*(\d+(?:\.\d+)?)",
            ],
            "revenue_growth_over": [
                r"(?:revenue growth|sales growth)\s*(?:over|above|greater than|more than|>)\s*(\d+(?:\.\d+)?)",
            ],
            "dividend_yield_over": [
                r"(?:dividend yield)\s*(?:over|above|greater than|more than|>)\s*(\d+(?:\.\d+)?)",
            ],
            "volume_over": [
                r"(?:volume|traded volume)\s*(?:over|above|greater than|more than|>)\s*(\d+(?:\.\d+)?)",
            ],
            "change_over": [
                r"(?:change|chg|percent change)\s*(?:over|above|greater than|more than|>)\s*(\-?\d+(?:\.\d+)?)",
            ],
        }

        for field, field_patterns in patterns.items():
            for pattern in field_patterns:
                match = re.search(pattern, lowered)
                if match:
                    rules[field] = float(match.group(1))
                    break

        return rules

    def _matches_text_filter(self, item: dict[str, Any], sectors: list[str]) -> bool:
        if not sectors:
            return True

        haystack = f"{item['sector']} {item['industry']}".lower()
        return any(
            self._contains_phrase(haystack, keyword)
            for sector in sectors
            for keyword in self.SECTOR_SYNONYMS.get(sector, {sector.lower()})
        )

    def _apply_numeric_operator(self, item: dict[str, Any], field: str, operator: str, value: float) -> bool:
        current = item.get(field)
        if current is None:
            return False

        if "<" in operator:
            return current < value
        if ">" in operator:
            return current > value
        if "=" in operator:
            return current == value
        return True

    def _apply_rule_filters(self, items: list[dict[str, Any]], filters: list[dict[str, Any]]) -> list[dict[str, Any]]:
        filtered = items
        for filter_item in filters:
            field_name = str(filter_item.get("field", "")).strip().upper()
            operator = str(filter_item.get("operator", "")).strip()
            value = self._to_float(filter_item.get("value"))
            if not field_name or value is None:
                continue

            canonical_field = self.FIELD_ALIASES.get(field_name)
            if not canonical_field:
                continue

            filtered = [item for item in filtered if self._apply_numeric_operator(item, canonical_field, operator, value)]

        return filtered

    def _apply_query_filters(self, items: list[dict[str, Any]], query: str) -> list[dict[str, Any]]:
        if not query.strip():
            return items

        rules = self._parse_query_rules(query)
        filtered = items

        if rules.get("sectors"):
            filtered = [item for item in filtered if self._matches_text_filter(item, rules["sectors"])]

        for field, comparator in (
            ("pe", "pe_under"),
            ("pe", "pe_over"),
            ("price", "price_under"),
            ("price", "price_over"),
            ("market_cap_cr", "market_cap_under"),
            ("market_cap_cr", "market_cap_over"),
            ("revenue_growth", "revenue_growth_over"),
            ("dividend_yield", "dividend_yield_over"),
            ("volume", "volume_over"),
            ("change", "change_over"),
        ):
            if comparator not in rules:
                continue
            value = float(rules[comparator])
            if comparator.endswith("_under"):
                filtered = [item for item in filtered if (item.get(field) or 0) < value]
            elif comparator.endswith("_over"):
                filtered = [item for item in filtered if (item.get(field) or 0) > value]

        return filtered

    def _enrich_live_market_data(self, items: list[dict[str, Any]], count: int = 25) -> int:
        # Live BSE dashboard enrichment is intentionally disabled here.
        # The scan uses the merged cache so the endpoint stays fast and
        # does not fan out into hundreds of upstream requests.
        return 0

    def scan(
        self,
        query: str = "",
        filters: list[dict[str, Any]] | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> dict[str, Any]:
        filters = filters or []
        results = [item.copy() for item in self._universe]
        safe_offset = max(0, offset)

        results = self._apply_query_filters(results, query)
        results = self._apply_rule_filters(results, filters)

        if query.strip():
            results.sort(key=lambda item: (self._score_item(item, query), item.get("market_cap_cr") or 0), reverse=True)
        else:
            results.sort(key=lambda item: (item.get("market_cap_cr") or 0, item.get("volume") or 0), reverse=True)

        total_matches = len(results)
        safe_limit = max(1, limit)
        limited_results = results[safe_offset:safe_offset + safe_limit]
        enriched_count = self._enrich_live_market_data(limited_results, count=min(len(limited_results), 25))
        source_primary = (
            "Full BSE universe cache"
            if self.BSE_UNIVERSE_FILE.exists() or self.BSE_UNIVERSE_FALLBACK_FILE.exists()
            else "Live market snapshot cache"
        )

        return {
            "available": True,
            "query": query,
            "filters_applied": len(filters) + (1 if query.strip() else 0),
            "universe_size": len(self._universe),
            "total_matches": total_matches,
            "offset": safe_offset,
            "limit": safe_limit,
            "returned_count": len(limited_results),
            "page": (safe_offset // safe_limit) + 1,
            "total_pages": max(1, (total_matches + safe_limit - 1) // safe_limit),
            "source": {
                "primary": source_primary,
                "snapshot": (
                    "backend/data/bse_universe_merged.json"
                    if self.BSE_UNIVERSE_FILE.exists()
                    else (
                        "backend/data/bse_universe.json"
                        if self.BSE_UNIVERSE_FALLBACK_FILE.exists()
                        else "backend/data/screener_data.json"
                    )
                ),
            },
            "live_enriched": enriched_count,
            "results": limited_results,
        }
