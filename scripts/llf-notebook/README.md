# LLM Fundamentals: notebook blocks

Builds the **Notebook** tab of `/llm-fundamentals` from the course notebooks and the outputs printed in their run PDFs.

```
python scripts/llf-notebook/build.py "<course folder>" .   # reads notebooks/*.ipynb and *-run.pdf, writes nb.js and public/llf-nb/*.png
python scripts/llf-notebook/wire.py .                       # replaces the NOTEBOOK BLOCKS section of content/llm-fundamentals/index.html
```

Needs `mistune` and `pymupdf`. Each `##` heading of a notebook becomes a part, each `###` heading a block; code cells keep their source, and each gets the output that follows it in the run PDF (matched by content). To add a lesson, add its notebook stem to `LESSONS` in `build.py` and its `...NB[n]` to the lesson's groups.
