"""Build data/rome-provinces-200.v1.json from the AWMC "roman_empire_ce_200" layers.

Usage: python3 scripts/rome/build-rome-provinces.py <path to a checkout of github.com/AWMC/geodata>
Needs: shapely>=2.1, numpy.

AWMC publishes the AD 200 empire extent as polygons and the provincial boundaries as unnamed,
partly unconnected lines. This script
  1. adds the few boundary lines AWMC lacks (SUPPLEMENT_LINES, approximate, marked in the output),
  2. cuts the extent along all lines, names each piece from SEEDS (one point inside each province),
  3. gives unnamed slivers and islands to the nearest named piece, and fills the cut gaps with
     Voronoi cells so neighbouring provinces share one border,
  4. simplifies to ~2 km and writes the named provinces.
The source data and this derived file are under the ODC Open Database License (ODbL 1.0).
"""
import json,sys,os,collections,math
from shapely.geometry import shape, mapping, Point, LineString, box

# id, latin name, zh name, seed lon, lat
SEEDS = [
 ("britannia-superior","Britannia Superior","上不列颠",-2.0,51.7),
 ("britannia-inferior","Britannia Inferior","下不列颠",-1.1,54.0),
 ("lugdunensis","Gallia Lugdunensis","卢格杜嫩西斯高卢",0.5,47.8),
 ("aquitania","Gallia Aquitania","阿基坦高卢",0.5,45.0),
 ("belgica","Gallia Belgica","比利时高卢",4.5,49.5),
 ("narbonensis","Gallia Narbonensis","纳博讷高卢",4.0,43.7),
 ("germania-inferior","Germania Inferior","下日耳曼",6.5,51.0),
 ("germania-superior","Germania Superior","上日耳曼",8.0,48.5),
 ("alpes-maritimae","Alpes Maritimae","滨海阿尔卑斯",6.9,44.1),
 ("alpes-cottiae","Alpes Cottiae","科蒂安阿尔卑斯",6.8,45.0),
 ("alpes-poeninae","Alpes Graiae et Poeninae","格莱阿与珀尼纳阿尔卑斯",7.2,45.9),
 ("raetia","Raetia","雷蒂亚",10.8,47.9),
 ("noricum","Noricum","诺里库姆",14.0,47.4),
 ("tarraconensis","Hispania Tarraconensis","塔拉科嫩西斯",-2.5,41.5),
 ("lusitania","Lusitania","卢西塔尼亚",-7.5,39.0),
 ("baetica","Baetica","贝提卡",-5.0,37.5),
 ("italia","Italia","意大利",12.5,42.5),
 ("sicilia","Sicilia","西西里",14.1,37.5),
 ("sardinia","Sardinia","撒丁",9.0,40.1),
 ("corsica","Corsica","科西嘉",9.1,42.2),
 ("pannonia-superior","Pannonia Superior","上潘诺尼亚",16.5,47.0),
 ("pannonia-inferior","Pannonia Inferior","下潘诺尼亚",18.3,46.4),
 ("dalmatia","Dalmatia","达尔马提亚",17.8,43.8),
 ("moesia-superior","Moesia Superior","上默西亚",21.5,43.8),
 ("moesia-inferior","Moesia Inferior","下默西亚",26.5,43.6),
 ("dacia","Dacia","达契亚",23.6,45.8),
 ("thracia","Thracia","色雷斯",25.5,42.0),
 ("macedonia","Macedonia","马其顿",22.0,40.8),
 ("epirus","Epirus","伊庇鲁斯",20.7,39.5),
 ("achaia","Achaia","亚该亚",22.4,37.6),
 ("asia","Asia","亚细亚",28.5,38.5),
 ("bithynia","Bithynia et Pontus","比提尼亚与本都",30.8,40.8),
 ("galatia","Galatia","加拉太",32.8,39.6),
 ("cappadocia","Cappadocia","卡帕多奇亚",37.5,39.5),
 ("lycia-pamphylia","Lycia et Pamphylia","吕基亚与潘菲利亚",30.5,36.9),
 ("cilicia","Cilicia","奇里乞亚",35.0,37.0),
 ("cyprus","Cyprus","塞浦路斯",33.2,35.1),
 ("creta-cyrenaica","Creta et Cyrenaica","克里特与昔兰尼加",24.5,35.3),
 ("cyrenaica-part","Creta et Cyrenaica","克里特与昔兰尼加",21.7,32.6),
 ("syria-coele","Syria Coele","叙利亚·科埃莱",37.0,36.2),
 ("syria-phoenice","Syria Phoenice","叙利亚·腓尼基",36.5,33.8),
 ("syria-palaestina","Syria Palaestina","叙利亚·巴勒斯坦",35.2,31.8),
 ("arabia","Arabia Petraea","阿拉伯",35.6,30.6),
 ("osrhoene","Osrhoene","奥斯若恩",38.8,37.1),
 ("mesopotamia","Mesopotamia","美索不达米亚",41.5,36.6),
 ("aegyptus","Aegyptus","埃及",31.0,27.0),
 ("africa","Africa Proconsularis","阿非利加",10.0,35.5),
 ("numidia","Numidia","努米底亚",6.5,35.6),
 ("mauretania-caesariensis","Mauretania Caesariensis","凯撒利亚毛里塔尼亚",2.5,35.6),
 ("mauretania-tingitana","Mauretania Tingitana","廷吉塔纳毛里塔尼亚",-5.8,34.6),
]

