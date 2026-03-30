"""Pydantic models matching the API contract."""

from __future__ import annotations

from pydantic import BaseModel, Field


# ---------- Health ----------

class HealthResponse(BaseModel):
    status: str = "ok"
    version: str = "1.0.0"


# ---------- Users ----------

class UserSummary(BaseModel):
    id: str
    name: str
    role: str
    department: str


class UsersResponse(BaseModel):
    users: list[UserSummary]


# ---------- Profile ----------

class ShortTermProfile(BaseModel):
    recent_queries: list[str] = Field(default_factory=list)
    recent_categories: list[str] = Field(default_factory=list)
    recent_brands: list[str] = Field(default_factory=list)


class LongTermProfile(BaseModel):
    preferred_categories: dict[str, float] = Field(default_factory=dict)
    preferred_brands: dict[str, float] = Field(default_factory=dict)
    price_sensitivity: float = 0.5
    quality_preference: float = 0.5


class UserProfileResponse(BaseModel):
    user_id: str
    name: str
    role: str
    department: str
    short_term: ShortTermProfile
    long_term: LongTermProfile
    confidence: float = 0.0


# ---------- Search ----------

class SearchRequest(BaseModel):
    query: str
    user_id: str
    mode: str = "hybrid"  # baseline | hybrid | personalized
    limit: int = 20


class ExplanationFactor(BaseModel):
    name: str
    value: float
    label: str


class SearchExplanation(BaseModel):
    factors: list[ExplanationFactor]
    summary: str


class SearchResultItem(BaseModel):
    id: str
    name: str
    category: str
    brand: str
    price: float
    currency: str = "RUB"
    description: str
    specs: dict[str, str]
    score: float
    rank: int
    explanation: SearchExplanation


class SearchResponse(BaseModel):
    query: str
    mode: str
    user_id: str
    results: list[SearchResultItem]
    total_found: int
    timing_ms: float


# ---------- Compare ----------

class CompareRequest(BaseModel):
    query: str
    user_id: str
    limit: int = 20


class RankMovement(BaseModel):
    product_id: str
    product_name: str
    baseline_rank: int
    personalized_rank: int
    delta: int
    direction: str  # "up" | "down" | "same"


class CompareResponse(BaseModel):
    query: str
    user_id: str
    baseline: SearchResponse
    personalized: SearchResponse
    movements: list[RankMovement]
    timing_ms: float


# ---------- Interactions ----------

class InteractionRequest(BaseModel):
    user_id: str
    product_id: str
    action: str  # "click" | "favorite" | "add_to_cart"
    query: str


class InteractionResponse(BaseModel):
    success: bool = True
    profile_updated: bool = True
    updated_signals: list[str] = Field(default_factory=list)


# ---------- Scenarios ----------

class ScenarioSummary(BaseModel):
    id: str
    name: str
    query: str
    description: str
    user_id: str


class ScenariosResponse(BaseModel):
    scenarios: list[ScenarioSummary]


# ---------- Evaluation ----------

class ModeMetrics(BaseModel):
    ndcg_10: float = 0.0
    mrr: float = 0.0
    precision_5: float = 0.0
    recall_10: float = 0.0


class ScenarioEvalResult(BaseModel):
    scenario_id: str
    query: str
    metrics: dict[str, ModeMetrics]  # baseline, hybrid, personalized
    improvement: dict[str, float]  # ndcg_lift, mrr_lift


class EvalSummary(BaseModel):
    avg_ndcg_lift: float = 0.0
    avg_mrr_lift: float = 0.0


class EvalResultsResponse(BaseModel):
    timestamp: str
    scenarios: list[ScenarioEvalResult]
    summary: EvalSummary


class EvalRunResponse(BaseModel):
    status: str = "completed"
    artifact_path: str = ""
