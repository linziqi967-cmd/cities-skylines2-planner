import {mkdirSync,readFileSync,writeFileSync,existsSync,renameSync} from 'node:fs';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {z} from 'zod';
import {fileURLToPath} from 'node:url';
import type {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
type Row=Record<string,any>;
type Bridge=(path:string,timeout?:number)=>Promise<unknown>;
const json=(v:unknown)=>({content:[{type:'text' as const,text:JSON.stringify(v,null,2)}]});
const idSchema=z.string().regex(/^[a-zA-Z0-9_-]{8,100}$/);
function stable(v:any):any{return Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;}
const ranks:Record<string,number>={pending:0,pending_native_callback:1,unknown_outcome:1,response_received:3,dispatch_reported:4,rejected:4,not_dispatched:4};
function persist(file:string,receipt:Row){
 if(existsSync(file)){
  const current=JSON.parse(readFileSync(file,'utf8'));
  if(current.fingerprint===receipt.fingerprint&&(ranks[current.status]??0)>(ranks[receipt.status]??0)){receipt={...receipt,...current,lastTransportError:receipt.error};if(current.error===undefined)delete receipt.error;}
 }
 const temporary=file+'.'+randomUUID()+'.tmp';writeFileSync(temporary,JSON.stringify(receipt,null,2));renameSync(temporary,file);return receipt;
}
export async function executeUIOperation(root:string,bridge:Bridge,kind:'action'|'trigger',args:Row):Promise<Row>{
 const requestId=args.requestId??randomUUID();idSchema.parse(requestId);
 const parameters=Object.fromEntries(Object.entries(args).filter(([k,v])=>!['requestId','targetSave'].includes(k)&&v!==undefined));
 const fingerprint=createHash('sha256').update(JSON.stringify(stable([kind,args.targetSave??null,parameters]))).digest('hex');
 const dir=join(root,'operations');mkdirSync(dir,{recursive:true});const file=join(dir,requestId+'.json');
 const prior=()=>{const old=JSON.parse(readFileSync(file,'utf8'));if(old.fingerprint!==fingerprint)throw Error('requestId already belongs to different parameters; no UI dispatch attempted');return {dispatched:false,dispatchAttemptedThisCall:false,fromReceipt:true,operationReceipt:old,...(['unknown_outcome','pending','pending_native_callback'].includes(old.status)?{error:'Prior operation is unresolved; query cs2_operation_status and reobserve. Do not create a new ID to replay it.'}:old.error||old.response?.error?{error:old.error??old.response.error}:{} )};};
 if(existsSync(file))return prior();
 let receipt:Row={requestId,kind:'ui',action:kind,parameters,fingerprint,targetSave:args.targetSave??null,startedAt:new Date().toISOString(),status:'pending',verification:'unverified',generatedEntities:null,targetSaveNotice:'audit label only; not an active save-file identity check'};
 try{writeFileSync(file,JSON.stringify(receipt,null,2),{flag:'wx'});}catch(error){if((error as any).code==='EEXIST')return prior();throw error;}
 let nativeAttempted=false;
 try{
  const implementation=await bridge('/ping',3000) as Row;
  if(implementation?.uiProtocol!==2)throw Error('UI_PROTOCOL_UNSUPPORTED: guarded UI writes require the protocol 2 bridge; no UI mutation dispatched');
  receipt.before=await bridge('/state');
  if(receipt.before?.isLoading)throw Error('Game is still loading; no UI mutation dispatched');
  if(!receipt.targetSave)receipt.targetSave=receipt.before?.cityName??'(UI menu; save identity unconfirmed)';
  let token=parameters.token as string|undefined;
  if(kind==='trigger'&&!token){
   const observation=await bridge('/ui/snapshot?limit=1') as Row;
   if(observation.error||!observation.token||observation.observationUsable===false)throw Error('Could not obtain a usable native UI observation; no trigger dispatched');
   token=observation.token;receipt.automaticObservation=true;receipt.nativeContext=observation.nativeContext;
  }
  const query=new URLSearchParams();
  for(const [k,v] of Object.entries(parameters))if(k!=='token')query.set(k,typeof v==='object'?JSON.stringify(v):String(v));
  if(token)query.set('token',token);
  query.set('requestId',requestId);query.set('targetSave',receipt.targetSave);
  receipt.nativeRequestId=requestId;receipt.status='pending';receipt=persist(file,receipt);
  nativeAttempted=true;
  const response=await bridge('/ui/'+kind+'?'+query,20000) as Row;
  if(response.fromReceipt&&response.operation){receipt.nativeReturnedPriorReceipt=true;receipt.nativeOperation=response.operation;receipt.response=response.operation.response??response;receipt.status=response.operation.status==='pending'?'pending_native_callback':response.operation.status;}
  else {receipt.response=response;receipt.status=response.dispatched===true?'dispatch_reported':response.dispatchAttempted===true?'unknown_outcome':response.error?'rejected':'response_received';}
 }catch(error){
  const status=(error as any)?.httpStatus;receipt.httpStatus=status;receipt.error=String(error);
  receipt.status=!nativeAttempted?'not_dispatched':status>=400&&status<500?'rejected':'unknown_outcome';
 }
 receipt.finishedAt=new Date().toISOString();receipt=persist(file,receipt);
 return {...(receipt.response??{}),...(receipt.error?{error:receipt.error}:{}),...(receipt.nativeReturnedPriorReceipt?{dispatched:false,fromReceipt:true}:{}),nativeRequestAttemptedThisCall:nativeAttempted,dispatchAttemptedThisCall:receipt.nativeReturnedPriorReceipt?false:receipt.response?.dispatched===true||receipt.response?.dispatchAttempted===true?true:receipt.status==='unknown_outcome'?null:false,operationReceipt:receipt};
}
export async function capabilityStatuses(file:string,bridge:Bridge,query?:string){
 const rows=JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,'')) as Row[];
 let ping:Row|null=null,probeError:string|undefined;
 try{ping=await bridge('/ping',3000) as Row;}catch(error){probeError=String(error);}
 const nativeUI=new Set(['cs2_ui_trigger','cs2_ui_action','cs2_ui_snapshot','cs2_ui_bindings','cs2_live_tool_options']);
 return rows.filter(r=>!query||JSON.stringify(r).toLowerCase().includes(query.toLowerCase())).map(r=>({...r,
  runtimeAvailability:r.offline?'offline_available':ping?'connected_unverified':'not_connected',
  ...(nativeUI.has(r.name)?{status:ping&&((r.name==='cs2_ui_action'||r.name==='cs2_ui_trigger')?ping.uiProtocol!==2:ping.version==='0.9.0')?'不支持':r.status,bridgeVersion:ping?.version??null,uiProtocol:ping?.uiProtocol??null,runtimeNotice:ping?.uiProtocol===2?'协议已声明；仍需游戏内功能核验':'未确认协议 2；不得据此执行 UI 写入',...(probeError?{probeError}: {})}:{})}));
}
export function registerCapabilityTool(server:McpServer,bridge:Bridge){
 const path=process.env.CS2_PLANNER_DATA?join(process.env.CS2_PLANNER_DATA,'capabilities.json'):fileURLToPath(new URL('../../data/capabilities.json',import.meta.url));
 server.registerTool('cs2_capabilities',{description:'Evidence-scoped status for every registered tool. Historical/offline tests are scoped separately from current game availability. Live bridge protocol checks never upgrade a UI function to tested.',inputSchema:{query:z.string().optional()}},async({query})=>{try{return json(await capabilityStatuses(path,bridge,query));}catch(error){return {...json({error:String(error)}),isError:true};}});
}
export async function readOperationReceipt(root:string,bridge:Bridge,requestId:string){
 idSchema.parse(requestId);const file=join(root,'operations',requestId+'.json');let receipt:Row=JSON.parse(readFileSync(file,'utf8'));
 if(receipt.kind!=='ui'||!receipt.nativeRequestId||!['unknown_outcome','pending','pending_native_callback'].includes(receipt.status))return receipt;
 try{
  const result=await bridge('/ui/operation?requestId='+encodeURIComponent(receipt.nativeRequestId)) as Row;
  if(result.operation){
   receipt.nativeOperation=result.operation;receipt.lastStatusProbeAt=new Date().toISOString();
   if(result.operation.response)receipt.response=result.operation.response;
   receipt.status=result.operation.status==='pending'?'pending_native_callback':result.operation.status;
   if(receipt.status==='dispatch_reported'){if(receipt.error)receipt.lastTransportError=receipt.error;delete receipt.error;}
   else if(receipt.status==='rejected')receipt.error=result.operation.response?.error??result.operation.error??receipt.error;
   receipt=persist(file,receipt);
  }
 }catch(error){receipt={...receipt,lastStatusProbeError:String(error),statusProbeNotice:'Receipt query failed; this does not prove the UI mutation was never dispatched'};}
 return receipt;
}
export function registerUIOperationTools(server:McpServer,root:string,bridge:Bridge){
 server.registerTool('cs2_site_service_check', {
  description:'Read utility balances and actual warning icons in a surveyed area, with citywide passenger-service evidence. Counts beyond the returned notification page are explicitly marked.',
  inputSchema:{x:z.number().finite(),z:z.number().finite(),radius:z.number().positive().max(10000).default(500)}
 },async({x,z:worldZ,radius})=>{
  try{
   const notices=await bridge('/city/notifications?limit=500') as Row;
   const services=await bridge('/city/services') as Row;
   const lines=await bridge('/transit/lines?includeStops=true&limit=200') as Row;
   const taxi=await bridge('/city/statistics?type=PassengerCountTaxi') as Row;
   if(!Array.isArray(notices.notifications)||!Array.isArray(lines.lines)||!Array.isArray(taxi.values)||!services.electricity)throw Error('Incomplete simulation readback');
   const local=notices.notifications.filter((n:Row)=>n.location&&Math.hypot(n.location.x-x,n.location.z-worldZ)<=radius);
   const types:Record<string,number>={};
   for(const n of local)types[n.type]=(types[n.type]||0)+1;
   return json({site:{x,z:worldZ,radius,countsByType:types,notifications:local},city:{countsByType:notices.countsByType,services,lines:lines.lines.map((l:Row)=>({name:l.name,type:l.type,vehicles:l.vehicles,passengersOnBoard:l.passengersOnBoard})),taxi:{current:taxi.current,frames:taxi.frames.slice(-6),values:taxi.values.slice(-6)}},incompleteNotifications:notices.total>notices.returned,notice:'设施问题按现场坐标筛选；电水收支、线路、出租车载客统计为全市指标。'});
  }catch(error){return {...json({error:String(error)}),isError:true}}
 });
 server.registerTool('cs2_selected_upgrades',{
  description:'List upgrade cards of the currently selected facility with a fresh action token, upgrade status text and building identity. Select a placed facility first.',
  inputSchema:{offset:z.number().int().min(0).default(0)}
 },async({offset})=>{
  try{
   const v=await bridge('/ui/snapshot?limit=2000&offset='+offset,20000) as Row;
   if(!v.token||!Array.isArray(v.controls)||v.observationUsable===false)throw Error(v.error||'UI snapshot unavailable');
   const cards=v.controls.filter((c:Row)=>(c.icons||[]).some((i:string)=>/BuildingExtensionPrefab|BuildingUpgradePrefab/i.test(i)));
   return json({selection:v.nativeContext?.Selection,activeTool:v.nativeContext?.ActiveTool,token:v.token,nextOffset:v.nextOffset,scanTruncated:v.scanTruncated,cards:cards.map((c:Row)=>({id:c.id,icons:c.icons,disabled:c.disabled,unobscured:c.unobscured,className:c.className})),panelText:v.text,textTruncated:v.textTruncated,notice:'Inspect installed modules in panelText. Reobserve the same facility after native placement.'});
  }catch(error){return {...json({error:String(error)}),isError:true}}
 });
 server.registerTool('cs2_external_connections',{
  description:'Read actual road or train outside-connection entities and owning network segments. Active endpoint alone does not establish a route or traffic.',
  inputSchema:{mode:z.enum(['road','rail'])}
 },async({mode})=>{
  try{
   const v=await bridge('/transit/stops?limit=500&type='+(mode==='road'?'bus':'train')) as Row;
   if(!Array.isArray(v.stops))throw Error(v.error||'Cannot read transit stops');
   return json({mode,scanned:v.returned,total:v.totalMatches,truncated:v.returned<v.totalMatches,connections:v.stops.filter((s:Row)=>s.outsideConnection===true),notice:'Trace from the station or city road to the returned owner network. Check vehicle entry separately.'});
  }catch(error){return {...json({error:String(error)}),isError:true}}
 });
 server.registerTool('cs2_live_tool_options', {
  description:'Read current native construction options by icon or label. Returns a fresh one-use token and observed controls for cs2_ui_action; reobserve after each change.',
  inputSchema:{query:z.string().default(''),offset:z.number().int().min(0).default(0)}
 }, async({query,offset})=>{
  try{
   const view=await bridge('/ui/snapshot?offset='+offset+'&limit=2000',20000) as Row;
   if(!Array.isArray(view.controls)||!view.token||view.observationUsable===false)throw Error(view.error||'Native controls unavailable');
   const term=query.trim().toLowerCase();
   const controls=view.controls.filter((c:Row)=>{
    const icons=Array.isArray(c.icons)?c.icons.join(' '):'';
    const label=[c.title,c.label,icons].join(' ').toLowerCase();
    return term?label.includes(term):/Media\/Tools\/|tool-option|icon-button/i.test(icons+' '+c.className);
   }).map((c:Row)=>({id:c.id,title:c.title,label:c.label,icons:c.icons,disabled:c.disabled,className:c.className,rect:c.rect}));
   return json({nativeContext:view.nativeContext,token:view.token,nextOffset:view.nextOffset,scanTruncated:view.scanTruncated,controls});
  }catch(error){return {...json({error:String(error)}),isError:true}}
 });
 const common={requestId:idSchema.optional(),targetSave:z.string().min(1).optional()};
 server.registerTool('cs2_ui_trigger',{description:'Dispatch one inspected live primitive UI binding. Uses durable request receipts and a one-use native observation. An omitted token obtains a read-only observation automatically for compatibility; returned dispatch is not functional verification. Query cs2_operation_status after timeout. No arbitrary scripts.',inputSchema:{group:z.string(),name:z.string(),arguments:z.array(z.union([z.string(),z.number().finite(),z.boolean()])).default([]),token:z.string().optional(),...common}},async args=>{try{const result=await executeUIOperation(root,bridge,'trigger',args);return result.error?{...json(result),isError:true}:json(result);}catch(error){return {...json({error:String(error)}),isError:true};}});
 server.registerTool('cs2_ui_snapshot',{description:'Read actual visible game UI controls and native window/tool/selection context. Returns a one-use 60-second observation with explicit pagination/truncation. Each page has a new token; only controls on that page can be acted on.',inputSchema:{offset:z.number().int().min(0).default(0),limit:z.number().int().min(1).max(2000).default(2000)}},async args=>{try{return json(await bridge('/ui/snapshot?'+new URLSearchParams({offset:String(args.offset),limit:String(args.limit)}),20000));}catch(error){return {...json({error:String(error)}),isError:true};}});
 server.registerTool('cs2_ui_action',{description:'Act on one freshly observed game UI control. Native guards recheck foreground process, tool/prefab, selection and load generation; token is consumed. Durable requestId prevents duplicate dispatch. After timeout query cs2_operation_status before reobserving. Dispatch is not proof of city change.',inputSchema:{token:z.string(),id:z.number().int().min(0),action:z.enum(['click','hover','fill','scroll']),text:z.string().max(2000).optional(),delta:z.number().min(-1200).max(1200).optional(),...common}},async args=>{try{const result=await executeUIOperation(root,bridge,'action',args);return result.error?{...json(result),isError:true}:json(result);}catch(error){return {...json({error:String(error)}),isError:true};}});
}
