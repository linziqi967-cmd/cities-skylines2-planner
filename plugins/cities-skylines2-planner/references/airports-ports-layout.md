# 机场与港口规划

画航站或港口的水空侧、客运侧与货运侧，比较用地和接入后再施工。入口、对外连接和运营分别回读。

调用 `cs2_infrastructure_studio` 选择「机场水运」。通过 `cs2_district_network` 用「机场」或「港口」与相邻街区对照，再在底图标临水泊位、高程、航空设施、陆侧入口与对外路网。

## 区域机场与航站楼前场

窄场沿航站楼长边摆贴门车道，回转放在入口外侧。沿同一前场接公交、出租候车和停车，给换乘留一条直达步行线。

先在平地预览真实资产和道路朝向。核航站入口及左右两端接口，再铺短回路，按道路侧放置公交站。Wave 附带客货登机口，需分别核对客货陆侧接入。

回读航站、停靠点与道路节点，逐项看客运门、货运门、铁路和市政提示；用路线实际验证飞机到发与上下客。

已盘点 Airport01、WaveTerminalAirport01。

## 大型国际机场与多航站楼

总平面先画陆侧进出、机场线或铁路换乘、航站楼与机坪；航站楼可比选集中前场和多个前场。航站楼轮廓以内完整保留，同一门区优先两套进出方向明确的匝道。

用预制件地块尺寸再加跑道、进近和跨越核查范围。画进出道路、接送、车库、公交与步行的五条主线。分层时分别查各端口高程，只有真实上下层接入时才铺双层匝道。

检查双向可达、队列、步行及与空侧交叉，放置后逐一回读真实登机口。出现游戏拒放时先排查地块、已有道路、高压线和临近对象，另选经过测量的完整地块。

已盘点 InternationalAirport01、NA_AuroraAirport、WaveTerminalAirport01。

## 机场货运与独立货车口

货运从航站楼侧翼或后场进入，排队容纳于场内。仓库或配送场靠货车出口，避开乘客落客和步行前场。

从面板确认货运模块和资产真实接入口。按实际货运口调整侧向短接线，接入货运干路与外部航点。

完成装卸连接后确认货运登机口与外部货运航线，记录货机到发、卡车装卸与是否回堵。

已盘点 Airport01、WaveTerminalAirport01、InternationalAirport01。

## 客运港、邮轮与城市渡船

码头入口直达滨水步道，公交站和出租候客沿前场两侧展开。邮轮集中客流与日常轮渡客流可以用不同等候点。

先测水深、港口位置和船进出方向。贴地陆侧道路接建筑入口，面向公众的岸边步道在入口之外连续。渡轮先确认有可用的两端站点和线路工具。

查路、船、步行、公交四类联通和候车空间，记录登船、下船、转乘与返航。

已盘点 Harbor01、Narrow Seaway、Medium Seaway。

## 货运港与集装箱联运

从水侧往陆侧依次排泊位、箱区、卡车短驳和外部闸口。闸口排队留港内，铁路装卸与主要货车走廊平行安排。

沿真实岸线对齐港口方向，分别在泊位附属线和门位找接点。货列要按现有资产或可用升级接入；高通量案例用港内专用转运路。

逐项验证接岸路、船铁连接及泊位路径。实际观测船靠泊、卡车出场、货列装车及闸口队尾。

已盘点 CargoHarbor01、CargoHarbor01 Warehouses、Medium Seaway、Wide Seaway。

## 工业港与厂港联动

沿生产顺序从码头到储区、厂区、成品出口。原料、成品、通勤各有清晰入口；储罐与仓库后侧留公用工程走廊，游客步行在另一岸段。

先定货种、道路和水运需求。模块港或原生港按现场资产选型，重车路接工业干路，用树带和厂区界面遮挡临城背场。

追踪码头到工厂的实际货流，查港闸排队、工人到达、水电污和服务车，装饰设施另核。

已盘点 CargoHarbor01、CargoHarbor01 Warehouses、ShippingContainer01。

## 模块港、泊位与对外航道

航道走连续深水，允许船首尾顺进顺出。码头的内置航道端点是控制点，场地允许时用顺弯接外水。模块港按主闸、堆场、岸壁和泊位逐步发育。

外部海运先查地图出口。装载了 Bridges & Ports 的存档从主闸零起布置，核可用吊机、储区、辅助闸口、联运铁路和客运模块。逐模块回读真实接口。

记录实际与对外航道连通、舰船停靠与出港。警告消失只记作本地入口和船舶路径验收。

已盘点 Narrow Seaway、Medium Seaway、Wide Seaway。

## 台式机几何与接入证据

原生 Airport01 用地 1136×376 米，InternationalAirport01 为 1360×1264 米，NA_AuroraAirport 为 1360×960 米，WaveTerminalAirport01 为 544×400 米。客运 Harbor01 为 304×88 米，CargoHarbor01 为 448×264 米。资产摆放方向与机场内置入口不同。

Palatini-Airports-Ports100 中，Wave 的四客运、两货运登机口均已回读，地图有两个对外航点。场前新增约 332 米回路、75 米货运入口和一个公交站。大型和常规机场试放被原生校验拒绝。Wave 的步行、铁路及市政提示仍待修正，航班尚未验证。

客港和货港实机落位，约 460 米与 713 米的两条接入道路分别接到原有道路。货港以独立支路进入，客港沿滨水路布公交站。259.3 米 Medium Seaway 接上两个泊位的真实节点。港口道路和船舶接入提示在短时回读中消失，仍有电力、供水和排污提示。对外航运及船只运营待验。

应用程序报告的警告坐标可帮助寻找入口。以路网几何确认真实航道端点，再贴端点吸附；警告坐标直接用于画线曾被判定重叠。

## 资料

机场、客港、货港、货运升级和外部运输线。 [官方客货运输](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/public-cargo-transportation)

从主闸起依次补港区道路、储运、泊位、航道和客运模块，DLC 资产现场核验。 [模块港与渡轮](https://www.paradoxinteractive.com/games/cities-skylines-ii/news/bridges-and-ports-dev-diary-ports)

将地面道路与铁路、机场线和公交都作为航站楼的陆侧到达方式。 [北京大兴机场](https://english.beijing.gov.cn/travellinginbeijing/transportation/airport/202005/t20200516_1899220.html)

专用箱区道路连接码头、堆场和配送中心，减少短驳穿行城市道路。 [鹿特丹 Maasvlakte](https://www.portofrotterdam.com/en/building-port/ongoing-projects/container-exchange-route-cer)

市中心客码头可接步行网络；远端大型码头留接送、巴士和出租集散空间。 [西雅图 Pier 66 与 Pier 91](https://www.portseattle.org/maritime/cruise/cruise-passenger-faqs)

围绕临港产业共享服务走廊、物流和公用工程。 [裕廊岛工业与物流](https://www.jtc.gov.sg/jurongisland/business)

飞机使用地图已有外部航点。港口还需真实通到地图边界的对外水运。 [官方地图与外部连接](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/maps-themes)

作者章节。00:45 航站回路与机场高速，04:23 国际航站楼，18:17 公交布置，30:20 停车楼。对照同一张总图核启动顺序。 [Const Builds 航站楼](https://www.youtube.com/watch?v=WoldD20Jt6s)

作者章节。05:30 起步港，24:09 石油工业，34:48 铁路，68:05 渔业，78:40 景观细节。用作从起步泊位到联运扩展的案例索引。 [City Planner Plays 港口建设](https://www.youtube.com/watch?v=mILzgQP-mDY)
