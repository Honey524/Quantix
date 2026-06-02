import os
import json
import asyncio
import logging
import requests
import urllib.parse
import websockets
from core.redis_client import RedisCache

logger = logging.getLogger(__name__)

class UpstoxClient:
    BASE_URL = "https://api.upstox.com/v2"
    
    def __init__(self, access_token: str = None):
        self.access_token = access_token or os.getenv("UPSTOX_ACCESS_TOKEN")
        self.headers = {
            'Accept': 'application/json'
        }
        if self.access_token:
            self.headers['Authorization'] = f'Bearer {self.access_token}'
            
        self.redis = RedisCache()

    def get_historical_candles(self, instrument_key: str, interval: str, to_date: str, from_date: str = None) -> list:
        """
        Fetch historical candle data.
        interval: '1minute', '30minute', 'day', etc.
        to_date: 'YYYY-MM-DD'
        """
        url = f"{self.BASE_URL}/historical-candle/{urllib.parse.quote(instrument_key)}/{interval}/{to_date}"
        if from_date:
            url += f"/{from_date}"
            
        try:
            response = requests.get(url, headers=self.headers)
            response.raise_for_status()
            data = response.json()
            if data.get('status') == 'success':
                return data.get('data', {}).get('candles', [])
            return []
        except Exception as e:
            logger.error(f"Upstox API Error for {instrument_key}: {e}")
            return []

    def get_market_data_feed_url(self):
        """Get WebSocket URL for market data."""
        url = f"{self.BASE_URL}/feed/market-data-feed/authorize"
        try:
            response = requests.get(url, headers=self.headers)
            response.raise_for_status()
            data = response.json()
            return data.get("data", {}).get("authorizedRedirectUri")
        except Exception as e:
            logger.error(f"Failed to get WS URL: {e}")
            return None

    async def connect_websocket(self, instrument_keys: list[str]):
        """Connect to WebSocket and listen for ticks."""
        ws_url = self.get_market_data_feed_url()
        if not ws_url:
            logger.error("Failed to get WebSocket URL")
            return

        async with websockets.connect(ws_url) as ws:
            logger.info("Connected to Upstox Market Data WebSocket")
            
            # Send subscription message
            sub_msg = {
                "guid": "sub1",
                "method": "sub",
                "data": {
                    "mode": "full",
                    "instrumentKeys": instrument_keys
                }
            }
            # Upstox accepts binary for protobuf, but subscription might be JSON-encoded or protobuf encoded
            # Assuming JSON over binary for subscription payload based on upstox docs
            await ws.send(json.dumps(sub_msg).encode('utf-8'))
            
            while True:
                try:
                    message = await ws.recv()
                    # In reality, this is a Protobuf message that needs decoding
                    # using upstox MarketDataFeed protobuf definitions.
                    # For this implementation plan MVP, we abstract the decode logic.
                    parsed_data = self._mock_decode_protobuf(message)
                    
                    if parsed_data:
                        for tick in parsed_data:
                            symbol = tick.get('symbol')
                            price = tick.get('ltp', 0)
                            volume = tick.get('volume', 0)
                            
                            if symbol:
                                # 1. Update Redis live price
                                self.redis.set_live_price(symbol, price, volume)
                                
                                # 2. Publish to Redis Pub/Sub for alerts/candles
                                self.redis.publish_market_data("market_ticks", tick)
                            
                except websockets.exceptions.ConnectionClosed:
                    logger.warning("Upstox WebSocket Connection Closed")
                    break
                except Exception as e:
                    logger.error(f"WebSocket Error: {e}")
                    break

    def _mock_decode_protobuf(self, message):
        """Mock method for decoding Upstox Protobuf."""
        # This would parse the actual binary protobuf feed.
        # return [{"symbol": "RELIANCE", "ltp": 2500.5, "volume": 1234}]
        return []
