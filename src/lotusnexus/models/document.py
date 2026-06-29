"""STRIPPED"""

import enum
import datetime
from typing import Optional

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    ForeignKey,
    Index,
    JSON,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from pgvector.sqlalchemy import Vector

from lotus_common.models import Base


class DocumentStatus(str, enum.Enum):
    draft = "draft"
    draft_for_review = "draft_for_review"
    draft_placeholder = "draft_placeholder"
    published = "published"
    archived = "archived"
    deleted = "deleted"


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String(512), nullable=False, index=True)
    content = Column(Text, nullable=False, default="")

    # STRIPPED
    path = Column(String(1024), nullable=False, index=True)
    knowledge_type = Column(String(64), nullable=False, default="")

    # STRIPPED
    status = Column(String(32), nullable=False, default=DocumentStatus.draft.value, index=True)

    # STRIPPED
    knowledge_level = Column(Integer, nullable=False, default=0)

    # STRIPPED
    embedding = Column(Vector(384), nullable=True)

    # STRIPPED
    trust_level = Column(Integer, nullable=False, default=0)

    # STRIPPED
    access_count = Column(Integer, nullable=False, default=0, server_default='0')

    # STRIPPED
    source_ref = Column(String(256), nullable=True)

    # STRIPPED
    extra = Column(JSON, nullable=False, default=dict)

    # STRIPPED
    created_by = Column(String(128), nullable=False)
    updated_by = Column(String(128), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # STRIPPED
    current_version = Column(Integer, nullable=False, default=1)
    versions = relationship("DocumentVersion", back_populates="document", order_by="DocumentVersion.version.desc()")

    __table_args__ = (
        Index("idx_documents_path_status", "path", "status"),
        Index("idx_documents_knowledge_level", "knowledge_level"),
    )

    def __repr__(self):
        return f"<Document(id={self.id}, title={self.title!r}, status={self.status})>"


class DocumentVersion(Base):
    __tablename__ = "document_versions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    doc_id = Column(Integer, ForeignKey("documents.id", ondelete="CASCADE"), nullable=False, index=True)
    version = Column(Integer, nullable=False)
    content_hash = Column(String(64), nullable=False)
    content = Column(Text, nullable=False)
    title = Column(String(512), nullable=False)
    metadata_snapshot = Column(JSON, nullable=True)

    created_by = Column(String(128), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    document = relationship("Document", back_populates="versions")

    __table_args__ = (
        Index("idx_doc_version", "doc_id", "version", unique=True),
    )

    def __repr__(self):
        return f"<DocumentVersion(doc_id={self.doc_id}, version={self.version})>"
