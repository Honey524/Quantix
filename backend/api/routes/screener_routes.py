from fastapi import APIRouter, HTTPException
from models.schemas import ScanRequest, AIScanRequest
from services.screener import ScreenerEngine
from services.ai_parser import MagicFilterParser
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/screeners", tags=["Screener"])
engine = ScreenerEngine()
ai_parser = MagicFilterParser()

@router.post("/scan")
def scan_stocks(request: ScanRequest):
    """
    Execute a structured screener query against the database and live prices.
    """
    try:
        results = engine.scan(query=request.query, limit=request.limit)
        return {
            "status": "success",
            "matches": len(results),
            "data": results
        }
    except Exception as e:
        logger.error(f"Error during scan: {e}")
        raise HTTPException(status_code=500, detail="Internal Server Error during scan")

@router.post("/ai-scan")
def ai_scan_stocks(request: AIScanRequest):
    """
    Parse a natural language query via AI and execute the resulting screener condition.
    """
    try:
        # 1. Parse natural language to ScreenerQuery
        screener_query = ai_parser.parse_query(request.query)
        
        # 2. Execute Scan
        results = engine.scan(query=screener_query, limit=request.limit)
        
        return {
            "status": "success",
            "parsed_query": screener_query.dict(),
            "matches": len(results),
            "data": results
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error during AI scan: {e}")
        raise HTTPException(status_code=500, detail="Internal Server Error during AI scan")
