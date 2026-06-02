from pydantic import BaseModel, Field
from typing import List, Optional

class ScreenerCondition(BaseModel):
    field: str = Field(..., description="The technical indicator or price field (e.g., 'rsi_14', 'close')")
    operator: str = Field(..., description="Operator (>, <, =, >=, <=)")
    value: Optional[float] = Field(None, description="Static value to compare against")
    field_ref: Optional[str] = Field(None, description="Another field to compare against (e.g., 'sma_50')")

class ScreenerQuery(BaseModel):
    operator: str = Field("AND", description="Logical operator for combining conditions (AND, OR)")
    conditions: List[ScreenerCondition]

class AIScanRequest(BaseModel):
    query: str = Field(..., description="Natural language query for screening stocks")
    limit: int = 50

class ScanRequest(BaseModel):
    query: ScreenerQuery
    limit: int = 50

class AlertCreate(BaseModel):
    name: str
    condition_json: ScreenerQuery
