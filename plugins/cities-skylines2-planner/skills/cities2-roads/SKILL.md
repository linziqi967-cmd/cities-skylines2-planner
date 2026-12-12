---
name: cities2-roads
description: 使用都市天际线2的道路工具、曲线、高程、吸附、桥梁、路口和手工立交，检查拓扑、占地与道路审美。
---

# 天际线2道路与立交

先调查全部网络、水岸和地形，再定主线、匝道、桥跨及引坡。现有 cx/cz 是控制点，e1/e2 只影响自由端；吸附后的标高和节点必须回读。道路完成后再处理 Traffic。参考 cs2_construction_examples 的已测几何，不直接重放坐标。小型任务按最少必要方向和用地选型。

按需阅读 [专题手册](../../references/roads.md)、[工具与运行边界](../../references/tools-and-runtime.md)；来源编号可用 cs2_learning_sources 查询。

当前任务继续在笔记本 Local 推理，以 SSH 调用台式机执行器。如果会话实际启动在台式机原生远程宿主，先说明需要在笔记本 Local 运行任务；SSH 不会改变模型会话的认证或计费身份。已授权的任务自主推进；遇到原生拒绝、未知执行结果或版本不支持时给出具体原因，先回读再处理。游戏关闭时完成离线学习，不启动游戏或远程 AI 代理。

## 施工与复验

新建路网、路口或立交先用 `cs2_visual_casebook` 的 street 或 interchange 取类型，按主导车流、行人过街、占地、引坡和净空比较。再按[城市案例与设计审图](../../references/visual-design.md)校核总图、节点和街面。

动工前在规划面板叠绘现场俯视图。按场地和需求选择操作卡，使用实时资产、控件和回读数据。

- [紧凑建设与用地控制](../../references/practice-planning.md)
- [未来感桥隧与紧凑路口](../../references/practice-roads.md)
- [左侧高级建造与工具状态](../../references/practice-advanced.md)

五向全高速互通、换地块放样和实车复跑按[五向互通手册](../../references/fiveway.md)执行。先出同源俯视与斜视图，单独比较占地，按二十个有向转向验收。

先按任务查[道路工具目录](../../references/road-inventory.md)。四向十字双喇叭按[紧凑方案和验收流程](../../references/cross-trumpet.md)执行。

现场查车道、折返与桥下净距时，执行[道路现场验收](../../references/road-field-audit.md)，依据车道实体和同车轨迹。

快速路、高架、主干道、核心区路网和多层公路先调用 cs2_corridor_design，按[高阶道路规划手册](../../references/corridor-design.md)编制总图、断面、纵断面和节点详图，先比较占地再施工。

新建高架或下沉式快速路按[高架与露天路堑施工和横断面验收](../../references/viaduct-open-cut.md)执行。

规划主辅路、环岛、尽端路或回车场时，调用 cs2_corridor_design 的「中式主辅路」「环岛」或「道路末端」，按[施工手册](../../references/frontage-roundabout-street-end.md)放样和验收。

区域规划先用 `cs2_district_network` 选主区域、邻区和现场条件；按[区域路网设计与施工手册](../../references/district-networks.md)绘底图、分流线和关键节点，并以该类设施的实际入口复测。

建设按[施工前设计审查](../../references/visual-design.md#在当前对话提交蓝图后再施工)执行。先提交现况地图和建设范围的地形蓝图，等用户确认方案方向，再展示至少两版规划图。等用户明确选定施工图并通过 `cs2_design_review_check` 的 `prebuild` 检查后才开工。

处理匝道怪弯、桥头错台、接缝硬折和上下层穿模时，按[Move It 修整手册](../../references/move-it-road-repair.md)优先试局部曲线控制柄。涉及共用节点时连同短邻段、车道及实际通行一起验收。

轨道、公交、机场港口、专门产业、公用事业和公共服务项目可按 `cs2_infrastructure_studio` 取施工卡和资产。先用[设计手册](../../references/infrastructure-studio.md)准备蓝图、备选与验收，再按目标场地放样。

自然景观或滨水道路用 `cs2_infrastructure_studio` 的「地形植被与滨水」读放样要求和帕拉蒂尼桥实测案例。先决定地形断面与道路接口，再按[滨水景观施工手册](../../references/shoreline-planting.md)执行。

步行项目调用 `cs2_infrastructure_studio` 选择「步行路网」，按[步行设计手册](../../references/walking-networks.md)比较平面过街、天桥、多向立交与各街区的步行路线。

公园、社区体育中心及配套街道调用 `cs2_district_network` 的「公园片区」分析相邻区域，再用 `cs2_infrastructure_studio` 的「公园资产与路网」选建筑与种植组合，见[实测尺寸及布置手册](../../references/park-districts.md)。

机场及水运使用「机场水运」专题，并在「机场」或「港口」区域路网核客货分流与对外接入。资产尺寸、动线与实测见[机场港口布局手册](../../references/airports-ports-layout.md)。

BRT、普通公交与出租按[公交、出租与 BRT 快速走廊](../../references/brt-bus-taxi.md)布置。按需调用 `cs2_corridor_design` 的「BRT专用走廊」及 `cs2_district_network` 的「BRT走廊」。

用 `cs2_corridor_design` 的「轨道走廊」衔接道路与轨道线形，用「铁路」「地铁」「有轨电车」取站型、咽喉、折返及接线，按[三类轨道线网手册](../../references/rail-network-studio.md)验证。
