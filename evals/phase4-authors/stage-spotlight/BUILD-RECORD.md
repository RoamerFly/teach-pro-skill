# 用舞台平面图和时间图读追光 · 作者记录

## 请求与宿主

剧场追光怎样随演员换位，看空间与时间两种表示？

零基础专项答疑。独立课程作者 GPT-6 系列，子型号未核实。生成器为 teach-pro/scripts/render_planned_course.py。运行入口为生成目录的 index.html。学习者作答尚未收集。

## 设计检索与取舍

timeline 无匹配；检索 interval 得到 interval-time.md。借用统一时间尺度，不复用区间重叠的题面。选读 spatial-control.md，用固定灯位和可动照射中心描述空间关系。遵照 extension/author.md，把舞台俯视和时间—位置折线接到同一 t 输入；两幅图分别用米、秒标定。

共同入口为 SKILL.md、AUTHORING.md、WRITING-POLICY.md、template-library/INDEX.md。course.json、lesson-plans、body 三项字段参考 recipe-ratios 作者示例。静态正文先给手算，再选择局部表达。

## 独立算例与条件

t=2 s 时演员离左端3 m；t=4、5、6 s 均在6 m，横轴时刻不同；t=7、8 s 时分别为4、2 m。t=7 时俯视演员圆心(170,85)，时间图点(250,60)。t=3、7.75 s 的位置分别为4.5、2.5 m。

## 构建与修复

作者目录通过 render_planned_course.py 构建。独立复核使用 check_course.py --strict-plans --json，浏览器操作脚本位于仓库 tests/phase4-transfer.browser.cjs，结果见仓库 TEST-REPORT.md。
