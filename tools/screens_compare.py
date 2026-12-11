"""Compare two runs of tools/screens.cjs (before and after) and write a side-by-side page.

    python3 tools/screens_compare.py <before-dir> <after-dir> <out-dir>

For every shot: share of pixels that changed (any channel differs by more than 24), and the checks each run recorded
(page errors, sideways scroll, theme flash, layout shift, Next / step text / picture on screen). Writes
<out-dir>/index.html (images copied next to it as before/ and after/ JPEGs) and <out-dir>/compare.csv, and prints the
shots where the after run is worse on a check.
"""
import csv
import html
import json
import os
import sys

from PIL import Image, ImageChops


def load(d):
    return {r['file']: r for r in json.load(open(os.path.join(d, 'screens.json')))}


def changed(a, b):
    A, B = Image.open(a).convert('RGB'), Image.open(b).convert('RGB')
    if A.size != B.size:
        h = max(A.size[1], B.size[1])
        A2, B2 = Image.new('RGB', (A.size[0], h)), Image.new('RGB', (B.size[0], h))
        A2.paste(A), B2.paste(B)
        A, B = A2, B2.resize(A2.size)
    d = ImageChops.difference(A, B).convert('L').point(lambda v: 255 if v > 24 else 0)
    return round(100 * sum(d.histogram()[255:]) / (A.size[0] * A.size[1]), 1)


def jpeg(src, dst, w=480):
    im = Image.open(src).convert('RGB')
    if im.size[0] > w:
        im = im.resize((w, round(im.size[1] * w / im.size[0])))
    im.save(dst, 'JPEG', quality=78)


def main():
    bdir, adir, out = sys.argv[1:4]
    B, A = load(bdir), load(adir)
    os.makedirs(os.path.join(out, 'before'), exist_ok=True)
    os.makedirs(os.path.join(out, 'after'), exist_ok=True)
    rows, worse = [], []
    for f, a in A.items():
        b = B.get(f)
        if not b:
            continue
        jb, ja = f.replace('.png', '.jpg'), f.replace('.png', '.jpg')
        jpeg(os.path.join(bdir, f), os.path.join(out, 'before', jb))
        jpeg(os.path.join(adir, f), os.path.join(out, 'after', ja))
        r = {'screen': a['screen'], 'viewport': a['viewport'], 'theme': a['theme'], 'changed_pct': changed(os.path.join(bdir, f), os.path.join(adir, f))}
        for k in ('errors', 'sideways', 'themeFlash', 'cls', 'next', 'text', 'picture'):
            vb, va = b.get(k), a.get(k)
            if k == 'errors':
                vb, va = len(vb or []), len(va or [])
            r[k + '_before'], r[k + '_after'] = vb, va
        bad = []
        if r['errors_after'] > r['errors_before']: bad.append('page errors')
        if r['sideways_after'] and not r['sideways_before']: bad.append('sideways scroll')
        if r['themeFlash_after'] and not r['themeFlash_before']: bad.append('theme flash')
        if (r['cls_after'] or 0) > (r['cls_before'] or 0) + 0.05: bad.append(f"layout shift {r['cls_before']} -> {r['cls_after']}")
        for k in ('next', 'text', 'picture'):
            if r[k + '_before'] is True and r[k + '_after'] is False: bad.append(k + ' no longer on screen')
        r['worse'] = '; '.join(bad)
        if bad:
            worse.append(f"{f}: {r['worse']}")
        r['file'] = ja
        rows.append(r)
    rows.sort(key=lambda r: (r['screen'], r['viewport'], r['theme']))
    with open(os.path.join(out, 'compare.csv'), 'w', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
        w.writeheader(); w.writerows(rows)
    cells = []
    for r in rows:
        note = html.escape(r['worse']) if r['worse'] else 'no check got worse'
        cells.append(f"<section><h3>{html.escape(r['screen'])} · {r['viewport']} · {r['theme']} · {r['changed_pct']}% of pixels changed</h3>"
                     f"<p class='{'bad' if r['worse'] else 'ok'}'>{note}</p><div class='pair'><figure><img loading='lazy' src='before/{r['file']}' alt='before'><figcaption>Before (main 6ddb9ca)</figcaption></figure>"
                     f"<figure><img loading='lazy' src='after/{r['file']}' alt='after'><figcaption>After (Phase 2B)</figcaption></figure></div></section>")
    page = ("<!DOCTYPE html><meta charset='utf-8'><title>Phase 2B before and after screenshots</title><style>"
            "body{font:14px system-ui;margin:24px;max-width:1100px}h3{font-size:14px;margin:24px 0 4px}.pair{display:flex;gap:12px;align-items:flex-start}"
            "figure{margin:0;flex:1}img{max-width:100%;border:1px solid #ccc}.bad{color:#b00}.ok{color:#666}</style>"
            f"<h1>Phase 2B screenshots: before and after</h1><p>{len(rows)} pairs, 6 viewports x light and dark. Shots where a check got worse: {len(worse)}.</p>"
            + ''.join(cells))
    open(os.path.join(out, 'index.html'), 'w').write(page)
    print(f'{len(rows)} pairs compared; a check got worse on {len(worse)}')
    for x in worse:
        print('  ' + x)


if __name__ == '__main__':
    main()
