#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

RED='\033[0;31m'; GREEN='\033[0;32m'; CYAN='\033[0;36m'; NC='\033[0m'
info() { printf "${GREEN}[run]${NC} %s\n" "$*"; }

BACKEND_PID=""
FRONTEND_PID=""

cleanup() {
    echo ""
    info "Shutting down..."
    [ -n "$BACKEND_PID" ]  && kill "$BACKEND_PID"  2>/dev/null && info "Backend stopped."
    [ -n "$FRONTEND_PID" ] && kill "$FRONTEND_PID" 2>/dev/null && info "Frontend stopped."
    exit 0
}
trap cleanup SIGINT SIGTERM

# ── Activate venv ───────────────────────────────────────────────
if [ ! -d "venv" ]; then
    echo "${RED}[run]${NC} venv not found. Run 'make setup' first." >&2
    exit 1
fi
source venv/bin/activate

# ── Start backend ───────────────────────────────────────────────
info "Starting backend on http://localhost:8000 ..."
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!

# ── Start frontend ──────────────────────────────────────────────
info "Starting frontend on http://localhost:5173 ..."
cd frontend && npm run dev &
FRONTEND_PID=$!
cd "$PROJECT_ROOT"

# ── Print URLs ──────────────────────────────────────────────────
echo ""
printf "${CYAN}──────────────────────────────────────────${NC}\n"
printf "${CYAN}  Frontend : ${NC}http://localhost:5173\n"
printf "${CYAN}  Backend  : ${NC}http://localhost:8000\n"
printf "${CYAN}  API docs : ${NC}http://localhost:8000/docs\n"
printf "${CYAN}──────────────────────────────────────────${NC}\n"
echo ""
info "Press Ctrl+C to stop both servers."

# ── Wait for both ───────────────────────────────────────────────
wait
