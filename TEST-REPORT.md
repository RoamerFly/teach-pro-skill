# 第四阶段测试报告

Windows、Python 3.11、Node Playwright 和 Microsoft Edge 158.0.4370.45。所有浏览器操作使用隔离工作区、临时用户配置和合成作答。测试矩阵与实际命令如下。命令以仓库根目录为起点，Windows 设置 PYTHONUTF8=1；Node 需能解析 playwright，TEACH_PRO_BROWSER 可指定 Chromium 可执行文件。

|检查|实际测试入口|结果及观察|
|---|---|---|
|基线与更新后的旧课|python teach-pro/scripts/build_representative_courses.py OUT；node tests/planned-courses.browser.cjs OUT SHOTS|PASS，统计、报告精读、梯度、二分与英语五课全部严格通过。浏览器依次操作 11 个实例，1440/1280/390/320 宽与明暗主题通过。|
|V1|python tests/test_learning_views.py TMP；node tests/learning-views.browser.cjs TMP|PASS，旧离散图解在回退、打印、无脚本、触控及独立实例中可读。候选区间起点 0→48，宽度 84→36。|
|V2|node tests/phase4.browser.cjs evals/artifacts/phase4|PASS，8 个图解分别经过 1280/375 宽与明暗四种组合。在文件及 HTTP 入口，按空格切换、改变滑块、复位、销毁再挂载；复位 SVG 与初始状态一致。右臂从 3 格调到 3.5 格，右侧力矩 6→7 N·格，条宽 120→140。|
|旧组件样式|node tests/legacy-visual.browser.cjs WORK evals/artifacts/phase4；node tests/teaching-components.browser.cjs|PASS，同一旧课的矩阵初始 DOM 和计算模型来自基线样例；升级后出现行列坐标、当前格下划线。组件专项覆盖文件和本地 HTTP。|
|作答、恢复和答疑|node tests/skill-example.browser.cjs；node tests/homework-dialog.browser.cjs|PASS，浏览器保存、文件同步、服务重启后新浏览器恢复，以及真实输入框最新作答进入本地 Tutor 桩。外部请求 0。|
|升级与回滚|python tests/test_phase4.py|PASS，预览列出改动资源；应用后共享样式和 Skill 同字节，回滚后原样式、课文和合成学习记录同字节。另检验未知变量、循环、除零、非法路径、重复实例和输入上限。|
|独立生成、学习成效及跨宿主|见下方泛化记录|学习效果和跨宿主对照为 NOT RUN。|

## 视觉证据

[实拍对照总览](evals/artifacts/phase4/visual-review.jpg)包含八个初始图解及旧矩阵对照。每个图解另有桌面浅色初态和手机暗色操作后图。杠杆另有两种宽度、两种主题和两个状态的全套 PNG。文件名包含示范、宽度、主题和操作状态。[桌面杠杆](evals/artifacts/phase4/lever-1280-light-initial.png) · [手机平衡态](evals/artifacts/phase4/lever-375-dark-changed.png)。

维护者逐图自评，采用任务书五维顺序。知识表达 26/30，条形共同比例清晰，句法例的观察仅覆盖一个句式。层级 17/20，桌面杠杆的两个表示并列，手机自然叠放。操作 17/20，具名输入、复位和预设均可键盘操作，多预设时控制行较长。细节 12/15，虚线、标注和形状同时区分参照与结果。响应与替代 14/15，本机窄屏、暗色、无脚本和打印通过。合计 86/100，为维护者评阅，未采集真实学员反馈。

## 回归中修复的问题

首次桌面截图中 V1 的图文栅格意外约束了 V2 双视图，两幅图挤在左栏。已将旧布局限定于 V1 并重新截图。首次 Node 检查发现公开样例的共享样式落后于源文件，已同步共享资源。Python 旧题面负例把精确的 HTML class 字符串作为植入点，模板增加类名后样例没有插入；改为针对文章结束标签植入，保留原有三个失败断言。

## 冻结后独立生成

独立课程作者以全新上下文获得四个学习请求、Skill 位置和作者输出契约。任务限定了四种挑战方式，作者自行决定知识顺序、措辞、数据、构图、模型和代码。四份 BUILD-RECORD.md 记录实际选择及算例。生成前后的 Skill 源码树指纹相同，均为 5fc76ccf81d6d64332a1af2cb73f0d7b58875a377d97529b3d26efe62c418510（tests/hash_skill.py）。随后共享层增加了箭头、网格和探索状态恢复，交付前再次构建并复核四份作者材料。

|主题与路径|实测结果|
|---|---|
|徒步比例尺 · Adapt|沿折线量到图上 4 厘米时，累计水平距离为 1000 米。换图练习独立核算为 2 千米。|
|剧场追光 · Compose|第 7.5 秒距舞台左端 3 米。平面位置与时间图共用同一输入，时间继续增加而演员向左折返。|
|纸上平纹 · Invent|同页两个局部组件。只翻第 2 行，12 对同列相邻交点中有 8 对同面，最长连续 3 格。另一个样片仍为 0 对。重新挂载后恢复初始，关闭脚本仍能读取两张完整样片。|
|书信称谓与落款 · 静态|读老师与表姐两封信，比较称谓、正文语气和署名。正文提供完整例文，页面没有教学互动和计分问题。|

作者会话完成四课生成及严格检查后达到宿主用量上限。维护者独立执行 tests/phase4-transfer.browser.cjs，实测四个页面、两种宽度、输入、双实例隔离和静态可读性。本次只有一个生成宿主。未测第二宿主、真实班级成效、实体手机及 Safari/Firefox。

最终源码回归：python -m unittest discover -s tests -v 共 209 项，200 项通过；9 项 Windows 原生凭据库专项因当前 Python 没有可用 keyring 而跳过。Node 单测 50 项通过，流式响应专项 40 项通过。自适应路径另用 adaptive-example.browser.cjs 检查原键保存、独立补充课和正式课、浏览器重启恢复，30 个布局检查均通过。未使用真实密钥。

## 安装包验收

安装包对应源码提交 832e8b7，包含 160 个文件，492826 字节，SHA-256 为 `9bfee2dd5af78757763a05449f4746c185674fa7791c4885e987b9c682741332`。构建命令为 `python scripts/build_release.py OUT --extract`。从解包目录运行 scripts/render_planned_course.py，对 evals/phase4-authors 下的每个作者目录逐个新建课程，再用同一解包目录的 scripts/check_course.py 运行 --strict-plans --json，四门课程各为 0 issues。最后运行 `node tests/phase4-transfer.browser.cjs COURSES evals/artifacts/phase4`，四门实页的桌面及窄屏测试通过，截图保存于本仓库。统一分发位置中的 ZIP 与构建产物摘要一致，解压目录逐文件校对了全部 160 个成员。
