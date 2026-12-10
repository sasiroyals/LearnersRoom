"""Third-party licence records for Learners Room.

    python tools/licenses.py           write THIRD_PARTY_NOTICES.md and third_party/sbom.cdx.json
    python tools/licenses.py --check   fail if anything the code uses is missing from third_party/inventory.toml,
                                       a version or licence is wrong, or the written files are out of date

What --check looks at:
  * every CDN address in src/ (jsDelivr packages and Google Fonts families) must match a "loaded" entry, version included
  * every file in assets/vendor/ (other than READMEs and licence copies) must be listed by a "shipped" entry
  * every devDependency in package.json, every requirement in infra/cdk/requirements*.txt and every `uses:` action in
    .github/workflows/ must have a "build" entry (pinned versions must match)
  * each entry's licence must be on the allowed list, and shipped/loaded entries must have their licence text file
  * THIRD_PARTY_NOTICES.md and third_party/sbom.cdx.json must match what this script writes
"""
from __future__ import annotations

import json
import re
import sys
import tomllib
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INVENTORY = ROOT / "third_party" / "inventory.toml"
NOTICES = ROOT / "THIRD_PARTY_NOTICES.md"
SBOM = ROOT / "third_party" / "sbom.cdx.json"
USES = ("shipped", "loaded", "build", "guidance")
REQUIRED = ("name", "version", "use", "what", "source", "licence", "licence_from", "copyright", "modified")


def load() -> dict:
    return tomllib.loads(INVENTORY.read_text(encoding="utf-8"))


def spdx_ids(expr: str) -> list[str]:
    return [p for p in re.split(r"\s+(?:OR|AND)\s+|[()]", expr) if p.strip()]


# ---------- what the code actually uses ----------

def cdn_packages() -> dict[str, str]:
    """{package: version} for every jsDelivr npm address in src/."""
    found = {}
    for path in (ROOT / "src").rglob("*"):
        if path.suffix not in (".js", ".html", ".css", ".py"):
            continue
        for name, ver in re.findall(r"cdn\.jsdelivr\.net/npm/((?:@[\w.-]+/)?[\w.-]+)@([\w.-]+)", path.read_text(encoding="utf-8")):
            found[name] = ver
    return found


def font_families() -> set[str]:
    fams = set()
    for path in (ROOT / "src").rglob("*.html"):
        for q in re.findall(r"fonts\.googleapis\.com/css2\?([^\"'\s>]+)", path.read_text(encoding="utf-8")):
            fams |= {f.split(":")[0].replace("+", " ") for f in re.findall(r"family=([^&]+)", q)}
    return fams


def vendor_files() -> set[str]:
    out = set()
    for p in (ROOT / "assets" / "vendor").rglob("*"):
        if p.is_file() and p.name != "README.md" and "LICENSE" not in p.name.upper():
            out.add(p.relative_to(ROOT).as_posix())
    return out


def declared_build_deps() -> dict[str, str]:
    """{name: version spec or ''} from package.json, requirements files and workflow `uses:` lines."""
    out = {}
    pkg = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    for sect in ("dependencies", "devDependencies"):
        out.update(pkg.get(sect, {}))
    for req in sorted((ROOT / "infra" / "cdk").glob("requirements*.txt")):
        for line in req.read_text(encoding="utf-8").splitlines():
            line = line.split("#")[0].strip()
            if not line or line.startswith("-"):
                continue
            m = re.match(r"([A-Za-z0-9_.-]+)(\[[^\]]*\])?\s*(.*)", line)
            out[m.group(1).lower()] = m.group(3).lstrip("=").strip() if m.group(3).startswith("==") else m.group(3).strip()
    for wf in sorted((ROOT / ".github" / "workflows").glob("*.yml")):
        for name, ver in re.findall(r"uses:\s*([\w.-]+/[\w.-]+)@([\w.-]+)", wf.read_text(encoding="utf-8")):
            out[name] = ver
        for name in re.findall(r"npx\s+-y\s+((?:@[\w.-]+/)?[\w.-]+)@", wf.read_text(encoding="utf-8")):
            out.setdefault(name, "")
    return out


# ---------- checks ----------

def problems(inv: dict) -> list[str]:
    errs = []
    allowed = set(inv["allowed"])
    deps = inv["dep"]
    by_name = {d["name"]: d for d in deps}
    for d in deps:
        for k in REQUIRED:
            if not d.get(k):
                errs.append(f"{d.get('name', '?')}: missing '{k}'")
        if d.get("use") not in USES:
            errs.append(f"{d['name']}: use must be one of {USES}")
        bad = [i for i in spdx_ids(d.get("licence", "")) if i not in allowed]
        if bad:
            errs.append(f"{d['name']}: licence {bad} is not on the allowed list {sorted(allowed)}; review it before use")
        if d.get("use") in ("shipped", "loaded", "guidance"):
            lf = d.get("licence_file")
            if not lf or not (ROOT / lf).is_file() or (ROOT / lf).stat().st_size < 200:
                errs.append(f"{d['name']}: licence text {lf!r} is missing")
        if d.get("parent") and d["parent"] not in by_name:
            errs.append(f"{d['name']}: parent {d['parent']!r} is not in the inventory")

    loaded_urls = " ".join(u for d in deps if d["use"] == "loaded" for u in d.get("urls", []))
    for name, ver in cdn_packages().items():
        if f"/npm/{name}@{ver}" not in loaded_urls:
            errs.append(f"src/ loads {name}@{ver} from jsDelivr but no 'loaded' entry lists that address")
    for fam in font_families():
        if fam.replace(" ", "+") not in loaded_urls:
            errs.append(f"src/ loads the {fam!r} font but no 'loaded' entry lists it")

    shipped = {f for d in deps if d["use"] == "shipped" for f in d.get("files", [])}
    for f in vendor_files() - shipped:
        errs.append(f"{f} is served to visitors but no 'shipped' entry lists it")
    for f in shipped:
        if not (ROOT / f).is_file():
            errs.append(f"{f} is listed as shipped but does not exist")
        m = re.search(r"-(\d+\.\d+\.\d+)\.m?js$", f) or re.match(r"assets/vendor/[\w.@-]+?-(\d+\.\d+\.\d+)/", f)
        owners = [d for d in deps if f in d.get("files", []) and not d.get("parent")]
        if m and owners and owners[0]["version"] != m.group(1):
            errs.append(f"{f}: its name says {m.group(1)} but the inventory says {owners[0]['version']}")

    build = {d["name"].lower(): d for d in deps if d["use"] == "build"}
    for name, spec in declared_build_deps().items():
        d = build.get(name.lower())
        if not d:
            errs.append(f"{name} ({spec or 'unpinned'}) is used to build or test the site but is not in the inventory")
            continue
        pinned = re.fullmatch(r"v?\d[\w.]*", spec or "")
        if pinned and d["version"] != spec:
            errs.append(f"{name}: the code pins {spec} but the inventory says {d['version']}")
    return errs


