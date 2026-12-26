# 交互教学

## 表达决策

把练习动作交给读者。辨别关系可切换视角。想改一处看结果，就让输入真正影响输出，保留原值对照。两步可以独立决定时，分步触发并展示中间状态。静态说明提供相同依据。

在 [关系索引](template-library/INDEX.md) 查一两个合适条目。可直接复用（Reuse）、改变表达（Adapt）、用同一状态联动多视图（Compose），也可[原创局部组件](template-library/extension/author.md)（Invent）。按贴合程度选择。计划里可用 design 写 strategy、observation、invariant 和可选 pattern_ids。正文就近说明看哪里、操作什么、怎样解释变化。注意[图解对照](template-library/anti-patterns/README.md)与[页面排版](HTML-OUTPUT-SPEC.md)。

变化的中间过程有教学价值时，用[可控动效](template-library/extension/author.md)。轨迹展示方向，拖动参数检验因果，暂停在转折点让读者预测下一步。图、数值与解说读同一个状态。离散事件按发生顺序切换，连续量按学科模型计算，缓动只用于视觉衔接。

## 实例契约

点击后让学习者在当前视野内看到结果。切换、播放和步进直接改变画面及选中态。通过 `c.on` 绑定的复位按钮标明 `data-action="reset"`，用 `data-reset-notice` 写明复位结果。其他结果不明显的操作，可在成功时派发 `document.dispatchEvent(new CustomEvent('teach:notice', {detail: {text: '已恢复初始视图'}}))`。弹窗操作在弹窗内反馈。耗时操作标明进度并防止重复提交，失败时给出可执行的下一步。区分填入记录、保存到浏览器和写入课程目录。

写清目标、输入、状态、输出、反馈与理解检查。课文就近说明操作和依据。可解释的本地模型驱动图表与数值，比较共用一把尺。边界和无效输入有反馈，可重试、回退或复位。

### 默认组件与扩展

`assets/interactive.css` 与 `assets/interactive.js` 提供局部实验台、控件、状态反馈、结果记录和四个可运行参考实现：`statistics`、`gradient`、`binary`、`annotation`。实例源在 [交互示例](./references/examples/interactive/README.md)。它们是可组合的参考，不是所有课程的固定结构。

### 阅读节奏与分步讲读

文本点读优先把`button[data-annotation]`放回原句，使用`data-annotation-ref="讲解id"`关联同一区域内的`data-annotation-note`。输出区保留`data-output="annotation"`，默认提示标`data-annotation-default`。原句、讲解均写入初始HTML，JS每次只联动一个短语与一段讲解；清除后回到默认提示，打印与无JS保留全部讲解。旧版data-annotation直接存文字仍兼容。Tutor与作业题干提取保留点读文字，原句与句旁讲解分别可追溯。

多步示范可用共享`walkthrough`组件：根元素声明`data-interactive="walkthrough"`；完整过程表或图中的按钮使用`data-walkthrough-go="步骤id"`，对应解释节声明唯一id与`data-walkthrough-step`，相应行或节点标`data-walkthrough-node="步骤id"`。主体用`.walkthrough-layout`、`.walkthrough-panels`；控件区用`.walkthrough-controls[data-walkthrough-controls]`并在初始HTML隐藏，提供previous/next/view/status四个`data-walkthrough-*`标记。入口按钮初始disabled，静态解释全部可见。示例见完整Agent课的worked-trace与梯度例的gradient-update。

完整过程、核心公式和决定性条件保持可见；当前步骤的讲读与对应位置联动高亮，支持任意回看、键盘前后选择和“展开全部讲读”。打印及无JS呈现全部步骤。可选`data-remember="true"`仅恢复讲读位置，存于独立探索键；点击与阅读状态不进入掌握判断。讲读无需强制作答或解锁下一步。

根元素使用稳定 `id`、`class="learning-lab"`、`data-interactive="名称"`；控件使用原生 label/input/select/button。专属逻辑在共享脚本之后加载：

