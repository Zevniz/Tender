.PHONY: setup run stop evaluate demo build clean help

PROJECT_ROOT := $(dir $(abspath $(lastword $(MAKEFILE_LIST))))

help: ## Show this help
	@printf "\033[1mProcurement Search — available targets:\033[0m\n\n"
	@grep -E '^[a-zA-Z_-]+:.*##' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*##"}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'
	@echo ""

setup: ## Install all dependencies (Python + Node)
	@bash $(PROJECT_ROOT)scripts/setup.sh

run: ## Start backend (port 8000) and frontend (port 5173)
	@bash $(PROJECT_ROOT)scripts/run.sh

stop: ## Kill running backend and frontend processes
	@echo "Stopping backend..."
	@-pkill -f "uvicorn backend.main:app" 2>/dev/null || true
	@echo "Stopping frontend..."
	@-pkill -f "vite" 2>/dev/null || true
	@echo "Done."

evaluate: ## Run evaluation pipeline and print metrics
	@bash $(PROJECT_ROOT)scripts/evaluate.sh

demo: ## Run interactive demo through all scenarios
	@bash $(PROJECT_ROOT)scripts/demo.sh

build: ## Build frontend production bundle
	@echo "Building frontend..."
	@cd $(PROJECT_ROOT)frontend && npm run build
	@echo "Build output in frontend/dist/"

clean: ## Remove venv, node_modules, dist, __pycache__
	@echo "Cleaning..."
	@rm -rf $(PROJECT_ROOT)venv
	@rm -rf $(PROJECT_ROOT)frontend/node_modules
	@rm -rf $(PROJECT_ROOT)frontend/dist
	@find $(PROJECT_ROOT) -type d -name '__pycache__' -exec rm -rf {} + 2>/dev/null || true
	@echo "Clean complete."
