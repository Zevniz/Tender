#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

BASE_URL="http://localhost:8000"

RED='\033[0;31m'; GREEN='\033[0;32m'; CYAN='\033[0;36m'; BOLD='\033[1m'; NC='\033[0m'
info() { printf "${GREEN}[eval]${NC} %s\n" "$*"; }
fail() { printf "${RED}[eval]${NC} %s\n" "$*" >&2; exit 1; }

STARTED_BACKEND=false
BACKEND_PID=""

cleanup() {
    if [ "$STARTED_BACKEND" = true ] && [ -n "$BACKEND_PID" ]; then
        kill "$BACKEND_PID" 2>/dev/null && info "Stopped temporary backend."
    fi
}
trap cleanup EXIT

# ── Check if backend is already running, start if not ───────────
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/health" 2>/dev/null || echo "000")
if [ "$HTTP_CODE" != "200" ]; then
    info "Backend not running. Starting temporarily..."
    if [ ! -d "venv" ]; then
        fail "venv not found. Run 'make setup' first."
    fi
    source venv/bin/activate
    python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 &
    BACKEND_PID=$!
    STARTED_BACKEND=true
    for _ in $(seq 1 30); do
        if curl -s "$BASE_URL/api/health" >/dev/null 2>&1; then break; fi
        sleep 0.5
    done
    HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/health" 2>/dev/null || echo "000")
    if [ "$HTTP_CODE" != "200" ]; then
        fail "Backend failed to start."
    fi
fi
info "Backend is healthy."

# ── Run evaluation ──────────────────────────────────────────────
info "Running evaluation pipeline..."
RUN_RESP=$(curl -s -X POST "$BASE_URL/api/evaluation/run")
STATUS=$(echo "$RUN_RESP" | python3 -c "import sys,json; print(json.load(sys.stdin).get('status','unknown'))" 2>/dev/null || echo "unknown")
if [ "$STATUS" != "completed" ]; then
    fail "Evaluation run returned status: $STATUS"
fi
info "Evaluation completed."

# ── Fetch results ───────────────────────────────────────────────
info "Fetching results..."
RESULTS=$(curl -s "$BASE_URL/api/evaluation/results")

# ── Save to file ────────────────────────────────────────────────
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
RESULTS_DIR="$PROJECT_ROOT/evaluation/results"
mkdir -p "$RESULTS_DIR"
OUTFILE="$RESULTS_DIR/eval_${TIMESTAMP}.json"
echo "$RESULTS" | python3 -m json.tool > "$OUTFILE"
info "Results saved to $OUTFILE"

# ── Print formatted table ──────────────────────────────────────
echo ""
printf "${BOLD}${CYAN}╔══════════════════════════════════════════════════════════════════════╗${NC}\n"
printf "${BOLD}${CYAN}║                       EVALUATION RESULTS                             ║${NC}\n"
printf "${BOLD}${CYAN}╚══════════════════════════════════════════════════════════════════════╝${NC}\n"
echo ""

echo "$RESULTS" | python3 -c "
import sys, json

data = json.load(sys.stdin)
scenarios = data.get('scenarios', [])
summary = data.get('summary', {})

header = f\"{'Scenario':<35} {'Mode':<15} {'nDCG@10':>8} {'MRR':>8} {'P@5':>8} {'R@10':>8}\"
sep = '-' * len(header)

print(header)
print(sep)

for s in scenarios:
    first = True
    for mode in ['baseline', 'personalized']:
        m = s.get('metrics', {}).get(mode, {})
        label = s['scenario_id'][:33] if first else ''
        print(f\"{label:<35} {mode:<15} {m.get('ndcg_10',0):>8.4f} {m.get('mrr',0):>8.4f} {m.get('precision_5',0):>8.4f} {m.get('recall_10',0):>8.4f}\")
        first = False
    imp = s.get('improvement', {})
    print(f\"{'  -> lift':<35} {'':>15} {imp.get('ndcg_lift',0):>+8.4f} {imp.get('mrr_lift',0):>+8.4f}\")
    print(sep)

print()
print(f\"Average nDCG lift : {summary.get('avg_ndcg_lift', 0):+.4f}\")
print(f\"Average MRR lift  : {summary.get('avg_mrr_lift', 0):+.4f}\")
"

echo ""
info "Done."
