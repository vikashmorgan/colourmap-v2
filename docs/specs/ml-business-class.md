# ML for Business: the class page

**Status:** Active
**Date:** 2026-12-06
**Route:** `/ml-business` (signed-in only; reached from School at `/school`, the grid and the life tree's Skills branch). Marks and notes go through `/api/coding/marks` and `/api/coding/notes`, under keys that start with `mlb|`.

## Purpose

Victor's study page for *ML for Business* (MSE-DIM01-8, Albert School × Politecnico di Milano): proving that a model is worth using, with the right metric, against a dumb baseline, for one business question. Asked for on 2026-12-06:

> "yes a new class called ML for business"

with the downloads sorted as "1 2 3 and 4 is project".

## The page

One self-contained file, `content/ml-business/index.html`, built on the LLMs page ([spec](llms-class.md)) and served the same way: one lesson at a time, cards, Practice with answers, the folded Summary, the notepad, Reflections, Focus and the timer. Its own storage (`mlb|` keys, `mlb-` local keys), so nothing mixes with the LLMs class.

Left out for now, because they are keyed to the LLMs sessions: the story, the essentials, the picture, the charts, the exercise at a glance, the Cheat sheet tab and the slide-deck uploads (that folder holds the LLMs decks). Term peeks stay, without links to cards that do not exist here.

The lessons, written in plain words from the handouts (the slides stay private):

1. **Framing a business problem as an ML task.** The six-field task specification, the UCI Bank Marketing data (bank-full.csv, 45,211 clients, 11.7 % yes, `sep=";"`), column roles, the `duration` leak (ROC-AUC 0.90 with it, 0.76 without, on our run), the scikit-learn API end to end, and why 0.894 accuracy beside a 0.883 always-no baseline means little. The practice: `bank_framing.py`.
2. **Validation without leaks: `evaluate_pipeline()`.** Train / validation / test, StratifiedKFold, mean ± std, `cross_validate`, everything inside a Pipeline, ColumnTransformer. The scaler leak on breast_cancer (none at k = 5) and the selection leak on pure noise (0.86 against 0.58, our run).
3. **Measuring like the business: `fraud_metrics.py`.** Credit card fraud, €200 a miss and €5 a false alarm; sklearn's `[[TN, FP], [FN, TP]]`, total cost, precision, recall, F1 and F2 by hand, ROC and the operating point.
4. **The project: the ML Evaluation Report.** From the *Final Project Overview* page: the repository, VS Code and venv setup, the eight sections with their code and due dates, the defence questions, the grading and the checklist.

## Class sessions and the group project (2026-12-07)

"Not clear what is explanation of group project and what is the slides." Lessons 1–3 are the class sessions, written from the session handouts; lesson 4 is the group project, from the *Final Project Overview*. So the page says so everywhere: tabs, map, notes and timer read "Session 1–3" and "Group project" (a dashed tab, set a little apart), and under each title a source line: "Class · session N handout", or "Group project · from the Final Project Overview (not a class session)". Session 1 adds that it practises on the same bank data as the project.

## The slides (2026-12-07)

"I wanted the info from the powerpoints as well, so I get the basics of the classes." Each class session now opens with a part **From the slides: the basics**, written in plain words from its deck (S01 The ML Taxonomy, Session 2 Split & Cross-Validation, Session 3 Classification Metrics; text and speaker notes read straight from the .pptx). 11 cards for session 1 (the course arc, paradigms, output types, loss vs metric, the six fields, "row = ?", the deck's bank spec, the four verbs, the debrief and duration trap), 11 for session 2 (one split as a lottery ticket, the third set, 60/20/20, k-fold, mean ± std, StratifiedKFold, the two leakages, leaky vs clean, 0.86 on noise, the evaluate_pipeline contract), 14 for session 3 (why accuracy lied, the matrix, costs, exercises A–D with answers, precision and recall, the threshold dial, F1, Fβ, ROC, AUC, same-AUC catch, the metric table, fraud_metrics.py). Each closes with the deck's "things to keep" and what is due next. The source lines now read "Class · session N slides and handout". The decks themselves are not served.

## Later

- The session 4 lab (NordStream Telco churn) and later sessions, when wanted.
- Charts (lesson charts rule: How to read it, The point) and the story, once the lessons settle.
