# API Reference

Base URL: `http://localhost:8000`

All bodies are JSON. Interactive Swagger docs are at `http://localhost:8000/docs`.

---

## GET /api/health

```bash
curl http://localhost:8000/api/health
```

Response: `{ "status": "ok", "version": "1.0.0" }`

---

## GET /api/users

```bash
curl http://localhost:8000/api/users
```

Response: `{ "users": [{ "id", "name", "role", "department" }, ...] }` -- returns all 3 users.

---

## GET /api/users/{user_id}/profile

```bash
curl http://localhost:8000/api/users/user_procurement_01/profile
```

Response:

```json
{
  "user_id": "user_procurement_01",
  "name": "Елена Петрова",
  "role": "Специалист по закупкам",
  "department": "Административный отдел",
  "short_term": {
    "recent_queries": ["мфу для офиса"],
    "recent_categories": ["Оргтехника"],
    "recent_brands": ["Kyocera"]
  },
  "long_term": {
    "preferred_categories": { "Оргтехника": 0.85 },
    "preferred_brands": { "Kyocera": 0.90 },
    "price_sensitivity": 0.6,
    "quality_preference": 0.8
  },
  "confidence": 0.85
}
```

---

## POST /api/search

Run a search query in one of three ranking modes.

**Request body:**

| Field   | Type   | Default    | Description                                       |
|---------|--------|------------|---------------------------------------------------|
| query   | string | required   | Search query text                                 |
| user_id | string | required   | User whose profile is used for reranking          |
| mode    | string | `"hybrid"` | `"baseline"`, `"hybrid"`, or `"personalized"`     |
| limit   | int    | `20`       | Maximum results                                   |

```bash
curl -X POST http://localhost:8000/api/search \
  -H "Content-Type: application/json" \
  -d '{"query": "мфу для офиса", "user_id": "user_procurement_01", "mode": "personalized", "limit": 10}'
```

Response:

```json
{
  "query": "мфу для офиса",
  "mode": "personalized",
  "user_id": "user_procurement_01",
  "results": [{
    "id": "mfp-001", "name": "Kyocera ECOSYS M3655idn",
    "category": "Оргтехника", "brand": "Kyocera",
    "price": 89500.0, "currency": "RUB",
    "description": "...", "specs": { ... },
    "score": 0.9312, "rank": 1,
    "explanation": {
      "factors": [
        { "name": "BM25", "value": 0.85, "label": "Лексическое совпадение" },
        { "name": "category_affinity", "value": 0.25, "label": "Предпочтение категории" }
      ],
      "summary": "Высокое текстовое совпадение, усилено предпочтением категории"
    }
  }],
  "total_found": 10,
  "timing_ms": 12.45
}
```

---

## POST /api/search/compare

Run baseline and personalized searches side by side with rank movement data.

**Request body:**

| Field   | Type   | Default  | Description                         |
|---------|--------|----------|-------------------------------------|
| query   | string | required | Search query text                   |
| user_id | string | required | User whose profile drives reranking |
| limit   | int    | `20`     | Maximum results per mode            |

```bash
curl -X POST http://localhost:8000/api/search/compare \
  -H "Content-Type: application/json" \
  -d '{"query": "точка доступа для склада", "user_id": "user_it_admin_01", "limit": 10}'
```

Response:

```json
{
  "query": "...", "user_id": "...",
  "baseline": { "...SearchResponse..." },
  "personalized": { "...SearchResponse..." },
  "movements": [{
    "product_id": "mfp-001", "product_name": "Kyocera ECOSYS M3655idn",
    "baseline_rank": 3, "personalized_rank": 1, "delta": 2, "direction": "up"
  }],
  "timing_ms": 25.12
}
```

`movements` is sorted by absolute delta. `direction` is `"up"`, `"down"`, or `"same"`.

---

## POST /api/interactions

Record a user interaction and update the user's profile in memory.

**Request body:**

| Field      | Type   | Description                                    |
|------------|--------|------------------------------------------------|
| user_id    | string | User performing the action                     |
| product_id | string | Product being interacted with                  |
| action     | string | `"click"`, `"favorite"`, or `"add_to_cart"`    |
| query      | string | The search query that led to this interaction  |

```bash
curl -X POST http://localhost:8000/api/interactions \
  -H "Content-Type: application/json" \
  -d '{"user_id": "user_procurement_01", "product_id": "mfp-001", "action": "click", "query": "мфу для офиса"}'
```

Response: `{ "success": true, "profile_updated": true, "updated_signals": ["recent_categories", "preferred_categories", "confidence"] }`

---

## GET /api/scenarios

List all evaluation scenarios.

```bash
curl http://localhost:8000/api/scenarios
```

Response: `{ "scenarios": [{ "id", "name", "query", "description", "user_id" }, ...] }` -- returns all 3 scenarios.

---

## GET /api/evaluation/results

Get the most recent evaluation results. Runs evaluation on the fly if no artifact exists.

```bash
curl http://localhost:8000/api/evaluation/results
```

Response contains per-scenario metrics for all three modes plus summary lifts.

---

## POST /api/evaluation/run

Run the full evaluation pipeline and save results to
`backend/evaluation/artifacts/eval_results.json`.

```bash
curl -X POST http://localhost:8000/api/evaluation/run
```

Response: `{ "status": "completed", "artifact_path": "backend/evaluation/artifacts/eval_results.json" }`
