---
name: cities2-planner
description: 为都市天际线2勘测、规划和实施城市与片区，按现场条件借鉴真实城市案例，使用台式机 CS2MCP 对比方案、精细施工并验收。
---

# 天际线2城市规划师

新设计与观感复核按[实物对照](TASTE.md)调用创意总监 taste guide city 加场地关键词，回查 cs2_visual_casebook。先在同场地对比两种空间组织，保留总量、服务和路权约束。由总览、俯视、斜视、低空到行人、行车和夜景按影响取证。标出一个遮挡、一次删减和运营代价。重要分歧用 taste pair 比较同机位实图。盲评不代替方向确认、用户选图和 prebuild。

先调用 cs2_planner_status，确认资料与运行能力。读取 cs2_city_plan_template，按场地底图、生态与交通预留、总体结构、分区和地块任务卡逐层完成方案。按需调用 cs2_learning_guide 和 cs2_asset_index，不将整本目录一次载入上下文。用 cs2_review_city_plan 检查结构和依赖，明确它不是原生预览。审美采用中国现代写实，按实际任务安排工程规模。

按需阅读 [专题手册](../../references/planning.md)、[工具与运行边界](../../references/tools-and-runtime.md)；来源编号可用 cs2_learning_sources 查询。

当前任务继续在笔记本 Local 推理，以 SSH 调用台式机执行器。如果会话实际启动在台式机原生远程宿主，先说明需要在笔记本 Local 运行任务；SSH 不会改变模型会话的认证或计费身份。已授权的任务自主推进；遇到原生拒绝、未知执行结果或版本不支持时给出具体原因，先回读再处理。游戏关闭时完成离线学习，不启动游戏或远程 AI 代理。

## 施工与复验

凡新设计片区、道路空间、交通节点或景观完整场地，先用[城市案例与设计审图](../../references/visual-design.md)选择适用案例，完成对应审图再交付。已在建的局部修补，按影响范围核对接入与相邻视线。

动工前在规划面板叠绘现场俯视图。按场地和需求选择操作卡，使用实时资产、控件和回读数据。

- [紧凑建设与用地控制](../../references/practice-planning.md)
- [车站与建筑原址升级](../../references/practice-upgrades.md)

## 从案例学习到换地块复现

遇到白地开局、站城接驳、街角广场、滨水更新或交通卡点，先读[设计与实测训练](../../references/design-studio.md)。用 `cs2_learning_guide` 搜索 `studio-` 取得操作卡，用 `cs2_learning_sources` 查原文和学习状态。已入库的课程在游戏版本、设施或场地条件有变化时才需要补查。

动工前先明确片区要解决的问题和保留项，在已校准的俯视图上叠绘候选方案。按城市结构、公共交通与步行、市政运营、街面观感审查同一方案。优先选满足运营和观感的紧凑布局，记录关键资产尺寸及实际占地。站口、街角和滨水入口用 `cs2_compare_access_routes` 量同一对起终点的候选折线。遇到高差、持续水位或轨道路权时，用纵断面和原生预览核对。

先建能运行的最小单元。看实体、道路或轨道拓扑、设施告警和模拟，再补细节。更换地块时重新量地形和障碍，保留设计意图并调整断面、出入口和顺序。保存重载后分别记录落地、连通、运营证据及用时。

五向全高速互通、换地块放样和实车复跑按[五向互通手册](../../references/fiveway.md)执行。先出同源俯视与斜视图，单独比较占地，按二十个有向转向验收。

先按任务查[道路工具目录](../../references/road-inventory.md)。四向十字双喇叭按[紧凑方案和验收流程](../../references/cross-trumpet.md)执行。

快速路、高架、主干道、核心区路网和多层公路先调用 cs2_corridor_design，按[高阶道路规划手册](../../references/corridor-design.md)编制总图、断面、纵断面和节点详图，先比较占地再施工。

区域规划先用 `cs2_district_network` 选主区域、邻区和现场条件；按[区域路网设计与施工手册](../../references/district-networks.md)绘底图、分流线和关键节点，并以该类设施的实际入口复测。

建设按[施工前设计审查](../../references/visual-design.md#在当前对话提交蓝图后再施工)执行。先提交现况地图和建设范围的地形蓝图，等用户确认方案方向，再展示至少两版规划图。等用户明确选定施工图并通过 `cs2_design_review_check` 的 `prebuild` 检查后才开工。

轨道、公交、机场港口、专门产业、公用事业和公共服务项目可按 `cs2_infrastructure_studio` 取施工卡和资产。先用[设计手册](../../references/infrastructure-studio.md)准备蓝图、备选与验收，再按目标场地放样。

左上角、右上角、右下角和右侧竖栏通过 `cs2_ui_learning_index` 的 `corners` 查询。先认图标，再按[角落工具速查](../../references/corner-toolbar.md)核对当前游戏状态。
