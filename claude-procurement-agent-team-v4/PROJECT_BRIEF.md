# Project Brief — Ultra-Strict Production Build

## One-sentence summary
Build a complete full-stack enterprise procurement search product that combines lexical retrieval, semantic relevance, and user-profile-aware reranking to produce more useful results for a specific buyer.

## What this product is
This is a **search workspace**, not a marketplace, not a chatbot, and not a generic dashboard.

A user enters a query in Russian. The system retrieves relevant products, compares baseline and personalized ordering, explains why items moved, and updates the user profile after interactions.

## Problem statement
Ordinary catalog search returns the same ordering to everyone. In procurement environments that is often wrong because buyers differ by:
- operational context
- recurring categories
- preferred brands
- recent intent
- long-term buying patterns
- acceptable trade-offs between cost and suitability

The product must make that difference visible and actionable.

## User value
The product should help a buyer:
- find relevant products faster
- trust why an item moved up or down
- understand how profile context changes ordering
- avoid black-box ranking behavior
- compare default ordering with tailored ordering in a single workspace

## Product story
A user enters a query such as:
- `мфу для большого потока документов`
- `точка доступа для склада`
- `удобное кресло на весь день`

The product should immediately show:
- baseline ordering
- personalized ordering
- position movement
- explanation factors
- current profile context

A follow-up interaction should visibly update profile state and reinforce that the system adapts.

## Core product areas
The finished product should contain:
- search workspace
- user selector
- ranking mode switch
- filter controls
- result cards
- comparison view
- profile rail or panel
- metrics / evaluation view
- demo or scenario walkthrough view
- robust docs and release materials

## Design standard
The interface should feel like a mature internal enterprise tool.

Required qualities:
- calm
- credible
- dense but breathable
- consistent
- shipped-looking
- presentation-quality without theatrical styling

Avoid:
- decorative gradients
- placeholder-heavy UI
- concept-only layouts
- generic dashboard tropes
- robotic or filler microcopy

## Technical expectations
The result should be a complete project, not a shell.

Expected layers:
- frontend app with real product states
- backend API with stable contracts
- ranking logic with explainability
- scenario data / evaluation pipeline
- reproducible scripts and environment handling
- release-quality docs

## Explainability standard
Ranking changes must be explainable in short product language.

Useful factors:
- text match
- semantic fit
- category affinity
- brand affinity
- recent behavior
- long-term profile fit
- profile boost

These should appear where useful in both API and UI.

## Evaluation standard
The project should compare:
- baseline
- hybrid
- personalized

Preferred metrics:
- nDCG@10
- MRR
- Precision@5
- Recall@10
- simulated CTR

Artifacts should show what improved, what stayed flat, and what trade-offs remain.

## Acceptance criteria
The project is complete only when:
- the app can be installed and run from documented commands
- API and UI are aligned
- main scenarios work end-to-end
- profile update behavior is visible
- ranking explanations are readable
- evaluation artifacts exist and are current
- docs are truthful and current
- remaining compromises are explicit and limited

## Required team roles
- project-lead
- solution-architect
- product-manager
- product-designer
- frontend-engineer
- backend-engineer
- ranking-engineer
- data-evaluation-engineer
- integration-engineer
- platform-devops-engineer
- security-performance-reviewer
- docs-release-manager
- qa-demo-reviewer
- release-gatekeeper

## Final outcome target
The result must feel like a real, complete, internal procurement product that can be run, inspected, demoed, and defended without hand-waving.
