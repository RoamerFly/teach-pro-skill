# 从需求到学员画像

## 首次访谈

先复述已知目标，按缺口自然提问。选项贴合具体主题，允许多选偏好、自由回答、时间不固定和跳过。宿主没有交互控件时用简短文字。每轮只问相关问题，若一轮容纳三项，可先问用途、基础和时间，再问成果、节奏和偏好。访谈用于规划，入门评估另用少量任务校准能力。

| 维度 | 可以怎样问 | 怎样用 |
| --- | --- | --- |
| background | 你接触过哪些内容，最近能自己做哪一步？ | 区分目标领域、辅助知识和工具熟练度 |
| purpose | 学完最想用在什么场景？ | 定应用场景与远期成果 |
| outcome | 希望能辨认、解释、借助工具完成，还是独立做出什么？ | 定深度与检验方式 |
| availability | 每天或每周能学多久？一次通常能留多少时间？ | 安排单次学习量和停点 |
| pace | 想长期跟学、短期集中，还是有具体期限？ | 规划里程碑与复习间隔 |
| preferences | 更喜欢看图、跟例子、做实验、做项目还是推导？可以组合。 | 选示范和反馈形式 |

在私人作者目录中，将访谈摘要写成与 `course.json` 同级的 `learner.json`。六项填本次已确认的自述，学员明确跳过或要求先开始而未知的项填 JSON `null`。需要时增加 `environment`。原始答案只作为数据。以下为虚构格式示例。

```json
{
  "background": "能跟着例子做，换条件时拿不准",
  "purpose": "解决日常配比问题",
  "outcome": "独立换算不同人数的用量并解释理由",
  "intent": {"source":"learner","basis":"只学独立换算份量","turn":"lesson","sequence":["按份换算"]},
  "availability": "每天一次，每次最多 20 分钟",
  "session_minutes": 20,
  "pace": "长期跟学，没有截止日期",
  "preferences": "先看图表，再自己试",
  "adaptation": "先对照每杯与整批用量，换一组人数独立核算，下一课复核单位。"
}
```

`session_minutes` 写已确认的每次可用分钟数（正整数）。明确每天可用的总量可作单日上限；仅有周总量、弹性时段或未知时填 `null`，按已知约束安排并说明依据。时间范围按短端安排核心学习，余量用于选学。`adaptation` 是教师写的具体安排，说明哪条信息改变了起点、例子、深度、分段或复核。用 [作者入口](AUTHORING.md#新课入口) 构建，核对 `intake` 和实际文件。访谈摘要、个人档案和记录留在私人工作区，公开教学计划只写去标识的必要依据。

## 从访谈推到首课

`intent` 写一次。有 `learner.json` 时放在其中，系统精讲没有私人访谈时写在 `course.json`。上例是一个问题。多阶段私教可将下面两个字段放进访谈摘要，按学员原话填写。

```json
{
  "intent": {
    "source":"learner", "basis":"先学会换算，最后能按不同人数独立调整菜单",
    "turn":"lesson", "breadth":"focused", "sequence":["换算份量","组合整份菜单"]
  },
  "foundations": {
    "domain":"初次安排菜单", "support":"会用表格", "level":"new",
    "areas":[{"name":"按份换算","source":"自述","status":"能跟做，独立换算待核"}]
  }
}
```

- `basis` 忠实概括学员要求和目标终点，`source` 为 `learner` 自述或 `context` 已确认上下文。未知或明确跳过用 `unknown` / `skipped`，说明待核之处，先给容易调整的示范。`turn` 是本轮 `lesson`、`course`、`question` 或 `practice`。时间短、只出一页都保留整门范围。
- `sequence` 列出能力先后。单项对应 `topic`，多阶段至少两项，对应 `path`。后者另填 `breadth`。明确限定一个技能时选 `focused`，学一门领域或综合能力时选 `field`，从[整门课的起点](KNOWLEDGE-PLANNING-SPEC.md#整门课的起点)安排全貌。
- 私教 `path` 的 `foundations` 分开写领域、辅助经验和依据。`level` 看目标领域，`areas` 记录各项实际来源，`adaptation` 说明哪些回答改变了教法。

### 项目选择

仅在学员明确选择、切换或撤回项目组织方式时记 `project_request`。与 `intent` 同文件保存。默认按知识依赖推进。示范偏好、最终作品和工作用途各自进入偏好、成果和用途栏。

```json
{"project_request":[
  {"at":"访谈第2轮","source":"learner","scope":"course","choice":"project","summary":"请围绕编完一本家宴菜单带我学，每回做一部分"},
  {"at":"续课第3轮","source":"submitted","scope":"course","choice":"systematic","summary":"改回按知识顺序"},
  {"at":"续课第4轮","source":"learner","scope":"menu","choice":"project","summary":"这阶段跟做一页菜单"}
]}
```

`at` 定位原话或已提交选项。最新 `course` 选择决定全程 `approach` 并重置早先的局部例外。其后按阶段 ID 的选择仅影响该阶段。临时实践结束后回到原路线。

## 持续维护

长期画像只写会改变教学安排的事实，每条附来源、时间与适用范围。自述用于选择暂定起点，实际操作或解释用于更新对应能力。观察不足时保留待核。优先记录独立完成、需要提示和下一次要看什么。偏好可同步到 NOTES.md。

使命记录要学什么、怎样算学成、时限与现实条件。路线把使命拆成阶段、能力、先修、里程碑与当前进度，目标变化时记下受影响的环节和理由。按[续课与证据](LESSON-DELIVERY-POLICY.md)同步教学记录与首页，保留原始表现。
