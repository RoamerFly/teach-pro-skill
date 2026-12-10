# 从作者材料生成课程

从本课要解释的知识关系出发，在已有计划记录「观察什么 → 固定什么、改变什么 → 为什么选择这个表示」。先核对起点、关键变化、边界的结果，再用正常构建入口产出正文与组件。正文就近给出完整示范及读图方法。只查索引命中的模式；独立选择构图。涉及连续空间、精确计算或文本辨析时，分别采用能表达该关系的图、模型或原文。课程原创资源留在作者目录。桌面验收检查分屏、放大、键盘和静态阅读。


接到请求后，先按 SKILL.md 判断交付方式。对新建的系统教程，作者负责讲授和取舍，渲染器负责把已审核的正文、计划、相邻课页、离线资源、保存与答疑装配成可运行工作区。

## 从零制作

1. 确定本次要让学习者独立解释或完成的事，依照 [知识规划](./KNOWLEDGE-PLANNING-SPEC.md) 排章节、定深度。文档精读把原文章节、图表和公式各自映射到课内解释。若同一原句支撑后面几步推理，把原文放入 `blockquote`，用 `<mark id="…">原词</mark>` 标出条件或回指词，在关键推理处用 `<a href="#…">原词</a>` 回到对应位置。引用保留原字句。对适合默想的反例，可让读者先判断，再在下句给出解释。
2. 创建作者目录，内含 `course.json`、`bodies/<id>.html` 和 `lesson-plans/<id>.json`。先完成正文中的直觉、示范和边界，再编题并反查每一步依据。可参考 [厨房比例的清单](./references/examples/recipe-ratios/course.json)、[正文](./references/examples/recipe-ratios/bodies/0001-scale-a-recipe.html) 和 [知识计划](./references/examples/recipe-ratios/lesson-plans/0001-scale-a-recipe.json)。例中厨用单位靠一张对照表就能讲清，因此没有增加操作控件。
3. `course.json` 的 `slug/title/description` 是课程标识、标题和使命。`lessons` 按学习顺序列出 `id/title/summary/takeaway/review`。用章节点的 `question` 作目录标签，用正文的稳定 HTML id 作锚点。 目录标签和正文 H2–H4 只写标题文字，章节顺序号由共享脚本添加。打开课页后核对目录、对应标题各只显示一次编号。正文片段是作者准备的本地 HTML；把外部文档摘录转为纯文本或已清理的语义标记。按需添加 `references` 数组，每项给出 `id/title/description`，原文片段放在 `references/<id>.html`。页面可链接 `../reference/<id>.html#段落锚点`。选学材料可省略。
4. 以 Skill 目录为当前目录运行下面命令。输出选一个新目录；命令已执行严格结构检查，并以 JSON 输出报告。作者可以先单页多章，也可按先修顺序列出多个正式页。

```sh
python -X utf8 scripts/render_planned_course.py references/examples/recipe-ratios ../kitchen-course --json
```

学习者打开输出目录的 `index.html` 即可离线阅读、操作和保存作答。只需在纯离线环境写入课程目录时，用本机启动器并加 `--session-only`，跳过凭据依赖准备。标准渲染器已装配这一路径；离线要求无需因此重写服务、工具栏或设置。选用课内答疑时，学员在设置页配置后主动使用。学员明确要求移除答疑入口时，按本课需要局部调整并检查。长期私教继续原工作区时，沿用 [续课协议](./LESSON-DELIVERY-POLICY.md)，新增课页及其计划，保留历史题面与保存键，更新已生成页面的导航。通用渲染器用于创建全新工作区。

## 看不同主题怎样落地

在 Skill 目录运行 `python scripts/build_representative_courses.py ../representative-courses`，打开生成目录的 `index.html`。统计课替换末值比较中心和离散；梯度下降逐步代入；二分查找回看边界；文档深读从合成报告原文推导矩阵；英语从时间与语境辨析时态。[课程作者材料](./references/examples/reconstructed/README.md)

## 验收

按 [教学质量门槛](./TEACHING-QUALITY-GATES.md) 从空白起点读一遍，再独立算出题目答案。把一个边界条件代入交互，与静态示范比较。检查构建报告并打开完整桌面课页，核对常用窗口、分屏以及初态、一步变化和边界。手工修改已生成页面后，再对该课程运行 `python -X utf8 scripts/check_course.py <course> --strict-plans --json`。发布 Skill 时另跑整包测试与图库；普通建课只验证本课实际用到的路径。无浏览器时记录交互和视觉待实测。

作者可以在正文的知识锚点插入局部图解标记，并在 views/课节ID/ 中提供同名数据文件。渲染器将状态编译为可离线阅读的图文，仅在有图解的页面引用增强脚本。文件格式、示例及计划字段见[作者接入说明](template-library/INDEX.md)。

对需要组合视图或局部 JS 的单元，按[作者接入协议](template-library/extension/author.md)编写作者目录，使用同一构建和严格检查命令。
