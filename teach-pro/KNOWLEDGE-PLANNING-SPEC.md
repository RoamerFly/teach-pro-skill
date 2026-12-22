# 知识依赖与教学计划

本规范用于生成正式课、补充课或多章节系统教程。专项答疑可直接解释；一旦形成 `lessons/*.html`，新课就随附计划。计划是教师的内部工作文件，不向学生展示审核过程，也不包含真实答案、聊天、密钥或私人画像。

## 工作次序

1. 确认目标、模式和来源版本，区分学习者自述、初学假设与已证实先修。
2. 提取概念，建立有向无环的先修关系，按依赖决定章节顺序。总览可预览整体，但不要求读者用未讲概念完成任务。
3. 为核心概念规划解释、必要术语、机制、中间步骤、完整示范、条件变化与实际用途。先写完整正文。
4. 选择能说明特定关系的图或探索互动，记录模型、输入、状态、输出及无 JS 静态替代。
5. 正文完成后编少量题目，逐项反查所需概念、操作和解题示范。优先补前置或示范，仍无法覆盖时删题或简化。
6. 按[作者入口](./AUTHORING.md)构建并取得严格结构报告，再实际通读、独立求解、验算并记录语义审核。参见[教学质量门禁](./TEACHING-QUALITY-GATES.md)。

## 整门课的起点

先将最终成果拆成几个能实际观察的动作。对每个动作追问，学员凭什么判断，需要什么更早的知识？检查不同主线如何汇合、哪些可以并行，哪些只供延伸。再从已有经验向前走，直到读者第一次需要一个陌生判断。把两个方向接起来。移除工具经验与职业标签，重读最早的定义，遇到还要靠后文才能理解的词或隐含经验就先示范它。