```js
TeachInteractive.register('lesson-specific-name', (root, context) => {
  // context.find / on / output / safely 只操作本实例；更新真实模型后渲染。
  // context.report(text) 仅在学员主动提交时写入预声明的可见记录字段。
});
```

注册器支持同页多实例与重复挂载检测；所有元素查询限定实例根。使用固定逻辑和显式状态，不运行任意输入代码。专属图解的静态正文描述规则，供离线阅读、打印与 Tutor 教材提取。运行时临时反馈用于观察，学习者的解释单独收集。

## 探索、提交与恢复

- 探索参数和临时轨迹默认不写入正式作答。需要恢复探索时可设 `data-remember="true"`，组件通过 `context.remember(value)` 使用独立的课程/页面/实例键；恢复值先校验。当前统计组件支持此功能，其他组件从初始状态开始。
- 预测、解释、迁移和实验记录在初始 HTML 声明可见的 `textarea`、文本 input、select 或原有 quiz，使用稳定 `id`、`data-save-key` 与 label。沿用旧课原键。每个回答就地记录一次。
- 实验数据用可见只读 `textarea data-experiment-record data-save-key="..."`，学员点击“记录这次结果”后才写入。内容标明参数、结果和操作条件；预测与解释保持独立。`context.report` 触发原 `input/change`，接通浏览器副本、导出、同步及 Tutor 当前作答快照。
- 初始静态字段满足原有一次枚举机制；运行中改变图形或节点不引入新保存字段。单值保持紧凑，不保存全量轨迹；继续沿用服务64KiB请求体、64字段与单值30000字符上限。
- `teach:answers-cleared` 仅在确认清空后触发；清空正式回答与反馈，探索状态单独管理。`teach:answers-restored` 在文件恢复后触发，只刷新显示，不伪造新作答。

初始状态展示完整示范，控制、图形、数值和解释使用同一状态。按键和点击后在当前视野内反馈。检查无效输入、临界值、暂停、复位和键盘路径。阅读、选择和操作属于过程记录，独立解释与迁移另看[学习证据](LESSON-DELIVERY-POLICY.md)。

## 可直接复用的工作台

打开 [五种组件的可运行 HTML](./references/examples/interactive/components.html)，可复制一个完整 section 到对应知识段。每个实例独立指定 id，共用 interactive.js/css。输入用 data-input，读数用 data-output，按钮用 data-action，初始 HTML 写出默认结果与替代步骤。调整数据时同时复算静态值。

| 注册名 | 输入与模型 | 观察对象 |
| --- | --- | --- |
| parameter | x、a、b，选择 linear 或 quadratic | 同步调整滑块和数值框，比较图、代入式、结果与临界状态 |
| comparison | statistics 基准数列与替换末值 | 在同一尺度比较两列数据，并读出均值和中位数的变化 |
| matrix | 逐格输入 A、B 或展开原始数组；选择结果格核对来源与代入式；支持转置、外积、乘法、行归一化、异流配对及逐元素平方根投影 | 过程表、维度、数值代入与选中单元格 |
| stepper | data-step 声明已验证的轨迹、变量和代码行 | 逐步、回退、跳转、播放或暂停；静态段落保留完整过程 |
| dependency | data-node 按钮对应 data-node-panel 的稳定 id | 键盘选节点，观察输入、处理、输出及前置关系 |

动态插入实例后调用 TeachInteractive.mount(root)，移除前调用 TeachInteractive.destroy(root)。探索状态可按实例记住；只有明确提交的字段进入作答记录。

比较多个离散状态时，可以让一个选择同时驱动图形与解释。将每个状态的共同参数绑定到图元坐标与文字读数，再核对边界与静态替代，详见[图解原语](template-library/INDEX.md)。

连续输入、可见 SVG 标签、共享模型及局部注册的实际装配流程见[原语与扩展](template-library/extension/author.md)。多视图比较共用坐标尺度，探索操作独立于正式作答。
