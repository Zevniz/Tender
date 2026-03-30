# QA Checklist

Verify each item before release.

## Backend

- [ ] `python -m uvicorn backend.main:app` starts without errors
- [ ] GET /api/health returns `{"status": "ok", "version": "1.0.0"}`
- [ ] GET /api/users returns 3 users
- [ ] GET /api/users/user_procurement_01/profile returns full profile with short-term and long-term data
- [ ] POST /api/search with mode "baseline" returns scored results
- [ ] POST /api/search with mode "hybrid" returns scored results
- [ ] POST /api/search with mode "personalized" returns scored results with explanation factors
- [ ] POST /api/search/compare returns baseline, personalized, and movements
- [ ] POST /api/interactions with action "click" returns success and updated signals
- [ ] POST /api/interactions with action "favorite" updates profile
- [ ] POST /api/interactions with action "add_to_cart" updates profile
- [ ] GET /api/scenarios returns 3 scenarios
- [ ] POST /api/evaluation/run completes and saves artifact
- [ ] GET /api/evaluation/results returns metrics for all scenarios
- [ ] Invalid mode in /api/search returns 400
- [ ] Invalid product_id in /api/interactions returns 404

## Frontend

- [ ] `npm run dev` starts Vite dev server on port 5173
- [ ] `npm run build` completes without TypeScript or build errors
- [ ] User selector shows all 3 users
- [ ] Search bar accepts query and triggers search
- [ ] Ranking mode switch toggles between baseline, hybrid, personalized
- [ ] Result cards display name, category, brand, price, score, explanation
- [ ] Comparison view shows two columns with rank movement indicators
- [ ] Profile panel displays short-term and long-term signals
- [ ] Clicking a result sends interaction and profile updates visually
- [ ] Evaluation tab displays metrics table after running evaluation

## Integration

- [ ] Frontend proxies /api requests to backend (Vite config)
- [ ] CORS allows requests from localhost:5173
- [ ] Timing header X-Response-Time-Ms is present on responses
- [ ] Search results are consistent between direct API calls and frontend display

## Data

- [ ] catalog.json contains 64 products
- [ ] catalog.json covers all 5 categories
- [ ] scenarios.json contains 3 scenarios with valid relevant_product_ids
- [ ] users.json contains 3 user profiles with non-empty long-term preferences
- [ ] All relevant_product_ids in scenarios exist in catalog.json

## Documentation

- [ ] README.md quick start commands work end to end
- [ ] All file paths in docs match actual project structure
- [ ] API examples in docs/API.md return expected response shapes
- [ ] make setup / make run / make evaluate all execute successfully
