# 四个重点 Mod 的协作顺序

1. Road Builder 新建独立断面，检查是否共用模板；短段试铺后再替换。
2. Move It 过滤目标类、少量移动、回读位置；Better Bulldozer 只点选核实过的装饰或子对象，核对重置行为。
3. 最后用 Traffic 设置转向和优先权；断面变化后再查车道。

验收：记录更改前后对象范围、撤销或恢复结果和实际车流。


Move It 实测单株移动约 6 m 并撤销，三株坐标恢复。Traffic 已切换车道连线与优先权工具。Road Builder 已打开选路工具及道路管理页。Better Bulldozer 已查看推土机筛选，子对象删除恢复待测。

以 Road Builder 克隆基础断面，修改限速后读取新 GetRoadId。相同预制件可用于不同地块，两处接入原有道路。Move It 按实体位置验证微调。Better Bulldozer 按对象类别限定清理，Traffic 在支路入口设置让行并检查编辑结果。

道路或轨道出现怪弯、穿模和接缝不顺时，按 [Move It 道路与轨道修整](move-it-road-repair.md) 选择路段控制柄或共用节点。撤销后检查相邻段与车道，必要时恢复备份。
