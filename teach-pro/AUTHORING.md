# 从作者材料生成课程

## 新课入口

在含 SKILL.md 的 Skill 根目录运行命令，使用 Python 3.10+。作者材料和输出分别放在包外的独立目录。先写正文、计划与题，再一次构建。

| 任务 | 作者材料 | 构建参数 |
| --- | --- | --- |
| 首次长期私教 | [学员摘要](LEARNER-PROFILE-FORMAT.md) 含 intent，计划为 `long-term` | `--coaching` |
| 新建系统精讲 | 无私人画像时在 course.json 写 intent | `--require-entry` |
| 文档深读、专项教材 | 按目标选择计划模式和资料 | 标准命令 |
| 旧课续写 | 从[原工作区](COURSE-WORKSPACE-SPEC.md)读取证据，先在独立目录校验新增内容 | 保留现有编号和保存键 |

### 作者目录

1. `course.json` 填 `slug/title/description`，`lessons` 依序给 `id/title/summary/takeaway/review`。系统学领域时用 `subject` 标明领域短名。新手首课标题和课程标题都包含该名称。
   可选 `"media":["示意图.webp","演示.mp4","字幕.vtt"]`。文件平放于作者目录的 `media/`，课页用 `../media/文件名` 引用。支持 PNG、JPEG、WebP、AVIF、GIF、MP4、WebM、VTT、WAV、MP3、OGG、M4A。构建只拷贝清单内文件，报告列出大小与 SHA-256。
