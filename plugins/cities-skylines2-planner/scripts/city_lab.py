"""Read-only CS2 asset census and eight small urban-design counterfactuals."""
from __future__ import annotations
import argparse, hashlib, json, math, statistics
from collections import Counter, defaultdict
from pathlib import Path

DEFAULT = Path(__file__).resolve().parents[1] / 'data/assets.json'
ALIASES = dict(地铁='metro',铁路='rail',公交='bus',道路='road',景观='landscape',步道='walk',
               有轨电车='tram',港口='ship',航空='air',树木='tree',建筑='building',装饰='decoration')

def census(data, query):
    assets = data['assets']
    if not isinstance(assets,list) or not assets:
        raise ValueError('empty or invalid asset snapshot')
    groups = defaultdict(list)
    term = ALIASES.get(query, query.casefold())
    hits, uncertain = [], []
    sizes = 0
    for i,row in enumerate(assets):
        if not isinstance(row,dict) or not isinstance(row.get('id'),str) or not row['id'].strip():
            raise ValueError(f'empty asset id at row {i}')
        groups[row['id']].append(row)
        detail = row.get('detailSnapshot') or {}
        size = (detail.get('geometry') or {}).get('size') or {}
        if all(isinstance(size.get(k),(int,float)) and math.isfinite(size[k]) and size[k]>0 for k in ('x','z')):
            sizes+=1
        if term:
            match = term in row.get('tags',[]) or row.get('category')==term
            if match or term in str(row.get('name','')).casefold():
                name = str(row.get('name','')).casefold()
                if term == 'metro' and ('metropolitan' in name or 'streetlight' in name) and 'subway' not in name:
                    uncertain.append(row['id'])
                else:
                    hits.append((not match, row['id']))
    duplicate = []
    for key,rows in groups.items():
        if len(rows)>1:
            duplicate.append(dict(id=key,count=len(rows),same=all(a==rows[0] for a in rows)))
    if data.get('count')!=len(assets) or data.get('uniqueIds')!=len(groups):
        raise ValueError('snapshot totals mismatch')
    result=dict(captured=data.get('capturedAt'),rows=len(assets),unique_ids=len(groups),
                categories=dict(Counter(a.get('category','missing') for a in assets)),
                duplicate_groups=duplicate,missing_name=sum(not str(a.get('name') or '').strip() for a in assets),
                missing_tags=sum(not a.get('tags') for a in assets),
                source_unknown=sum(a.get('source') in (None,'','unknown') for a in assets),
                detail_snapshots=sum(bool(a.get('detailSnapshot')) for a in assets),positive_geometry_xz_rows=sizes,
                note='数据来自离线快照。标签、检索命中和几何边界均不能证明独立放置、路网功能或实际占地。保留全部源行。')
    if term:
        ids=list(dict.fromkeys(k for _,k in sorted(hits)))
        result['lookup']=dict(query=query,term=term,matched_rows=len(hits)+len(uncertain),candidate_ids=len(ids),first_10=ids[:10],
                              review_separately=sorted(set(uncertain)),method='先匹配标签和分类，再按名称子串匹配。地铁候选将名称含 Metropolitan 或 StreetLight 且不含 Subway 的条目单列复查。命中口径与全字段 MCP 查询不同。')
    return result

def reachable(edges,water=-math.inf):
    visited={'start'}
    pending=['start']
    graph=defaultdict(list)
    for a,b,z in edges:
        if z>water:
            graph[a].append(b)
            graph[b].append(a)
    while pending:
        for node in graph[pending.pop()]:
            if node not in visited:
                visited.add(node)
                pending.append(node)
    return sorted(visited-{'start'})

