#!/usr/bin/env python3
"""Download the CC0 assets a Pro-tier scene needs, with a licence check, into pro/assets/.

Allowed sources (site-wide CC0, checked 2026-12-22):
  polyhaven  https://polyhaven.com/license        "Our assets are all licensed as CC0"
  ambientcg  https://docs.ambientcg.com/license/  "All ambientCG assets are provided under the CC0 1.0 Universal License"
Anything else is refused: add it by hand only after you have read its licence page, and log it in LICENSES.md.

usage: python3 fetch_assets.py [manifest.json] [--out assets]
manifest entries:
  {"source":"polyhaven","id":"studio_small_09","kind":"hdri","res":"2k","fmt":"hdr"}
  {"source":"polyhaven","id":"metal_plate","kind":"texture","res":"2k","maps":["Diffuse","Rough","nor_gl","Displacement"]}
  {"source":"polyhaven","id":"<model id>","kind":"model","res":"2k"}            (glTF + its textures)
  {"source":"ambientcg","id":"Metal049A","kind":"texture","res":"2K-JPG"}       (zip, unpacked)
"""
import json, os, sys, urllib.request, zipfile, io, datetime, hashlib

LICENCE = {
    "polyhaven": ("CC0 1.0", "https://polyhaven.com/license"),
    "ambientcg": ("CC0 1.0", "https://docs.ambientcg.com/license/"),
}
UA = {"User-Agent": "figma-style-2-pro-tier/1.0 (asset fetch)"}

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
        return r.read()

def jget(url):
    return json.loads(get(url))

def save(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "wb").write(data)
    return path

def polyhaven(a, out):
    info = jget(f"https://api.polyhaven.com/info/{a['id']}")   # 404s (HTTPError) if the id is not a Poly Haven asset
    files = jget(f"https://api.polyhaven.com/files/{a['id']}")
    got = []
    if a["kind"] == "hdri":
        f = files["hdri"][a.get("res", "2k")][a.get("fmt", "hdr")]
        d = get(f["url"])
        if f.get("md5") and hashlib.md5(d).hexdigest() != f["md5"]:
            raise SystemExit(f"md5 mismatch for {a['id']}")
        got.append(save(os.path.join(out, "hdri", os.path.basename(f["url"])), d))
    elif a["kind"] == "texture":
        for m in a.get("maps", ["Diffuse", "Rough", "nor_gl"]):
            fm = files[m][a.get("res", "2k")]
            f = fm.get("jpg") or fm.get("png") or fm.get("exr")
            got.append(save(os.path.join(out, "tex", a["id"], os.path.basename(f["url"])), get(f["url"])))
    elif a["kind"] == "model":
        g = files["gltf"][a.get("res", "2k")]["gltf"]
        base = os.path.join(out, "models", a["id"])
        got.append(save(os.path.join(base, os.path.basename(g["url"])), get(g["url"])))
        for rel, f in g.get("include", {}).items():
            got.append(save(os.path.join(base, rel), get(f["url"])))
    return info.get("name", a["id"]), f"https://polyhaven.com/a/{a['id']}", got

def ambientcg(a, out):
    j = jget(f"https://ambientcg.com/api/v2/full_json?id={a['id']}&include=downloadData")
    if not j.get("foundAssets"):
        raise SystemExit(f"ambientCG asset not found: {a['id']}")
    asset = j["foundAssets"][0]
    res = a.get("res", "2K-JPG")
    dl = [d for folder in asset["downloadFolders"].values() for cat in folder["downloadFiletypeCategories"].values()
          for d in cat["downloads"] if d.get("attribute") == res]
    if not dl:
        raise SystemExit(f"{a['id']}: no download with attribute {res}")
    z = zipfile.ZipFile(io.BytesIO(get(dl[0]["downloadLink"])))
    base = os.path.join(out, "tex", a["id"])
    z.extractall(base)
    return asset.get("displayName", a["id"]), f"https://ambientcg.com/a/{a['id']}", [os.path.join(base, n) for n in z.namelist()]

def main():
    args = sys.argv[1:]
    man = next((x for x in args if x.endswith(".json")), os.path.join(os.path.dirname(__file__), "assets.json"))
    out = args[args.index("--out") + 1] if "--out" in args else os.path.join(os.path.dirname(__file__), "assets")
    os.makedirs(out, exist_ok=True)
    rows = []
    for a in json.load(open(man))["assets"]:
        src = a["source"].lower()
        if src not in LICENCE:
            raise SystemExit(f"REFUSED {a}: source '{src}' is not on the CC0 allow-list (see the docstring)")
        name, page, got = {"polyhaven": polyhaven, "ambientcg": ambientcg}[src](a, out)
        lic, lic_url = LICENCE[src]
        rows.append(f"| {name} | {src} | {page} | {lic} ({lic_url}) | {datetime.date.today()} | {', '.join(os.path.relpath(g, out) for g in got)} |")
        print("ok", src, a["id"], len(got), "files")
    with open(os.path.join(out, "LICENSES.md"), "w") as f:
        f.write("| Asset | Source | Page | Licence | Fetched | Files |\n|---|---|---|---|---|---|\n" + "\n".join(rows) + "\n")

if __name__ == "__main__":
    main()
