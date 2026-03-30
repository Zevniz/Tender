"""Main ranking engine — orchestrates lexical, semantic, and personalized ranking."""

from __future__ import annotations

import numpy as np

from backend.config import settings
from backend.ranking.lexical import LexicalRanker
from backend.ranking.semantic import SemanticRanker
from backend.ranking.personalized import rerank
from backend.ranking.explainer import explain, explain_baseline, explain_hybrid
from backend.models.schemas import SearchResultItem, SearchExplanation


class RankingEngine:
    """Orchestrates the three ranking modes: baseline, hybrid, personalized."""

    def __init__(self, products: list[dict]) -> None:
        self._products = products
        self._product_map = {p["id"]: p for p in products}
        self._lexical = LexicalRanker(products)
        self._semantic = SemanticRanker(products)

    def _normalize_scores(self, scores: list[float]) -> list[float]:
        """Min-max normalize a list of scores to [0, 1]."""
        arr = np.array(scores, dtype=np.float64)
        mn, mx = arr.min(), arr.max()
        if mx - mn < 1e-9:
            return [0.0] * len(scores)
        normalized = (arr - mn) / (mx - mn)
        return normalized.tolist()

    def search(
        self,
        query: str,
        mode: str,
        user_profile: dict | None = None,
        limit: int = 20,
    ) -> list[SearchResultItem]:
        """Run search in the specified mode and return ranked, explained results."""
        if mode == "baseline":
            return self._search_baseline(query, limit)
        elif mode == "hybrid":
            return self._search_hybrid(query, limit)
        elif mode == "personalized":
            return self._search_personalized(query, user_profile, limit)
        else:
            return self._search_hybrid(query, limit)

    def _search_baseline(self, query: str, limit: int) -> list[SearchResultItem]:
        """Baseline: BM25-only retrieval."""
        bm25_results = self._lexical.score(query)
        bm25_scores = [s for _, s in bm25_results]
        norm_bm25 = self._normalize_scores(bm25_scores)

        # Also get tfidf for explanation purposes (but don't use in ranking)
        tfidf_results = self._semantic.score(query)
        tfidf_scores = [s for _, s in tfidf_results]
        norm_tfidf = self._normalize_scores(tfidf_scores)

        scored: list[tuple[dict, float, float, float]] = []
        for i, (product, _) in enumerate(bm25_results):
            scored.append((product, norm_bm25[i], norm_bm25[i], norm_tfidf[i]))

        scored.sort(key=lambda x: x[1], reverse=True)
        scored = scored[:limit]

        items: list[SearchResultItem] = []
        for rank_pos, (product, score, bm25_s, tfidf_s) in enumerate(scored, 1):
            explanation = explain_baseline(bm25_s, tfidf_s, product)
            items.append(self._to_result_item(product, score, rank_pos, explanation))
        return items

    def _search_hybrid(self, query: str, limit: int) -> list[SearchResultItem]:
        """Hybrid: weighted BM25 + TF-IDF."""
        bm25_results = self._lexical.score(query)
        tfidf_results = self._semantic.score(query)

        bm25_scores = [s for _, s in bm25_results]
        tfidf_scores = [s for _, s in tfidf_results]

        norm_bm25 = self._normalize_scores(bm25_scores)
        norm_tfidf = self._normalize_scores(tfidf_scores)

        w_bm25 = settings.BM25_WEIGHT / (settings.BM25_WEIGHT + settings.TFIDF_WEIGHT)
        w_tfidf = settings.TFIDF_WEIGHT / (settings.BM25_WEIGHT + settings.TFIDF_WEIGHT)

        scored: list[tuple[dict, float, float, float]] = []
        for i, (product, _) in enumerate(bm25_results):
            combined = norm_bm25[i] * w_bm25 + norm_tfidf[i] * w_tfidf
            scored.append((product, combined, norm_bm25[i], norm_tfidf[i]))

        scored.sort(key=lambda x: x[1], reverse=True)
        scored = scored[:limit]

        items: list[SearchResultItem] = []
        for rank_pos, (product, score, bm25_s, tfidf_s) in enumerate(scored, 1):
            explanation = explain_hybrid(bm25_s, tfidf_s, score, product)
            items.append(self._to_result_item(product, score, rank_pos, explanation))
        return items

    def _search_personalized(
        self, query: str, profile: dict | None, limit: int
    ) -> list[SearchResultItem]:
        """Personalized: hybrid base + profile-aware reranking."""
        bm25_results = self._lexical.score(query)
        tfidf_results = self._semantic.score(query)

        bm25_scores = [s for _, s in bm25_results]
        tfidf_scores = [s for _, s in tfidf_results]

        norm_bm25 = self._normalize_scores(bm25_scores)
        norm_tfidf = self._normalize_scores(tfidf_scores)

        w_bm25 = settings.BM25_WEIGHT / (settings.BM25_WEIGHT + settings.TFIDF_WEIGHT)
        w_tfidf = settings.TFIDF_WEIGHT / (settings.BM25_WEIGHT + settings.TFIDF_WEIGHT)

        hybrid_scored: list[tuple[dict, float]] = []
        bm25_map: dict[str, float] = {}
        tfidf_map: dict[str, float] = {}
        for i, (product, _) in enumerate(bm25_results):
            combined = norm_bm25[i] * w_bm25 + norm_tfidf[i] * w_tfidf
            hybrid_scored.append((product, combined))
            bm25_map[product["id"]] = norm_bm25[i]
            tfidf_map[product["id"]] = norm_tfidf[i]

        if profile is None:
            profile = {"confidence": 0}

        reranked = rerank(hybrid_scored, profile)
        reranked = reranked[:limit]

        items: list[SearchResultItem] = []
        for rank_pos, (product, score, factor_scores) in enumerate(reranked, 1):
            # Replace the generic text_match with bm25+tfidf breakdown
            detailed_factors = {
                "bm25": bm25_map.get(product["id"], 0.0),
                "tfidf": tfidf_map.get(product["id"], 0.0),
                "category_affinity": factor_scores.get("category_affinity", 0.0),
                "brand_affinity": factor_scores.get("brand_affinity", 0.0),
                "recency_boost": factor_scores.get("recency_boost", 0.0),
                "price_fit": factor_scores.get("price_fit", 0.0),
            }
            explanation = explain(detailed_factors, product, profile)
            items.append(self._to_result_item(product, score, rank_pos, explanation))
        return items

    def compare(
        self, query: str, user_profile: dict | None, limit: int = 20
    ) -> tuple[list[SearchResultItem], list[SearchResultItem]]:
        """Run baseline and personalized searches, return both result sets."""
        baseline = self.search(query, "baseline", user_profile, limit)
        personalized = self.search(query, "personalized", user_profile, limit)
        return baseline, personalized

    def _to_result_item(
        self,
        product: dict,
        score: float,
        rank: int,
        explanation: SearchExplanation,
    ) -> SearchResultItem:
        return SearchResultItem(
            id=product["id"],
            name=product["name"],
            category=product["category"],
            brand=product["brand"],
            price=product["price"],
            currency=product.get("currency", "RUB"),
            description=product["description"],
            specs=product.get("specs", {}),
            score=round(score, 4),
            rank=rank,
            explanation=explanation,
        )
