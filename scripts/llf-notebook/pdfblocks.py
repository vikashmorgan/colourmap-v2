import fitz, sys, json
sys.stdout.reconfigure(encoding='utf-8')

def blocks(pdf):
    d = fitz.open(pdf)
    out = []
    for pi, p in enumerate(d):
        W = p.rect.width
        bars = sorted([dr['rect'] for dr in p.get_drawings()
                       if dr.get('fill') and dr['rect'].width < 4 and dr['rect'].height > 6 and dr['rect'].x0 < 30],
                      key=lambda r: r.y0)
        labels = p.search_for('OUTPUT')
        imgs = [(p.get_image_rects(x[0]), x[0]) for x in p.get_images(full=True)]
        for r in bars:
            is_out = any(0 <= r.y0 - l.y1 < 16 and l.x0 < 60 for l in labels)
            # text lines inside the bar, unwrapped
            dd = p.get_text('dict', clip=fitz.Rect(r.x1, r.y0 - 1, W, r.y1 + 1))
            lines = []
            right = W - 22
            for b in dd['blocks']:
                for ln in b.get('lines', []):
                    t = ''.join(s['text'] for s in ln['spans'])
                    lines.append((ln['bbox'], t))
            text = []
            prev = None
            for bb, t in lines:
                if prev is not None and text and (prev[2] > right - 9 or (text[-1][-1:] in (' ', '-', '­') and prev[2] > right - 70)):
                    text[-1] += t
                else:
                    text.append(t)
                prev = bb
            im = []
            for rects, xref in imgs:
                for ir in rects:
                    if ir.y0 >= r.y0 - 2 and ir.y1 <= r.y1 + 2:
                        im.append((pi, xref))
            out.append(dict(page=pi, y0=r.y0, y1=r.y1, top=r.y0 < 40, bottom=r.y1 > p.rect.height - 60,
                            out=is_out, text='\n'.join(text), imgs=im))
    # merge page continuations
    merged = []
    for b in out:
        if merged and b['top'] and not b['out'] and merged[-1]['bottom'] and merged[-1]['page'] == b['page'] - 1:
            merged[-1]['text'] += '\n' + b['text']; merged[-1]['imgs'] += b['imgs']
            merged[-1]['bottom'] = b['bottom']; merged[-1]['page'] = b['page']
        else:
            merged.append(b)
    return merged

if __name__ == '__main__':
    bl = blocks(sys.argv[1])
    print(len(bl), 'blocks', sum(1 for b in bl if not b['out']), 'code', sum(1 for b in bl if b['out']), 'outputs', sum(len(b['imgs']) for b in bl), 'imgs')
    for b in bl[:6]:
        print('---', 'OUT' if b['out'] else 'CODE', b['page'], repr(b['text'][:160]))
