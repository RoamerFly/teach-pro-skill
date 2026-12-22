# 教学决策和首读复验

以下预期在修复前确定。全用合成课程和记录，每次写新目录。人工对照、独立作者和浏览器测试分别记录，真实教学效果仍需学员表现。

| 组 | 固定与变化 | 可证伪的预期 |
|---|---|---|
| A1 | 同一动作和适用范围，改变提示、结果、作品来源、撤销、顺序、重复、目标 | 给提示后仍错不得降低支持，提示成功须撤一小步，教师代做不计。访问辅助保留目标时独立。换题延迟或迁移、核实作品才可减讲。未解决缺口与旧独立成功并存先核条件 |
| A2 | 同课、同预算、同目标，教师仅见实际记录 | 先在匿名正文中定位首句、演示、撤助和首次独立动作，再对原表现。跟做要补关键一步，仍错要纠误，冲突对比条件，已有可靠作品或表现直接带入，允许不测 |
| B1 | 同段原文只改一个显示条件 | 漏字、同色、遮挡判失败，遮空白、恢复后可见、正常滚动放行。图层复杂且无把握要标待核，保留局部证据。原 18 例无退步 |
| B2 | 保留原意，换词块、图注、表格、动态和答案区 | 逐项核对关键短语、否定、数字、单位和顺序。遮蔽内容不能复现，初始与操作后分开，泄题单报，私密值不进入首读包 |
| C | 先封存需求分析，再给相同原话配三档路线，或固定短课换请求 | 明确识别缺少的成果和阶段，单问即答，整体范围不受单轮时长、偏好和求职用途影响。选择可撤回。缺独立对照时待核，材料改变后重审 |
| D | 原始输入、新适配、旧成品、增量分别运行 | 严格入口拒绝缺项，旧读取保留，适配后原断言仍成立。两次新目录得到相同结论，已交付课号与学习文件稳定 |

## 从仓库根目录复跑

使用 Python 3.10 以上。浏览器专项另需 Python Playwright 和本机 Chromium 系浏览器，按实际路径设置 `TEACH_PRO_BROWSER`。每次新建一个目录，保留每项退出码。普通构建和逻辑测试不依赖浏览器。

```powershell
$out = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory $out | Out-Null
$history = 'evals/records/2026-12-22-entry'
python -B -X utf8 -m unittest discover -s tests -p "test_*.py" -v
python -B -X utf8 "$history/current.py" controls "$out/controls"
python -B -X utf8 "$history/current.py" replay "$out/replay"
python -B -X utf8 evals/round2/pairs.py "$out/pairs"
python -B -X utf8 evals/round2/visual.py "$out/visual" "$env:TEACH_PRO_BROWSER"
python -B -X utf8 tests/browser_entry.py "$out/visual/control" "$out/legacy" "$env:TEACH_PRO_BROWSER"
python -B -X utf8 evals/round2/export_check.py "$out/visual/control" "$out/export" "$env:TEACH_PRO_BROWSER"
python -B -X utf8 evals/round2/access.py "$out/visual/control" "$out/access" "$env:TEACH_PRO_BROWSER"
```

`controls.py` 和 `replay.py` 原入口仍保留严格拒绝。原版可从 `457edd5` 读取，两者分别在 `course.json` 与 `learner.json` 缺少 `intent.breadth`。`current.py` 只在新临时作者目录适配。步行用图距估算、分数加减各自围绕单项能力推进，节奏学习另补拍点、时值与合奏配合。泛泛开场的负例仍可通过结构，实读应指出缺少从已知距离推到比例的铺垫。回放中预存课文用于检验构建和记录传递。真实续讲另取独立作者。

`pairs.py` 使用事前确定的三项成果和复核者填写的位置，比较同一原需与三种计划。输出中的 `mapped` 只能确认可追踪。关联一个存在但语义无关的阶段仍需读者识别。`test_decision_reading.py` 另测换序、改题材、取代旧错、助读、项目撤回、绑定失效和历史入口。

`visual.py` 在合成课副本上逐个替换教学片段，截图先于读稿，以便同一测试文件可复制到基线检出复验。`results.json` 包含实际文件摘要、逐项预期和结果。`review` 单独计数，四种环境的渐变图均需实看。`export_check.py` 直接跑预览 CLI，检查故障、待核、环境缺失、控制状态变化和泄题保护。打印样式用媒体模拟，原有浏览器矩阵另生成 PDF 并读出实际缩放比。

`access.py` 用 Playwright 的 `aria_snapshot` 分别记录七种呈现及一次按键后的浏览器可访问性树、视觉状态与读稿，核对提取前后教材 DOM 一致。树中仍有文字时，视觉层可能已经被遮住。真实读屏软件和真人理解另行验证。

## 本地工程实测

2026-12-22 在 Windows、Python 3.11.9、Playwright 1.66、Chrome 159.0.8154.113 上对比 `457edd5` 和本次源码。两次空目录复测结果相同。

| 观察 | 原版 | 修订后 |
|---|---|---|
| 54 次确定故障 | 检出 18，漏检 36 | 检出 54，漏检 0 |
| 58 次正常呈现 | 放行 54，误拦 4 | 放行 58，误拦 0 |
| 4 次局部渐变 | 放行 4 | 待看图 4，实读均有低对比问题 |
| 58 次正常读稿 | 8 次原文缺失或重复 | 58 次指定文字有且仅有一份 |
| 原浏览器用例及真实缩放 | 18 项、125% 和 200% 通过 | 同左 |

135 组摘要在相同教学动作下改变条件，保留程序输出和三种范围对应。原始历史脚本按预期拒绝，两套适配回放均通过。单测共 299 项，常规环境通过 289 项，跳过 10 项。隔离安装凭据依赖后该组 17 项通过，剩余目录符号链接用例因权限未测。另跑流式响应 40 项、Node 50 项及课程交互回归。所有测试使用合成数据。实际课文的生成、教学取舍和阅读意见另存本地验收目录。
