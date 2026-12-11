"""Python twin of tkTokens (src/js/20k-text.js) and the model's hashed features (tools/tony_model/encoder.js).
Must give the same tokens and feature ids as the browser; tools/tony_model/check_twin.cjs compares them on the library."""
import re
STOP = set('a an the and or of to in on for is are was were be been it its this that these those with as at by from how what why when which who do does did i you we they my your our me us can could should would will just about into than then so if not no yes there their them over under more most less very also only use used using get make like'.split())
def stem(w):
    r = w
    if len(r) > 5 and r.endswith('ies'): return r[:-3] + 'y'
    if len(r) > 5 and re.search(r'(ing|ers)$', r): r = r[:-3]
    elif len(r) > 4 and re.search(r'(ed|es)$', r) and not re.search(r'(ss|us)es$', r): r = r[:-2]
    elif len(r) > 3 and r.endswith('s') and not re.search(r'(ss|us|is)$', r): r = r[:-1]
    if len(r) > 4 and r.endswith('e'): r = r[:-1]
    return r
def tokens(s):
    t = str(s).lower()
    t = re.sub(r'o\(\s*([^)]{1,12})\s*\)', lambda m: ' bigo_' + re.sub(r'\s+', '', m.group(1)) + ' ', t)
    t = re.sub(r'\bbig[\s-]?o\b', ' bigo ', t)
    t = re.sub(r"[’']", '', t)
    out = []
    for w in re.split(r'[^a-z0-9_+#]+', t):
        if not w or (len(w) < 2 and not re.search(r'\d', w)) or w in STOP: continue
        out.append(stem(w))
    return out
def fnv(s):
    h = 0x811c9dc5
    for c in s.encode('utf-8'):
        h ^= c; h = (h * 0x01000193) & 0xffffffff
    return h
def features(toks, B):
    """[(bucket, weight)]: words 1, word pairs 1, character 3-grams of each word 0.5 (typos, word forms)"""
    f = []
    for i, w in enumerate(toks):
        f.append((fnv('w:' + w) % B, 1.0))
        if i: f.append((fnv('b:' + toks[i-1] + ' ' + w) % B, 1.0))
        g = '<' + w + '>'
        if len(w) >= 4:
            for j in range(len(g) - 2): f.append((fnv('c:' + g[j:j+3]) % B, 0.5))
    return f
