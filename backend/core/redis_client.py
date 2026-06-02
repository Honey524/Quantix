import os
import redis
import json
from typing import Any, Optional
from dotenv import load_dotenv

load_dotenv()

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

# Connection Pool for high performance
redis_pool = redis.ConnectionPool.from_url(REDIS_URL, decode_responses=True)

def get_redis_client() -> redis.Redis:
    return redis.Redis(connection_pool=redis_pool)

class RedisCache:
    """Helper class for Redis operations related to screener and market data."""
    def __init__(self):
        self.client = get_redis_client()

    def set_live_price(self, symbol: str, price: float, volume: int = 0):
        """Store live price and volume in a Redis Hash."""
        key = f"live_price:{symbol}"
        self.client.hset(key, mapping={"price": price, "volume": volume})
    
    def get_live_price(self, symbol: str) -> Optional[dict]:
        """Get live price data for a symbol."""
        key = f"live_price:{symbol}"
        data = self.client.hgetall(key)
        if not data:
            return None
        return {
            "price": float(data.get("price", 0)),
            "volume": int(data.get("volume", 0))
        }

    def mget_live_prices(self, symbols: list[str]) -> dict[str, dict]:
        """Fetch live prices for multiple symbols in a pipeline."""
        pipeline = self.client.pipeline()
        for symbol in symbols:
            pipeline.hgetall(f"live_price:{symbol}")
        
        results = pipeline.execute()
        return {
            symbol: {
                "price": float(res.get("price", 0)) if res else 0.0,
                "volume": int(res.get("volume", 0)) if res else 0
            }
            for symbol, res in zip(symbols, results) if res
        }

    def publish_market_data(self, channel: str, data: dict[str, Any]):
        """Publish market data via Redis Pub/Sub."""
        self.client.publish(channel, json.dumps(data))
