# Procurement Search -- Personalized Product Retrieval

A full-stack personalized procurement search system that combines BM25 lexical
retrieval with TF-IDF semantic scoring and profile-aware reranking. The system
serves 64 Russian-language products across five procurement categories, adapts
ranking to individual user preferences, and provides side-by-side comparison of
baseline versus personalized results with per-result explainability.

## Quick start

```bash
git clone <repo-url> && cd Tender
make setup        # creates venv, installs Python and Node dependencies
make run          # starts backend (port 8000) and frontend (port 5173)
# open http://localhost:5173
```

## Features

- Hybrid ranking: BM25 lexical + TF-IDF semantic scoring with configurable weights
- Profile-aware reranking: category affinity, brand affinity, recency boost, price fit
- Per-result explainability: every search result includes a factor breakdown
- Side-by-side comparison view: baseline vs. personalized with rank movement indicators
- Interactive profile updates: click, favorite, and add-to-cart actions update user profiles
- Evaluation pipeline: nDCG@10, MRR, Precision@5, Recall@10 across 3 demo scenarios
- Three pre-configured user profiles with distinct procurement roles

## Project structure

```
Tender/
  backend/
    main.py                 FastAPI application entry point
    config.py               Central configuration (weights, ports, paths)
    api/routes.py           All REST endpoints
    models/schemas.py       Pydantic request/response models
    ranking/
      engine.py             Orchestrates baseline, hybrid, personalized modes
      lexical.py            BM25 scorer (rank_bm25)
      semantic.py           TF-IDF scorer (scikit-learn)
      personalized.py       Profile-aware reranking with factor breakdown
      explainer.py          Builds human-readable explanations per result
    profile/manager.py      In-memory profile store with interaction updates
    evaluation/
      metrics.py            nDCG, MRR, Precision@k, Recall@k implementations
      runner.py             Runs all scenarios, computes metrics, saves artifacts
      artifacts/            Evaluation result JSON files
    data/
      catalog.json          64 products across 5 categories
      scenarios.json        3 evaluation scenarios with relevance judgments
      users.json            3 user profiles with short-term and long-term signals
  frontend/
    src/
      App.tsx               Main application shell with tab navigation
      api/client.ts         API client for all backend endpoints
      components/
        SearchWorkspace.tsx  Primary search interface
        ComparisonView.tsx   Side-by-side baseline vs. personalized
        ProfilePanel.tsx     User profile viewer
        MetricsView.tsx      Evaluation metrics display
        ScenarioWalkthrough.tsx  Guided demo scenarios
        ResultCard.tsx       Single search result with explanation
        SearchBar.tsx        Query input with mode selector
        UserSelector.tsx     User switcher
        RankingModeSwitch.tsx  Baseline/hybrid/personalized toggle
        ExplanationBadge.tsx Factor visualization
      hooks/                Custom React hooks
      types/                TypeScript type definitions
      styles/               Tailwind CSS entry point
  scripts/
    setup.sh               Install all dependencies
    run.sh                 Start backend and frontend together
    evaluate.sh            Run evaluation pipeline and print results
    demo.sh                Interactive CLI demo through all 3 scenarios
  Makefile                 Convenience targets for all operations
```

## Commands

| Command          | Description                                         |
|------------------|-----------------------------------------------------|
| `make help`      | Show all available targets                          |
| `make setup`     | Create venv, install Python and Node dependencies   |
| `make run`       | Start backend (8000) and frontend (5173) together   |
| `make stop`      | Kill running backend and frontend processes         |
| `make evaluate`  | Run evaluation pipeline, print metric results       |
| `make demo`      | Run interactive CLI demo through all scenarios      |
| `make build`     | Production build of the frontend                    |
| `make clean`     | Remove venv, node_modules, dist, and caches         |

## Demo scenarios

| Scenario | User | Query |
|----------|------|-------|
| High-volume MFP | Елена Петрова (Специалист по закупкам) | мфу для большого потока документов |
| Warehouse access point | Дмитрий Козлов (Системный администратор) | точка доступа для склада |
| All-day ergonomic chair | Ольга Сидорова (Офис-менеджер) | удобное кресло на весь день |

Each scenario has a predefined set of relevant product IDs used for metric evaluation.

## Technology stack

**Backend:** Python 3.12, FastAPI, uvicorn, Pydantic, rank-bm25, scikit-learn, NumPy

**Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide icons

**Ranking:** BM25 (lexical) + TF-IDF cosine similarity (semantic) + profile-based reranking

**Data:** 64 products, 3 user profiles, 3 evaluation scenarios -- all in JSON files

**Evaluation:** nDCG@10, MRR, Precision@5, Recall@10
