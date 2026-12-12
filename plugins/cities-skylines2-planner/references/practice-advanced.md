# 左侧高级建造与工具状态

1. 选择资产后调用 cs2_live_tool_options 按图标或标签找控件，确认当前工具、预制件和选中状态。
2. 直线、曲线、平行、高程、吸附随目标几何选择；修桥查上跨净空，交叉口先查转向；使用原生预览。
3. 地形先取目标高程，收窄笔刷，分次找平或平滑。树木与植被先检查密度、范围及目标树种。
4. 使用本次快照的 token 和 id 调用 cs2_ui_action；重新观察选中值、预览及实际结果，离开工具前恢复临时设置。

验收：按钮切换须复查选中态；施工须回读实体。发生超时先读操作回执。


公路面板实测可检索 Parallel、ExistingGeometry、CellLength、StraightDirection、ObjectSide、GuideLines、ZoneGrid、ContourLines。精确落点优先查 ExistingGeometry，布置贴路建筑查 ZoneGrid，沿坡线查 ContourLines。图标可能同时出现在工具栏和面板中，核对工具类型、图标组和选中样式。

本机地形 Level、Soften 分别打开 TerrainToolSystem，Vegetation 打开 ObjectToolSystem。道路 ExistingGeometry 已实测取消、恢复选中。植被选择 BirchTree01，以 Point 在开阔地布置三株，按世界位置回读间距约 16 米。

切换地块后重新获取快照。道路检查 Straight 和 ExistingGeometry，地形从 Terraforming 进入 Level、Soften，植被从 Vegetation 进入单株放置。复查当前预制件、选中态和落地实体。
