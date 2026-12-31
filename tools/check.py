"""Checks the stories, and builds js/verses.js.
Anything inside “ ” or 「」 in a retelling must be word for word in the Bible text, inside that story's own passages."""
import json, os, re, subprocess, sys
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
JS = """global.window={};for(const f of ['art','stories-ot','stories-nt','lessons'])if(require('fs').existsSync('./js/'+f+'.js'))require('./js/'+f+'.js');
console.log(JSON.stringify({s:window.STORIES.map(s=>{s.pages.forEach(p=>{const x=window.ART.draw(p[0]());if(/NaN|undefined/.test(x))throw s.id});return {...s,pages:s.pages.map(p=>p.slice(1))}}),extra:window.LESSON_VERSES||[]}))"""
out = subprocess.run(['node', '-e', JS], capture_output=True, text=True)
if out.returncode: sys.exit(out.stderr[-1500:])
D = json.loads(out.stdout); S = D['s']
NOTE = re.compile(r'（[^（）]*(?:或譯|或作|又作|原文|古卷|下同|或無|或指|或名)[^（）]*）')
books = {}
def load(t, b):
    if (t, b) not in books: books[t, b] = json.load(open(f'data/{t}/{b}.json'))
    return books[t, b]
def text(t, ref):
    b, rest = ref.split('.', 1); a, _, z = rest.partition('-')
    c, v = map(int, a.split('.')); z = [int(x) for x in z.split('.')] if z else [v]
    c2, v2 = z if len(z) == 2 else (c, z[0])
    B = load(t, b); assert c2 <= len(B) and 0 < v2 <= len(B[c2-1]), ref
    vs = [x for i in range(c, c2+1) for x in B[i-1][(v-1 if i == c else 0):(v2 if i == c2 else None)]]
    return [NOTE.sub('', x if isinstance(x, str) else ' '.join(map(str, x))) for x in vs]
norm = lambda s: re.sub(r'[\W_]', '', s).lower()
MEANINGS = {'helaughs', '喜笑'}  # The meaning of Isaac's name, not a quotation.
bad = 0
for s in S:
    assert len(s['pages']) == 5 and all(len(p) == 4 for p in s['pages']), s['id']
    src = [norm(''.join(x for r in s['ref'] for x in text(t, r))) for t in ('bsb', 'cuv')]
    for i, p in enumerate(s['pages']):
        for j in range(4):
            for m in re.findall(r'“([^”]+)”' if j < 2 else r'「([^」]+)」', p[j]):
                if norm(m) not in src[j // 2] and norm(m) not in MEANINGS: bad += 1; print('NOT A QUOTE', s['id'], i+1, j, m)
def balance(x):
    # Drops a quotation mark whose partner sits in another verse. Words are never changed.
    for a, b in ('“”', '「」', '『』', '‘’'):
        depth = 0; out = []
        for ch in x:
            if ch == b and depth == 0 and b != '’': continue
            depth += (ch == a) - (ch == b and depth > 0); out.append(ch)
        x = ''.join(out)
        if a == '‘' and '‘' not in x: x = x.rstrip('’')
        if depth > 0 and a in x: i = x.find(a) if x.lstrip().startswith(a) else x.rfind(a); x = x[:i] + x[i+1:]
    return x
V = {}
for ref in [s['v'] for s in S] + D['extra']:
    V[ref] = [balance((' ' if t == 'bsb' else '').join(x.split('\n', 1)[-1] if re.match(r'(A Psalm|大衛的詩|A Prayer|A Song|大衛的祈禱)', x) else x for x in text(t, ref)).replace('\n', ' ' if t == 'bsb' else '').strip()) for t in ('bsb', 'cuv')]
open('js/verses.js', 'w').write('// Built by tools/check.py from data/. [BSB, 和合本]\nwindow.VERSES = ' + json.dumps(V, ensure_ascii=False, indent=1) + ';\n')
for k, v in V.items(): print(k, v[0], '|', v[1])
print(len(S), 'stories,', bad, 'bad quotes')
sys.exit(bool(bad))