2. `bodies/<id>.html` 写正文。用 HTML id 定位章节、定义、示范、变式与题目。章节 `title` 对应正文小节标题，序号自动生成。外部材料用纯文本或清理过的语义标签。精读时将原句、图表和公式对应到解释，可用 blockquote 和带 id 的 mark 标出关键原词。
3. `lesson-plans/<id>.json` 用[课页字段](KNOWLEDGE-PLANNING-SPEC.md#课页字段)记录依赖与教学依据。多阶段从 `course_entry` 开始。计划和正文共享同一组锚点。用[清单](references/examples/recipe-ratios/course.json)、[正文](references/examples/recipe-ratios/bodies/0001-scale-a-recipe.html)、[计划](references/examples/recipe-ratios/lesson-plans/0001-scale-a-recipe.json)查最小可运行示例。
4. 按需用 `references` 数组（`id/title/description`）和 `references/<id>.html`，课文链接 `../reference/<id>.html#段落锚点`。图解、互动与原创组件按[实例契约](INTERACTIVE-TEACHING-SPEC.md)选择。

按可用时间安排讲解、探索和作答。单节总量超过一次可用时间时，拆课或在计划的 `budget` 中加 `"sessions":[{"minutes":15,"stop":"看完示范并核对第一步"},{"minutes":10,"stop":"换条件独立操作"}]`。分段分钟之和等于三项预算之和，每段都在可用时间内，停点用学员能找到的任务命名。核对课页、画像、路线和报告的 `intake.pending`、`session_limit_checked`，保留完整示范和必要练习。

### 构建与报告

```sh
python -B -X utf8 scripts/render_planned_course.py "<作者目录>" "<新课程目录>" --json
```

按上表追加参数。检查 `launcher`、`runtime`、`teaching_plan.depth_review` 与 `plan_warnings`。新课默认严格检查，按报告修复受影响的作者材料。旧计划缺少起点或画像时保留兼容提示，`compatibility_only` 用于复建。学员可从首页离线阅读、操作、浏览器保存。服务同步和答疑由学员主动启用。

### 换机与离线启动

先确认目标系统和 CPU 架构。未指定时用生成机。按[启动模板](templates/launchers.md)为目标只生成一个入口。指定离线换机时用严格参数。

| 目标设备 | 严格构建参数 | 课程入口 |
| --- | --- | --- |
| Windows x64 | `--runtime windows-x64` | `start-course.cmd` |
| macOS Apple 芯片、Intel | `--runtime macos-arm64`、`--runtime macos-x64` | `start-course.command` |
| Linux glibc 2.28+，ARM64、x86-64 | `--runtime linux-arm64`、`--runtime linux-x64` | `sh start-course.sh` |

在目标平台和架构上构建，同系统、同架构且兼容该 Python 发行包的机器之间可迁移。Windows 使用 python.org 嵌入包，macOS 和 Linux 使用 [python-build-standalone](https://github.com/astral-sh/python-build-standalone/releases/tag/20261215)，凭据依赖取自 PyPI。构建器只读取本地归档，逐个核对内置 SHA-256 后解包，静态检查必要文件。缓存由使用者或受信任的构建环境预先准备，生成过程中不联网获取、试运行或安装依赖。默认缓存为 Windows 的 `%LOCALAPPDATA%/TeachPro/downloads` 或 Unix 的 `~/.cache/TeachPro/downloads`。离线构建用 `--runtime-cache "<课程外缓存目录>"` 指向已备好的完整缓存。

标准命令的 `--runtime auto` 尝试准备本机便携版，失败时输出原因并回退为 `system`。核对 JSON 报告，`runtime` 为目标名才表示便携环境已附加。承诺离线迁移时用表中严格参数，失败即停止。纯网页展示或已有 Python 3.10+ 时可选 `--runtime system`。直接调用渲染库默认使用 `system`。

已有标准课程可在 Skill 根目录执行 `python -B scripts/portable_course.py "<已有课程目录>"`，按本机构建并更新相应标准入口，保留课程内容、服务和作答。自定义启动器或已有便携目录会触发保护提示。

换机前停止服务。复制课程时带上隐藏目录 `.teach-portable/` 和课程入口，跳过依赖旧路径的 `.teach-runtime/`。macOS 和 Linux 建议用 tar 归档，保留执行权限。分享前移除个人配置、答案与聊天。由用户或独立迁移测试在移位后隔离系统 Python，运行入口并加 `--no-browser`，检查首页、设置、提交和重启恢复。密钥在新设备上重新配置，记住密钥依赖已解锁的系统钥匙串或 Linux Secret Service。

### 浏览器记录

安装了 Playwright 时，用下列命令在课程外的新目录采集桌面首课。示例窗口为 800×650，分屏与常用窗口分别检查。`--browser` 可指定本机 Chromium 系浏览器。仅盘点课页与实例时省略 `--page` 及后续参数，保留 `--json`。

```sh
python -B -X utf8 scripts/preview_course.py "<课程>" --page "lessons/<id>.html" --browser-out "<新证据目录>" --width 800 --height 650 --entry --json
```

`--entry` 输出 entry.json、静态读稿、桌面/分屏/打印样式的观测。`opening.txt` 截到 orientation.place 之前，配合原图复核领域开场。再看完整讲解、focus 与首个独立任务。核实截图中的缺字、遮挡与答案提前出现。按[交付检查](TEACHING-QUALITY-GATES.md)判读。

用干净副本和合成数据。可加 `--steps "<操作.json>"`，选择真实控件和结果位置。填表后仅检查位置。预览工具屏蔽网页 HTTP(S) 请求，服务同步需另行验证。

```json
[
  {"action":"fill","selector":"#example input","value":"3","observe":"#example output"},
  {"action":"click","selector":"#example button","observe":"#example output"},
  {"action":"press","selector":"#example button","value":"Enter"},
  {"action":"observe","selector":"#example output"}
]
```

普通截图模式省略 `--entry`，查看 `browser.captures` 的视口与全页图、`overflow_x_px`，正值时检查越界。首读用 `material_sha256` 和 `readings` 定位原件，`needs_original` 结合原图，`blocked` 先修复泄题或缺漏。图解预设按 `preset` 归组，`fragments` 保留未显示片段的位置。按顺序切换预设，将现场的图、数值和解释与静态稿逐项对读。

退出码 0 表示完成采集，1 为页面或观测失败，2 为参数错误，3 为环境待测，4 为需要查看原处。
