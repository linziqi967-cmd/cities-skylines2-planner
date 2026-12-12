import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

type Row=Record<string,any>;
const json=(value:unknown)=>({content:[{type:'text' as const,text:JSON.stringify(value,null,2)}]});
const fail=(error:unknown)=>({...json({error:String(error)}),isError:true});
export function readData(root:string,file:string):any{return JSON.parse(readFileSync(join(root,file),'utf8').replace(/^\uFEFF/,''));}
export function searchRows(rows:Row[],query?:string, textCache?:WeakMap<Row,string>):Row[]{
 const terms=(query??'').toLowerCase().trim().split(/\s+/).filter(Boolean);
 if(!terms.length) return rows.slice();
 return rows.filter(row=>{
  let text=textCache?.get(row);
  if(text===undefined){
   text=JSON.stringify(row).toLowerCase();
   textCache?.set(row,text);
  }
  return terms.every(t=>text.includes(t));
 });
}
export function page(rows:Row[],offset:number,limit:number){return {total:rows.length,offset,nextOffset:offset+limit<rows.length?offset+limit:null,items:rows.slice(offset,offset+limit)};}
const modes=['road','rail','metro','tram','walk','bus','ship','air','taxi'] as const;
const topics=['all','planning','roads','rail','metro','tram','transit','mods','terrain','landscape','ui','districts','upgrades','advanced','electricity','water','learning'] as const;
const accessPoint=z.object({x:z.number().finite(),y:z.number().finite(),z:z.number().finite()});
type AccessPoint=z.infer<typeof accessPoint>;

function distance3d(a:AccessPoint,b:AccessPoint){
 return Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
}

