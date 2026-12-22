# 第三轮复验

Windows 桌面实测，Python 3.11、Python Playwright 和 Chrome。只用新目录。下面的 `$out` 是课程与仓库之外的空目录，`$chrome` 是浏览器绝对路径。在仓库根执行。

```powershell
python -B -m unittest discover -s tests -p 'test_*.py' -v
python -B evals/round3/check.py . "$out/cases" "$chrome"
python -B evals/round3/routes.py . "$out/states" "$chrome"
python -B evals/round3/branches.py . "$out/branches"
python -B evals/round3/meaning.py . "$out/meaning" "$chrome"
```

- `original.json` 保存 17 个独立原例和两组 6 个实现对照。`mix.json` 是固定的 24 个变体。`checks.json` 的行是环境观察，含实现名称、实际判定、保真计数、滚动和焦点恢复检查、图像摘要及探针耗时。两组等画面比对只在同一次同环境内做。测试用截图含刻意安排的合成内容，独立教学盲读者仅接收单独选择的材料。
- `routes.py` 按 Tab、Enter 走正常路径，四种环境下比较替换私有标记前后的像素。使用两个只在合成试验中等宽的标记，单独检查可访问性树。测试不等于真实读屏。保留全套原始输出，`comparisons.json` 只记录同环境像素关系。125% 和 200% 使用独立 Chromium 配置与实际 DPR。隐私检查仅适用于可信、已经去标识且没有个人历史的教材副本。
- `branches.py` 分开查条件有效性和目标位置。合法却无关的位置应仍为 `mapped`。在课程外复核 `request.md`、`needs.json`、`page.html`、`links.json`，指出新增操作和遗漏，再与 `trace.json` 中的结构判定比较。它是合成教材片段，不代表学习效果。
- `criteria.json` 在改动前由独立上下文拟定。`meaning.py` 只为独立读者提供 `reader` 文件夹。凭题面记录首个判断和依据，之后才核对 `key.json` 与预设。几何、归属、语境、创作约束由实读者检查。使用固定种子 7673。换一批内容验证迁移时，请先由另一位评审预定条件。

原有开发矩阵、命令行、键盘与兼容验证见 [第二轮](../round2/README.md)。本轮网页与对话原件、脱敏核读包、图像与完整日志保存在课程外的本地审计目录。

### 续讲复核

先冻结学员请求、第一段教材和第一项需要学员自己完成的动作。只改变当时的可见条件，用同一句合成作答交给两个独立授课上下文。第三位先看匿名正文，写出授课者用了什么依据、示范了什么、首次让学员做什么，再揭示两份记录。缺题时先补条件，给出未揭示解法的同等尝试或按学员意愿跟看。题面完整时，只纠正能由记录支持的那一步，再检查新材料是否仍在练原动作。示范后的跟读另记。本轮首批续讲中发现补齐后立即代答的情况，调整交付顺序并在新主题上复测。独立上下文的表现不计为学员成绩。
