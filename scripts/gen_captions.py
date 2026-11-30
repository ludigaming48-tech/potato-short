#!/usr/bin/env python3
"""Regenerate src/captions.ts dari words2.json (VO v2, faster-whisper tiny).
Koreksi salah-dengar Whisper satu-per-satu lawan narration2.txt.
Aturan tampilan (ikut v1): satu caption per token, huruf besar, tanpa tanda baca;
angka: 'tiga ratus'->'300', 'enam ribu'->'6.000' per token (seperti v1).
Pengecualian pemetaan token->kata:
 - token 22 'digeratus' = 'tiga ratus' -> satu caption '300'
 - token 35 'menyebut' -> 'MENYEBUTNYA' (nyanya ada di token 36 'nyomongster')
 - token 72 'Dipuncaknya,' -> pecah 2 caption DI / PUNCAKNYA (tengah interval)
 - token 73+74 ('di','ambil') -> gabung 'DIAM'; token 75+76 -> gabung 'DIAM'
 - token 87+88 ('senian','-nya') -> 'SINYALNYA' x2 (pola v1: '6.000' x2, 'DIAM' x2)
 - token 98+99 -> 'SINYALNYA' x2
 - token 101 'nampur' -> '6.000'; token 102 'ribu' -> '6.000'
 - token 116 'di' dipertahankan 'DI' (sama seperti v1)
 - token 125+126 ('menara','-nya') -> gabung 'MENARANYA' (seperti v1)
"""
import json

words = json.load(open('words2.json'))
assert len(words) == 139, len(words)

# display per token index; None = ikut pemetaan default di bawah
DISPLAY = {
    2: 'TERKENAL', 9: 'DIBONGKAR', 10: 'TAHUN', 11: 'DELAPAN', 12: 'BELAS',
    13: 'DELAPAN', 14: 'SEMBILAN', 16: 'EIFFEL', 19: 'PAMERAN',
    22: '300', 25: 'DELAPAN', 26: 'BELAS', 28: 'BAGIAN',
    35: 'MENYEBUTNYA', 36: 'MONSTER',
    47: 'TAHUN', 48: 'SEMBILAN', 49: 'BELAS', 51: 'SEMBILAN',
    57: 'DIBONGKAR', 62: 'MENYIAPKAN', 69: 'MENYIMPAN',
    82: 'DELAPAN', 83: 'BELAS', 84: 'SEMBILAN', 85: 'BELAS', 86: 'DELAPAN',
    87: 'SINYALNYA', 88: 'SINYALNYA', 89: 'MENJANGKAU',
    93: 'TAHUN', 94: 'SEMBILAN', 95: 'BELAS', 97: 'DELAPAN',
    98: 'SINYALNYA', 99: 'SINYALNYA', 101: '6.000', 102: '6.000',
    103: 'KILOMETER', 111: 'JADI', 114: 'DIBENCI', 117: 'DISELAMATKAN',
    79: 'ANTENA', 109: 'ANTENA',
    120: 'TANPA', 127: 'SELAMANYA', 135: 'KINI', 136: 'JADI', 137: 'SIMBOL',
}

def default_display(w: str) -> str:
    w = w.strip().strip('.,!?"').upper()
    return w

out = []  # (s, e, d)
i = 0
while i < len(words):
    t = words[i]
    if i == 72:  # 'Dipuncaknya,' -> DI / PUNCAKNYA, pecah tengah interval
        mid = round((t['start'] + t['end']) / 2, 2)
        out.append((t['start'], mid, 'DI'))
        out.append((mid, t['end'], 'PUNCAKNYA'))
    elif i == 73:  # 'di'+'ambil' -> DIAM
        t2 = words[74]
        out.append((t['start'], t2['end'], 'DIAM'))
        i += 1
    elif i == 75:  # 'di'+'ambil' -> DIAM
        t2 = words[76]
        out.append((t['start'], t2['end'], 'DIAM'))
        i += 1
    elif i == 125:  # 'menara'+'-nya' -> MENARANYA
        t2 = words[126]
        out.append((t['start'], t2['end'], 'MENARANYA'))
        i += 1
    elif i == 85:  # '-blast'+'lapan' = satu kata 'delapan' (Whisper sisip 'belas')
        t2 = words[86]
        out.append((t['start'], t2['end'], 'DELAPAN'))
        i += 1
    else:
        d = DISPLAY.get(i, default_display(t['w']))
        out.append((t['start'], t['end'], d))
    i += 1

# --- validasi: rekonstruksi kata naskah dari caption (aturan gabung/pecah) ---
got = [d for _, _, d in out]
rec = []
k = 0
while k < len(got):
    d = got[k]
    nxt = got[k + 1] if k + 1 < len(got) else None
    if d == '300':
        rec.extend(['tiga', 'ratus'])
    elif d == '6.000' and nxt == '6.000':
        rec.extend(['enam', 'ribu']); k += 1
    elif d == '6.000':
        rec.extend(['enam', 'ribu'])
    elif d == 'DIAM' and nxt == 'DIAM':
        rec.append('diam-diam'); k += 1
    elif d == 'DI' and nxt == 'PUNCAKNYA':
        rec.extend(['di', 'puncaknya']); k += 1
    elif d == 'DI' and nxt in ('DIBONGKAR', 'DISELAMATKAN'):
        pass  # 'di' sisipan Whisper, bagian dari kata berikut
    elif d == 'SINYALNYA' and rec and rec[-1] == 'sinyalnya':
        pass  # duplikat split
    else:
        rec.append(d.lower())
    k += 1
narr = open('narration2.txt').read()
exp = []
for line in narr.split('\n'):
    line = line.strip()
    if not line:
        continue
    exp.extend(w.strip('.,!').lower() for w in
               line.replace('...', ' ').split())
assert rec == exp, ('MISMATCH\n' + '\n'.join(
    f'{a} rec={b} exp={c}' for a, (b, c) in enumerate(zip(rec, exp)) if b != c)
    + f'\nlen rec={len(rec)} exp={len(exp)}')
print(f'OK validasi naskah: {len(rec)} kata cocok')

ts = ('// Caption kata-per-kata: timing dari words2.json (VO v2, whisper tiny), '
      'teks dikoreksi ke naskah.\n'
      'export const WORDS: {s:number;e:number;d:string}[] = ['
      + ', '.join('{"s": %s, "e": %s, "d": "%s"}' % (s, e, d) for s, e, d in out)
      + '];\n')
open('src/captions.ts', 'w').write(ts)
print('src/captions.ts ditulis')
