"""Records the narrator's lines (docs/specs/drive-story.md, "The narrator").

    bun scripts/narrator/lines.ts > lines.json
    python scripts/narrator/record.py lines.json [--only NAME] [--voice VOICE] [--out DIR]

The voice is Kokoro-82M (Apache 2.0, model and voices: free for a game that is sold). Needed next to each
other in $KOKORO: kokoro-v1.0.onnx (github.com/thewh1teagle/kokoro-onnx, release model-files-v1.0),
config.json (inside the pip package kokoro-onnx) and voices/ (npm package kokoro-js). And ffmpeg, and
pip install onnxruntime scipy soundfile pyloudnorm misaki spacy num2words addict regex en_core_web_sm.

Writes one mp3 a line into public/sounds/narrator/ and how long each lasts into lib/art/narrator-takes.ts.
"""
import argparse
import json
import os
import re
import subprocess
from pathlib import Path

import numpy as np
import onnxruntime as ort
import soundfile as sf
from misaki import en
from scipy.signal import butter, sosfilt

ROOT = Path(__file__).resolve().parents[2]
HOME = Path(os.environ.get('KOKORO', '/tmp/kokoro'))
FS = 24000
# Two voices in one: the first is close and dry, the second gives it a chest.
VOICES = {
    'narrator': {'am_michael': 0.6, 'am_onyx': 0.4},
    'old': {'bm_george': 0.7, 'bm_lewis': 0.3},
    'soft': {'af_heart': 1.0},
}
SPEED = {'narrator': 0.8, 'old': 0.88, 'soft': 0.86}
# Said at a speed of their own: the shot is short, or slower it is hard to make out.
OWN = {
    'they-took-me-for-a-thief-there-was-no-time-to-explain': 0.95,
    'a-gold-shot-took-my-wing-off-pirates-dont-shoot-gold': 0.95,
    'he-was-not-coming-with-me': 0.86,
}
# The pause between two sentences of one line, and the silence round a line (s).
BREATH, EDGE = 0.34, 0.03

net = None
vocab = None
g2p = {}


def load():
    global net, vocab
    if net is None:
        net = ort.InferenceSession(str(HOME / 'kokoro-v1.0.onnx'), providers=['CPUExecutionProvider'])
        vocab = json.load(open(HOME / 'config.json'))['vocab']


def sounds(text, british):
    if british not in g2p:
        g2p[british] = en.G2P(trf=False, british=british, fallback=None)
    said, _ = g2p[british](text.replace('’', "'"))
    if '❓' in said:
        raise SystemExit(f'A word without a pronunciation: {text!r} -> {said}')
    return said


def trim(x, floor=0.012):
    loud = np.where(np.abs(x) > floor * np.abs(x).max())[0]
    pad = int(FS * EDGE)
    return x[max(0, loud[0] - pad):loud[-1] + 3 * pad]


def say(text, voice, speed):
    load()
    british = voice == 'old'
    parts = []
    # A sentence at a time, so that the pauses are ours.
    for k, bit in enumerate(re.findall(r'[^.?!]+[.?!]*', text)):
        ids = [vocab[c] for c in sounds(bit.strip(), british) if c in vocab]
        style = sum(
            w * np.fromfile(HOME / 'voices' / f'{v}.bin', np.float32).reshape(-1, 1, 256)[len(ids)]
            for v, w in VOICES[voice].items()
        ).astype(np.float32)
        x = net.run(None, {
            'tokens': np.array([[0, *ids, 0]], np.int64),
            'style': style,
            'speed': np.array([speed], np.float32),
        })[0].ravel()
        if k:
            parts.append(np.zeros(int(FS * BREATH)))
        parts.append(trim(x))
    return np.concatenate(parts)


def finish(x):
    """No rumble, a little warmth, and every line as loud as the others."""
    x = sosfilt(butter(2, 70, 'high', fs=FS, output='sos'), x)
    x = x + 0.22 * sosfilt(butter(1, [140, 320], 'band', fs=FS, output='sos'), x)
    # A gentle hand on the loudest words.
    env = np.sqrt(sosfilt(butter(1, 12, fs=FS, output='sos'), x**2).clip(1e-9))
    over = np.maximum(env / (np.percentile(env, 80) + 1e-9), 1)
    x = x * over**-0.4
    # Loudness of the words, not of the pauses between them.
    env = np.sqrt(np.convolve(x**2, np.ones(1200) / 1200, 'same'))
    x = x * (0.13 / np.sqrt(np.mean(x[env > 0.15 * env.max()] ** 2)))
    x = np.tanh(x * 1.1) / 1.1
    n = int(FS * 0.012)
    x[:n] *= np.linspace(0, 1, n)
    x[-4 * n:] *= np.linspace(1, 0, 4 * n)
    return x


def main():
    a = argparse.ArgumentParser()
    a.add_argument('lines')
    a.add_argument('--only', action='append')
    a.add_argument('--voice', default='narrator', choices=VOICES)
    a.add_argument('--out', type=Path, default=ROOT / 'public/sounds/narrator')
    o = a.parse_args()
    o.out.mkdir(parents=True, exist_ok=True)
    lines = json.load(open(o.lines))
    long = {}
    for line in lines:
        mp3 = o.out / f"{line['name']}.mp3"
        if not o.only or line['name'] in o.only:
            x = finish(say(line['text'], o.voice, OWN.get(line['name'], SPEED[o.voice])))
            wav = mp3.with_suffix('.wav')
            sf.write(wav, x, FS)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-ac', '1', '-b:a', '64k', mp3], check=True)
            wav.unlink()
        long[line['text']] = round(sf.info(mp3).duration, 2)
        print(f"{long[line['text']]:6.2f}  {line['text']}", flush=True)
    if o.out != ROOT / 'public/sounds/narrator':
        return
    keep = {f"{l['name']}.mp3" for l in lines}
    for old in o.out.glob('*.mp3'):
        if old.name not in keep:
            old.unlink()
    rows = '\n'.join(f'  {json.dumps(t, ensure_ascii=False)}: {s},' for t, s in long.items())
    (ROOT / 'lib/art/narrator-takes.ts').write_text(
        '/** How long the narrator takes for each line (s). Written by scripts/narrator/record.py. */\n'
        f'export const TAKES: Record<string, number> = {{\n{rows}\n}};\n')


if __name__ == '__main__':
    main()
