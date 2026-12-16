# 学途智伴 · Teach Pro Skill

在 Windows、Linux 和 macOS 桌面浏览器中打开课程的 `index.html`，即可离线阅读和操作。可以全屏学习，也可以左右分屏，对照教材完成练习。页面支持浏览器缩放、键盘操作和深浅主题。

面向系统学习、备考和技能提升的长期自适应教学 Skill。当前正式版本为 **1.3.2**，详见[更新记录](./CHANGELOG.md)。可以从零直接读完整交互教程，也可以由长期私教依据本地作答与疑难安排正式课和补充课。作者入口见 [课程构建与验收](./AUTHORING.md)。

如已安装旧版，先完整备份原 Skill 目录，再用本 ZIP 中的完整目录替换。首次安装时，把包含 `SKILL.md` 的整个 `teach-pro/` 目录导入兼容 Skills 的宿主，或放入该宿主指定的 Skills 目录。启用后显式调用学途智伴，说明范围以及想要问答、完整教材或长期续课。宿主导入方式以其实际入口为准。Windows x64 便携课程自带 Python。其他课程的本地服务使用 Python 3.10 或更高版本。

要将作答写入课程目录或启用课内答疑，请运行下方对应系统的启动脚本。打印旧课的开放题时，先在预览中核对题目和作答区域。[查看 1.2.3 版的历史验证范围](https://github.com/RoamerFly/teach-pro-skill/blob/v1.2.3/docs/releases/1.2.3.md)。

本技能以 [mattpocock/skills 的 teach Skill](https://github.com/mattpocock/skills/blob/main/skills/productivity/teach/SKILL.md) 为基座，完善访谈评估、证据驱动续课与正式/补充课协同，并实现交互式网页、作答同步和课内答疑运行层。按 1.3.0 版教学规则正文字符量加权估算，74.7% 新增、22.2% 实质改写、3.1% 语义保留。15 份运行层源码共 6,259 行，单独统计。[对应与复算记录](https://github.com/RoamerFly/teach-pro-skill/blob/v1.3.2/evals/records/2026-12-12-upstream-content-comparison.md)，上游许可见 [UPSTREAM-LICENSE](./UPSTREAM-LICENSE)。

围绕知识选择学习方式：改变参数看规律、逐步运行看过程、对照结果找条件，或在原文中标注证据。必要讲解与示范完整保留；课堂保留题干和作答按钮，回答与反馈集中在作业大弹窗。设计与扩展见 [交互教学规范](./INTERACTIVE-TEACHING-SPEC.md)，可运行的四类样例见 [交互示例](./references/examples/interactive/README.md)。

填写练习后直接提问，课内 AI 会结合当前课最新作答回答；修改和清空后再次提问，采用当时的页面输入。已有课程更新答疑组件后，重启课程启动器并刷新网页，继续使用原作答、聊天和模型配置。

## 用途与价值

长期学习需要持续维护目标、基础、作答表现与未解决问题。资料和对话分散时，学习者需要重新整理进度、补充背景，并自行判断下一步学什么。

学途智伴把学习目标、课程与本地学习记录连接起来：课程启动器将作答和聊天保存到课程目录，教学 AI 在学员请求继续时读取记录，根据实际表现接续教学。

- 新会话接着本地课程状态教学，减少反复说明背景。
- 根据解释、应用和迁移等证据调整目标、难度与练习，回应具体疑难。
- 正式课推进新目标，同一课可按需配多节补充课，分别展示与记录。

学习者主要负责学习、作答和提问，教学 AI 维护路线与进度，减少自行编排长期课程的负担。

## 核心特性

课程采用直接、连贯的教学表达：讲清对象、机制、条件与做法，用例子和练习帮助理解。写作规则见 [教学文字规范](./WRITING-POLICY.md)。

- 任意学科自适应教学。
- 每课围绕一项与Mission相关的核心能力，展开相连概念、机制、完整示范与应用；学习预算按内容与基础调整。
- 以理解、应用和迁移证据为进度依据；区分短期 Fluency Strength 与长期 Storage Strength。
- AI 内部状态使用 Markdown，学习者教程统一输出为 HTML 网页。
- 支持居中单栏与图文混排、连续阅读线框、统一编号目录、跨页返回栈、独立沉浸控件、深浅色、补充内容与答案弹窗、代码复制和打印；按学习主题选择一致的视觉风格。
- 习题按主题需要加入，不强制机械堆题。
- 文档与视频资源按当天知识点精准推荐，优先中文和 B 站具体单集，不提供无关合集。
- 支持长期路线图、入门评估、学习记录、术语表、周期复盘和补救教学。
- 入门评估与练习通过题旁入口打开作业大弹窗作答，疑难记录也收进弹窗，课末保留简洁入口；课程启动器模式自动同步到本地工作区，AI 下次对话直接读取。浏览器保存与 JSON 备份是断线回退。
- 用 Knowledge → Skills → Wisdom 组织学习层次，并通过主动回忆、间隔复习、变式和真实反馈提高长期保持与判断力。
- 使用“风险认知”而非按学科设置预先禁区。
- 支持超长课程文件增量写作：单次写不完时继续写入同一文件，不人为拆成多份。
- 选择题选项按字数、句式和信息密度保持等长/等价，避免格式泄露答案。
- 每课通过固定问AI入口支持追问、换一种解释与更多例子。
- Assets 采用 reuse-first：先复用，再扩展；避免课程页重复内联通用 CSS/JS。
- 默认仅显式调用 Teach，不允许隐式自动触发。
- 默认在导航顶行主页右侧提供设置图标，AI 配置与答疑按需使用，不配置也能学习。支持主动获取模型列表并下拉选择，Key 默认遮蔽，可用系统凭据存储记住此设备；列表不可用时支持手动模型 ID。
- 课内答疑默认共享整门已生成教材，明确当前课与选文出处；统一上下文设置可调整教材范围、参考答案、资源导学和本课对话记忆。

## 启动课程

生成的课程可直接打开 `index.html` 静态阅读。要把作答自动写入课程目录，或启用可选课内 AI 答疑，从课程根目录启动本地服务。Windows x64 便携课程解压后即可启动，其他版本需在本机安装 Python 3.10+。

| 系统 | 启动方式 |
| --- | --- |
| Windows | 双击 `start-course.cmd`，优先使用课程内的 `.teach-portable/`，其次尝试可用的本机环境 |
| Linux 桌面 | 运行 `sh start-course.sh`；有执行权限时也可用 `./start-course.sh` |
| macOS | 双击 `start-course.command`；若系统阻止打开，可在终端运行 `sh start-course.command` |

无图形浏览器、WSL 或远程环境可运行 `python3 serve_course.py --no-browser`，再按终端显示的本机 URL 打开；Windows 也可用 `py -3 serve_course.py --no-browser`。服务只监听 `127.0.0.1`，不是可直接部署公网的服务器。直接打开 HTML 可离线阅读，浏览器允许本地存储时可在当前配置中保存作答。通过课程设置导出 JSON，可带走浏览器中的记录。通过本地服务学习时，作答可同步到课程目录的 `learner-submissions/`，教学 Agent 才能从文件读取。长期备份时关闭课程服务并复制整个课程目录，另外保留浏览器导出的 JSON。用同一工作区继续学习，并核对恢复后的作答和进度。

已有标准课程可在装有 Python 3.10+ 的电脑上进入本 Skill 根目录，执行 `python -B scripts/portable_windows.py "课程目录"`。工具会更新 Windows 启动器并添加独立运行环境。每门课程共用一份，约 25 MB。

换机前按[便携课程说明](./AUTHORING.md#换机与离线启动)确认课程内含 `.teach-portable/`。复制时保留该目录，跳过依赖原电脑路径的 `.teach-runtime/`。

记住密钥统一使用 Python keyring 对接系统凭据存储。便携版已包含相关依赖。系统版启动时自动检测，缺依赖时联网准备课程 `.teach-runtime/`，随后直接启动；后续复用，不改全局 Python。准备失败仍可阅读并选择会话模式；离线可加 `--session-only` 跳过准备。Linux 还需可用的桌面密钥环与 D-Bus。密钥不写入课程目录，复制或移动课程后需重新配置。

## Skill 包结构

中文名称与简介保存在 `SKILL.md` 的 `metadata.name_cn` / `metadata.description_cn`，教学入口仍为 `name` / `description`；`agents/openai.yaml` 保留中文界面名称与显式调用策略。

- `SKILL.md`：主行为规范。
- `COURSE-WORKSPACE-SPEC.md`：课程工作区结构。
- `LESSON-DELIVERY-POLICY.md`：正式课、补充课的交付、编号和展示。
- `TEACHING-MODES.md`：不同学科的教学模式。
- `HTML-OUTPUT-SPEC.md`：网页课程标准。
- `LOCAL-SYNC-SPEC.md`：本地答案同步与 AI 读取边界。
- `RESOURCE-SELECTION-POLICY.md`：精确资源推荐规则。
- `QUALITY-CHECKLIST.md`：交付前检查。
- `*-FORMAT.md`：内部状态和教学模板。
- `templates/`：课程首页、课程页、入门评估和参考页模板。
- `assets/`：默认网页样式和交互脚本。
- `scripts/check_course.py`：只读结构检查，定位属性、链接、题量和保存组件问题，并提示 SVG 颜色变量与缩放风险；不评判教学正确性或实际渲染效果。
- `agents/openai.yaml`：显式调用策略与界面元数据。
- [统计学最小示例](./references/examples/statistics/README.md)：访谈、评估、首课与续课的输入输出约定，可离线构建并检查页面，不需调用模型。
- [完整自适应案例](./references/examples/statistics-adaptive/README.md)：同一首课、两组模拟作答，对照新正式课的支持调整与独立补充课；附完整图解、迁移练习、资源导学和文件依据。

依赖来源与许可见 [本地排版依赖](./assets/vendor/README.md)；发布变化见 [版本记录](./CHANGELOG.md)。

交付后可运行 `python scripts/check_course.py <课程目录> --json`。脚本位于 Skill 包内，不需复制到课程；不会读取答案、聊天或模型密钥配置。

## 生成课程后的典型结构

```text
course-workspace/
├─ index.html
├─ settings.html          # 默认提供，AI 按需配置
├─ serve_course.py
├─ tutor_chat.py
├─ credential_store.py
├─ start-course.cmd / start-course.sh / start-course.command
├─ .gitignore
├─ learner-submissions/   # 本地生成，勿提交版本控制
├─ COURSE.md
├─ MISSION.md
├─ LEARNER-PROFILE.md
├─ ENTRY-ASSESSMENT.md
├─ ROADMAP.md
├─ RESOURCES.md
├─ GLOSSARY.md
├─ NOTES.md
├─ lessons/
├─ reference/
├─ practice/
│  └─ entry-assessment.html  # 学习者入门评估的固定路径
├─ learning-records/
├─ weekly-reviews/
└─ assets/
```

学习者从 `index.html` 进入课程。内部 Markdown 文件用于 AI 维护状态，不是主要教程页面。

## 已有课程升级与回滚

更换 Skill 前关闭课程服务，备份已安装的完整 `teach-pro/`，再解压并将新包的 `teach-pro/` 切换为宿主的技能目录。回滚时恢复之前的技能目录。已有课程仍可独立打开和续课。每门课自带本地资源。需要更新课程资源时，关闭课程服务、备份整个课程目录，再预览差异并应用。工具只更新受支持的共享资产，保留课文、作答、聊天和设置。应用后保留返回的备份 ID。回滚前核对受影响资源的变更。

```sh
python scripts/upgrade_assets.py <课程目录>
python scripts/upgrade_assets.py <课程目录> --apply
python scripts/upgrade_assets.py <课程目录> --rollback <返回的备份ID>
```

升级后重启课程服务，刷新网页并核对既有作答。旧课使用共享运行时的交互可获得相应修复。若旧课存在共享答案入口、题干缺失或反馈初态暴露等作者结构问题，备份课文后按 [练习格式](./EXERCISE-FORMAT.md) 逐题迁移，并复核正常作答、无脚本和打印。

完整正式课深度示例见 [安全Agent循环](./references/examples/agent-loop/README.md)，以贯穿案例、过程记录、情境回放和一项综合作业展示充实的教学单元。
