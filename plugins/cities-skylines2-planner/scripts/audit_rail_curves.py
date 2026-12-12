"""Read-only audit of exported CityWeaver cubic curves. Never writes to the game."""
import argparse
import hashlib
import json
import math
from pathlib import Path

def number(value):
    if isinstance(value,bool) or not isinstance(value,(int,float)) or not math.isfinite(value):
        raise ValueError('Coordinates and limits must be finite numbers')
    return float(value)

def analyse(edges,max_grade_pct,min_radius_m,samples=513):
    max_grade_pct=number(max_grade_pct);min_radius_m=number(min_radius_m)
    if max_grade_pct<=0 or min_radius_m<=0 or samples<33:raise ValueError('Positive limits and at least 33 samples required')
    if not isinstance(edges,list) or not edges:raise ValueError('Expected a nonempty array of native track records')
    results=[];cloud=[];ids=set()
    for edge in edges:
        eid=edge.get('track_edge_id')
        if not isinstance(eid,str) or not eid or eid in ids:raise ValueError('Track IDs must be present and unique')
        ids.add(eid)
        q=[[number(edge['curve'][k][axis]) for axis in ('x','y','z')] for k in 'abcd']
        grade=0.;radius=math.inf;cusp=False
        for i in range(samples):
            t=i/(samples-1);u=1-t
            p=[u**3*q[0][j]+3*u*u*t*q[1][j]+3*u*t*t*q[2][j]+t**3*q[3][j] for j in range(3)]
            v=[3*u*u*(q[1][j]-q[0][j])+6*u*t*(q[2][j]-q[1][j])+3*t*t*(q[3][j]-q[2][j]) for j in range(3)]
            a=[6*u*(q[2][j]-2*q[1][j]+q[0][j])+6*t*(q[3][j]-2*q[2][j]+q[1][j]) for j in range(3)]
            h=math.hypot(v[0],v[2]);cloud.append(p)
            if h<1e-7:cusp=True;continue
            grade=max(grade,100*abs(v[1])/h)
            cross=abs(v[0]*a[2]-v[2]*a[0])
            if cross>1e-12:radius=min(radius,h**3/cross)
        chord=math.hypot(q[3][0]-q[0][0],q[3][2]-q[0][2])
        mean=None if chord<1e-7 else 100*abs(q[3][1]-q[0][1])/chord
        passed=not cusp and grade<=max_grade_pct+1e-6 and radius>=min_radius_m-1e-6
        results.append({'trackId':eid,'sampledMaxGradePct':grade,'endpointChordGradePct':mean,'sampledMinRadiusM':None if math.isinf(radius) else radius,'horizontalCusp':cusp,'geometryPass':passed})
    low=[min(p[j] for p in cloud) for j in (0,2)];high=[max(p[j] for p in cloud) for j in (0,2)]
    width,length=[high[j]-low[j] for j in range(2)]
    return {'assessment':'exported_curve_geometry_only','geometryPass':all(x['geometryPass'] for x in results),
            'trackCount':len(results),'sampling':{'pointsPerCurve':samples,'includesEndpoints':True,'extremaCertified':False},
            'limits':{'maxGradePct':max_grade_pct,'minRadiusM':min_radius_m},
            'sampledCenterlineBounds':{'min':low,'max':high,'widthM':width,'lengthM':length,'rectangleM2':width*length,'isActualLandTake':False},
            'tracks':results,'laneReachabilityVerified':False,'beamClearanceVerified':False,'vehicleRunVerified':False,
            'caveat':'Dense cubic sampling detects violations; it is not proof of all continuous extrema, current live state, lane reachability, structural clearance or operation. Never use mean chord grade alone.'}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input',type=Path);parser.add_argument('--max-grade-pct',type=float,required=True)
    parser.add_argument('--min-radius-m',type=float,required=True);parser.add_argument('--output',type=Path,required=True)
    args=parser.parse_args();raw=args.input.read_bytes()
    report=analyse(json.loads(raw.decode('utf-8-sig')),args.max_grade_pct,args.min_radius_m)
    report['inputSha256']=hashlib.sha256(raw).hexdigest()
    args.output.write_text(json.dumps(report,ensure_ascii=False,indent=2,allow_nan=False),encoding='utf-8')
    print(json.dumps({'geometryPass':report['geometryPass'],'trackCount':report['trackCount'],'failed':sum(not r['geometryPass'] for r in report['tracks']),'output':str(args.output)},ensure_ascii=True))
    return 0 if report['geometryPass'] else 2

if __name__=='__main__':raise SystemExit(main())
