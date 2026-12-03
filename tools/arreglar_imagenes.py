"""
Busca imagen para todas las cartas que TCGdex tiene sin foto y genera data/img-fixes.json.

1) Misma carta en pokemontcg.io (mismo set y número).
2) Si no existe, la misma carta (mismo nombre) de otra edición en TCGdex o pokemontcg.io.
Uso:  python tools/arreglar_imagenes.py
"""
import json, re, time, sys, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data" / "img-fixes.json"
TCG = "https://api.tcgdex.net/v2/en"
PT = "https://api.pokemontcg.io/v2"

# set de TCGdex -> set de pokemontcg.io
SETMAP = {
    "swsh4.5sv": "swsh45sv", "sm3.5": "sm35", "sm7.5": "sm75", "swsh12.5gg": "swsh12pt5gg", "smp": "smp",
    "ecard2": "ecard2", "ecard3": "ecard3", "svp": "svp", "swsh9tg": "swsh9tg", "swsh10tg": "swsh10tg",
    "swsh11tg": "swsh11tg", "swsh12tg": "swsh12tg", "exu": "ex10", "cel25cc": "cel25c", "cel25": "cel25",
    "swshp": "swshp", "sve": "sve", "hgssp": "hsp", "bwp": "bwp", "xyp": "xyp", "tk-ex-latia": "tk1a",
    "tk-ex-latio": "tk1b", "tk-ex-p": "tk2a", "tk-ex-m": "tk2b", "2011bw": "mcd11", "2012bw": "mcd12",
    "2014xy": "mcd14", "2015xy": "mcd15", "2016xy": "mcd16", "2017sm": "mcd17", "2018sm": "mcd18",
    "2019sm": "mcd19", "2021swsh": "mcd21", "2022swsh": "mcd22", "30th-c": "me55c", "bog": "bp", "pop6": "pop6",
    "pl2": "pl2", "sm2": "sm2", "sm6": "sm6", "sm10": "sm10", "xy8": "xy8", "ex5.5": "pop2",
}


def get(url):
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "tienda-cartas"}), timeout=60) as r:
                return json.load(r)
        except Exception as e:
            time.sleep(2 + i * 3)
    print("  ! fallo", url, file=sys.stderr)
    return None


def norm_num(n):
    n = urllib.parse.unquote(str(n)).upper()
    m = re.match(r"^([A-Z]*)0*(\d+)([A-Z]*)$", n)
    return f"{m.group(1)}{int(m.group(2))}{m.group(3)}" if m else n


def norm_name(s):
    s = s.lower().replace("’", "'").replace("é", "e").replace("δ", "delta")
    s = re.sub(r"\b(gx|ex|v|vmax|vstar)\b", lambda m: m.group(1), s)
    return re.sub(r"[^a-z0-9]+", "", s)


def main():
    print("Leyendo TCGdex…")
    series = [s["id"] for s in get(f"{TCG}/series") if s["id"] != "tcgp"]
    set_ids = [st["id"] for sid in series for st in (get(f"{TCG}/series/{sid}") or {}).get("sets", [])]
    with ThreadPoolExecutor(8) as ex:
        sets = dict(zip(set_ids, ex.map(lambda i: get(f"{TCG}/sets/{i}"), set_ids)))
    missing, by_name = [], {}
    for sid, d in sets.items():
        for c in (d or {}).get("cards", []):
            if c.get("image"):
                by_name.setdefault(norm_name(c["name"]), c["image"])
            else:
                missing.append((sid, c["id"], c["name"], c["localId"]))
    print(f"  {len(missing)} cartas sin imagen")

    fixes = {}
    need = sorted({SETMAP[s] for s, *_ in missing if s in SETMAP})
    print(f"Leyendo {len(need)} sets de pokemontcg.io…")
    pt_cards = {}
    for ps in need:
        page, cards = 1, []
        while True:
            d = get(f"{PT}/cards?q=set.id:{ps}&pageSize=250&page={page}&select=id,name,number,images")
            if not d:
                break
            cards += d["data"]
            if len(cards) >= d.get("totalCount", 0) or not d["data"]:
                break
            page += 1
        pt_cards[ps] = cards
        time.sleep(1.2)

    pt_by_name = {}
    for cards in pt_cards.values():
        for c in cards:
            pt_by_name.setdefault(norm_name(c["name"]), c["images"]["small"])

    exact = byname = 0
    for sid, cid, name, local in missing:
        url = None
        ps = SETMAP.get(sid)
        if ps:
            cand = [c for c in pt_cards.get(ps, []) if norm_num(c["number"]) == norm_num(local)]
            same = [c for c in cand if norm_name(c["name"]) == norm_name(name)] or cand
            if same:
                url = same[0]["images"]["small"]; exact += 1
        if not url:
            url = by_name.get(norm_name(name)) or pt_by_name.get(norm_name(name))
            if url:
                byname += 1
        if url:
            fixes[cid] = url
    OUT.write_text(json.dumps(fixes, separators=(",", ":")), encoding="utf-8")
    print(f"Listo: {exact} con su foto exacta, {byname} con la foto de otra edición, {len(missing) - len(fixes)} sin foto.")
    for sid, cid, name, local in missing:
        if cid not in fixes:
            print("   sin foto:", cid, name)


if __name__ == "__main__":
    main()
