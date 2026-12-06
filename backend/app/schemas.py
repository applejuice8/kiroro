import re
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


def camel(name: str) -> str:
    first, *rest = name.split("_")
    return first + "".join(part.capitalize() for part in rest)


class ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=camel, populate_by_name=True, from_attributes=True)


class Persona(ApiModel):
    name: str
    description: str


class Objective(ApiModel):
    title: str
    reason: str
    state: Literal["queued", "in_progress", "completed"] = "queued"
    targets: str | None = None


class InvestigationCreate(ApiModel):
    original_message: str = Field(min_length=5, max_length=12000)
    channel: Literal["whatsapp", "sms", "email", "telegram", "website", "other"] = "other"
    sender: str | None = Field(default=None, max_length=255)
    notes: str | None = Field(default=None, max_length=4000)
    mode: Literal["analyse_only", "simulated_engagement"] = "analyse_only"
    simulation_consent: bool = False
    synthetic: bool = False

    @field_validator("original_message")
    @classmethod
    def message_not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Message cannot be blank")
        return value.strip()

    @field_validator("sender")
    @classmethod
    def sender_not_blank(cls, value: str | None) -> str | None:
        return value.strip() or None if value else None

    @model_validator(mode="after")
    def require_simulation_consent(self):
        if self.mode == "simulated_engagement" and not self.simulation_consent:
            raise ValueError("Confirm that engagement uses a controlled simulated actor")
        return self


class AgentScriptStep(ApiModel):
    scammer: str = Field(min_length=1, max_length=2000)
    agent: str = Field(min_length=1, max_length=2000)
    stage: Literal["contact", "hook", "trust", "pressure", "data", "payment", "followup"]
    pattern: str = Field(min_length=1, max_length=160)
    requests: list[Literal["full_name", "national_id", "address", "phone", "bank_login", "otp", "card", "id_photo"]] = []
    reveals: list["IndicatorReveal"] = []


class IndicatorReveal(ApiModel):
    type: Literal["domain", "url", "phone", "payment_account", "payment_method", "organisation"]
    value: str = Field(min_length=1, max_length=500)


class AgentSpawn(ApiModel):
    phone: str = Field(min_length=8, max_length=40)
    persona_id: Literal["investor", "bank_customer", "shopper"]
    persona_name: str = Field(min_length=1, max_length=100)
    persona_description: str = Field(min_length=1, max_length=500)
    scam_type: Literal["investment", "bank_impersonation", "parcel"]
    opening: str = Field(min_length=1, max_length=2000)
    steps: list[AgentScriptStep] = Field(min_length=1, max_length=24)
    note: str | None = Field(default=None, max_length=4000)
    spawned_from: str | None = None
    simulation_consent: bool = False

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        value = value.strip()
        if not re.fullmatch(r"\+?[\d\s()-]+", value) or not 8 <= len(re.sub(r"\D", "", value)) <= 15:
            raise ValueError("Enter a valid suspicious phone number using 8 to 15 digits")
        return value

    @model_validator(mode="after")
    def require_consent(self):
        if not self.simulation_consent:
            raise ValueError("Confirm that this agent runs a controlled simulation")
        return self


class Investigation(ApiModel):
    id: str
    case_number: str
    classification: str
    scam_type: str
    status: str
    risk_score: int | None
    risk_level: str
    confidence: str | None
    tactics: list[str]
    risk_signals: list[str]
    channel: str
    sender: str | None
    spawned_from: str | None = None
    notes: str | None
    original_message: str
    mode: str
    engagement: str
    persona: Persona | None = None
    objective: Objective | None = None
    checklist: list[str]
    synthetic: bool
    failure_reason: str | None
    analysis_provider: str
    created_at: datetime
    updated_at: datetime


class Message(ApiModel):
    id: str
    investigation_id: str
    role: str
    index: int | None
    text: str
    stage: str | None = None
    pattern: str | None = None
    requests: list[str] = []
    created_at: datetime


class IndicatorSource(ApiModel):
    investigation_id: str
    message_id: str | None
    message_index: int | None
    is_target: bool = False
    extracted_at: datetime


class Indicator(ApiModel):
    id: str
    type: str
    value: str
    normalised: str
    extraction_status: str
    evidence_status: str
    first_seen_at: datetime
    last_seen_at: datetime
    sources: list[IndicatorSource] = []
    correlatable: bool = True


class Evidence(ApiModel):
    id: str
    kind: str
    investigation_id: str
    message_id: str | None
    message_index: int | None
    indicator_id: str | None
    excerpt: str
    captured_at: datetime


class Relationship(ApiModel):
    id: str
    type: str
    source_entity_id: str
    target_entity_id: str
    indicator_id: str | None = None
    confidence: float | None
    evidence_ids: list[str]
    review_status: str
    first_observed_at: datetime


class InvestigationEvent(ApiModel):
    id: str
    investigation_id: str
    type: str
    message: str
    created_at: datetime
    indicator_id: str | None = None
    relationship_id: str | None = None


class OsintResult(ApiModel):
    id: str
    title: str
    source_domain: str
    url: str
    published_at: datetime | None
    excerpt: str
    retrieved_at: datetime
    classification: str
    synthetic: bool


class OsintAttachment(ApiModel):
    investigation_id: str
    result_id: str


class OsintQuery(ApiModel):
    id: str
    query: str
    indicator_id: str | None
    status: str
    results: list[OsintResult]
    error: str | None
    created_at: datetime
    attached_to: list[OsintAttachment]
    synthetic: bool


class InvestigationDetail(Investigation):
    messages: list[Message]
    indicators: list[Indicator]
    evidence: list[Evidence]
    events: list[InvestigationEvent]
    relationships: list[Relationship]


class Dashboard(ApiModel):
    investigations: int
    indicators: int
    linked_investigations: int
    active_engagements: int
    threat_distribution: dict[str, int]
    recent_investigations: list[Investigation]
    events: list[InvestigationEvent]


class GraphEntity(ApiModel):
    id: str
    kind: str
    label: str
    evidence_status: str | None = None
    synthetic: bool = False


class GraphData(ApiModel):
    entities: list[GraphEntity]
    relationships: list[Relationship]


class SettingsOut(ApiModel):
    workspace_name: str
    analyst_name: str
    simulation_mode: bool
    reduced_motion: bool
    providers: dict[str, dict[str, Any]]


class SettingsUpdate(ApiModel):
    workspace_name: str = Field(min_length=1, max_length=120)
    analyst_name: str = Field(min_length=1, max_length=120)
    simulation_mode: bool = True
    reduced_motion: bool = False


class SearchRequest(ApiModel):
    query: str = Field(min_length=2, max_length=500)
    indicator_id: str | None = None


class AttachResult(ApiModel):
    investigation_id: str
    result_id: str


class ReportOut(ApiModel):
    id: str
    investigation_id: str
    generated_at: datetime
    snapshot: dict[str, Any]


class InvestigationList(ApiModel):
    items: list[Investigation]
    total: int
    page: int
    page_size: int


class AgentStatus(ApiModel):
    id: str
    name: str
    description: str
    status: str
    provider: str
