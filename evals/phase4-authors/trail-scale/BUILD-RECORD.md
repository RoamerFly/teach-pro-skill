# 用地图比例尺估算徒步里程 · 作者记录

## 请求与宿主

怎样用比例尺估算徒步路线长度？

零基础专项答疑。独立课程作者 GPT-6 系列，子型号未核实。生成器为 teach-pro/scripts/render_planned_course.py。运行入口为生成目录的 index.html。学习者作答尚未收集。

## 设计检索与取舍

检索 scale 命中 scale-detail；阅读后发现它讨论句内局部修饰，与地图换算不符。用 variable 重新检索，选读 parameter-study.md，复用单变量、单位和端点核验的方法。按 extension/author.md 与 lever.json 的 v2 格式改造图形，只用一个参数控制沿线位置与里程。

共同入口为 SKILL.md、AUTHORING.md、WRITING-POLICY.md、template-library/INDEX.md。course.json、lesson-plans、body 三项字段参考 recipe-ratios 作者示例。静态正文先给手算，再选择局部表达。

## 独立算例与条件

1:25 000 时每厘米 250 米。3+2+4=9 厘米，2250 米。图上沿线 4 厘米时已走上第二段 1 厘米，点坐标 (110,65)，1000 米；9 厘米时 (210,40)。另题 1:50 000 的 1.5+2.5=4 厘米即 2000 米。

## 构建与修复

作者目录通过 render_planned_course.py 构建。独立复核使用 check_course.py --strict-plans --json，浏览器操作脚本位于仓库 tests/phase4-transfer.browser.cjs，结果见仓库 TEST-REPORT.md。
