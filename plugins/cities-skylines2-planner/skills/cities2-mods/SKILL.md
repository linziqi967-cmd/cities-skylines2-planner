---
name: cities2-mods
description: 查找和使用台式机已安装模组，覆盖四个重点模组和游戏界面角落入口。
---

# 天际线2模组与常用入口

读取 cs2_learning_guide 对应 mod。Move It 先核对选中类别与对象；Better Bulldozer 区分装饰和内部网络；Road Builder 区分模板和编辑全部实例；Traffic 在几何与断面稳定后再设连接和优先权。当前游戏桥接没有通用 Mod 调用保证；未可靠接入时使用已验证的界面路径并记录结果。

按需阅读 [专题手册](../../references/mods.md)、[工具与运行边界](../../references/tools-and-runtime.md)；来源编号可用 cs2_learning_sources 查询。

当前任务继续在笔记本 Local 推理，以 SSH 调用台式机执行器。如果会话实际启动在台式机原生远程宿主，先说明需要在笔记本 Local 运行任务；SSH 不会改变模型会话的认证或计费身份。已授权的任务自主推进；遇到原生拒绝、未知执行结果或版本不支持时给出具体原因，先回读再处理。游戏关闭时完成离线学习，不启动游戏或远程 AI 代理。

## 施工与复验

建设按[施工前设计审查](../../references/visual-design.md#在当前对话提交蓝图后再施工)执行。先提交现况地图和建设范围的地形蓝图，等用户确认方案方向，再展示至少两版规划图。等用户明确选定施工图并通过 `cs2_design_review_check` 的 `prebuild` 检查后才开工。

- [紧凑建设与用地控制](../../references/practice-planning.md)
- [四个重点 Mod 的协作顺序](../../references/practice-mods.md)
- [左侧高级建造与工具状态](../../references/practice-advanced.md)

左上角、右上角、右下角和右侧竖栏通过 `cs2_ui_learning_index` 的 `corners` 查询。先认图标，再按[角落工具速查](../../references/corner-toolbar.md)核对当前游戏状态。

查全城公交、铁路、地铁、电车，或诊断 BRT 车数、拥挤和换乘时，用 `cs2_better_transit_view` 读实时模组数据，参考[交通概览手册](../../references/better-transit-view.md)。

调整草、土、岩或涂绘地表时，用 `cs2_map_texture_replacer` 查看当前面板和基础包。按[地表材质手册](../../references/map-texture-replacer.md)记录原搭配，在相同镜头分步比较，结束后复核单项、缩放和基础包。

Move It 优先用于道路、轨道的怪弯、穿模与不顺滑接缝。用 `cs2_move_it` 核模式，按[修整手册](../../references/move-it-road-repair.md)先分辨控制柄、共用节点和上下层，调整后查完整相邻网段及撤销残差。