export function validatePlan(plan:Row,assets:Row[]=[]){
 const issues:Row[]=[];
 const add=(severity:string,path:string,message:string)=>issues.push({severity,path,message});
 if(!plan||typeof plan!=='object'||Array.isArray(plan))return {valid:false,issues:[{severity:'error',path:'plan',message:'计划必须是 JSON 对象'}]};
 if(plan.schemaVersion!=='cs2.city-plan/v1')add('error','schemaVersion','需要 cs2.city-plan/v1');
 if(typeof plan.name!=='string'||!plan.name.trim())add('error','name','需要方案名称');
 const ids=new Set<string>();const byId=new Map<string,Row>();
 const list=(name:string):Row[]=>Array.isArray(plan[name])?plan[name].filter((r:any)=>r&&typeof r==='object'&&!Array.isArray(r)):[];
 const catalog=new Set(assets.map(a=>a.id));
 const bounds=plan.map?.bounds;
 if(bounds&&!([bounds.minX,bounds.maxX,bounds.minZ,bounds.maxZ].every(Number.isFinite)&&bounds.minX<bounds.maxX&&bounds.minZ<bounds.maxZ))add('error','map.bounds','地图边界必须为递增的有限数值');
 if(!plan.map?.surveyedAt)add('warning','map.surveyedAt','尚未绑定场地调查时间；不能据此施工');
 const point=(p:any,path:string)=>{
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)){add('error',path,'坐标需要有限 x、z 数值');return false;}
  if(bounds&&Number.isFinite(bounds.minX)&&(p.x<bounds.minX||p.x>bounds.maxX||p.z<bounds.minZ||p.z>bounds.maxZ))add('error',path,'点在指定地图边界外');
  for(const k of ['y','elevation'])if(p[k]!==undefined&&!Number.isFinite(p[k]))add('error',path+'.'+k,'高度需要有限数值');
  return true;
 };
 for(const collection of ['zones','corridors','stations','blocks','phases']){
  const rows=plan[collection];if(!Array.isArray(rows)){add('error',collection,'需要数组');continue;}
  for(let i=0;i<rows.length;i++){
   const r=rows[i];const path=collection+'['+i+']';
   if(!r||typeof r!=='object'){add('error',path,'条目需要对象');continue;}
   if(typeof r.id!=='string'||!r.id.trim())add('error',path+'.id','需要唯一编号');
   else if(ids.has(r.id))add('error',path+'.id','编号重复：'+r.id);
   else{ids.add(r.id);byId.set(r.id,{...r,_collection:collection});}
   if(r.assetId&&!catalog.has(r.assetId))add('warning',path+'.assetId','离线资产目录未找到；下次运行需查询实时目录');
   for(const key of ['dependsOn','blockIds'])if(r[key]!==undefined&&!Array.isArray(r[key]))add('error',path+'.'+key,'需要编号数组');
   if(collection==='zones'||collection==='blocks'){
    if(!Array.isArray(r.polygon)||r.polygon.length<3)add('error',path+'.polygon','范围至少需要三个顶点');
    else r.polygon.forEach((p:any,j:number)=>point(p,path+'.polygon['+j+']'));
   }
   if(collection==='corridors'){
    if(!modes.includes(r.mode))add('error',path+'.mode','交通方式不受支持');
    if(!Array.isArray(r.points)||r.points.length<2)add('error',path+'.points','走廊至少需要两个点');
    else{
     r.points.forEach((p:any,j:number)=>point(p,path+'.points['+j+']'));
     for(let j=1;j<r.points.length;j++){
      const a=r.points[j-1],b=r.points[j];const distance=Math.hypot(b.x-a.x,b.z-a.z);
      if(distance<.01)add('error',path+'.points['+j+']','连续点重合');
      if(Number.isFinite(a.y)&&Number.isFinite(b.y)&&distance>0){
       const grade=Math.abs(b.y-a.y)/distance;
       if(Number.isFinite(r.maxGrade)&&grade>r.maxGrade)add('error',path+'.points['+j+']','超出方案指定最大坡度');
      }else if((a.elevation!==undefined||b.elevation!==undefined)&&j===1)add('warning',path,'相对高度未转换成绝对高程，尚不能核算纵坡');
     }
    }
    if(r.mode==='rail'||r.mode==='metro'||r.mode==='tram')if(!r.geometryEvidence)add('warning',path+'.geometryEvidence','轨道曲线、道岔、坡度和净空尚无本机验证证据');
   }
   if(collection==='stations'){
    point(r.position,path+'.position');
    if(!modes.includes(r.mode))add('error',path+'.mode','站点交通方式不受支持');
    if(!r.pedestrianAccess)add('warning',path+'.pedestrianAccess','站点尚未说明实际步行接入');
    if(['rail','metro','tram'].includes(r.mode)&&!r.depotConnection)add('warning',path+'.depotConnection','尚未说明场段到达路径');
   }
  }
 }
 const checkRef=(id:any,path:string,type?:string)=>{
  if(typeof id!=='string'||!byId.has(id))add('error',path,'引用不存在：'+String(id));
  else if(type&&byId.get(id)?._collection!==type)add('error',path,'引用的对象类型错误');
 };
 for(const r of list('blocks')){checkRef(r.zoneId,'blocks.'+r.id+'.zoneId','zones');for(const id of Array.isArray(r.dependsOn)?r.dependsOn:[])checkRef(id,'blocks.'+r.id+'.dependsOn','blocks');}
 for(const r of list('stations'))checkRef(r.corridorId,'stations.'+r.id+'.corridorId','corridors');
 const covered=new Set<string>();
 for(const r of list('phases'))for(const id of Array.isArray(r.blockIds)?r.blockIds:[]){checkRef(id,'phases.'+r.id+'.blockIds','blocks');covered.add(id);}
 for(const r of list('blocks'))if(!covered.has(r.id))add('warning','blocks.'+r.id,'地块未安排实施阶段');
 const visiting=new Set<string>(),visited=new Set<string>();
 function visit(id:string){if(visiting.has(id)){add('error','blocks.'+id+'.dependsOn','实施依赖存在循环');return;}if(visited.has(id))return;visiting.add(id);const r=byId.get(id);for(const d of Array.isArray(r?.dependsOn)?r.dependsOn:[])if(byId.get(d)?._collection==='blocks')visit(d);visiting.delete(id);visited.add(id);}
 for(const r of list('blocks'))if(typeof r.id==='string')visit(r.id);
 const phaseOf=new Map<string,number>();list('phases').forEach((p:Row,i:number)=>{for(const id of Array.isArray(p.blockIds)?p.blockIds:[])phaseOf.set(id,i);});
 for(const r of list('blocks'))for(const d of Array.isArray(r.dependsOn)?r.dependsOn:[])if(phaseOf.has(r.id)&&phaseOf.has(d)&&phaseOf.get(d)!>phaseOf.get(r.id)!)add('error','blocks.'+r.id+'.dependsOn','前置地块被排到更晚阶段');
 if(plan.design){
  if(!plan.design.footprintReason)add('warning','design.footprintReason','请记录占地、备选布局及选择理由');
  if(!Array.isArray(plan.design.calibration)||plan.design.calibration.length<4)add('warning','design.calibration','底图需要三个控制点和独立检查点');
 }
 if(plan.utilities!==undefined){
  if(!Array.isArray(plan.utilities))add('error','utilities','管线需要数组');
  else for(const [i,u] of plan.utilities.entries()){
   const path='utilities['+i+']';
   if(!u||!['electricity','water','sewage'].includes(u.mode)||!Array.isArray(u.points)||u.points.length<2)add('error',path,'需要有效的管线类型与至少两个端点');
   else u.points.forEach((p:any,j:number)=>point(p,path+'.points['+j+']'));
  }
 }
 return {valid:!issues.some(i=>i.severity==='error'),readyForConstruction:false,issues,
  limits:['这是离线结构与依赖检查，不是游戏原生预览。','尚未验证碰撞、用地、水位、实际净空、车道和车辆可达。','只有原生校验、实体回读与必要运行观察通过后才能升级为已实测。']};
}

