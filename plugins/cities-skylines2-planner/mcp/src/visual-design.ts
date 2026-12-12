import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { page, readData, searchRows } from './planner-extension.js';

const themes = ['waterfront','terrain','public-space','street','station','neighborhood','sports','infrastructure','reuse','industry','interchange'] as const;
const viewKinds = ['plan','eye-level','section','oblique','node-detail'] as const;
const requiredViews = { district:['plan','oblique','eye-level'], corridor:['plan','node-detail','eye-level'], place:['plan','eye-level'] } as const;
const requiredChecks = { district:['access','land-use','site-services','terrain'], corridor:['access','connections','clearance'], place:['access','footprint','level-change'] } as const;
const note = z.string().trim().min(1).max(2000);
const content = (value: unknown) => ({content:[{type:'text' as const,text:JSON.stringify(value,null,2)}]});

export function registerVisualDesignTools(server: McpServer, root: string) {
 server.registerTool('cs2_visual_casebook', {
  description:'Search built city studies, forward-looking plans and road geometry patterns by design problem. Returns observations, transferable moves, local preconditions, failure modes and original sources.',
  inputSchema:{theme:z.enum(themes).optional(),query:z.string().optional(),offset:z.number().int().min(0).default(0),limit:z.number().int().min(1).max(20).default(5)}
 },async({theme,query,offset,limit})=>{
  try {
   const book=readData(root,'visual-casebook.json');
   const candidates=book.cases.filter((entry:{themes:string[]})=>!theme||entry.themes.includes(theme));
   return content({study:book.study,workflow:book.workflow,...page(searchRows(candidates,query),offset,limit)});
  } catch(error) {
   return {...content({error:String(error)}),isError:true};
  }
 });

 server.registerTool('cs2_design_review_check', {
  description:'Review a CS2 design presentation. For prebuild, record the city map and site terrain blueprint, the user’s approval of the design direction, at least two presented design drawings, and the user’s later selection of a drawing. Uses caller-reported evidence.',
  inputSchema:{
   scope:z.enum(['district','corridor','place']),siteBasis:z.enum(['assumed','surveyed']),
   designIntent:note,spatialMove:note,siteTrigger:note,
   alternatives:z.array(z.object({name:note,tradeoff:note})).max(8),preferred:note,
   views:z.array(z.object({kind:z.enum(viewKinds),finding:note})).max(12),
   checks:z.array(z.object({kind:z.enum(['access','land-use','site-services','terrain','connections','clearance','footprint','level-change']),
     status:z.enum(['checked','assumed','unresolved']),finding:note})).max(12),
   transfer:z.object({changedConstraint:note,redesign:note}).optional(),
   stage:z.enum(['presentation','prebuild']).default('presentation'),
   blueprint:z.object({
    presentedInChat:z.boolean(),
    targetSave:note,
    siteFit:note,
    visualAssessment:note,
    buildSequence:note,
    acceptance:note,
    decision:z.enum(['pending','selected','user-review-required']),
    reviewProcess:z.object({
     survey:z.object({
      cityMap:note.describe('Reference to the current city map'),
      siteTerrainBlueprint:note.describe('Reference to the measured terrain blueprint within the proposed boundary'),
      areaBoundary:note.describe('Construction area on that map, as a polygon, coordinate bounds or marked footprint')
     }).optional(),
     directionApproval:z.object({
      proposal:note.describe('Direction agreed with the user before drawing variants'),
      userConfirmation:note.describe('Reference to the user’s confirmation in the current chat')
     }).optional(),
     drawings:z.array(z.object({
      name:note.describe('Candidate name from alternatives'),
      drawing:note.describe('Reference to a distinct design drawing shown in the current chat')
     })).max(8).optional(),
     drawingApproval:z.object({
      selected:note.describe('Name of the drawing the user approved for construction'),
      userConfirmation:note.describe('Reference to the later user confirmation after discussing the drawings')
     }).optional()
    }).optional()
   }).optional()
  }
 },async input=>{
  const {scope,siteBasis,alternatives,preferred,views,checks,transfer,stage,blueprint}=input;
  const missing:string[]=[];
  const candidateNames=new Set(alternatives.map(a=>a.name));
  if(candidateNames.size<2) missing.push('比较至少两种不同布局，并写明取舍');
  if(!candidateNames.has(preferred)) missing.push('选定方案名称应对应一项候选');
  for(const kind of requiredViews[scope]) if(!views.some(view=>view.kind===kind)) missing.push('缺少视图 '+kind);
  for(const kind of requiredChecks[scope]) if(!checks.some(check=>check.kind===kind)) missing.push('缺少核查 '+kind);
  if(views.length!==new Set(views.map(view=>view.kind)).size) missing.push('同类视图合并为一条记录');
  if(checks.length!==new Set(checks.map(check=>check.kind)).size) missing.push('同类核查合并为一条记录');
  if(scope!=='place'&&!transfer) missing.push('说明至少一个换地块时需要重选线或改布局的条件');
  const outstanding=checks.filter(check=>check.status!=='checked');
  const beforeBuild:string[]=[];
  if(stage==='prebuild'){
   if(siteBasis!=='surveyed') beforeBuild.push('按拟施工存档勘测地形、道路接点与实际资产入口');
   if(outstanding.length) beforeBuild.push('补齐尚属假定或待定的施工核查');
   if(!blueprint){
    beforeBuild.push('提交目标存档及施工审查记录：现况底图、范围地形蓝图、方向确认、多版规划图和最终选图确认');
   } else {
    const {survey,directionApproval,drawings=[],drawingApproval}=blueprint.reviewProcess ?? {};
    if(!survey) beforeBuild.push('获取当前城市地图、标定建设边界，并提交该范围的实测地形蓝图');
    if(!directionApproval) beforeBuild.push('以底图和地形蓝图为依据讨论方案方向，等待用户确认');
    const drawnNames=new Set(drawings.map(drawing=>drawing.name));
    if(drawnNames.size<2||new Set(drawings.map(drawing=>drawing.drawing)).size<2||!blueprint.presentedInChat)
     beforeBuild.push('用户确认方向后，在当前对话展示至少两版不同的设计规划图');
    if(drawings.some(drawing=>!candidateNames.has(drawing.name))||drawnNames.size!==drawings.length)
     beforeBuild.push('每版规划图使用一个独立的候选方案名称');
    if(!drawingApproval||blueprint.decision!=='selected') {
     beforeBuild.push('讨论规划图后，等待用户明确选定施工图');
    } else {
     if(drawingApproval.selected!==preferred||!drawnNames.has(drawingApproval.selected))
      beforeBuild.push('拟施工方案须对应用户选定且已展示的规划图');
     if(drawingApproval.userConfirmation===directionApproval?.userConfirmation)
      beforeBuild.push('分别记录方向确认和看图后的最终确认');
    }
   }
  }
  return content({
   reviewCoverageComplete:missing.length===0,missing,outstanding,siteBasis,
   alternativesCompared:candidateNames.size,
   ...(stage==='prebuild'&&{prebuild:{ready:missing.length===0&&beforeBuild.length===0,actions:[...missing,...beforeBuild],targetSave:blueprint?.targetSave}}),
   caveat:'本工具检查审图记录的覆盖范围。需要结合图纸和现场判断空间品质，原生落地与模拟另行验收。'
  });
 });
}
