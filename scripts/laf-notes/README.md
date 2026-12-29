# Linear Algebra class: from the notes to the page

`/linear-algebra` is one file, `content/linear-algebra/index.html`. Its lessons are written in `content/linear-algebra/chapters/*.md` and put in the page by:

```
python3 scripts/laf-notes/build.py
```

It replaces the block between `/* LESSONS` and `/* END LESSONS */` and touches nothing else. No dependency.

## Adding a handout

Write one file per chapter (`6-….md` with `n: 6`, and so on), run the build. The file starts with `n`, `short`, `title`, `src` and `lede`, then an empty line, then:

- `# notes | Part`, `# ideas | Part`, `# code | Part`: a part of the Notes, Ideas or Code tab. Each `## id | Title` is a card.
- `# practice`: each `## id | Title` is an exercise, each `??? question` is followed by its answer.
- `# recap`: the summary, one bullet per line.

In a card: paragraphs, `-` and `1.` lists, tables, `> ` boxes, code between three backticks, `+++ Title` to `+++` for a closed fold, `!!! Example: title` to `!!!` for an example that opens from an Example pill, `[[name]]` for a drawing of `figures.py`, `→ card-id | text` for a link to a card.

Maths is LaTeX, typeset in the page by KaTeX 0.16: `$…$` in a sentence, `$$…$$` alone on its line. Shortcuts: `\m{…}` a matrix, `\R`, `\norm{…}`, `\M{m}{n}`, `\rk`, `\im`, `\tr`.

`chapters/cheat.md` is the cheat sheet: `term || what it is || formula || lesson || card`.

KaTeX (MIT licence, script, styles and fonts) is inlined in the page between `KATEX` comments, so the page needs no other file.
