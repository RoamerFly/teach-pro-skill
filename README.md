<div align="center">
  <img src="./example/showcase/assets/teach-pro.png" width="136" height="136" alt="学途智伴猫头鹰捧着画有学习路线的书" />
  <h1>学途智伴 · Teach Pro</h1>
  <p>把学习目标变成可以动手试的网页课程，再根据你的作答和疑问安排下一课。</p>
  <p>
    <a href="https://github.com/RoamerFly/teach-pro-skill/releases/download/v1.4.0/Teach-Pro-1.4.0-skill.zip"><b>下载 Skill 1.4.0</b></a> ·
    <a href="https://github.com/RoamerFly/teach-pro-skill/releases/download/v1.4.0/Teach-Pro-1.4.0-anime.zip">下载动效扩展</a> ·
    <a href="https://roamerfly.github.io/teach-pro-skill/">在线体验</a> ·
    <a href="#快速开始">快速开始</a> ·
    <a href="#已有课程升级">旧课升级</a>
  </p>
</div>

学途智伴是给 AI Agent 使用的长期自适应教学 Skill。你可以从零学一门学科，也可以只带来一个一直没弄懂的问题。

> 我有一点编程基础，想从零学数据分析。每天能学半小时，先给我看一个完整示范，再让我自己试。

