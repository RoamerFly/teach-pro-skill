# 学途智伴 · Teach Pro

**让 AI 把你想学的内容做成一门能接着学的课。**

学途智伴是一套通用的自适应教学 Skill。你说出学习目标，教学 Agent 会结合你的基础，把讲解、图解、实验和练习组织成可以离线打开的网页教材。下次在同一个课程目录里说「继续上课」，它就能根据之前的作答和疑问安排新课与补讲。

[下载 1.3.2 正式版](https://github.com/RoamerFly/teach-pro-skill/releases/download/v1.3.2/Teach-Pro-1.3.2-skill.zip) · [快速开始](#快速开始) · [在线体验一门课](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/) · [观看操作演示](https://roamerfly.github.io/teach-pro-skill/#video) · [已有课程升级](#已有课程升级)

## 从一句话开始

> 我想学统计学，读懂校园消费调查。我会四则运算，每周有两小时，喜欢先看图再算。

1. **找到起点。** 教学 Agent 先了解你会什么，再安排学习路线。第一课从四个人的消费金额讲起。10、20、30、100 元这四个数的均值是 40 元，中位数是 25 元。
2. **边看边试。** 把 100 元改成 1,000 元，中位数仍是 25 元。保留原来的四个人，再加一位消费 1,000 元的同学，中位数却变成了 30 元。看一眼排序图，就能找到这两次排在中间的数。
3. **带着作答提问。** 写下自己的解释，再点「问 AI」追问「为什么加一个人，结果就变了？」启用课内答疑后，模型能结合当前教材和刚填的答案回应。
4. **按表现续课。** 下次回到课程目录，告诉 Agent「继续上课」。它会读取已同步的记录，决定哪些内容可以加快，哪些值得换个例子再讲一遍。

| 同一节课的两种作答 | 接下来怎么教 |
| --- | --- |
| 能解释替换和新增怎样影响中间位置 | 第二课用点图比较消费的分散程度，减少计算提示，换一组数据让你独立判断。 |
| 算对了原题，却认为再加一个大数也一定不影响中位数 | 增加一节补充课，用奇偶两组数据对照。第二课照常推进，并把计算过程拆开示范。 |

这是[校园消费统计案例](./teach-pro/references/examples/statistics-adaptive/README.md)里的两组模拟作答。**正式课推进学习主线，同一课可以有多节补充课**，分别回应不同疑问，按需选读。

## 你可以怎样用它

| 想做什么 | 可以直接这样说 |
| --- | --- |
| 系统学一门课 | 从零开始教我高等数学，先讲函数、极限与连续，做成一本能按顺序读的网页教材。 |
| 精读资料 | 带我读这篇论文，按原文顺序讲解关键图表，把每个结论对应到文中的证据。 |
| 长期跟课 | 我每天有一小时，想系统学习交互设计。今天先学第一课，以后根据我的练习继续。 |
| 解决疑问 | 为什么有的程序关窗后还在下载？用一个能操作的例子讲清隐藏窗口和退出应用的区别。 |
| 备考训练 | 按这份考试范围带我复习，把做错的题换个条件，再让我试一次。 |
| 项目实践 | 带我做一个记账工具。先演示怎样录入一笔支出，再教我检查月度统计是否正确。 |

[试一试按钮的不同操作](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0001-actions.html#try-actions) · [体验关窗与后台下载](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0011-windowing.html#try-windowing) · [查看高数学习全过程](./example/calculus/README.md)

## 快速开始

### 安装 Skill

任选一种方式安装。升级前请备份原 Skill 和课程目录。

**下载正式版**　解压 [1.3.2 安装包](https://github.com/RoamerFly/teach-pro-skill/releases/download/v1.3.2/Teach-Pro-1.3.2-skill.zip)，将包含 `SKILL.md` 的整个 `teach-pro/` 文件夹导入支持 Skill 的 Agent，或复制到它的技能目录。

**命令行安装**　在支持 [Skills CLI](https://github.com/vercel-labs/skills) 的环境中安装 Node.js 22.20+，运行以下命令并选择目标 Agent。

```sh
npx skills add RoamerFly/teach-pro-skill --skill teach-pro
```

**让 AI 帮你安装**　把这段话发给能操作本地文件和执行命令的 Agent。

```text
帮我安装“学途智伴”Skill。仓库是 https://github.com/RoamerFly/teach-pro-skill，技能目录是 teach-pro/。安装到当前 Agent 的技能目录后，请确认能识别和调用 teach-pro。
```

### 创建课程

在一个可以保存文件的目录中启用「学途智伴」，选用上面的示例，或者只说一句话。

```text
我想学习大学课程：高等数学。
```

只给出学科时，Agent 会询问影响教学起点的目标与基础。已经想好学习范围、时间或希望做出的成果，也可以一起说清楚。

### 运行课程

**Windows x64 便携课程**包含 `.teach-portable/`，完整解压后就能启动。换机时带上该目录，跳过依赖原电脑路径的 `.teach-runtime/`。旧课可用[便携环境工具](./teach-pro/AUTHORING.md#换机与离线启动)补齐。系统版课程需要 Python 3.10+。

| 平台 | 启动方式 |
| --- | --- |
| Windows | 双击 `start-course.cmd` |
| macOS | 双击 `start-course.command` |
| Linux | 运行 `sh start-course.sh` |

直接阅读或操作教材，打开 `index.html` 即可。**要接着学**，请用启动脚本打开课程，作答、疑难和聊天会保存到课程目录。换到新会话后，让教学 Agent 打开同一目录，告诉它「根据我的作答继续下一课」。

## 一门课里有什么

- **讲解与图解**　从前置知识讲到完整例子。空间关系用图示，变量关系用滑杆实验，操作过程可以逐步演示。Agent 也可以为当前知识点编写专属组件。[体验四类交互](./teach-pro/references/examples/interactive/README.md) · [浏览图解示例](./teach-pro/template-library/showcases/README.md)
- **练习与资料**　题目旁点「开始作答」，在作业窗口填写和修改答案。精选阅读和视频会标出建议看的部分，以及要带着什么问题看。[查看完整课节](./teach-pro/references/examples/agent-loop/README.md)
- **课内答疑**　选中一段文字，或带上当前答案、图片和文本附件追问。可以中断生成、修改问题、切换回答版本。模型和思考程度按服务支持情况选择。
- **桌面阅读**　支持 Windows、Linux 和 macOS 桌面浏览器。目录与顶部栏可分别收起，支持分屏、缩放、键盘操作和深浅主题。[查看实测范围](./docs/releases/1.2.3.md)

### 工作流程

教学 Agent 负责规划、生成和续课。课程网页负责展示、练习和记录，选配的答疑模型负责课内讨论。即使暂时没有配置答疑模型，也可以在本地学习和保存作答。

![学途智伴工作流程架构：学员、教学 AI、网页课程、本地学习记录与续课相互连接](./example/showcase/assets/workflow.png)

## 在线体验 · 认识 UI 组件与交互设计

**[从课程首页开始](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/)**　19 节正式课、67 节补充课，531 个中英文术语与用法条目（含 24 组组件库实例）。先看一个操作怎样改变界面，再看图认名，把选中的例子组合成一段 AI 开发需求。

[![课程首页，按想实现的功能搜索，或从场景卡片进入正式课](./docs/handbook/studio-home.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/)

**[第 1 课 · 按钮](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0001-actions.html#try-actions)**　试试分裂按钮和菜单按钮，看看点左侧是直接保存，还是展开选项。点「遮住术语练习」试着自己说出组件名，点「复制给 AI」带走开发例句。

| [第 11 课 · 退出交互](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0011-windowing.html#try-windowing) | [第 15 课 · 微交互动效](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0015-motionlab.html#try-motionlab) |
| --- | --- |
| [![模拟关窗，选择隐藏、退出或取消，比较下载进度](./docs/handbook/studio-scene11.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0011-windowing.html#try-windowing) | [![在时间轴上对比缓出和弹簧回弹，观察圆点是否越过终点](./docs/handbook/studio-scene15.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0015-motionlab.html#try-motionlab) |
| 选择隐藏，模拟经过一秒，再从托盘恢复。 | 拖动时间轴，比较哪种效果适合精确刻度。 |

还可以试试[抽屉与模态框](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0006-overlays.html#more)、[对话分支与停止生成](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0018-assistant-ui.html#try-assistant-ui)和[批量改名与部分失败重试](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0019-handoff.html#try-handoff)。

<details>
<summary>展开更多实拍与在线实验，查看按钮、复杂组件、开源组件库对照和视觉特效</summary>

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

</details>

截图来自 Chrome 实际运行页面。操作在网页内模拟，示例不会修改你的文件。在线版支持浏览器作答和组合需求，离线课程包另有本地同步与可选课内答疑。[查看展示源码](./example/showcase/modern-ui-ux-handbook/)

## 更多课程示例

[在线课程与操作演示](https://roamerfly.github.io/teach-pro-skill/) · [课程构建与验收](./teach-pro/AUTHORING.md)

- [校园消费统计](./teach-pro/references/examples/statistics-adaptive/README.md)提供上文两种作答的完整教材和续课依据。在 Skill 根目录运行 `python scripts/build_adaptive_example.py <新目录>` 可重现预先编写的案例。
- [高等数学](./example/calculus/README.md)来自 TeleAgent 的真实运行，展示零基础访谈、网页学习、作答与正式课、补充课接续。
- [交互设计](./teach-pro/references/examples/interface-design/README.md)提供可操作的搜索原型和表单保存示例，带你分析目标、操作、状态、反馈与恢复。
- [智鉴 Agent](./example/agent-security/README.md)包含入门评估、三节正式课、一节补充课与一手阅读中心。示例采用合成学习场景，内容经人工校核。

<details>
<summary>查看智鉴 Agent 的本地启动方式及 1.2.2 历史界面</summary>

```sh
git clone --depth 1 https://github.com/RoamerFly/teach-pro-skill.git
cd teach-pro-skill/example/agent-security
```

进入示例目录后，用对应平台的启动器打开课程。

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

</details>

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

## 文档与反馈

- [项目来源与改进说明](./docs/origin-and-contributions.md) · [更新记录](./teach-pro/CHANGELOG.md) · [1.3.2 发布说明](https://github.com/RoamerFly/teach-pro-skill/releases/tag/v1.3.2)
- [Skill 使用说明](./teach-pro/README.md) · [1.3.2 全部功能与用法](./docs/releases/1.3.2.md) · [开放式设计索引](./teach-pro/template-library/INDEX.md)
- [课程工作区](./teach-pro/COURSE-WORKSPACE-SPEC.md) · [资源选择](./teach-pro/RESOURCE-SELECTION-POLICY.md) · [本地同步](./teach-pro/LOCAL-SYNC-SPEC.md) · [AI 答疑](./teach-pro/LOCAL-TUTOR-SPEC.md)
- [评测方案与合成案例](./evals/README.md) · [历史实施记录](./IMPLEMENTATION-REPORT.md) · [历史测试与截图](./TEST-REPORT.md)

<details>
<summary>开发者资料 · 目录结构与构建发布</summary>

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

在仓库根目录运行以下命令，从当前 Git 提交构建 Skill 包。

```sh
python scripts/build_release.py dist --ref HEAD --extract
```

输出一个 `teach-pro.zip`、`SHA256SUMS` 与 `release-manifest.json`；加 `--extract` 可同时获得完整 `teach-pro/` 安装目录。包与源码使用相同路径和字节，中文名称与简介保存在标准元数据中。打包会检查引用、私密文件排除和启动器权限。已授权的正式发布传入对应 `--ref vX.Y.Z --tag vX.Y.Z`，仍只生成一个带版本号的 ZIP。

[Release Actions](https://github.com/RoamerFly/teach-pro-skill/actions/workflows/release.yml) 在 Windows、macOS、Linux 上检查 Python 3.10 / 3.12，并构建检查产物。普通更新只提交代码，不创建新版本。

正式发布需项目负责人授权。确认版本、回归结果和安装包摘要后，GitHub Release 只上传核验过的 Skill ZIP，或手动运行发布工作流并显式启用 publish。推送代码或标签不会自动发布。

</details>

由 [RoamerFly](https://github.com/RoamerFly) 维护。问题反馈与改进建议请提交 [Issue](https://github.com/RoamerFly/teach-pro-skill/issues)。
