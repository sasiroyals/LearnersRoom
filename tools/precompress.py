"""Pre-compressed copies of the files CloudFront will not compress itself (audit findings LR2-PERF-001, LR2-PERF-002).

CloudFront compresses an object on the fly only when it is between 1,000 and 10,000,000 bytes and its content type
is on CloudFront's list. index.html (over 10 MB before the Phase 2 split) and PGlite's pglite.data
(binary/octet-stream) fell outside that, so they were served uncompressed. index.html keeps its copies after the
split because it is the first thing every visit loads; the track bundles in b/ are left to CloudFront. The deploy writes a Brotli (quality 11) and a gzip (level 9) copy next to each such
file and uploads them with Content-Encoding set; the hosting template's viewer-request function sends a browser the
.br or .gz copy its Accept-Encoding allows, and the original otherwise.

    python tools/precompress.py --out dist     copy index.html and assets/ to dist/ and add the .br and .gz copies
    python tools/precompress.py --list         print the files that need copies (one site path per line)
    python tools/precompress.py --sizes        print raw, gzip and Brotli sizes of every deployable file
"""
from __future__ import annotations

import argparse
import gzip
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIMIT = 9_500_000            # stay well under CloudFront's 10,000,000-byte compression limit
MIN = 1_000                  # CloudFront does not compress anything smaller either

# content types CloudFront compresses (a subset of its documented list: the types this site serves)
TYPES = {".html": "text/html; charset=utf-8", ".js": "application/javascript", ".mjs": "text/javascript; charset=utf-8",
         ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".txt": "text/plain",
         ".wasm": "application/wasm", ".md": "text/markdown", ".xml": "application/xml"}
COMPRESSIBLE = set(TYPES)
BINARY_TYPE = "application/octet-stream"


def deployable() -> list[Path]:
    files = [ROOT / "index.html", ROOT / "robots.txt", ROOT / "sitemap.xml"]   # robots and sitemap: LR-SEO-001
    files += sorted(p for p in (ROOT / "b").glob("*.js"))    # the track bundles (build.py, Phase 2 B2)
    files += sorted(p for p in (ROOT / "p").glob("*.js"))    # the premium lessons (build.py PREMIUM_DIR, LR-SEC-004)
    files += sorted(p for p in (ROOT / "assets").rglob("*") if p.is_file())
    return files


def site_path(p: Path) -> str:
    return "/" + p.relative_to(ROOT).as_posix()


def content_type(p: Path) -> str:
    return TYPES.get(p.suffix.lower(), BINARY_TYPE)


def needs_copies(p: Path) -> bool:
    """True when CloudFront would serve this file uncompressed although compressing it saves bytes."""
    size = p.stat().st_size
    if size < MIN:
        return False
    if p == ROOT / "index.html":
        # the shell every visit loads first (since the Phase 2 split it is under the limit): Brotli 11 here is smaller
        # than what CloudFront's on-the-fly compression sends, and the first load is what the Home budget measures
        return True
    if size > LIMIT:
        return True
    if p.suffix.lower() in COMPRESSIBLE:
        return False
    # an uncompressible type: only worth it when the bytes actually shrink (images and archives do not)
    return len(gzip.compress(p.read_bytes(), 6)) < size * 0.9


def plan() -> list[str]:
    return [site_path(p) for p in deployable() if needs_copies(p)]


def brotli_bytes(data: bytes) -> bytes:
    import brotli  # MIT; installed by the deploy workflow
    return brotli.compress(data, quality=11, mode=brotli.MODE_TEXT if data[:1] == b"<" else brotli.MODE_GENERIC)


def write(out: Path) -> list[str]:
    if out.exists():
        shutil.rmtree(out)
    made = []
    for p in deployable():
        dest = out / p.relative_to(ROOT)
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(p, dest)
        if needs_copies(p):
            data = p.read_bytes()
            dest.with_name(dest.name + ".br").write_bytes(brotli_bytes(data))
            dest.with_name(dest.name + ".gz").write_bytes(gzip.compress(data, 9, mtime=0))
            made.append(site_path(p))
    return made


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--out", type=Path, help="write the deploy folder here")
    g.add_argument("--list", action="store_true", help="print the files that need pre-compressed copies")
    g.add_argument("--sizes", action="store_true", help="print raw, gzip and Brotli sizes")
    a = ap.parse_args(argv)
    if a.list:
        print("\n".join(plan()))
    elif a.sizes:
        for p in deployable():
            data = p.read_bytes()
            if len(data) < 100_000:
                continue
            try:
                br = len(brotli_bytes(data))
            except ImportError:
                br = None
            print(f"{site_path(p):55} raw {len(data):>11,}  gzip {len(gzip.compress(data, 9)):>10,}  br {br if br is None else f'{br:,}':>10}"
                  f"{'  (pre-compressed at deploy)' if needs_copies(p) else ''}")
    else:
        for s in write(a.out):
            print(f"{s}: .br and .gz written")


if __name__ == "__main__":
    main()
