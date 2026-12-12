import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { readData } from './planner-extension.js';

type Binding = { name: string; type: string; attached: boolean; value?: unknown };
type Control = { tag: string; icons: string[]; unobscured: boolean };
const content = (v: unknown) => ({content:[{type:'text' as const,text:JSON.stringify(v,null,2)}]});

export function registerMoveIt(
  server: McpServer, root: string, bridge: (path: string, timeout?: number) => Promise<unknown>,
) {
  server.registerTool('cs2_move_it', {
    description:'Read current Move It enablement, selection mode, visible road editing controls and field test evidence. No game writes.',
    inputSchema:{},
  }, async () => {
    try {
      const {bindings} = await bridge('/ui/bindings?group=MoveIt') as {bindings: Binding[]};
      const active = bindings.find(row => row.attached && row.name === 'MIT_ToolEnabled' && row.type === 'Value')?.value;
      const enabled = typeof active === 'boolean' ? active : null;
      let panel = null;
      if (enabled) {
        const snapshot = await bridge('/ui/snapshot?limit=400', 20000) as {
          text: string; controls: Control[]; nativeContext: {ActiveTool: string};
        };
        const icons = snapshot.controls.filter(row => row.tag === 'BUTTON' && row.unobscured).flatMap(row => row.icons);
        const lines = snapshot.text.split(/\r?\n/).map(line => line.trim());
        const modes = ['Single', 'Marquee', 'Manipulation'];
        panel = {
          activeTool: snapshot.nativeContext.ActiveTool,
          mode: modes.find(mode => icons.some(icon => icon.endsWith('/icon_' + mode + '_Active.svg'))) ?? null,
          filterPanelExpanded: lines.includes('节点') && lines.includes('路段'),
          toolBoxExpanded: lines.includes('对齐至物体高度'),
        };
      }
      return content({
        available: bindings.some(row => row.attached && row.name === 'MIT_ToolEnabled'), enabled, panel,
        fieldGuide:'references/move-it-road-repair.md', captureScript:'scripts/snapshot-move-it-roads.py',
        verification:readData(root,'evidence/move-it-road-repair.json'),
        notice:'模式与展开状态来自当次面板。每次调整后独立核对曲线、连接节点和子车道。',
      });
    } catch (error) {
      return {...content({error:String(error)}),isError:true};
    }
  });
}