def exercises(cards):
    index={c['id']:c for c in cards if c.get('domain')=='city' and 'id' in c}
    report=[]
    def add(key,inputs,a,b,expect):
        if not expect:
            raise ValueError('fixture mismatch '+key)
        report.append(dict(id=key,title=index[key]['title'],input=inputs,A=a,B=b,
                           next=index[key]['test'],source=index[key]['url']))
    # Synthetic metres, never real-world limits or construction parameters.
    slots=[[(0,15),(85,100)],[(35,65)]]
    width=lambda s:sum(max(0,min(y,60)-max(x,40)) for x,y in s)
    add('C01',dict(clear_intervals=slots,view=[40,60]),dict(visible_m=width(slots[0])),
        dict(visible_m=width(slots[1])),list(map(width,slots))==[0,20] and all(sum(y-x for x,y in s)==30 for s in slots))
    routes=[[(0,0),(0,70),(80,70),(80,0)],[(0,0),(0,15),(80,15),(80,0)]]
    def walk(r):
        length=sum(math.dist(p,q) for p,q in zip(r,r[1:]))
        return dict(length_m=length,detour=length/math.dist(r[0],r[-1]))
    a,b=map(walk,routes)
    add('C02',routes,a,b,(a['length_m'],b['length_m'])==(220,110))
    roads=[[(0,0,0),(80,0,12),(180,0,18)],[(0,0,0),(90,120,9),(180,0,18)]]
    def road(points):
        seg=[(math.dist(p[:2],q[:2]),abs(q[2]-p[2])) for p,q in zip(points,points[1:])]
        return dict(length_m=sum(h for h,z in seg),peak_grade_pct=max(z*100/h for h,z in seg))
    a,b=map(road,roads)
    add('C03',roads,a,b,(a['peak_grade_pct'],b['peak_grade_pct'])==(15,6) and b['length_m']>a['length_m'])
    block=[('start','court1',0),('start','court2',0),('court2','shop',0)]
    def closure(edges):
        return dict(normal=reachable(edges),lost_entry=reachable(edges[1:]))
    loop=block+[('court1','court2',0)]
    a,b=map(closure,[block,loop])
    add('C04',[block,loop],a,b,a['normal']==b['normal'] and len(a['lost_entry'])==2 and len(b['lost_entry'])==3)
    shore=[('start','beach',1),('beach','exit',1)]
    high=shore+[('start','terrace',4),('terrace','exit',4)]
    a,b=[dict(normal=reachable(e),flooded=reachable(e,2)) for e in (shore,high)]
    add('C05',dict(edges=[shore,high],water=2),a,b,'exit' not in a['flooded'] and 'exit' in b['flooded'] and 'beach' not in b['flooded'])
    old=[10,40,70]
    doors=[[(5,15),(25,35),(65,75)],[(5,15),(35,45),(65,75)]]
    a,b=[dict(retained=[x for x in old if any(lo<x<hi for lo,hi in gaps)]) for gaps in doors]
    add('C06',dict(entries=old,openings=doors),a,b,a['retained']==[10,70] and b['retained']==old)
    trips=[10,30,60,95]
    crossings=[[0,100],[20,70]]
    def extra(xs):
        dist=[2*min(abs(t-x) for x in xs) for t in trips]
        return dict(excess_m=dist,mean_m=statistics.mean(dist),worst_m=max(dist))
    a,b=map(extra,crossings)
    add('C07',dict(origins=trips,crossings=crossings),a,b,a['mean_m']==42.5 and b['mean_m']==27.5 and a['excess_m'][-1]<b['excess_m'][-1])
    views=[(0,2),(20,8)]
    target=(500,202)
    towers=[[(100,90),(300,30)],[(100,30),(300,90)]]
    def clear(buildings):
        return dict(min_margin_m=[round(min(z+(target[1]-z)*(d-x)/(target[0]-x)-h for d,h in buildings),2) for x,z in views])
    a,b=map(clear,towers)
    add('C08',dict(views=views,target=target,towers=towers),a,b,max(a['min_margin_m'])<0<min(b['min_margin_m']))
    return report

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--assets',type=Path,default=DEFAULT)
    p.add_argument('--cards',type=Path,default=Path(__file__).resolve().parents[1]/'data/field-practice.json')
    p.add_argument('--output',type=Path)
    p.add_argument('--query',default='')
    args=p.parse_args()
    if args.output and args.output.resolve() in [v.resolve() for v in (args.assets,args.cards,Path(__file__))]:
        p.error('input cannot be output')
    raw=args.assets.read_bytes()
    cards=json.loads(args.cards.read_bytes())
    report=dict(scope='8 组示意几何练习。输入为合成数据，单位为米。只检查计算与对照关系，未测试游戏、实景审美或工程安全。B 为实验，不代表推荐。',
                snapshot_sha256=hashlib.sha256(raw).hexdigest(),
                assets=census(json.loads(raw),args.query.strip()),exercises=exercises(cards['cards'] if isinstance(cards,dict) else cards))
    text=json.dumps(report,ensure_ascii=False,indent=2,allow_nan=False)
    if args.output:
        with args.output.open('x',encoding='utf8') as stream:
            stream.write(text+'\n')
    else:
        print(text)

if __name__=='__main__':
    main()