export function registerPlannerTools(server:McpServer,root:string){
 // Cache only this server's read-only offline asset snapshot.
 let snapshot:{key:string,data:any}|undefined;
 const assetText=new WeakMap<Row,string>();
 const load=(file:string)=>{
  if(file!=='assets.json') return readData(root,file);
  const st=statSync(join(root,file),{bigint:true});
  const key=[st.dev,st.ino,st.size,st.mtimeNs,st.ctimeNs].join(':');
  if(snapshot?.key!==key) snapshot={key,data:readData(root,file)};
  return snapshot.data;
 };
 server.registerTool('cs2_runtime_evidence',{description:'查询实机页面、翻页卡片与轨道建设回执。按 family 筛选 roads、transport、landscape、rail、metro、tram 等。',inputSchema:{kind:z.enum(['panel','page','transit']).optional(),family:z.string().optional(),query:z.string().optional(),offset:z.number().int().min(0).default(0),limit:z.number().int().min(1).max(10).default(1)}},async({kind,family,query,offset,limit})=>{
  try{
   const snapshot=load('runtime-session/index.json');
   const matching=snapshot.records.filter((row:Row)=>(!kind||row.kind===kind)&&(!family||row.family===family));
   return json({summary:snapshot.summary,...page(searchRows(matching,query),offset,limit)});
  }catch(error){return fail(error);}
 });
 server.registerTool('cs2_mod_control_index',{description:'Read-only index of inspected installed Mod UI/settings declarations. Returns version, parameter ranges and compiled default keybindings with declared action contexts. Current user bindings and runtime behavior remain unverified. Does not invoke bindings or change settings.',inputSchema:{mod:z.enum(['move-it','better-bulldozer','road-builder','traffic']).optional(),query:z.string().optional(),kind:z.enum(['all','ui_trigger','ui_value','shortcut','settings_button','settings_value']).default('all'),offset:z.number().int().min(0).default(0),limit:z.number().int().min(1).max(50).default(12)}},async({mod,query,kind,offset,limit})=>{try{const d=load('mod-controls.json');return json({notice:d.notice,coverage:d.coverage,decodedDefaultBindings:d.decodedDefaultBindings,...page(searchRows(d.controls.filter((r:Row)=>(!mod||r.mod===mod)&&(kind==='all'||r.kind===kind)),query),offset,limit)});}catch(e){return fail(e);}});
 server.registerTool('cs2_planner_status',{description:'Desktop Codex plugin status and evidence boundaries. Optional includeAcceptance returns the requirement-level acceptance snapshot and remaining proof. Installation and offline checks never prove current game behavior.',inputSchema:{includeAcceptance:z.boolean().default(false)}},async({includeAcceptance})=>{try{const path=process.env.CS2_BRIDGE_INSTALL_REPORT??join(root,'..','bridge-installation.json');const audit=existsSync(join(root,'acceptance-plan.json'))?load('acceptance-plan.json'):null;return json({...load('manifest.json'),dataAvailable:existsSync(join(root,'assets.json')),executionComponent:existsSync(path)?JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,'')):existsSync(join(root,'bridge-installation.json'))?load('bridge-installation.json'):{status:'unknown',runtimeVerified:false},acceptance:audit?(includeAcceptance?audit:{snapshotAt:audit.snapshotAt,scope:audit.scope,complete:audit.complete,summary:audit.summary}):null,runtimeProbePerformed:false});}catch(e){return fail(e);}});
 server.registerTool('cs2_learning_guide',{description:'Chinese CS2 planning, roads, rail, metro, tram, Mod, terrain and landscaping instructions with sources and separate runtime status.',inputSchema:{topic:z.enum(topics).default('all'),query:z.string().optional(),mod:z.enum(['move-it','better-bulldozer','road-builder','traffic','map-texture-replacer']).optional(),offset:z.number().int().min(0).default(0),limit:z.number().int().min(1).max(50).default(12)}},async({topic,query,mod,offset,limit})=>{try{const d=load('knowledge.json');const rows=searchRows(d.guides.filter((r:Row)=>(topic==='all'||r.topic===topic)&&(!mod||r.mod===mod)),query);return json({evidenceNotice:d.evidenceNotice,...page(rows,offset,limit)});}catch(e){return fail(e);}});
 server.registerTool('cs2_asset_index',{description:'Offline snapshot of installed/previously loaded assets. Optional roleHint distinguishes network, decoration, likely primary building and likely subasset. Hints are not proof of independent placement or function. Unknown dimensions/sources remain unknown; verify live metadata before building.',inputSchema:{query:z.string().optional(),id:z.string().optional(),category:z.string().optional(),tag:z.string().optional(),roleHint:z.enum(['primary_candidate','subasset_candidate','network','decoration','unknown']).optional(),offset:z.number().int().min(0).default(0),limit:z.number().int().min(1).max(100).default(25)}},async({query,id,category,tag,roleHint,offset,limit})=>{try{const d=load('assets.json');const rows=searchRows(d.assets.filter((r:Row)=>(!id||r.id===id)&&(!category||r.category===category)&&(!tag||r.tags.includes(tag))&&(!roleHint||r.roleHint===roleHint)),query,assetText);return json({capturedAt:d.capturedAt,isLive:false,classificationMethod:d.classificationMethod,roleNotice:'Role hints are evidence-labelled candidates, not functional/placement proof.',...page(rows,offset,limit)});}catch(e){return fail(e);}});
 server.registerTool('cs2_learning_sources',{description:'Sources and learning progress. Distinguishes author docs, installed UI/log evidence, video discovery and actual transcript/frame review.',inputSchema:{query:z.string().optional(),offset:z.number().int().min(0).default(0),limit:z.number().int().min(1).max(60).default(25)}},async({query,offset,limit})=>{try{return json(page(searchRows(load('sources.json'),query),offset,limit));}catch(e){return fail(e);}});
 server.registerTool('cs2_construction_examples',{description:'Read map-specific tested construction examples. Returns coordinate recipes, not automatic execution. Entity IDs are session-specific; recreate only after a new survey.',inputSchema:{id:z.string().optional(),includeSteps:z.boolean().default(false),offset:z.number().int().min(0).default(0),limit:z.number().int().min(1).max(50).default(20)}},async({id,includeSteps,offset,limit})=>{try{const all=load('examples.json');const rows=all.filter((r:Row)=>!id||r.id===id);return json({isLive:false,items:rows.map((r:Row)=>{const {steps,...rest}=r;return {...rest,stepCount:steps.length,...(includeSteps?{steps:page(steps,offset,limit)}:{})};})});}catch(e){return fail(e);}});
 server.registerTool('cs2_city_plan_template',{description:'Get Chinese realistic city planning JSON template and implementation order. No game writes. The board can import the same JSON.',inputSchema:{}},async()=>{try{return json(load('plan-template.json'));}catch(e){return fail(e);}});
 server.registerTool('cs2_compare_access_routes',{
  description:'Compare 2 to 8 candidate walking polylines in calibrated map metres between the same surveyed endpoints. Reports length, detour ratio and endpoint errors for design review. Geometry only, no game writes or simulated route validation.',
  inputSchema:{start:accessPoint,end:accessPoint,endpointTolerance:z.number().finite().min(0).max(20).default(1),routes:z.array(z.object({name:z.string().trim().min(1),points:z.array(accessPoint).min(2).max(200)})).min(2).max(8)}
 },async({start,end,endpointTolerance,routes})=>{
  const directMeters=distance3d(start,end);
  if(!Number.isFinite(directMeters)||directMeters<0.01)return fail('需要两个不同且可量测的出入口');
  const results=routes.map(({name,points})=>{
   const startError=distance3d(start,points[0]);
   const endError=distance3d(end,points[points.length-1]);
   const matchesEndpoints=startError<=endpointTolerance&&endError<=endpointTolerance;
   const drawnMeters=points.slice(1).reduce((sum,point,index)=>sum+distance3d(points[index],point),0);
   const comparableMeters=matchesEndpoints?drawnMeters+startError+endError:null;
   return {name,startError,endError,matchesEndpoints,drawnMeters,comparableMeters,detourRatio:comparableMeters===null?null:comparableMeters/directMeters};
  });
  if(results.some(route=>!Number.isFinite(route.drawnMeters)||!Number.isFinite(route.startError)||!Number.isFinite(route.endError)||!Number.isFinite(route.detourRatio??0)))return fail('路径坐标超出可量测范围');
  return json({directMeters,endpointTolerance,routes:results,assessment:'geometry_only',notice:'端点校正距离计入比较长度。开放、连通、高差过渡和行人实际走行需在游戏内验收。'});
 });
 server.registerTool('cs2_review_city_plan',{description:'Offline validation of plan bounds, IDs, assets, corridor coordinates, absolute grades and implementation dependencies. Does not replace native placement or vehicle tests.',inputSchema:{plan:z.record(z.unknown())}},async({plan})=>{try{return json(validatePlan(plan,load('assets.json').assets));}catch(e){return fail(e);}});
 server.registerTool('cs2_ui_learning_index',{description:'Search toolbar families, static UI references, mod declarations, or desktop corner buttons with observed behavior.',
   inputSchema:{
     section:z.enum(['families','references','mods','corners']).default('families'),
     corner:z.enum(['左上角','右上角','右下角','右侧竖栏']).optional(),
     query:z.string().optional(),offset:z.number().int().min(0).default(0),limit:z.number().int().min(1).max(100).default(30)
   }},async({section,corner,query,offset,limit})=>{
     try{
       const data=load('ui-index.json');
       const selectedSection=corner?'corners':section;
       const rows:Row[]=data[selectedSection];
       const selected=corner?rows.filter(row=>row.corner===corner):rows;
       const notice=selectedSection==='corners'
         ? '2026-11-19 台式机游戏 1.6.4f1。每项注明实机操作或当前证据。依据当前图标与面板定位，坐标会随分辨率、缩放和模组配置变化。'
         : data.notice;
       return json({notice,...page(searchRows(selected,query),offset,limit)});
     }catch(e){return fail(e);}
   });
}
