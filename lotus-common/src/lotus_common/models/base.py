"""STRIPPED"""

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """STRIPPED"""
    pass


def create_engine(database_url: str):
    return create_async_engine(database_url, echo=False, pool_size=10, max_overflow=20)


def create_session_factory(engine):
    return async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
