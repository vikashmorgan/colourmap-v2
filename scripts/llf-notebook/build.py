"""Turn the three course notebooks (and the outputs printed in their run PDFs) into notebook blocks for
content/llm-fundamentals/index.html. Usage: python build.py <course folder> <repo folder>"""
import html, json, os, re, sys

import fitz
import mistune

sys.path.insert(0, os.path.dirname(__file__))
from match import match  # noqa: E402
from tex import tex  # noqa: E402

sys.stdout.reconfigure(encoding='utf-8')
COURSE, REPO = sys.argv[1], sys.argv[2]
LESSONS = [(1, 's01-how-llms-generate-text'), (2, 's03-prompts-you-can-measure'), (3, 's06-from-a-prompt-to-a-client')]
SKIP_SECTIONS = re.compile(r'^(Table of contents|Break\b)', re.I)
md = mistune.create_markdown(escape=False, plugins=['table', 'strikethrough'])
ALLOWED = {'p', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'strong', 'em', 'b', 'i', 'code', 'pre', 'table', 'thead', 'tbody',
           'tr', 'th', 'td', 'blockquote', 'br', 'a', 'span', 'sup', 'sub', 'hr', 'del', 'details', 'summary'}
BS = chr(92)
NL = chr(10)


def sanitize(h):
    def tag(m):
        close, name, attrs = m.group(1), m.group(2).lower(), m.group(3) or ''
        if name not in ALLOWED:
            return ''
        if close:
            return f'</{name}>'
        if name == 'a':
            href = re.search(r'href="(https?://[^"]+)"', attrs)
            return f'<a href="{href.group(1)}" target="_blank" rel="noopener">' if href else '<a>'
        if name == 'span':
            cls = re.search(r'class="(tx-[a-z]+)"', attrs)
            return f'<span class="{cls.group(1)}">' if cls else '<span>'
        if name == 'details':
            return '<details class="nb-sol">'
        if name in ('th', 'td'):
            al = re.search(r'text-align:\s*(left|right|center)', attrs)
            return f'<{name} class="al-{al.group(1)}">' if al else f'<{name}>'
        return f'<{name}>'
    return re.sub(r'<(/?)([A-Za-z][A-Za-z0-9]*)([^>]*)>', tag, h)


def render_md(text):
    """Markdown with maths and <details> answers, as safe HTML."""
    maths = []

    def keep(m, display):
        maths.append((m.group(1), display))
        return f'@@MATH{len(maths) - 1}@@'
    codes = []

    def stash(m):
        codes.append(m.group(0))
        return f'@@CODE{len(codes) - 1}@@'
    text = re.sub(r'```.*?```|`[^`\n]+`', stash, text, flags=re.S)
    text = re.sub(r'\$\$(.+?)\$\$', lambda m: keep(m, True), text, flags=re.S)
    # inline maths: no space just inside the dollars, so "$5 and $10" stays money
    text = re.sub(r'(?<![\\$\w])\$([^$\s](?:[^$\n]*?[^$\s])?)\$(?!\w)', lambda m: keep(m, False), text)
    text = re.sub(r'@@CODE(\d+)@@', lambda m: codes[int(m.group(1))], text)
    parts = re.split(r'(<details[^>]*>\s*<summary>.*?</summary>|</details>)', text, flags=re.S)
    out = []
    for p in parts:
        m = re.match(r'<details[^>]*>\s*<summary>(.*?)</summary>', p, re.S)
        if m:
            out.append(f'<details class="nb-sol"><summary>{m.group(1)}</summary>')
        elif p.strip() == '</details>':
            out.append('</details>')
        elif p.strip():
            out.append(md(p))
    h = sanitize(''.join(out))

    def put(m):
        src, display = maths[int(m.group(1))]
        body = tex(src.strip())
        return f'<span class="tx-d">{body}</span>' if display else f'<span class="tx">{body}</span>'
    h = re.sub(r'@@MATH(\d+)@@', put, h)
    h = re.sub(r'<p>\s*(<span class="tx-d">.*?</span>)\s*</p>', r'\1', h, flags=re.S)
    return h


def heading(src):
    first = src.lstrip().split('\n', 1)[0]
    m = re.match(r'^(#{1,6})\s+(.*)$', first)
    if not m:
        return None, None, src
    rest = src.lstrip().split('\n', 1)[1] if '\n' in src.lstrip() else ''
    return len(m.group(1)), m.group(2).strip().replace('`', ''), rest


