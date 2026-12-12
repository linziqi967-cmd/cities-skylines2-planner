# 道路规划工具速查

2026-11-18 台式机盘点。程序集版本来自当前游戏进程。载入只证明代码在进程内；面板可见性、模板表现和车辆行为分别验收。按具体资产检索可使用 cs2_asset_index，查询重点 Mod 按钮使用 cs2_mod_control_index。

## 原生

| 工具 | 适用任务 | 依据 |
|---|---|---|
| 直线、简单曲线、复杂曲线、连续曲线 | 主线定轴、单弯、复合线形和连续布路。匝道先定入口与出口切向，再调中段控制点。 | 官方道路工具说明及本机道路手册 · [说明](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/road-tools) |
| 平行模式 Parallel | 同步画等间距道路，适合分离式高速；落地后分别查两幅行车方向。 | 官方道路工具说明及本机道路手册 · [说明](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/road-tools) |
| 网格模式 Grid | 一次铺设成组街坊，先固定骨干路和街坊进深。 | 官方道路工具说明及本机道路手册 · [说明](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/road-tools) |
| 替换与升级 | 改已有路段的断面，或给适用道路添加中央分隔、行道树、草带、照明及公共交通设施。 | 官方道路工具说明及本机道路手册 · [说明](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/road-tools) |
| 高程、桥梁、隧道 | 沿纵断面调整地面、高架和地下段，桥位另查桥墩、梁底和坡脚。 | 官方道路工具说明及本机道路手册 · [说明](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/road-tools) |
| 预制交叉口、环岛 | 选择互通资产或在平交节点放置环岛，检查各入口方向、占地及排队长度。 | 官方道路工具说明及本机道路手册 · [说明](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/road-tools) |
| 道路服务与管制 | 按节点设置红绿灯、停车标志、人行横道或转向限制，按路段检查可用升级。 | 官方道路工具说明及本机道路手册 · [说明](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/road-tools) |
| 道路等级与对外联系 | 用高速承接过境流，干路分配流量，支路服务沿街地块；在城市边界核对对外道路连接。 | 官方道路工具说明及本机道路手册 · [说明](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/road-tools) |
| 公交、慢行和路侧空间 | 组合公交专用道、电车轨道、步行通道与站点，复核换乘和过街动线。 | 官方道路工具说明及本机道路手册 · [说明](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/road-tools) |
| 吸附与辅助线 | 按意图选择既有几何、直线方向、单元长度、对象边缘、辅助线、分区网格或等高线。 | 本机面板记录，ExistingGeometry 切换已回读 |
| 交通量、流畅度、停车与路线视图 | 用交通量和流畅度定位瓶颈，用停车使用情况查路侧需求，选中车辆、道路或建筑查看交通路线。 | 官方功能说明 · [说明](https://www.paradoxinteractive.com/games/cities-skylines-ii/news/detailers-patch-2) |

## Mod 或资产

| 工具 | 适用任务 | 依据 |
|---|---|---|
| RoadBuilder | 定制道路横断面、车道及排列，先确定断面再编辑路口。 | 本次会话已载入程序集 0.8.0.0 · [说明](https://mods.paradoxplaza.com/mods/87190/Windows) |
| StreetBuilder | 按建筑目录组织沿街建筑和转角资产，处理街道两侧界面。 | 本次会话已载入程序集 1.0.3.0 · [说明](https://mods.paradoxplaza.com/mods/163841/Windows) |
| InterchangeBuilder | 立交布置工具，读取可用单向路和车道宽度；具体模板与地形适配须在面板复核。 | 本次会话已载入程序集 1.0.0.0 · [说明](https://mods.paradoxplaza.com/mods/167425/Windows) |
| BridgeBuilder | 组合桥梁构件，日志另有轨道几何接缝修复路径。 | 本次会话已载入程序集 26.11.18.0 |
| BridgeEngineer | 处理桥跨、支承、桥墩及桥梁外观，检查既有桥段保留设置。 | 本次会话已载入程序集 2.0.9.0 · [说明](https://mods.paradoxplaza.com/mods/164700/Windows) |
| Traffic | 编辑路口的逐车道连接和优先权。Road Builder 改动对应道路后应复查连接和优先权。 | 本次会话已载入程序集 0.2.13.0 · [说明](https://mods.paradoxplaza.com/mods/80095/Windows) |
| MoveIt | 筛选节点或对象后移动、旋转、调高，适合局部顺线。 | 本次会话已载入程序集 0.5.16.0 · [说明](https://mods.paradoxplaza.com/mods/74324/Windows) |
| Anarchy | 按需放宽放置限制，处理相邻构件冲突；放置后单独查净空和通路。 | 本次会话已载入程序集 1.8.0.0 · [说明](https://mods.paradoxplaza.com/mods/74604/Windows) |
| BetterBulldozer | 限定目标类别或选取子对象，精拆路边部件。 | 本次会话已载入程序集 1.3.19.0 · [说明](https://mods.paradoxplaza.com/mods/75250/Windows) |
| FindIt | 按名称和类别查道路、桥梁及路边资产。 | 本次会话已载入程序集 2.0.0.0 · [说明](https://mods.paradoxplaza.com/mods/77240/Windows) |
| LineTool | 沿线、曲线或规则间距排列树木与道具。 | 本次会话已载入程序集 1.2.3.0 · [说明](https://mods.paradoxplaza.com/mods/75816/Windows) |
| MapOverlay | 叠加底图辅助对齐走廊、桥位和街区边界。 | 本次会话已载入程序集 1.0.0.0 · [说明](https://mods.paradoxplaza.com/mods/166606/Windows) |
| Placemaker | 组织公园与停车场用地，处理路侧剩余地块。 | 本次会话已载入程序集 1.5.0.0 · [说明](https://mods.paradoxplaza.com/mods/163638/Windows) |
| Unsquare | 调整建筑轮廓与街道的贴合，用于斜交街角。 | 本次会话已载入程序集 1.1.0.0 · [说明](https://mods.paradoxplaza.com/mods/165185/Windows) |
| TollPlaza | 收费广场相关设施，收费行为及车辆选择仍需实测。 | 本次会话已载入程序集 0.1.0.0 · [说明](https://mods.paradoxplaza.com/mods/164944/Windows) |
| GTZRoadAccess | 调整特定建筑资产的道路接入标志，本机日志有高铁站实例。 | 本次会话已载入程序集 1.0.0.0 · [说明](https://mods.paradoxplaza.com/mods/146876/Windows) |
| OneWayInvisiblePedestrianPath | 单向隐形步行路径，用于从街道补行人接驳。 | 本次会话已载入程序集 1.0.0.0 · [说明](https://mods.paradoxplaza.com/mods/145688/Windows) |
| MultiStoreyParkingAssetPack | 立体停车建筑资产，规划车辆出入口和步行出口。 | 本次会话已载入程序集 1.0.0.0 · [说明](https://mods.paradoxplaza.com/mods/114138/Windows) |
| extrabridges_AssetPack | 增加桥梁资产选择，具体可用跨径按预制件查询。 | 本次会话已载入程序集 1.0.0.0 · [说明](https://mods.paradoxplaza.com/mods/115063/Windows) |
| BetterTransitView | 辅助查看公共交通网络，配合路侧站点、公交走廊检查。 | 本次会话已载入程序集 1.5.2.0 · [说明](https://mods.paradoxplaza.com/mods/139595/Windows) |
| FreeRangeCamera | 扩大镜头自由度，检查互通俯视与桥下视角。 | 本次会话已载入程序集 1.0.0.3 · [说明](https://mods.paradoxplaza.com/mods/75749/Windows) |
| FirstPersonCameraContinued | 从近地或车辆视角检查驾驶视线和匝道转折。 | 本次会话已载入程序集 1.7.0.0 · [说明](https://mods.paradoxplaza.com/mods/79237/Windows) |
| CityWeaverMCP | 独立的只读城市查询桥，可辅助规划数据采集。 | 本次会话已载入程序集 1.37.5.0 · [说明](https://mods.paradoxplaza.com/mods/159998/Windows) |
| FiveTwentyNineTiles | 地块范围管理，规划长距离走廊时先核对可建用地。 | 本次会话已载入程序集 1.3.2.0 · [说明](https://mods.paradoxplaza.com/mods/74328/Windows) |
| CrosswalkWidth | 调整人行横道宽度，既往日志记录了过街车道预制件处理。 | 仅找到既往运行日志，本次程序集未检出 |
| ParkingLotTool | 停车场布置，入口回堵和步行接入需要现场检查。 | 仅找到既往运行日志，本次程序集未检出 |
| StairBuilder | 布置台阶，适用于步行高差衔接，连通性须独立检查。 | 仅找到既往运行日志，本次程序集未检出 |

## MCP

| 工具 | 适用任务 | 依据 |
|---|---|---|
| cs2_terrain | 测地形高程，确定纵断面和桥头坡脚。 | 已实测 |
| cs2_external_connections | 检查边界连接类型与方向。 | 部分实测 |
| cs2_road_design_brief | 建立道路设计任务书。 | 已实测 |
| cs2_visual_casebook | 按街道、互通等主题找设计案例。 | 可检索 |
| cs2_fiveway_site_plan | 五口地形方案俯视和斜视图。 | 地形概念图 |
| cs2_fiveway_geometry_check | 五口方案曲率、纵坡、分合流及交越审查。 | 几何审查 |
| cs2_asset_index | 按名称筛道路与桥梁资产。 | 已实测 |
| cs2_prefab_info | 回读选定资产信息。 | 已实测 |
| cs2_left_road_card_guide | 查看道路左侧工具卡说明。 | 未验证 |
| cs2_live_tool_options | 查看当前面板实际可见选项。 | 部分实测 |
| cs2_mod_control_index | 查询重点 Mod 控件、快捷键与设置声明。 | 已实测 |
| cs2_build_road | 建道路段。 | 未验证 |
| cs2_replace_road | 替换既有路段。 | 未验证 |
| cs2_connect_road | 接合路网。 | 未验证 |
| cs2_upgrade_road | 设置道路升级。 | 未验证 |
| cs2_set_junction_control | 设置节点管制。 | 未验证 |
| cs2_road_graph | 回读路网节点和边以核验方向。 | 已实测 |
| cs2_traffic | 读取交通状态。 | 未验证 |
| cs2_vehicles | 查询车辆以辅助实际运行观察。 | 未验证 |
| cs2_compare_access_routes | 比较路径可达性。 | 离线路径量测 |
| cs2_site_service_check | 检查地块服务及配套提示。 | 实机读回 |
| cs2_review_road_design | 审查道路设计方案。 | 已实测 |
| cs2_ui_action | 按当前快照操作可见按钮。 | 未验证 |
