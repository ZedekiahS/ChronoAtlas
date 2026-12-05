"""Build the river layers drawn over the China and Rome block maps.

Lines come from Natural Earth 10m (public domain): rivers_lake_centerlines plus
the European supplement, selected by name and area, simplified, and merged with
the hand-traced courses in data/map-layers/rivers-hand-traced.v1.json.
Usage: python3 scripts/terrain/build-map-rivers.py   (writes both regions)
"""
import json
import math
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / "tmp" / "natural-earth"
BASE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"
FILES = ["ne_10m_rivers_lake_centerlines", "ne_10m_rivers_europe"]

# id, label, tier (1 = trunk river), Natural Earth names, lon/lat box the
# feature's midpoint must fall in (some names repeat elsewhere).
CHINA = [
    ("huang", "黄河", 1, ["Huang"], (95, 30, 120, 42)),
    ("jiang", "长江", 1, ["Jinsha", "Chang Jiang", "Yangtze"], (98, 25, 122, 33)),
    ("han", "汉水", 2, ["Han"], (106, 30, 115, 34)),
    ("huai", "淮水", 2, ["Huai"], (112, 31, 117, 34)),
    ("wei", "渭水", 2, ["Wei"], (104, 33.5, 111, 36)),
    ("jing", "泾水", 3, ["Jing"], (105, 34, 110, 36)),
    ("fen", "汾水", 3, ["Fen"], (110, 35, 113, 39.5)),
    ("qin", "沁水", 3, ["Qin"], (111.5, 34.5, 114, 37)),
    ("zhang", "漳水", 3, ["Zhang"], (112, 35.5, 116.5, 37.5)),
    ("ying", "颍水", 3, ["Ying"], (113, 32, 117, 34.5)),
    ("dan", "丹水", 3, ["Dan"], (109.5, 32.5, 112, 34.5)),
    ("jialing", "西汉水·嘉陵江", 3, ["Jialing"], (105, 29, 108, 35)),
    ("min", "岷江", 3, ["Min"], (103, 28, 105, 30.5)),
    ("tuo", "沱江", 3, ["Tuo"], (103, 28.5, 106, 33.5)),
    ("wu", "延江（乌江）", 3, ["Wu"], (104, 26, 109, 30)),
    ("xiang", "湘水", 2, ["Xiang"], (110, 25, 114, 30)),
    ("yuan", "沅水", 3, ["Yuan"], (107, 25.5, 114, 30)),
    ("gan", "赣水", 2, ["Gan"], (113.5, 24, 117, 30)),
    ("zhe", "浙江", 3, ["Fuchun"], (117, 29, 121, 31)),
    ("xi", "郁水（西江）", 2, ["Hongshui", "Quan", "Xun", "Xi"], (106, 22, 114, 26)),
    ("liao", "辽水", 2, ["Liao"], (121, 40, 125, 44)),
    ("luan", "濡水", 3, ["Luan"], (115.5, 39, 120, 42.5)),
    ("lei", "漯水", 3, ["Sanggan", "Yongding"], (111.5, 38.5, 117.5, 41)),
    ("yalu", "马訾水（鸭绿江）", 3, ["Yalu"], (123.5, 39.5, 129, 42.5)),
]
ROME = [
    ("rhenus", "Rhenus · 莱茵河", 1, ["Rhein", "Rhin", "Rhine", "Nederrijn", "Waal"], (3, 46, 10, 52.5)),
    ("danuvius", "Danuvius · 多瑙河", 1, ["Donau", "Danube", "Bratul Sfintu Gheorghe"], (8, 43, 30, 49.5)),
    ("nilus", "Nilus · 尼罗河", 1, ["Nile", "Rosetta Branch", "Damietta Branch"], (29, 20, 35, 32)),
    ("euphrates", "Euphrates · 幼发拉底河", 1, ["Firat", "Al Furat", "Euphrates", "Shatt al Arab"], (36, 29, 49, 41)),
    ("tigris", "Tigris · 底格里斯河", 2, ["Dicle", "Tigris"], (38, 30, 48.5, 39)),
    ("rhodanus", "Rhodanus · 罗讷河", 2, ["Rhône"], (3.5, 43, 9, 47)),
    ("padus", "Padus · 波河", 2, ["Po"], (6.5, 44, 13, 46)),
    ("tiberis", "Tiberis · 台伯河", 3, ["Tevere"], (11, 41, 13, 44.5)),
    ("liger", "Liger · 卢瓦尔河", 3, ["Loire"], (-2.5, 44, 5, 48.5)),
    ("sequana", "Sequana · 塞纳河", 3, ["Seine"], (0, 47, 5.5, 50)),
    ("garumna", "Garumna · 加龙河", 3, ["Garonne"], (-1, 42, 2, 45.5)),
    ("iberus", "Iberus · 埃布罗河", 3, ["Ebro"], (-5, 40, 1.5, 43.5)),
    ("tagus", "Tagus · 塔霍河", 3, ["Tajo", "Tejo"], (-9.5, 38.5, -1, 41.5)),
    ("baetis", "Baetis · 瓜达尔基维尔河", 3, ["Guadalquivir"], (-7, 36.5, -2, 38.5)),
    ("iordanes", "Iordanes · 约旦河", 3, ["Jordan"], (35, 31, 36.5, 34)),
    ("halys", "Halys · 哈利斯河", 3, ["Kiz?lirmak", "Kızılırmak"], (32, 38, 38.5, 42)),
    ("savus", "Savus · 萨瓦河", 3, ["Sava"], (14, 44, 21, 46.5)),
    ("dravus", "Dravus · 德拉瓦河", 3, ["Drau", "Drava"], (12, 45, 19.5, 47)),
    ("tamesis", "Tamesis · 泰晤士河", 3, ["Thames"], (-2.5, 51, 1, 52)),
    ("mosella", "Mosella · 摩泽尔河", 3, ["Mosel"], (5.5, 47.5, 8, 51)),
    ("tyras", "Tyras · 德涅斯特河", 3, ["Dniester"], (22.5, 46, 31, 50)),
]
# Drop Natural Earth points east of this longitude: a hand-traced period course
# takes over there (data/map-layers/rivers-hand-traced.v1.json).
CLIP_EAST = {"huang": 113.7}
SIMPLIFY = {"china": 0.03, "rome": 0.04}


