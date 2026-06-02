import uuid
from datetime import datetime
from sqlalchemy import Column, String, Boolean, DateTime, Float, Integer, Text, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from core.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String)
    first_name = Column(String)
    last_name = Column(String)
    picture = Column(String)
    google_sub = Column(String, unique=True)
    provider = Column(String, default="local", nullable=False)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    screeners = relationship("Screener", back_populates="user")
    alerts = relationship("Alert", back_populates="user")
    watchlists = relationship("Watchlist", back_populates="user")


class Stock(Base):
    __tablename__ = "stocks"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    symbol = Column(String, unique=True, index=True, nullable=False)
    instrument_key = Column(String, unique=True, index=True) # Upstox specific
    exchange = Column(String, default="NSE")
    company_name = Column(String)
    sector = Column(String, index=True)
    industry = Column(String)
    is_active = Column(Boolean, default=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class HistoricalPrice(Base):
    __tablename__ = "historical_prices"
    
    # TimescaleDB requires time in the primary key, so we use composite PK
    stock_id = Column(UUID(as_uuid=True), primary_key=True, index=True)
    time = Column(DateTime(timezone=True), primary_key=True, index=True)
    interval = Column(String, default="1d", primary_key=True, index=True) # 1d, 15m, 5m, 1m

    open = Column(Float)
    high = Column(Float)
    low = Column(Float)
    close = Column(Float)
    volume = Column(Integer)

class TechnicalIndicator(Base):
    __tablename__ = "technical_indicators"

    stock_id = Column(UUID(as_uuid=True), primary_key=True, index=True)
    time = Column(DateTime(timezone=True), primary_key=True, index=True)
    interval = Column(String, default="1d", primary_key=True, index=True)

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
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id'), nullable=True)
    name = Column(String, nullable=False)
    query_json = Column(JSONB, nullable=False)  # AST from UI or AI
    query_sql = Column(Text, nullable=True)     # Compiled SQL
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="screeners")


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id'), nullable=True)
    screener_id = Column(UUID(as_uuid=True), ForeignKey('screeners.id'), nullable=True)
    name = Column(String, nullable=False)
    condition_json = Column(JSONB, nullable=False)
    status = Column(String, default="active") # active, triggered, paused
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    screener = relationship("Screener")
    user = relationship("User", back_populates="alerts")

class Watchlist(Base):
    __tablename__ = "watchlists"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id'), nullable=False)
    name = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="watchlists")
    stocks = relationship("WatchlistStock", back_populates="watchlist")

class WatchlistStock(Base):
    __tablename__ = "watchlist_stocks"

    watchlist_id = Column(UUID(as_uuid=True), ForeignKey('watchlists.id'), primary_key=True)
    stock_id = Column(UUID(as_uuid=True), ForeignKey('stocks.id'), primary_key=True)
    added_at = Column(DateTime, default=datetime.utcnow)

    watchlist = relationship("Watchlist", back_populates="stocks")
    stock = relationship("Stock")
