import logging
import json
import time
from models.orm import Alert
from core.database import SessionLocal
from core.redis_client import RedisCache
from services.screener import ScreenerEngine
from models.schemas import ScreenerQuery

logger = logging.getLogger(__name__)

class AlertEngine:
    def __init__(self):
        self.screener_engine = ScreenerEngine()
        self.redis = RedisCache()
        
    def evaluate_alerts(self):
        """
        Evaluate all active alerts against the current market conditions.
        This would be scheduled to run every 1 minute or triggered by WebSocket ticks.
        """
        db = SessionLocal()
        try:
            active_alerts = db.query(Alert).filter(Alert.status == "active").all()
            if not active_alerts:
                return
                
            for alert in active_alerts:
                try:
                    # Convert stored JSON back to ScreenerQuery
                    query = ScreenerQuery(**alert.condition_json)
                    
                    # Run the scan for this alert
                    results = self.screener_engine.scan(query=query, limit=100)
                    
                    if results:
                        logger.info(f"Alert Triggered! [{alert.name}] matched {len(results)} stocks.")
                        # Push to notification queue (e.g. Redis PubSub or RabbitMQ)
                        notification_payload = {
                            "alert_id": str(alert.id),
                            "alert_name": alert.name,
                            "matches": [r['symbol'] for r in results]
                        }
                        self.redis.publish_market_data("alert_notifications", notification_payload)
                        
                except Exception as e:
                    logger.error(f"Error evaluating alert {alert.id}: {e}")
                    
        finally:
            db.close()

def run_alert_scheduler():
    """
    Simple loop for the background worker.
    In production, this would be a Celery Beat task.
    """
    engine = AlertEngine()
    logger.info("Starting Alert Engine Scheduler...")
    while True:
        try:
            engine.evaluate_alerts()
        except Exception as e:
            logger.error(f"Scheduler Error: {e}")
        # Run every minute
        time.sleep(60)
