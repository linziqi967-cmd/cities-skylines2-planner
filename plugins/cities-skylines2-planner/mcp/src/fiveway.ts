import {z} from 'zod';
import type {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';

const num=z.number().finite();
const xy=z.object({x:num,z:num});
const xyz=xy.extend({y:num});
const port=xy.extend({id:z.string().trim().min(1).max(32),lanes:z.number().int().min(2).max(16),bearing:num.optional()});
const ports=z.array(port).length(5);
const path=z.object({from:z.string(),to:z.string(),points:z.array(xyz).min(3).max(100),width:num.positive(),departureBearing:num.optional(),arrivalBearing:num.optional(),deckDepth:num.nonnegative().optional()});
type P=z.infer<typeof xyz>;
type Arm=z.infer<typeof port>;
type Route=z.infer<typeof path>;
type Grid={resolution:number;worldMin:number;cellSize:number;heights:number[];waterDepths:number[]};
const len=(a:P,b:P)=>Math.hypot(b.x-a.x,b.z-a.z);
const cross=(ax:number,az:number,bx:number,bz:number)=>ax*bz-az*bx;
const rounded=(v:number)=>Math.round(v*100)/100;
function angle(ax:number,az:number,bx:number,bz:number) {
 return Math.abs(Math.atan2(cross(ax,az,bx,bz),ax*bx+az*bz)*180/Math.PI);
}
function validate(arms:Arm[],routes?:Route[]) {
 if(new Set(arms.map(a=>a.id)).size!==5||new Set(arms.map(a=>JSON.stringify([a.x,a.z]))).size!==5)throw Error('Five distinct named ports at distinct locations required');
 if(routes){
  const expected=new Set(arms.flatMap(a=>arms.filter(b=>b!==a).map(b=>JSON.stringify([a.id,b.id]))));
  for(const r of routes)if(!expected.delete(JSON.stringify([r.from,r.to])))throw Error('Duplicate or invalid movement');
  if(expected.size)throw Error('Missing movements');
 }
}
function ground(grid:Grid,x:number,z:number) {
 const n=grid.resolution, i=Math.floor((x-grid.worldMin)/grid.cellSize),j=Math.floor((z-grid.worldMin)/grid.cellSize);
 if(i<0||j<0||i>=n||j>=n)throw Error('Alignment exceeds terrain raster');
 const idx=i+j*n,h=grid.heights[idx],w=grid.waterDepths[idx];
 if(!Number.isFinite(h)||!Number.isFinite(w))throw Error('Missing elevation or water sample');
 return {h,w};
}
function draft(arms:Arm[],center:{x:number,z:number},grid:Grid,spacing:number) {
 validate(arms);
 const sites=arms.map(a=>{
  const r=Math.hypot(a.x-center.x,a.z-center.z);
  if(r<60)throw Error('Insufficient concept lead-in at '+a.id);
  const theta=a.bearing===undefined?Math.atan2(a.z-center.z,a.x-center.x):a.bearing*Math.PI/180;
  return {...a,r,dx:Math.cos(theta),dz:Math.sin(theta),h:ground(grid,a.x,a.z).h};
 });
 const routes:Route[]=[];let wet=0,cut=0;
 for(const a of sites)for(const b of sites)if(a!==b){
  const rank=sites.filter(s=>s!==a).sort((u,v)=>{
   const delta=(s:typeof a)=>(Math.atan2(s.z-center.z,s.x-center.x)-Math.atan2(a.z-center.z,a.x-center.x)+2*Math.PI)%(2*Math.PI);
   return delta(u)-delta(v);
  }).indexOf(b);
  const reach=.60+.08*rank, offset=spacing/2;
  const A={x:a.x-a.dz*offset,z:a.z+a.dx*offset},D={x:b.x+b.dz*offset,z:b.z-b.dx*offset};
  const B={x:A.x-a.r*reach*a.dx,z:A.z-a.r*reach*a.dz},C={x:D.x-b.r*reach*b.dx,z:D.z-b.r*reach*b.dz};
  const pts=Array.from({length:33},(_,i)=>{
   const t=i/32,s=1-t,x=s**3*A.x+3*s*s*t*B.x+3*s*t*t*C.x+t**3*D.x,z=s**3*A.z+3*s*s*t*B.z+3*s*t*t*C.z+t**3*D.z;
   const g=ground(grid,x,z),base=a.h*s+b.h*t;
   const y=base+Math.sin(Math.PI*t)**2*(Math.max(0,g.h+g.w-base)+rank*12);
   if(g.w>.1)wet++;if(y<g.h-1)cut++;
   return {x,y,z};
  });
  routes.push({from:a.id,to:b.id,width:8,points:pts});
 }
 return {routes,wet,cut};
}
function bounds(routes:Route[]) {
 const all=routes.flatMap(r=>r.points.map(p=>({...p,pad:r.width/2})));
 return {xmin:Math.min(...all.map(p=>p.x-p.pad)),xmax:Math.max(...all.map(p=>p.x+p.pad)),zmin:Math.min(...all.map(p=>p.z-p.pad)),zmax:Math.max(...all.map(p=>p.z+p.pad))};
}
function drawing(arms:Arm[],routes:Route[],iso:boolean,grid?:Grid) {
 const low=Math.min(...routes.flatMap(r=>r.points.map(p=>p.y)));
 const project=(p:P)=>iso?[p.x*.88+p.z*.48,p.x*.23-p.z*.48-(p.y-low)*1.65]:[p.x,-p.z];
 const pts=routes.flatMap(r=>r.points.map(project)),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
 const xmin=Math.min(...xs),ymin=Math.min(...ys),scale=Math.min(850/Math.max(1,Math.max(...xs)-xmin),550/Math.max(1,Math.max(...ys)-ymin));
 const xy=(p:P)=>{const [x,y]=project(p);return [65+(x-xmin)*scale,50+(y-ymin)*scale].map(rounded)};
 let terrain='';
 if(grid){
  const box=bounds(routes),step=grid.cellSize;
  for(let x=box.xmin;x<box.xmax;x+=step)for(let z=box.zmin;z<box.zmax;z+=step){
   const x2=Math.min(x+step,box.xmax),z2=Math.min(z+step,box.zmax);
   const corners=[[x,z],[x2,z],[x2,z2],[x,z2]].map(([x,z])=>({x,z,...ground(grid,x,z)}));
   const h=corners[0].h,shade=Math.round(Math.max(170,Math.min(237,216-(h-low)*.65)));
   const fill=corners.some(p=>p.w>.1)?'#a2cbd0':`rgb(${shade-4},${shade+7},${shade-13})`;
   terrain+=`<polygon fill="${fill}" points="${corners.map(p=>xy({...p,y:p.h+p.w}).join(',')).join(' ')}"/>`;
  }
 }
 const colors=['#066b67','#965f3d','#406b91','#795778','#627044'];
 const segments=routes.flatMap(r=>r.points.slice(1).map((p,i)=>({p,q:r.points[i],r,order:iso?.23*p.x-.48*p.z+p.y:p.y}))).sort((a,b)=>a.order-b.order);
 const lines=segments.map(({p,q,r})=>`<path d="M${xy(q)}L${xy(p)}" stroke="${colors[arms.findIndex(a=>a.id===r.from)]}" stroke-width="${Math.max(2,r.width*scale)}"/>`).join('');
 const esc=(s:string)=>s.replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const labels=arms.map(a=>{const r=routes.find(r=>r.from===a.id)!;const [x,y]=xy(r.points[0]);return `<text x="${x}" y="${y-9}">${esc(a.id)} · ${a.lanes}</text>`}).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 660"><rect width="100%" height="100%" fill="#f1f1e8"/>${terrain}<g fill="none" stroke-linecap="round">${lines}</g><g text-anchor="middle" font-family="sans-serif" font-size="15">${labels}</g></svg>`;
}
function audit(arms:Arm[],routes:Route[],limits:{minRadius:number;maxAngle:number;maxGradePct:number;minClearance:number;maxEnvelopeHa?:number}) {
 validate(arms,routes);
 const movement=routes.map(r=>{
  let radius=Infinity,grade=0;
  r.points.slice(1).forEach((b,i)=>{
   const a=r.points[i],d=len(a,b);if(d<.01)throw Error('Duplicate adjacent points');
   grade=Math.max(grade,100*Math.abs(b.y-a.y)/d);
   if(i){const c=r.points[i-1],area=Math.abs(cross(a.x-c.x,a.z-c.z,b.x-a.x,b.z-a.z));
    if(area>1e-7)radius=Math.min(radius,len(c,a)*d*len(c,b)/(2*area));}
  });
  const def=(id:string,a:P,b:P,sign:number)=>{
   const bearing=(sign<0?r.departureBearing:r.arrivalBearing)??arms.find(p=>p.id===id)!.bearing;
   if(bearing===undefined)return null;
   const t=bearing*Math.PI/180;return rounded(angle(sign*Math.cos(t),sign*Math.sin(t),b.x-a.x,b.z-a.z));
  };
  const ps=r.points,entry=def(r.from,ps[0],ps[1],-1),exit=def(r.to,ps.at(-2)!,ps.at(-1)!,1);
  return {from:r.from,to:r.to,minRadiusM:Number.isFinite(radius)?rounded(radius):null,maxGradePct:rounded(grade),entryAngle:entry,exitAngle:exit,
   review:radius<limits.minRadius||grade>limits.maxGradePct||entry===null||exit===null||Math.max(entry??0,exit??0)>limits.maxAngle};
 });
 const crossings=[];let overlaps=0;
 for(let i=0;i<routes.length;i++)for(let j=0;j<i;j++){
  const a=routes[i],b=routes[j];const seen=new Set<string>();
  for(let m=1;m<a.points.length;m++)for(let n=1;n<b.points.length;n++){
   const p=a.points[m-1],q=b.points[n-1],u=a.points[m],v=b.points[n];
   const ax=u.x-p.x,az=u.z-p.z,bx=v.x-q.x,bz=v.z-q.z,dx=q.x-p.x,dz=q.z-p.z,den=cross(ax,az,bx,bz);
   if(Math.abs(den)<1e-7){
    if(Math.abs(cross(dx,dz,ax,az))<.01){const d=ax*ax+az*az,t=(dx*ax+dz*az)/d,s=t+(bx*ax+bz*az)/d;if(Math.min(1,Math.max(t,s))-Math.max(0,Math.min(t,s))>.001)overlaps++;}
    continue;
   }
   const t=cross(dx,dz,bx,bz)/den,s=cross(dx,dz,ax,az)/den;
   if(t<0||t>1||s<0||s>1)continue;
   if((m===1&&t<1e-6&&n===1&&s<1e-6&&a.from===b.from)||(m===a.points.length-1&&t>.999999&&n===b.points.length-1&&s>.999999&&a.to===b.to))continue;
   const x=rounded(p.x+t*ax),z=rounded(p.z+t*az),key=x+','+z;if(seen.has(key))continue;seen.add(key);
   const y=p.y+t*(u.y-p.y),h=q.y+s*(v.y-q.y),depth=(y>=h?a:b).deckDepth,gap=Math.abs(y-h);
   crossings.push({x,z,paths:[[a.from,a.to],[b.from,b.to]],surfaceGap:rounded(gap),soffitGap:depth===undefined?null:rounded(gap-depth),review:depth===undefined||gap-depth<limits.minClearance});
  }
 }
 const box=bounds(routes);
 const envelopeHa=rounded((box.xmax-box.xmin)*(box.zmax-box.zmin)/10000);
 return {overAreaBudget:limits.maxEnvelopeHa===undefined?null:envelopeHa>limits.maxEnvelopeHa,movement,crossings,collinearOverlapsToClassify:overlaps,envelope:box,envelopeHa,method:'抽样中心线与路宽包络；同线共用、近接并行、桥墩和道路边缘另审。净空需提供上层桥面至梁底深度。'};
}
export function registerFiveway(server:McpServer,bridge:(p:string)=>Promise<unknown>){
 const text=(v:unknown)=>({content:[{type:'text' as const,text:JSON.stringify(v)}]});
 server.registerTool('cs2_fiveway_site_plan',{description:'Read current game terrain and draw plan and oblique SVG concepts for five independent surveyed ports. No construction. Bearing is outward, degrees counterclockwise from world +x toward +z.',inputSchema:{ports,center:xy,spacing:num.min(8).max(80).default(24),alignments:z.array(path).length(20).optional()}},async input=>{
  const grid=await bridge('/city/terrain?resolution=256') as Grid;
  const initial=draft(input.ports,input.center,grid,input.spacing);
  const routes=input.alignments??initial.routes;validate(input.ports,routes);
  const terrainSamples=routes.flatMap(r=>r.points.map(p=>{const g=ground(grid,p.x,p.z);return {wet:g.w>.1,cut:p.y<g.h-1}}));
  const wet=terrainSamples.filter(s=>s.wet).length,cut=terrainSamples.filter(s=>s.cut).length;
  return text({stage:'concept_requires_layout_review',terrainCellM:grid.cellSize,wetSamples:wet,cutSamples:cut,envelope:bounds(routes),planSvg:drawing(input.ports,routes,false,grid),obliqueSvg:drawing(input.ports,routes,true,grid),routes});
 });
 server.registerTool('cs2_fiveway_geometry_check',{description:'Check 20 directed sampled alignments in world metres, crossing elevations, optional deck depth, footprint and project-specific limits. Ports need outward bearings at the ramp tie-ins for angle checks.',inputSchema:{ports,routes:z.array(path).length(20),limits:z.object({minRadius:num.positive(),maxAngle:num.positive().max(180),maxGradePct:num.positive(),minClearance:num.positive(),maxEnvelopeHa:num.positive().optional()})}},async input=>text(audit(input.ports,input.routes,input.limits)));
}
