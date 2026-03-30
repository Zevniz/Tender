#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

BASE_URL="http://localhost:8000"

# ── Colors ──────────────────────────────────────────────────────
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
CYAN='\033[0;36m'; MAGENTA='\033[0;35m'; BOLD='\033[1m'; NC='\033[0m'

banner()  { printf "\n${BOLD}${CYAN}════════════════════════════════════════════════════════════════${NC}\n"; printf "${BOLD}${CYAN}  %s${NC}\n" "$*"; printf "${BOLD}${CYAN}════════════════════════════════════════════════════════════════${NC}\n\n"; }
section() { printf "${BOLD}${MAGENTA}── %s ──${NC}\n" "$*"; }
info()    { printf "${GREEN}[demo]${NC} %s\n" "$*"; }
fail()    { printf "${RED}[demo]${NC} %s\n" "$*" >&2; exit 1; }

# ── Check backend ───────────────────────────────────────────────
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/health" 2>/dev/null || echo "000")
if [ "$HTTP_CODE" != "200" ]; then
    fail "Backend not reachable at $BASE_URL. Start it with 'make run'."
fi
info "Backend is healthy."

# ── Fetch scenarios ─────────────────────────────────────────────
SCENARIOS=$(curl -s "$BASE_URL/api/scenarios")
NUM_SCENARIOS=$(echo "$SCENARIOS" | python3 -c "import sys,json; print(len(json.load(sys.stdin)['scenarios']))")
info "Found $NUM_SCENARIOS scenarios."

