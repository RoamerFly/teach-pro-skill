# Teach Pro 阅读与交互验收

基线 `d4d294e`。本轮仅更新主分支的开发包，正式标签保持不变。[浏览器原始测量摘要](browser.json)保留 30 组页面宽度、10 次本地导航和作业实测结果。

## 学员能看到的变化

- [配方图](cups.png)把原先两杯和新增三杯分组。每杯都标 6 克，读者可对照总量变化。表格保留精确值。摘要阅读直接从研究材料的疑问切入。
- [继续阅读](resume.png)只使用本机最近读过的小节。单课首页按问题跳转，多课首页保留顺序课名。另用复制配方计划的两页测试夹具验证第二课跳转、后退、续读和锚点。
- [实验记录](empty.png)按真实字段值切换，允许回到实验。作答中途关闭继续保留草稿，明确完成后显示已作答，再编辑会回到草稿。完成标记和阅读位置只存当前浏览器，学习判断仍依据作答本身。
- [静态答疑](copy.png)复制课名、选文和问题。课程服务中断、服务可用但未配置、模型已配置分别提供重连、设置和提问入口。

## 复现与结果

使用 Windows、Python 3.11、Chrome 159 和 Playwright。在仓库根目录执行。输出位置使用新的临时目录，浏览器脚本使用独立用户数据和模拟输入。

```powershell
$qa = Join-Path $env:TEMP ([guid]::NewGuid().ToString())
New-Item -ItemType Directory $qa
$env:TEACH_PRO_BROWSER = "C:/Program Files/Google/Chrome/Application/chrome.exe"
$env:HOMEWORK_QA_DIR = "$qa/dialog"
python -B teach-pro/scripts/render_planned_course.py teach-pro/references/examples/recipe-ratios "$qa/recipe" --runtime system --json
python -B scripts/build_interactive_example.py "$qa/interactive"
python -B tests/browser_learning_states.py "$qa/interactive" "$qa/recipe" "$qa/states"
python -B tests/browser_course_actions.py "$qa/actions" --browser "$env:TEACH_PRO_BROWSER"
python -B tests/browser_tutor_feedback.py teach-pro "$qa/tutor" --browser "$env:TEACH_PRO_BROWSER"
node tests/homework-dialog.browser.cjs
python -B -m unittest discover -s tests -p "test_*.py"
python -B tests/response_limits.py
node --test tests/assessment-save.test.cjs tests/visual-ui.test.cjs tests/tutor-defaults.test.cjs tests/course-demo-integrity.test.cjs tests/capture-response.test.cjs tests/interactive-models.test.cjs tests/teaching-components-models.test.cjs tests/agent-loop-model.test.cjs tests/interface-model.test.cjs
```

| 范围 | 结果 |
| --- | --- |
| Python | 262 项中 252 通过，9 项系统密钥环不可用、1 项目录符号链接权限不足而跳过。响应限额另 40 项通过 |
| Node | 50 项通过 |
| 桌面页面 | 配方课 3 页、交互样例 7 页。1440×900 浅色、800×650 深色、720×450 浅色均无整页水平溢出。人工抽看图文、表格、设置和弹窗 |
| 作业 | 1440、1024、800 三种宽度各测深浅主题。输入、刷新、同步、清空、打印、无脚本和即时答疑快照通过。模拟上游收到最新答案、疑难和实验数据 |
| 答疑 | 真实剪贴板和模拟回答，已核对静态带引用复制、未配置、断线重连、已配置、历史恢复与代码复制。网络中断和模型返回用测试数据模拟 |
| 旧课 | 在基线交互课程副本执行 `python teach-pro/scripts/upgrade_assets.py <课程副本> --apply`，用同一组状态测试复测深浅主题。课程 HTML 与保存键保留 |
| 依赖 | 各建 5 个新浏览器上下文交替打开基线与本轮配方课，监听脚本请求。静态页排版相关请求从 3 个降到 0，减少 79,630 字节。导航 loadEventEnd 中位数约 142 与 105 毫秒，波动较大。未单独测首次模型响应耗时 |
| 构建 | 配方课无结构错误和视觉警告。普通构建使用示例资料，缺少首次访谈的提醒保留。另由答疑浏览器用例带模拟画像验证分次学习停点。公开站点构建 254 个文件 |

复测修正过三处问题。隐藏非空字段会让答疑漏读实验数据，旧题收集控件时会带走打印用的书写区，多课程测试还曾误等另一门课的阅读标记。现分别检查实际快照、打印题干与书写区、当前课程的课页和小节。

样例来自仓库作者材料。没有测试真实学员学习效果、外部模型、TeleAgent、其他桌面系统或浏览器界面的实际缩放。桌面窗口宽度检查只覆盖上述尺寸。
