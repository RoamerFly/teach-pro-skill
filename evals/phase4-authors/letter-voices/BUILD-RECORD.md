# 书信里的称谓和落款 · 作者记录

## 请求与宿主

书信中的称谓与落款如何呼应？第四个只用正文和示范。

零基础专项答疑。独立课程作者 GPT-6 系列，子型号未核实。生成器为 teach-pro/scripts/render_planned_course.py。运行入口为生成目录的 index.html。学习者作答尚未收集。

## 设计检索与取舍

用户明确限定正文和示范。通读两封短笺足以看到关系与语气，不再查询图解专题。无模板命中要求、无视图、无课程专属 JS、无正式作答区。

共同入口为 SKILL.md、AUTHORING.md、WRITING-POLICY.md、template-library/INDEX.md。course.json、lesson-plans、body 三项字段参考 recipe-ratios 作者示例。静态正文先给手算，再选择局部表达。

## 独立算例与条件

同一请求只换收信关系，周老师—学生周岚、表姐—岚岚分别都能确认两端身份；并检验多人代表与陌生收信人的署名场景。正文没有练习控件或图解标记。

## 构建与修复

作者目录通过 render_planned_course.py 构建。独立复核使用 check_course.py --strict-plans --json，浏览器操作脚本位于仓库 tests/phase4-transfer.browser.cjs，结果见仓库 TEST-REPORT.md。
