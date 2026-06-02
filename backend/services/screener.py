from typing import List, Dict, Any
from sqlalchemy import text
from models.schemas import ScreenerQuery
from core.database import SessionLocal
from core.redis_client import RedisCache

class ScreenerEngine:
    def __init__(self):
        self.redis = RedisCache()
        
    def _validate_field(self, field: str) -> bool:
        valid_fields = {
            "rsi_14", "sma_20", "sma_50", "sma_200", 
            "ema_20", "ema_50", "ema_200", "macd_line", 
            "macd_signal", "macd_hist", "vwap", "atr_14", 
            "adx_14", "close", "volume"
        }
        return field in valid_fields

    def scan(self, query: ScreenerQuery, interval: str = "1day", limit: int = 50) -> List[Dict[str, Any]]:
        """
        Executes the screener query.
        For MVP, we fetch all stocks that match the indicator conditions in DB,
        and then filter against live prices in Redis in Python memory.
        """
        db = SessionLocal()
        
        # 1. Build the DB where clause for static indicators
        db_conditions = []
        live_conditions = []
        
        for cond in query.conditions:
            if not self._validate_field(cond.field):
                continue
                
            # If the condition depends on live 'close' or 'volume', we must evaluate it in memory
            if cond.field in ("close", "volume") or cond.field_ref in ("close", "volume"):
                live_conditions.append(cond)
            else:
                left = f"t.{cond.field}"
                if cond.value is not None:
                    db_conditions.append(f"{left} {cond.operator} {cond.value}")
                elif cond.field_ref and self._validate_field(cond.field_ref):
                    db_conditions.append(f"{left} {cond.operator} t.{cond.field_ref}")

        # 2. Execute SQL for pre-computed indicators
        where_sql = "1=1"
        if db_conditions:
            where_sql = f" {query.operator} ".join(db_conditions)
            
        sql = f"""
            SELECT s.symbol, s.company_name, t.* 
            FROM stocks s
            JOIN technical_indicators t ON s.id = t.stock_id
            WHERE t.interval = :interval AND ({where_sql})
        """
        
        results = []
        try:
            records = db.execute(text(sql), {"interval": interval}).mappings().all()
            
            # 3. Memory join with live prices from Redis
            if not records:
                return []
                
            symbols = [r['symbol'] for r in records]
            live_prices = self.redis.mget_live_prices(symbols)
            
            for record in records:
                sym = record['symbol']
                live_data = live_prices.get(sym, {"price": 0, "volume": 0})
                
                # Create a combined context for evaluation
                context = dict(record)
                context['close'] = live_data['price']
                context['volume'] = live_data['volume']
                
                # Evaluate live conditions
                passed = True
                for cond in live_conditions:
                    left_val = context.get(cond.field)
                    
                    if cond.value is not None:
                        right_val = cond.value
                    else:
                        right_val = context.get(cond.field_ref)
                        
                    if left_val is None or right_val is None:
                        passed = False
                        break
                        
                    # Evaluate operator
                    if cond.operator == '>': passed = left_val > right_val
                    elif cond.operator == '<': passed = left_val < right_val
                    elif cond.operator == '>=': passed = left_val >= right_val
                    elif cond.operator == '<=': passed = left_val <= right_val
                    elif cond.operator == '=': passed = left_val == right_val
                    
                    if not passed and query.operator == "AND":
                        break
                    if passed and query.operator == "OR":
                        break
                        
                if passed:
                    results.append(context)
                    
                if len(results) >= limit:
                    break
                    
        finally:
            db.close()
            
        return results