按[需求依据](LEARNER-PROFILE-FORMAT.md#从访谈推到首课)在作者材料记录 `intent`。首课可从作品、日常情境或原文直接开场，在读者首次需要判断时说明对象解决什么问题、各部分如何配合、先学这一步的理由和下一处用途。用一件完整例子自然串起这些内容，给关键中间判断和可核对的结果。可以预览术语，真正用于推理前再就近讲清。单个具体疑问直接示范。

整门课的路线写入首节正式课计划。单个问题写 `"course_entry":{"scope":"topic","level":"new","approach":"systematic"}`。覆盖多个阶段用 `path`，即使本次只生成第一课。以下字段与 `concepts` 同级。

```json
{
  "course_entry": {
    "scope": "path", "level": "new", "approach": "systematic",
    "stages": [
      {"id": "listen", "title": "听出旋律与伴奏", "capability":"听一小节，指出哪些声音随人声走", "requires": []},
      {"id": "chords", "title": "给旋律配和弦", "capability":"为同一旋律选一个合适的和弦并解释听感", "requires": ["listen"]}
    ],
    "first_decision":"#pick-voice",
    "orientation": {"object": "#hear", "relationship": "#together", "place": "#why-listen"},
    "bridges": [{"concept_id": "melody", "anchor": "#hum"}]
  },
  "stage_id": "listen"
}
```

- `path` 每个阶段用 `capability` 写出可以复述、判断或完成的动作。`first_decision` 定位首个陌生判断的可见带做正文，位于正式题前，可以和已有示范共用定位。每个阶段写明先学的阶段。首课从路线第一项进入，后续正式课用 `stage_id` 指向对应阶段。阶段可以有多课，路线中也可先列未来阶段。续课根据实际表现核实先修，课页存在只表示已经讲过。
- `level` 按目标领域选择 `new` 或 `familiar`。`approach` 默认 `systematic`，明确选了项目主线才填 `project`。从零系统学习在跟做或必答前，用三处可见正文解释对象、相互关系和当前位置。例如听熟悉的歌，分辨人声和伴奏怎样配合，说明先听出旋律如何帮助选和弦。结合实例讲，避免术语清单。
- 所有 `path` 首课对没有先修且未经核验的起始概念逐个给出 `bridges`。如让读者哼一段熟悉的歌，再指出哼出的音高走向。锚点指向该概念正式讲解之前的实际段落。项目主线也要先带着读者看懂首次操作。可直接复用讲授段落，保留一个连贯的开场。

## 先定课的边界

对每个新目标写下学习者的起点、一个可观察结果，以及从起点到结果最容易卡住的决定。若下一步引入新的先修、成功标准或另一套独立操作，就把它列为下一课或单独的小节，给出对应示范与承接问题。共享同一机制的术语放在一次操作中解释。先完成代表性的难点，再估算读解、操作和尝试时间。每节按实际目标定深度与预算，目录项数、固定分钟数和字数都不能替代讲解。

- 识别与解释（1–2）给相似对象和区分依据，让读者能辨别边界。
- 跟做（3）展示初始条件、为什么这样选、关键中间状态和可核对的结果。换一个条件说明原做法在哪里失效。
- 独立应用与迁移（4–5）让学习者在不同约束下作决定，讲清哪些依据沿用、哪些步骤改变，交代如何核实结果。可安排无评分的观察或设计任务，避免追加同型测验。

例如“理解比例并用比例分配”可先用两份不同总量的配方讲清比较基准。再把一份总量按给定比例分给两人，算出每份并核对总和。只换配方数字仍属同类示范。改成有最低份额的分配需要先讲清约束，再演示如何调整。

## 文件及版本

每页使用 `lesson-plans/<lesson-id>.json`，例如 `lesson-plans/0001-statistics.json` 对应 `lessons/0001-statistics.html`。稳定 ID、正式/补充编号和原保存键继续有效。新页的 `main` 标记 `data-teaching-plan="1.0"`；旧页不强制迁移。对一个新工作区使用 `--strict-plans`，防止生成者漏标记。无需新增数据库或依赖库。

契约见 [JSON Schema](./schemas/teaching-plan.schema.json)。字段采用以下约定：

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
| `budget` | `teaching_minutes`、`exploration_minutes`、`assessment_minutes`；必要时 `exception_reason`，必须说明用户要求或教学依据 |

`importance` 为 `core`、`supporting`、`optional`。深度 `1–5` 是本计划内的操作性层次：1 识别与定义，2 解释关系，3 跟随完整计算/操作，4 独立变式应用，5 综合迁移。写清对应动作，数字不能代替语义判断。题目所需深度不得高于正文实际已解释的深度；独立审核仍要逐步求解。

概念状态分别为 `planned` 计划、`introduced` 提及/简述、`explained` 达到所需讲解深度、`practiced` 实际练习、`verified` 已有适当学习证据。`explained` 记录讲授进度。浏览、操作滑块、单次点击和空答仅记录行为，升为 `verified` 需要相应的独立表现证据。`verified` 对应 `starting_point.verified` 中 `{concept_id, evidence, anchor}`，锚点指向公开、去标识的证据摘要，真实学习记录仍按原隐私规则保留；摘要的可靠性由教师审核。

## 锚点与先教后练

锚点写为当前页 `#vector-example` 或相对课程根目录 `lessons/0001-intro.html#vector-example`，不使用 `../`、外部 URL 或私人文件。定义、示范、来源说明、题目、互动及静态替代都必须实际存在且 ID 唯一。来源的外部原始 URL 写在公开来源说明里，由人工另行核验；机器不联网。

每道题的 `teaching_evidence` 是 `[{"concept_id":"vector", "anchor":"#vector-explanation"}]`。把首次讲解及对应证据放在题目前的正文里，答案区用于回顾和核对。`answer_example_anchors` 指向已示范的解题步骤，`transfer` 描述允许改变的数据或条件。必做题不能依赖选读。先前可靠掌握可豁免本课重讲，但仍须提供可追溯证据；机器仅检查引用，不评估证据真伪。

每个先修均声明为概念节点；当前课不重讲的节点可标为 supporting。系统精讲拆页时，允许引用已生成的更早正式课讲解，状态仍为 explained，不升级为已掌握；机器按稳定四位正式课编号确认先后，同编号补充页不推断先后。未来课、未生成课及没有可确认顺序的跨页引用须修复；有可靠先前掌握证据时可使用 verified。`concepts`、`chapters` 的数组用于表达计划，同页最终顺序以 HTML 锚点位置为准。概念和章节依赖各自校验 DAG。

`kind` 分为 `formal` 正式作答、`diagnostic` 可跳过诊断、`exploration` 可选探究。只有后两类同时 `required:false` 时允许探索未知前置，且页面要提供支架、明确用途、不计达标。所有作答任务耗时合并计入 assessment，不能靠改名规避预算。HTML 中每个 `data-quiz` 或 `data-exercise="open"` 区须有稳定 id 并映射到计划。带做示范不加作答标记。

### 核读教学深度

新写的完整示范指向具体带做段落。需要读者独立应用或迁移时，在对应章节用 `"variation_anchor": "#changed"` 定位改变条件后的讲解，保留原例供对照。引用的变式来自本页或先前正式课，在初始页面可读，位于作答区外。旧计划可沿用原字段。

构建报告的 `teaching_plan.depth_review` 按课页列出本地讲授的核心操作、正文块、示范、变式及复核原因。系统精讲、精读、私教和项目中的深度 3–5 已讲或已练内容进入检查。推导少于两种表述、节内可读正文不足三个不同块、锚点只含控件、多个决策共用单个示范、迁移缺少变式定位等会触发 `PLAN_DEPTH_REVIEW`。短图解、跨节带读或多步合段也可能触发。逐项对照实际问题和中间过程，充分时记录对应证据，欠缺时补讲或拆分后重建。拆段、复制、降低深度或填报时间都无法证明学会。

## 互动与预算

`interaction_id` 等于 HTML 的 `id`，`type` 等于 `data-interactive`。`model` 说明真实计算、教学模拟或有限预计算及其范围，固定文本切换按预设示例标明。`assets` 使用相对课程根的 `assets/…`，对应页实际引用这些本地文件。`static_anchor` 初始 HTML 可读，不能藏于 hidden、display:none 或关闭的 details。输入、复位、正常/边界/非法状态、计算输出和静态示范的数值一致性须实际运行确认。

初学系统精讲/文档深读默认时间参考 70/20/10（讲解及完整示范/主动探索/正式作答），合理范围约 65–80%/15–25%/5–15%。普通课正式题通常 1–3 道，综合任务通常 1 项；多章节教程末尾通常 3–8 道可选自测。短答疑不强制题目。考试训练及明确用户要求允许调整，写出例外并报告。超出建议时间比例/题数产生复核警告；预算少于所列题目总耗时为错误。

`scripts/check_course.py` 对带计划课同时给出 25% 题面/选项/解析字符量提示。可见文字比例只是启发式，公式、代码、图解及实际学习时间需要另评。不得刷字数、伪造互动或把独立作答改称带做示范。

## 命令

新课的 [作者构建命令](./AUTHORING.md) 已验证计划和课程结构。手工生成或修改已有页面时，使用[结构门禁命令](./TEACHING-QUALITY-GATES.md#结构门禁)复查。单独诊断计划时，在 Skill 根目录运行 `python -B -X utf8 scripts/check_teaching_plan.py "<课程目录>" --json`。

旧课无计划时仅 `PLAN_MISSING` 兼容警告；新页标记或严格模式缺计划为错误。现有计划无论页是否标记都检查，不能通过删标记隐藏坏计划。输出给出文件、JSON 字段位置、错误码和修复动作；退出码 0 代表结构通过、1 代表检测到错误、2 代表无法读取公开课程。`semantic_review` 始终为 `not_performed`，独立审核使用下述量规另记证据。
