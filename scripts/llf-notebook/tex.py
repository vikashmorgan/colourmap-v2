import re, html

BS = chr(92)
SYM = {'sum': 'Σ', 'times': '×', 'dots': '…', 'ldots': '…', 'cdots': '⋯', 'cdot': '·', 'approx': '≈', 'le': '≤', 'leq': '≤',
       'ge': '≥', 'geq': '≥', 'ne': '≠', 'neq': '≠', 'to': '→', 'rightarrow': '→', 'leftarrow': '←', 'Rightarrow': '⇒',
       'in': '∈', 'infty': '∞', 'pm': '±', 'mid': '|', 'alpha': 'α', 'beta': 'β', 'gamma': 'γ', 'delta': 'δ',
       'epsilon': 'ε', 'theta': 'θ', 'lambda': 'λ', 'mu': 'μ', 'pi': 'π', 'sigma': 'σ', 'tau': 'τ', 'phi': 'φ',
       'omega': 'ω', 'Sigma': 'Σ', 'Delta': 'Δ', 'prod': '∏', 'partial': '∂', 'sim': '∼', 'propto': '∝',
       'quad': ' ', 'qquad': '  ', ';': ' ', ',': ' ', ':': ' ', '!': '', ' ': ' ',
       'ln': 'ln', 'log': 'log', 'exp': 'exp', 'max': 'max', 'min': 'min', 'arg': 'arg', 'argmax': 'argmax',
       '%': '%', '_': '_', '{': '{', '}': '}', '#': '#', '&': '&', '$': '$', 'lfloor': '⌊', 'rfloor': '⌋',
       'lceil': '⌈', 'rceil': '⌉', 'checkmark': '✓', 'land': '∧', 'lor': '∨', 'neg': '¬'}


def group(s, i):
    """s[i] is '{': return (inner text, index after the closing brace)."""
    depth = 0
    for j in range(i, len(s)):
        if s[j] == '{':
            depth += 1
        elif s[j] == '}':
            depth -= 1
            if depth == 0:
                return s[i + 1:j], j + 1
    return s[i + 1:], len(s)


def arg(s, i):
    while i < len(s) and s[i] == ' ':
        i += 1
    if i < len(s) and s[i] == '{':
        return group(s, i)
    if i < len(s) and s[i] == BS:
        m = re.match(r'\\([A-Za-z]+|.)', s[i:])
        return s[i:i + m.end()], i + m.end()
    return s[i:i + 1], i + 1


def plain(a):
    return html.escape(a.replace(BS + '_', '_').replace(BS + '%', '%').replace(BS + '&', '&').replace(BS + '#', '#'))


def tex(s):
    out = []
    i = 0
    while i < len(s):
        ch = s[i]
        if ch == BS:
            m = re.match(r'\\([A-Za-z]+|.)', s[i:])
            name = m.group(1)
            i += m.end()
            if name in ('text', 'mathrm', 'textrm', 'operatorname', 'textbf', 'mathbf', 'textit', 'texttt'):
                a, i = arg(s, i)
                out.append(f'<span class="tx-t">{plain(a)}</span>')
            elif name in ('frac', 'dfrac', 'tfrac'):
                a, i = arg(s, i)
                b, i = arg(s, i)
                out.append(f'<span class="tx-f"><span>{tex(a)}</span><span>{tex(b)}</span></span>')
            elif name == 'sqrt':
                a, i = arg(s, i)
                out.append(f'√<span class="tx-sq">{tex(a)}</span>')
            elif name == 'xrightarrow':
                a, i = arg(s, i)
                out.append(f'<span class="tx-xr"><span>{tex(a)}</span>⟶</span>')
            elif name in ('left', 'right', 'big', 'Big', 'bigl', 'bigr', 'Bigl', 'Bigr', 'displaystyle', 'limits'):
                pass
            elif name in ('hat', 'bar', 'tilde', 'vec', 'mathcal', 'mathbb', 'boldsymbol'):
                a, i = arg(s, i)
                out.append(tex(a) + {'hat': '̂', 'bar': '̄', 'tilde': '̃', 'vec': '⃗'}.get(name, ''))
            else:
                out.append(html.escape(SYM.get(name, name)))
        elif ch in '^_':
            a, i = arg(s, i + 1)
            tag = 'sup' if ch == '^' else 'sub'
            out.append(f'<{tag}>{tex(a)}</{tag}>')
        elif ch == '{':
            a, i = group(s, i)
            if a == ',':
                out.append(',')
            else:
                out.append(tex(a))
        elif ch == '}':
            i += 1
        else:
            out.append(html.escape(ch))
            i += 1
    return ''.join(out)
