# Evaluation

## Metrics

The evaluation pipeline computes four standard information retrieval metrics:

- **nDCG@10** -- Normalized Discounted Cumulative Gain at rank 10. Measures
  ranking quality with position-aware weighting: relevant results ranked higher
  contribute more.
- **MRR** -- Mean Reciprocal Rank. The reciprocal of the rank position of the
  first relevant result. 1.0 means the first result is relevant.
- **Precision@5** -- Fraction of the top 5 results that are relevant.
- **Recall@10** -- Fraction of all relevant products that appear in the top 10.

## How evaluation works

Each scenario in `backend/data/scenarios.json` defines a query, a user, and a
list of relevant product IDs (human-judged). The evaluation runner:

1. Loads all 3 scenarios.
2. For each scenario, runs the query in all 3 modes (baseline, hybrid, personalized)
   using the associated user's profile.
3. Computes all 4 metrics by comparing ranked result IDs against relevant IDs.
4. Computes lift: `(personalized - baseline) / baseline` for nDCG and MRR.
5. Saves results to `backend/evaluation/artifacts/eval_results.json`.

## How to run

From the command line:

```bash
make evaluate
```

Or via the API while the server is running:

```bash
curl -X POST http://localhost:8000/api/evaluation/run
curl http://localhost:8000/api/evaluation/results | python -m json.tool
```

Or from the frontend: open the Evaluation/Metrics tab and click "Run evaluation".

## Interpreting results

- All metrics are in the range [0.0, 1.0]. Higher is better.
- Lift values show the relative improvement of personalized over baseline.
  Positive lift means personalization improved ranking; negative means it did not.
- With the default 3 scenarios and pre-configured user profiles, baseline
  performance is already high because the catalog is small and queries are
  well-matched. Personalization impact becomes more visible after user
  interactions shift the profile away from defaults.
