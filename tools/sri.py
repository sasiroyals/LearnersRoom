"""Subresource Integrity values for the scripts the site loads from jsDelivr (LR-SEC-003).

    python tools/sri.py                  print each file's sha384 and whether the source holds that value
    python tools/sri.py --check          fail if a value in the source is missing or malformed
    python tools/sri.py --fetch          also download each file from jsDelivr and fail if it does not match
    python tools/sri.py --from DIR ...   compute from unpacked npm packages instead (DIR/skulpt-1.2.0/package, ...)

A wrong value does not fail silently on the site: the browser refuses the file and the Python runner says it could
not load. --fetch runs in CI (which can reach jsDelivr) so a mismatch is caught before it ships.
"""
import argparse
import base64
import hashlib
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# url -> (source file, the constant that holds its value, npm package dir, path inside the package)
FILES = [
    ("https://cdn.jsdelivr.net/npm/skulpt@1.2.0/dist/skulpt.min.js", "src/js/04-tracer.js", "skulpt-1.2.0", "dist/skulpt.min.js"),
    ("https://cdn.jsdelivr.net/npm/skulpt@1.2.0/dist/skulpt-stdlib.js", "src/js/04-tracer.js", "skulpt-1.2.0", "dist/skulpt-stdlib.js"),
    ("https://cdn.jsdelivr.net/npm/pyodide@0.29.5/pyodide.js", "src/js/29-i150.js", "pyodide-0.29.5", "pyodide.js"),
]
SRI = re.compile(r"sha384-[A-Za-z0-9+/]{64}")


def sri(data):
    return "sha384-" + base64.b64encode(hashlib.sha384(data).digest()).decode()


def in_source():
    """the integrity values written in the source, in FILES order"""
    vals = []
    for f in dict.fromkeys(f for _, f, _, _ in FILES):
        vals += SRI.findall((ROOT / f).read_text())
    return vals


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--fetch", action="store_true")
    ap.add_argument("--from", dest="src", type=Path)
    a = ap.parse_args(argv)
    have = in_source()
    bad = []
    if len(have) != len(FILES):
        bad.append(f"expected {len(FILES)} integrity values in the source, found {len(have)}")
    for i, (url, f, pkg, rel) in enumerate(FILES):
        want = have[i] if i < len(have) else None
        if a.src:
            got = sri((a.src / pkg / "package" / rel).read_bytes())
            print(url, got, "ok" if got == want else "DIFFERENT from " + f)
            if got != want:
                bad.append(f"{url}: package file is {got}, {f} says {want}")
        if a.fetch:
            with urllib.request.urlopen(url, timeout=60) as r:
                got = sri(r.read())
            print(url, got, "ok" if got == want else "DIFFERENT")
            if got != want:
                bad.append(f"{url}: jsDelivr serves {got}, {f} says {want}")
    if bad:
        print("\n".join(bad))
        return 1
    if not (a.src or a.fetch):
        print(f"{len(have)} integrity values present")
    return 0


if __name__ == "__main__":
    sys.exit(main())
