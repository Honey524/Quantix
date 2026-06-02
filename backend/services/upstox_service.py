import os
import requests
import urllib.parse
from datetime import datetime, timedelta
import logging

logger = logging.getLogger(__name__)

class UpstoxService:
    BASE_URL = "https://api.upstox.com/v2"
    
    def __init__(self, access_token: str = None):
        """
        Initialize Upstox service.
        Note: You need a valid access token to use most of the v2 APIs.
        """
        self.access_token = access_token or os.getenv("UPSTOX_ACCESS_TOKEN")
        self.headers = {
            'Accept': 'application/json'
        }
        if self.access_token:
            self.headers['Authorization'] = f'Bearer {self.access_token}'

    def get_historical_candles(self, instrument_key: str, interval: str, to_date: str, from_date: str = None) -> list:
        """
        Fetch historical candle data for a given instrument.
        :param instrument_key: e.g., 'NSE_EQ|INE002A01018' (Reliance)
        :param interval: '1minute', '30minute', 'day', etc.
        :param to_date: 'YYYY-MM-DD'
        :param from_date: 'YYYY-MM-DD'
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
            else:
                logger.error(f"Upstox API Error: {data}")
                return []
        except Exception as e:
            logger.error(f"Failed to fetch historical data: {str(e)}")
            return []

    def get_instrument_key(self, exchange: str, symbol: str) -> str:
        """
        Mock implementation. In reality, you'd load Upstox's instruments CSV 
        and map the symbol to their instrument key (e.g. NSE_EQ|INE123...).
        """
        # We will need the actual CSV from https://assets.upstox.com/ts/instruments/data.csv.gz
        # For MVP, we will return a mock or expect it to be pre-resolved.
        pass
