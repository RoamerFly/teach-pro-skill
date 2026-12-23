# 从作者材料生成课程

## 新课入口

在含 `SKILL.md` 的 `teach-pro/` 根目录操作。先按学习目标及来源定范围，再写作者材料。相对路径以运行命令时的目录为起点，中文或含空格的路径请加引号。Python 3.10+ 可以用本机的 `python`、`python3` 或 Windows 的 `py -3` 调用。

```sh
python -B -X utf8 scripts/render_planned_course.py "<作者目录>" "<新课程目录>" --json
python -B -X utf8 scripts/preview_course.py "<新课程目录>" --json
```

首次长期私教先完成[首次访谈](LEARNER-PROFILE-FORMAT.md#首次访谈)，在构建命令末尾追加 `--coaching`，教学计划用 `mode: long-term`。该选项检查作者目录的 `learner.json`、私教模式和[课程起点](KNOWLEDGE-PLANNING-SPEC.md#整门课的起点)。新建系统精讲加 `--require-entry`。复核课程可给 `scripts/check_course.py` 同样加 `--require-entry`。旧计划缺起点时默认提醒 `ENTRY_MISSING`，仍可使用。其他模式可按需提供同一访谈文件。系统精讲没有私人画像时，只需在 `course.json` 写[需求依据](LEARNER-PROFILE-FORMAT.md#从访谈推到首课)。含 `intent` 的普通构建同样检查起点。缺失依据的旧材料可按原命令重建，`compatibility_only` 只供复查，私教缺画像另报 `INTAKE_MISSING`。新建验收以明确入口和首课实读为准。续课直接读写原课程记录。

按可用时间安排讲解、探索和作答。单节总量超过一次可用时间时，拆课或在计划的 `budget` 中加 `"sessions":[{"minutes":15,"stop":"看完示范并核对第一步"},{"minutes":10,"stop":"换条件独立操作"}]`。分段分钟之和等于三项预算之和，每段都在可用时间内，停点用学员能找到的任务命名。核对课页、画像、路线和报告的 `intake.pending`、`session_limit_checked`，保留完整示范和必要练习。

多阶段新课在 `intent` 写 `breadth`。整门领域或综合能力选 `field`，按[领域全貌与案例边界](KNOWLEDGE-PLANNING-SPEC.md#领域全貌与案例边界)完成首课 `course_entry.landscape`。明确的局部技能选 `focused`。构建器会把领域问题与阶段写入首页及 `ROADMAP.md`，首页提供跳转。未来阶段只展示能力目标，补充页可用于展开单独资料。复建旧作者材料时，原有 `path` 若缺少范围判断，普通构建保留提醒；新建模式要求明确选择。已生成课程可按原样校验和续课。

### 换机与离线启动

根据学习者实际使用的系统和架构选择入口。目标未指定时，标准构建命令检测生成机，按[默认模板](templates/launchers.md)只生成一个启动文件，写入课程根目录。Skill 包内保留 Markdown 和 Python 构建工具。手工建课时由 AI 选取对应代码块，保留参数透传和相对路径，Unix 入口赋予执行权限。

| 目标设备 | 严格构建参数 | 课程入口 |
| --- | --- | --- |
| Windows x64 | `--runtime windows-x64` | `start-course.cmd` |
| macOS Apple 芯片、Intel | `--runtime macos-arm64`、`--runtime macos-x64` | `start-course.command` |
| Linux glibc 2.28+，ARM64、x86-64 | `--runtime linux-arm64`、`--runtime linux-x64` | `sh start-course.sh` |

在目标平台和架构上构建，同系统、同架构且兼容该 Python 发行包的机器之间可迁移。Windows 使用 python.org 嵌入包，macOS 和 Linux 使用 [python-build-standalone](https://github.com/astral-sh/python-build-standalone/releases/tag/20261215)，凭据依赖取自 PyPI。构建器只读取本地归档，逐个核对内置 SHA-256 后解包，静态检查必要文件。缓存由使用者或受信任的构建环境预先准备，生成过程中不联网获取、试运行或安装依赖。默认缓存为 Windows 的 `%LOCALAPPDATA%/TeachPro/downloads` 或 Unix 的 `~/.cache/TeachPro/downloads`。离线构建用 `--runtime-cache "<课程外缓存目录>"` 指向已备好的完整缓存。

标准命令的 `--runtime auto` 尝试准备本机便携版，失败时输出原因并回退为 `system`。核对 JSON 报告，`runtime` 为目标名才表示便携环境已附加。承诺离线迁移时用表中严格参数，失败即停止。纯网页展示或已有 Python 3.10+ 时可选 `--runtime system`。直接调用渲染库默认使用 `system`。

已有标准课程可在 Skill 根目录执行 `python -B scripts/portable_course.py "<已有课程目录>"`，按本机构建并更新相应标准入口，保留课程内容、服务和作答。自定义启动器或已有便携目录会触发保护提示。

换机前停止服务。复制课程时带上隐藏目录 `.teach-portable/` 和课程入口，跳过依赖旧路径的 `.teach-runtime/`。macOS 和 Linux 建议用 tar 归档，保留执行权限。分享前移除个人配置、答案与聊天。由用户或独立迁移测试在移位后隔离系统 Python，运行入口并加 `--no-browser`，检查首页、设置、提交和重启恢复。密钥在新设备上重新配置，记住密钥依赖已解锁的系统钥匙串或 Linux Secret Service。

### 构建报告

构建已包含严格结构检查。阅读 JSON 中的 `teaching_plan.depth_review` 与 `plan_warnings`，按[深度复核](KNOWLEDGE-PLANNING-SPEC.md#核读教学深度)核实示范是否切题。普通命令将深度提示写入标准错误流。预览命令读取成品，列出入口、课页路径及实际互动和作答实例。若普通浏览器足够，直接打开报告所列课页并进行相称验证。需要可复用截图和操作记录时，使用下文的[浏览器记录](#浏览器记录)。续课沿用[续课协议](./LESSON-DELIVERY-POLICY.md)。

## 视觉决策

先定读者要完成的判断，再选表现方式。识别外观时并排展示同一内容的不同实物或界面，标注差异位置。追踪过程时让同一个对象随步骤改变，保留前一步作对照。比较数量用同一刻度，读原文时把结论连到对应短句。选一种最能解释当前难点的方式，给读者一个具体观察任务，再解释看到的变化。

单课首页提供一次学习入口，多课以可点击课名串起路线。长期课程有新作答时才增加针对性建议。标题、正文、辅助文字和操作反馈各有固定层级。用间距组织讲解，边框标识可操作区域，颜色表达选中、对照或状态，同时提供文字或形状线索。

在已有 concepts.visualization、interactions 或可选 design 中，用一两句写清：研究什么对象及关系；初学者最容易误解哪一步；哪种位置、长度、角度、连线或原文高亮代表真实变量；改变什么、在哪里看到反馈、不变量是什么。正文给出读图任务及完整示范，不另建前置设计文档或强制字段。

按[关系索引](template-library/INDEX.md#让图承载关系)选读一两个条目。Reuse 保留合适机制，Adapt 改表示，Compose 共用状态组合，Invent 原创：四者按适配平级选择，无命中即可原创。先确定图如何消除误解，再决定实现；不要因现成工作台而把所有关系做成表格或独立读数。表格适合精确数值与规则比较；空间、边界、共享引用等关系先直接画在对象上。颜色同时配合标签、线型或形状。

可直接查看[同状态贴标与无效输入撤销示范](template-library/showcases/curated/local-shadow/component.js)及其[HTML片段](template-library/showcases/curated/local-shadow/fragment.html)：物距标记随挡板移动，影长贴近影端；无效输入撤销动态几何与读数，固定参照保留。迁移时可以改为明确标注“上一次有效状态”，但不能让旧图冒充当前输入。

移除图解后，如果初学者必须在脑中重建关键关系，就把关系直接画出来。文字本身足够清楚时可直接使用静态表达。图形、公式、读数和解释使用同一状态或计算模型；先核对初始、一次有意义变化和关键边界，核心图占据可读区域，说明靠近所指对象。静态表达足够时采用静态图；确需连续变化或局部原创时沿用 V2 或局部组件协议。课程原创资源留在作者目录。


接到请求后，先按 SKILL.md 判断交付方式。对新建的系统教程，作者负责讲授和取舍，渲染器负责把已审核的正文、计划、相邻课页、离线资源、保存与答疑装配成可运行工作区。

## 从零制作

1. 确定本次要让学习者独立解释或完成的事，依照 [知识规划](./KNOWLEDGE-PLANNING-SPEC.md) 排章节、定深度。文档精读把原文章节、图表和公式各自映射到课内解释。若同一原句支撑后面几步推理，把原文放入 `blockquote`，用 `<mark id="…">原词</mark>` 标出条件或回指词，在关键推理处用 `<a href="#…">原词</a>` 回到对应位置。引用保留原字句。对适合默想的反例，可让读者先判断，再在下句给出解释。
2. 使用下面清单直接创建作者目录，正文、计划与组件围绕同一知识模型形成一致版本；无需扫描脚本实现或遍历全部案例来发现作者入口。仅在字段或接口不明时查相应规范/一个完整例子。目录内含 `course.json`、`bodies/<id>.html` 和 `lesson-plans/<id>.json`。先完成正文中的直觉、示范和边界，再编题并反查每一步依据。可参考 [厨房比例的清单](./references/examples/recipe-ratios/course.json)、[正文](./references/examples/recipe-ratios/bodies/0001-scale-a-recipe.html) 和 [知识计划](./references/examples/recipe-ratios/lesson-plans/0001-scale-a-recipe.json)。例中厨用单位靠一张对照表就能讲清，因此没有增加操作控件。
3. `course.json` 的 `slug/title/description` 是课程标识、标题和使命。`lessons` 按学习顺序列出 `id/title/summary/takeaway/review`。用章节点的 `question` 作目录标签，用正文的稳定 HTML id 作锚点。 目录标签和正文 H2–H4 只写标题文字，章节顺序号由共享脚本添加。打开课页后核对目录、对应标题各只显示一次编号。正文片段是作者准备的本地 HTML；把外部文档摘录转为纯文本或已清理的语义标记。按需添加 `references` 数组，每项给出 `id/title/description`，原文片段放在 `references/<id>.html`。页面可链接 `../reference/<id>.html#段落锚点`。选学材料可省略。
4. 以 Skill 目录为当前目录运行下面命令。输出选一个新目录；命令已执行严格结构检查，并以 JSON 输出报告；成功后无需重复运行同一检查。失败时保留作者材料，按报告定位局部修复，仅重跑受影响构建。作者可以先单页多章，也可按先修顺序列出多个正式页。

```sh
python -B -X utf8 scripts/render_planned_course.py "references/examples/recipe-ratios" "../kitchen-course" --json
```

学习者打开输出目录的 `index.html` 即可离线阅读、操作和保存作答。只需在纯离线环境写入课程目录时，由用户打开本机启动器。标准渲染器已装配这一路径；离线要求无需因此重写服务、工具栏或设置。选用课内答疑时，学员在设置页配置后主动使用。学员明确要求移除答疑入口时，按本课需要局部调整并检查。长期私教继续原工作区时，沿用 [续课协议](./LESSON-DELIVERY-POLICY.md)，新增课页及其计划，保留历史题面与保存键，更新已生成页面的导航。通用渲染器用于创建全新工作区。

## 看不同主题怎样落地

从[厨房配比](./references/examples/recipe-ratios/course.json)看完整作者目录，从[逐步操作与原文点读](./references/examples/interactive/README.md)选择交互方式。需要组织完整课节时参阅[贯穿案例](./references/examples/agent-loop/README.md)。续课时参考[两份作答的不同安排](./references/examples/statistics-adaptive/README.md)，依据本课实际记录决定下一步。

## 验收

按 [教学质量门槛](./TEACHING-QUALITY-GATES.md) 从空白起点读一遍，再独立算出题目答案。把一个边界条件代入交互，与静态示范比较。检查构建报告并打开完整桌面课页，按[桌面验收范围](./TEACHING-QUALITY-GATES.md#桌面验收范围)核对常用窗口、800×650 分屏与浏览器缩放。实际操作初态、一步变化和边界。手工修改已生成页面后，再对该课程运行 `python -B -X utf8 scripts/check_course.py "<课程目录>" --strict-plans --strict-exercises --json`。验证本课实际用到的路径。无浏览器时记录交互和视觉待实测。

作者可以在正文的知识锚点插入局部图解标记，并在 views/课节ID/ 中提供同名数据文件。渲染器将状态编译为可离线阅读的图文，仅在有图解的页面引用增强脚本。文件格式、示例及计划字段见[作者接入说明](template-library/INDEX.md)。

对需要组合视图或局部 JS 的单元，按[作者接入协议](template-library/extension/author.md)编写作者目录，使用同一构建和严格检查命令。


### 浏览器记录

零基础系统领域新课按[领域全貌与案例边界](KNOWLEDGE-PLANNING-SPEC.md#领域全貌与案例边界)填写 `landscape.foundations` 和各方向的 `intro` 或 `defer`。首课标题写清领域及本课要理解的关系。`course.json` 顶层可用 `subject` 标明整门标题中的完整领域短名，省略时取整门标题。新建 `field + new + systematic` 时，两级标题都需出现该名称。例如整门为“地理学 · 读懂生活空间”，`subject` 为“地理学”，首课为“地理学怎样解释位置、环境与人的活动”。案例中的小问题放在对应讲解处。

下方 `--entry` 在静态首读中另存 `opening.txt`，截到 `orientation.place` 之前。先用这段和同期原图核对学科全貌，再看完整示范。最后在 `entry.json` 的静态环境中对读 `focus` 的课名、简介、目标、章节和小结。缺失、泄题或出现未读片段时对照原页，优先检查定位、遮挡和图文关系。

首课在下方预览命令追加 `--entry`，指定实际正式课 `--page`。课程外的新目录保存 `entry.json`、禁用脚本的 `reading.txt`、桌面与分屏及打印样式各自的读稿。逐环境核对片段序号、文本摘要、缺失位置、控件与媒体。`--steps` 可重放必要操作，另读操作后材料。操作前后能否取得依据分别核实。演示操作用合成数据，填表后只核对位置。

`failed` 先修复遮挡、漏字或反馈提前出现。`review` 看对应截图并按提示重看原处，确认变动的是操作控件还是必读依据。`observed` 只记录实际观测，`unverified` 等待可用环境。逐项对照图与文字、公式、否定、单位和顺序，确认等价说明在首次需要前可达。声音、空间关系、动画、读屏效果和键盘完整路径单独实测。初读者只接收已检查去标识、无答案且无缺漏的材料。发现泄题、重复或冲突先保留待核并修订复测。

退出码 0 表示抽样已观察，1 表示可见性失败，2 是参数错误，3 表示环境待实测，4 请实看变化或遮挡。操作后可见的示范应能在依赖前回看，重要依据另有静态说明。再实际检查键盘、缩放、可访问等价内容和打印分页。检查不自动判定语义。

交付先用现有桌面浏览器打开完整成品，依据实际机制核对初态、一次有意义变化及边界。静态教材重点核对阅读、引用与必要练习。已有 Python Playwright 与浏览器时，可用同一预览命令捕获页面错误和截图，省去临时服务、通用启动脚本及截图逻辑。普通构建只需 Python 标准库。命令支持指定本机 Chromium 系浏览器，默认用 Playwright 已配置的 Chromium。

```sh
python -B -X utf8 scripts/preview_course.py "<课程>" --page "lessons/<id>.html" --browser-out "<全新证据目录>" --width 800 --height 650 --json
```

按 `material_sha256`、环境及步骤定位原件，按 `readings` 中的摘要核对读稿。`needs_original` 须同时看原图、关系或回放，`review` 核实缺口，`blocked` 暂停整份盲读。只用干净课程副本与合成数据。普通截图模式隐藏输入和作者区，输入后停止导出画面及原文。核对遮罩和公开例句再转交。

高风险互动可加 `--steps "<操作.json>"`。先选本课真实选择器，以预期的知识结果核对观察位置和脱敏截图。可选 `--browser "<本机浏览器可执行文件>"`。工具打开本地文件，屏蔽网页 HTTP(S) 请求，适用于离线教材。

```json
[
  {"action":"fill","selector":"#example input","value":"3","observe":"#example output"},
  {"action":"click","selector":"#example button","observe":"#example output"},
  {"action":"press","selector":"#example button","value":"Enter"},
  {"action":"observe","selector":"#example output"}
]
```

默认预览窗口为 1280×900。上例以 800×650 检查桌面分屏。浏览器缩放在常用窗口中另行操作。截图目录需在课程与 Skill 之外。

先看 `initial-viewport.png` 和各步 `step-NN-viewport.png`，核对当前窗口里的标题、正文和控件位置。再用同名的 `initial.png`、`step-NN.png` 查看整页。JSON 中的 `browser.captures` 按初态和操作顺序列出两张截图及文档横向溢出量 `overflow_x_px`。正值时检查越界元素。表格或代码块内部的滚动单独检查。

退出码 0 表示盘点成功或取得浏览器记录，1 表示页面或操作失败，2 表示参数或文件错误，3 表示请求的浏览器不可用。报告中的 `captured` 表示已执行并记录指定操作。知识正确性、视觉与学习流程仍须按课核验。无法运行浏览器时按报告手工步骤补验，并如实标记待验证项。服务同步由用户或独立测试环境启动课程后单独验证。
