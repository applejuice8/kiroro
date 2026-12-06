from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Index, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_id() -> str:
    return str(uuid4())


class Investigation(Base):
    __tablename__ = "investigations"
    __table_args__ = (Index("ix_investigations_created_at", "created_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    case_number: Mapped[str] = mapped_column(String(20), unique=True, index=True)
    classification: Mapped[str] = mapped_column(String(120))
    scam_type: Mapped[str] = mapped_column(String(40), default="other")
    status: Mapped[str] = mapped_column(String(30), default="new", index=True)
    risk_score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    risk_level: Mapped[str] = mapped_column(String(20), default="unrated")
    confidence: Mapped[str | None] = mapped_column(String(20), nullable=True)
    tactics: Mapped[list] = mapped_column(JSON, default=list)
    risk_signals: Mapped[list] = mapped_column(JSON, default=list)
    channel: Mapped[str] = mapped_column(String(30), default="other")
    sender: Mapped[str | None] = mapped_column(String(255), nullable=True)
    spawned_from: Mapped[str | None] = mapped_column(String(36), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    original_message: Mapped[str] = mapped_column(Text)
    mode: Mapped[str] = mapped_column(String(40), default="analyse_only")
    engagement: Mapped[str] = mapped_column(String(30), default="not_started")
    persona_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    persona_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    objective: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    checklist: Mapped[list] = mapped_column(JSON, default=list)
    synthetic: Mapped[bool] = mapped_column(Boolean, default=False)
    failure_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    analysis_provider: Mapped[str] = mapped_column(String(30), default="local")
    simulation_steps: Mapped[list] = mapped_column(JSON, default=list)
    simulation_cursor: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    messages: Mapped[list["Message"]] = relationship(back_populates="investigation", cascade="all, delete-orphan")


class Message(Base):
    __tablename__ = "messages"
    __table_args__ = (Index("ix_messages_investigation_created", "investigation_id", "created_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    investigation_id: Mapped[str] = mapped_column(ForeignKey("investigations.id", ondelete="CASCADE"), index=True)
    role: Mapped[str] = mapped_column(String(20))
    message_index: Mapped[int | None] = mapped_column(Integer, nullable=True)
    text: Mapped[str] = mapped_column(Text)
    stage: Mapped[str | None] = mapped_column(String(30), nullable=True)
    pattern: Mapped[str | None] = mapped_column(String(160), nullable=True)
    requests: Mapped[list] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    investigation: Mapped[Investigation] = relationship(back_populates="messages")


class Indicator(Base):
    __tablename__ = "indicators"
    __table_args__ = (UniqueConstraint("type", "normalised", name="uq_indicator_type_normalised"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    type: Mapped[str] = mapped_column(String(40), index=True)
    value: Mapped[str] = mapped_column(String(500))
    normalised: Mapped[str] = mapped_column(String(500), index=True)
    extraction_status: Mapped[str] = mapped_column(String(20), default="extracted")
    evidence_status: Mapped[str] = mapped_column(String(20), default="unverified")
    correlatable: Mapped[bool] = mapped_column(Boolean, default=True)
    first_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    last_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class IndicatorSource(Base):
    __tablename__ = "indicator_sources"
    __table_args__ = (UniqueConstraint("indicator_id", "investigation_id", "message_id", name="uq_indicator_source"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    indicator_id: Mapped[str] = mapped_column(ForeignKey("indicators.id", ondelete="CASCADE"), index=True)
    investigation_id: Mapped[str] = mapped_column(ForeignKey("investigations.id", ondelete="CASCADE"), index=True)
    message_id: Mapped[str | None] = mapped_column(ForeignKey("messages.id", ondelete="SET NULL"), nullable=True)
    message_index: Mapped[int | None] = mapped_column(Integer, nullable=True)
    is_target: Mapped[bool] = mapped_column(Boolean, default=False)
    extracted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Evidence(Base):
    __tablename__ = "evidence"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    kind: Mapped[str] = mapped_column(String(40), default="conversation_excerpt")
    investigation_id: Mapped[str] = mapped_column(ForeignKey("investigations.id", ondelete="CASCADE"), index=True)
    message_id: Mapped[str | None] = mapped_column(ForeignKey("messages.id", ondelete="SET NULL"), nullable=True)
    message_index: Mapped[int | None] = mapped_column(Integer, nullable=True)
    indicator_id: Mapped[str | None] = mapped_column(ForeignKey("indicators.id", ondelete="SET NULL"), nullable=True, index=True)
    excerpt: Mapped[str] = mapped_column(Text)
    captured_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Relationship(Base):
    __tablename__ = "relationships"
    __table_args__ = (UniqueConstraint("source_entity_id", "target_entity_id", "type", "indicator_id", name="uq_relationship_pair_indicator"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    type: Mapped[str] = mapped_column(String(40), default="shares_indicator")
    source_entity_id: Mapped[str] = mapped_column(String(36), index=True)
    target_entity_id: Mapped[str] = mapped_column(String(36), index=True)
    indicator_id: Mapped[str | None] = mapped_column(ForeignKey("indicators.id", ondelete="CASCADE"), nullable=True, index=True)
    confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    evidence_ids: Mapped[list] = mapped_column(JSON, default=list)
    review_status: Mapped[str] = mapped_column(String(30), default="needs_review")
    first_observed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class InvestigationEvent(Base):
    __tablename__ = "investigation_events"
    __table_args__ = (Index("ix_events_created_at", "created_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    investigation_id: Mapped[str] = mapped_column(ForeignKey("investigations.id", ondelete="CASCADE"), index=True)
    type: Mapped[str] = mapped_column(String(40), index=True)
    message: Mapped[str] = mapped_column(Text)
    indicator_id: Mapped[str | None] = mapped_column(ForeignKey("indicators.id", ondelete="SET NULL"), nullable=True)
    relationship_id: Mapped[str | None] = mapped_column(ForeignKey("relationships.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class OsintQuery(Base):
    __tablename__ = "osint_queries"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    query: Mapped[str] = mapped_column(Text)
    indicator_id: Mapped[str | None] = mapped_column(ForeignKey("indicators.id", ondelete="SET NULL"), nullable=True, index=True)
    status: Mapped[str] = mapped_column(String(20), default="queued")
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    synthetic: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class OsintResult(Base):
    __tablename__ = "osint_results"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    query_id: Mapped[str] = mapped_column(ForeignKey("osint_queries.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(500))
    source_domain: Mapped[str] = mapped_column(String(255))
    url: Mapped[str] = mapped_column(Text)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    excerpt: Mapped[str] = mapped_column(Text)
    retrieved_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    classification: Mapped[str] = mapped_column(String(20), default="reported")
    synthetic: Mapped[bool] = mapped_column(Boolean, default=False)


class OsintAttachment(Base):
    __tablename__ = "osint_attachments"
    __table_args__ = (UniqueConstraint("investigation_id", "result_id", name="uq_osint_attachment"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    investigation_id: Mapped[str] = mapped_column(ForeignKey("investigations.id", ondelete="CASCADE"), index=True)
    result_id: Mapped[str] = mapped_column(ForeignKey("osint_results.id", ondelete="CASCADE"), index=True)


class Report(Base):
    __tablename__ = "reports"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    investigation_id: Mapped[str] = mapped_column(ForeignKey("investigations.id", ondelete="CASCADE"), index=True)
    generated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    snapshot: Mapped[dict] = mapped_column(JSON)


class WorkspaceSettings(Base):
    __tablename__ = "workspace_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    workspace_name: Mapped[str] = mapped_column(String(120), default="Scamilton Intelligence")
    analyst_name: Mapped[str] = mapped_column(String(120), default="Analyst")
    simulation_mode: Mapped[bool] = mapped_column(Boolean, default=True)
    reduced_motion: Mapped[bool] = mapped_column(Boolean, default=False)
