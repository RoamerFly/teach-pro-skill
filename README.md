# 学途智伴 · Teach Pro

**1.3.2 正式版**　[下载安装包](https://github.com/RoamerFly/teach-pro-skill/releases/download/v1.3.2/Teach-Pro-1.3.2-skill.zip) · [全部功能与用法](https://github.com/RoamerFly/teach-pro-skill/releases/tag/v1.3.2) · [已有课程升级](#已有课程升级)

学途智伴是一套自适应教学 Skill。说出想学的主题，教学 Agent 会根据你的基础设计路线，生成带图解和实验的网页教材。下次继续时，它会读取本地作答和疑难记录，安排新课或补讲。

学途智伴以 [mattpocock/skills](https://github.com/mattpocock/skills) 中的 [teach Skill](https://github.com/mattpocock/skills/tree/6f7f7831a625f040a8e06a0e7954826b87ce775a/skills/productivity/teach) 为基座，沿用目标驱动、逐课生成 HTML 和根据学习记录续课的思路。我们根据**入门诊断、先修知识和实际作答**安排课程，用正式课推进主线，用补充课讲透难点，并实现了**可扩展的交互实验、本地作答同步和课内 AI 答疑**。

**改写规模**　将 1.3.0 的 24 份教学规则文档与基座逐段对照，按正文字符量加权估算，**74.7% 新增、22.2% 实质改写、3.1% 语义保留**。翻译和同义改述计入保留。另有 15 份运行层源码，共 6,259 行，单独统计。[逐项对照与复算方法](./evals/records/2026-12-12-upstream-content-comparison.md) · [1.2.2 历史对照](./evals/records/2026-12-04-upstream-content-comparison.md) · [上游 MIT 许可](./teach-pro/UPSTREAM-LICENSE)

**1.3.2 更新**　Windows x64 课程可自带 Python，换机后完整解压即可启动。启动器会跳过已失效的旧环境，修复 `No Python at` 报错。[已有课程如何迁移](#已有课程升级) · [查看更新说明](./docs/releases/1.3.2.md)

## 在线体验 · 认识 UI 组件与交互设计

**[从课程首页开始](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/)**　19 节正式课、67 节补充课，531 个中英文术语与用法条目（含 24 组组件库实例）。先看一个操作怎样改变界面，再看图认名，把选中的例子组合成一段 AI 开发需求。

[![课程首页，按想实现的功能搜索，或从场景卡片进入正式课](./docs/handbook/studio-home.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/)

**[第 1 课 · 按钮](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0001-actions.html#try-actions)**　试试分裂按钮和菜单按钮，看看点左侧是直接保存，还是展开选项。点「遮住术语练习」试着自己说出组件名，点「复制给 AI」带走开发例句。

[![第一课的分裂按钮、菜单按钮和图标按钮，配有用途和开发例句](./docs/handbook/studio-words.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0001-actions.html#basics)

**按钮怎么说给 AI？** 第 1 课用 12 个例子讲常用按钮，另有 5 节补充课、36 个例子。按需要选读[操作入口](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0001-s01-commands.html#try-commands)、[外观与材质](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0001-s02-looks.html#try-looks)、[状态与防误触](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0001-s03-safety.html#try-safety)、[动效反馈](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0001-s04-press.html#try-press)或[组件库对照](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0001-s05-libbuttons.html#try-libbuttons)。例如，给「开始阅读」换成玻璃表面，切到暗底，选圆角矩形，再复制这组需求。

[![按钮外观实验室，切换表面、轮廓与背景并生成当前组合的描述](./docs/handbook/studio-looks.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0001-s02-looks.html#try-looks)

[按专题选读](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/#focus)　想做一款桌面编辑器，可以先试[拖动标题栏](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0011-s03-chromearea.html#try-chromearea)，再试[拆分编辑器](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0005-s03-editorgroup.html#try-editorgroup)。要做复杂工作台，可以从[树形表格](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0008-s03-treegrid.html#try-treegrid)、[甘特图](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0008-s05-schedule.html#try-schedule)或[节点编辑器](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0016-s04-nodeflow.html#try-nodeflow)入手。

| [水纹与折射](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0014-s07-warp.html#try-warp) | [输入框样式对照](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0003-s04-libinputs.html#try-libinputs) |
| --- | --- |
| [![移动滑杆对比波纹尺度和字形扭曲](./docs/handbook/studio-focus-warp.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0014-s07-warp.html#try-warp) | [![四套开源组件库在名称冲突时的输入框实拍](./docs/handbook/studio-focus-libinputs.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0003-s04-libinputs.html#try-libinputs) |
| 把位移调到零，再调高。观察字母边缘怎样弯曲。 | 切到名称冲突，比较红框、错误文字和图标。点选样式后可跳到开发例句。 |

对照课使用 Ant Design 5.27.6、Material UI 7.3.4、Element Plus 2.11.5 和 Bootstrap 5.3.8 的浏览器实拍。共 6 类任务、48 张状态图，可离线切换。每课附组件文档。

[按主课查找全部补充课](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/#supplements)　副课按知识量分配。想描述一个界面，可以从[导航样式](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0005-s02-navforms.html#try-navforms)、[卡片结构](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0007-s02-cards.html#try-cards)或[界面风格图鉴](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0014-s03-styles.html#try-styles)开始。

| [14.1 渐变样式](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0014-s01-gradients.html#try-gradients) | [15.2 液态与形变](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0015-s02-liquid.html#try-liquid) |
| --- | --- |
| [![切换五种渐变路径，移动色标观察过渡位置](./docs/handbook/studio-lab-gradients.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0014-s01-gradients.html#try-gradients) | [![调节液面高度并切换软团外框，比较两层运动](./docs/handbook/studio-lab-liquid.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0015-s02-liquid.html#try-liquid) |
| 试试把线性渐变换成锥形渐变，观察颜色如何绕中心排列。 | 调到 42%，切换软团并播放。留意外框、液面和读数分别怎样变化。 |

| [第 11 课 · 退出交互](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0011-windowing.html#try-windowing) | [第 15 课 · 微交互动效](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0015-motionlab.html#try-motionlab) |
| --- | --- |
| [![模拟关窗，选择隐藏、退出或取消，比较下载进度](./docs/handbook/studio-scene11.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0011-windowing.html#try-windowing) | [![在时间轴上对比缓出和弹簧回弹，观察圆点是否越过终点](./docs/handbook/studio-scene15.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0015-motionlab.html#try-motionlab) |
| 选择隐藏，模拟经过一秒，再从托盘恢复。 | 拖动时间轴，比较哪种效果适合精确刻度。 |

还可以试试[抽屉与模态框](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0006-overlays.html#more)、[对话分支与停止生成](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0018-assistant-ui.html#try-assistant-ui)和[批量改名与部分失败重试](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0019-handoff.html#try-handoff)。

截图来自 Chrome 实际运行页面。操作在网页内模拟，示例不会修改你的文件。在线版支持浏览器作答和组合需求，离线课程包另有本地同步与可选课内答疑。[查看展示源码](./example/showcase/modern-ui-ux-handbook/)

## 用途与价值

**六种学习方式，一个安装包。** 从零系统学习、逐章精读文档、长期跟课、解决具体疑问、备考训练和项目实践都可以直接用自然语言发起。课程把图解、参数实验、练习和课内答疑放在一起，下一次学习可以接着本地记录继续。

课程面向 Windows、Linux 和 macOS 桌面浏览器。全屏阅读时可收起目录与顶部工具栏，左右分屏时可一边看讲解一边操作。支持浏览器缩放、键盘操作和深浅主题。[查看功能基线的实测环境与验证范围](./docs/releases/1.2.3.md)。

系统学习需要持续回答：已经能够完成什么、哪些问题尚未解决、下一步应该学什么。课程、笔记、练习与 AI 对话分散时，学习者还需自行整理进度、重建上下文和安排课程。

学途智伴将评估、逐课讲解、作答与续课组织在同一个课程工作区，让下一次教学接着上一次的实际表现推进。

- **接续学习**：本地保存目标、课程状态与学习记录，新会话读取后继续教学。
- **按表现安排下一步**：结合解释、应用、迁移和疑难调整目标、难度与练习支架。
- **主线与难点协同**：正式课推进新目标，独立补充课处理具体难点，分别记录。

学习者主要负责阅读、作答和提问，教学 AI 维护路线与进度，减少反复说明背景和自行编排课程的负担。

## 工作流程

访谈与评估确定起点，网页课程承载讲解与练习，本地记录连接前后两次教学。学员请求继续时，教学 AI 读取作答与疑难，安排下一节正式课及按需补充课。

![学途智伴工作流程架构：学员、教学 AI、网页课程、本地学习记录与续课相互连接](./example/showcase/assets/workflow.png)

Skill 提供教学规则、模板与本地工具；宿主教学 AI 负责生成与续课，课内答疑模型负责当前课的讨论。

## 核心特性

例如，学员能说出“托盘菜单”，却把“隐藏窗口”和“退出应用”混为一谈。续课时可以用[下载器关窗演示](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0011-windowing.html#try-windowing)核对任务进度，再进入暂停、重试和断点续传。

- **自适应教学**：建立学员画像与学习路线，依据学习证据选择下一课。
- **主线与补充**：每次续课推进一节正式课。同一课可配多节补充课，按独立难点和扩展主题安排，作答与聊天分开保存。
- **完整课节**：以一项核心能力串起机制、推导、完整示范、交互和应用。[安全Agent循环示范](./teach-pro/references/examples/agent-loop/README.md)。
- **图解教学**：根据知识关系选择静态图、参数实验或逐步演示，可复用、改编、组合已有组件，也可为当前课程编写专属组件。
- **交互式理解**：参数实验、逐步演示、对照与原文标注服务不同知识；支持回退、复位和静态讲解。题目旁一键打开作业弹窗，作答状态自动更新。[运行交互样例](./teach-pro/references/examples/interactive/README.md)。
- **舒适阅读**：居中单栏与连续阅读背景，穿插图解、代码和局部交互；同色系导航、顶部与正文建立层次，侧栏和顶部可独立收起，返回与换课保持状态。
- **资源导学**：精选一手阅读与视频，标明学习位置、用途和任务。
- **本地学习记录**：自动保存作答、疑难与聊天，供课程生成 AI 参考。
- **课内 AI 答疑**：冻结标题栏一键打开大弹窗，紧凑输入、真实流式回复、多轮交流与 Markdown 排版。

## 快速开始

### 安装 Skill

下载 [1.3.2 正式安装包](https://github.com/RoamerFly/teach-pro-skill/releases/download/v1.3.2/Teach-Pro-1.3.2-skill.zip)，解压后将包含 `SKILL.md` 的完整 `teach-pro/` 目录导入支持 Skill 的 Agent，或复制到宿主指定的技能目录。启用后显式调用“学途智伴”。升级前请备份原 Skill 和课程目录。

**快速安装**

在支持 [Skills CLI](https://github.com/vercel-labs/skills) 的 Agent 环境中，安装 Node.js 22.20+ 后运行：

```sh
npx skills add RoamerFly/teach-pro-skill --skill teach-pro
```

按提示选择目标 Agent，默认安装到当前项目。

**让 AI 帮你安装**

也可以向具备文件操作与命令执行能力的 AI 发送：

```text
帮我安装“学途智伴”Skill 的当前统一版，仓库地址是 https://github.com/RoamerFly/teach-pro-skill，技能目录是 teach-pro/。请安装到当前 Agent 的技能目录，并确认可以识别和调用 teach-pro。
```

### 创建课程

在对话中选择“学途智伴”技能，直接说出想学的内容：

```text
我想学习大学课程：高等数学。
```

只给出学科时，Skill 会询问影响起点的目标与基础；明确要求从零系统讲懂时，直接交付连贯教程。已有明确目标和基础时，也可以一并说明。

在课程网页中学习、作答和提问；需要继续时，回到课程工作区请求下一课。教学 Agent 会读取已同步的学习记录，处理疑难并调整后续课程。

### 运行课程

**Windows x64 便携课程**包含 `.teach-portable/`，完整解压后就能启动。换机时带上该目录，跳过依赖原电脑路径的 `.teach-runtime/`。旧课可用[便携环境工具](./teach-pro/AUTHORING.md#换机与离线启动)补齐。系统版课程需要 Python 3.10+。

| 平台 | 启动方式 |
| --- | --- |
| Windows | 双击 `start-course.cmd` |
| macOS | 双击 `start-course.command` |
| Linux | 运行 `sh start-course.sh` |

启动后，作答和聊天会保存到课程目录。直接打开 `index.html` 可静态阅读；自动文件保存与 AI 答疑需要本地服务。

## 更多课程示例

[在线课程与操作演示](https://roamerfly.github.io/teach-pro-skill/) · [课程构建与验收](./teach-pro/AUTHORING.md)

[校园消费统计自适应案例](./teach-pro/references/examples/statistics-adaptive/README.md)展示同一首课的两组模拟作答，以及对应的支持调整与正式／补充交付。在 Skill 根目录运行 `python scripts/build_adaptive_example.py <新目录>`，即可查看完整图解、练习、资源导学和决策依据；这是可复现教学案例，不是模型现场生成。

[比赛 Demo：智鉴 Agent](./example/agent-security/README.md) 包含入门评估、三节正式课、一节关联补充课、一手阅读中心与统一模型设置。展示主线推进、按需补充与本地学习记录的衔接。

```sh
git clone --depth 1 https://github.com/RoamerFly/teach-pro-skill.git
cd teach-pro-skill/example/agent-security
```

随后使用对应平台的启动器打开课程。示例采用合成学习场景，内容经人工校核。

[高等数学课程示例](./example/calculus/README.md) 来自 TeleAgent 的真实运行，展示零基础访谈、网页学习、作答与正式课、补充课接续。

[交互设计课程示例](./teach-pro/references/examples/interface-design/README.md)围绕目标、操作、状态、反馈与恢复建立分析框架，配有本地搜索原型、表单保存带读与跨场景比较。学习路线覆盖交互原理、常见模式、任务组织与案例分析。

## 智鉴 Agent · 历史界面预览

### 图解与练习

以下为 **1.2.2 历史界面截图**。统一编号的课程导航、带课号的冻结标题栏与居中阅读区围绕当前目标组织；图解穿插讲解，题旁入口打开作业弹窗，理解后留下作答记录。

![智鉴 Agent 第一课实录：左侧课程导航、顶部课内答疑入口与消息流程图解](./example/showcase/assets/course-preview.png)

<details>
<summary>查看本课作业弹窗</summary>

题干与回答放在同一工作区，左侧切换题目，课堂保留简洁的作答入口。下图填写了模拟学员的解释，展示作答后的实际界面。

![1.2.2 本课作业实录：完整题干、模拟学员回答和左侧题目切换](./example/showcase/assets/homework-preview.png)

</details>

### 多轮课内答疑

围绕当前课连续提问，也可联系之前的课程；正文与提供商返回的思考分别流式显示。支持复制、修改问题、重新生成和左右切换版本，停止生成后保留已收到内容。输入区可选择本次模型与思考程度，并上传、粘贴或拖入图片及文本附件。下图为本次补拍时，使用模拟学员问题获得的 DeepSeek 实际两轮回答。

![课内答疑实录：从消息上下文追问多轮聊天与工具型 Agent 的区别](./example/showcase/assets/tutor-preview.png)

<details>
<summary>查看统一模型与上下文设置界面</summary>

服务预设、遮蔽密钥、获取模型、测试连接与设备记忆集中在“课程设置”。上下文设置可选择整门教材或当前课、参考答案、资源导学和对话记忆，连接后回到当前课继续提问。

![统一上下文设置：教材范围、本课记忆轮数、参考答案和资源导学](./example/showcase/assets/settings-preview.png)

</details>

[观看完整操作演示](https://roamerfly.github.io/teach-pro-skill/#video) · [下载课程与 Skill](https://roamerfly.github.io/teach-pro-skill/#experience)

## AI 答疑与本地保存

每门课程默认在导航顶行的主页右侧提供设置图标，无需配置 AI 也能学习。需要课内答疑时，再启动本地服务并配置服务、API Key 和模型。支持 OpenAI-compatible、OpenAI、DeepSeek、Ollama 与自定义地址，以及主动获取模型列表。

- API Key 默认遮蔽；默认勾选“记住此设备”，保存时使用系统凭据存储，支持重启恢复，不回填浏览器或写入课程文件。取消勾选可仅用于本次会话。
- 统一使用 Python keyring 对接 Windows、macOS 与 Linux 系统凭据存储；Linux 还需可用的桌面密钥环与 D-Bus。
- 默认带入同课程已生成网页教材，明确当前提问页和选文出处；“上下文设置”可切换仅当前课、参考答案、资源导学与本课记忆轮数。教材和对话越多，每轮输入 token 越多；连接测试不发送教材。
- 提问时可带上刚填写的答案、图片和文本附件。修改旧问题会产生可切换的对话分支，聊天按课保存。
- 作答、聊天和本地配置由忽略规则保护，学习记录与公开课程材料分别保存。

本地服务仅面向单用户本机使用。课内答疑与课程生成相互独立，更新 Skill 不会自动更新已生成的课程。

Windows x64 便携课程已包含密钥存储依赖。系统版启动器自动检查，首次缺少时联网安装到课程专用 `.teach-runtime/`，准备完成后直接打开课程；后续启动复用环境，不改全局 Python，无需手动安装参数。准备失败仍可阅读，取消记住选项可使用会话答疑；离线启动可加 `--session-only` 跳过准备。

## 已有课程升级

### 给 Windows x64 课程补齐便携环境

升级 Skill 后，已生成的课程仍保留原来的启动文件。如果换机时遇到 `No Python at`，请先备份课程，在有 Python 3.10+ 的电脑上进入新版 `teach-pro/` 目录，运行下面的命令。将引号中的路径换成包含 `index.html` 的课程目录。

```sh
python -B scripts/portable_windows.py "课程目录"
```

1. 工具为标准课程添加 `.teach-portable/` 并更新 Windows 启动器，保留教材、作答和服务脚本。遇到自定义启动器或已有便携目录时，工具会停下提示检查。
2. 关闭课程服务，复制课程目录，确认带上 `.teach-portable/`。跳过旧的 `.teach-runtime/`。个人换机前可另行导出浏览器学习记录，分享给别人时移除个人作答、聊天和模型设置。
3. 在新电脑完整解压，双击 `start-course.cmd`。保存的密钥绑定原设备与课程位置，使用在线答疑时请重新配置。

### 生成新课时选择环境

Windows 上的标准构建命令默认尝试准备便携版。首次构建下载约 12.8 MB，校验后缓存。便携环境每门课约占 25 MB，压缩后约 13 MB，所有课节共用。Skill 安装包只包含准备工具。

| 选项 | 适用场景 |
| --- | --- |
| `--runtime auto` | 默认模式。在 Windows 上尝试准备便携环境，准备失败时提示并使用系统 Python。 |
| `--runtime windows-x64` | 目标电脑没有 Python 或需要离线启动。便携环境准备失败时停止构建。 |
| `--runtime system` | 使用本机 Python 3.10+，适合已有环境或纯网页展示。macOS 和 Linux 默认使用此方式。 |

[查看构建命令、离线缓存与换机验证](./teach-pro/AUTHORING.md#换机与离线启动)

### 更新共享界面资源

在 Skill 根目录先预览变更，再按需应用。该工具会生成可回滚备份，保留原课文、作答、聊天与设置。

```sh
python scripts/upgrade_assets.py "课程目录"
python scripts/upgrade_assets.py "课程目录" --apply
```

更新后重启课程服务并刷新页面。

## 项目结构

```text
teach-pro/     Skill 指令、课程模板与运行资源
example/       认识 UI 组件与交互设计、智鉴 Agent、高等数学与在线展示
evals/         教学行为案例与验证记录
scripts/       Skill 发布包与 Pages 构建
tests/         运行、页面与发布回归检查
.github/       跨平台检查与授权发布流程
```

## 构建与发布

从当前 Git 提交构建唯一的统一 Skill 包：

```sh
python scripts/build_release.py dist --ref HEAD --extract
```

输出一个 `teach-pro.zip`、`SHA256SUMS` 与 `release-manifest.json`；加 `--extract` 可同时获得完整 `teach-pro/` 安装目录。包与源码使用相同路径和字节，中文名称与简介保存在标准元数据中。打包会检查引用、私密文件排除和启动器权限。已授权的正式发布传入对应 `--ref vX.Y.Z --tag vX.Y.Z`，仍只生成一个带版本号的 ZIP。

[Release Actions](https://github.com/RoamerFly/teach-pro-skill/actions/workflows/release.yml) 在 Windows、macOS、Linux 上检查 Python 3.10 / 3.12，并构建检查产物。普通更新只提交代码，不创建新版本。

正式发布需项目负责人授权。确认版本、回归结果和安装包摘要后，GitHub Release 只上传核验过的 Skill ZIP，或手动运行发布工作流并显式启用 publish。推送代码或标签不会自动发布。

## 文档与反馈

- [Skill 使用说明](./teach-pro/README.md)
- [1.3.2 全部功能与用法](./docs/releases/1.3.2.md)
- [课程工作区规范](./teach-pro/COURSE-WORKSPACE-SPEC.md)
- [资源选择策略](./teach-pro/RESOURCE-SELECTION-POLICY.md)
- [本地同步规范](./teach-pro/LOCAL-SYNC-SPEC.md)
- [AI 答疑规范](./teach-pro/LOCAL-TUTOR-SPEC.md)
- [评测方案与合成案例](./evals/README.md)
- [更新记录](./teach-pro/CHANGELOG.md)

由 [RoamerFly](https://github.com/RoamerFly) 维护。问题反馈与改进建议请提交 [Issue](https://github.com/RoamerFly/teach-pro-skill/issues)。

**教学视觉决策。** 新课、精读和续课先确定需要看见的对象、变化与不变量，再决定使用正文、静态示范或互动。按需查阅[开放式设计索引](teach-pro/template-library/INDEX.md)，可复用、改造、组合或直接创作课程局部图解。用可核算的状态检查图、读数与解释，正文保留完整推理。

图解支持连续参数、多视图联动和课程自定义组件。示范可离线打开，旧课按原作答键继续学习。[浏览精品图解](teach-pro/template-library/showcases/README.md) · [历史实施记录](IMPLEMENTATION-REPORT.md) · [历史测试与截图](TEST-REPORT.md)
