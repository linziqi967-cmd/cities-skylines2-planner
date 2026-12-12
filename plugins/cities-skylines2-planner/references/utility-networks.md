# 电力、净水与污水网络

先读供需和服务警告，再画发电和取水、输送与排污、用户接入与升级用地。开工前用现况底图比较侧放与后放，按实测资产高程和运行数据验收。

用 `cs2_infrastructure_studio` 选择「电力水务」。用 `cs2_city_services` 查全市容量和实际兑现，再用 `cs2_site_service_check` 对照目标街区。

## 小城电源与调峰

风机先看风力预览，低压近负荷布置；光伏用相似朝向的板阵，夜间依赖其他电源或储能。小燃煤靠有货运能力的服务路，隔开敏感区。

离路风机把低压电缆接到真实电力口。为应急电池保留检修侧，先核充电来源和放电瓶颈。

记录同一需求下的日间、夜间产出、缺电和蓄电变化。现行官方说明小燃煤无可购升级。

已盘点资产包括 WindTurbine01、WindTurbine02、WindTurbine03、SmallCoalPowerPlant01、SolarPowerStation01、EmergencyBatteryStation01。

## 大型发电系统

燃煤和燃气沿工业服务街留运输及存储；地热与饮用地下水源分开；水坝先建库区高差、泄水和回水方案；核电保留独立工业进场及高压出线。

比较现有电量、燃料、用地和负荷，按场地约束选厂。临河设施先采样水深、流向和上游回水范围。门区沿同一建筑控制线排列，重设备朝走廊。

按电源类型检查燃料配送、风光波动、实际坝流或地下水影响，同时查厂站输出与负荷兑现。

已盘点资产包括 CoalPowerPlant01、GasPowerPlant01、GeothermalPowerPlant01、HydroelectricPowerPlant01、NuclearPowerPlant01、SolarPowerStation01。

## 变电站与双电压配电

从电源或边界高压线接变电站高压口，再由低压端接街道负荷。重载产业和住宅负荷可用不同出线。

沿现有服务街设变电站，进场留设备运输空间。站的道路入口、站内电压转换、实线连接分别核对，避免把视觉贴合当成端口接通。

对照电力信息视图观察瓶颈和片区缺电；若总产出已经高于需求但仍有缺口，优先排查低压孤岛、启用状态和转换瓶颈。

已盘点资产包括 TransformerStation01、TransformerStation02、Low-voltage Ground Cable、Low-voltage Line、High-voltage Line、High-voltage Ground Cable。

## 高压架空线与地下电缆

架空主廊随工业边界、铁路或开敞地排布，塔位远离公园中轴与滨水视廊。进密集街区前在侧街变电站附近转换；市内优先利用道路内置低压网。

架空段控制转折、杆塔位置和上下跨。地下按资产允许的高程、地下节点与既有隧道画分层剖面。本机高低压地下电缆的资产范围均为 −50 至 −10 米，样段采用 −12 米。

分别读电压、实高、两端节点和现场负荷。挪塔后查跨越，入地后查转换端口；架空段因邻近物体冲突改线时保留防碰撞检查。

已盘点资产包括 High-voltage Line、High-voltage Line (long)、High-voltage Ground Cable、Low-voltage Line、Low-voltage Ground Cable。

## 电厂与厂站附属建筑

按瓶颈选储料、发电、并网或蓄电升级。在同一底图叠画主楼、厂门、附属建筑和各自接入。较高设备放后侧，沿街保持前退界和视线。

点建筑实体打开详情，读取当前升级数、费用和放置形态。固定附属件先等吸附预览，允许独立摆放的才比较侧放与后放，必须接街的给它留沿街面。

一次提交一项，再从主楼详情回读名称、总数与运行数值。补充检查原有进出、车辆转弯和维护通道。

