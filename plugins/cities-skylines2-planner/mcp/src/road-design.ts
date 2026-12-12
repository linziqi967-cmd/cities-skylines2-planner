import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

type Row = Record<string, any>;
export type DesignKnowledge = {version:string;scope:string;sources:Row[];rules:Row[];cases:Row[];patterns:Row[];rubric:Row[];coverageGaps:string[]};
const sections=['rules','cases','patterns','rubric','sources','coverageGaps'] as const;
function refs(data:DesignKnowledge,items:Row[]) {
 const ids=new Set(items.flatMap(x=>x.sourceIds??[]));
 return data.sources.filter(s=>ids.has(s.id));
}
export function searchKnowledge(data:DesignKnowledge,args:{section:typeof sections[number];query?:string;topic?:string;offset:number;limit:number}) {
 const terms=(args.query??'').toLowerCase().trim().split(/\s+/).filter(Boolean);
 const rows=(data[args.section] as Array<Row|string>).filter(r=>{
  const text=JSON.stringify(r).toLowerCase();
  return (!args.topic||(typeof r!=='string'&&r.topic===args.topic))&&terms.every(term=>text.includes(term));
 });
 const items=rows.slice(args.offset,args.offset+args.limit);
 return {version:data.version,scope:data.scope,total:rows.length,offset:args.offset,nextOffset:args.offset+args.limit<rows.length?args.offset+args.limit:null,items,sources:refs(data,items.filter((r):r is Row=>typeof r!=='string'))};
}
export function designBrief(data:DesignKnowledge,args:{scenario:string;object:string;style?:string}) {
 const scenario=data.patterns.find(p=>p.scenario===args.scenario);
 const style=args.style?data.patterns.find(p=>p.style===args.style):scenario;
 const priorityIds=new Set<string>([...(scenario?.rules??[]),...(style?.rules??[])]);
 const relevant=data.rules.filter(r=>r.objects.includes(args.object)&&(r.scenarios.includes('all')||r.scenarios.includes(args.scenario)));
 const rules=[...relevant.filter(r=>priorityIds.has(r.id)),...relevant.filter(r=>!priorityIds.has(r.id))];
 const checks=data.rubric.map(c=>({...c,status:'unknown',evidence:null}));
 return {version:data.version,scope:data.scope,input:args,scenarioPattern:scenario,styleReference:style,
  rules,checks,sources:refs(data,rules),
  requiredInputs:['当前地图、地形及道路版本','道路角色与必要转向/客货目的地','现有网络与单向方向','场地边界、桥下对象及接地位置','步行、骑行、公交、停车和服务需求','有流量的基线与评估时段','偏好的地域与街景风格'],
  workflow:['读取城市、地形、资产与道路图','明确功能和必要转向，提出可比较方案','确认断面、端点、线形、标高和慢行连接','在授权测试存档中逐步建设并回读实体','运行代表性交通并记录队列、通达和服务','从鸟瞰、驾驶、步行及水岸等适用视角检查','保存并重载复核'],
  existingTools:['cs2_terrain','cs2_road_graph','cs2_road_reference','cs2_prefab_info','cs2_structures_services_guide','cs2_left_road_card_guide','cs2_tracked_build','cs2_traffic','cs2_screenshot'],
  limitation:'这是有来源的设计建议和检查清单；不读取本次活动存档，不自动执行建设，不将未知项判为通过。现实参数需经本机资产与运行校验。'};
}
export function reviewDesign(data:DesignKnowledge,input:Array<{id:string;status:'pass'|'issue'|'unknown';evidence?:string}>) {
 const seen=new Set<string>();
 for(const c of input){if(seen.has(c.id))throw Error('Duplicate check ID: '+c.id);seen.add(c.id);if(!data.rubric.some(r=>r.id===c.id))throw Error('Unknown check ID: '+c.id);}
 const checks=data.rubric.map((c):Row=>{
  const supplied=input.find(r=>r.id===c.id);
  const evidence=supplied?.evidence?.trim()??'';
  const status=supplied?.status==='pass'&&!evidence?'unknown':supplied?.status??'unknown';
  return {...c,status,evidence: evidence||null,evidenceType:'caller_supplied_not_independently_verified',note:supplied?.status==='pass'&&!evidence?'Passed claim downgraded: no evidence supplied':undefined};
 });
 const issues=checks.filter(c=>c.status==='issue'),unknown=checks.filter(c=>c.status==='unknown');
 const criticalIssues=issues.filter(c=>c.critical);
 return {version:data.version,checks,summary:{passed:checks.filter(c=>c.status==='pass').length,issues:issues.length,unknown:unknown.length,criticalIssues:criticalIssues.length},
  status:issues.length?'issues_reported':unknown.length?'evidence_incomplete':'all_caller_checks_have_evidence',
  conclusion:'整理调用者提供的证据与问题；不代表插件独立验证了设计、安全或交通性能。审美项不输出伪精确分数。',
  nextActions:[...criticalIssues,...issues.filter(c=>!c.critical),...unknown].map(c=>({id:c.id,title:c.title,status:c.status,evidenceNeeded:c.evidenceNeeded})),
  sources:refs(data,data.rules.filter(r=>checks.some(c=>c.ruleIds.includes(r.id))))};
}
export function registerRoadDesignTools(server:McpServer,root:string) {
 const read=()=>JSON.parse(readFileSync(join(root,'road-design-knowledge.json'),'utf8').replace(/^\uFEFF/,'')) as DesignKnowledge;
 const result=(value:unknown)=>({content:[{type:'text' as const,text:JSON.stringify(value,null,2)}]});
 const error=(e:unknown)=>({...result({error:String(e)}),isError:true});
 server.registerTool('cs2_road_design_knowledge',{description:'Search sourced real-world and CS2 road planning, geometry, aesthetics, creator case studies and review criteria. Each source states actual reading/viewing depth; principles are not blanket engineering standards or game validation.',inputSchema:{section:z.enum(sections).default('rules'),query:z.string().optional(),topic:z.enum(['planning','geometry','junction','interchange','aesthetics','multimodal','services','verification']).optional(),offset:z.number().int().min(0).default(0),limit:z.number().int().min(1).max(50).default(15)}},async args=>{try{return result(searchKnowledge(read(),args));}catch(e){return error(e);}});
 server.registerTool('cs2_road_design_brief',{description:'Produce a sourced, context-sensitive road design brief with planning and aesthetic considerations, a workflow and unknown checks. Read-only guidance: does not construct, measure current game state or claim design validation.',inputSchema:{scenario:z.enum(['urban_center','station','riverfront','mountain','industrial','suburb']),object:z.enum(['network','corridor','junction','interchange','bridge']),style:z.enum(['contextual_chinese','compact_transit','landscape','utilitarian','neighborhood']).optional()}},async args=>{try{return result(designBrief(read(),args));}catch(e){return error(e);}});
 server.registerTool('cs2_review_road_design',{description:'Organize caller-supplied evidence against the road design rubric. Missing evidence remains unknown. No numerical beauty/safety score and no independent verification. Get rubric IDs from cs2_road_design_knowledge section rubric.',inputSchema:{checks:z.array(z.object({id:z.string(),status:z.enum(['pass','issue','unknown']),evidence:z.string().max(3000).optional()})).max(12)}},async({checks})=>{try{return result(reviewDesign(read(),checks));}catch(e){return error(e);}});
}
