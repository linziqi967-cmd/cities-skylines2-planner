import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { readData } from "./planner-extension.js";

const types = z.enum(["快速路","高架","主干道","核心区路网","多层立体公路","下沉式快速路","隧道","中式主辅路","环岛","道路末端","BRT专用走廊","轨道走廊"]);
const conditions = z.enum(["用地紧张","沿河","邻铁路","公交优先","货运集中","地形起伏","出入口密集"]);
const length = z.number().finite().positive();
const elevation = z.number().finite();
const round = (value: number) => Math.round(value * 100) / 100;

export function registerCorridorDesign(server: McpServer, root: string) {
  server.registerTool("cs2_corridor_design", {
    description: "Plan Cities II road corridors, Chinese frontage roads, roundabouts and cul-de-sacs. Compare design alternatives, cross-section width, ramp run and crossing clearance using supplied in-game measurements in metres.",
    inputSchema: {
      type: types, conditions: z.array(conditions).default([]),
      section: z.object({availableWidth:length, strips:z.array(z.object({name:z.string().trim().min(1),width:length})).min(1)}).optional(),
      ramp: z.object({startElevation:elevation,endElevation:elevation,availableHorizontalRun:length,targetGradePercent:length}).optional(),
      tunnel: z.object({surface:elevation, roadSurface:elevation, crownAboveRoad:length, requiredCover:length}).optional(),
      crossing: z.object({upperSurface:elevation,lowerSurface:elevation,depthBelowUpperSurface:length,requiredClearance:length}).optional()
    }
  }, async ({type,conditions,section,ramp,crossing,tunnel}) => {
    const book = readData(root,"corridor-design.json");
    const checks: Record<string,unknown> = {};
    if (tunnel) {
      const depth = tunnel.surface - tunnel.roadSurface;
      const cover = depth - tunnel.crownAboveRoad;
      checks.tunnel = {roadDepth:round(depth), crownCover:round(cover), margin:round(cover-tunnel.requiredCover),
        fitsInputTarget:cover >= tunnel.requiredCover, fieldCheck:"按洞顶外轮廓计算覆土，另核两端明槽、积水及实际车道净空。"};
    }
    if (section) {
      const width = section.strips.reduce((sum,strip) => sum + strip.width,0);
      const spare = section.availableWidth - width;
      checks.section = {strips:section.strips,width:round(width),remainingWidth:round(spare),fits:spare >= 0};
    }
    if (ramp) {
      const rise = ramp.endElevation - ramp.startElevation;
      const requiredRun = Math.abs(rise) * 100 / ramp.targetGradePercent;
      checks.ramp = {signedAverageGradePercent:round(100*rise/ramp.availableHorizontalRun),
        minimumHorizontalRun:round(requiredRun),remainingRun:round(ramp.availableHorizontalRun-requiredRun),
        fitsAverageGrade:requiredRun <= ramp.availableHorizontalRun,
        fieldCheck:"按实际车道曲线复测坡顶、坡脚及中段的局部纵坡，并预留竖曲线长度。"};
    }
    if (crossing) {
      const gap = crossing.upperSurface - crossing.depthBelowUpperSurface - crossing.lowerSurface;
      checks.crossing = {estimatedVerticalClearance:round(gap),margin:round(gap-crossing.requiredClearance),
        fitsInputTarget:gap >= crossing.requiredClearance,fieldCheck:"复查全车道宽度范围内的最低梁底和墩边横向间距。"};
    }
    const result = {fieldGuide:"references/viaduct-open-cut.md", crossSectionCommand:"scripts/road-cross-section.py", type,...book.types[type],siteResponses:[...new Set(conditions)].map(condition => ({
      condition, response:book.conditions[condition]})),checks,
      drawings:book.types[type].drawings ?? ["同一比例的备选总图及用地边界","道路横断面及路权","桥头与匝道纵断面","关键节点分车道详图"],
      evidence:"规划建议与输入测值初筛。游戏施工和车流验证需另行留证。"};
    return {content:[{type:"text",text:JSON.stringify(result)}]};
  });
}
