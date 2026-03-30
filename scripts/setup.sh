#!/usr/bin/env bash
set -euo pipefail

# Resolve project root (parent of scripts/)
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

# ── Color helpers ───────────────────────────────────────────────
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'
info()  { printf "${GREEN}[setup]${NC} %s\n" "$*"; }
warn()  { printf "${YELLOW}[setup]${NC} %s\n" "$*"; }
fail()  { printf "${RED}[setup]${NC} %s\n" "$*" >&2; exit 1; }

# ── Check Python ────────────────────────────────────────────────
info "Checking Python..."
if ! command -v python3 &>/dev/null; then
    fail "python3 not found. Install Python 3.10+ first."
fi
PY_VER=$(python3 -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")')
PY_MAJOR=$(echo "$PY_VER" | cut -d. -f1)
PY_MINOR=$(echo "$PY_VER" | cut -d. -f2)
if [ "$PY_MAJOR" -lt 3 ] || { [ "$PY_MAJOR" -eq 3 ] && [ "$PY_MINOR" -lt 10 ]; }; then
    fail "Python 3.10+ required, found $PY_VER"
fi
info "Python $PY_VER OK"

# ── Check Node ──────────────────────────────────────────────────
info "Checking Node.js..."
if ! command -v node &>/dev/null; then
    fail "node not found. Install Node.js 18+ first."
fi
NODE_VER=$(node -v | sed 's/v//')
NODE_MAJOR=$(echo "$NODE_VER" | cut -d. -f1)
if [ "$NODE_MAJOR" -lt 18 ]; then
    fail "Node.js 18+ required, found $NODE_VER"
fi
info "Node.js $NODE_VER OK"

# ── Python venv ─────────────────────────────────────────────────
if [ ! -d "venv" ]; then
    info "Creating Python virtual environment..."
    python3 -m venv venv
else
    info "Virtual environment already exists."
fi

info "Activating venv and installing Python dependencies..."
source venv/bin/activate
pip install --quiet --upgrade pip
pip install --quiet -r backend/requirements.txt
info "Python dependencies installed."

# ── Node dependencies ───────────────────────────────────────────
info "Installing frontend dependencies..."
cd frontend
npm install --silent
cd "$PROJECT_ROOT"
info "Frontend dependencies installed."

# ── Done ────────────────────────────────────────────────────────
echo ""
info "=========================================="
info "  Setup complete!"
info "  Run 'make run' or './scripts/run.sh'"
info "=========================================="
