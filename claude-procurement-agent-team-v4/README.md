# Claude Procurement Search Agent Team — v4 Ultra-Strict

This bundle configures Claude Code as a coordinated product team for building a **complete, production-grade personalized procurement search system**.

It is intentionally stricter than a demo-oriented setup. The team is expected to deliver a coherent working product with real implementation, verification, evaluation, and packaging.

## Included
- `CLAUDE.md` — always-on operating contract and release bar
- `PROJECT_BRIEF.md` — detailed product brief
- `.claude/agents/` — specialized subagents with role-specific checklists
- `.claude/skills/procurement-search-builder/SKILL.md` — high-level skill entrypoint

## Recommended usage
1. Copy this bundle into the repository root.
2. Start Claude Code in the project root.
3. Use one of these patterns:
   - Natural language: `Build the production-grade personalized procurement search product using the project brief.`
   - Skill invocation: `/procurement-search-builder`
   - Coordinator-led run: `claude --agent project-lead`

## Team
- `project-lead` — overall orchestration, sequencing, closure
- `solution-architect` — architecture, boundaries, integration design
- `product-manager` — scope, milestones, acceptance criteria
- `product-designer` — UX, visual system, layout, microcopy
- `frontend-engineer` — implemented UI, states, interactions
- `backend-engineer` — APIs, contracts, validation, profile flows
- `ranking-engineer` — retrieval, reranking, explainability, metrics behavior
- `data-evaluation-engineer` — scenario data, synthetic data, evaluation outputs
- `integration-engineer` — cross-layer wiring, types/contracts alignment, end-to-end fit
- `platform-devops-engineer` — scripts, env, CI/CD readiness, build reliability
- `security-performance-reviewer` — robustness, validation, accessibility and perf sanity
- `docs-release-manager` — README, architecture, demo, evaluation, QA, release packaging
- `qa-demo-reviewer` — operator-style verification and demo hardening
- `release-gatekeeper` — final completion audit and veto on incomplete delivery

## Philosophy
This package is built around a simple rule:
**no partial completion is allowed to masquerade as a finished product.**

Each agent is expected to:
- make concrete file changes when needed
- report changed files
- report verification steps
- state unresolved risks explicitly
- avoid claiming done based on advice alone

## Primary entrypoint
Use:

`/procurement-search-builder`

or

`claude --agent project-lead`

when you want Claude to behave like a small engineering and design organization rather than a single assistant.
