"""BM25 lexical retrieval for Russian procurement text."""

from __future__ import annotations

import re
from rank_bm25 import BM25Okapi


# Basic Russian suffix stemming (covers common noun/adj/verb endings)
_SUFFIXES = sorted(
    [
        "ость", "ност", "ами", "ями", "ого", "ему",
        "ние", "ция", "ски", "ных", "ные", "ной",
        "ный", "ная", "ное", "ому", "ыми", "ими",
        "ием", "ием", "ать", "ять", "ить", "ова",
        "ева", "ств", "ным", "его", "ной", "ому",
        "ах", "ях", "ов", "ев", "ей", "ий",
        "ый", "ая", "ое", "ие", "ые", "ом",
        "ем", "ам", "ям", "ой", "ей", "ую",
        "юю", "ён", "ен", "ан", "он",
    ],
    key=len,
    reverse=True,
)


def tokenize(text: str) -> list[str]:
    """Tokenize Russian text: lowercase, strip punctuation, basic stem."""
    text = text.lower()
    text = re.sub(r"[^\w\s]", " ", text)
    tokens = text.split()
    stemmed: list[str] = []
    for tok in tokens:
        if len(tok) <= 3:
            stemmed.append(tok)
            continue
        for suf in _SUFFIXES:
            if tok.endswith(suf) and len(tok) - len(suf) >= 3:
                tok = tok[: -len(suf)]
                break
        stemmed.append(tok)
    return stemmed


class LexicalRanker:
    """BM25-based lexical retrieval over product corpus."""

    def __init__(self, products: list[dict]) -> None:
        self._products = products
        self._corpus: list[list[str]] = []
        self._build_index()

    def _build_index(self) -> None:
        for p in self._products:
            doc_text = " ".join(
                [
                    p["name"],
                    p["description"],
                    p.get("category", ""),
                    p.get("subcategory", ""),
                    p.get("brand", ""),
                    " ".join(p.get("tags", [])),
                ]
            )
            self._corpus.append(tokenize(doc_text))
        self._bm25 = BM25Okapi(self._corpus)

    def score(self, query: str) -> list[tuple[dict, float]]:
        """Return all products scored by BM25 relevance."""
        query_tokens = tokenize(query)
        raw_scores = self._bm25.get_scores(query_tokens)
        results: list[tuple[dict, float]] = []
        for idx, s in enumerate(raw_scores):
            results.append((self._products[idx], float(s)))
        return results
