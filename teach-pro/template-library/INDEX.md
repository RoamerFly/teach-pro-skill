# 按学习难点寻找表达方式

写新课、精读材料、专项讲解或续课时，先说清学生要观察什么、哪些量保持不变、改变一个条件会看到什么。当一句解释和一个带做算例已足够，直接使用正文。需要视觉辅助时，在 [能力索引](manifest.json) 按关系或目标选读条目。命令 `python scripts/design_patterns.py contrast` 只查询元数据。没有结果可直接设计。

复用保留合适的机制；适配可换布局、尺度和图形；组合让多个表示共用状态；自主设计从对象和操作出发。每次写明选择理由、静态替代和核验结果，放在作者材料里。主工作流继续使用教学计划的知识点、章节与互动锚点。

## 从原语到局部场景

共享交互已有参数计算、矩阵、步进和文本标注，详见 [交互契约](../INTERACTIVE-TEACHING-SPEC.md)。新增的离散状态场景将几何、控制和文字解耦。图形角色 context 使用虚线，current 使用实心，result 使用实线；状态名称和解释同时传达意义。正文连续阅读，主图单独成组，窄屏控件自然折行。复用语义色时继承正文的 accent、muted、text 和 surface。

将 [折页数据](showcases/hinge.json) 复制到作者目录 `views/0001-lesson/fold.json`，正文在对应知识点旁写 `<!-- learning-view: fold -->`。计划 interactions 增加 type 为 scene 的条目，id 与 anchor 对应 view-fold，填写实际知识点、独立正文 static_anchor、状态、输入、预期结果及 assets/learning-view.js 和 assets/learning-view.css。用正常作者渲染命令构建。续课可以在独立输出目录构建新增页，再按原续课流程追加其页面、计划和所用共享资产。

旧版 V1 折页示范的每个状态有 name、explanation 和可选 values。共享 geometry 或单态 geometry 接受 rect、line、circle，各自使用标准 SVG 数值属性，坐标在 0–100 之间。字段可为常量、变量名或三元数组，例如 `["+",20,["*",2,"length"]]`。解释中的 `{length}` 从同一份状态取数。初始状态位于首项，点击其按钮可复位。关闭脚本即可一次读完全部状态。连续输入可直接选用 v2 或已有参数实验；解释分歧可使用引文和并列解读。

## 观察与验收

先核对初始状态、一次有意义变化和边界的输出，再检查图元坐标与相邻解释。默认裸数据编辑框可换成具名预设；一条无单位的曲线应标明量纲；重复的按钮若只改变颜色，应补上随条件变化的知识对象。在桌面分屏和浏览器缩放时检查文字、键盘焦点和图例，打印时应可读出全部关键状态。操作记录与掌握证据各自保存在合适的位置。

新设计先留在课程目录。经维护者授权，移除私人材料、查重、核对来源许可，用第二个领域复现后再更新索引与版本；已有课程保留原资源。

## 用一个机制开始改造

在索引中搜“空间投影”“有序归并”或“证据与反例”，或按英文标签查询。带 curated 的条目直接指向组件的作者说明。先看其中的目标、三个状态与迁移条件；需要编写组件时再打开同目录 demo.html 和源码。把所选 local-* 文件夹复制到课程作者目录 components/ 下，在正文插入对应实例标记即可。其他主题也可以根据需要原创。

## 单独选择构图

同一个教学模式可以用不同构图。在 V2 声明中选用 composition：figure 用于看单一主图的变化；paired 把共用状态的多个视图并排；annotated 把解释贴在图旁；inline 让小图穿插在段落间。窄空间会沿阅读次序堆叠。构图是可选项，旧声明按视图数量取默认值。需要直接拖动对象、改变拓扑或呈现特定材料时，可以自行实现局部组件。

## 设计入口

[离线精品图解](showcases/index.html) · [读图与改造说明](showcases/README.md) · [声明与原创组件](extension/author.md) · [错误尺度前后对照](anti-patterns/scale.html)。

先确定观察对象，按知识关系检索，例如 `python scripts/design_patterns.py interval boundary`。只读取命中的一两个条目。需要改几何或生命周期时再看对应源码。宽图、正文栏、图旁注、公式推导、时间轴、同尺度并列使用 style.css 中的 wide-stage、prose-column、figure-note、formula-step、teaching-timeline、figure-pair；旧实验控件与读数沿用 interactive.css。图形颜色用 ink-primary、ink-result、ink-alternate；文本标签、虚实线或形状同时传达状态。没有合适模式时直接按作者协议设计。
