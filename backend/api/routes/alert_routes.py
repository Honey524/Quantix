from fastapi import APIRouter, HTTPException, Depends
from typing import List
from sqlalchemy.orm import Session
from models.schemas import AlertCreate
from models.orm import Alert
from core.database import get_db
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/alerts", tags=["Alerts"])

@router.post("/")
def create_alert(alert: AlertCreate, db: Session = Depends(get_db)):
    try:
        new_alert = Alert(
            name=alert.name,
            condition_json=alert.condition_json.dict()
        )
        db.add(new_alert)
        db.commit()
        db.refresh(new_alert)
        return {"status": "success", "alert_id": new_alert.id}
    except Exception as e:
        db.rollback()
        logger.error(f"Error creating alert: {e}")
        raise HTTPException(status_code=500, detail="Failed to create alert")

@router.get("/")
def get_alerts(db: Session = Depends(get_db)):
    alerts = db.query(Alert).all()
    return {"data": alerts}
