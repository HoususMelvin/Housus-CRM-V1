# Builds kl-regions.json (the five KL region shapes used by regions.ts) from KL's 11 parliamentary constituencies.
# Not part of the website build; run by hand only when the grouping below changes:
#   curl -sL -o /tmp/pen2018.geojson https://raw.githubusercontent.com/Thevesh/paper-meco-maps/main/data/geojson/delimitations/peninsular_2018_parlimen.geojson
#   python3 -c "import json;d=json.load(open('/tmp/pen2018.geojson'));json.dump({'type':'FeatureCollection','features':[f for f in d['features'] if f['properties']['state']=='W.P. Kuala Lumpur']},open('/tmp/kl.geojson','w'))"
#   uv run --with shapely python src/data/kl-regions.build.py /tmp/kl.geojson src/data/kl-regions.json
import json, sys
from shapely.geometry import shape, mapping
from shapely.ops import unary_union
kl=json.load(open(sys.argv[1]))['features']
by={f['properties']['code_parlimen']:shape(f['geometry']) for f in kl}
names={f['properties']['code_parlimen']:f['properties']['parlimen'] for f in kl}
GROUPS={
 "Central":["P.120"],
 "North":["P.114","P.115","P.116"],
 "East":["P.118","P.119","P.123"],
 "South":["P.122","P.124"],
 "West":["P.117","P.121"],
}
assert sorted(sum(GROUPS.values(),[]))==sorted(by), "every KL constituency in exactly one region"
feats=[]
for r,codes in GROUPS.items():
    g=unary_union([by[c].buffer(0) for c in codes]).buffer(0.00005).buffer(-0.00005).simplify(0.0003, preserve_topology=True)
    m=mapping(g)
    def rnd(o):
        if isinstance(o,(list,tuple)):
            return [rnd(x) for x in o] if not isinstance(o[0],(int,float)) else [round(o[0],5),round(o[1],5)]
        return o
    feats.append({"type":"Feature","properties":{"region":r,"constituencies":[names[c] for c in codes]},"geometry":{"type":m["type"],"coordinates":rnd(m["coordinates"])}})
    print(r, m["type"], sum(len(x[0]) if m["type"]=="MultiPolygon" else len(x) for x in m["coordinates"]), file=sys.stderr)
json.dump({"type":"FeatureCollection","features":feats},open(sys.argv[2],'w'),separators=(',',':'))
