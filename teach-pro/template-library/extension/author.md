# 从知识到本地组件

先选一个观察任务，讲透初始状态，再决定哪些量值得变化。短例可直接用静态 SVG 或表格。图形在一组可计算输入下变化时，先看一个接近的 [可运行图解](../showcases/index.html)。

**声明 v2**　在作者目录 `views/<lesson>/<id>.json` 写 version、goal、inputs、views、feedback、fallback，正文写 `<!-- learning-view: <id> -->`。每个输入有 label、initial、kind（range、choice 或 toggle）；range 含 min、max、step、单位 unit，choice 使用具名数值 options，toggle 以 0/1 表示。derived 按引用排序，可调用 +、-、*、/、abs、sqrt、min、max、lt、eq、if；if 仅计算实际分支。presets 的 values 从初态覆盖。画布 size 以自己的坐标单位标定；用算式将数据映射到长度或位置。每个 view 有 label、size、shapes；text 可用 {变量}，when 可控制显隐。折线使用数值坐标对，路径仅接受 M/L/Q/C/Z 与数值坐标。打印保留预设算例。格式模板见 [杠杆声明](../showcases/lever.json)。V1 原样读取。

**原创局部组件**　在作者目录建 `components/local-<type>/`，里面放 component.json、fragment.html、component.js 及可选的 component.css。正文调用 `<!-- component: local-<type> <instance-id> -->`。元数据写 type、version: 1、goal、inputs、outputs、initial、checks、fallback、assets（本目录内的 component.js 和可选 CSS）。静态 HTML 只有一个带 `id="{{instance}}" data-interactive="local-<type>"` 的组件根；额外 ID 用 {{instance}} 作前缀。图形、正文及结论随 HTML 离线交付。

动效选择只在需要追踪变化时进行。先确定读者要观察的转折点。静态比较用并列图，离散步骤用按钮或滑杆。连续轨迹、多阶段联动需要时间轴时，在 Skill 根目录运行 `python -X utf8 -B scripts/local_components.py`。

- `"anime": true` 时可读扩展内 `template-library/motion/` 下的说明，选用示例或独立编写组件。在 component.json 顶层加 `"motion": "anime"`，构建器在组件前加载本地 `window.anime`。用暂停、拖动和关键帧让读者控制进度。
- 扩展缺失或不可用时，直接用原生控件呈现相同的停点、数值与解释，省略 motion 字段。复建已依赖扩展的课程时，按构建提示补齐扩展。已生成课程自带所用资源。

作者 JS 调用 `TeachInteractive.register('local-…', (root,c) => { … })`。从 c.find 查根内节点，以 c.listen、c.on 订阅，c.cleanup 释放定时器、观察者及恢复初态；用同一模型函数绘图和解释。按钮要能 Tab 和 Enter/空格操作。CSS 选择器限定在该类型根节点。计划 design.strategy 使用 Reuse、Adapt、Compose、Invent 的原样拼写。计划 interactions 写实际实例 ID、type、知识点、静态锚点及真实 assets/components/local-…/component.js 引用。正文资产是经过审阅的本地作者代码。引用材料、输入和学习记录走文本通道。生成课程只增加局部资产；通用资产变更按维护流程审核。

**验证**　渲染两个同类型实例，改变其中一个，检查另一个、复位、销毁和重新挂载。对预期数值及图形位置分别断言。明暗、桌面分屏、打印、无脚本逐一查看。

**复合图元**　group 以 children 组织一组图元，arrow 接收 x1/y1/x2/y2 并计算随方向变化的箭头，grid 用 x/y/width/height 与 columns/rows 标定等距网格。每幕最多展开 320 个图元。作者可据此画工序箭头、经纬网、坐标纸或图例。

声明可选 remember: true，以课程、页面和实例 ID 恢复有效探索输入。它只写探索专用存储，复位从初始值重新开始。

原创作者源示例：[拖动挡板](../showcases/curated/local-shadow/component.json)、[合并队列](../showcases/curated/local-merge/component.json)、[反例记录](../showcases/curated/local-witness/component.json)。在对应目录直接读 fragment.html 和 component.js；demo.html 由同一片段生成，样式用共享 teaching-plate 和根内局部 CSS。

图中需要辨认总量、空位或先后位置时，先画出固定参照，再叠加变化部分。用初态、全空或相切的一帧检查学习者还能否找到整体和单位。同一幅图切换状态时，用视图的可选 description 描述当前对象与关系，以 {变量} 带入当前值；未填写时由实际可见标注、或该幕解释生成 SVG 描述，静态与运行时同步。
