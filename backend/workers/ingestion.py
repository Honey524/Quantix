import logging
from datetime import datetime
from services.upstox_client import UpstoxClient
from models.orm import HistoricalPrice, Stock
from core.database import SessionLocal

logger = logging.getLogger(__name__)

def fetch_and_store_historical_data(instrument_key: str, symbol: str, stock_id: str, interval: str, to_date: str, from_date: str = None):
    """
    Fetch historical data from Upstox and store in TimescaleDB.
    """
    client = UpstoxClient()
    candles = client.get_historical_candles(instrument_key, interval, to_date, from_date)
    
    if not candles:
        logger.warning(f"No candles found for {symbol}")
        return

    db = SessionLocal()
    try:
        # Upstox returns candles as list of lists:
        # [timestamp, open, high, low, close, volume, open_interest]
        for candle in candles:
            # Parse timestamp (e.g., '2024-01-01T09:15:00+05:30')
            ts = datetime.fromisoformat(candle[0])
            
            # Create HistoricalPrice record
            price_record = HistoricalPrice(
                stock_id=stock_id,
                time=ts,
                interval=interval,
                open=float(candle[1]),
                high=float(candle[2]),
                low=float(candle[3]),
                close=float(candle[4]),
                volume=int(candle[5])
            )
            # Use merge to handle conflicts if already exists
            db.merge(price_record)
            
        db.commit()
        logger.info(f"Successfully backfilled {len(candles)} {interval} candles for {symbol}")
    except Exception as e:
        db.rollback()
        logger.error(f"Error storing candles for {symbol}: {e}")
    finally:
        db.close()

def backfill_all_stocks(interval: str = "1day", days_back: int = 365):
    """
    Worker task to backfill historical data for all active stocks.
    This would typically run in a Celery queue with rate-limiting.
    """
    db = SessionLocal()
    try:
        stocks = db.query(Stock).filter(Stock.is_active == True).all()
        to_date = datetime.now().strftime('%Y-%m-%d')
        
        # In a real Celery setup, we would dispatch these as individual tasks
        # e.g., fetch_and_store_historical_data.delay(...)
        for stock in stocks:
            if stock.instrument_key:
                fetch_and_store_historical_data(
                    stock.instrument_key,
                    stock.symbol,
                    str(stock.id),
                    interval,
                    to_date
                )
    finally:
        db.close()
