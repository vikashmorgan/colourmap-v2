"""Put the notebook blocks (nb.js) into content/llm-fundamentals/index.html as a Notebook tab. Re-runnable."""
import os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
# nb.js is written next to the scripts by build.py: python build.py <course folder> <repo>; then python wire.py <repo>
p = os.path.join(sys.argv[1], 'content', 'llm-fundamentals', 'index.html')
s = open(p, encoding='utf-8').read()
nb = open(os.path.join(HERE, 'nb.js'), encoding='utf-8').read()



def rep(old, new, count=1):
    global s
    assert s.count(old) == count, (old[:80], s.count(old))
    s = s.replace(old, new)


START = '/* NOTEBOOK BLOCKS: generated from the course notebooks and their run PDFs, do not edit by hand. */\n'
END = '\n/* END NOTEBOOK BLOCKS */\n'
block = START + 'const NB = ' + nb + ';' + END
if START in s:
    a = s.index(START); b = s.index(END) + len(END)
    s = s[:a] + block + s[b:]
else:
    rep('const SESSIONS = [', block + 'const SESSIONS = [')
    for n in (1, 2, 3):
        m = re.search(r"\{ n: %d, label: '[A-Z]'.*?groups: \[\n" % n, s, re.S)
        s = s[:m.end()] + f'    ...NB[{n}],\n' + s[m.end():]
    # kinds, tabs, numbering
    rep("const KINDS = {\n", "const KINDS = {\n  notebook: { label: 'The notebook', hue: 55, lede: 'The class notebook, block by block, in its own order and words, with the outputs printed when it was run.' },\n")
    rep("const TABS = { slides: { label: 'Ideas'", "const TABS = { notebook: { label: 'Notebook', sub: 'Block by block, as in VS Code' }, slides: { label: 'Ideas'")
    rep("let tab = (() => { try { return localStorage.getItem('llf-tab') === 'code' ? 'code' : 'slides'; } catch (e) { return 'slides'; } })();",
        "// 2026-12-19: \"as close to the pdfs or vscode notebooks as u can but making them block by blocks\": the Notebook tab comes first.\nlet tab = (() => { try { const t = localStorage.getItem('llf-tab2'); return t in TABS ? t : 'notebook'; } catch (e) { return 'notebook'; } })();")
    rep("const tabOf = g => (g.kind === 'slides' ? 'slides' : 'code');", "const tabOf = g => (g.kind === 'slides' || g.kind === 'notebook' ? g.kind : 'code');")
    rep("  try { localStorage.setItem('llf-tab', t); } catch (e) {}", "  try { localStorage.setItem('llf-tab2', t); } catch (e) {}")
    rep("const t = g.kind === 'slides' ? 's' : 'c';", "const t = g.kind === 'slides' ? 's' : g.kind === 'notebook' ? 'n' : 'c';")
    rep("aria-label=\"Slides or code\"", "aria-label=\"Notebook, ideas or code\"")
    rep("    ${paras(c.what)}\n", "    ${c.html ? `<div class=\"nb-body\">${c.html}</div>` : paras(c.what)}\n")
    rep("  .mode-tabs { display: grid; grid-template-columns: 1fr 1fr;", "  .mode-tabs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));")
    rep("  .mode-tab[data-tab=\"code\"] { --h: 38; }", "  .mode-tab[data-tab=\"code\"] { --h: 38; }\n  .mode-tab[data-tab=\"notebook\"] { --h: 55; }\n" + open(os.path.join(HERE, 'nb.css'), encoding='utf-8').read())
open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok', len(s))
