"""STRIPPED"""

from sqlalchemy import Column, Integer, String, DateTime
from lotus_common.models import Base
from sqlalchemy.sql import func


class SearchLog(Base):
    __tablename__ = "search_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    query = Column(String(512), nullable=False, index=True)
    hits = Column(Integer, nullable=False, default=0)
    user_id = Column(String(128), nullable=True)
    channel = Column(String(32), nullable=True)  # mcp / portal / api_key
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)
