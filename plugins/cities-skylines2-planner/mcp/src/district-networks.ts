import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { readData } from "./planner-extension.js";

const metres = z.number().finite().positive();
const rounded = (n: number) => Math.round(n * 100) / 100;
type Source = {title: string; url: string; observation: string};
type Profile = {
  tutorials: string[]; caseStudy: string; users: string; layout: string; alternatives: string;
  construction: string; detail: string; acceptance: string; compact: string;
};
type Book = {profiles: Record<string, Profile>; sources: Record<string, Source>;
  interfaces: Record<string, string>; conditions: Record<string, string>};

export function registerDistrictNetworks(server: McpServer, root: string) {
  const book: Book = readData(root, "district-networks.json");
  const regions = Object.keys(book.profiles) as [string, ...string[]];
  const conditions = Object.keys(book.conditions) as [string, ...string[]];
  server.registerTool("cs2_district_network", {
    description: "Plan district street networks by land use, urban precedents, construction sequence, site constraints and adjacent districts. Omit region to list available designs.",
    inputSchema: {
      region: z.enum(regions).optional(), adjacent: z.enum(regions).optional(),
      conditions: z.array(z.enum(conditions)).default([]),
      walk: z.object({routeMetres:metres, straightMetres:metres}).refine(v => v.routeMetres >= v.straightMetres, "Route is shorter than straight-line distance").optional(),
      queue: z.object({usableMetres:metres, observedMetres:z.number().finite().nonnegative()}).optional()
    }
  }, async ({region, adjacent, conditions: selected, walk, queue}) => {
    const reply = (data: unknown) => ({content:[{type:"text" as const,text:JSON.stringify(data)}]});
    if (!region && (adjacent || selected.length || walk || queue))
      return {...reply({error:"指定主区域后再提供相邻区域、条件或测量。"}),isError:true};
    if (!region) return reply({regions, conditions, workflow:"选主区域和相邻片区；可传同一起终点的步行长度或同一进口的可用及实测排队长度。"});
    const {tutorials, caseStudy, ...plan} = book.profiles[region];
    let boundary;
    if (adjacent && adjacent !== region) {
      const neighbor = book.profiles[adjacent];
      const shared = book.interfaces[[region,adjacent].join("|")] ?? book.interfaces[[adjacent,region].join("|")];
      boundary = {adjacent, adjacentUsers:neighbor.users, adjacentLayout:neighbor.layout,
        action:shared ?? "在边界标出两区实际建筑门位，叠画两组出行路径。只在需要跨区的去向接路，逐一标记共享、分流和过街位置。",
        checks:[plan.acceptance,neighbor.acceptance]};
    }
    const measurements: Record<string,unknown> = {};
    if (walk) measurements.walk = {detourRatio:rounded(walk.routeMetres/walk.straightMetres),extraMetres:rounded(walk.routeMetres-walk.straightMetres)};
    if (queue) measurements.queue = {remainingMetres:rounded(queue.usableMetres-queue.observedMetres),spillback:queue.observedMetres>queue.usableMetres};
    return reply({region,...plan,boundary, siteResponses:[...new Set(selected)].map(condition=>({condition,response:book.conditions[condition]})),
      drawings:["现状底图、范围、坡度与真实入口","过境、到达、后勤与慢行分流总图","最拥挤节点及分车道或过街详图","与邻区接线的纵断面及一期用地"],
      measurements,creatorLessons:tutorials.map(id=>book.sources[id]),realCase:book.sources[caseStudy],
      evidence:"施工卡是教程与现实案例的游戏转译。测量来自调用者；实车、服务运行和换地块复现须在对应存档另验。"});
  });
}
