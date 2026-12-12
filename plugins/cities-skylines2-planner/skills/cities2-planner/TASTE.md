# 创作对照与回访

普通创作从目标受众和使用场景出发，先查一个相关案例。说明第一眼应看到什么、最后记住什么、不能损失什么。看真实画面后找出一处最大干扰，试着删掉、减弱或错开它。同条件复看。保留有意的复杂、噪点、留白和停顿。没有改善就保留原版。小改动复用当前收据，无须建新一轮评审。

在项目主机用 PowerShell 定位现有入口。下文 $P 是项目绝对路径，所有评审文件留在该项目。没有安装命令时在创意总监根目录用 py -3.12 -X utf8 scripts/entry.py 替代命令前缀。其他插件单独使用时可直接沿本页完成观察，不得虚构工具已运行。

    $D = "$env:LOCALAPPDATA\MultiAICreativeDirector\bin\creative-director.cmd"
    & $D taste guide city "滨水"
    & $D taste guide film "声音桥"
    & $D taste guide general "留白"
    & $D taste history --project $P film

检索支持空格分词，先按问题查，零结果时缩短查询。城市卡按编号回查 cs2_visual_casebook。影视依据在 AI Film Studio 的 video-aesthetic-direction/references/review-card.md、xiaoyuzi-davinci-templates/references 下的 editorial-principles.md 和 background-blend.md，以及 docs/lvjing-production-lessons-20260916.md。区分旧项目观察与本次设计假设。只为缺失的判断补新参考，保留来源、时间码、可用范围。借鉴关系与取舍，不能把某张参考的参数当通用配方。

## 研究与复验

用 taste guide general G01（构图、颜色、观看顺序 G01–G08）、taste guide city C01（城市 C01–C08）、taste guide film F07（影视 F01–F08）精确查题。每次先取一例，按来源查看观察、适用条件、单项实验、失败边界和复验。优先真实场地或素材，保留可回退原版。研究卡带来源网址和复核日期。资料观察、合成校准、用户选择、真实运行分开记录。迁移到新项目先复验原理，禁止直接继承历史验收。

测量已授权的同机位静帧时用 taste inspect --project $P region.json。示例 {"files":["before.png","after.png"],"focus":[0.3,0.2,0.7,0.8],"protect":[0,0.85,1,1]}。左上为原点，选区依次为左、上、右、下，取值 0 到 1。可省略第二张和保护区。固定曝光、尺寸、显示转换和取帧条件，原图复核背景最亮、纹理最密的九宫格位置和保护区变化。压缩噪声、纹理或字幕都能抬高边缘值。保留原图哈希，不能从统计数据推断美感。

## 实际比较

只有重要分歧或有两个以上实物版本时才建对照。先冻结原版和材料，沿用 workflow capture 或原生产收据。选 2 至 4 个同视角、同容器、同尺寸版本，按需每个关键机位各一组。原版排在 files 第一位，文件相对项目根。视频另核对时间范围、正常速度、色彩管理和监听条件。不要把版号、作者和设计理由写进对外简报。先确认内容与元数据不暴露身份。工具只隐藏文件名与排列，保留原始媒体。仅在项目内评审，无自动发送、上传或收费。

    {"author":"实施者ID","goal":"首看辨认站口","conditions":"同一机位，晴天正午，固定曝光","protect":"无障碍路径和导向标识","files":["before.png","option.png"]}

    & $D taste pair --project $P city pair.json
    & $D taste vote --project $P $id review.json
    & $D taste report --project $P $id

只把返回的 review_folder 交给未参与实施的评审者。可由空间、摄影、剪辑、普通观众等不同视角各自先看实物。每人单独回传给协调者，不看映射或他人结论。review.json 如下。独立评审的 evidence 为项目内 UTF-8 原文，须含对应位置和理由。身份由协调者核对，工具只记录声明。自评填 self 并省略 evidence。可以选择 tie。

    {"role":"independent","reviewer":"评审者ID","choice":"A","location":"左下角站口","reason":"入口轮廓更清楚","tradeoff":"街面招牌减少","remove":"关掉一组装饰灯","recheck":"夜间沿步行路径回看","evidence":"review.md"}

先用 taste pending --project $P $id 核对收件，断线后先查已记录姓名。需要多评审时在 pair.json 增加 reviewers 字符串数组，名单齐全前禁止揭晓。原文分别保存，每个独立意见须有不同的证据文件内容。用户和自评不计入名单。可选 request_id 绑定本轮比较，相同参数与原文件重发返回已有编号，输入改变需新编号。收齐所有盲评后再 report，首次揭盲即封存评审。分歧以同条件小实验复核，不能以多数票代替用户选图。只将真实明确的用户选择通过 vote 写入，quote 保留原话，choice 依本轮映射，未选择或含糊时不记。用户选择可以晚于揭盲。示例仅示意格式，禁止代填。

    {"role":"user","reviewer":"用户","choice":"B","reason":"用户明确选择的理由或注明未说明","quote":"此处填真实原话"}

项目回访用 history。需要统计时用 taste summary --project $P film（也可 city 或 general），按原版、候选、平局分列用户票与独立意见。仅对已揭盲的有效证据分组，不跨项目汇总。相近条件下重复选择才可提出偏好假设，遇到反例缩小适用范围。新选择另开一轮，旧判断保留历史。跨项目先重新验证并确认共享授权，再用原有 assets promote 存脱敏规则和证据。无自动全局写入。引用评审编号到已有收据，无须复制报告。

## 固定练习与回归

每次只选与改动相关的题。城市八题为滨江商务区、高铁站接驳、山地立交、高密度住宅区、滨水公园、老城区更新、城市主干道、城市天际线。影视八题为15秒产品广告、30秒城市宣传片、60秒人物故事、汽车品牌广告、自然风光、节奏型音乐短片、纪录片开场、高端商业产品展示。用 guide 加题名取得失败模式、单项实验和回退条件。换场地或素材复跑同一原则，保留不适用条件。

先看实物再讨论十维权重，缺少偏好或证据时留空。不得把分数用作施工、发布或成片通过依据。按同一任务集逐项记录原版、候选、盲评、用户首次选择、返工、失败原因、实际耗时和可获得的 Token 与调用数据。平局、缺评、测试样例单列。一次选择只说明这一轮的结果。


## 城市复核入口

本插件根目录运行 py -3.12 -X utf8 scripts/city_lab.py --query 地铁，或经 studio.cmd lab city 地铁。先看重复 ID、歧义项与缺尺寸记录，再用实时工具核实候选。data/field-practice.json 含 C01–C08 的来源与复验。示意几何不得替代原生预览、施工确认或路径实测。
