"""API routes for the procurement search backend."""

from __future__ import annotations

import json
import time
from pathlib import Path

from fastapi import APIRouter, HTTPException

from backend.config import settings
from backend.models.schemas import (
    HealthResponse,
    UsersResponse,
    UserSummary,
    UserProfileResponse,
    ShortTermProfile,
    LongTermProfile,
    SearchRequest,
    SearchResponse,
    CompareRequest,
    CompareResponse,
    RankMovement,
    InteractionRequest,
    InteractionResponse,
    ScenarioSummary,
    ScenariosResponse,
    EvalResultsResponse,
    EvalRunResponse,
)
from backend.ranking.engine import RankingEngine
from backend.profile.manager import ProfileManager
from backend.evaluation.runner import run_evaluation

router = APIRouter()

# These will be set during app startup via set_dependencies()
_engine: RankingEngine | None = None
_profile_mgr: ProfileManager | None = None
_catalog: list[dict] = []


def set_dependencies(
    engine: RankingEngine,
    profile_mgr: ProfileManager,
    catalog: list[dict],
) -> None:
    """Inject dependencies from the app startup event."""
    global _engine, _profile_mgr, _catalog
    _engine = engine
    _profile_mgr = profile_mgr
    _catalog = catalog


# ---------- Health ----------

@router.get("/api/health", response_model=HealthResponse)
async def health():
    return HealthResponse(status="ok", version=settings.VERSION)


# ---------- Users ----------

@router.get("/api/users", response_model=UsersResponse)
async def list_users():
    users = _profile_mgr.list_users()
    return UsersResponse(users=[UserSummary(**u) for u in users])


@router.get("/api/users/{user_id}/profile", response_model=UserProfileResponse)
async def get_user_profile(user_id: str):
    data = _profile_mgr.get_profile_response(user_id)
    return UserProfileResponse(
        user_id=data["user_id"],
        name=data["name"],
        role=data["role"],
        department=data["department"],
        short_term=ShortTermProfile(**data["short_term"]),
        long_term=LongTermProfile(**data["long_term"]),
        confidence=data["confidence"],
    )


# ---------- Search ----------

@router.post("/api/search", response_model=SearchResponse)
async def search(req: SearchRequest):
    start = time.perf_counter()

    if req.mode not in ("baseline", "hybrid", "personalized"):
        raise HTTPException(status_code=400, detail=f"Invalid mode: {req.mode}")

    profile = _profile_mgr.get_profile(req.user_id)
    results = _engine.search(req.query, req.mode, profile, req.limit)

    elapsed_ms = (time.perf_counter() - start) * 1000
    return SearchResponse(
        query=req.query,
        mode=req.mode,
        user_id=req.user_id,
        results=results,
        total_found=len(results),
        timing_ms=round(elapsed_ms, 2),
    )


# ---------- Compare ----------

@router.post("/api/search/compare", response_model=CompareResponse)
async def compare(req: CompareRequest):
    start = time.perf_counter()

    profile = _profile_mgr.get_profile(req.user_id)
    baseline_items, personalized_items = _engine.compare(
        req.query, profile, req.limit
    )

    # Build rank maps
    baseline_ranks: dict[str, int] = {r.id: r.rank for r in baseline_items}
    pers_ranks: dict[str, int] = {r.id: r.rank for r in personalized_items}

    # Compute movements for products that appear in both sets
    all_ids = set(baseline_ranks.keys()) | set(pers_ranks.keys())
    product_names = {p["id"]: p["name"] for p in _catalog}

    movements: list[RankMovement] = []
    for pid in all_ids:
        b_rank = baseline_ranks.get(pid, req.limit + 1)
        p_rank = pers_ranks.get(pid, req.limit + 1)
        delta = b_rank - p_rank  # positive = moved up in personalized
        if delta > 0:
            direction = "up"
        elif delta < 0:
            direction = "down"
        else:
            direction = "same"
        movements.append(
            RankMovement(
                product_id=pid,
                product_name=product_names.get(pid, pid),
                baseline_rank=b_rank,
                personalized_rank=p_rank,
                delta=delta,
                direction=direction,
            )
        )

    movements.sort(key=lambda m: abs(m.delta), reverse=True)

    elapsed_ms = (time.perf_counter() - start) * 1000

    baseline_resp = SearchResponse(
        query=req.query,
        mode="baseline",
        user_id=req.user_id,
        results=baseline_items,
        total_found=len(baseline_items),
        timing_ms=0,
    )
    personalized_resp = SearchResponse(
        query=req.query,
        mode="personalized",
        user_id=req.user_id,
        results=personalized_items,
        total_found=len(personalized_items),
        timing_ms=0,
    )

    return CompareResponse(
        query=req.query,
        user_id=req.user_id,
        baseline=baseline_resp,
        personalized=personalized_resp,
        movements=movements,
        timing_ms=round(elapsed_ms, 2),
    )


# ---------- Interactions ----------

@router.post("/api/interactions", response_model=InteractionResponse)
async def record_interaction(req: InteractionRequest):
    if req.action not in ("click", "favorite", "add_to_cart"):
        raise HTTPException(status_code=400, detail=f"Invalid action: {req.action}")

    # Find the product
    product = None
    for p in _catalog:
        if p["id"] == req.product_id:
            product = p
            break

    if product is None:
        raise HTTPException(status_code=404, detail=f"Product not found: {req.product_id}")

    updated_signals = _profile_mgr.update_from_interaction(
        req.user_id, product, req.action, req.query
    )

    return InteractionResponse(
        success=True,
        profile_updated=True,
        updated_signals=updated_signals,
    )


# ---------- Scenarios ----------

@router.get("/api/scenarios", response_model=ScenariosResponse)
async def list_scenarios():
    path = settings.DATA_DIR / "scenarios.json"
    with open(path, "r", encoding="utf-8") as f:
        scenarios = json.load(f)
    return ScenariosResponse(
        scenarios=[
            ScenarioSummary(
                id=s["id"],
                name=s["name"],
                query=s["query"],
                description=s["description"],
                user_id=s["user_id"],
            )
            for s in scenarios
        ]
    )


# ---------- Evaluation ----------

@router.get("/api/evaluation/results", response_model=EvalResultsResponse)
async def get_eval_results():
    artifact_path = settings.ARTIFACTS_DIR / "eval_results.json"
    if artifact_path.exists():
        with open(artifact_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        return EvalResultsResponse(**data)

    # If no artifact exists, run evaluation on the fly
    result = run_evaluation(_engine, _profile_mgr)
    return result


@router.post("/api/evaluation/run", response_model=EvalRunResponse)
async def run_eval():
    result = run_evaluation(_engine, _profile_mgr)
    artifact_path = settings.ARTIFACTS_DIR / "eval_results.json"
    return EvalRunResponse(
        status="completed",
        artifact_path=str(artifact_path),
    )
