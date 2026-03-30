"""Evaluation runner: loads scenarios, runs all modes, computes metrics, saves artifacts."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

from backend.config import settings
from backend.evaluation.metrics import ndcg_at_k, mrr, precision_at_k, recall_at_k
from backend.ranking.engine import RankingEngine
from backend.profile.manager import ProfileManager
from backend.models.schemas import (
    ModeMetrics,
    ScenarioEvalResult,
    EvalSummary,
    EvalResultsResponse,
)


def _load_scenarios() -> list[dict]:
    path = settings.DATA_DIR / "scenarios.json"
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def _compute_mode_metrics(ranked_ids: list[str], relevant_ids: list[str]) -> ModeMetrics:
    return ModeMetrics(
        ndcg_10=round(ndcg_at_k(ranked_ids, relevant_ids, k=10), 4),
        mrr=round(mrr(ranked_ids, relevant_ids), 4),
        precision_5=round(precision_at_k(ranked_ids, relevant_ids, k=5), 4),
        recall_10=round(recall_at_k(ranked_ids, relevant_ids, k=10), 4),
    )


def run_evaluation(
    engine: RankingEngine,
    profile_manager: ProfileManager,
) -> EvalResultsResponse:
    """Execute full evaluation pipeline across all scenarios and ranking modes."""
    scenarios = _load_scenarios()
    results: list[ScenarioEvalResult] = []

    for scenario in scenarios:
        query = scenario["query"]
        user_id = scenario["user_id"]
        relevant_ids = scenario["relevant_product_ids"]
        profile = profile_manager.get_profile(user_id)

        mode_metrics: dict[str, ModeMetrics] = {}
        for mode in ("baseline", "hybrid", "personalized"):
            search_results = engine.search(query, mode, profile, limit=20)
            ranked_ids = [r.id for r in search_results]
            mode_metrics[mode] = _compute_mode_metrics(ranked_ids, relevant_ids)

        # Compute lifts: personalized vs baseline
        baseline_ndcg = mode_metrics["baseline"].ndcg_10
        pers_ndcg = mode_metrics["personalized"].ndcg_10
        baseline_mrr_val = mode_metrics["baseline"].mrr
        pers_mrr_val = mode_metrics["personalized"].mrr

        ndcg_lift = (pers_ndcg - baseline_ndcg) / max(baseline_ndcg, 0.001)
        mrr_lift = (pers_mrr_val - baseline_mrr_val) / max(baseline_mrr_val, 0.001)

        results.append(
            ScenarioEvalResult(
                scenario_id=scenario["id"],
                query=query,
                metrics=mode_metrics,
                improvement={
                    "ndcg_lift": round(ndcg_lift, 4),
                    "mrr_lift": round(mrr_lift, 4),
                },
            )
        )

    # Compute summary averages
    avg_ndcg_lift = (
        sum(r.improvement["ndcg_lift"] for r in results) / len(results)
        if results
        else 0.0
    )
    avg_mrr_lift = (
        sum(r.improvement["mrr_lift"] for r in results) / len(results)
        if results
        else 0.0
    )

    timestamp = datetime.now(timezone.utc).isoformat()

    response = EvalResultsResponse(
        timestamp=timestamp,
        scenarios=results,
        summary=EvalSummary(
            avg_ndcg_lift=round(avg_ndcg_lift, 4),
            avg_mrr_lift=round(avg_mrr_lift, 4),
        ),
    )

    # Save artifact
    artifact_path = settings.ARTIFACTS_DIR / "eval_results.json"
    artifact_path.parent.mkdir(parents=True, exist_ok=True)
    with open(artifact_path, "w", encoding="utf-8") as f:
        json.dump(response.model_dump(), f, ensure_ascii=False, indent=2)

    return response
