---
name: cities2-transit
description: 规划和建设都市天际线2铁路、地铁、电车的轨道、车站、车辆段、道岔与换乘，核对高程和车辆可达性。
---

# 天际线2轨道与换乘

优先读 rail.md，再按任务读 metro.md、tram.md 和 transit.md。用资产真实网络类型、方向与高程核对连接。先落实车场/车辆段和站点，完成网络后建线。验收包括实际发车、进站、停靠、离站与必要的返回路径，不能只看线路图。把未知坡度、曲线和站内布局保留为待验证。

按需阅读 [专题手册](../../references/rail.md)、[工具与运行边界](../../references/tools-and-runtime.md)；来源编号可用 cs2_learning_sources 查询。

当前任务继续在笔记本 Local 推理，以 SSH 调用台式机执行器。如果会话实际启动在台式机原生远程宿主，先说明需要在笔记本 Local 运行任务；SSH 不会改变模型会话的认证或计费身份。已授权的任务自主推进；遇到原生拒绝、未知执行结果或版本不支持时给出具体原因，先回读再处理。游戏关闭时完成离线学习，不启动游戏或远程 AI 代理。

## 施工与复验

设计新站城一体片区或大型场馆换乘，用 `cs2_visual_casebook` 查 station 或 sports 案例。按[城市案例与设计审图](../../references/visual-design.md)比较正常和高峰布局，分别量换乘、疏散和运营出入口。

动工前在规划面板叠绘现场俯视图。按场地和需求选择操作卡，使用实时资产、控件和回读数据。

- [紧凑建设与用地控制](../../references/practice-planning.md)
- [铁路咽喉与多方式换乘](../../references/practice-transit.md)
- [车站与建筑原址升级](../../references/practice-upgrades.md)

建设按[施工前设计审查](../../references/visual-design.md#在当前对话提交蓝图后再施工)执行。先提交现况地图和建设范围的地形蓝图，等用户确认方案方向，再展示至少两版规划图。等用户明确选定施工图并通过 `cs2_design_review_check` 的 `prebuild` 检查后才开工。

轨道、公交、机场港口、专门产业、公用事业和公共服务项目可按 `cs2_infrastructure_studio` 取施工卡和资产。先用[设计手册](../../references/infrastructure-studio.md)准备蓝图、备选与验收，再按目标场地放样。

步行项目调用 `cs2_infrastructure_studio` 选择「步行路网」，按[步行设计手册](../../references/walking-networks.md)比较平面过街、天桥、多向立交与各街区的步行路线。

机场及水运使用「机场水运」专题，并在「机场」或「港口」区域路网核客货分流与对外接入。资产尺寸、动线与实测见[机场港口布局手册](../../references/airports-ports-layout.md)。

BRT、普通公交与出租按[公交、出租与 BRT 快速走廊](../../references/brt-bus-taxi.md)布置。按需调用 `cs2_corridor_design` 的「BRT专用走廊」及 `cs2_district_network` 的「BRT走廊」。

查全城公交、铁路、地铁、电车，或诊断 BRT 车数、拥挤和换乘时，用 `cs2_better_transit_view` 读实时模组数据，参考[交通概览手册](../../references/better-transit-view.md)。

用 `cs2_corridor_design` 的「轨道走廊」衔接道路与轨道线形，用「铁路」「地铁」「有轨电车」取站型、咽喉、折返及接线，按[三类轨道线网手册](../../references/rail-network-studio.md)验证。

铁路对外线先分别核对双向路径和车场派车。实车验收跟踪同一编组的实际到站、停站和离站。遇到回程消失先复核同站相邻股道。用车厢乘客实体确认上下车与换乘，用实际构造断面量轨面到梁底。查询本轮结果用「铁路」「地铁」「有轨电车」各自的 `verifiedExample.operationVerification`。

修顺轨道怪弯和交越穿模时，按[Move It 修整手册](../../references/move-it-road-repair.md)分层选择控制柄。回读轨道端点、相邻段和道岔，再测进路及净空。


紧凑铁路立交按[共廊与原生曲线复测](../../references/compact-rail-interchanges.md)执行；全坡段外廓、局部坡度、原生车道图和运营分别验收。
