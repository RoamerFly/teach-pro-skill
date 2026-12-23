# Teach Pro 教学指南精简与对照

[计划](计划.md) · [进度](进度.md) · [逐项度量](package.json) · [包对照脚本](compare.py) · [图解回放脚本](replay.py)

本次是开发版维护。基线为 `b9b4d83bca7c0da8d273d7e1b07129562cd809c5`。打包、独立生成与程序检查分开记录。原始学习请求、作答、生成目录、浏览器配置和会话日志留在本机。

## 精简了什么

| 度量 | 原包 | 交付包 |
| --- | ---: | ---: |
| 所有文件 | 163 | 126 |
| ZIP 字节数 | 616,133 | 498,030 |
| 全部 Markdown 文件数 / 字符数 | 52 / 122,950 | 24 / 55,417 |
| 顶层指南文件数 / 字符数 | 26 / 105,401 | 15 / 39,421 |
| SKILL.md 字符数 | 6,380 | 2,012 |
| 入口、备课、构建、规划与复核五份合计 | 33,929 | 13,842 |
| 顶层指南约束词命中数 | 135 | 13 |
| 设计参考索引项 | 16 | 16 |

字符数按包内文本计算。词表含“不可”等日常用法，命中数仅供定位。实际阅读量取决于教学任务，本轮没有测量模型 token 或生成用时。

- 入口按学习请求选路径。缺什么再问什么。学科基础、工具经验和远期目标分开记录。学习方向按问题和依赖展开，首课用领域与基础问题命名。讲解、示范和练习都回到这个问题。
- 把分散的教学方式、写作、画像、记录、复盘和资源要求并入使用时查阅的指南。例如续课时核对“学员自己做到了哪一步、当时看到哪些提示”，再决定撤掉提示、补讲或换情境复核。
- 合并设计参考的 16 个短文件。索引指向可定位的章节，逐项校验引用。图解、交互示范、原创建议和扩展接口继续随包。两套只供仓库构建的示例共 11 个文件原样转入 `tests/fixtures`。
- `assets`、`schemas`、`templates` 下 31 个文件逐字节相同。脚本差异限于图解索引、可见性检查和先修关联诊断。作答、同步、答疑、启动器和本机凭据处理逻辑保持原样。

## 独立授课

A、B 使用同一份完整访谈，自主规划路线并实际生成第一课。串行启动两个独立会话，各派一位新授课者，关闭记忆。未透露历史问题、课名、案例、评分标准。保留首次构建前源文件、原始输出与最终作品。隔离限于上下文和输入。A 第一次定位时 PowerShell 列出了系统盘根目录元数据，作者报告未打开其中的文件，随后核对绝对路径。B 先核对路径再列目录。

| 样本 | 原始生成 | 修订与复验 |
| --- | --- | --- |
| A 原包 | 5 个方向，9 个阶段。第一次构建成功，3 条深度复核提示 | 作者调整图和变式示范，定稿无此提示。首课 26 个定位点在 4 种阅读模式均可见 |
| B 精简候选 | 5 个方向，8 个阶段。首次返回 2，两个已有先修的概念又被列为起始概念 | 作者删去两个多余关联，原文未变。定稿保留 3 条深度提示，涉及概览、变式和独立练习。29 个定位点均可见 |

B 的问题促成最后一次小修。`course_entry.bridges` 用于尚待铺垫的起始概念。新诊断指出具体数组位置和原因，区分多列、漏列、重复与未知引用。对已经声明先修的条目，保留正文，只修正多余关联。候选包与最终包仅相差这处说明和检查脚本。B 由候选包独立生成，未把后续复建计为全新生成。

把 A、B 初稿和定稿分别交给原包、候选包和最终包，在新目录用系统运行时重建。四组判定及告警码在三版中一致，B 初稿始终被拦截。三组成功输入各输出 35 个文件，各组内逐字节相同。B 作者另补了课程状态、入门观察和路线三份 Markdown。两份原始课页与最终包重建结果一致。

### 隐去版本后的评阅

将两份首课的首读文字、页面截图与路线随机赋予中性名称，由未参与生成的新评阅智能体对照同一需求独立阅读、手算。评阅者报告未收到版本映射或优劣提示。评阅完成后核对标签和输入摘要。它建议先读 B，再用 A 练排错。B 的手算和复习安排容易跟上，A 对故障定位与上线恢复拆得更细。

B 仍有需要读者自行补足的条件。开篇两个时间量的含义交代得晚，切换例子后未立即点明回到哪次请求，交互把几个实际可分开的动作合并执行。主审另观察到 B 首段术语较集中，后三节标题更贴近案例。三份课程均保留原文。评阅按截图和文字推演，真实浏览器操作单独验证。

### 换领域复测