**第一次上课**，Agent 会分清你已经会用的工具和需要建立的学科基础，安排路线，生成带图解、演示和少量练习的教材。**下次上课**，它会读取同一课程目录里的学习记录。能独立应用就往下走，换个条件就卡住的地方可以单独补讲。[看三种续课安排](https://roamerfly.github.io/teach-pro-skill/#subjects)

## 快速开始

### 安装 Skill

| 下载 | 如何安装 | 适合谁 |
| --- | --- | --- |
| **[Teach-Pro-1.4.0-skill.zip](https://github.com/RoamerFly/teach-pro-skill/releases/download/v1.4.0/Teach-Pro-1.4.0-skill.zip)** | 解压后将含 `SKILL.md` 的整个 `teach-pro/` 文件夹导入支持 Skill 的 Agent | 首次安装。基础包能独立生成课程、图解、原生交互和练习 |
| [Teach-Pro-1.4.0-anime.zip](https://github.com/RoamerFly/teach-pro-skill/releases/download/v1.4.0/Teach-Pro-1.4.0-anime.zip) | 将 `assets/` 和 `template-library/` 合并进上述 `teach-pro/`，保留已有文件 | 可选。需要连续变化、轨迹、时间轴或多对象联动时添加 |

只想体验课程，直接打开[在线试学](https://roamerfly.github.io/teach-pro-skill/#studio)或[下载 UI 教材](https://roamerfly.github.io/teach-pro-skill/downloads/modern-ui-ux-handbook.zip)。成课自带用到的资源。生成教材及运行系统版课程服务需要 Python 3.10+。

**让 AI 帮你安装**　将下面的请求发给能够管理本地文件的 Agent。

```text
请从 https://github.com/RoamerFly/teach-pro-skill/releases/tag/v1.4.0 安装学途智伴基础包和配套动效扩展。把扩展合并到含 SKILL.md 的 teach-pro 目录，保留已有文件。安装后检查技能和动效库是否可用。
```

**用命令安装主分支基础包**　也可以使用 [Skills CLI](https://github.com/vercel-labs/skills)。

```sh
npx skills add RoamerFly/teach-pro-skill --skill teach-pro
```

安装扩展后，在 `teach-pro/` 目录运行 `python -X utf8 -B scripts/local_components.py`，看到 `"anime": true` 和版本号即表示可用。[1.4.0 发布说明](./docs/releases/1.4.0.md)

### 创建课程

在一个可以保存文件的目录中启用「学途智伴」，选用上面的示例，或者只说一句话。

```text
我想学 UI 组件与交互设计，希望能用专业术语向 AI 描述我想做的界面。
```

想持续跟学，可以补一句「请长期带我学，根据我的作答安排下一课」。如果只想弄懂某个操作，直接提问即可。

制作含图片、录音或视频的课程时，可把素材放入作者目录的 `media/`，在 [课程清单](./teach-pro/AUTHORING.md) 中按文件名选用。构建时会随课复制，并在报告中列出文件大小和 SHA-256。

### 运行课程

**三端便携课程**包含 `.teach-portable/`，完整解压后就能启动。换机时带上该目录，跳过依赖原电脑路径的 `.teach-runtime/`。旧课可用[便携环境工具](./teach-pro/AUTHORING.md#换机与离线启动)补齐。系统版课程需要 Python 3.10+。

| 平台 | 启动方式 |
| --- | --- |
| Windows | 双击 `start-course.cmd` |
| macOS | 双击 `start-course.command` |
| Linux | 运行 `sh start-course.sh` |

直接阅读或操作教材，打开 `index.html` 即可。**要接着学**，请用启动脚本打开课程，作答、疑难和聊天会保存到课程目录。换到新会话后，让教学 Agent 打开同一目录，告诉它「根据我的作答继续下一课」。

## 四个课堂实验

试着改变一个条件，看画面和读数如何一起变化。点击图片即可操作。这四个实验取自独立生成的短课，排序与声波在复核后做了修订。

| [天文 · 月相](https://roamerfly.github.io/teach-pro-skill/#lab-lunation) | [几何 · 平行四边形](https://roamerfly.github.io/teach-pro-skill/#lab-shear) |
| --- | --- |
| [![月球在轨道上的位置与从地球看到的月牙](./evals/records/motion-blind/B-640.png)](https://roamerfly.github.io/teach-pro-skill/#lab-lunation) | [![改变平行四边形的斜边，观察底和高](./evals/records/motion-blind/A-640.png)](https://roamerfly.github.io/teach-pro-skill/#lab-shear) |
| 比较 45° 和 315° 的月牙，看看哪边亮。 | 推动上边，再抬高一厘米，比较两次面积。 |
| **[数据处理 · 同分排序](https://roamerfly.github.io/teach-pro-skill/#lab-rank)** | **[声学 · 警笛音调](https://roamerfly.github.io/teach-pro-skill/#lab-siren)** |
| [![同分者在两种排序规则下的先后次序](./evals/records/motion-blind/C-640.png)](https://roamerfly.github.io/teach-pro-skill/#lab-rank) | [![警笛靠近和远离时波峰到达的时间间隔](./evals/records/motion-blind/D-revised.png)](https://roamerfly.github.io/teach-pro-skill/#lab-siren) |
| 改一名学员的分数，跟踪同分者的先后。 | 固定车速，比较靠近与远离时两个波峰的到达间隔。 |

[浏览七组动效参考](https://roamerfly.github.io/teach-pro-skill/motion.html) · [独立生成与实测记录](./evals/records/motion-blind.md) · [依据教学目标选择交互方式](./evals/records/independent-motion.md)

## 跨学科试学

四个独立的 Agent 根据不同的学习需求，用同一份 Skill 分别编写了**学习路线和第一课**。下面是 Chrome 中实际操作的无声动图。点击画面进入实验，试着先猜结果，再动手验证。

| **摄影 · 机位与视差** | **经济学 · 时间的机会成本** |
| --- | --- |
| [![海湾取景器中，向右移动相机使草帽和远处的灯塔分开](./docs/studio/photography.gif)](https://roamerfly.github.io/teach-pro-skill/studio/photography/lessons/0001-camera-position.html#bay)<br>向右挪半米，再挪到一米。观察帽檐和灯塔之间的空隙，找出更适合拍照的位置。<br>[操作实验](https://roamerfly.github.io/teach-pro-skill/studio/photography/lessons/0001-camera-position.html#bay) · [第一课](https://roamerfly.github.io/teach-pro-skill/studio/photography/lessons/0001-camera-position.html) · [学习路线](https://roamerfly.github.io/teach-pro-skill/studio/photography/index.html) | [![公交和快船同时出发，第三单收入抵过快船多花的票钱](./docs/studio/economics.gif)](https://roamerfly.github.io/teach-pro-skill/studio/economics/lessons/0001-economics.html#crossing)<br>让快船先到，看看第几单能赚回多付的 12 元。把每单报酬从 5 元换成 2 元，再选一次。<br>[操作实验](https://roamerfly.github.io/teach-pro-skill/studio/economics/lessons/0001-economics.html#crossing) · [第一课](https://roamerfly.github.io/teach-pro-skill/studio/economics/lessons/0001-economics.html) · [学习路线](https://roamerfly.github.io/teach-pro-skill/studio/economics/index.html) |

| **音乐 · 低鼓与拍子** | **UI 设计 · 分裂按钮** |
| --- | --- |
| [![跟随鼓点上下起落的光点和两段录音中细响的变化](./docs/studio/music.gif)](https://roamerfly.github.io/teach-pro-skill/studio/music/lessons/0001-pulse.html#groove)<br>先跟着低鼓拍手，再跳到后半段。听到细碎的声音变多时，手需要跟着加快吗？<br>[操作实验](https://roamerfly.github.io/teach-pro-skill/studio/music/lessons/0001-pulse.html#groove) · [第一课](https://roamerfly.github.io/teach-pro-skill/studio/music/lessons/0001-pulse.html) · [学习路线](https://roamerfly.github.io/teach-pro-skill/studio/music/index.html) | [![海报导出按钮展开格式菜单后，模拟请求数与文件数依次改变](./docs/studio/ui.gif)](https://roamerfly.github.io/teach-pro-skill/studio/ui/lessons/0001-buttons.html#export-lab)<br>先点箭头，观察请求数。再播放演示，停在第 4 秒，比较请求数和文件数。<br>[操作实验](https://roamerfly.github.io/teach-pro-skill/studio/ui/lessons/0001-buttons.html#export-lab) · [第一课](https://roamerfly.github.io/teach-pro-skill/studio/ui/lessons/0001-buttons.html) · [学习路线](https://roamerfly.github.io/teach-pro-skill/studio/ui/index.html) |

四门课的场景、操作和反馈由生课 Agent 根据学习目标设计。动画播放与时间轴使用 Julian Garnier 开发的 [Anime.js 5.1.0](https://github.com/juliangarnier/anime/tree/271ec6787976305647d63cb4d406a8b3ca4fe447)，按需随课离线加载，附 [MIT 许可证](./extensions/anime/assets/vendor/anime/anime.LICENSE)。

音乐示例请进入课内播放声音。[动效实验室](https://roamerfly.github.io/teach-pro-skill/motion.html)有轨迹、行程、拖拽、振动、消息传递、排序和语句七种可操作示范。[按教学目标选择 API](./extensions/anime/template-library/motion/capabilities.md)。[首课生成记录](./evals/records/motion-studio.md) · [扩展验证与维护](./evals/records/motion-extension.md)

### 从第一次作答到第二课

[另一组三门课](https://roamerfly.github.io/teach-pro-skill/#subjects)展示了学途智伴怎样持续跟学。三位独立的模拟学员分别试学一门课。另一位 Agent 依据保存的答案、操作记录和疑问安排续课。每门课都在原定的每日时长内，留出一段时间处理个人疑问，再沿主线学习。

| 学科 | 学员表现与安排 | 第 1 课副课 | 第 2 课 |
| --- | --- | --- | --- |
| **摄影** · 追问原理 | 能从车头和洞口的距离读出动势，又问换广角和退后几步拍出来是否一样。先比较人和山的大小，再挪动机位露出被挡住的书角。 | [广角与后退](https://roamerfly.github.io/teach-pro-skill/subjects/photography/lessons/0001-s01-perspective.html)（10 分钟） | [站位与遮挡](https://roamerfly.github.io/teach-pro-skill/subjects/photography/lessons/0002-position.html)（30 分钟） |
| **经济学** · 辨清因果 | 能找出放弃的最佳选择，却拿不准多出的 15 人次能否全算作活动效果。先对照两种可能，再算多留十分钟的得失。 | [新增人次与净影响](https://roamerfly.github.io/teach-pro-skill/subjects/economics/lessons/0001-s01-visits.html)（12 分钟） | [多留十分钟的得失](https://roamerfly.github.io/teach-pro-skill/subjects/economics/lessons/0002-margin.html)（23 分钟） |
| **音乐** · 校正动作 | 一共拍了四下，第二拍却跟着两个字拍了两次，第三拍漏了。先听出哪一下抢早了，再试试低鼓停下时能否拍稳。 | [第二声和空拍](https://roamerfly.github.io/teach-pro-skill/subjects/music/lessons/0001-s01-rest.html)（10 分钟） | [低鼓停一拍](https://roamerfly.github.io/teach-pro-skill/subjects/music/lessons/0002-pulse.html)（15 分钟） |

<details>
<summary>查看这三门续课案例的第一课与实验截图</summary>

| 课内实验 | 从学习目标到第一课 |
| --- | --- |
| [![平移湖景中的白色取景框，比较山、船和人物在成片中的位置](./example/showcase/subjects/photography/preview.png)](https://roamerfly.github.io/teach-pro-skill/subjects/photography/lessons/0001-framing.html#frame-lab) | **摄影 · 每天 40 分钟**<br><br>会调色，想拍好风景和家人。先看同一片湖的两种取景，再平移白框，试着同时留下指向帆船的手势和完整的船身。<br><br>[摄影第一课](https://roamerfly.github.io/teach-pro-skill/subjects/photography/lessons/0001-framing.html) · [三个月路线](https://roamerfly.github.io/teach-pro-skill/subjects/photography/) |
| [![活动用时和离馆时间的对照图，九十分钟时观鸟团成为最佳备选](./example/showcase/subjects/economics/preview.png)](https://roamerfly.github.io/teach-pro-skill/subjects/economics/lessons/0001-choices.html#view-afternoon) | **经济学 · 每天 35 分钟**<br><br>会记收支，想理解日常选择和经济新闻。把可用时间从 85 分钟调到 90 分钟。木刻课依旧免费，选它时放弃的最佳机会却变了。<br><br>[经济学第一课](https://roamerfly.github.io/teach-pro-skill/subjects/economics/lessons/0001-choices.html) · [半年路线](https://roamerfly.github.io/teach-pro-skill/subjects/economics/) |
| [![原创短曲河灯的两句节奏格，在后句第三拍加入两个声音](./example/showcase/subjects/music/preview.png)](https://roamerfly.github.io/teach-pro-skill/subjects/music/lessons/0001-listen-and-tap.html#river-song) | **音乐 · 每天 25 分钟**<br><br>想跟着歌拍稳节奏，手边没有乐器。先听两遍原创短曲《河灯》，跟着低鼓打拍子。再给后半句添两声，听听旋律变密时，手要不要跟着加快。<br><br>[音乐第一课](https://roamerfly.github.io/teach-pro-skill/subjects/music/lessons/0001-listen-and-tap.html) · [两个月路线](https://roamerfly.github.io/teach-pro-skill/subjects/music/) |

</details>

在线版可体验这三条已生成的学习路线，作答保存在当前浏览器。要让 Agent 根据你自己的记录继续编课，请使用本地 Skill。

[独立生课记录](./evals/records/2026-12-23-cross-3.md) · [模拟作答与续课依据](./evals/records/cross-3-followup.md)

## 从一句话开始

> 我想认识常见的 UI 组件和交互方式。以后跟 AI 做软件时，我希望能叫出它们的名字，说清楚点了以后应该发生什么。

学途智伴会根据学习目标决定讲什么、怎么讲。以《认识 UI 组件与交互设计》为例，第一课从一个选择开始。**同样是带箭头的按钮，点文字和点箭头，结果一样吗？**

| 想要的操作 | 组件名称 | 可以直接发给 AI 的需求 |
| --- | --- | --- |
| 平时一键保存，偶尔另存副本 | 分裂按钮 · Split Button | 点左侧「保存」立即存草稿，点右侧箭头展开「另存副本」和「下载」。 |
| 每次都要先选下载格式 | 菜单按钮 · Menu Button | 点「下载」只展开格式列表，选定 PNG 或 JPG 后再开始下载。 |

[亲手试这两种按钮](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0001-actions.html#try-actions) · [了解学途智伴如何教学](https://roamerfly.github.io/teach-pro-skill/) · [浏览课程源码](./example/showcase/modern-ui-ux-handbook/)

### 学习画像与课程安排

第一次请它长期带学时，Agent 会先用你已经说过的信息，再补问缺少的部分。**可用时间会在第一轮确认**。时间不固定可以直接说，也可以先开讲，之后再补充。

| 你告诉它什么 | 它怎样安排课程 |
| --- | --- |
| 现有基础、学习用途 | 从你能独立完成的操作开始，选与你的实际任务有关的案例。 |
| 目标深度和成果、教学偏好 | 想叫出组件名，就多看实例和对照。想交付界面，就练习描述状态和操作结果。 |
| 每次可用时间、节奏和期限 | 按时间拆分长课，标明每次学到哪里，结合期限安排复习。 |

例如你说「工作日每次只有 20 分钟，想学会向 AI 描述工具栏」，第一段可以先辨认两种按钮，下一段再写出保存和另存的交互要求。**时间决定每次学多少，实际作答帮助判断哪些内容已经掌握。**

### 根据作答调整下一课

在本地跟课时，假设题目是「分享前每次都要选链接或图片，该用哪种按钮？」

- **能解释为什么要先选择**，下一课可以直接进入单选与多选，练习如何表达互斥和并列关系。
- **看到小箭头就选分裂按钮**，可以补一段对照实验，分别点主按钮和箭头，观察是否会立即执行。主线继续推进，相关难点还可以分成多节补充课。

以上是续课思路示例。在线教材可以直接体验这些组件。要根据自己的作答生成后续课程，请在本地使用 Skill。

### 六种学习方式

| 学习方式 | 用同一门课举例 |
| --- | --- |
| 系统学习 | 从按钮、输入和导航开始，按使用场景带我认识常见 UI 组件。 |
| 文档精读 | 陪我读这份组件库文档，对照实例解释每种按钮的用途。 |
| 长期跟课 | 我每天有一小时，今天先学按钮，以后根据我的作答继续。 |
| 专项答疑 | 为什么关掉窗口后还在下载？让我试试隐藏窗口和退出应用的区别。 |
| 备考训练 | 遮住组件名称让我辨认，再把认错的组件换个场景考一次。 |
| 项目实践 | 带我给桌面编辑器设计工具栏，最后整理成一段能交给 AI 的开发需求。 |

## 课内功能

- **讲解与图解**　从前置知识讲到完整例子。空间关系用图示，变量关系用滑杆实验，操作过程可以逐步演示。Agent 也可以为当前知识点编写专属组件。[试试微交互动效](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0015-motionlab.html#try-motionlab)
- **练习与资料**　题目旁点「开始作答」，在作业窗口填写和修改答案。精选阅读和视频会标出建议看的部分，以及要带着什么问题看。[查看按钮课](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0001-actions.html)
- **课内答疑**　选中一段文字，或带上当前答案、图片和文本附件追问。可以中断生成、修改问题、切换回答版本。模型和思考程度按服务支持情况选择。
- **桌面阅读**　支持 Windows、Linux 和 macOS 桌面浏览器。目录与顶部栏可分别收起，支持分屏、缩放、键盘操作和深浅主题。[桌面使用与升级](#已有课程升级)

### 操作反馈

- **作业和实验**　「实验数据已填入本课记录」表示数据已填进作业。「已保存到浏览器」表示留在当前浏览器。看到「已写入课程目录」后，教学 Agent 才能从该目录读取这次提交。保存失败时请先导出备份。
- **课内答疑**　复制问题、回答或代码后会看到对勾和确认文字。切换版本、添加附件和停止生成时会显示进度。停止请求失败后可以重试。
- **模型设置**　获取模型、测试连接和保存设置时，按钮直接显示当前操作，处理完再恢复。

### 工作流程

教学 Agent 负责规划、生成和续课。课程网页负责展示、练习和记录，选配的答疑模型负责课内讨论。即使暂时没有配置答疑模型，也可以在本地学习和保存作答。

## 在线体验 · 认识 UI 组件与交互设计

**[从课程首页开始](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/)**　19 节正式课、67 节补充课，531 个中英文术语与用法条目（含 24 组组件库实例）。通过图例认识组件，再复制开发需求交给 AI。

[![课程首页，按想实现的功能搜索，或从场景卡片进入正式课](./docs/handbook/studio-home.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/)

**[第 1 课 · 按钮](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0001-actions.html#try-actions)**　试试分裂按钮和菜单按钮，看看点左侧是直接保存，还是展开选项。点「遮住术语练习」试着自己说出组件名。点击「复制给 AI」会显示「已复制」，也可以跨课点「加入需求」，再从顶部「组合需求」一次复制。

| [第 11 课 · 退出交互](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0011-windowing.html#try-windowing) | [第 15 课 · 微交互动效](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0015-motionlab.html#try-motionlab) |
| --- | --- |
| [![模拟关窗，选择隐藏、退出或取消，比较下载进度](./docs/handbook/studio-scene11.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0011-windowing.html#try-windowing) | [![在时间轴上对比缓出和弹簧回弹，观察圆点是否越过终点](./docs/handbook/studio-scene15.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0015-motionlab.html#try-motionlab) |
| 选择隐藏，模拟经过一秒，再从托盘恢复。 | 拖动时间轴，比较哪种效果适合精确刻度。 |

还可以试试[抽屉与模态框](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0006-overlays.html#more)、[对话分支与停止生成](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0018-assistant-ui.html#try-assistant-ui)和[批量改名与部分失败重试](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0019-handoff.html#try-handoff)。

<details>
<summary>展开更多实拍与在线实验，查看按钮、复杂组件、开源组件库对照和视觉特效</summary>

[![第一课的按钮图例与开发例句，分裂按钮已加入需求并复制成功](./docs/handbook/studio-words.png)](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0001-actions.html#basics)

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

截图来自 Chrome 实际运行页面。在线版和[离线网页包](https://roamerfly.github.io/teach-pro-skill/downloads/modern-ui-ux-handbook.zip)均可阅读、操作实验和组合开发需求。下载后完整解压，打开 `modern-ui-ux-handbook/index.html`。下方的文件同步和课内答疑适用于用 Skill 创建并启动本地服务的课程。

[课程源码](./example/showcase/modern-ui-ux-handbook/) · [展示页与构建说明](./example/showcase/README.md)

## AI 答疑与本地保存

每门课程默认在导航顶行的主页右侧提供设置图标，无需配置 AI 也能学习。需要课内答疑时，再启动本地服务并配置服务、API Key 和模型。支持 OpenAI-compatible、OpenAI、DeepSeek、Ollama 与自定义地址，以及主动获取模型列表。

- API Key 默认遮蔽；默认勾选“记住此设备”，保存时使用系统凭据存储，支持重启恢复，不回填浏览器或写入课程文件。取消勾选可仅用于本次会话。
- 统一使用 Python keyring 对接 Windows、macOS 与 Linux 系统凭据存储；Linux 还需可用的桌面密钥环与 D-Bus。
- 默认带入同课程已生成网页教材，明确当前提问页和选文出处；“上下文设置”可切换仅当前课、参考答案、资源导学与本课记忆轮数。教材和对话越多，每轮输入 token 越多；连接测试不发送教材。
- 提问时可带上刚填写的答案、图片和文本附件。修改旧问题会产生可切换的对话分支，聊天按课保存。
- 作答、聊天和本地配置由忽略规则保护，学习记录与公开课程材料分别保存。

本地服务仅面向单用户本机使用。课内答疑与课程生成相互独立，更新 Skill 不会自动更新已生成的课程。

便携课程包含 keyring。系统版沿用本机环境，启动时不安装依赖。记住密钥还需要可用的系统凭据服务。缺少依赖时，取消“记住此设备”即可使用本次会话。

## 已有课程升级

### 准备便携缓存（可选）

直接阅读网页或使用系统 Python 3.10+ 时可跳过。需要在另一台同系统、同架构的电脑上免安装启动时，由课程制作者在完整仓库根目录运行一次 [缓存准备工具](./scripts/prepare_runtime_cache.py)。

```sh
python -B scripts/prepare_runtime_cache.py
```

这个独立工具只下载并核验固定版本的归档，不解压或运行它们。工具位于仓库，未随 Skill 分发。缓存可复用，课程构建只从本地读取文件，重新校验 SHA-256 后装配。运行课程由使用者主动发起。

### 给已有课程补齐便携环境

升级 Skill 后，已生成的课程仍保留原来的启动文件。如果换机时遇到 `No Python at`，请先备份课程并准备上述缓存，在有 Python 3.10+ 的电脑上进入新版 `teach-pro/` 目录，运行下面的命令。将引号中的路径换成包含 `index.html` 的课程目录。

```sh
python -B scripts/portable_course.py "课程目录"
```

1. 工具为标准课程添加 `.teach-portable/` 并按本机系统生成或更新对应的启动入口，保留教材、作答和服务脚本。遇到自定义启动器或已有便携目录时，工具会停下提示检查。
2. 关闭课程服务，复制课程目录，确认带上 `.teach-portable/`。跳过旧的 `.teach-runtime/`。个人换机前可另行导出浏览器学习记录，分享给别人时移除个人作答、聊天和模型设置。
3. 同系统、同架构的新电脑上完整解压，运行上表对应入口。macOS 和 Linux 建议用 tar 保留执行权限。保存的密钥绑定原设备与课程位置，使用在线答疑时请重新配置。

### 生成新课时选择环境

Agent 根据目标电脑选择[启动模板](./teach-pro/templates/launchers.md)，只在课程中生成对应入口。Skill 安装包保留 Markdown 模板和 Python 工具。每门课程共用一份运行环境。

| 选项 | 适用场景 |
| --- | --- |
| `--runtime auto` | 默认模式。从本地缓存装配匹配的便携环境，缓存不可用时提示并使用系统 Python。 |
| `--runtime windows-x64` | Windows x64，严格要求便携环境。 |
| `--runtime macos-arm64` / `macos-x64` | macOS Apple 芯片 / Intel，在对应平台准备。 |
| `--runtime linux-arm64` / `linux-x64` | Linux ARM64 / x86-64，要求 glibc 2.28+。 |
| `--runtime system` | 使用本机 Python 3.10+，适合已有环境或纯网页展示。 |

[查看构建命令、离线缓存与换机验证](./teach-pro/AUTHORING.md#换机与离线启动)

### 学习记录与旧课升级

本地课程服务按题同步。两个窗口分别写答案和疑难时，两条记录都能保留。同题发生冲突时，课程目录保留先写入的版本，另一份作答存到 `learner-submissions/history/`。看到提示后先复制当前输入，再刷新对照。

续课时，Agent 按每一步实际得到的帮助判断学习证据。比如 AI 只转述题目，你自己完成推理，这一步仍可算独立完成。AI 提示了解题关键，就换个例子再试。AI 直接给出的答案和未完成的操作留待复核。

作答记录区分草稿、确认完成和打开过题内提示或示范。新题复用旧字段时，系统会对照题面标识。识别到变化后，新题从空白开始，首次保存时另存旧版答案。旧记录缺少题面信息时，续课先核对原题。

关闭服务并备份课程，在 Skill 根目录先预览变更，再按需应用。升级工具会备份改动文件，保留原课文、作答、聊天与设置。工具可以识别并升级 1.3.3 原版同步服务，遇到定制服务会保留文件并提醒核对。

```sh
python scripts/upgrade_assets.py "课程目录"
python scripts/upgrade_assets.py "课程目录" --apply
```

更新后重启课程服务并刷新页面。界面升级保留原有教学内容。需要补充学习画像时，在原课程目录告诉教学 Agent「请更新我的学习时间和偏好，按新的节奏继续上课」。

## 文档与反馈

- [项目来源与改进说明](./docs/origin-and-contributions.md) · [更新记录](./CHANGELOG.md) · [1.4.0 发布说明](https://github.com/RoamerFly/teach-pro-skill/releases/tag/v1.4.0)
- [Skill 使用说明](./teach-pro/README.md) · [1.4.0 更新与升级指南](./docs/releases/1.4.0.md) · [开放式设计索引](./teach-pro/template-library/INDEX.md)
- [课程工作区](./teach-pro/COURSE-WORKSPACE-SPEC.md) · [资源选择](./teach-pro/RESOURCE-SELECTION-POLICY.md) · [本地同步](./teach-pro/COURSE-WORKSPACE-SPEC.md#本地同步) · [AI 答疑](./teach-pro/LOCAL-TUTOR-SPEC.md)
- [教学质量评测方法](./evals/README.md)

<details>
<summary>开发者资料 · 目录结构与构建发布</summary>

## 项目结构

```text
teach-pro/     Skill 指令、课程模板与运行资源
extensions/anime/  动效扩展、许可证与七组参考
example/       学途智伴展示页、四门动效首课、三组续课案例和完整 UI 课程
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

默认输出 `teach-pro.zip` 和 `teach-pro-anime.zip`，同时生成本地清单和校验值。正式发布时指定 `--ref v1.4.0 --tag v1.4.0`，生成两个带版本号的 ZIP。GitHub 自动提供的源码归档与上述安装包用途不同。

[Release Actions](https://github.com/RoamerFly/teach-pro-skill/actions/workflows/release.yml) 在 Windows、macOS 和 Linux 上检查 Python 3.10 / 3.12，构建基础包和扩展。指定已存在的正式标签并手动启用发布后，只上传两个 ZIP 附件。

</details>

由 [RoamerFly](https://github.com/RoamerFly) 维护。问题反馈与改进建议请提交 [Issue](https://github.com/RoamerFly/teach-pro-skill/issues)。
