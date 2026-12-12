# Map Texture Replacer 地表材质

在游戏左上角点绿蓝叠方块，确认面板为 **地图纹理替换**（Map Texture Replacer）。如果在设置里选了 Universal Mod Menu，则从该菜单进入。用 `cs2_map_texture_replacer` 查看面板是否打开、当前可见的基础贴图包（Base Pack）、选中的分页、本机验证记录和实时绑定类型。操作前以实际面板为准。

## 简体中文

`scripts/map-texture-zh.py` 为 Paradox Mods 下载的 3.0.1.0 版本（`76050_16`）提供主面板汉化与设置页词条。它保留第三方贴图包的原名，首次应用时备份原始界面文件。台式机已实机确认主面板显示中文，并保持原贴图包和原参数。

在台式机用 Python 运行脚本并传入 `apply` 安装，传入 `restore` 还原。补丁按原文件指纹校验版本。Paradox Mods 更新或校验文件时可能覆盖汉化，先核对版本再重新应用。设置页词条由 I18NEverywhere 加载。应用或还原后可在下次启动游戏时加载界面，避免在桥接运行时仅刷新界面导致读取超时。

## 选包、单项替换和缩放

| 分页 | 用途 |
| --- | --- |
| Base Pack | 选择整套地表材质。先记录原包、单项和缩放值。换包会重设当前贴图覆盖和部分缩放基线，整套选择放在单项修改之前。 |
| Grass、Dirt、Rock | 分别改草、土、岩。Diffuse 控制表面颜色和纹理图案，Normal 影响光照下的表面细节。优先用同一材质的配对图。单一材质可从已安装包选对应槽位，或用 **Load Image...** 选实际 PNG/JPG。 |
| Painted | 按 Extra 插槽检查颜色、法线和材质混合。先找到地图已涂绘的对应区域，再判断改动效果。 |
| Common | 观察共享的三向投影、混合和模糊距离。只有图案拉伸、过渡或远景模糊确实有问题时才调整。 |

远、中、近 Tiling 控制各观看距离的重复尺度。沿同一镜头路线从街面到斜俯视，再到总图，找近处重复接缝、中距离跳变和远处条带。先只改一项，再核对 Blend Start/End 的衔接。Rock 在临水陡坡重点看掠射光下的拉伸与重复，植被密集区看草地色调和树冠是否协调，工业裸地看泥土与硬化路面的反差。

整包候选先用低饱和与相近明度做对照，保留城市地标、岸线和路网的辨识度。对比用同一镜头、高度、时刻和天气，记录原包、替代包、受影响的全图范围和恢复方式。以实测标高、水深及路网绘制施工地形蓝图，材质观感单独评审。

## 恢复与兼容

单个槽位的 **Reset** 会恢复当前地图原生的该槽位。要恢复某个基础包原来提供的那一项，重新从单项下拉选择原包。组末 Reset 恢复该组的渲染参数基线。还原整套搭配先匹配原 Base Pack，再恢复原单项与自定参数。原来就是原版时选 **Default**。

3.0 系列可使用游戏编辑器导出的地形渲染设置资产，已识别的老式 ZIP 或文件夹包仍可作素材来源。老式压缩包的 PNG 名称需与槽匹配，例如草的 `Grass_BaseColor.png` 与 `Grass_Normal.png`。旧版按镜头高度配置 Far Tiling 断点的做法在 3.0 已停用。找不到包时先查面板的本地/下载包显示选项和实际文件，再查 Mod 日志。修改可能写入全局 Mod 配置，退出和跨存档前核对原方案及磁盘配置。

## 本机复测

帕拉蒂尼桥暂停时用实际界面在 **Volchoria Map Theme 2K → Default → Volchoria Map Theme 2K** 间切换。同一镜头截图显示草地颜色和岩土纹理确有变化，复原后界面与原配置一致。Grass、Dirt、Rock、Painted、Common 五页已实际打开检查。用既有 UI 工具前先读绑定类型。本机 CS2MCP 0.10.1 将多个泛型触发器列为 `Unknown`，直接派发 `open_image` 和 `change_float_field` 被拒绝，操作走原生面板。

单项试验从 Windows 文件选择器加载本地 PNG 到 Grass Diffuse，地表颜色实际改变而 Grass Normal 保持原包。随后点击该槽的 Reset 回到 Default，再单独重选 Volchoria 恢复。Grass 的三个缩放读数回到 40、200、1000。ZIP 已进入选择器，试验包未成为激活包。单独缩放的渲染差异、ZIP 渲染生效和跨存档重载仍待实测。

完整操作结果见 [实机记录](../data/evidence/map-texture-replacer.json)。作者旧版视频可帮助辨认基本入口，3.0 控件和兼容性以当前面板与作者文档为准。

- [作者说明](https://github.com/Cgameworld/MapTextureReplacer)
- [原生编辑器地形渲染预设](https://github.com/Cgameworld/MapTextureReplacer/wiki/Publishing-Map-Texture-Packs-to-PDXMods)
- [旧式贴图包格式](https://github.com/Cgameworld/MapTextureReplacer/wiki/Legacy-Texture-Pack-Format)
- [远距缩放断点的版本说明](https://github.com/Cgameworld/MapTextureReplacer/wiki/Far-Tiling-Breakpoints)