def load(name):
    path = CACHE / f"{name}.geojson"
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(BASE + f"{name}.geojson", timeout=120) as response:
            path.write_bytes(response.read())
    return json.loads(path.read_text())["features"]


def lines_of(geometry):
    if not geometry:
        return []
    return geometry["coordinates"] if geometry["type"] == "MultiLineString" else [geometry["coordinates"]]


def rdp(points, tolerance):
    if len(points) < 3:
        return points
    (x1, y1), (x2, y2) = points[0][:2], points[-1][:2]
    dx, dy = x2 - x1, y2 - y1
    norm = math.hypot(dx, dy) or 1e-12
    best, index = -1.0, 0
    for i in range(1, len(points) - 1):
        px, py = points[i][:2]
        distance = abs(dy * px - dx * py + x2 * y1 - y2 * x1) / norm if math.hypot(dx, dy) else math.hypot(px - x1, py - y1)
        if distance > best:
            best, index = distance, i
    if best <= tolerance:
        return [points[0], points[-1]]
    return rdp(points[:index + 1], tolerance)[:-1] + rdp(points[index:], tolerance)


def build(region, specs, features, hand):
    rivers = []
    for river_id, label, tier, names, (w, s, e, n) in specs:
        parts = []
        for feature in features:
            if feature["properties"].get("name") not in names:
                continue
            for line in lines_of(feature["geometry"]):
                mid = line[len(line) // 2]
                if river_id in CLIP_EAST:
                    line = [p for p in line if p[0] <= CLIP_EAST[river_id]]
                    if len(line) < 2:
                        continue
                    mid = line[len(line) // 2]
                if w <= mid[0] <= e and s <= mid[1] <= n:
                    parts.append([[round(x, 3), round(y, 3)] for x, y in (p[:2] for p in rdp(line, SIMPLIFY[region]))])
        extra = [r for r in hand if r.get("joins") == river_id]
        for r in extra:
            parts.append(r["coordinates"])
        if not parts:
            raise SystemExit(f"{region}: no Natural Earth line for {river_id} {names}")
        rivers.append({"id": river_id, "name": label, "tier": tier, "lines": parts,
                       **({"handTraced": [r["basis"] for r in extra]} if extra else {})})
    for r in hand:
        if r.get("region") == region and not r.get("joins"):
            rivers.append({"id": r["id"], "name": r["name"], "tier": r["tier"], "lines": [r["coordinates"]], "handTraced": [r["basis"]]})
    return rivers


def main():
    features = [f for name in FILES for f in load(name)]
    hand = json.loads((ROOT / "data/map-layers/rivers-hand-traced.v1.json").read_text())["rivers"]
    for region, specs in (("china", CHINA), ("rome", ROME)):
        out = ROOT / f"data/map-layers/{region}-rivers.v1.json"
        payload = {
            "source": "Natural Earth 10m rivers + lake centerlines and European supplement (public domain), simplified; hand-traced additions from data/map-layers/rivers-hand-traced.v1.json",
            "note": "Modern courses except where a hand-traced period course replaces them (see handTraced on each river).",
            "rivers": build(region, specs, features, [r for r in hand if r["region"] == region]),
        }
        out.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n")
        print(out, sum(len(l) for r in payload["rivers"] for l in r["lines"]), "points", out.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
