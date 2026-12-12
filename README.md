# 学途智伴 · Teach Pro

**1.3.0 正式版**　[下载安装包](https://github.com/RoamerFly/teach-pro-skill/releases/download/v1.3.0/Teach-Pro-1.3.0-skill.zip) · [全部功能与用法](https://github.com/RoamerFly/teach-pro-skill/releases/tag/v1.3.0) · [已有课程升级](#已有课程升级)

学途智伴是一套自适应教学 Skill。说出想学的主题，教学 Agent 会根据你的基础设计路线，生成带图解和实验的网页教材。下次继续时，它会读取本地作答和疑难记录，安排新课或补讲。

学途智伴以 [mattpocock/skills](https://github.com/mattpocock/skills) 中的 [teach Skill](https://github.com/mattpocock/skills/tree/6f7f7831a625f040a8e06a0e7954826b87ce775a/skills/productivity/teach) 为基座，沿用目标驱动、逐课生成 HTML 和根据学习记录续课的思路。我们根据**入门诊断、先修知识和实际作答**安排课程，用正式课推进主线，用补充课讲透难点，并实现了**可扩展的交互实验、本地作答同步和课内 AI 答疑**。

**改写规模**　将 1.3.0 的 24 份教学规则文档与基座逐段对照，按正文字符量加权估算，**74.7% 新增、22.2% 实质改写、3.1% 语义保留**。翻译和同义改述计入保留。另有 15 份运行层源码，共 6,259 行，单独统计。[逐项对照与复算方法](./evals/records/2026-12-12-upstream-content-comparison.md) · [1.2.2 历史对照](./evals/records/2026-12-04-upstream-content-comparison.md) · [上游 MIT 许可](./teach-pro/UPSTREAM-LICENSE)

## 在线体验 · 认识 UI 组件

**[打开《认识 UI 组件》](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/)**　16 组、160 个例子。每张卡片展示界面小样、中英文名称和一句能交给 AI 的开发需求。点「看图认名」可以先遮住答案。

| 你想做的效果 | 可以告诉 AI 的术语 |
| --- | --- |
| 点保存直接保存，点旁边的小箭头才出现更多选项 | [分裂按钮 · Split Button](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/#split-button) |
| 点一行成员资料，从右边滑出编辑面板 | [抽屉 · Drawer](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/#drawer) |
| 关掉窗口继续下载，点托盘图标回来查看进度 | [关闭到托盘 · Close to Tray](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/#close-to-tray) |

[![认识 UI 组件首页，对照保存、导出和收藏三个按钮的外观及开发提示词](./docs/handbook/home.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/)

**从想法到开发需求**　搜「关掉窗口还在跑」，找到[桌面窗口与托盘](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/#group-11)。点「加入需求」收集多个条目，再打开「组合提示词」。空选时可以直接试用桌面下载器和 AI 对话框两组示例。

[![桌面下载器示例，把托盘菜单、关闭选择和后台任务组合成一段开发需求](./docs/handbook/compose.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/#group-11)

[浏览 18 组交互实验](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/reference/gallery.html) · [检索 143 个术语](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/reference/atlas.html) · [打开 AI 开发描述库](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/reference/briefs.html) · [查看课程源码](./example/showcase/modern-ui-ux-handbook/)

<details>
<summary>原理选读 · 现代 UI/UX 界面设计全书（18 章）</summary>

[打开《现代 UI/UX 界面设计全书：组件、视觉、动效与交互工程》](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/handbook.html)

**带着一个问题读一节**　[为什么内外圆角一样大，边距看起来却不齐？](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0002-shape.html#trace) · [窗口没变窄，卡片为什么换行？](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0005-layout.html#trace) · [放大白板，怎样让指针下的字留在原位？](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0013-space.html#trace)

[![第 13 章实测画面，沿绿色竖线观察放大前后文字如何偏离指针，再通过平移恢复对齐](./docs/handbook/zoom-anchor.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0013-space.html#trace)

**[试读第 7 章 · 从项目列表到批量操作](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0007-data.html)**　用四份素材走完五节讲解。从[列表、卡片和表格的选择](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0007-data.html#lab-layouts)开始，追踪排序后的勾选，再用[十万行虚拟列表实验](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0007-data.html#lab-window)观察屏幕实际绘制的范围。

</details>

### 点击画面，直接进入实验

| [第 11 章 · 弹簧与缓出](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0011-motion.html#lab-motion) | [第 12 章 · 液态滑块](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0012-liquid.html#lab-liquid) |
| --- | --- |
| [![逐帧拖动时间轴，对照弹簧和缓出在同一时刻的位置](./docs/handbook/spring.gif)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0011-motion.html#lab-motion) | [![左右拖动液态滑块，观察尾部黏连、形变和松手后的回收](./docs/handbook/liquid.gif)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0012-liquid.html#lab-liquid) |
| 把时间轴停在 **300 毫秒**，再把阻尼从 10 调到 20。蓝点还会越过终点吗？ | 先慢拖，再快速来回拖。关掉黏连与形变，比较轮廓和读数各有什么变化。 |
| **[第 4 章 · 毛玻璃材质](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0004-material.html#lab-material)** | **[第 17 章 · 流式任务与审批](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0017-agent.html#lab-agent)** |
| [![毛玻璃摘要面板叠在彩色背景上，可调整底色、模糊和背景位置](./docs/handbook/glass.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0004-material.html#lab-material) | [![流式任务进入待审，左右核对当前成果和拟写入摘要](./docs/handbook/approval.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0017-agent.html#lab-agent) |
| 拖动面板背后的色块，再把模糊降到零。哪些变化来自透明度，哪些来自模糊？ | 第一次生成到一半就停止，第二次等到待审再拒绝。对照两栏，哪些内容保留了下来？ |

想从头动手，可以先做[按钮实验](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0002-shape.html#lab-shape)，再试[关窗与托盘恢复](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0014-desktop.html#lab-desktop)，最后完成[工作台综合实战](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0018-brief.html#lab-brief)。

以上截图和动图均采自 Chrome 实际运行画面。动图按操作过程采样，实际节奏以在线实验为准。用桌面浏览器即可体验，工作台的生成、审批与托盘行为均在网页内模拟。

## 用途与价值

**六种学习方式，一个安装包。** 从零系统学习、逐章精读文档、长期跟课、解决具体疑问、备考训练和项目实践都可以直接用自然语言发起。课程把图解、参数实验、练习和课内答疑放在一起，下一次学习可以接着本地记录继续。

目标平台为 Windows、Linux 和 macOS 桌面。本轮在 Windows Chrome 验证交互和 PDF 输出，在 Windows 与 WSL2 运行回归。原生 Linux 与 macOS 桌面交互、TeleAgent 导入、在线答疑、系统密钥环及实体打印机尚未在本轮完成实测。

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

例如，给表格排序后，勾选标记跑到了另一条记录上。学员发现了问题，却没说清原因。续课时，教学 Agent 可以安排一节补充课，用另一组数据演示行号与记录标识的区别。下一节正式课则接着讲批量操作。[试读这个例子](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0007-data.html#lab-data)

- **自适应教学**：建立学员画像与学习路线，依据学习证据选择下一课。
- **主线与补充**：每次推进一节正式课，按需同时提供补充课，分别展示与保存。
- **完整课节**：以一项核心能力串起机制、推导、完整示范、交互和应用。[安全Agent循环示范](./teach-pro/references/examples/agent-loop/README.md)。
- **图解教学**：根据知识关系选择静态图、参数实验或逐步演示，可复用、改编、组合已有组件，也可为当前课程编写专属组件。
- **交互式理解**：参数实验、逐步演示、对照与原文标注服务不同知识；支持回退、复位和静态讲解。题目旁一键打开作业弹窗，作答状态自动更新。[运行交互样例](./teach-pro/references/examples/interactive/README.md)。
- **舒适阅读**：居中单栏与连续阅读背景，穿插图解、代码和局部交互；同色系导航、顶部与正文建立层次，侧栏和顶部可独立收起，返回与换课保持状态。
- **资源导学**：精选一手阅读与视频，标明学习位置、用途和任务。
- **本地学习记录**：自动保存作答、疑难与聊天，供课程生成 AI 参考。
- **课内 AI 答疑**：冻结标题栏一键打开大弹窗，紧凑输入、真实流式回复、多轮交流与 Markdown 排版。

## 快速开始

### 安装 Skill

下载 [1.3.0 正式安装包](https://github.com/RoamerFly/teach-pro-skill/releases/download/v1.3.0/Teach-Pro-1.3.0-skill.zip)，解压后将包含 `SKILL.md` 的完整 `teach-pro/` 目录导入支持 Skill 的 Agent，或复制到宿主指定的技能目录。启用后显式调用“学途智伴”。升级前请备份原 Skill 和课程目录。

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

本地服务需要 **Python 3.10+**，核心服务使用标准库。在生成的课程目录中启动：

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

启动器自动检查密钥存储依赖，首次缺少时联网安装到课程专用 `.teach-runtime/`，准备完成后直接打开课程；后续启动复用环境，不改全局 Python，无需手动安装参数。准备失败仍可阅读，取消记住选项可使用会话答疑；离线启动可加 `--session-only` 跳过准备。

## 已有课程升级

安装新版 Skill 后，新生成课程使用新版模板。已有课程可用包内工具预览并更新八个共享界面资产（包含本次折叠恢复所需的 `tutor.js`）；工具保留原课文、作答、聊天与设置，并生成可回滚备份。
新建课程使用当前模板。已有课程可用包内工具先预览共享资源的变动，确认范围后再应用。升级工具保留课文、作答、聊天与设置，并生成可回滚备份。
在 Skill 根目录运行：

```sh
python scripts/upgrade_assets.py <课程目录>
python scripts/upgrade_assets.py <课程目录> --apply
```

更新后重启课程服务并刷新页面。课程专属原型与讲解由教学 Agent 结合当前课程补充。

## 项目结构

```text
teach-pro/     Skill 指令、课程模板与运行资源
example/       现代 UI/UX 界面设计全书、智鉴 Agent、高等数学与在线展示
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
- [1.3.0 全部功能与用法](./docs/releases/1.3.0.md)
- [课程工作区规范](./teach-pro/COURSE-WORKSPACE-SPEC.md)
- [资源选择策略](./teach-pro/RESOURCE-SELECTION-POLICY.md)
- [本地同步规范](./teach-pro/LOCAL-SYNC-SPEC.md)
- [AI 答疑规范](./teach-pro/LOCAL-TUTOR-SPEC.md)
- [评测方案与合成案例](./evals/README.md)
- [更新记录](./teach-pro/CHANGELOG.md)

由 [RoamerFly](https://github.com/RoamerFly) 维护。问题反馈与改进建议请提交 [Issue](https://github.com/RoamerFly/teach-pro-skill/issues)。

**教学视觉决策。** 新课、精读和续课先确定需要看见的对象、变化与不变量，再决定使用正文、静态示范或互动。按需查阅[开放式设计索引](teach-pro/template-library/INDEX.md)，可复用、改造、组合或直接创作课程局部图解。用可核算的状态检查图、读数与解释，正文保留完整推理。

图解支持连续参数、多视图联动和课程自定义组件。示范可离线打开，旧课按原作答键继续学习。[浏览精品图解](teach-pro/template-library/showcases/README.md) · [历史实施记录](IMPLEMENTATION-REPORT.md) · [历史测试与截图](TEST-REPORT.md)
