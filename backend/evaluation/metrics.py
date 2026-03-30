"""Standard IR evaluation metrics."""

from __future__ import annotations

import math


def ndcg_at_k(ranked_ids: list[str], relevant_ids: list[str], k: int = 10) -> float:
    """Compute NDCG@k (Normalized Discounted Cumulative Gain)."""
    if not relevant_ids:
        return 0.0

    relevant_set = set(relevant_ids)

    # DCG
    dcg = 0.0
    for i, doc_id in enumerate(ranked_ids[:k]):
        if doc_id in relevant_set:
            dcg += 1.0 / math.log2(i + 2)  # i+2 because positions are 1-indexed in formula

    # Ideal DCG
    ideal_hits = min(len(relevant_set), k)
    idcg = sum(1.0 / math.log2(i + 2) for i in range(ideal_hits))

    if idcg == 0:
        return 0.0
    return dcg / idcg


def mrr(ranked_ids: list[str], relevant_ids: list[str]) -> float:
    """Compute Mean Reciprocal Rank (MRR) — reciprocal rank of first relevant result."""
    relevant_set = set(relevant_ids)
    for i, doc_id in enumerate(ranked_ids):
        if doc_id in relevant_set:
            return 1.0 / (i + 1)
    return 0.0


def precision_at_k(ranked_ids: list[str], relevant_ids: list[str], k: int = 5) -> float:
    """Compute Precision@k — fraction of top-k that are relevant."""
    if k == 0:
        return 0.0
    relevant_set = set(relevant_ids)
    hits = sum(1 for doc_id in ranked_ids[:k] if doc_id in relevant_set)
    return hits / k


def recall_at_k(ranked_ids: list[str], relevant_ids: list[str], k: int = 10) -> float:
    """Compute Recall@k — fraction of relevant docs found in top-k."""
    if not relevant_ids:
        return 0.0
    relevant_set = set(relevant_ids)
    hits = sum(1 for doc_id in ranked_ids[:k] if doc_id in relevant_set)
    return hits / len(relevant_set)
