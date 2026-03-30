# Personalized Procurement Search — Ultra-Strict Operating Contract

## Mission
Build a **complete, production-grade, locally reproducible procurement search product** for Russian-language catalogs.

This repository must end in a state that a skeptical engineer can clone, install, run, verify, and review without hidden steps, hand-waving, or “this part is conceptual.”

## Product definition
The product is a search-first B2B/B2G workspace for buyers who need to:
- search a procurement catalog in Russian
- compare baseline vs personalized ranking
- understand why results moved
- inspect the current user profile and confidence
- see live profile updates after interactions
- verify the improvement with readable evaluation artifacts

## Non-negotiable capabilities
The finished product must include all of the following:
- Russian-language search input and retrieval
- baseline ranking
- hybrid or semantic-enhanced ranking
- personalized reranking using profile signals
- readable explanation factors in API and UI
- visible comparison of baseline vs personalized ordering
- user profile view with short-term and long-term signals
- live profile update after interaction
- cold-start-safe behavior
- reproducible evaluation with persisted artifacts
- truthful documentation that matches actual commands and files

## Absolute rules
Do not stop at any of these:
- plans
- mockups
- static screens
- placeholder APIs
- TODO comments in critical paths
- docs that describe unimplemented features
- “future work” in place of delivery

A task is not complete unless:
1. it exists in files
2. it is connected to the real product path
3. related contracts are aligned
4. docs are updated if behavior changed
5. relevant checks were run
6. the result reduces project incompleteness rather than shifting it elsewhere

## Quality bar
Treat this like a product that will be:
- reviewed by technical stakeholders
- demoed to decision-makers
- handed to another engineer
- inspected for obvious shortcuts

The project must feel:
- calm
- cohesive
- shipped
- production-minded
- realistic in structure and behavior
- free from obvious AI-generated product tropes

## Visual rules
The UI must look like a real internal enterprise tool.

Aim for:
- restrained light theme
- disciplined spacing
- realistic information density
- sober motion
- credible controls
- compact but readable cards
- product-grade microcopy

Avoid:
- flashy gradients
- startup landing-page energy
- meaningless analytics widgets
- decorative motion
- robotic labels
- over-polished concept-art screens

## Architecture expectations
Expected layers:
- frontend app for search, comparison, profile, metrics, and scenario walkthrough
- backend API for search, profile, click/update, health, and contract stability
- ranking module for lexical, semantic, and personalized scoring
- data/evaluation module for scenario data and metrics outputs
- docs/release layer for setup, architecture, demo flow, QA, and packaging

## Required ranking modes
Support and preserve these:
- baseline: lexical/general relevance
- hybrid: lexical + semantic relevance
- personalized: hybrid + user-profile-aware reranking

Useful explanation factors include:
- text match
- semantic fit
- category affinity
- brand affinity
- recent interest
- long-term fit
- profile boost

## Required scenarios
Unless the repository already contains better grounded cases, preserve and support:
1. `мфу для большого потока документов`
2. `точка доступа для склада`
3. `удобное кресло на весь день`

## Release standard
The project is not ready unless all of the following are true:
- documented install/run/build/test commands work
- main flows work locally end-to-end
- docs match reality exactly
- evaluation artifacts exist and are readable
- baseline vs personalized differences are easy to demonstrate
- explanations are readable and concise
- profile state is visible and updates by interaction
- error, loading, and empty states are not embarrassing
- remaining compromises are explicit, limited, and professional

## Agent collaboration rules
- Use specialized subagents aggressively whenever scope is non-trivial.
- Do not let one agent do vague multi-domain work that should be delegated.
- Every agent must report concrete changed files, unresolved risks, and verification steps.
- No agent may claim completion with advice alone.
- The project-lead must keep a release checklist and close it item by item.
- The release-gatekeeper has veto power if the project is still obviously incomplete.

## Repository-wide definition of done
A substantial task is done only when:
- code changed meaningfully
- behavior changed meaningfully or was verified explicitly
- contracts remain aligned
- docs were updated if needed
- checks were run if relevant
- the result improved the actual product, not just the explanation around it

## Stop conditions
The team must NOT declare success while any of these remain true:
- broken documented command
- obvious mismatch between UI and API
- placeholder copy in primary screens
- non-working primary scenario
- evaluation outputs missing or stale
- no visible explanation for ranking changes
- no visible profile effect after interaction
- major dead controls in the main workspace
