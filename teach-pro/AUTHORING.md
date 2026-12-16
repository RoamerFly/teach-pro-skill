# 从作者材料生成课程

## 新课入口

在含 `SKILL.md` 的 `teach-pro/` 根目录操作。先按学习目标及来源定范围，再写作者材料。相对路径以运行命令时的目录为起点，中文或含空格的路径请加引号。Python 3.10+ 可以用本机的 `python`、`python3` 或 Windows 的 `py -3` 调用。

```sh
python -B -X utf8 scripts/render_planned_course.py "<作者目录>" "<新课程目录>" --json
python -B -X utf8 scripts/preview_course.py "<新课程目录>" --json
```

### 换机与离线启动

标准构建命令在 Windows 默认尝试把 x64 版 Python 和凭据依赖放入课程根目录的 `.teach-portable/`。首次从 python.org 和 PyPI 文件服务下载并按固定 SHA-256 检验，后续复用已验证的本地缓存。构建报告的 `runtime` 为 `windows-x64` 表示已附带解释器。自动模式下载失败会在标准错误中说明原因，`system` 表示目标机需要 Python 3.10+ 才能启动本地服务。macOS、Linux 和直接调用渲染库的默认模式为 `system`。

**交付 Windows x64 便携课程**时，在标准构建命令后加 `--runtime windows-x64`。该模式在运行环境准备失败时停止交付。离线构建可加 `--runtime-cache "<已有校验包目录>"` 指向预先备好的安装文件，缓存置于课程外。Windows 默认缓存为 `%LOCALAPPDATA%/TeachPro/downloads`。纯网页展示和已有系统环境可显式用 `--runtime system`。

已有标准课程可在 Skill 目录执行 `python -B scripts/portable_windows.py "<已有课程目录>"`。该工具保留课程内容、服务脚本和作答，补齐便携目录并更新已识别的 Windows 启动器。遇到自定义启动器时先比对并保留课程专属逻辑。

压缩时带上整个 `.teach-portable/` 目录、启动器、课程服务和教材。排除依赖原电脑路径的 `.teach-runtime/`、个人配置、答案与聊天。解压至另一目录，隔离系统 Python 后运行 `start-course.cmd --no-browser`，打开终端给出的地址，在测试副本上核对阅读、答疑设置页、作答写入和重启恢复。旧设备保存的密钥在新设备上重新配置。

### 构建报告

构建已包含严格结构检查。阅读 JSON 中的 `teaching_plan.depth_review` 与 `plan_warnings`，按[深度复核](KNOWLEDGE-PLANNING-SPEC.md#核读教学深度)核实示范是否切题。普通命令将深度提示写入标准错误流。预览命令读取成品，列出入口、课页路径及实际互动和作答实例。若普通浏览器足够，直接打开报告所列课页并进行相称验证。需要可复用截图和操作记录时，使用下文的[浏览器记录](#浏览器记录)。续课沿用[续课协议](./LESSON-DELIVERY-POLICY.md)。

## 视觉决策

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

学习者打开输出目录的 `index.html` 即可离线阅读、操作和保存作答。只需在纯离线环境写入课程目录时，用本机启动器并加 `--session-only`，跳过凭据依赖准备。标准渲染器已装配这一路径；离线要求无需因此重写服务、工具栏或设置。选用课内答疑时，学员在设置页配置后主动使用。学员明确要求移除答疑入口时，按本课需要局部调整并检查。长期私教继续原工作区时，沿用 [续课协议](./LESSON-DELIVERY-POLICY.md)，新增课页及其计划，保留历史题面与保存键，更新已生成页面的导航。通用渲染器用于创建全新工作区。

## 看不同主题怎样落地

在 Skill 目录运行 `python scripts/build_representative_courses.py ../representative-courses`，打开生成目录的 `index.html`。统计课替换末值比较中心和离散；梯度下降逐步代入；二分查找回看边界；文档深读从合成报告原文推导矩阵；英语从时间与语境辨析时态。[课程作者材料](./references/examples/reconstructed/README.md)

## 验收

按 [教学质量门槛](./TEACHING-QUALITY-GATES.md) 从空白起点读一遍，再独立算出题目答案。把一个边界条件代入交互，与静态示范比较。检查构建报告并打开完整桌面课页，按[桌面验收范围](./TEACHING-QUALITY-GATES.md#桌面验收范围)核对常用窗口、800×650 分屏与浏览器缩放。实际操作初态、一步变化和边界。手工修改已生成页面后，再对该课程运行 `python -B -X utf8 scripts/check_course.py "<课程目录>" --strict-plans --strict-exercises --json`。发布 Skill 时另跑整包测试与图库；普通建课验证本课实际用到的路径。无浏览器时记录交互和视觉待实测。

作者可以在正文的知识锚点插入局部图解标记，并在 views/课节ID/ 中提供同名数据文件。渲染器将状态编译为可离线阅读的图文，仅在有图解的页面引用增强脚本。文件格式、示例及计划字段见[作者接入说明](template-library/INDEX.md)。

对需要组合视图或局部 JS 的单元，按[作者接入协议](template-library/extension/author.md)编写作者目录，使用同一构建和严格检查命令。


### 浏览器记录

交付先用现有桌面浏览器打开完整成品，依据实际机制核对初态、一次有意义变化及边界。静态教材重点核对阅读、引用与必要练习。已有 Python Playwright 与浏览器时，可用同一预览命令捕获页面错误和截图，省去临时服务、通用启动脚本及截图逻辑。普通构建只需 Python 标准库。命令支持指定本机 Chromium 系浏览器，默认用 Playwright 已配置的 Chromium。

```sh
python -B -X utf8 scripts/preview_course.py "<课程>" --page "lessons/<id>.html" --browser-out "<全新证据目录>" --width 800 --height 650 --json
```

高风险互动可加 `--steps "<操作.json>"`。先选本课真实选择器，以预期的知识结果核对观察文本及截图。可选 `--browser "<本机浏览器可执行文件>"`。工具打开本地文件，屏蔽网页 HTTP(S) 请求，适用于离线教材。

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

退出码 0 表示盘点成功或取得浏览器记录，1 表示页面或操作失败，2 表示参数或文件错误，3 表示请求的浏览器不可用。报告中的 `captured` 表示已执行并记录指定操作。知识正确性、视觉与学习流程仍须按课核验。无法运行浏览器时按报告手工步骤补验，并如实标记待验证项。服务同步等功能使用实际课程启动器单独验证。
