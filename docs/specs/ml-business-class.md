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

## Three tracks (2026-12-07)

"It feels overwhelming and confusing, and not clear what is for the project and coding and what is from the powerpoints." Each class session now reads in three tracks, each opened by a banner and tinted on its own (beige, clay, mauve), with the track named in every part heading and in the map:

1. **From the slides**: the theory from the deck, cut into two or three short parts.
2. **Coding lab**: the handout's code step by step, ending with the file you work on.
3. **For the group project**: one card, *This session in the report*, naming the report section it feeds, with a button to that section in the project.

A strip under the lede shows the order (slides → coding lab → project → Practice). Handout cards that repeated a slide card were dropped (session 1: course, spec, type-target, success, the slides' API card; session 2: why, three-sets, skf, mean-std, pipeline, the slides' practice card; session 3: cells, the slides' practice card).

Under the exercises, **Your questions and notes**: write a question or a note (a title and words), saved under `mlb|box|s<n>|gpractice` like the other own boxes.

## Slides and Code tabs (2026-12-08)

"Would be good to separate the vision and the coding … with a tab that says slides, and then code, and a simple clear language that doesn't get lost in technical confusion." Each class session now has two tabs under its lede, remembered between visits (`mlb-tab`):

- **Slides** · the ideas, in plain words: only the *From the slides* parts, with no code. The code the slide cards carried moved to the Code tab (session 2: *The 60 / 20 / 20 split, in code*, *Cross-validation in one line*, *Leaky or clean: where the scaler sits*; session 3: *The confusion matrix, in code*; the F1 and ROC snippets were already in the lab), and a few slide phrases lost their function names.
- **Code** · the lab, your file, the project: the *Coding lab* parts and *For the group project*.

Practice and the summary sit under both tabs. Parts and cards count from 1 in each tab, and the notepad tags a card "Slides 2.3" or "Code 2.3". A link to a card in the other tab opens that tab. Session titles lost their file names ("Validation without leaks", "Measuring like the business").

## Examples (2026-12-29)

Asked for all the School classes: "show examples, put a pill where I can see examples with an actual matrix … not too complex, but enough to be a matrix so I understand the calculus". 27 cards that compute something end with an **Example** pill, closed at first: a small table or confusion matrix, then each step beside its numbers, the result in bold. Session 3 uses one matrix all through (100 transactions, 10 frauds, TP 8, FP 4, FN 2, TN 86), so precision, recall, F1, Fβ, cost and the ROC point can be compared. The numbers are made up unless they come from the deck. The pill is the last thing on the card, so saved highlights keep their place.

## Later

- The session 4 lab (NordStream Telco churn) and later sessions, when wanted.
- Charts (lesson charts rule: How to read it, The point) and the story, once the lessons settle.
