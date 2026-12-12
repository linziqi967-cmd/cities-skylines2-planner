import { z } from 'zod';
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerRoadDesignTools } from './road-design.js';
import { registerBetterTransitView } from './better-transit-view.js';
import {registerUIOperationTools,readOperationReceipt,registerCapabilityTool} from './ui-operations.js';

const root = process.env.CS2_EXTENSION_DATA ?? './journal';
const json = (v: unknown) => ({content:[{type:'text' as const,text:JSON.stringify(v,null,2)}]});
const fail = (e: unknown) => ({...json({error:String(e)}),isError:true});
const paths: Record<string,string> = {
  road:'/build/road', connect:'/build/road/connect', replace:'/build/road/replace',
  building:'/build/place', roadside:'/build/place/roadside', demolish:'/build/demolish'
};
export function registerExtension(server: McpServer, bridge: (path:string, timeout?:number)=>Promise<unknown>) {
  mkdirSync(root,{recursive:true});
  registerRoadDesignTools(server,root);
  registerBetterTransitView(server,bridge);
  registerCapabilityTool(server,bridge);
  server.registerTool('cs2_structures_services_guide',{description:'Installed bridge/interchange/junction/road-service learning reference. Includes live candidate metadata and Bridge Engineer styles; evidence distinguishes runtime reads, source inspection and unverified operations.',inputSchema:{section:z.enum(['bridges','interchanges','junctions','services','structureAssets','stampAssets','bridgeEngineerStyles','serviceAssetDetails','pending']).default('bridges'),query:z.string().optional(),offset:z.number().int().min(0).default(0),limit:z.number().int().min(1).max(100).default(25)}},async({section,query,offset,limit})=>{try{const d=JSON.parse(readFileSync(join(root,'structures-services-guide.json'),'utf8').replace(/^\uFEFF/,''));const rows=(d.chapters[section]||d[section]).filter((r:any)=>!query||JSON.stringify(r).toLowerCase().includes(query.toLowerCase()));return json({scope:d.scope,total:rows.length,nextOffset:offset+limit<rows.length?offset+limit:null,items:rows.slice(offset,offset+limit)});}catch(e){return fail(e);}});
  server.registerTool('cs2_left_road_card_guide',{description:'Installed Anarchy and native left road tool card reference. Screenshot/source inspection, not all toggles tested. Search elevation step, left/right upgrades and general composition.',inputSchema:{query:z.string().optional(),group:z.enum(['header','filters','modes','elevation','parallel','snapping','terrain','sides','general']).optional()}},async({query,group})=>{try{const d=JSON.parse(readFileSync(join(root,'left-road-guide.json'),'utf8').replace(/^\uFEFF/,''));return json({scope:d.scope,sources:d.sources,controls:d.controls.filter((r:any)=>(!group||r.group===group)&&(!query||JSON.stringify(r).toLowerCase().includes(query.toLowerCase()))),remaining:d.remaining});}catch(e){return fail(e);}});
  server.registerTool('cs2_road_panel_guide',{description:'Detailed right-side road panel reference: official mechanisms, live metadata, name-based classifications and remaining UI checks. Not all tabs are operation-tested.',inputSchema:{section:z.enum(['topics','roads','relatedAssetCandidates','relatedAssetDetails','remaining']).default('topics'),query:z.string().optional(),offset:z.number().int().min(0).default(0),limit:z.number().int().min(1).max(100).default(25)}},async({section,query,offset,limit})=>{try{const d=JSON.parse(readFileSync(join(root,'road-panel-guide.json'),'utf8').replace(/^\uFEFF/,''));const rows=d[section].filter((r:any)=>!query||JSON.stringify(r).toLowerCase().includes(query.toLowerCase()));return json({scope:d.scope,source:d.source,total:rows.length,nextOffset:offset+limit<rows.length?offset+limit:null,items:rows.slice(offset,offset+limit)});}catch(e){return fail(e);}});
  server.registerTool('cs2_road_reference',{description:'Search captured live road prefab details (width, network layers, slope/elevation metadata). Snapshot metadata is not proof that every road was built or every UI button tested.',inputSchema:{query:z.string().optional(),offset:z.number().int().min(0).default(0),limit:z.number().int().min(1).max(100).default(25)}},async({query,offset,limit})=>{try{const d=JSON.parse(readFileSync(join(root,'road-details.json'),'utf8').replace(/^\uFEFF/,''));const rows=d.roads.filter((r:any)=>!query||JSON.stringify(r).toLowerCase().includes(query.toLowerCase()));return json({capturedAt:d.capturedAt,scope:d.scope,total:rows.length,nextOffset:offset+limit<rows.length?offset+limit:null,roads:rows.slice(offset,offset+limit)});}catch(e){return fail(e);}});
  server.registerTool('cs2_objects_near',{description:'Read nearby standalone static objects including decorations, buildings and trees. Entity IDs are session-specific.',inputSchema:{x:z.number(),z:z.number(),radius:z.number().min(1).max(500).default(100),offset:z.number().int().min(0).default(0),limit:z.number().int().min(1).max(200).default(50),query:z.string().optional()}},async args=>{try{return json(await bridge('/city/objects/near?'+new URLSearchParams(Object.entries(args).filter(([,v])=>v!==undefined).map(([k,v])=>[k,String(v)]))));}catch(e){return fail(e);}});
  server.registerTool('cs2_ui_bindings',{description:'Enumerate live game/mod UI bindings, primitive values and trigger argument types. Inspect before invoking a trigger; registration is not proof of correct behavior.',inputSchema:{group:z.string().optional()}},async({group})=>{try{return json(await bridge('/ui/bindings'+(group?'?group='+encodeURIComponent(group):'')));}catch(e){return fail(e);}});
  registerUIOperationTools(server,root,bridge);
  server.registerTool('cs2_ui_reference_index',{description:'Search the installed game UI static localization references. These are NOT all buttons and NOT executable actions; runtime confirmation is required.',inputSchema:{query:z.string().optional(),group:z.string().optional(),offset:z.number().int().min(0).default(0),limit:z.number().int().min(1).max(200).default(50)}},async({query,group,offset,limit})=>{
    try {
      const data=JSON.parse(readFileSync(join(root,'ui-reference-index.json'),'utf8').replace(/^\uFEFF/,''));
      const rows=data.items.filter((r:any)=>(!group||r.group===group)&&(!query||r.id.toLowerCase().includes(query.toLowerCase())));
      return json({source:data.source,sha256:data.sha256,coverage:data.coverage,groups:data.groups,total:rows.length,offset,nextOffset:offset+limit<rows.length?offset+limit:null,items:rows.slice(offset,offset+limit)});
    }catch(e){return fail(e);}
  });
  server.registerTool('cs2_asset_catalog', {description:'Stable sorted live asset catalogue with pagination; source remains unknown unless independently verified.',inputSchema:{category:z.enum(['all','building','road','net','tree','decoration']).default('all'),query:z.string().optional(),offset:z.number().int().min(0).default(0),limit:z.number().int().min(1).max(500).default(100)}},async args=>{
    try {return json(await bridge('/assets/catalog?'+new URLSearchParams(Object.entries(args).filter(([,v])=>v!==undefined).map(([k,v])=>[k,String(v)]))));}catch(e){return fail(e);}
  });
  server.registerTool('cs2_runtime_assemblies',{description:'Loaded assemblies, not a claim that every assembly is an enabled mod.',inputSchema:{}},async()=>{
    try{return json(await bridge('/runtime/assemblies'));}catch(e){return fail(e);}
  });
  for (const [name,file,description] of [
    ['cs2_mod_inventory','mods.json','Installed/configured/log-observed mods with evidence timestamps.'],
    ['cs2_mod_ui_catalog','mod-ui-catalog.json','Installed mod UI bundle labels, sections and trigger names. Static inspection only; not executable actions.'],
    ['cs2_ui_guide','ui-guide.json','Chinese UI and mod guide; only verified entries claim tested.']
  ]) server.registerTool(name,{description,inputSchema:{query:z.string().optional()}},async({query})=>{
    try {const data=JSON.parse(readFileSync(join(root,file),'utf8').replace(/^\uFEFF/,'')); return json(query && Array.isArray(data) ? data.filter(x=>JSON.stringify(x).toLowerCase().includes(query.toLowerCase())):data);} catch(e){return fail(e);}
  });
  server.registerTool('cs2_operation_status',{description:'Read durable operation receipt. response_received is NOT proof that construction completed. Never retry unknown outcomes under a new ID.',inputSchema:{requestId:z.string().regex(/^[a-zA-Z0-9_-]{8,100}$/)}},async({requestId})=>{
    try{return json(await readOperationReceipt(root,bridge,requestId));}catch(e){return fail(e);}
  });
  server.registerTool('cs2_tracked_build',{description:'Execute one construction request with durable deduplication. Same ID + parameters returns prior receipt; unknown outcomes are not replayed. targetSave is an audit label, NOT an active-save check. Caller must verify the test save before use. Verify created entities independently.',inputSchema:{requestId:z.string().regex(/^[a-zA-Z0-9_-]{8,100}$/),targetSave:z.string().min(1),action:z.enum(['road','connect','replace','building','roadside','demolish']),parameters:z.record(z.union([z.string(),z.number(),z.boolean()]))}},async args=>{
    const dir=join(root,'operations'); mkdirSync(dir,{recursive:true});
    const file=join(dir,args.requestId+'.json');
    const params=Object.fromEntries(Object.entries(args.parameters).sort(([a],[b])=>a.localeCompare(b)));
    const fingerprint=createHash('sha256').update(JSON.stringify([args.targetSave,args.action,params])).digest('hex');
    if(existsSync(file)) {const old=JSON.parse(readFileSync(file,'utf8'));return old.fingerprint===fingerprint?json({...old,replayed:false}):fail('requestId already belongs to different parameters');}
    const receipt:any={...args,parameters:params,fingerprint,startedAt:new Date().toISOString(),status:'pending',verification:'unverified'};
    try {
      receipt.before=await bridge('/state');
      if(!(receipt.before as any).cityLoaded || (receipt.before as any).isLoading) return fail('City not loaded or still loading');
      if(typeof params.prefab==='string') {
        const catalog:any=await bridge('/assets/catalog?limit=500&query='+encodeURIComponent(params.prefab));
        if(catalog.nextOffset!==null) return fail('Asset lookup exceeds one page; use a more specific verified prefab');
        const exact=catalog.assets.filter((a:any)=>a.name===params.prefab);
        if(exact.length>1) return fail('Ambiguous prefab name; multiple loaded assets match. No construction dispatched.');
      }
      // Exclusive create prevents concurrent calls or separate MCP processes replaying an ID.
      writeFileSync(file,JSON.stringify(receipt,null,2),{flag:'wx'});
    }catch(e){return fail(e);}
    try {
      receipt.response=await bridge(paths[args.action]+'?'+new URLSearchParams(Object.entries(params).map(([k,v])=>[k,String(v)])),30000);
      receipt.status='response_received';
    }catch(e){
      // An explicit input/conflict rejection is distinct from transport timeout.
      // 5xx remains unknown because dispatch may already have happened.
      const status=(e as any)?.httpStatus;
      receipt.status=status>=400 && status<500 ? 'rejected' : 'unknown_outcome';
      receipt.httpStatus=status; receipt.error=String(e);
    }
    receipt.finishedAt=new Date().toISOString();
    writeFileSync(file,JSON.stringify(receipt,null,2));
    return json(receipt);
  });
}