def build(n, stem):
    nb = json.load(open(os.path.join(COURSE, 'notebooks', stem + '.ipynb'), encoding='utf-8'))
    outs, miss, _, pos = match(os.path.join(COURSE, 'notebooks', stem + '.ipynb'), os.path.join(COURSE, stem + '-run.pdf'))
    assert not miss, miss
    pdf = fitz.open(os.path.join(COURSE, stem + '-run.pdf'))
    img_dir = os.path.join(REPO, 'public', 'llf-nb')
    os.makedirs(img_dir, exist_ok=True)
    groups, group, card = [], None, None
    seen_imgs = set()

    def new_card(name):
        nonlocal card
        card = {'id': f'nb-{len(groups)}-{len(group["cards"]) + 1}', 'name': name, 'html': ''}
        group['cards'].append(card)

    # images: each goes after the last code cell above it in the PDF
    img_after = {}
    for pi, p in enumerate(pdf):
        for x in p.get_images(full=True):
            r = p.get_image_rects(x[0])[0]
            before = [ci for ci, (pg, y) in pos.items() if (pg, y) < (pi, r.y0)]
            if before:
                img_after.setdefault(max(before), []).append(x[0])
    cells = []
    for ci, c in enumerate(nb['cells']):
        src = ''.join(c['source'])
        if c['cell_type'] != 'markdown':
            cells.append((ci, c['cell_type'], src)); continue
        chunk, fence = [], False
        for line in src.split(NL):
            if line.lstrip().startswith('```'):
                fence = not fence
            if not fence and re.match(r'^#{1,6} ', line) and any(l.strip() for l in chunk):
                cells.append((ci, 'markdown', NL.join(chunk))); chunk = []
            chunk.append(line)
        cells.append((ci, 'markdown', NL.join(chunk)))
    skipping = False
    intro = []
    for ci, kind, src in cells:
        c = {'cell_type': kind}
        if c['cell_type'] == 'markdown':
            level, title, rest = heading(src)
            if level == 1:
                intro.append(rest)
                continue
            if level == 2:
                if title.startswith('MSE-ICL01-3'):
                    intro.append(rest)
                    continue
                skipping = bool(SKIP_SECTIONS.match(title))
                if skipping:
                    continue
                group = {'kind': 'notebook', 'name': title, 'cards': []}
                groups.append(group)
                card = None
                if intro and len(groups) == 1:
                    new_card('The question of the day')
                    card['html'] += render_md('\n\n'.join(intro))
                    intro = []
                if rest.strip():
                    new_card(title)
                    card['html'] += render_md(rest)
                continue
            if skipping:
                continue
            if group is None:
                intro.append(src)
                continue
            if level and level >= 3:
                new_card(title)
                if rest.strip():
                    card['html'] += render_md(rest)
                continue
            if card is None:
                new_card(group['name'])
            card['html'] += render_md(src)
        else:
            if skipping or group is None:
                continue
            if card is None:
                new_card(group['name'])
            card['html'] += f'<pre class="nb-code">{html.escape(src.rstrip())}</pre>'
            bl = outs.get(ci, [])
            text = '\n'.join(b['text'] for b in bl).strip()
            if text:
                card['html'] += f'<p class="nb-out-label">Output</p><pre class="nb-out">{html.escape(text)}</pre>'
            for page, xref in [im for b in bl for im in b['imgs']] + [(None, x) for x in img_after.get(ci, [])]:
                if True:
                    if xref in seen_imgs:
                        continue
                    seen_imgs.add(xref)
                    name = f'{stem[:3]}-{len(seen_imgs)}.png'
                    pix = fitz.Pixmap(pdf, xref)
                    if pix.n - pix.alpha > 3:
                        pix = fitz.Pixmap(fitz.csRGB, pix)
                    pix.save(os.path.join(img_dir, name))
                    card['html'] += f'<img class="nb-img" src="/llf-nb/{name}" alt="The chart the cell above draws" loading="lazy">'
    return groups, seen_imgs


def images_outside(stem, used):
    pdf = fitz.open(os.path.join(COURSE, stem + '-run.pdf'))
    return [(i, x[0]) for i, p in enumerate(pdf) for x in p.get_images(full=True) if x[0] not in used]


data = {}
for n, stem in LESSONS:
    groups, used = build(n, stem)
    left = images_outside(stem, used)
    data[n] = groups
    print(n, stem, len(groups), 'parts', sum(len(g['cards']) for g in groups), 'blocks',
          sum(len(c['html']) for g in groups for c in g['cards']), 'chars', len(used), 'images placed', 'unplaced:', left)
js = json.dumps(data, ensure_ascii=False).replace('</', '<' + BS + '/').replace('<!--', '<' + BS + '!--')
open(os.path.join(os.path.dirname(__file__), 'nb.js'), 'w', encoding='utf-8').write(js)
