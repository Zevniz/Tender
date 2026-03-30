"""Generate human-readable Russian explanations for ranking factors."""

from __future__ import annotations

from backend.models.schemas import ExplanationFactor, SearchExplanation


FACTOR_LABELS: dict[str, str] = {
    "text_match": "Совпадение текста",
    "bm25": "Лексическое совпадение",
    "tfidf": "Семантическая близость",
    "category_affinity": "Категория профиля",
    "brand_affinity": "Предпочтение бренда",
    "recency_boost": "Недавний интерес",
    "price_fit": "Соответствие бюджету",
}


def explain(
    factor_scores: dict[str, float],
    product: dict,
    profile: dict | None = None,
) -> SearchExplanation:
    """Build explanation object with labelled factors and summary."""
    factors: list[ExplanationFactor] = []
    for key, value in factor_scores.items():
        label = FACTOR_LABELS.get(key, key)
        factors.append(ExplanationFactor(name=key, value=round(value, 4), label=label))

    # Sort factors by absolute contribution descending
    factors.sort(key=lambda f: abs(f.value), reverse=True)

    # Build summary from top contributing personalization factors
    personalization_factors = [
        f for f in factors
        if f.name not in ("text_match", "bm25", "tfidf") and f.value > 0.01
    ]

    if personalization_factors:
        parts: list[str] = []
        for f in personalization_factors[:3]:
            if f.name == "brand_affinity" and profile:
                # Find which brand matched
                brand = product.get("brand", "")
                parts.append(f"предпочтение бренда {brand}")
            elif f.name == "category_affinity":
                cat = product.get("category", "")
                parts.append(f"категории {cat}")
            elif f.name == "recency_boost":
                parts.append("недавнего интереса")
            elif f.name == "price_fit":
                parts.append("соответствия бюджету")
            else:
                parts.append(f.label.lower())

        summary = "Поднято благодаря " + " и ".join(parts)
    elif any(f.value > 0.01 for f in factors if f.name == "text_match"):
        summary = "Найдено по совпадению текста запроса"
    else:
        summary = "Базовое ранжирование по релевантности"

    return SearchExplanation(factors=factors, summary=summary)


def explain_baseline(
    bm25_score: float,
    tfidf_score: float,
    product: dict,
) -> SearchExplanation:
    """Build explanation for baseline (non-personalized) results."""
    factors = [
        ExplanationFactor(name="bm25", value=round(bm25_score, 4), label="Лексическое совпадение"),
        ExplanationFactor(name="tfidf", value=round(tfidf_score, 4), label="Семантическая близость"),
    ]
    factors.sort(key=lambda f: abs(f.value), reverse=True)

    if bm25_score > tfidf_score and bm25_score > 0.01:
        summary = "Найдено по точному совпадению текста запроса"
    elif tfidf_score > 0.01:
        summary = "Найдено по семантической близости к запросу"
    else:
        summary = "Низкая релевантность запросу"

    return SearchExplanation(factors=factors, summary=summary)


def explain_hybrid(
    bm25_score: float,
    tfidf_score: float,
    combined_score: float,
    product: dict,
) -> SearchExplanation:
    """Build explanation for hybrid (BM25 + TF-IDF) results."""
    factors = [
        ExplanationFactor(name="bm25", value=round(bm25_score, 4), label="Лексическое совпадение"),
        ExplanationFactor(name="tfidf", value=round(tfidf_score, 4), label="Семантическая близость"),
    ]
    factors.sort(key=lambda f: abs(f.value), reverse=True)

    dominant = "лексическому совпадению" if bm25_score > tfidf_score else "семантической близости"
    if combined_score > 0.01:
        summary = f"Гибридное ранжирование — приоритет по {dominant}"
    else:
        summary = "Низкая релевантность запросу"

    return SearchExplanation(factors=factors, summary=summary)
