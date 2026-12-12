---
name: cities2-landscape
description: 为都市天际线2设计中国现代写实滨水公共空间、街道景观、建筑组合及小范围地形改造。
---

# 天际线2地形与景观

按任务补读 terrain.md。先调查地面高程、水位和设施，再处理路基、站场平台、边坡与水岸。用步行可达、街道尺度、材料秩序和视线评价景观。装饰地面不等于功能路径，移动站台外观不等于站内连接仍有效。所有新地形操作先在小范围测试副本验证。

按需阅读 [专题手册](../../references/landscape.md)、[工具与运行边界](../../references/tools-and-runtime.md)；来源编号可用 cs2_learning_sources 查询。

当前任务继续在笔记本 Local 推理，以 SSH 调用台式机执行器。如果会话实际启动在台式机原生远程宿主，先说明需要在笔记本 Local 运行任务；SSH 不会改变模型会话的认证或计费身份。已授权的任务自主推进；遇到原生拒绝、未知执行结果或版本不支持时给出具体原因，先回读再处理。游戏关闭时完成离线学习，不启动游戏或远程 AI 代理。

## 施工与复验

设计完整公园、滨水或场馆边界时，用 `cs2_visual_casebook` 查同类案例，按[城市案例与设计审图](../../references/visual-design.md)核对入口、尺度、高差和街面。遇到可淹没岸带时补高处通路及剖面。

动工前在规划面板叠绘现场俯视图。按场地和需求选择操作卡，使用实时资产、控件和回读数据。

- [紧凑建设与用地控制](../../references/practice-planning.md)
- [桥下与站前快速景观](../../references/practice-landscape.md)
- [左侧高级建造与工具状态](../../references/practice-advanced.md)

建设按[施工前设计审查](../../references/visual-design.md#在当前对话提交蓝图后再施工)执行。先提交现况地图和建设范围的地形蓝图，等用户确认方案方向，再展示至少两版规划图。等用户明确选定施工图并通过 `cs2_design_review_check` 的 `prebuild` 检查后才开工。

自然景观或滨水道路用 `cs2_infrastructure_studio` 的「地形植被与滨水」读放样要求和帕拉蒂尼桥实测案例。先决定地形断面与道路接口，再按[滨水景观施工手册](../../references/shoreline-planting.md)执行。

需要统一公园草地、岸坡岩石和裸土的观感时，先用 `cs2_map_texture_replacer` 回读当前材质，按[地表材质手册](../../references/map-texture-replacer.md)做近景与总图对照。用真实地形数据校准蓝图。

步行项目调用 `cs2_infrastructure_studio` 选择「步行路网」，按[步行设计手册](../../references/walking-networks.md)比较平面过街、天桥、多向立交与各街区的步行路线。

公园、社区体育中心及配套街道调用 `cs2_district_network` 的「公园片区」分析相邻区域，再用 `cs2_infrastructure_studio` 的「公园资产与路网」选建筑与种植组合，见[实测尺寸及布置手册](../../references/park-districts.md)。
