# 五门代表课程的作者材料

这些正文由作者编写，用于审查教学解释与离线页面行为。它们不是一次宿主 Agent 实际执行的证据，也没有真实学员的掌握记录。

- statistics.html：观察单位、均值、中位数、总体方差与标准差；两处可改变输入的关系对照。
- report.html：逐章精读合成报告 R1，先补向量、外积和归一化，再推投影并判断结论范围。
- report-source.html：R1 原文。构建时提取正文并经 reference.html 模板生成正式参考页。
- gradient.html：平方损失、导数、更新与收敛；固定演算讲读与动态迭代。
- binary.html：有序条件、闭区间不变式、Python 代码与单元素边界。
- english.html：具体语境中的一般过去时与现在完成时；点读比较形式和焦点。

在 Skill 目录执行：

```sh
python scripts/build_representative_courses.py ../representative-courses
```

输出须为新目录。courses.json 保存课程说明，lesson-plans/ 保存逐章、逐题、逐组件的手写计划；构建器直接读取这些源码，不从 HTML 猜测推理链或模型。构建器为每课写出 authoring/<课程>/course.json、bodies/ 与 lesson-plans/，随后通过 render_planned_course.py 装配工作区并运行严格计划检查。index.html 是五课入口；validation.json 保留完整结构检查报告。每课只有一个可选自测，回答框按稳定键自动保存。未配置模型时本地阅读及互动不依赖联网。

结构检查覆盖契约、锚点、顺序和资产。另行核对知识内容，在桌面浏览器检查分屏与操作，用实际学习表现评估效果。
