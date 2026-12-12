# Cities: Skylines II 城市规划助手

Codex 插件 · 0.8.24 · Windows

在 Codex 里检索道路、车站和设施，检查规划方案，并通过 CS2MCP 与游戏通信。仓库提供规划工具、离线索引、MCP 服务端和游戏桥接源码。

## 安装

准备 Node.js 18+、npm 和 Codex CLI。在 PowerShell 仓库根目录执行预检，确认路径和依赖后再安装。

    ./install.ps1 -CheckOnly
    ./install.ps1

安装会编译 TypeScript，并在 Codex 注册本地插件市场。请保留仓库目录。详见 [功能手册](plugins/cities-skylines2-planner/README.md)。

## 使用边界

离线索引是历史快照。游戏通信另需兼容的 CS2MCP，安装前如已有操作日志，请设置 CS2_EXTENSION_DATA 指向原日志目录，避免重复操作。未附带 DLL、游戏文件、存档或本机运行日志。请勿直接运行需要 DLL 的桥接更新脚本。历史验收记录中未分发的文件标在 omittedLocalEvidence。部分图例依赖本机截图。

## 开发测试

    cd plugins/cities-skylines2-planner/mcp
    npm ci --ignore-scripts
    npm run build
    node ../tests.mjs

CS2MCP 相关上游许可和变更说明见 mcp、bridge-candidate 目录。
