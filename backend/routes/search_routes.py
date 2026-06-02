from flask import Blueprint, jsonify, request

from services.company_data_service import CompanyDataService
from services.screener_service import ScreenerService
from services.stock_service import NSEStockFetcher


search_bp = Blueprint("search", __name__)
fetcher = NSEStockFetcher()
company_data_service = CompanyDataService()
try:
    from services.ai_parser import MagicFilterParser

    ai_parser = MagicFilterParser()
except Exception:
    ai_parser = None


def _get_screener_service() -> ScreenerService:
    return ScreenerService()


FIELD_MAP = {
    "close": "Close",
    "volume": "Volume",
    "market_cap_cr": "Market Cap",
    "pe": "P/E",
    "change": "Change",
    "dividend_yield": "Dividend Yield",
    "revenue_growth": "Revenue Growth",
}

OP_MAP = {
    ">": "> (Greater than)",
    ">=": "> (Greater than)",
    "<": "< (Less than)",
    "<=": "< (Less than)",
    "=": "= (Equals)",
}


def _build_frontend_filters_from_ai(parsed):
    frontend_filters = []

    for cond in parsed.conditions:
        mapped_field = FIELD_MAP.get(cond.field)
        if not mapped_field:
            continue

        frontend_filters.append({
            "field": mapped_field,
            "operator": OP_MAP.get(cond.operator, "> (Greater than)"),
            "value": str(cond.value) if cond.value is not None else "",
        })

    return frontend_filters


def _build_frontend_filters_from_rules(query: str):
    rules = _get_screener_service()._parse_query_rules(query)
    fallback_filters = []

    numeric_rule_map = {
        "pe_under": ("P/E", "< (Less than)"),
        "pe_over": ("P/E", "> (Greater than)"),
        "price_under": ("Close", "< (Less than)"),
        "price_over": ("Close", "> (Greater than)"),
        "market_cap_under": ("Market Cap", "< (Less than)"),
        "market_cap_over": ("Market Cap", "> (Greater than)"),
        "revenue_growth_over": ("Revenue Growth", "> (Greater than)"),
        "dividend_yield_over": ("Dividend Yield", "> (Greater than)"),
        "volume_over": ("Volume", "> (Greater than)"),
        "change_over": ("Change", "> (Greater than)"),
    }

    for rule_key, (field, operator) in numeric_rule_map.items():
        value = rules.get(rule_key)
        if value is None:
            continue
        fallback_filters.append({
            "field": field,
            "operator": operator,
            "value": str(value),
        })

    return fallback_filters


@search_bp.route("/search", methods=["GET"])
def search_companies():
    try:
        query = request.args.get("q", "").strip()
        exchange = request.args.get("exchange", "AUTO").upper()

        if not query:
            return jsonify({"error": "Query required"}), 400

        exchange_filter = None if exchange == "AUTO" else exchange

        # 1. Try Yahoo Finance search (fast, good for popular companies)
        matches = fetcher.search_company(query, exchange_filter)

        # 2. If Yahoo returned nothing, the BSE live fallback inside
        #    search_company already ran. But if we got results, also
        #    supplement with BSE live search to ensure maximum coverage
        #    of all 5,900+ listed companies.
        if len(matches) < 5:
            try:
                bse_live = company_data_service._search_bse_company(query)
                # Merge without duplicates (by scrip code)
                existing_codes = {
                    m.get("bse_code") or m.get("ticker", "").split(".")[0]
                    for m in matches
                }
                for item in bse_live:
                    code = item.get("bse_code", "")
                    if code and code not in existing_codes:
                        matches.append(item)
                        existing_codes.add(code)
            except Exception:
                pass

        return jsonify(
            {
                "suggestions": [
                    {
                        "symbol": match.get("ticker") or match.get("symbol", ""),
                        "info": match.get("symbol_info") or match.get("symbol", ""),
                        "exchange": match.get("exchange", "BSE"),
                        "display": f"{match.get('symbol', '')} ({match.get('exchange', 'BSE')}) - {match.get('symbol_info', '')}",
                    }
                    for match in matches[:15]
                ]
            }
        )
    except Exception as error:
        return jsonify({"error": str(error)}), 500


@search_bp.route("/stock-data", methods=["GET"])
def get_stock_data():
    try:
        symbol = request.args.get("symbol", "").strip()
        force_refresh = request.args.get("force_refresh", "false").lower() == "true"
        if not symbol:
            return jsonify({"error": "Symbol required"}), 400

        return jsonify(company_data_service.get_company_dashboard(symbol, force_refresh=force_refresh))
    except Exception as error:
        return jsonify({"error": str(error)}), 500


@search_bp.route("/screener/scan", methods=["POST"])
def screener_scan():
    try:
        data = request.get_json() or {}
        query = data.get("query", "").strip()
        filters = data.get("filters", [])
        offset = data.get("offset", 0)

        limit = data.get("limit", 50)
        try:
            limit = max(1, min(int(limit), 500))
        except (TypeError, ValueError):
            limit = 50

        try:
            offset = max(0, int(offset))
        except (TypeError, ValueError):
            offset = 0

        return jsonify(
            _get_screener_service().scan(
                query=query,
                filters=filters,
                limit=limit,
                offset=offset,
            )
        )
    except Exception as error:
        return jsonify({"error": str(error)}), 500

@search_bp.route("/screener/parse-query", methods=["POST"])
def parse_screener_query():
    try:
        data = request.get_json() or {}
        query = data.get("query", "").strip()
        if not query:
            return jsonify({"filters": []})

        if ai_parser:
            try:
                parsed = ai_parser.parse_query(query)
                frontend_filters = _build_frontend_filters_from_ai(parsed)
                if frontend_filters:
                    return jsonify({"filters": frontend_filters, "source": "ai"})
            except Exception:
                pass

        return jsonify({
            "filters": _build_frontend_filters_from_rules(query),
            "source": "fallback",
        })
    except Exception as error:
        return jsonify({"error": str(error)}), 500