C 用最终包新开会话，从另一项学习需求规划 7 个方向、9 个阶段并生成第一课，自主编写取景组件。首次构建成功，4 条深度复核提醒。作者核读后按画面修正图文、示范和分屏图像排列的指代，第二次构建已消除这些提醒。第三次优化低矮窗口的取景布局，再次通过。首次作答截图定位超时，修正测试定位后重测通过。初稿和修订稿分别用三包重建，每组 35 个文件均相同。

首课 25 处定位在四种模式均可见。另在两种桌面宽度下，逐步操作取景框的全部 81 个位置，核对白框、遮罩、裁切区域、说明和复位，抽查关键帧的实际图像。课程用原创插图帮助学员辨别画面里保留与舍弃的对象。实际拍摄表现要看学员自己的作品。

## 工程与浏览器复验

- Windows 本机 Python 3.11 主套件运行 316 项，306 项通过。10 项跳过中，9 项凭据用例在独立的 Python 3.14 环境补验通过。该环境的凭据套件共 17 项，重合部分只计一次。余下 1 项依赖目录符号链接，当前账户创建时返回 WinError 1314。响应边界 40 项、Node 50 项均通过。
- 五门预写课程对照构建覆盖统计、报告、梯度、二进制与英语。连同作者素材和汇总共 194 个文件逐字节相同。两套迁移示例各检查 4 页，无结构错误，各有 1 条旧格式缺计划提示。8 门本地旧课共 26 页，只读检查前后均为 0 错误，26 条历史提示按课程和代码计数相同。
- 精简候选包和最终包均跑完第三轮既有用例回归。首读 170 项，语义 18 项，决策与证据追踪 40 组，路径测试覆盖 4 种环境、7 种状态、2 个保护变式和 3 档缩放。合成输入验证检测行为。修正先修提示后重跑主套件、凭据补验、旧课、五门构建、两套移出示例以及桌面交互。
- Windows Chrome 159.0.8154.113 无头实测。原始成品首页、路线和第一课核查包含 1440×900、800×650、实际 125% 和 200% 浏览器缩放以及关闭脚本。另用本机临时课程测试深浅主题、作答、存储异常、答疑编辑、取消与反馈，答疑为模拟响应。
- A、B 的 `preview_course.py --entry` 均返回 4，保留条件可见项。按图解预设归组后，历史课 22 个片段变为 2 条复核项，A 为 47 → 5，B 为 31 → 4。逐条还原原定位无损。在桌面与分屏各用键盘切换 2、3、3 个预设并复位，核对标题、说明、SVG 文字与几何属性，均与静态备份相符。可切换与可理解分别判断。
- 本轮未用 TeleAgent，未调用付费答疑模型，未跨机、跨系统或进行真实学员长期跟踪。独立生成样本只说明本次行为，不足以证明教学效果、普遍提速或模型间差异。

## 复现方式

从仓库根目录执行。`work` 代表仓库外的新目录。使用 Python 3.11、Node、Python Playwright 和本机 Chrome。实际浏览器路径替换 `CHROME`。

```sh
python -B scripts/build_release.py ../work/old --ref b9b4d83bca7c0da8d273d7e1b07129562cd809c5 --extract
python -B scripts/build_release.py ../work/new --extract
python -B evals/records/2026-12-23-lean/compare.py ../work/old/teach-pro.zip ../work/new/teach-pro.zip
python -X utf8 -B -m unittest discover -s tests -p "test_*.py" -v
python -X utf8 -B tests/response_limits.py
node --test tests/assessment-save.test.cjs tests/visual-ui.test.cjs tests/tutor-defaults.test.cjs tests/course-demo-integrity.test.cjs tests/capture-response.test.cjs tests/interactive-models.test.cjs tests/teaching-components-models.test.cjs tests/agent-loop-model.test.cjs tests/interface-model.test.cjs
python -B scripts/build_deep_example.py ../work/agent
python -B scripts/build_interface_course.py ../work/interface
python -B tests/browser_course_actions.py ../work/actions --browser "CHROME"
python -B evals/round3/check.py . ../work/check "CHROME"
python -B evals/round3/routes.py . ../work/routes "CHROME"
python -B evals/round3/branches.py . ../work/branches
python -B evals/round3/meaning.py . ../work/meaning "CHROME"
```

按 [教学对照方法](../../teaching-gates.md) 用新的同一请求做独立抽样。把 `EXAMPLE_SKILL_ROOT` 环境变量分别指向两个解压后的 `teach-pro` 绝对路径，运行 `python -B scripts/build_representative_courses.py 新输出目录`，逐文件比较摘要。交叉复建从各包的 `teach-pro` 目录运行 `python -B scripts/render_planned_course.py 作者目录 新输出目录 --coaching --runtime system --json`。原始课程与学员证据不随仓库发布。

对含有预设和复位控件的干净图解页运行下列命令，核对 `result.json` 中实际回放数量和每步截图。没有预设的页面需单独测试。

```sh
python -B evals/records/2026-12-23-lean/replay.py ../work/old/teach-pro ../work/new/teach-pro "课页.html" ../work/replay "CHROME"
```
