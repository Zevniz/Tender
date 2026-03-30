"""TF-IDF based semantic similarity for Russian procurement text."""

from __future__ import annotations

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


class SemanticRanker:
    """TF-IDF + cosine similarity ranker over product corpus."""

    def __init__(self, products: list[dict]) -> None:
        self._products = products
        self._vectorizer: TfidfVectorizer | None = None
        self._tfidf_matrix = None
        self._build_index()

    def _product_text(self, p: dict) -> str:
        parts = [
            p["name"],
            p["description"],
            p.get("category", ""),
            p.get("subcategory", ""),
            p.get("brand", ""),
            " ".join(p.get("tags", [])),
            " ".join(f"{k} {v}" for k, v in p.get("specs", {}).items()),
        ]
        return " ".join(parts).lower()

    def _build_index(self) -> None:
        corpus = [self._product_text(p) for p in self._products]
        self._vectorizer = TfidfVectorizer(
            analyzer="word",
            ngram_range=(1, 2),
            max_features=10000,
            sublinear_tf=True,
        )
        self._tfidf_matrix = self._vectorizer.fit_transform(corpus)

    def score(self, query: str) -> list[tuple[dict, float]]:
        """Return all products scored by TF-IDF cosine similarity."""
        query_vec = self._vectorizer.transform([query.lower()])
        similarities = cosine_similarity(query_vec, self._tfidf_matrix).flatten()
        results: list[tuple[dict, float]] = []
        for idx, sim in enumerate(similarities):
            results.append((self._products[idx], float(sim)))
        return results
