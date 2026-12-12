import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { readData } from "./planner-extension.js";

const modes = ["铁路", "地铁", "有轨电车", "电力水务", "专门产业", "机场水运", "公交出租与BRT", "公共服务", "地形植被与滨水", "步行路网", "公园资产与路网"] as const;
const metres = z.number().finite().positive();

export function registerRailStudio(server: McpServer, root: string) {
  server.registerTool("cs2_infrastructure_studio", {
    description: "Look up sourced Cities II infrastructure blueprints, construction checks and desktop asset surveys. Omit mode to list studies.",
    inputSchema: {
      mode: z.enum(modes).optional(),
      topic: z.string().trim().min(1).optional(),
      measurements: z.object({
        runMetres: metres, riseMetres: z.number().finite(),
        upperReferenceMetres: z.number().finite().optional(),
        upperStructureDepthMetres: z.number().finite().nonnegative().optional(),
        lowerVehicleTopMetres: z.number().finite().optional(),
      }).optional(),
    },
  }, async ({ mode, topic, measurements }) => {
    const reply = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data) }] });
    const book = readData(root, "infrastructure-studio.json");
    if (!mode) return reply({ modes, workflow: book.workflow });
    const design = book.studies[mode];
    if (!topic) return reply({ mode, overview: design.overview, topics: Object.keys(design.topics),
      cases: design.cases, videos: design.videos, fieldGuide: design.fieldGuide ?? "references/infrastructure-studio.md" });
    if (!Object.hasOwn(design.topics, topic)) {
      return { ...reply({ mode, topics: Object.keys(design.topics), error: "请选择该专题下的设计类型。" }), isError: true };
    }
    const checks: Record<string, number> = {};
    if (measurements) {
      const { runMetres, riseMetres, upperReferenceMetres, upperStructureDepthMetres, lowerVehicleTopMetres } = measurements;
      checks.averageGradePercent = 100 * riseMetres / runMetres;
      if (upperReferenceMetres !== undefined && upperStructureDepthMetres !== undefined && lowerVehicleTopMetres !== undefined) {
        checks.residualVerticalGapMetres = upperReferenceMetres - upperStructureDepthMetres - lowerVehicleTopMetres;
      }
    }
    const assets = readData(root, "infrastructure-assets.json");
    const plan = design.topics[topic];
    return reply({ mode, topic, plan, workflow: book.workflow, cases: design.cases, videos: design.videos, checks,
      verifiedExample: plan.verifiedExample ?? design.verifiedExample,
      assets: plan.assetGroups.flatMap((key: string) => (assets.groups[key] ?? []).slice(0, 10).map(
        (item: { name: string }) => ({ ...item, detail: assets.details[item.name] }))),
      evidence: "资产来自台式机只读盘点。计算采用调用者输入。实际端口、局部纵坡、净空和运营须在目标存档核验。" });
  });
}
