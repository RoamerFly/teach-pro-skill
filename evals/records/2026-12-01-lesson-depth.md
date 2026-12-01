# 第一轮课节深度优化与预测题干修复

状态：未发布开发稿。日期：2026-12-01。沿用正式版1.2.0，不创建新版本或标签。

## 预测题干

根因：旧脚本只复制题目容器内部内容，并移除label；统计预测题的完整任务写在容器前，容器内只有通用标签和回答框，弹窗因此缺少对象、数据与条件，且重复呈现同一标签。

修复后先在移动控件前提取题干：新结构支持data-homework-question与aria-describedby，旧页兼容紧邻的题目段落与完整问题标签。短标题、完整题干与输入标签分别展示；输入字段仍只移动一次，原ID和保存键保留。选填预测可空白返回课堂。

真实浏览器覆盖三道预测的完整题干、数据条件、标题唯一性、保存恢复，以及旧页“容器前题干”和“标签承载问题”两种结构。题目外部引用的ID保留在课堂原位，复制到弹窗的内容清除ID，避免重复。

![修复后的预测弹窗包含完整样本、改变条件和作答要求](../artifacts/2026-12-01-lesson-depth/prediction-complete.png)

## 正式课深度规则

DAILY-LESSON-FORMAT作为主要规范，明确一项核心能力可包含相连的概念、机制、方法与应用。主Skill、质量清单和模板引用这项规则，减少“一个目标”被解释为一个很小知识点的情况。

编写流程从能力反推概念和步骤，讲透机制、公式或状态变化，带着完成贯穿案例，再改变条件作对照，最后用少量综合作业收集证据。普通正式课以30—45分钟作为可调整学习预算，约2000—3500字作为中文概念讲解初稿参考，代码、公式、过程表和互动教学量另行考虑；这些是产品编写参考，不是研究证明的统一时长或字数标准，实际节奏由学员反馈校准。

## 本轮示范

| 例子 | 实现 | 静态课堂文字量 |
| --- | --- | ---: |
| 安全Agent循环 | 贯穿情报案例、角色与状态、过程图、三轮完整运行、Python伪代码讲读、四种情境/预算对照、一次综合应用与阅读/视频导学 | 3738字符 |
| 梯度下降 | 损失动机、导数来源、更新推导、三步计算表、学习率实验、收敛条件分析、代码讲读与曲率迁移 | 2461字符 |

文字量使用检查器的teaching_characters口径，包括课堂代码、表格和讲解，排除题干、控件与原始回答；用于描述本轮实际内容，不是教学效果指标。其他短篇组件样例继续标为体验材料，移除构建器固定的15/20分钟用时，完整课采用可调整的学习预算。

Agent例为教学编写的合成内容，公告与候选动作均为模拟。回放通过实际工具白名单、状态更新、证据检查和轮次预算产生结果，支持回退和重置。正常情境三轮决策、两次工具调用；注入候选被拒绝不增加调用数；读取失败保留错误观察；2轮预算在第二次执行后结束，保留已有证据。

原理参考 [Anthropic：Building effective agents](https://www.anthropic.com/research/building-effective-agents)，执行边界参考 [OWASP提示注入防护](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html)。HTML导学提供具体用途与阅读主题，视频只核对公开简介，不编造精确时间戳。教学示例的预算、字段、程序与讲解由本项目编写。

![完整Agent课的过程回放与邻近代码讲解](../artifacts/2026-12-01-lesson-depth/agent-loop-desktop.png)

![同一课节的手机深色布局](../artifacts/2026-12-01-lesson-depth/agent-loop-mobile.png)

## 验证

- Python全量179项，170通过、9项系统凭据环境测试跳过；Node38项通过；流式回答40项通过；Skill结构校验通过。
- 深度课浏览器：三道预测题、两种旧结构、Agent四种情境/预算、6组桌面/笔记本/手机明暗布局、回退重置、作业文件保存与刷新恢复、打印通过。无页面异常、失败HTTP请求或外部请求。
- 作业原回归：红/绿状态、疑难弹窗、选填空白返回、即时Tutor快照、file和无JS回退通过。
- 四类交互浏览器：24组布局、数学计算与步进、作答恢复与模拟模型快照通过。
- 赛事目录重排后，构建完整Agent课并运行结构检查通过；已有工作区与学员原始答案不改。
- 图片来自实际浏览器，按串行约定完成本轮截图自查。浏览器结构化结果见 [browser-results.json](../artifacts/2026-12-01-lesson-depth/browser-results.json)。

本轮验证课程规则、示范深度与运行组件；未把手写示范或模拟作答当成宿主Agent生成质量或真实学习效果。后续TeleAgent检验使用简短学习需求，观察新版规则是否真正改变生成结果。

## 复现

```sh
python teach-pro/scripts/build_deep_example.py <新的Agent课程目录>
python teach-pro/scripts/build_interactive_example.py <新的交互体验目录>
python teach-pro/scripts/check_course.py <课程目录> --json
python -X utf8 -B -m unittest discover -s tests -p "test_*.py"
node --test "tests/*.test.cjs"
```

开发环境配置Playwright、TEACH_PRO_PYTHON与TEACH_PRO_BROWSER后运行tests/lesson-depth.browser.cjs；学员运行无需Playwright或前端构建环境。