SUPPLEMENT_LINES = [
 {
  "id": "britannia-split",
  "note": "Superior/Inferior after the Severan division: Dee/Mersey to the Wash (approximate)",
  "coords": [
   [
    -3.6,
    53.3
   ],
   [
    -2.7,
    53.3
   ],
   [
    -1.8,
    53.2
   ],
   [
    -0.9,
    53.0
   ],
   [
    0.4,
    52.9
   ]
  ]
 },
 {
  "id": "bosporus",
  "note": "Thracia/Bithynia at the Bosporus",
  "coords": [
   [
    29.05,
    41.35
   ],
   [
    29.05,
    40.9
   ]
  ]
 },
 {
  "id": "hellespont",
  "note": "Thracia/Asia at the Hellespont",
  "coords": [
   [
    26.1,
    40.0
   ],
   [
    26.45,
    40.25
   ],
   [
    26.75,
    40.45
   ],
   [
    27.0,
    40.55
   ]
  ]
 },
 {
  "id": "galatia-cappadocia",
  "note": "Galatia/Cappadocia, Halys basin (approximate)",
  "coords": [
   [
    36.6,
    41.6
   ],
   [
    36.2,
    40.6
   ],
   [
    35.4,
    39.6
   ],
   [
    34.6,
    38.6
   ],
   [
    34.2,
    37.6
   ]
  ]
 }
]
# Extra points for Italy's Augustan regiones, which AWMC draws as separate areas.
EXTRA_SEEDS = [["italia", 11.2, 45.3], ["italia", 11.5, 43.2], ["italia", 13.7, 42.1], ["italia", 14.1, 41.2], ["italia", 12.8, 43.3], ["italia", 16.8, 40.9], ["italia", 16.5, 39.3], ["italia", 8.6, 44.5], ["italia", 9.0, 45.9], ["italia", 13.5, 43.2], ["italia", 12.5, 42.0]]

from shapely.ops import unary_union, nearest_points
from shapely import STRtree
base=os.path.join(sys.argv[1],'Cultural-Data','political_shading')+os.sep
ext=json.load(open(base+'roman_empire_ce_200_extent/roman_empire_ce_200_extent.geojson'))
lines=json.load(open(base+'roman_empire_ce_200_provinces/roman_empire_ce_200_provinces.geojson'))
extent=unary_union([shape(f['geometry']).buffer(0) for f in ext['features']])

L=unary_union([shape(f['geometry']) for f in lines['features'] if f['geometry'] and len(f['geometry']['coordinates'])>=2]+[LineString(s['coords']) for s in SUPPLEMENT_LINES])
TOL=0.12
parts=list(extent.difference(L.buffer(TOL)).geoms)

seeds=[(s[0],Point(s[3],s[4])) for s in SEEDS]+[(e[0],Point(e[1],e[2])) for e in EXTRA_SEEDS]
owner={}
for i,p in enumerate(parts):
  ids={sid for sid,pt in seeds if p.contains(pt)}
  if len(ids)>1: print('MERGED',round(p.area,2),sorted(ids))
  if ids: owner[i]=sorted(ids)[0]