# ---------- written files ----------

def notices(inv: dict) -> str:
    deps = inv["dep"]
    head = """# Third-party notices

Learners Room's own code and content are covered by [LICENSE](LICENSE). The software, fonts and materials below
belong to their authors and stay under their own licences; nothing in Learners Room's licence changes or limits them.

This file is written by `python tools/licenses.py` from `third_party/inventory.toml`. Do not edit it by hand.
The full licence texts are in [assets/licenses/](assets/licenses/) and are served at
`https://learners-room.com/assets/licenses/`. The site lists the same credits at `#/credits`.

"""
    groups = [("shipped", "Served from learners-room.com"),
              ("loaded", "Downloaded by the browser from public CDNs (we do not host copies)"),
              ("guidance", "Used as guidance only (nothing redistributed)"),
              ("build", "Build, test and deploy tools (never sent to visitors)")]
    out = [head]
    for use, title in groups:
        out.append(f"## {title}\n")
        for d in [x for x in deps if x["use"] == use]:
            out.append(f"### {d['name']} {d['version']}\n")
            rows = [("What it does", d["what"]), ("Source", d["source"]), ("Licence", d["licence"]),
                    ("Copyright", d["copyright"]), ("Licence text", d.get("licence_file", "")),
                    ("Licence text taken from", d["licence_from"]), ("Modified by us", d["modified"]),
                    ("Inside", d.get("parent", "")), ("Obligations", d.get("obligations", ""))]
            out.extend(f"- **{k}:** {v}" for k, v in rows if v)
            out.append("")
    return "\n".join(out).rstrip() + "\n"


def sbom(inv: dict) -> str:
    comps = []
    for d in inv["dep"]:
        ref = f"{d['name']}@{d['version']}"
        c = {"type": "library", "bom-ref": ref, "name": d["name"], "version": d["version"],
             "scope": "required" if d["use"] in ("shipped", "loaded") else "excluded",
             "licenses": [{"expression": d["licence"]}] if " " in d["licence"] else [{"license": {"id": d["licence"]}}],
             "copyright": d["copyright"],
             "externalReferences": [{"type": "vcs", "url": d["source"]}],
             "properties": [{"name": "learnersroom:use", "value": d["use"]},
                            {"name": "learnersroom:modified", "value": d["modified"]}]}
        if d.get("parent"):
            c["properties"].append({"name": "learnersroom:inside", "value": d["parent"]})
        for u in d.get("urls", []):
            c["externalReferences"].append({"type": "distribution", "url": u})
        comps.append(c)
    doc = {"bomFormat": "CycloneDX", "specVersion": "1.5",
           "serialNumber": "urn:uuid:" + str(uuid.uuid5(uuid.NAMESPACE_URL, "https://learners-room.com/sbom")),
           "version": 1,
           "metadata": {"component": {"type": "application", "name": "Learners Room", "bom-ref": "learnersroom"},
                        "tools": {"components": [{"type": "application", "name": "tools/licenses.py"}]}},
           "components": comps}
    return json.dumps(doc, indent=2, ensure_ascii=False) + "\n"


def credits_data(inv: dict) -> list[dict]:
    """What the site's credits page shows: everything visitors receive, plus guidance credits."""
    keep = ("name", "version", "use", "what", "source", "licence", "licence_file", "copyright", "parent", "modified")
    return [{k: d[k] for k in keep if d.get(k)} for d in inv["dep"] if d["use"] != "build"]


def main() -> None:
    inv = load()
    errs = problems(inv)
    want = {NOTICES: notices(inv), SBOM: sbom(inv)}
    if "--check" in sys.argv:
        for path, text in want.items():
            if not path.exists() or path.read_text(encoding="utf-8") != text:
                errs.append(f"{path.relative_to(ROOT)} is out of date: run  python tools/licenses.py")
        if errs:
            print("Licence check failed:\n  " + "\n  ".join(errs))
            raise SystemExit(1)
        n = len(inv["dep"])
        print(f"licence check passed: {n} third-party entries, all on the allowed list, notices and SBOM up to date")
        return
    if errs:
        print("Fix these first:\n  " + "\n  ".join(errs))
        raise SystemExit(1)
    for path, text in want.items():
        path.write_text(text, encoding="utf-8")
        print(f"wrote {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
