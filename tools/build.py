"""Dựng data/more.json và phần ngữ pháp trong data/extra.json từ tools/src/*.txt, đồng thời kiểm tra dữ liệu.
Bài nghe, bài đọc: Q một đáp án (dấu * là đúng), R đúng, F sai, S ai nói (số thứ tự), Y/N ủng hộ hay không, M ghép quảng cáo, C điền từ [đáp án]."""
import json, os, random, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = os.path.join(R, 'tools/src/'); bad = []
norm = lambda t: re.sub(r'[^\wäöüß ]+', ' ', t.lower().replace('**', '')).split()
def has(text, quote):
    T = ' ' + ' '.join(norm(text)) + ' '
    return all(' ' + ' '.join(norm(p)) + ' ' in T for p in quote.split('…') if norm(p))
def why(where, w, text):
    for q in re.findall('„(.+?)“', w):
        if len(q) > 3 and not has(text, q): bad.append(f'{where}: trích dẫn không có trong bài: {q}')
    return w
def opts(where, line, seed):
    body, w = line.split('||'); q, *o = body.split('|')
    if sum(x[0] == '*' for x in o) != 1 or len(o) != 3 or len({x.strip('*') for x in o}) != 3: bad.append(f'{where}: phương án lỗi: {q}')
    random.Random(seed + q).shuffle(o)
    return {'q': q, 'o': [x.lstrip('*') for x in o], 'a': next((i for i, x in enumerate(o) if x[0] == '*'), 0)}, w
def item(where, k, line, who, text, seed):
    if k in 'QG': it, w = opts(where, line, seed)
    elif k in 'RF': q, w = line.split('||'); it = {'q': q, 'o': ['Richtig', 'Falsch'], 'a': 'RF'.index(k)}
    elif k in 'YN': b, w = line.split('||'); q, n = b.rsplit('|', 1); it = {'q': q, 'o': ['Ja', 'Nein'], 'a': 'YN'.index(k)}; assert int(n) == it['a'] + 1, q; text = q
    elif k == 'S': b, w = line.split('||'); q, n = b.rsplit('|', 1); it = {'q': q, 'o': who, 'a': int(n)}; text = text[who[int(n)]]
    elif k == 'M': b, w = line.split('||'); q, l = b.rsplit('|', 1); it = {'q': q, 'l': l}
    it['w'] = why(where, w, text); return it
def blocks(f):
    out = []
    for ln in open(S + f, encoding='utf-8').read().splitlines():
        if ln.startswith('# '): out.append((ln[2:].split('|'), []))
        elif ln.strip(): out[-1][1].append((ln[0], ln[2:]))
    return out
old = {x['id']: x for x in json.load(open(R + '/data/more.json', encoding='utf-8'))['h']}
H = [old['c1'], old['b1']]
for f, lv, sp in (('nghe-cau-noi.txt', 2, .92), ('nghe-b1.txt', 3, 1.0)):
    for (i, t, topic), L in blocks(f):
        g = lambda k: [v for c, v in L if c == k]
        A = [v.split(': ', 1) for v in g('A')]; text = ' '.join(x[1] for x in A); by = {}
        for w, x in A: by[w] = by.get(w, '') + ' ' + x
        who = g('P')[0].split('|') if g('P') else None
        x = {'id': i, 'lv': lv, 't': t, 'vi': g('I')[0], 'topic': topic, 'speed': sp, 'w': [(v.split('|') + ['', ''])[:3] for v in g('W')], 'a': A}
        if g('V'): x['voice'] = {n: int(s) for n, s in re.findall(r'(\S[^=]*?)=(\d)', g('V')[0])}
        for w in by:
            if w not in x.get('voice', {}) and w.split()[0] not in ('Frau', 'Herr'): bad.append(f'{i}: chưa chọn giọng cho {w}')
        x['i'] = [item(i, k, v, who, by if k == 'S' else text, i) for k, v in L if k in 'QRFS']; x['c'] = []
        for v in g('C'):
            a = re.findall(r'\[(.+?)\]', v); full = v.replace('[', '').replace(']', '')
            if len(a) != 1 or not has(text, full): bad.append(f'{i}: câu điền từ khác lời thoại: {full}')
            x['c'].append([re.sub(r'\[.+?\]', '___', v), a[0]])
        for w in x['w']:
            st = norm(re.sub(r'^(der|die|das|sich) ', '', w[0]))[0]
            if st[:4] not in ' '.join(norm(text + ' ' + t)): print('  từ không thấy trong bài:', i, w[0])
        o = old.get(i, {})
        if o.get('a') == A and 'au' in o: x.update({k: o[k] for k in ('au', 'du', 'ts') if k in o})
        H.append(x)
P = []
for (teil, t, k, mi, topic), L in blocks('doc-b1.txt'):
    p = {'teil': int(teil), 't': t, 'k': k, 'min': int(mi), 'topic': topic, 'vi': '', 'blocks': []}
    ads = [v.split('|') for c, v in L if c == 'D']
    if ads: p['ads'] = [['abcdefghij'[j], *a] for j, a in enumerate(ads)]; assert len(ads) == 10
    B = []
    for c, v in L:
        if c == 'I': p['vi'] = v
        elif c == 'B': B.append({'h': v, 'x': '', 'i': []}); q = []
        elif c == 'T': B[-1]['x'] += ('\n\n' if B[-1]['x'] else '') + v
        elif c in 'QRFYNM': B[-1]['i'].append(item(t, c, v, None, B[-1]['x'] + ' '.join(' '.join(a) for a in ads), t))
    p['blocks'] = B; P.append(p)
json.dump({'h': H, 'l': P}, open(R + '/data/more.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
X = json.load(open(R + '/data/extra.json', encoding='utf-8')); G = {g['id']: g for g in X['g']}
cur = None
for ln in open(S + 'ngu-phap.txt', encoding='utf-8').read().splitlines():
    if ln.startswith('# '):
        h = ln[2:].split('|'); cur = G.get(h[0]) or {'id': h[0]}; G[h[0]] = cur
        if len(h) > 1: cur['t'], cur['tip'] = h[1], h[2]
        cur['i'] = cur.get('i', [])[:6] if len(h) == 1 else []
    elif ln.strip():
        it, w = opts(cur['id'], ln, cur['id']); it['w'] = w; cur['i'].append(it)
X['g'] = [G['g%d' % i] for i in range(1, 13)]
for g in X['g']:
    if len(g['i']) != 15 or len({x['q'] + str(sorted(x['o'])) for x in g['i']}) != 15: bad.append(f"{g['id']}: {len(g['i'])} câu hoặc trùng câu")
json.dump(X, open(R + '/data/extra.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter
print('bài nghe', Counter(x['lv'] for x in H), 'câu', sum(len(x['i']) + len(x['c']) for x in H), '| bài đọc', len(P), 'câu', sum(len(b['i']) for p in P for b in p['blocks']), '| ngữ pháp', sum(len(g['i']) for g in X['g']))
print('vị trí đáp án', Counter(it['a'] for x in H for it in x['i'] if len(it['o']) == 3 and it['o'][0] not in x['a'][0]), Counter(it['a'] for g in X['g'] for it in g['i']))
print('số từ', {x['id']: sum(len(norm(a[1])) for a in x['a']) for x in H}, [sum(len(norm(b['x'])) for b in p['blocks']) for p in P])
print('LỖI' if bad else 'không có lỗi'); print('\n'.join(bad)); sys.exit(bool(bad))