found=set(owner.values())
print('missing', [s[0] for s in SEEDS if s[0] not in found])
seeded=[i for i in owner]
for i,p in enumerate(parts):
  if i in owner: continue
  if p.area>0.2: c=p.representative_point(); print('UNSEEDED big',round(p.area,2),round(c.x,2),round(c.y,2))
  best=min(seeded,key=lambda j:parts[j].distance(p))
  owner[i]=owner[best]
prov=collections.defaultdict(list)
for i,p in enumerate(parts): prov[owner[i]].append(p)
P={k:unary_union(v) for k,v in prov.items()}
# fill gaps with Voronoi cells of densified province boundaries
import shapely, numpy as np
from shapely.geometry import MultiPoint
gap=extent.difference(unary_union(list(P.values())))
pts=[];lab=[]
for k,g in P.items():
  b=shapely.segmentize(g.boundary,0.03)
  for p in getattr(b,'geoms',[b]):
    for c in p.coords: pts.append(c); lab.append(k)
pts=np.array(pts)
_,uniq=np.unique(np.round(pts,6),axis=0,return_index=True)
pts=pts[uniq]; lab=[lab[i] for i in uniq]
vor=shapely.voronoi_polygons(MultiPoint(pts),ordered=True,extend_to=extent.envelope.buffer(1))
add=collections.defaultdict(list)
cells=list(vor.geoms)
gtree=STRtree(cells)
gp=shapely.prepared.prep(gap) if hasattr(shapely,'prepared') else None
for idx in gtree.query(gap,predicate='intersects'):
  c=cells[idx].intersection(gap)
  if not c.is_empty: add[lab[idx]].append(c)
for k in add: P[k]=unary_union([P[k]]+add[k])
merge={'cyrenaica-part':'creta-cyrenaica'}
for a,b in merge.items():
  if a in P: P[b]=unary_union([P[b],P.pop(a)])

# ---- export ----
def write_output(provinces):
  here=os.path.dirname(os.path.abspath(__file__))
  doc={
    "schemaVersion":1,
    "id":"rome-provinces-200",
    "title":"Roman provinces around AD 200",
    "coordinateSystem":"wgs84-lonlat",
    "license":"ODbL-1.0",
    "attribution":"Province geometry derived from the Ancient World Mapping Center (AWMC) geodata, roman_empire_ce_200_extent and roman_empire_ce_200_provinces, ODC Open Database License 1.0. AWMC data is derived from the Barrington Atlas of the Greek and Roman World and OpenStreetMap.",
    "sourceUrl":"https://github.com/AWMC/geodata",
    "derivation":"scripts/rome/build-rome-provinces.py",
    "notes":"Borders follow the Severan arrangement around AD 200 (Syria divided 194, Osrhoene 195, Mesopotamia c. 198, Britain divided under Severus or Caracalla). The same borders are used for every year 193-284; changes in provincial organisation are explained in the control notes, not redrawn.",
    "supplements":[{"id":s["id"],"note":s["note"]} for s in SUPPLEMENT_LINES],
    "provinces":provinces,
  }
  path=os.path.join(here,'..','..','data','rome-provinces-200.v1.json')
  with open(path,'w',encoding='utf-8') as f:
    json.dump(doc,f,ensure_ascii=False,separators=(',',':')); f.write('\n')

from shapely.geometry import Polygon, MultiPolygon
meta={s[0]:s for s in SEEDS}
out=[]
for k,g in P.items():
  if k not in meta: continue
  g=g.simplify(0.02,preserve_topology=True)
  polys=[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>=0.004]
  rings=[]
  for p in sorted(polys,key=lambda p:-p.area):
    rings.append([[round(x,3),round(y,3)] for x,y in p.exterior.coords])
    for h in p.interiors:
      if Polygon(h).area>0.01: rings.append([[round(x,3),round(y,3)] for x,y in h.coords])
  main=max(polys,key=lambda p:p.area)
  lab=main.representative_point() if not main.contains(Point(meta[k][3],meta[k][4])) else Point(meta[k][3],meta[k][4])
  out.append({"id":k,"name":meta[k][1],"zh":meta[k][2],"label":[round(lab.x,2),round(lab.y,2)],"rings":rings})
order=[s[0] for s in SEEDS]
out.sort(key=lambda p:order.index(p['id']))
write_output(out)
print('export',len(out),sum(len(r) for p in out for r in p['rings']),'points')
