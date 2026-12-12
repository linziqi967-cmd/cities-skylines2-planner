# 本机 Mod 控件声明目录

本机程序集静态声明索引，不是已实测按钮清单。注册名不可直接当作通用 Mod API 调用。当前快捷键及当前值未知；未解析成功的属性不得猜测。

仅检查四个 Mod 的指定 UI/设置类型；不是所有类型、所有子页面或全部功能。Road Builder LaneSetup 属于高级编辑器组件检查器，不能假定普通城市建设界面可用。

使用 `cs2_mod_control_index` 按 Mod、设置项、快捷键或注册名检索。所有条目保留版本、DLL 校验值及声明位置；只提供查询，不触发 Mod。

已解析 27 条程序集默认键位，参见 `compiledDefaultBinding`；`currentBinding` 未读取，保持 null。游戏设置的构造参数顺序已核对为 defaultKey、actionName、alt、ctrl、shift。相同键在不同工具中可能执行不同动作，不能脱离当前工具解释。
