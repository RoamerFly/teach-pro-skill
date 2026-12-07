# 纸条平纹编织 · 作者记录

## 请求与宿主

我想理解纸上平纹编织，改变经纬交错的起压顺序会发生什么？请为第三个用课程专属原创 JS 组件（两个可独立操作的实例）。

零基础专项答疑。独立课程作者 GPT-6 系列，子型号未核实。生成器为 teach-pro/scripts/render_planned_course.py。运行入口为生成目录的 index.html。学习者作答尚未收集。

## 设计检索与取舍

weave 没有索引命中。任务要求两个相互独立的课程专属 JS 实例，沿 extension/author.md 创建 local-paper-loom；使用 interactive.js 的根节点事件与清理契约。未复制专题夹具或已有课程组件。用四行起手状态在一次渲染中决定上下层次、文字和相邻计数。

共同入口为 SKILL.md、AUTHORING.md、WRITING-POLICY.md、template-library/INDEX.md。course.json、lesson-plans、body 三项字段参考 recipe-ratios 作者示例。静态正文先给手算，再选择局部表达。

## 独立算例与条件

四行乘四列，有 3×4=12 对同列上下相邻交点。初态逐行反相，同面数 0、最长同面 1；第 2 行换起手后前 3 行相同，新增两条各 4 格的接缝，8/12、最长 3；翻四行保持左右上下交替，仍为 0/12；只翻边缘第 4 行为 4/12、最长 2。

## 构建与修复

作者目录通过 render_planned_course.py 构建。独立复核使用 check_course.py --strict-plans --json，浏览器操作脚本位于仓库 tests/phase4-transfer.browser.cjs，结果见仓库 TEST-REPORT.md。
