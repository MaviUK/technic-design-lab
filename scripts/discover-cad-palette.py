"""Prepare a bounded, source-only bodywork candidate queue from a pinned archive.
No candidate is an executable/mapped part merely because its name matches.
"""
import argparse
import hashlib
import json
import pathlib
import re
import zipfile

ROOT = re.compile(r"^ldraw/parts/([a-z0-9][a-z0-9_-]{0,32})\.dat$", re.I)
CATEGORIES = ("fairing", "curved", "tapered", "small-panel", "other-panel")
LIMIT = 48


def category(description):
    s = description.lower()
    if not re.search(r"\btechnic\b", s) or not re.search(r"\bpanel\b|\bfairing\b", s):
        return None
    if re.search(r"\b(sticker|pattern|printed|assembly|complete|with logo|with pattern|shortcut)\b", s):
        return None
    if "fairing" in s:
        return "fairing"
    if re.search(r"\b(curved|rounded|bent|arched|curve|arch)\b", s):
        return "curved"
    if re.search(r"\b(tapered|angled|triangular|wedge|asymmetric)\b", s):
        return "tapered"
    dims = [int(n) for n in re.findall(r"\b\d+\b", s)]
    if dims and max(dims[:3]) <= 7:
        return "small-panel"
    return "other-panel"


def discover(archive, pin, mapped, limit=LIMIT):
    if not isinstance(limit, int) or not 1 <= limit <= LIMIT:
        raise ValueError("Invalid candidate budget")
    with open(archive, "rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != pin["archive_sha256"]:
            raise ValueError("Pinned official archive mismatch")
    if pin["release"] != mapped["release"]:
        raise ValueError("Archive and mapped registry releases differ")
    exclude = set(mapped["models"])
    rows = []
    with zipfile.ZipFile(archive) as z:
        seen = set()
        for entry in z.infolist():
            match = ROOT.fullmatch(entry.filename)
            if not match or entry.file_size > 512_000:
                continue
            model = match.group(1).lower()
            if model in seen:
                raise ValueError("Ambiguous duplicate root: " + model)
            seen.add(model)
            if model in exclude:
                continue
            # Scan only bounded official Part headers. Reject aliases, shortcuts,
            # subparts and unofficial data; later bundle verification is separate.
            with z.open(entry) as f:
                header = f.read(8192).decode("utf-8", "replace").splitlines()[:45]
            if not header or not header[0].startswith("0 "):
                continue
            desc = header[0][2:].strip()
            kind = category(desc)
            if not kind or not re.search(r"^0\s+!LDRAW_ORG\s+Part(?:\s|$)", "\n".join(header), re.M):
                continue
            if not any("!LICENSE" in line and ("CC BY" in line or "CC0" in line) for line in header):
                continue
            rows.append({"modelId": model, "description": desc[:180], "category": kind,
                         "status": "source-candidate-unmapped", "physicalFitCertified": False})
    groups = {kind: sorted((r for r in rows if r["category"] == kind),
                           key=lambda r: (r["description"].casefold(), r["modelId"])) for kind in CATEGORIES}
    chosen = []
    # Round-robin across shape families: a page of flat panels must not
    # starve fairings, tapered or curved profiles.
    for i in range(max([len(g) for g in groups.values()], default=0)):
        for kind in CATEGORIES:
            if i < len(groups[kind]) and len(chosen) < limit:
                chosen.append(groups[kind][i])
    return {"schema": "technic-cad-palette-discovery-v1", "release": pin["release"],
            "archive_sha256": pin["archive_sha256"], "eligibleByCategory": {k: len(v) for k, v in groups.items()},
            "limit": limit, "candidateCount": len(rows), "candidates": chosen,
            "automaticMapping": False, "physicalFitCertified": False}


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--archive", required=True)
    p.add_argument("--pin", default="scripts/ldraw-matched.json")
    p.add_argument("--mapped", default="scripts/ldraw-cad-source.json")
    p.add_argument("--output", required=True)
    args = p.parse_args()
    read = lambda path: json.loads(pathlib.Path(path).read_text())
    result = discover(args.archive, read(args.pin), read(args.mapped))
    out = pathlib.Path(args.output)
    out.mkdir(parents=True, exist_ok=True)
    (out / "candidates.json").write_text(json.dumps(result, indent=2) + "\n")
    (out / "bundle-manifest.json").write_text(json.dumps({
        "release": result["release"], "archive_sha256": result["archive_sha256"],
        "models": [r["modelId"] for r in result["candidates"]]}, indent=2) + "\n")
    print(json.dumps(result))


if __name__ == "__main__":
    main()
