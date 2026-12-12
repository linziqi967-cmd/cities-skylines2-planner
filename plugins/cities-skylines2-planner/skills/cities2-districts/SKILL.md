---
name: cities2-districts
description: 在都市天际线2规划、操作并验证区域、分区与产业，核对实际容量、边界和资产接口。
---

# 区域、分区与产业

沿用笔记本 Local 推理和台式机 SSH 游戏桥接。

## 施工与复验

新做住宅、社区小区或现代产业片区，用 `cs2_visual_casebook` 的 neighborhood 或 industry 取案例。按[城市案例与设计审图](../../references/visual-design.md)绘街区与服务动线。产业区分别验证货车、工人、回转和市政，住宅组团验证街面入口、庭院与日常服务。

动工前在规划面板叠绘现场俯视图。按场地和需求选择操作卡，使用实时资产、控件和回读数据。

- [紧凑建设与用地控制](../../references/practice-planning.md)
- [行政区、服务范围和政策](../../references/practice-districts.md)

区域规划先用 `cs2_district_network` 选主区域、邻区和现场条件；按[区域路网设计与施工手册](../../references/district-networks.md)绘底图、分流线和关键节点，并以该类设施的实际入口复测。

建设按[施工前设计审查](../../references/visual-design.md#在当前对话提交蓝图后再施工)执行。先提交现况地图和建设范围的地形蓝图，等用户确认方案方向，再展示至少两版规划图。等用户明确选定施工图并通过 `cs2_design_review_check` 的 `prebuild` 检查后才开工。

轨道、公交、机场港口、专门产业、公用事业和公共服务项目可按 `cs2_infrastructure_studio` 取施工卡和资产。先用[设计手册](../../references/infrastructure-studio.md)准备蓝图、备选与验收，再按目标场地放样。

步行项目调用 `cs2_infrastructure_studio` 选择「步行路网」，按[步行设计手册](../../references/walking-networks.md)比较平面过街、天桥、多向立交与各街区的步行路线。

公园、社区体育中心及配套街道调用 `cs2_district_network` 的「公园片区」分析相邻区域，再用 `cs2_infrastructure_studio` 的「公园资产与路网」选建筑与种植组合，见[实测尺寸及布置手册](../../references/park-districts.md)。

功能区与九类专门产业参照[专门产业选址与搭建手册](../../references/specialized-industry-layout.md)。用 `cs2_district_network` 的「专门产业片区」检查相邻路网，通过原生面板观察闭合与投产。

机场及水运使用「机场水运」专题，并在「机场」或「港口」区域路网核客货分流与对外接入。资产尺寸、动线与实测见[机场港口布局手册](../../references/airports-ports-layout.md)。

BRT、普通公交与出租按[公交、出租与 BRT 快速走廊](../../references/brt-bus-taxi.md)布置。按需调用 `cs2_corridor_design` 的「BRT专用走廊」及 `cs2_district_network` 的「BRT走廊」。

用 `cs2_corridor_design` 的「轨道走廊」衔接道路与轨道线形，用「铁路」「地铁」「有轨电车」取站型、咽喉、折返及接线，按[三类轨道线网手册](../../references/rail-network-studio.md)验证。
