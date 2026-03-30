# Demo Guide

This guide walks through a live demonstration of the personalized procurement
search system. Start by running `make run` and opening http://localhost:5173.

## Scenario 1: High-volume MFP search

1. Select user **Елена Петрова** (Специалист по закупкам) in the user selector.
2. Enter query: **мфу для большого потока документов**
3. Run search in **baseline** mode. Note the top results and their order.
4. Switch to **personalized** mode. Observe that Kyocera and Canon devices
   are promoted because Elena's profile has strong affinity for these brands
   and the Оргтехника category.
5. Open the **Comparison** tab to see baseline vs. personalized side by side.
   Products with upward rank movement are highlighted.

## Scenario 2: Warehouse access point

1. Switch to user **Дмитрий Козлов** (Системный администратор).
2. Enter query: **точка доступа для склада**
3. In baseline mode, results are ordered purely by text relevance.
4. In personalized mode, MikroTik and Ubiquiti access points move up because
   Dmitry's profile shows high affinity for these brands and the Сетевое
   оборудование category.
5. Click on a result to record an interaction. Switch to the **Profile** tab
   to see the profile update reflected in real time.

## Scenario 3: Ergonomic chair

1. Switch to user **Ольга Сидорова** (Офис-менеджер).
2. Enter query: **удобное кресло на весь день**
3. In personalized mode, Chairman and Metta chairs are boosted to match
   Olga's preferences for Офисная мебель.
4. Click "favorite" on one of the chairs. Return to the **Profile** tab
   to verify the brand and category weights increased.

## Showing personalization impact

- Use the **Comparison** tab: it runs baseline and personalized searches
  simultaneously and displays rank movement arrows.
- Each result card shows an explanation badge with the contribution of
  each ranking factor (BM25, TF-IDF, category affinity, brand affinity,
  recency boost, price fit).

## Showing profile updates

1. Note the current profile state in the **Profile** tab.
2. Perform several interactions (click, favorite, add-to-cart) on search results.
3. Return to the **Profile** tab. Short-term signals (recent categories, brands)
   and long-term weights will reflect the interactions.
4. Run the same search again in personalized mode. Results will shift based
   on the updated profile.

## Showing evaluation metrics

1. Open the **Metrics** tab (or **Evaluation** tab).
2. Click "Run evaluation" to execute all 3 scenarios across all 3 modes.
3. The table shows nDCG@10, MRR, Precision@5, and Recall@10 per scenario and mode.
4. Summary row shows average lift of personalized over baseline.