# ── Helper: print top-5 results as a table ──────────────────────
print_top5() {
    local json_data="$1"
    local mode="$2"
    echo "$json_data" | python3 -c "
import sys, json
data = json.load(sys.stdin)
results = data.get('results', [])[:5]
mode = '$mode'
print(f'  Top-5 ({mode}):')
print(f\"  {'#':<4} {'Score':>6} {'Name':<45} {'Brand':<15} {'Price':>10}\")
print(f\"  {'─'*4} {'─'*6} {'─'*45} {'─'*15} {'─'*10}\")
for r in results:
    name = r['name'][:43]
    brand = r['brand'][:13]
    print(f\"  {r['rank']:<4} {r['score']:>6.3f} {name:<45} {brand:<15} {r['price']:>10,.0f}\")
print()
"
}

# ── Helper: print rank movements ────────────────────────────────
print_movements() {
    local json_data="$1"
    echo "$json_data" | python3 -c "
import sys, json
data = json.load(sys.stdin)
movements = data.get('movements', [])[:8]
if not movements:
    print('  No rank movements.')
    return
up_arrow = '\033[0;32m▲\033[0m'
down_arrow = '\033[0;31m▼\033[0m'
same_sym = '\033[0;33m─\033[0m'
print(f\"  {'Product':<45} {'Base':>5} {'Pers':>5} {'Delta':>6}  Dir\")
print(f\"  {'─'*45} {'─'*5} {'─'*5} {'─'*6}  ───\")
for m in movements:
    name = m['product_name'][:43]
    d = m['direction']
    arrow = up_arrow if d == 'up' else (down_arrow if d == 'down' else same_sym)
    print(f\"  {name:<45} {m['baseline_rank']:>5} {m['personalized_rank']:>5} {m['delta']:>+6}  {arrow}\")
print()
"
}

# ── Run all 3 scenarios ─────────────────────────────────────────
banner "Procurement Search Demo"

for i in $(seq 0 $((NUM_SCENARIOS - 1))); do
    SCENARIO=$(echo "$SCENARIOS" | python3 -c "
import sys, json
s = json.load(sys.stdin)['scenarios'][$i]
print(f\"{s['id']}|{s['query']}|{s['user_id']}|{s['name']}\")
")
    SC_ID=$(echo "$SCENARIO" | cut -d'|' -f1)
    QUERY=$(echo "$SCENARIO" | cut -d'|' -f2)
    USER_ID=$(echo "$SCENARIO" | cut -d'|' -f3)
    SC_NAME=$(echo "$SCENARIO" | cut -d'|' -f4)

    banner "Scenario $((i+1)): $SC_NAME"
    info "Query:   $QUERY"
    info "User:    $USER_ID"
    echo ""

    # ── Step 1: Baseline search ─────────────────────────────────
    section "Step 1: Baseline Search"
    BASELINE=$(curl -s -X POST "$BASE_URL/api/search" \
        -H 'Content-Type: application/json' \
        -d "{\"query\":\"$QUERY\",\"user_id\":\"$USER_ID\",\"mode\":\"baseline\",\"limit\":10}")
    print_top5 "$BASELINE" "baseline"

    # ── Step 2: Personalized search ─────────────────────────────
    section "Step 2: Personalized Search"
    PERSONALIZED=$(curl -s -X POST "$BASE_URL/api/search" \
        -H 'Content-Type: application/json' \
        -d "{\"query\":\"$QUERY\",\"user_id\":\"$USER_ID\",\"mode\":\"personalized\",\"limit\":10}")
    print_top5 "$PERSONALIZED" "personalized"

    # ── Step 3: Compare & show rank differences ─────────────────
    section "Step 3: Rank Comparison"
    COMPARE=$(curl -s -X POST "$BASE_URL/api/search/compare" \
        -H 'Content-Type: application/json' \
        -d "{\"query\":\"$QUERY\",\"user_id\":\"$USER_ID\",\"limit\":10}")
    print_movements "$COMPARE"

    # ── Step 4: Record an interaction ───────────────────────────
    # Pick the top personalized result for the interaction
    TOP_PRODUCT=$(echo "$PERSONALIZED" | python3 -c "import sys,json; print(json.load(sys.stdin)['results'][0]['id'])")
    TOP_NAME=$(echo "$PERSONALIZED" | python3 -c "import sys,json; print(json.load(sys.stdin)['results'][0]['name'])")

    section "Step 4: Record Interaction"
    info "Action: click on '$TOP_NAME' ($TOP_PRODUCT)"
    INTERACT=$(curl -s -X POST "$BASE_URL/api/interactions" \
        -H 'Content-Type: application/json' \
        -d "{\"user_id\":\"$USER_ID\",\"product_id\":\"$TOP_PRODUCT\",\"action\":\"click\",\"query\":\"$QUERY\"}")
    UPDATED=$(echo "$INTERACT" | python3 -c "import sys,json; d=json.load(sys.stdin); print(', '.join(d.get('updated_signals',[])))")
    info "Profile updated signals: $UPDATED"
    echo ""

    # ── Step 5: Show profile update ─────────────────────────────
    section "Step 5: Profile After Interaction"
    PROFILE=$(curl -s "$BASE_URL/api/users/$USER_ID/profile")
    echo "$PROFILE" | python3 -c "
import sys, json
p = json.load(sys.stdin)
st = p['short_term']
lt = p['long_term']
print(f\"  Name:       {p['name']}\")
print(f\"  Role:       {p['role']}\")
print(f\"  Department: {p['department']}\")
print(f\"  Confidence: {p['confidence']:.2f}\")
print()
print(f'  Recent queries:    {st[\"recent_queries\"][:3]}')
print(f'  Recent categories: {st[\"recent_categories\"][:3]}')
print(f'  Recent brands:     {st[\"recent_brands\"][:3]}')
print()
cats = sorted(lt['preferred_categories'].items(), key=lambda x: -x[1])[:5]
brands = sorted(lt['preferred_brands'].items(), key=lambda x: -x[1])[:5]
if cats:
    print('  Top preferred categories:')
    for c, v in cats:
        print(f'    {c:<30} {v:.3f}')
if brands:
    print('  Top preferred brands:')
    for b, v in brands:
        print(f'    {b:<30} {v:.3f}')
print()
"
done

banner "Demo Complete"
info "Open http://localhost:5173 to explore the full UI."
