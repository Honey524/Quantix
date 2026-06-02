import pandas as pd
import pandas_ta as ta
import logging
from sqlalchemy.orm import Session
from models.orm import TechnicalIndicator

logger = logging.getLogger(__name__)

class IndicatorEngine:
    @staticmethod
    def compute_all_indicators(df: pd.DataFrame) -> pd.DataFrame:
        """
        Compute standard technical indicators on a DataFrame of OHLCV data.
        df requires columns: open, high, low, close, volume, and a DatetimeIndex
        """
        if df.empty or len(df) < 50:
            # Need minimum data points for things like SMA_50, EMA_50
            return df
            
        try:
            # Overlap Studies (Moving Averages)
            df.ta.sma(length=20, append=True)
            df.ta.sma(length=50, append=True)
            df.ta.sma(length=200, append=True)
            df.ta.ema(length=20, append=True)
            df.ta.ema(length=50, append=True)
            df.ta.ema(length=200, append=True)
            
            # Momentum / Oscillators
            df.ta.rsi(length=14, append=True)
            df.ta.macd(fast=12, slow=26, signal=9, append=True)
            
            # Volatility
            df.ta.atr(length=14, append=True)
            
            # Trend
            df.ta.adx(length=14, append=True)
            
            # Volume
            if 'volume' in df.columns:
                try:
                    df.ta.vwap(append=True)
                except Exception:
                    pass # VWAP sometimes fails without proper index or intraday data
                
            return df
        except Exception as e:
            logger.error(f"Error computing indicators: {e}")
            return df

    @staticmethod
    def store_latest_indicators(db: Session, stock_id: str, df: pd.DataFrame, interval: str):
        """
        Takes the last row of the computed DataFrame and stores it in the db.
        """
        if df.empty:
            return
            
        latest = df.iloc[-1]
        
        # Mapping pandas-ta column names to our DB schema
        indicator = TechnicalIndicator(
            stock_id=stock_id,
            time=latest.name, # Assuming datetime index
            interval=interval,
            rsi_14=latest.get('RSI_14'),
            sma_20=latest.get('SMA_20'),
            sma_50=latest.get('SMA_50'),
            sma_200=latest.get('SMA_200'),
            ema_20=latest.get('EMA_20'),
            ema_50=latest.get('EMA_50'),
            ema_200=latest.get('EMA_200'),
            macd_line=latest.get('MACD_12_26_9'),
            macd_signal=latest.get('MACDs_12_26_9'),
            macd_hist=latest.get('MACDh_12_26_9'),
            vwap=latest.get('VWAP_D'),
            atr_14=latest.get('ATRr_14'),
            adx_14=latest.get('ADX_14')
        )
        
        db.merge(indicator)
        db.commit()