已盘点资产包括 CoalPowerPlant01 Coal Storage Yard、GasPowerPlant01 Fuel Storage Extension、GeothermalPowerPlant01 Additional Transformer Station、SolarPowerStation01 Additional Transformer Station、SolarPowerStation01 Backup Battery、EmergencyBatteryStation01 Diesel Generator。

## 地表水地下水与备用水源

沿流向选择地表取水口，优先在排口上游且不在回流影响区。地下取水看储量、回补和地面污染。水塔作为小规模或备用，海岸淡化按资产要求预留用电与场地。

岸边泵房先用岸线预览核对水位变化和取水方向；主设备靠服务路，公众滨水步道从安全的侧面通过。

查水源污染、实际取水、流向与末端缺水。调高抽水量后看地下储量是否持续下降。

已盘点资产包括 WaterTower01、WaterPumpingStation01、GroundwaterPumpingStation01、DesalinationPlant01。

## 污水处理回用与排放

优先用内陆处理厂回用，设施临服务街供维护及垃圾运输。确需排口时选能远离饮用取水的流向与位置，保护水岸视线。

污水口只接污水；处理厂分别接进污和清水回用。检查供电、工人和固废运出，关注运行效率。

读污水产量、处理容量、净化率、清水回供及末端倒流；低用量与高处理能力时先审查接入和污染。

已盘点资产包括 WastewaterTreatmentPlant01、SewageOutlet01、SewageOutlet01 Extra Settling Tank。

## 供水管污水管与合用管

一般街道内优先用内置管网，跨绿地或连接离路设施才补独立主线。双需求同走廊优先合用管，单一厂站端口接对应单管；重点保留桥下、隧道和换管节点的剖面。

用地下视图对齐真实接口，叠图显示分别接通。容量缺口先看取水和处理设施。管径外观与大管资产标签须由当前玩法和资产说明决定。

供水、排污分别核对端点和片区提示；坐标重合和管段可见只证明几何。空闲样段可验证两种管层、落地和标高。

已盘点资产包括 Small Water Pipe、Large Water Pipe、Small Sewage Pipe、Large Sewage Pipe、Combined Small Pipe、Combined Large Pipe。

## 水务升级与侧后场布置

先区分净化质量、处理规模和取水影响。主厂沿街，新增罐体放侧后场，统一设备边线与维护侧。

从详情面板比较高级过滤和额外处理单元。检查预览中绿色主楼、附属构筑物边界、道路与检修入口，采纳可吸附且不压通道的一侧。

样段中污水厂高级过滤已装入，面板升级数从 0 到 1、净化率从 50% 到 60%。另在水务统计读处理容量及出水，观察下游变化。

已盘点资产包括 WastewaterTreatmentPlant01 Advanced Filtering System、WastewaterTreatmentPlant01 Extra Processing Unit、SewageOutlet01 Extra Settling Tank。

## 帕拉蒂尼桥现场验证

独立存档 Palatini-Utilities-Lab098。污水处理厂通过建筑详情的升级栏安装高级过滤系统。附属模块在主厂背侧，主入口朝向原有街道。面板净化率由 50% 升至 60%。

变电站和风机已经实体回读。六种管线均通过路网回读：架空高压、地下高压、地下低压、合用管、供水单管和污水单管。桥接返回两端为自由节点，现场服务流量仍需端口联通核验。

短时模拟中全市发电、需求与实际获供分别从 60000 / 64785 / 60000 变为 180000 / 64788 / 62302。该时段有多个状态变化，结果用于诊断分配缺口。仍缺 2486 kW，不据此推断单台风机产出或新线承载。

管线自由端先切地下视图逐个接原生端口，必要时重画短引线。开模拟后查指定末端建筑，并在保存重载后复核。

## 学习来源

按电压与端口接线，查看输电瓶颈及地下水污染和回补。 [官方电力与水务机制](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/electricity-water)

从建筑详情检查附属建筑，按升级类型确定道路或其他接入需求。 [官方建筑升级说明](https://www.paradoxinteractive.com/games/cities-skylines-ii/news/dev-diary-economy-part-two)
