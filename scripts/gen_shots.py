#!/usr/bin/env python3
"""Hitung ulang batas shot + durationInFrames v2 dari words2.json.
Aturan batas (ikut pola Video.tsx v1): batas antar-shot = akhir kata terakhir
kalimat sebelumnya (dibulatkan ke frame), shot pertama mulai 0, terakhir 1673.
17 shot tetap, satu shot per kalimat."""
import json, re

words = json.load(open('words2.json'))
# (token_awal, token_akhir) per kalimat, dari narration2.txt
SENT = [(0, 9), (10, 20), (21, 29), (30, 33), (34, 40), (41, 46), (47, 53),
        (54, 57), (58, 65), (66, 71), (72, 80), (81, 92), (93, 104),
        (105, 110), (111, 119), (120, 127), (128, 138)]
TOTAL = 1673
narr = [l.strip() for l in open('narration2.txt') if l.strip()]

bounds = [0]
for a, b in SENT[:-1]:
    bounds.append(round(words[b]['end'] * 30))
bounds.append(TOTAL)
assert all(bounds[i] < bounds[i + 1] for i in range(len(bounds) - 1)), bounds
print('bounds:', bounds)

shots = []
for i, (a, b) in enumerate(SENT):
    shots.append({
        'shot': i + 1,
        'start': words[a]['start'],
        'end': words[b]['end'],
        'f_start': bounds[i],
        'f_end': bounds[i + 1],
        'text': narr[i],
    })
    print(f"shot {i+1:2d}: f {bounds[i]:5d}-{bounds[i+1]:5d} "
          f"{words[a]['start']:6.2f}-{words[b]['end']:6.2f}s  {narr[i][:50]}")
json.dump(shots, open('shots.json', 'w'), indent=1, ensure_ascii=False)

# --- update Video.tsx: SHOTS + komentar durasi ---
v = open('src/Video.tsx').read()
shots_block = 'const SHOTS: {start: number; end: number}[] = [\n' + '\n'.join(
    '\t{start: %d, end: %d},' % (bounds[i], bounds[i + 1])
    for i in range(17)) + '\n];'
v2, n = re.subn(r'const SHOTS: \{start: number; end: number\}\[\] = \[.*?\];',
                shots_block, v, flags=re.S)
assert n == 1
v2 = v2.replace('// 1080x1920 @30fps, 1859 frame. Pure SVG, render via resvg stream (v1).',
                '// 1080x1920 @30fps, 1673 frame (VO v2 55,75 dtk). Pure SVG, render via resvg stream (v1).')
open('src/Video.tsx', 'w').write(v2)

# --- Root.tsx ---
r = open('src/Root.tsx').read().replace('durationInFrames={1859}',
                                        'durationInFrames={1673}')
assert '1673' in r
open('src/Root.tsx', 'w').write(r)

# --- render-stream.ts default END ---
s = open('scripts/render-stream.ts').read().replace("?? '1859'", "?? '1673'")
assert '1673' in s
open('scripts/render-stream.ts', 'w').write(s)

# --- launch-render.sh / encode.sh ---
for f in ('launch-render.sh', 'encode.sh'):
    t = open(f).read().replace('1859', '1673')
    assert '1673' in t and '1859' not in t, f
    open(f, 'w').write(t)

# --- qa.sh: 1859 -> 1673, timestamp cek dalam durasi (maks 54) ---
q = open('qa.sh').read().replace('1859', '1673')
q = q.replace('for t in 2 8 15 22 30 38 47 56;',
              'for t in 2 8 14 21 28 34 41 49 54;')
assert '1673' in q and '56;' not in q
open('qa.sh', 'w').write(q)
print('semua file durasi diperbarui ke 1673')
