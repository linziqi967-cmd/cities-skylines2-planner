# 天际线 2 城市规划师 0.8.23

分区路网使用 `cs2_district_network`；[施工手册](references/district-networks.md)可按案例查找施工顺序和验收路径。

通过笔记本 Local → SSH → 台式机 MCP 工作。九项技能提供总规、道路、交通、区域、电力、水务、景观、Mod 与学习。规划面板支持截图校准、地块和管线图层、走廊高程剖面及 SVG 导出。按 cs2_learning_guide 的专题查询操作，cs2_live_tool_options 返回当前界面的控件。

紧凑建设规则见 references/practice-planning.md，验收范围见 data/acceptance-plan.json。

施工前按[分阶段设计审查](references/visual-design.md#在当前对话提交蓝图后再施工)提交现况地图、建设范围的地形蓝图、方向确认和多版设计规划图。用户选定具体一版后，用 `cs2_design_review_check` 的 `prebuild` 检查开工条件。

用 `cs2_map_texture_replacer` 查看地图材质面板和当前基础包，按[地表材质手册](references/map-texture-replacer.md)比较草、土、岩和规划片区的近远观感。

用 `cs2_move_it` 查 Move It 当前模式和实测案例。道路与轨道的怪弯、穿模及接缝修整见[现场手册](references/move-it-road-repair.md)。

公共交通视图、高速收费站、街区建造器、桥梁工程师及 CS2 性能监测套件的简体中文补丁见[游戏界面角落入口](references/corner-toolbar.md#简体中文补丁)。

# 天际线2城市规划师

此包是安装在台式机 **Codex** 中的专用插件，包含 6 个技能入口、可检索的中文资料、规划页面与 CS2MCP 工具。它不是本轮新装的游戏 Mod。

打开 `portal/index.html` 查看总览、专题、界面目录、资产检索、规划 JSON 与实测实例。规划页可载入分区示意方案，展示总图、轨道、站点、分区和地块依赖；它是虚构教学示意，不是当前存档的施工方案。Codex 可调用 `cs2_planner_status` 查看实际包含的内容和限制，或通过“天际线2城市规划师”插件开始任务。

离线资料可在游戏关闭时使用。实时游戏工具需要原有 CS2MCP 桥接和已加载城市。所有写入继续使用测试副本及原有操作日志。查看 `references/tools-and-runtime.md` 和 `data/runtime-checks.json` 了解剩余验收。

来源、视频学习程度和版本限制详见 `data/sources.json`；不把搜索到视频当作看完视频，也不把静态 UI 字符串当作已实测按钮。

安装与恢复记录保存在本地。


0.8.24：新增紧凑铁路立交施工卡、原生曲线只读审计与异常回归样本；采用真实车道图验收，运营状态单独保留。详见 references/compact-rail-interchanges.md。
