import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

const bindingResponse = z.object({
  bindings: z.array(z.object({ name: z.string(), attached: z.boolean(), value: z.unknown().optional() })),
});
const lineReference = z.object({
  id: z.number().int(),
  name: z.string(),
  type: z.string(),
  color: z.string().optional(),
});
const stop = z.object({
  id: z.number().int(),
  targetId: z.number().int(),
  name: z.string(),
  waiting: z.number(),
  waitTime: z.number(),
  connectingLines: z.array(lineReference),
  nearbyLines: z.array(lineReference),
});
const transitLine = lineReference.extend({
  cargo: z.boolean(),
  visible: z.boolean(),
  isDispatching: z.boolean(),
  hasShortage: z.boolean(),
  vehicles: z.number(),
  passengers: z.number(),
  waitingPassengers: z.number(),
  avgWaitTime: z.number(),
  lengthRaw: z.number(),
  usage: z.number(),
  stops: z.number(),
  stopList: z.array(stop),
});
const sortFields = ["name", "vehicles", "passengers", "waitingPassengers", "avgWaitTime", "lengthRaw", "stops", "usage"] as const;
const labelGuide = "references/better-transit-view.md";

export function registerBetterTransitView(
  server: McpServer,
  bridge: (path: string, timeout?: number) => Promise<unknown>,
) {
  server.registerTool("cs2_better_transit_view", {
    description: "Read Better Transit View routes, station waiting data, dispatch warnings and connecting lines without changing the game UI.",
    inputSchema: {
      mode: z.string().trim().min(1).optional().describe("Mod transport type, e.g. bus, train, subway, tram or ferry"),
      lineId: z.number().int().positive().optional().describe("Line index in this game session. Includes the stop list."),
      query: z.string().trim().optional().describe("Search route names"),
      cargoOnly: z.boolean().default(false),
      onlyIssues: z.boolean().default(false).describe("Only routes flagged as dispatching or short of vehicles by the mod"),
      includeStops: z.boolean().default(false),
      sortBy: z.enum(sortFields).default("name"),
      descending: z.boolean().default(false),
      offset: z.number().int().nonnegative().default(0),
      limit: z.number().int().min(1).max(50).default(15),
    },
  }, async ({ mode, lineId, query, cargoOnly, onlyIssues, includeStops, sortBy, descending, offset, limit }) => {
    const reply = (value: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(value) }] });
    try {
      const result = bindingResponse.parse(await bridge("/ui/bindings?group=BetterTransitView"));
      const values = new Map(result.bindings.filter(binding => binding.attached).map(binding => [binding.name, binding.value]));
      const raw = values.get("transitLinesData");
      if (typeof raw !== "string" || !raw.trim()) {
        return { ...reply({ error: "尚未读到 Better Transit View 数据。进已加载的存档，打开左上角列车图标后重查。", fieldGuide: labelGuide }), isError: true };
      }
      const allLines = z.array(transitLine).parse(JSON.parse(raw));
      const term = query?.toLocaleLowerCase();
      const filterMode = mode?.toLocaleLowerCase();
      const matches = allLines.filter(line =>
        (!filterMode || line.type.toLocaleLowerCase() === filterMode) &&
        (lineId === undefined || line.id === lineId) &&
        (!term || line.name.toLocaleLowerCase().includes(term)) &&
        (!cargoOnly || line.cargo) &&
        (!onlyIssues || line.hasShortage || line.isDispatching)
      );
      const direction = descending ? -1 : 1;
      matches.sort((a, b) => {
        const order = sortBy === "name" ? a.name.localeCompare(b.name) : a[sortBy] - b[sortBy];
        return direction * order || a.id - b.id;
      });
      const items = matches.slice(offset, offset + limit).map(({ stopList, ...line }) =>
        includeStops || lineId !== undefined ? { ...line, stopList } : line
      );
      return reply({
        fieldGuide: labelGuide,
        panelOpen: values.get("showTransitPanel"),
        modes: [...new Set(allLines.map(line => line.type))].sort(),
        total: matches.length,
        nextOffset: offset + limit < matches.length ? offset + limit : null,
        items,
        evidence: "Better Transit View 当前公开的界面数据。其 Id 为当前存档实体索引。附近线路需现场核对步行路径，零等待可按时间复采。",
      });
    } catch (error) {
      return { ...reply({ error: "读取 Better Transit View 失败。", detail: String(error), fieldGuide: labelGuide }), isError: true };
    }
  });
}
