import re
from urllib.parse import urljoin

import json
import time
from services.stock_service import BASE_HEADERS, NSEStockFetcher, yf
from core.redis_client import RedisCache

IN_MEMORY_CACHE = {}



class CompanyDataService:
    BSE_API_BASE = "https://api.bseindia.com/BseIndiaAPI/api"

    def __init__(self):
        self.fetcher = NSEStockFetcher()
        self.redis_cache = RedisCache()

    @staticmethod
    def _format_number(value, digits=2):
        if value in (None, "", "NA", "N/A"):
            return None
        try:
            return round(float(str(value).replace(",", "")), digits)
        except (TypeError, ValueError):
            return None

    @staticmethod
    def _format_percent(value, digits=2):
        if value is None:
            return "N/A"
        return f"{float(value):.{digits}f}%"

    @staticmethod
    def _format_currency(value, digits=2):
        if value is None:
            return "N/A"
        return f"₹{float(value):,.{digits}f}"

    @staticmethod
    def _to_crore(value):
        if value is None:
            return None
        return float(value) / 1e7

    @staticmethod
    def _strip_to_number(value):
        if value in (None, "", "NA", "N/A", "null"):
            return None
        try:
            return float(str(value).replace(",", ""))
        except (TypeError, ValueError):
            return None

    @staticmethod
    def _extract_bse_code(match):
        # 1. Direct bse_code field (most reliable — set by BSE search)
        direct = str(match.get("bse_code") or "").strip()
        if direct and re.fullmatch(r"\d{5,6}", direct):
            return direct

        # 2. Regex extraction from ticker, symbol, symbol_info
        candidates = [
            str(match.get("ticker", "")),
            str(match.get("symbol", "")),
            str(match.get("symbol_info", "")),
        ]
        for candidate in candidates:
            # Match 5 or 6 digit BSE scrip codes
            digits = re.findall(r"\b\d{5,6}\b", candidate)
            if digits:
                return digits[0]
        return None

    @staticmethod
    def _normalize_period_label(label):
        if not label:
            return None
        compact = str(label).replace("-", " ").strip()
        return compact

    @staticmethod
    def _safe_first(items):
        return items[0] if items else {}

    @staticmethod
    def _remove_bse_domain(url):
        if not url:
            return None
        return urljoin("https://www.bseindia.com", url)

    def _get_bse_data(self, endpoint, params=None):
        headers = {
            "User-Agent": BASE_HEADERS["User-Agent"],
            "Accept": "application/json, text/plain, */*",
            "Referer": "https://www.bseindia.com/",
        }
        response = self.fetcher._make_request_with_retry(
            "GET",
            f"{self.BSE_API_BASE}{endpoint}",
            params=params or {},
            headers=headers,
            timeout=20,
            quiet=True,
        )
        return response.json()

    def _search_bse_company(self, query):
        results = self._get_bse_data("/GetQuoteAllSearchDatabeta/w", {"searchString": query})
        if not isinstance(results, list):
            return []

        normalized = []
        for item in results:
            scrip_code = str(item.get("strSricpCode") or "").strip()
            short_name = str(item.get("shortName") or "").strip()
            long_name = str(item.get("scripName") or "").strip()
            result_type = str(item.get("Type") or "")
            seo_url = str(item.get("SEOUrl") or "")
            if not scrip_code or "Equity" not in result_type or "/derivatives/" in seo_url:
                continue
            normalized.append(
                {
                    "symbol": short_name,
                    "ticker": f"{scrip_code}.BO",
                    "bse_code": scrip_code,
                    "symbol_info": long_name,
                    "exchange": "BSE",
                    "exchange_code": "BO",
                    "activeSeries": [],
                    "source": "bse_search",
                }
            )
        return normalized

    def resolve_company(self, query):
        query_str = str(query or "").strip()
        base_symbol = re.sub(r"\.(BO|NS|BSE)$", "", query_str, flags=re.IGNORECASE).upper()
        ticker_bo = f"{base_symbol}.BO"

        # ── 0. If the query IS a numeric scrip code, resolve it to canonical company name/symbol ──
        if re.fullmatch(r"\d{5,6}", base_symbol):
            code = base_symbol
            # Redirect old invalid Hatsun code
            if code == "502467":
                code = "531531"

            # Check if this code exists in our mapping values
            from bse_mapping import BSE_CODE_MAP
            found_ticker = None
            for k, v in BSE_CODE_MAP.items():
                if v == code:
                    found_ticker = k
                    break

            if found_ticker:
                # Re-resolve using the found ticker (e.g. HATSUN.BO)
                return self.resolve_company(found_ticker)

            # Otherwise, fetch details dynamically from BSE API
            try:
                url = f"{self.BSE_API_BASE}/ComHeadernew/w"
                headers = {
                    "User-Agent": "Mozilla/5.0",
                    "Accept": "application/json",
                    "Referer": "https://www.bseindia.com/",
                }
                r = requests.get(url, headers=headers, params={"quotetype": "", "scripcode": code, "seriesid": ""}, timeout=10)
                if r.status_code == 200:
                    data = r.json()
                    sec_id = data.get("SecurityId")
                    if sec_id:
                        # Find the full company name using getScripHeaderData
                        comp_url = f"{self.BSE_API_BASE}/getScripHeaderData/w"
                        cr = requests.get(comp_url, headers=headers, params={"Debtflag": "", "scripcode": code, "seriesid": ""}, timeout=10)
                        comp_name = None
                        if cr.status_code == 200:
                            comp_name = cr.json().get("Cmpname", {}).get("FullN")
                        
                        comp_name = comp_name or f"{sec_id} Ltd"
                        return {
                            "company_name": comp_name,
                            "display_symbol": sec_id,
                            "yfinance_ticker": f"{sec_id}.BO",
                            "bse_code": code,
                            "quote_url": f"https://www.bseindia.com/stock-share-price/x/{sec_id}/{code}/",
                        }
            except Exception:
                pass

            # Fallback if API lookup fails
            return {
                "company_name": query_str,
                "display_symbol": base_symbol,
                "yfinance_ticker": ticker_bo,
                "bse_code": code,
                "quote_url": f"https://www.bseindia.com/stock-share-price/x/{base_symbol}/{code}/",
            }

        # ── 1. Check pre-defined BSE_CODE_MAP mapping ──
        bse_code = None
        try:
            from bse_mapping import BSE_CODE_MAP
            if ticker_bo in BSE_CODE_MAP:
                bse_code = BSE_CODE_MAP[ticker_bo]
            elif base_symbol in BSE_CODE_MAP:
                bse_code = BSE_CODE_MAP[base_symbol]
            elif query_str in BSE_CODE_MAP:
                bse_code = BSE_CODE_MAP[query_str]
            else:
                query_lower = query_str.lower()
                for key, val in BSE_CODE_MAP.items():
                    if key.lower() == query_lower or base_symbol == re.sub(r"\.(BO|NS|BSE)$", "", key, flags=re.IGNORECASE).upper():
                        bse_code = val
                        ticker_bo = key
                        base_symbol = re.sub(r"\.(BO|NS|BSE)$", "", key, flags=re.IGNORECASE).upper()
                        break
        except Exception:
            pass

        if bse_code:
            company_name = query_str
            display_symbol = base_symbol
            yfinance_ticker = ticker_bo
            quote_url = f"https://www.bseindia.com/stock-share-price/{company_name.lower().replace(' ', '-')}/{display_symbol}/{bse_code}/"
            return {
                "company_name": company_name,
                "display_symbol": display_symbol,
                "yfinance_ticker": yfinance_ticker,
                "bse_code": bse_code,
                "quote_url": quote_url,
            }

        # ── 2. Dynamic lookup — gather matches from all sources ──
        matches = []
        try:
            matches = self.fetcher.search_company(query_str)
        except Exception:
            pass

        # Always also try BSE India's own live search API
        try:
            bse_live = self._search_bse_company(query_str)
            if bse_live:
                existing_codes = {self._extract_bse_code(m) for m in matches if self._extract_bse_code(m)}
                for item in bse_live:
                    code = item.get("bse_code", "")
                    if code and code not in existing_codes:
                        matches.append(item)
                        existing_codes.add(code)
        except Exception:
            pass

        # Also try with cleaned symbol (strip .BO/.NS)
        if not any(self._extract_bse_code(m) for m in matches):
            try:
                clean_query = re.sub(r"\.(BO|NS|BSE)$", "", query_str, flags=re.IGNORECASE)
                extra = self._search_bse_company(clean_query)
                if extra:
                    matches.extend(extra)
            except Exception:
                pass

        if not matches:
            raise ValueError(f"No listed company found for '{query_str}'.")

        # ── 3. Pick best match ──
        bse_candidates = [
            match
            for match in matches
            if match.get("exchange") == "BSE" and self._extract_bse_code(match)
        ]
        nse_candidates = [match for match in matches if match.get("exchange") == "NSE"]

        explicit_symbol_match = None
        m = re.match(r"^([A-Za-z0-9&]+)\.(BO|BSE)$", str(query_str or ""), flags=re.IGNORECASE)
        explicit_symbol = m.group(1) if m else None

        if explicit_symbol and bse_candidates:
            for cand in bse_candidates:
                if str(cand.get("symbol", "")).upper() == explicit_symbol.upper():
                    explicit_symbol_match = cand
                    break

        bse_match = (
            explicit_symbol_match
            or (
                self.fetcher.pick_best_match(query_str, bse_candidates, preferred_exchange="BSE")
                if bse_candidates
                else None
            )
        )
        nse_match = (
            self.fetcher.pick_best_match(query_str, nse_candidates, preferred_exchange="NSE")
            if nse_candidates
            else None
        )
        primary_match = bse_match or nse_match or matches[0]

        # ── 4. Extract BSE code — try every source ──
        bse_code = self._extract_bse_code(bse_match or primary_match)

        # Try from any BSE candidate
        if not bse_code and bse_candidates:
            for cand in bse_candidates:
                bse_code = self._extract_bse_code(cand)
                if bse_code:
                    break

        # Try from any match with a bse_code field
        if not bse_code:
            for m_item in matches:
                code = str(m_item.get("bse_code", "")).strip()
                if code and re.fullmatch(r"\d{5,6}", code):
                    bse_code = code
                    break

        # Last resort: search BSE with base_symbol
        if not bse_code:
            try:
                fallback_bse_matches = self._search_bse_company(base_symbol)
                if fallback_bse_matches:
                    for m_item in fallback_bse_matches:
                        if m_item.get("symbol", "").upper() == base_symbol:
                            bse_code = m_item.get("bse_code")
                            break
                    if not bse_code:
                        bse_code = fallback_bse_matches[0].get("bse_code")
            except Exception:
                pass

        company_name = primary_match.get("symbol_info") or query_str
        display_symbol = (
            (nse_match or primary_match).get("symbol")
            or (nse_match or primary_match).get("ticker")
            or query_str
        )
        yfinance_ticker = (
            (nse_match or bse_match or primary_match).get("ticker")
            or query_str
        )

        if "." not in str(yfinance_ticker) and display_symbol and not str(display_symbol).isdigit():
            yfinance_ticker = f"{display_symbol}.BO"

        quote_url = (
            f"https://www.bseindia.com/stock-share-price/{company_name.lower().replace(' ', '-')}/{display_symbol}/{bse_code}/"
            if bse_code
            else None
        )

        return {
            "company_name": company_name,
            "display_symbol": display_symbol,
            "yfinance_ticker": yfinance_ticker,
            "bse_code": bse_code,
            "quote_url": quote_url,
        }

    def _build_chart(self, history):
        if history is None or history.empty:
            return []

        data = []
        for index, row in history.tail(260).iterrows():
            data.append(
                {
                    "date": index.strftime("%Y-%m-%d"),
                    "label": index.strftime("%b %Y"),
                    "price": self._format_number(row.get("Close"), 2),
                    "volume": int(row.get("Volume", 0) or 0),
                }
            )
        return data

    def _build_statement_table(self, summary, heading):
        if not summary:
            return None

        first_metric = next(iter(summary.values()), {})
        periods = list(first_metric.keys())
        rows = []

        for key, value_map in summary.items():
            rows.append(
                {
                    "label": key,
                    "values": [
                        self._format_number(self._to_crore(value_map.get(period)), 2)
                        for period in periods
                    ],
                }
            )

        return {
            "heading": heading,
            "periods": periods,
            "rows": rows,
        }

    def _build_quarterly_results(self, quarterly_financials):
        if quarterly_financials is None or getattr(quarterly_financials, "empty", True):
            return None

        frame = quarterly_financials.copy()
        columns = list(frame.columns)
        columns.reverse()
        periods = [column.strftime("%b %Y") if hasattr(column, "strftime") else str(column) for column in columns]
        metric_candidates = {
            "Sales": ["Total Revenue", "Operating Revenue", "Revenue"],
            "Net Profit": ["Net Income", "Net Income Common Stockholders"],
            "EBITDA": ["EBITDA", "Normalized EBITDA"],
        }
        rows = []
        for label, aliases in metric_candidates.items():
            metric_name = next((alias for alias in aliases if alias in frame.index), None)
            if not metric_name:
                continue

            rows.append(
                {
                    "label": label,
                    "values": [
                        self._format_number(self._to_crore(frame.loc[metric_name].get(column)), 2)
                        for column in columns
                    ],
                }
            )

        if not rows:
            return None

        return {
            "heading": "Quarterly Results",
            "periods": periods,
            "rows": rows,
        }

    def _build_pros_cons(self, summary, company_info, extended):
        pros = []
        cons = []

        roe = self._strip_to_number(company_info.get("ROE"))
        pe = self._strip_to_number(company_info.get("PE"))
        pb = self._strip_to_number(company_info.get("PB"))
        opm = self._strip_to_number(company_info.get("OPM"))
        npm = self._strip_to_number(company_info.get("NPM"))
        year_change = extended.get("year_change")
        revenue_growth = extended.get("revenue_growth")

        if roe is not None and roe >= 20:
            pros.append(f"Return on equity is strong at {self._format_percent(roe, 1)}.")
        if opm is not None and opm >= 20:
            pros.append(f"Operating margin remains healthy at {self._format_percent(opm, 1)}.")
        if npm is not None and npm >= 15:
            pros.append(f"Net profit margin stands at {self._format_percent(npm, 1)}.")
        if revenue_growth is not None and revenue_growth > 0:
            pros.append(f"Supplemental revenue growth remains positive at {self._format_percent(revenue_growth * 100, 1)}.")

        if pb is not None and pb >= 5:
            cons.append(f"Stock is trading at {pb:.2f} times book value.")
        if pe is not None and pe >= 30:
            cons.append(f"Valuation is rich with a P/E of {pe:.2f}.")
        if year_change is not None and year_change < 0:
            cons.append(f"Price trend over the last year is negative at {self._format_percent(year_change * 100, 1)}.")
        if revenue_growth is not None and revenue_growth < 0.05:
            cons.append("Revenue growth is modest relative to the current valuation.")

        return {
            "pros": pros[:4],
            "cons": cons[:4],
        }

    def _build_ratios(self, company_info, stock_trading, extended):
        market_cap = self._strip_to_number(stock_trading.get("MktCapFull"))
        return {
            "heading": "Ratios",
            "cards": [
                {
                    "title": "Valuation",
                    "values": [
                        {"label": "P/E", "value": company_info.get("PE") or "N/A"},
                        {"label": "P/B", "value": company_info.get("PB") or "N/A"},
                        {"label": "EPS", "value": company_info.get("EPS") or "N/A"},
                        {"label": "Market Cap", "value": f"₹{market_cap:,.2f} Cr" if market_cap is not None else "N/A"},
                    ],
                },
                {
                    "title": "Profitability",
                    "values": [
                        {"label": "OPM", "value": f"{company_info.get('OPM')}%" if company_info.get("OPM") else "N/A"},
                        {"label": "NPM", "value": f"{company_info.get('NPM')}%" if company_info.get("NPM") else "N/A"},
                        {"label": "ROE", "value": f"{company_info.get('ROE')}%" if company_info.get("ROE") else "N/A"},
                        {"label": "Dividend Yield", "value": self._format_percent((extended.get("dividend_yield") or 0) * 100, 2) if extended.get("dividend_yield") is not None else "N/A"},
                    ],
                },
            ],
        }

    def _build_shareholding(self, shareholding_decl, shareholding_summary):
        summary_rows = []
        for row in (shareholding_summary.get("Table1") or []):
            percent = self._strip_to_number(row.get("Fld_TotalPercentageOf_A_B_C2"))
            if percent is None:
                continue
            summary_rows.append(
                {
                    "label": row.get("Fld_ShortName") or row.get("Fld_ShortCatg") or "Category",
                    "value": f"{percent:.2f}%",
                    "holders": row.get("Fld_NoOfShareHolders"),
                    "shares": row.get("Fld_TotalNoOfShares"),
                }
            )

        notes_row = self._safe_first(shareholding_summary.get("Table3") or [])

        return {
            "heading": "Shareholding Pattern",
            "quarter": self._safe_first(shareholding_decl or []).get("qtr_name"),
            "owners": summary_rows,
            "notes": notes_row.get("fld_notes") if isinstance(notes_row, dict) else None,
        }

    def _build_documents(self, annual_reports, integrated_finance, results_summary, quote_url):
        annual_entries = []
        seen_urls = set()

        for row in (annual_reports.get("Table") or []):
            url = row.get("PDFDownload")
            if not url or url in seen_urls:
                continue
                
            seen_urls.add(url)
            annual_entries.append(
                {
                    "title": f"Annual Report FY {row.get('Year')}",
                    "subtitle": row.get("status") or "Annual report filing",
                    "meta": row.get("Fld_AuthoriseDate"),
                    "type": "Annual Report",
                    "url": url,
                }
            )
            # Only keep the most recent available annual report
            break

        integrated_entries = []
        for row in (integrated_finance.get("Table") or [])[:6]:
            url = self._remove_bse_domain(row.get("xbrlurl"))
            if not url or url in seen_urls:
                continue
            seen_urls.add(url)
            integrated_entries.append(
                {
                    "title": row.get("Quarter_Name") or f"Integrated Filing {row.get('Yr')}",
                    "subtitle": row.get("status") or "Integrated finance filing",
                    "meta": row.get("filing_date_time"),
                    "type": "Integrated Filing",
                    "url": url,
                }
            )

        result_entries = []
        for row in (results_summary.get("Table1") or [])[:6]:
            url = row.get("WebURL")
            if not url or url in seen_urls:
                continue
            seen_urls.add(url)
            result_entries.append(
                {
                    "title": row.get("Fldnewqtr") or row.get("Fy") or "Financial Result",
                    "subtitle": row.get("Fld_Quarter") or "Quarterly result filing",
                    "meta": row.get("enddate"),
                    "type": "Results",
                    "url": url,
                }
            )

        return {
            "heading": "Documents",
            "annual_reports": annual_entries,
            "integrated_filings": integrated_entries,
            "results_links": result_entries,
            "quote_url": quote_url,
        }

    def _build_valuation(self, info):
        try:
            fcf = info.get("freeCashflow")
            total_debt = info.get("totalDebt")
            total_cash = info.get("totalCash")
            shares = info.get("sharesOutstanding")
            beta = info.get("beta") or 1.0

            if fcf is None or shares is None or fcf <= 0:
                return None

            risk_free_rate = 7.0
            market_risk_premium = 6.0
            cost_of_equity = risk_free_rate + (beta * market_risk_premium)
            cost_of_debt = 8.0
            tax_rate = 25.0
            
            weight_debt = 0.3 if total_debt else 0.0
            weight_equity = 1.0 - weight_debt
            wacc = (weight_equity * cost_of_equity) + (weight_debt * cost_of_debt * (1 - (tax_rate / 100)))
            
            return {
                "fcf": fcf,
                "total_debt": total_debt or 0,
                "total_cash": total_cash or 0,
                "shares_outstanding": shares,
                "beta": beta,
                "default_wacc": round(wacc, 2),
                "default_growth_rate": 12.0,
                "default_terminal_growth": 4.0,
            }
        except Exception:
            return None

    def _build_peer_comparison(self, peers):
        rows = []
        for row in sorted(peers.get("Table") or [], key=lambda item: item.get("revenue") or 0, reverse=True)[:8]:
            rows.append(
                {
                    "name": row.get("short_name"),
                    "bse_code": row.get("scrip_cd"),
                    "industry": row.get("industry_name"),
                    "quarter": row.get("Qtr"),
                    "revenue_cr": self._format_number(row.get("revenue"), 2),
                }
            )

        return {
            "heading": "Peer Comparison",
            "rows": rows,
        }

    def _build_summary(self, resolved, bse_payload, info, extended):
        header = bse_payload["header"]
        company = bse_payload["company"]
        stock_trading = bse_payload["stock_trading"]
        high_low = bse_payload["high_low"]
        corp_info = bse_payload["corp_info"]

        company_contact = self._safe_first(corp_info.get("Table1") or [])
        website = company_contact.get("sURL") or info.get("website")
        if website and not str(website).startswith("http"):
            website = f"https://{website}"

        last_price = self._strip_to_number(header.get("CurrRate", {}).get("LTP"))
        prev_close = self._strip_to_number(header.get("Header", {}).get("PrevClose"))
        price_change = self._strip_to_number(header.get("CurrRate", {}).get("Chg"))
        percent_change = self._strip_to_number(header.get("CurrRate", {}).get("PcChg"))
        market_cap = self._strip_to_number(stock_trading.get("MktCapFull"))
        pe = self._strip_to_number(company.get("PE"))
        pb = self._strip_to_number(company.get("PB"))
        computed_book_value = last_price / pb if last_price is not None and pb not in (None, 0) else None
        fifty_two_high = self._strip_to_number(high_low.get("Fifty2WkHigh_adj"))
        fifty_two_low = self._strip_to_number(high_low.get("Fifty2WkLow_adj"))

        return {
            "company_name": header.get("Cmpname", {}).get("FullN") or resolved["company_name"],
            "display_symbol": company.get("SecurityId") or resolved["display_symbol"],
            "bse_code": resolved["bse_code"],
            "quote_url": resolved["quote_url"],
            "website": website,
            "sector": company.get("Sector") or company.get("IndustryNew"),
            "industry": company.get("Industry") or company.get("IGroup"),
            "price": self._format_number(last_price, 2),
            "previous_close": self._format_number(prev_close, 2),
            "change": self._format_number(price_change, 2),
            "percent_change": self._format_number(percent_change, 2),
            "market_cap_cr": self._format_number(market_cap, 2),
            "market_cap_display": f"₹{market_cap:,.2f} Cr" if market_cap is not None else "N/A",
            "current_price_display": self._format_currency(last_price, 2),
            "high_low_display": (
                f"{self._format_currency(fifty_two_high, 2)} / {self._format_currency(fifty_two_low, 2)}"
                if fifty_two_high is not None and fifty_two_low is not None
                else "N/A"
            ),
            "stock_pe": company.get("PE"),
            "book_value": self._format_number(computed_book_value or extended.get("book_value"), 2),
            "dividend_yield": self._format_number((extended.get("dividend_yield") or 0) * 100, 2) if extended.get("dividend_yield") is not None else None,
            "roce": self._format_number((extended.get("operating_margin") or 0) * 100, 2) if extended.get("operating_margin") is not None else None,
            "roe": self._format_number(company.get("ROE") or extended.get("profit_margin"), 2),
            "face_value": self._format_number(company.get("FaceVal"), 2),
            "about": info.get("longBusinessSummary") or "",
            "isin": company.get("ISIN"),
            "industry_group": company.get("IGroup"),
            "listing_date": self._safe_first(corp_info.get("Table3") or []).get("lISTING_DATE"),
        }

    def _fetch_bse_payload(self, bse_code):
        header_params = {"Debtflag": "", "scripcode": bse_code, "seriesid": ""}
        company_params = {"quotetype": "", "scripcode": bse_code, "seriesid": ""}
        stock_trading_params = {"flag": "", "quotetype": "EQ", "scripcode": bse_code}
        high_low_params = {"Type": "EQ", "flag": "C", "scripcode": bse_code}
        default_params = {"scripcode": bse_code}
        shareholding_params = {"scripcode": bse_code, "qtrid": ""}

        return {
            "header": self._get_bse_data("/getScripHeaderData/w", header_params),
            "company": self._get_bse_data("/ComHeadernew/w", company_params),
            "stock_trading": self._get_bse_data("/StockTrading/w", stock_trading_params),
            "high_low": self._get_bse_data("/HighLow/w", high_low_params),
            "price_band": self._get_bse_data("/PriceBand/w", default_params),
            "annual_reports": self._get_bse_data("/AnnualReport_New/w", default_params),
            "results_summary": self._get_bse_data("/CorprateResultbeta/w", default_params),
            "shareholding_decl": self._get_bse_data("/shpDecleraction/w", shareholding_params),
            "shareholding_summary": self._get_bse_data("/CorporatesSHPSecuritybeta/w", shareholding_params),
            "shareholding_archive": self._get_bse_data("/SHPQNewFormat/w", default_params),
            "corp_info": self._get_bse_data("/CorpInfoNew/w", default_params),
            "compare_peer": self._get_bse_data("/ComparePeer/w", {"scripcode": bse_code, "scripcomare": ""}),
            "integrated_finance": self._get_bse_data("/Integratedfinancedata/w", default_params),
        }

    def get_company_dashboard(self, query, force_refresh=False):
        resolved = self.resolve_company(query)
        
        cache_key = f"dashboard:{resolved.get('bse_code', query)}"
        if not force_refresh:
            try:
                cached_data = self.redis_cache.client.get(cache_key)
                if cached_data:
                    try:
                        return json.loads(cached_data)
                    except json.JSONDecodeError:
                        pass
            except Exception as e:
                print(f"Redis Cache Error (GET): {e}")
                # Fallback to in-memory cache
                if cache_key in IN_MEMORY_CACHE:
                    cache_entry = IN_MEMORY_CACHE[cache_key]
                    if time.time() - cache_entry['timestamp'] < 14400:
                        return cache_entry['data']

        # If resolve_company didn't find a BSE code, try one more direct BSE search
        if not resolved.get("bse_code"):
            try:
                # Try searching BSE by the resolved company name
                company_name = resolved.get("company_name") or query
                bse_results = self._search_bse_company(company_name)
                if not bse_results:
                    # Also try with the display symbol
                    bse_results = self._search_bse_company(resolved.get("display_symbol") or query)
                if bse_results:
                    resolved["bse_code"] = bse_results[0].get("bse_code")
                    if not resolved.get("yfinance_ticker") or "." not in str(resolved.get("yfinance_ticker", "")):
                        resolved["yfinance_ticker"] = bse_results[0].get("ticker")
            except Exception:
                pass

        if not resolved.get("bse_code"):
            raise ValueError(
                f"Could not find BSE scrip code for '{query}'. "
                f"Please try searching with the exact BSE symbol (e.g., RELIANCE.BO) or scrip code (e.g., 500325)."
            )

        info = {}
        extended = {}
        history = None
        quarterly_financials = None

        if yf is not None and resolved.get("yfinance_ticker"):
            try:
                yfinance_ticker = str(resolved["yfinance_ticker"])
                ticker_obj = yf.Ticker(yfinance_ticker)
                info = self.fetcher.safe_yahoo_info(ticker_obj)
                extended = self.fetcher.get_extended_fundamentals(
                    yfinance_ticker,
                    include_statements=True,
                ) or {}
                history = ticker_obj.history(period="1y")
                quarterly_financials = self.fetcher.safe_yahoo_attr(
                    ticker_obj,
                    "quarterly_financials",
                    None,
                )
            except Exception:
                info = {}
                extended = {}
                history = None
                quarterly_financials = None

        bse_payload = self._fetch_bse_payload(resolved["bse_code"])

        summary = self._build_summary(resolved, bse_payload, info, extended)

        dashboard_data = {
            "available": True,
            "source": {
                "primary": "Live BSE India company endpoints",
                "supplemental": "Statement history and computed ratios from supplemental market datasets",
            },
            "summary": summary,
            "chart": self._build_chart(history),
            "pros_cons": self._build_pros_cons(summary, bse_payload["company"], extended),
            "quarterly_results": self._build_quarterly_results(quarterly_financials),
            "profit_loss": self._build_statement_table(extended.get("annual_income_summary"), "Profit & Loss"),
            "balance_sheet": self._build_statement_table(extended.get("balance_sheet_summary"), "Balance Sheet"),
            "cash_flows": self._build_statement_table(extended.get("cashflow_summary"), "Cash Flows"),
            "ratios": self._build_ratios(bse_payload["company"], bse_payload["stock_trading"], extended),
            "shareholding": self._build_shareholding(
                bse_payload["shareholding_decl"],
                bse_payload["shareholding_summary"],
            ),
            "valuation": self._build_valuation(info),
            "peer_comparison": self._build_peer_comparison(bse_payload["compare_peer"]),
            "documents": self._build_documents(
                bse_payload["annual_reports"],
                bse_payload["integrated_finance"],
                bse_payload["results_summary"],
                resolved.get("quote_url"),
            ),
        }

        # Cache the payload for 4 hours (14400 seconds)
        try:
            self.redis_cache.client.setex(cache_key, 14400, json.dumps(dashboard_data))
        except Exception as e:
            print(f"Redis Cache Error: {e}")
            # Fallback to in-memory cache
            IN_MEMORY_CACHE[cache_key] = {
                'timestamp': time.time(),
                'data': dashboard_data
            }

        return dashboard_data
