# 第四阶段实施记录

基线 b3f5b5b，课程外壳、作答键、Tutor 和六种教学模式沿用。实施前在新目录构建了 statistics、report、gradient、binary、english，五门课程均通过原严格检查。

|需求|实现入口|验收方式|
|---|---|---|
|共享语义与旧课表现|style.css、interactive.css/js、lesson.html|同一旧课对照截图、矩阵坐标及键盘操作|
|可组合场景|learning_views.py、scene_v2.py、learning-view.js/css|同一模型的静态示范与实时 SVG、连续及离散控制、非法表达式|
|局部扩展|render_planned_course.py、local_components.py|隔离作者目录、正式检查、双实例与销毁|
|开放参考|template-library、design_patterns.py|索引引用检查、可打开预览、无匹配时原创|
|泛化与兼容|evals、tests、upgrade_assets.py|核心哈希、陌生主题、旧课升级及回滚、桌面及手机截图|

## 实现与适用范围

**P0 · 共享层和运行时。** 原有课程继续读取自己的资产快照。升级共享 CSS 后，旧矩阵的行列标题、当前格、轨迹、参照线和读数遵循共同的视觉语义。新课可组合正文栏、宽图、侧注、公式行和并列比较。v2 输入支持连续量、布尔值、选项和预设；依赖排序、惰性条件及有限算术把同一次输入传到多个 SVG、标签和读数。分组、网格、定向箭头会编译为相同的基础图元；编译器检验尺寸、预算、引用和表达式。预设的静态示范直接进入 HTML。保留 v1 离散状态读取路径。

**P0 · 原创扩展。** 作者用局部 component.json、fragment.html、component.js 和可选的局部 CSS 描述一个类型，以正文标记声明实例，构建器核对名称、资源路径、重复 ID 和静态内容，随后逐页引用。生命周期沿用 TeachInteractive.register、mount、destroy。复杂组件仍需审阅作者代码；资源路径检查与教学计算正确性各有独立测试。局部运行不使用远程脚本和学习者执行环境。纸编课程给出了完整可改造的工作示例。

**P1 · 选择与参考。** 16 个可检索模式，覆盖过程、连续量、结构、公式与数据、时间情境和边界比较。8 个离线交互预览各配同源声明、读图任务、独立算例与跨主题适用条件。反例库附比例尺失配的可打开对照。无匹配查询返回 Invent 作者入口。正式教学用课文和带做示范建立理解，小量习题对应所学知识；书信课程采用两封完整短笺对读。

**P2 · 维护。** 提供可重复的预览构建、路径与依赖检查及版本化声明。课程组件由作者独立存放，晋升共享库沿用维护者审查流程。本轮未提供自动提名或自动晋升服务。

## 获取和迁移

从统一开发包导入 teach-pro/，历史发行号沿用 1.2.2。新课用 scripts/render_planned_course.py 构建到新目录。旧课先运行 python scripts/upgrade_assets.py COURSE 预览，再加 --apply 更新共享资源。返回的 backup 标识可配合 --rollback 恢复。已有静态课程需要新增原创交互时，另行编写对应课节作者材料。共享样式升级与课程内容重生成可独立执行。

[运行示范入口](teach-pro/template-library/showcases/index.html) · [局部扩展协议](teach-pro/template-library/extension/author.md) · [四个独立作者目录](evals/phase4-authors) · [测试和截图](TEST-REPORT.md)
