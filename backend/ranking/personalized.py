"""Profile-aware reranking with per-factor breakdown."""

from __future__ import annotations

from backend.config import settings


def _category_affinity(product: dict, profile: dict) -> float:
    """Compute category affinity boost from user profile."""
    if not profile or profile.get("confidence", 0) == 0:
        return 0.0
    long_term = profile.get("long_term", {})
    pref_cats = long_term.get("preferred_categories", {})
    product_cat = product.get("category", "")
    return pref_cats.get(product_cat, 0.0) * settings.CATEGORY_BOOST_MAX


def _brand_affinity(product: dict, profile: dict) -> float:
    """Compute brand affinity boost from user profile."""
    if not profile or profile.get("confidence", 0) == 0:
        return 0.0
    long_term = profile.get("long_term", {})
    pref_brands = long_term.get("preferred_brands", {})
    product_brand = product.get("brand", "")
    return pref_brands.get(product_brand, 0.0) * settings.BRAND_BOOST_MAX


def _recency_boost(product: dict, profile: dict) -> float:
    """Boost products matching recent queries/categories/brands."""
    if not profile or profile.get("confidence", 0) == 0:
        return 0.0
    short_term = profile.get("short_term", {})
    boost = 0.0

    recent_cats = short_term.get("recent_categories", [])
    if product.get("category", "") in recent_cats:
        boost += 0.4

    recent_brands = short_term.get("recent_brands", [])
    if product.get("brand", "") in recent_brands:
        boost += 0.4

    # Check if product name/tags overlap with recent queries
    recent_queries = short_term.get("recent_queries", [])
    product_text = (product.get("name", "") + " " + " ".join(product.get("tags", []))).lower()
    for q in recent_queries:
        q_words = q.lower().split()
        matches = sum(1 for w in q_words if w in product_text)
        if matches > 0:
            boost += 0.2 * (matches / max(len(q_words), 1))

    return min(boost, 1.0) * settings.RECENCY_BOOST_MAX


def _price_fit(product: dict, profile: dict) -> float:
    """Score how well the product price fits the user's price sensitivity.

    High price_sensitivity means the user prefers cheaper options.
    Low price_sensitivity means the user cares less about cost.
    """
    if not profile or profile.get("confidence", 0) == 0:
        return 0.0
    long_term = profile.get("long_term", {})
    sensitivity = long_term.get("price_sensitivity", 0.5)
    price = product.get("price", 0)

    # Normalize price roughly: lower price => higher score for price-sensitive users
    # We use a simple sigmoid-like mapping: budget-conscious users prefer lower prices
    if price <= 0:
        return 0.0

    # Map price to [0,1] range: up to 10k = cheap, 10-50k = mid, 50k+ = expensive
    if price < 10000:
        price_score = 1.0
    elif price < 50000:
        price_score = 1.0 - (price - 10000) / 80000
    elif price < 100000:
        price_score = 0.5 - (price - 50000) / 200000
    else:
        price_score = max(0.1, 0.25 - (price - 100000) / 400000)

    # High sensitivity users get more boost for cheap items,
    # low sensitivity users see less effect
    return price_score * sensitivity * settings.PRICE_FIT_BOOST_MAX


def rerank(
    hybrid_results: list[tuple[dict, float]],
    profile: dict,
) -> list[tuple[dict, float, dict[str, float]]]:
    """Rerank hybrid results using profile-aware boosts.

    Returns list of (product, final_score, factor_scores) tuples.
    factor_scores maps factor name to its contribution value.
    """
    confidence = profile.get("confidence", 0.0) if profile else 0.0

    reranked: list[tuple[dict, float, dict[str, float]]] = []
    for product, base_score in hybrid_results:
        factors: dict[str, float] = {}
        factors["text_match"] = base_score

        if confidence > 0:
            cat_boost = _category_affinity(product, profile)
            brand_boost = _brand_affinity(product, profile)
            rec_boost = _recency_boost(product, profile)
            pfit = _price_fit(product, profile)

            # Scale personalization by confidence
            factors["category_affinity"] = cat_boost * confidence
            factors["brand_affinity"] = brand_boost * confidence
            factors["recency_boost"] = rec_boost * confidence
            factors["price_fit"] = pfit * confidence
        else:
            factors["category_affinity"] = 0.0
            factors["brand_affinity"] = 0.0
            factors["recency_boost"] = 0.0
            factors["price_fit"] = 0.0

        final_score = (
            factors["text_match"]
            + factors["category_affinity"]
            + factors["brand_affinity"]
            + factors["recency_boost"]
            + factors["price_fit"]
        )
        reranked.append((product, final_score, factors))

    reranked.sort(key=lambda x: x[1], reverse=True)
    return reranked
