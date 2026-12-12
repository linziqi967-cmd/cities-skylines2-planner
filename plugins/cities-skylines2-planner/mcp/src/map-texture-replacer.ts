import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { readData } from './planner-extension.js';

type Binding = { name: string; type: string; attached: boolean; value?: unknown; argumentTypes: string[] };
type PanelControl = { tag: string; label: string; className: string; unobscured: boolean };
const panelTitles = ['Map Texture Replacer', '地图纹理替换'];
const packLabels = ['Base Pack', '基础贴图包'];
const tabs = new Map([
  ['Grass', 'Grass'], ['草地', 'Grass'], ['Dirt', 'Dirt'], ['裸土', 'Dirt'],
  ['Rock', 'Rock'], ['岩石', 'Rock'], ['Painted', 'Painted'], ['涂绘层', 'Painted'],
  ['Common', 'Common'], ['通用', 'Common'],
]);
const content = (value: unknown) => ({content:[{type:'text' as const,text:JSON.stringify(value,null,2)}]});

export function registerMapTextureReplacer(
  server: McpServer, root: string, bridge: (path: string, timeout?: number) => Promise<unknown>,
) {
  server.registerTool('cs2_map_texture_replacer', {
    description: 'Inspect live Map Texture Replacer panel state, visible base pack and control bindings. Returns the desktop test evidence and guide. Read-only.',
    inputSchema: {},
  }, async () => {
    try {
      const fieldGuide = 'references/map-texture-replacer.md';
      const verification = readData(root, 'evidence/map-texture-replacer.json');
      const {bindings} = await bridge('/ui/bindings?group=map_texture') as {bindings: Binding[]};
      const attached = bindings.filter(binding => binding.attached);
      const open = attached.find(binding => binding.name === 'window_open' && binding.type === 'Value')?.value;
      const panelOpen = typeof open === 'boolean' ? open : null;
      let panel = null;
      if (panelOpen) {
        const snapshot = await bridge('/ui/snapshot?limit=400', 20000) as {text: string; controls: PanelControl[]};
        const lines = snapshot.text.split(/\r?\n/).map(line => line.trim());
        const title = lines.findIndex(line => panelTitles.includes(line));
        const base = lines.findIndex((line, index) => index > title && packLabels.includes(line));
        if (title >= 0 && base > title) {
          const end = lines.findIndex((line, index) => index > base && panelTitles.includes(line));
          const activeTab = snapshot.controls.find(control => control.tag === 'BUTTON' &&
            control.unobscured && tabs.has(control.label) && control.className.split(/\s+/).includes('selected'));
          const basePackDisplay = lines[base + 1] ?? null;
          panel = {basePack: basePackDisplay === '原版' ? 'Default' : basePackDisplay, basePackDisplay,
            activeTab: activeTab ? tabs.get(activeTab.label) ?? null : null, activeTabDisplay: activeTab?.label ?? null,
            visibleText: lines.slice(base + 2, end < 0 ? base + 42 : end)};
        }
      }
      return content({
        available: attached.length > 0, panelOpen, panel, fieldGuide, verification,
        bindings: attached.map(({name,type,argumentTypes}) => ({name,type,argumentTypes})),
        notice: '面板读回反映当次界面选项。用同镜头对照确认渲染；读到注册名无法证明桥接支持调用。',
      });
    } catch (error) {
      return {...content({error:String(error)}),isError:true};
    }
  });
}
