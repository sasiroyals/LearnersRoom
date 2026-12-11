"""Integrity of the Python runners and typefaces the site serves from assets/vendor (LR-SEC-003; self-hosted since Phase 2 B4).

Skulpt 1.2.0 and Pyodide 0.29.5 are copies of their npm packages, byte for byte. Since Phase 2B the page fetches every
one of their files, checks its SHA-384 against the value written in src/js/04r-runframe.js (PY_SRI), and only then hands
it to the sandboxed runner frame (assets/run/), which has no network of its own. The Geist and Geist Mono woff2 files are copies of
@fontsource-variable/geist and geist-mono 5.3.1 (--from and --npm compare them too).

    python tools/sri.py                  print each pinned file's sha384 and whether the source holds that value
    python tools/sri.py --check          fail if a value in the source is missing or differs from the copy we serve
    python tools/sri.py --from DIR       also compare every copied file with unpacked npm packages
                                         (DIR/skulpt-1.2.0/package, DIR/pyodide-0.29.5/package)
    python tools/sri.py --npm            the same, after `npm pack` of both packages into a temporary folder (CI)
"""
import argparse
import base64
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# the files the source pins by hash: (copy we serve, source file holding its value, npm package dir, path in the package)
FILES = [(f"assets/vendor/{pkg}/{name}", "src/js/04r-runframe.js", pkg, rel) for pkg, name, rel in [
    ("skulpt-1.2.0", "skulpt.min.js", "dist/skulpt.min.js"), ("skulpt-1.2.0", "skulpt-stdlib.js", "dist/skulpt-stdlib.js"),
    ("pyodide-0.29.5", "pyodide.js", "pyodide.js"), ("pyodide-0.29.5", "pyodide.asm.js", "pyodide.asm.js"),
    ("pyodide-0.29.5", "pyodide.asm.wasm", "pyodide.asm.wasm"), ("pyodide-0.29.5", "python_stdlib.zip", "python_stdlib.zip"),
    ("pyodide-0.29.5", "pyodide-lock.json", "pyodide-lock.json")]]
# every copied file -> its path inside the npm package
COPIES = {
    "skulpt-1.2.0": {"skulpt.min.js": "dist/skulpt.min.js", "skulpt-stdlib.js": "dist/skulpt-stdlib.js"},
    "pyodide-0.29.5": {n: n for n in ("pyodide.js", "pyodide.asm.js", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json")},
    # the typefaces (app.css @font-face): the normal-style variable woff2 files, one per script
    "geist-5.3.1": {f"geist-{s}-wght-normal.woff2": f"files/geist-{s}-wght-normal.woff2" for s in ("cyrillic-ext", "cyrillic", "latin-ext", "latin", "vietnamese")},
    "geist-mono-5.3.1": {f"geist-mono-{s}-wght-normal.woff2": f"files/geist-mono-{s}-wght-normal.woff2" for s in ("cyrillic-ext", "cyrillic", "latin-ext", "latin", "symbols2", "vietnamese")},
}
NPM = {"skulpt-1.2.0": "skulpt@1.2.0", "pyodide-0.29.5": "pyodide@0.29.5",
       "geist-5.3.1": "@fontsource-variable/geist@5.3.1", "geist-mono-5.3.1": "@fontsource-variable/geist-mono@5.3.1"}
SRI = re.compile(r"sha384-[A-Za-z0-9+/]{64}")


def sri(data):
    return "sha384-" + base64.b64encode(hashlib.sha384(data).digest()).decode()


def in_source():
    """the integrity values written in the source, in FILES order"""
    vals = []
    for f in dict.fromkeys(f for _, f, _, _ in FILES):
        vals += SRI.findall((ROOT / f).read_text())
    return vals


def npm_unpack(tmp: Path) -> Path:
    import subprocess
    import tarfile
    for pkg, spec in NPM.items():
        subprocess.run(["npm", "pack", spec, "--silent"], cwd=tmp, check=True, stdout=subprocess.DEVNULL)
        with tarfile.open(tmp / (spec.lstrip("@").replace("/", "-").replace("@", "-") + ".tgz")) as t:
            t.extractall(tmp / pkg, filter="data")
    return tmp


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--from", dest="src", type=Path)
    ap.add_argument("--npm", action="store_true")
    a = ap.parse_args(argv)
    have = in_source()
    bad = []
    if len(have) != len(FILES):
        bad.append(f"expected {len(FILES)} integrity values in the source, found {len(have)}")
    for i, (path, f, _pkg, _rel) in enumerate(FILES):
        want = have[i] if i < len(have) else None
        got = sri((ROOT / path).read_bytes())
        print(path, got, "ok" if got == want else "DIFFERENT")
        if got != want:
            bad.append(f"{path} is {got}, {f} says {want}")
    for pkg, files in COPIES.items():
        have_files = {p.name for p in (ROOT / "assets" / "vendor" / pkg).iterdir() if p.is_file()}
        if have_files != set(files):
            bad.append(f"assets/vendor/{pkg} holds {sorted(have_files)}, expected {sorted(files)}")
    src = a.src
    if a.npm:
        import tempfile
        src = npm_unpack(Path(tempfile.mkdtemp()))
    if src:
        for pkg, files in COPIES.items():
            for name, rel in files.items():
                same = (ROOT / "assets" / "vendor" / pkg / name).read_bytes() == (src / pkg / "package" / rel).read_bytes()
                print(f"assets/vendor/{pkg}/{name}", "same as npm" if same else "DIFFERENT from npm")
                if not same:
                    bad.append(f"assets/vendor/{pkg}/{name} differs from {NPM[pkg]}'s {rel}")
    if bad:
        print("\n".join(bad))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
