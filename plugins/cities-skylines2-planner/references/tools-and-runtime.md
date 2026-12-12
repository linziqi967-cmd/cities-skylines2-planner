# 工具与执行环境

本插件安装在台式机的 Codex 中，捆绑已有 CS2MCP 的 TypeScript 执行层和新增离线知识工具。保持本机笔记本负责当前任务推理，经 SSH 调用台式机 Node.js 执行器；不得启动台式机上的独立 AI 代理，不调用新的模型 API，不复制认证凭据。

## 可用工具

- cs2_planner_status：插件和资料状态；不是游戏实时加载证明。
- cs2_learning_guide / cs2_learning_sources：分主题中文操作指南和来源证据。
- cs2_asset_index：23,160 条原始资产快照的分类搜索、详情和分页；来源未知不补猜。
- cs2_ui_learning_index：功能目录、静态本地化引用与 Mod UI 引用；不冒称全部为按钮。
- cs2_mod_control_index：四个已安装 Mod 的控件与设置声明；可查版本、参数范围和证据。仅查询，不执行绑定；不把注册名当通用 Mod API。
- cs2_city_plan_template / cs2_review_city_plan：规划 JSON 与离线结构检查。
- cs2_construction_examples：同一测试地图中的曲线、高程、连接与重载实例。
- 既有 cs2_* 运行工具名称与参数保留。优先先读取状态、资产和网络，再进行已授权写入。

## 游戏关闭和当前桥接边界

插件主体安装在台式机 Codex，运行工具复用已有 CS2MCP。配套执行部件 0.10.1 提供 UI 协议 2，安装状态见 data/bridge-installation.json；最后已有游戏加载证据仍为 0.9.0。新部件的前台检测、Cohtml 回调、按钮及 Mod 操作尚需运行验收。MCP 在实际 ping 未声明协议 2 时拒绝 UI 写入，不因工具列表存在便宣称支持。

离线知识和索引不依赖游戏。实时查询在游戏关闭时应返回明确连接错误，禁止伪造在线结果。地形、四个 Mod 的完整运行操作和轨道/站点施工仍列在 data/runtime-checks.json。

## 写入与请求记录

优先使用既有 cs2_tracked_build。CS2_EXTENSION_DATA 保持指向既有操作日志目录，以保留原有 operations 去重日志；切换到空日志目录会丢失防重复建设证据，因此不要这样配置。targetSave 只是审计标签，不是游戏当前存档验证器。先让用户载入测试副本，再读取城市状态并核对。

response_received 只表示桥接返回了结果；检查 built/placed、生成实体、节点和截图后才能认定成功。超时或 unknown_outcome 先用原 requestId 查询记录，再回读城市，不换新 ID 盲目重试。

## 规划与验收

先看总体图、分区、交通专项与地块任务卡，再分块施工。离线 review 不检查真实水域、碰撞、净空和运营，不能代替原生放置校验。铁路、地铁和电车还要验证场段发车、站台停靠与离站路径；有连通线不等于实际车辆通过。
