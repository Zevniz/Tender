# Architecture

## System overview

```
+-----------------------------------------------------+
|                   Browser (5173)                     |
|  SearchWorkspace | ComparisonView | ProfilePanel     |
|  MetricsView     | ScenarioWalkthrough               |
+-------------------------+---------------------------+
                          | HTTP (JSON)
                          v
+-----------------------------------------------------+
|                FastAPI Backend (8000)                 |
|  /api/search  /api/search/compare  /api/interactions |
|  /api/users   /api/scenarios       /api/evaluation   |
+-----+----------+----------+----------+--------------+
      |          |          |          |
      v          v          v          v
  Ranking     Profile    Evaluation   Data
  Engine      Manager    Runner       (JSON)
      |          |          |
      v          |          v
  +--------+    |    +----------+
  |Lexical |    |    | Metrics  |
  |(BM25)  |    |    | nDCG,MRR |
  +--------+    |    | P@k,R@k  |
  |Semantic|    |    +----------+
  |(TF-IDF)|    |
  +--------+    |
  |Personal|<---+
  |(Rerank)|
  +--------+
```

## Layer descriptions

### Frontend (React + TypeScript + Vite)

Single-page application with tab-based navigation. Communicates with the
backend exclusively through JSON REST calls. Vite dev server proxies `/api`
requests to port 8000 during development. Components are function components
using React hooks. Styling is Tailwind CSS utility classes.

### Backend API (FastAPI)

Stateless HTTP layer. Routes are defined in `backend/api/routes.py`. Request
and response shapes are Pydantic models in `backend/models/schemas.py`.
Dependencies (ranking engine, profile manager, catalog) are injected at
startup via the FastAPI lifespan context.

### Ranking engine

Orchestrates three search modes:

- **Baseline** -- BM25-only lexical retrieval
- **Hybrid** -- weighted combination of BM25 (weight 0.4) and TF-IDF (weight 0.3), renormalized
- **Personalized** -- hybrid base scores plus profile-aware reranking boosts

Scores are min-max normalized before combination. The engine also produces
per-result explanations showing the contribution of each ranking factor.

### Profile manager

In-memory store loaded from `backend/data/users.json` at startup. Each profile
has short-term signals (recent queries, categories, brands) and long-term
signals (category/brand affinity weights, price sensitivity, quality
preference). Profiles update on each interaction using exponential moving
average with action-type weights: click (0.1), favorite (0.3), add-to-cart (0.5).
A confidence score grows with interactions and scales all personalization boosts.

### Data and evaluation

Static JSON files provide the catalog (64 products), user profiles (3 users),
and evaluation scenarios (3 scenarios with relevance judgments). The evaluation
runner executes all scenarios across all three ranking modes, computes IR
metrics, and saves results to `backend/evaluation/artifacts/eval_results.json`.

## Technology choices

| Component | Choice | Rationale |
|-----------|--------|-----------|
| API framework | FastAPI | Async, auto-generated OpenAPI docs, Pydantic integration |
| Lexical retrieval | rank-bm25 | Standard BM25 implementation, no external services |
| Semantic scoring | scikit-learn TF-IDF | Lightweight, no GPU or embedding model required |
| Frontend framework | React + Vite | Fast dev feedback loop, TypeScript support |
| Styling | Tailwind CSS | Utility-first, no custom CSS files to maintain |
| Data storage | JSON files | No database dependency, entire dataset fits in memory |

## Data flow: search request

```
1. User types query, selects mode, frontend sends POST /api/search
2. Route handler gets user profile from ProfileManager
3. RankingEngine.search() dispatched by mode:
   a. LexicalRanker.score() -- tokenize query, compute BM25 over catalog
   b. SemanticRanker.score() -- TF-IDF vectorize query, cosine similarity
   c. Scores normalized to [0, 1] range
   d. If hybrid/personalized: weighted combination of BM25 + TF-IDF
   e. If personalized: rerank() applies category, brand, recency, price boosts
4. Explainer builds factor breakdown for each result
5. Response returned as JSON with results, scores, explanations, timing
```

## Ranking pipeline detail

**Baseline:** BM25 scores only, normalized, sorted descending.

**Hybrid:** `score = BM25_norm * 0.571 + TF-IDF_norm * 0.429` (weights 0.4 and 0.3
renormalized to sum to 1).

**Personalized:** hybrid score plus profile boosts:
- Category affinity: up to 0.35 based on long-term category preferences
- Brand affinity: up to 0.25 based on long-term brand preferences
- Recency boost: up to 0.15 based on short-term category/brand/query overlap
- Price fit: up to 0.10 based on price sensitivity vs. product price

All boosts are scaled by the profile confidence score (0.0 to 1.0).

## Profile update flow

```
1. User clicks/favorites/add-to-cart on a product
2. Frontend sends POST /api/interactions
3. ProfileManager.update_from_interaction():
   a. Short-term: insert category, brand, query into recent lists (max 10)
   b. Long-term: exponential moving average update on category/brand weights
   c. Price sensitivity adjusted based on product price tier
   d. Confidence incremented by action_weight * 0.1
4. Next search uses updated profile for personalized reranking
```
