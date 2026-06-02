import yfinance as yf
import json
import time
from pathlib import Path
import os
import concurrent.futures

DATA_FILE = Path(__file__).parent.parent / "data" / "screener_data.json"

def fetch_data(ticker):
    try:
        t = yf.Ticker(ticker)
        info = t.info
        
        if not info or ('regularMarketPrice' not in info and 'currentPrice' not in info):
            return None
            
        return {
            "symbol": ticker.replace(".NS", "").replace(".BO", ""),
            "name": info.get("longName") or info.get("shortName") or ticker,
            "sector": info.get("sector") or "Unknown",
            "industry": info.get("industry") or "Unknown",
            "price": info.get("currentPrice") or info.get("regularMarketPrice") or 0.0,
            "change": info.get("regularMarketChangePercent") or 0.0,
            "volume": info.get("volume") or 0,
            "pe": info.get("trailingPE") or info.get("forwardPE") or 0.0,
            "market_cap_cr": (info.get("marketCap") or 0) / 10000000,
            "revenue_growth": (info.get("revenueGrowth") or 0.0) * 100,
            "dividend_yield": (info.get("dividendYield") or 0.0) * 100,
            "pb": info.get("priceToBook") or 0.0,
        }
    except Exception:
        return None

def main():
    print("Fetching list of all active Indian equities...")
    try:
        from nselib import capital_market
        data = capital_market.equity_list()
        tickers = [f"{sym}.NS" for sym in data['SYMBOL'].tolist()]
        print(f"Found {len(tickers)} companies!")
    except ImportError:
        print("nselib not installed. Please pip install nselib")
        return

    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    
    results = []
    
    print(f"Starting massive sync for {len(tickers)} companies... (This may take several minutes)")
    
    # Use aggressive thread pool for 2300+ companies
    with concurrent.futures.ThreadPoolExecutor(max_workers=50) as executor:
        futures = {executor.submit(fetch_data, t): t for t in tickers}
        completed = 0
        for future in concurrent.futures.as_completed(futures):
            completed += 1
            data = future.result()
            if data:
                results.append(data)
            if completed % 100 == 0:
                print(f"Progress: {completed}/{len(tickers)} | Successfully fetched: {len(results)}")
                
            # Periodically save to avoid losing data if rate limited
            if completed % 500 == 0:
                with open(DATA_FILE, "w") as f:
                    json.dump(results, f, indent=4)
            
    # Final save
    with open(DATA_FILE, "w") as f:
        json.dump(results, f, indent=4)
        
    print(f"Sync complete! Saved {len(results)} active companies to local database!")

if __name__ == "__main__":
    main()
