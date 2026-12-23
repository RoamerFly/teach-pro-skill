# 从整门课程到课页

## 整门课的起点

先用学员原话写下想完成的事，分清这次要学的一步和最终要独立做到的事。再看学员已经会什么、哪里需要支撑。填法见[访谈与范围](LEARNER-PROFILE-FORMAT.md#从访谈推到首课)。

**横向找分支。** 按领域自己的问题查代表性教材或学员给的范围。每一支写清独有问题、判断依据、常用方法与产物。同一个成品的工序可以帮助理解协作，方向划分还要解释各自研究什么。核对共同基础、当代常用方法和分支的交汇点。

**纵向找先修。** 从每个预期成果倒推到第一个陌生判断。换一种典型任务试走路线，补上漏掉的方向。共同基础讲一次，依赖不同先修或需要独立示范的判断各有位置。短时间内可以分期，保留完整终点。

**从熟悉的现象到新概念。** 先让学员看见差异，再给名称和解释。某个词还要用另一个生词来解释时，退回可观察的动作。讲清哪些概念相互包含、并列或交叉，哪些环节彼此协作。移开例子，课名和目录仍能说明所学知识。再挑一个贴近学员目标的对象，把概念串起来。

### 首课计划

单一问题用 `"course_entry":{"scope":"topic","level":"new","approach":"systematic"}`。多阶段即使本次只写一课也用 `path`。以下为计划片段，示意字段和引用位置，替换为实际能力、阶段及正文锚点。

```json
{
  "course_entry": {
    "scope":"path", "level":"new", "approach":"systematic",
    "stages":[
      {"id":"identify","title":"辨认对象","capability":"指出区分两类对象的依据","requires":[]},
      {"id":"select","title":"选择方法","capability":"条件改变后，选出相应的方法并给出理由","requires":["identify"]}
    ],
    "orientation":{"object":"#object","relationship":"#relation","place":"#place"},
    "bridges":[{"concept_id":"term","anchor":"#observe"}],
    "first_decision":"#worked"
  },
  "stage_id":"identify"
}
```

- `level` 随目标领域基础选 `new` 或 `familiar`。`approach` 取 `systematic`，有明确的项目主线选择时用 `project`。
- `path` 的 `stages` 按先修排序。每阶段给可观察的能力，允许多课与未来目标。首课进入首阶段，后续正式课用 `stage_id` 对应阶段。
- `bridges` 只列 `prerequisites` 为空且待核实的起始概念，每项一次，锚点指向解释前可观察的现象。后续概念的过渡写在正文里。
- `first_decision` 指向题前第一次完整带做的判断。零基础系统学用 `orientation` 分别定位对象、关系与本课位置。

### 领域全貌与案例边界

学整个领域或综合能力时在 `course_entry` 加 `landscape`。限定单项的多阶段学习用 `focused`。首页与路线按计划显示问题与阶段，引用可公开的教学内容。

| 字段 | 对应材料 |
| --- | --- |
| `areas` | 每个主要方向一项 `{"name":"方向名","question":"这个方向能解决的独有问题","stages":["阶段ID"]}`。覆盖全部主要方向，各阶段都有归属，基础或综合阶段可以共享。按实际领域拆分，两个不同方向是结构下限。分阶段的 `capability` 交代实际学什么、学到哪一步、怎么检验。 |
| `overview` | 首个陌生判断前，解释主要方向各自面对的问题与共同基础，读者能把一个新问题放回相应方向。`orientation.relationship` 讲清本领域的概念关系；两者可共用确实同时讲清这两件事的材料 |
| `contrast` | 对同一对象换个问题或改变一项条件，讲清为什么判断依据随之改变。确需另一个对象时，指出原例无法看出的边界。零基础系统入门时和 `overview` 一起放在 `first_decision` 之前。已具基础或项目主线可以在主示范后再对照 |
| `transfer` | 在 `first_decision` 与对照之后，示范哪些判断能带走、哪些条件会改变方法，回扣后续方向。可以复用变式，另出题按教学需要决定 |
| `later` | 可选，说明范围之外的延伸方向、推迟理由与适合进入的时机 |

三个锚点分别指向独立、初始可见的段落。

**零基础系统学领域**（`field + new + systematic`）另需核对以下三件事。

1. `course.json` 顶层 `subject` 写学员使用的领域短名，省略时取整门标题。课程标题和首课标题均含该名称。首课接上能回答的基础问题，局部案例放在相应小节。
2. `landscape.foundations` 复用 `concepts`，例如 `[{"concept_id":"term","distinction":"#compare"}]`。用 `explained` 或 `practiced` 的概念，先在 `teaching_anchor` 解释，再在独立段落辨析相近含义。多个概念可共享一段辨析。
3. 每个当下介绍的方向以 `intro` 定位讲解或表格行。并看至少两个方向，各有内容，涵盖首阶段全部方向。其余方向可用 `defer` 说明需要先学什么。已有讲解可兼任定位。

正文读序为对象和基础、方向与关系、对照，随后用独立段落 `orientation.place` 说明今天为什么先学这一项，再进入 `first_decision` 和 `transfer`。将术语定义、概念辨析和各方向的介绍放在定位段之前。按学习顺序写正文，锚点仅用于回查。

## 课页字段

作者目录的 `lesson-plans/<id>.json` 对应输出 `lessons/<id>.html`。计划字段见 [JSON Schema](./schemas/teaching-plan.schema.json) 和[可构建的小课](references/examples/recipe-ratios/lesson-plans/0001-scale-a-recipe.json)。

| 字段 | 内容 |
| --- | --- |
| `schema_version`, `lesson_id`, `page` | 当前版本 `1.0`、稳定 ID、相对于课程根目录的课页路径，三者与计划文件名一致 |
| `mode`, `goals`, `delivery` | `systematic` 系统精讲、`deep-reading` 文档深读、`long-term` 长期私教、`qa` 专项答疑、`exam` 考试训练、`project` 项目实践；目标数组；可选 `multi-chapter` 标记长教程 |
| `starting_point` | `assumptions` 初学假设、`self_report` 用户自述、`verified` 有证据的先修分别存放；未知保留未知 |
| `sources` | 每项 `source_id`、`version`、课程内来源说明 `anchor`；说明中列原文章节/页/公式/图表及来源与教学示意的边界 |
| `concepts` | `concept_id`、`name`、`aliases` 中英文名称/别名、`importance`、`prerequisites`、`depth`、`status`、`teaching_anchor`、`source_ids`、`examples`、`visualization` |
| `chapters` | `chapter_id`、`anchor`、`question` 本章问题、`depends_on`、`concept_ids`、`reasoning_chain`、`worked_example_anchors`、可选 `variation_anchor`（变式或条件变化的可见正文）、`boundaries`、`transition` |
| `exercises` | `exercise_id`、`anchor`、`required_concepts`、`required_depth`、`operations`、`teaching_evidence`、`answer_example_anchors`、`transfer`、`required`、`minutes`、`kind` |
| `interactions` | `interaction_id`、`anchor`、`concept_ids`、`type`、`inputs`、`model`、`states`、`expected_output`、`static_anchor`、`assets` |
| `budget` | `teaching_minutes`、`exploration_minutes`、`assessment_minutes`；必要时 `exception_reason`，写明相应的学习需要 |

`importance` 取 `core`、`supporting`、`optional`。深度 1 识别、2 解释关系、3 跟做、4 独立变式、5 综合迁移。按真实任务写清动作。答题所需深度以课内讲解或学员的可靠证据为上限。

`planned` 计划、`introduced` 提及、`explained` 讲授、`practiced` 练习、`verified` 已有对应表现。后者在 `starting_point.verified` 给 `{concept_id,evidence,anchor}`，链接去标识的证据摘要。原始记录留在私人工作区。

## 锚点与先教后练

稳定 ID 唯一。引用当前页 `#example` 或先前正式课 `lessons/0001-intro.html#example`。同页按正文实际顺序，跨页按正式课四位编号确定先后。同编号补充课的先后需另行核实。先修也声明概念，沿用前课讲授可标 `supporting` 与 `explained`。

每道题在 `teaching_evidence` 用 `[{"concept_id":"term","anchor":"#meaning"}]` 定位题前必读讲解。`answer_example_anchors` 指向完整示范，`transfer` 写清可变条件。`variation_anchor` 定位可读的示范变式，置于作答区外。练习分类与耗时见[练习](EXERCISE-FORMAT.md)。

`interaction_id` 对应 HTML 的 id，`type` 对应 data-interactive。`model` 说明计算或预设范围，`static_anchor` 指向独立可读的解释。交互实现见[组件约定](INTERACTIVE-TEACHING-SPEC.md)。

### 核读教学深度

构建报告 `teaching_plan.depth_review` 提示需要回看原文的核心操作。看读者能否跟着走完每一个新判断、条件改变时能否看出区别。短图解或合并讲解也可能触发提醒，充分时指出对应步骤，有跳步就补讲或拆课。[交付检查](TEACHING-QUALITY-GATES.md)聚焦实读与操作。
