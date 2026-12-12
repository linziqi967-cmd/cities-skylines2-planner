# Cities: Skylines II ｜ 城市规划助手

**八个方向的车流，怎么穿过同一座立交？** 从查塔姆主枢纽上空看路网，再降到主线，看匝道如何跨过车流、接回地面。

[![查塔姆实机录屏：多层互通、主线车流与匝道](media/junction.gif)](https://raw.githubusercontent.com/linziqi967-cmd/cities-skylines2-planner/main/media/interchange.mp4)

**[▶ 查塔姆双枢纽 · 38 秒 / 1080p](https://raw.githubusercontent.com/linziqi967-cmd/cities-skylines2-planner/main/media/interchange.mp4)**　 · 　[规划面板演示](https://raw.githubusercontent.com/linziqi967-cmd/cities-skylines2-planner/main/media/walkthrough.mp4)　 · 　[安装说明](INSTALL.md)　 · 　[功能手册](plugins/cities-skylines2-planner/README.md)

| 回看位置 | 看哪里 |
| --- | --- |
| 00:05　八向主枢纽 | 先认主线，再沿外侧匝道找出口。 |
| 00:11　驶入主线 | 跟着车辆看并入位置，留意上层桥梁投下的阴影。 |
| 00:16　多层匝道 | 从桥面和落影辨认哪些车道在不同高度交叉。 |
| 00:27　五向副枢纽 | 对比两座枢纽的占地和接入方向，最后拉远看整体。 |

视频来自《都市：天际线 II》游戏实机录屏。仓库提供 Codex 规划工具、离线索引、MCP 服务端和桥接源码，未附演示城市存档。复现路网需要根据地形重新规划。

<details>
<summary>打开离线面板预览 · 查站台、选车站、看布局</summary>

![离线规划演示](media/tour.gif)

[总览大图](media/portal.jpg)

</details>

## 以规划一座地铁站为例

| 步骤 | 在离线面板里做什么 |
| --- | --- |
| 01　查站台 | 在「学习指南」搜索「站台」，查看站台与线路的连接条件。 |
| 02　选车站 | 在「资产检索」输入「地铁站」，对照候选建筑的名称和类型。 |
| 03　看布局 | 打开「规划预览」核对站点位置。历史示意图仅供参考，施工前还需连接游戏确认现场。 |

## 安装

准备 Node.js 18+、npm 和 Codex CLI。在 PowerShell 仓库根目录执行预检，确认路径和依赖后再安装。

    ./install.ps1 -CheckOnly
    ./install.ps1

安装会编译 TypeScript，并在 Codex 注册本地插件市场。请保留仓库目录。详见 [安装说明](INSTALL.md) 和 [功能手册](plugins/cities-skylines2-planner/README.md)。

## 使用边界

离线索引是历史快照。游戏通信另需兼容的 CS2MCP，安装前如已有操作日志，请设置 CS2_EXTENSION_DATA 指向原日志目录，避免重复操作。未附带 DLL、游戏文件、存档或本机运行日志。请勿直接运行需要 DLL 的桥接更新脚本。历史验收记录中未分发的文件标在 omittedLocalEvidence。部分图例依赖本机截图。

## 开发测试

    cd plugins/cities-skylines2-planner/mcp
    npm ci --ignore-scripts
    npm run build
    node ../tests.mjs

CS2MCP 相关上游许可和变更说明见 mcp、bridge-candidate 目录。
