"""Strict artifact checks, separate from nominal engineering validation.
PNG decoding via Pillow; checks LeoCAD v26.09 Wavefront group/face geometry.
No claim of exact topology, photo agreement, collision freedom or physical fit."""
import hashlib
import json
import math
from pathlib import Path
import re
import sys
from PIL import Image, ImageChops

TOLERANCE_LDU = 2.0  # diagnostic tolerance for renderer tessellation/rounding, not mechanical tolerance


def png_evidence(file):
    with Image.open(file) as source:
        if source.format != "PNG" or source.size != (800, 600):
            raise ValueError(f"Unexpected image format or dimensions: {file.name}")
        source.verify()
    with Image.open(file) as source:
        im = source.convert("RGBA")
    alpha = im.getchannel("A")
    corners = [(0, 0), (799, 0), (0, 599), (799, 599)]
    transparent = all(alpha.getpixel(p) <= 5 for p in corners)
    if transparent:
        mask = alpha.point(lambda n: 255 if n > 16 else 0)
    else:
        # The default LeoCAD backdrop can be vertically graduated.
        # Use the median of both border strips per row and test against it.
        rgb = im.convert("RGB")
        rows = []
        for y in range(600):
            edge = [rgb.getpixel((x, y)) for x in (0, 1, 2, 3, 796, 797, 798, 799)]
            rows.append(bytes(sorted(p[c] for p in edge)[len(edge)//2] for c in range(3))*800)
        bg = Image.frombytes("RGB", im.size, b"".join(rows))
        difference = ImageChops.difference(rgb, bg)
        a, b, c = difference.split()
        mask = ImageChops.lighter(ImageChops.lighter(a, b), c).point(lambda n: 255 if n > 18 else 0)
    box = mask.getbbox()
    count = mask.histogram()[255]
    if not box or count < 250 or count > 800*600*.90:
        raise ValueError(f"Blank or unusable foreground: {file.name} ({count} pixels)")
    if box[0] <= 1 or box[1] <= 1 or box[2] >= 799 or box[3] >= 599:
        raise ValueError(f"Foreground clipped or backdrop inconsistent: {file.name} {box}")
    return {"file": file.name, "foregroundPixels": count, "bounds": list(box),
            "rgbaSha256": hashlib.sha256(im.tobytes()).hexdigest(), "transparentBackdrop": transparent}


def obj_groups(file):
    vertices, groups = [], {}
    name = None
    # No external OBJ references or materials opened.
    if file.stat().st_size > 300_000_000:
        raise ValueError("OBJ exceeds worker size bound")
    with file.open(encoding="utf-8") as stream:
        for raw in stream:
            fields = raw.split()
            if not fields:
                continue
            if fields[0] == "v":
                if len(fields) != 4:
                    raise ValueError("Unexpected OBJ vertex")
                v = tuple(map(float, fields[1:]))
                if not all(math.isfinite(n) and abs(n) < 300_000 for n in v):
                    raise ValueError("Invalid OBJ vertex")
                vertices.append(v)
            elif fields[0] == "g":
                if len(fields) != 2 or not re.fullmatch(r"Piece\d+", fields[1]) or fields[1] in groups:
                    raise ValueError("Invalid or repeated LeoCAD piece group")
                name = fields[1]
                groups[name] = {"box": [math.inf]*3+[-math.inf]*3, "faces": 0}
            elif fields[0] == "f":
                if name is None or len(fields) < 4:
                    raise ValueError("Ungrouped or malformed OBJ face")
                g = groups[name]
                for field in fields[1:]:
                    i = int(field.split("/")[0])
                    if i < 1 or i > len(vertices):
                        raise ValueError("Invalid OBJ vertex index")
                    for axis, n in enumerate(vertices[i-1]):
                        g["box"][axis] = min(g["box"][axis], n)
                        g["box"][axis+3] = max(g["box"][axis+3], n)
                g["faces"] += 1
    if not groups or any(not g["faces"] for g in groups.values()):
        raise ValueError("Empty exported geometry group(s)")
    return list(groups.values())


def compare_geometry(expected, actual):
    if len(expected) != len(actual):
        raise ValueError(f"OBJ piece count mismatch: {len(expected)} expected, {len(actual)} actual")
    # One-to-one matching (including repeated/coincident parts). Do not
    # assume LeoCAD retains source placement order.
    edges = []
    for e in expected:
        candidates = [(max(abs(x-y) for x,y in zip(e["box"], a["box"])), i) for i,a in enumerate(actual)]
        edges.append([i for error,i in sorted(candidates) if error <= TOLERANCE_LDU])
    match = {}
    def augment(e, seen):
        for a in edges[e]:
            if a in seen:
                continue
            seen.add(a)
            if a not in match or augment(match[a], seen):
                match[a] = e
                return True
        return False
    for e in sorted(range(len(expected)), key=lambda i: len(edges[i])):
        if not augment(e, set()):
            raise ValueError(f"No one-to-one OBJ bounds match for {expected[e]['id']} ({expected[e]['modelId']})")
    max_error = max(abs(x-y) for a,e in match.items() for x,y in zip(actual[a]["box"], expected[e]["box"]))
    return {"matchedPieces": len(match), "faceCount": sum(x["faces"] for x in actual),
            "maxBoundsErrorLdu": round(max_error, 4), "toleranceLdu": TOLERANCE_LDU}


def verify(folder):
    m = json.loads((folder/"report.json").read_text())
    expected = json.loads((folder/"expected-geometry.json").read_text())
    if len(expected) != m["partCount"] or not expected:
        raise ValueError("Expected geometry count mismatch")
    images = [png_evidence(folder/Path(j["file"]).name) for j in m["jobs"] if j["id"] != "inventory"]
    views = [i for i in images if not i["file"].startswith("step-")]
    steps = [i for i in images if i["file"].startswith("step-")]
    if len(views) != 9 or len({i["rgbaSha256"] for i in views}) < 3:
        raise ValueError("Missing views or repeated render despite different camera poses")
    if m["explicitSteps"] and (not steps or len({i["rgbaSha256"] for i in steps}) != len(steps)):
        raise ValueError("Missing or repeated explicit-step illustration")
    return {"images": images, "geometry": compare_geometry(expected, obj_groups(folder/"model.obj")),
            "physicalFitCertified": False}


if __name__ == "__main__":
    print(json.dumps(verify(Path(sys.argv[1]))))
