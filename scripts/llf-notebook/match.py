import json, re, sys
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pdfblocks import blocks
sys.stdout.reconfigure(encoding='utf-8')
norm = lambda t: re.sub(r'\s+', '', t.replace('\u00ad', ''))

def items(nb):
    """Notebook things that print with a bar: code cells, and fenced blocks inside markdown."""
    res = []
    for ci, c in enumerate(json.load(open(nb, encoding='utf-8'))['cells']):
        src = ''.join(c['source'])
        if c['cell_type'] == 'code':
            res.append(('code', ci, src))
        else:
            for m in re.finditer(r'```[^\n]*\n(.*?)```', src, re.S):
                res.append(('fence', ci, m.group(1)))
    return res

def match(nb, pdf):
    its = items(nb); bl = blocks(pdf)
    outs = {}; cur = 0; last = None; miss = []; pos = {}
    for kind, ci, src in its:
        key = norm(src)[:40]
        if not key:
            continue
        j = next((j for j in range(cur, len(bl)) if norm(bl[j]['text']).startswith(key[:min(len(key), 25)])), None)
        if j is None:
            miss.append((kind, ci, src[:60])); continue
        if last is not None and last[0] == 'code':
            between = [b for b in bl[cur:j]]
            if between:
                outs.setdefault(last[1], []).extend(between)
        cur = j + 1; last = (kind, ci)
        if kind == 'code': pos[ci] = (bl[j]['page'], bl[j]['y0'])
    if last and last[0] == 'code' and cur < len(bl):
        outs.setdefault(last[1], []).extend(bl[cur:])
    return outs, miss, len([i for i in its if i[0] == 'code']), pos

if __name__ == '__main__':
    outs, miss, n, pos = match(sys.argv[1], sys.argv[2])
    print(n, 'code cells,', len(outs), 'with output, missed', len(miss))
    for m in miss: print('  MISS', m)
    for ci, bs in list(outs.items())[:4]:
        print('cell', ci, '->', [b['text'][:80] for b in bs])
