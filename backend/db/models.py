import uuid
from datetime import datetime
from sqlalchemy import Column, String, Boolean, DateTime, Float, Integer, JSON, Text
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from .session import Base

class Stock(Base):
    __tablename__ = "stocks"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    symbol = Column(String, unique=True, index=True, nullable=False)
    exchange = Column(String, default="NSE")
    company_name = Column(String)
    sector = Column(String, index=True)
    industry = Column(String)
    is_active = Column(Boolean, default=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class HistoricalPrice(Base):
    __tablename__ = "historical_prices"

    # For TimescaleDB, time must be part of primary key.
    # In standard Postgres, we can just use composite primary key or a surrogate key.
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    stock_id = Column(UUID(as_uuid=True), index=True, nullable=False)
    time = Column(DateTime(timezone=True), index=True, nullable=False)
    interval = Column(String, default="1d", index=True) # 1d, 15m, 5m, 1m

    open = Column(Float)
    high = Column(Float)
    low = Column(Float)
    close = Column(Float)
    volume = Column(Integer)

class TechnicalIndicator(Base):
    __tablename__ = "technical_indicators"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    stock_id = Column(UUID(as_uuid=True), index=True, nullable=False)
    time = Column(DateTime(timezone=True), index=True, nullable=False)
    interval = Column(String, default="1d", index=True)

    rsi_14 = Column(Float)
    sma_20 = Column(Float)
    sma_50 = Column(Float)
    sma_200 = Column(Float)
    ema_20 = Column(Float)
    ema_50 = Column(Float)
    ema_200 = Column(Float)
    macd_line = Column(Float)
    macd_signal = Column(Float)
    macd_hist = Column(Float)
    vwap = Column(Float)
    atr_14 = Column(Float)
    adx_14 = Column(Float)

class Screener(Base):
    __tablename__ = "screeners"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String, nullable=False)
    query_json = Column(JSONB, nullable=False)  # AST
    query_sql = Column(Text, nullable=True)     # Compiled SQL
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
