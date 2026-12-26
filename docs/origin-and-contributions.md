# 学途智伴的项目来源与改进

[返回学途智伴首页](../README.md) · [查看教学指令](../teach-pro/SKILL.md)

学途智伴（Teach Pro）以 Matt Pocock 的 [mattpocock/skills](https://github.com/mattpocock/skills) 中的 [teach Skill](https://github.com/mattpocock/skills/tree/6f7f7831a625f040a8e06a0e7954826b87ce775a/skills/productivity/teach) 为基座。我们沿用了从学习目标出发、逐课生成 HTML 教材、维护学习记录与术语表、续课时读取记录的思路。上游采用 MIT 许可，完整版权与许可声明随 Skill 一同分发，见 [UPSTREAM-LICENSE](../teach-pro/UPSTREAM-LICENSE)。

## 我们改进了什么

在[按钮课](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/lessons/0001-actions.html#try-actions)里，学习者能叫出分裂按钮的名字，还要判断什么场景需要默认动作。如果他把每次都要先选格式的下载操作也做成一键执行，教学 Agent 可以用一节补充课对比主按钮与菜单的点击结果，再让他独立设计分享入口。

| 环节 | Teach Pro 的具体工作 | 实现与依据 |
| --- | --- | --- |
| 确定起点 | 首次跟学结合六项访谈安排起点和学习时长，区分自述、暂时假设和实际作答。认识术语、理解原理和动手实践各有不同的讲法。 | [教学模式](../teach-pro/SKILL.md#从学习者这次要做的事开始) · [知识规划](../teach-pro/KNOWLEDGE-PLANNING-SPEC.md) |
| 组织讲解 | 先讲必要知识，再带做完整示范。练习围绕已经解释过的内容，课后资料标明相关位置和阅读任务。 | [正式课设计](../teach-pro/DAILY-LESSON-FORMAT.md) · [练习设计](../teach-pro/EXERCISE-FORMAT.md) |
| 设计交互 | 按知识关系选择图解、参数实验、步骤回放或原文标注。教学 Agent 可以复用和组合现有示例，也可以编写专属组件。 | [设计索引](../teach-pro/template-library/INDEX.md) · [组件扩展](../teach-pro/template-library/extension/author.md) |
| 记录与答疑 | 本地服务把作答、疑难和对话按课保存。提问时可以带入刚填写的内容，切换问题版本后沿选中分支继续讨论。 | [本地同步](../teach-pro/COURSE-WORKSPACE-SPEC.md#本地同步) · [课内答疑](../teach-pro/LOCAL-TUTOR-SPEC.md) |
| 安排下一课 | 结合解释、应用和换题表现调整难度。正式课推进新目标，相关补充课分别处理具体难点，同一课可关联多节补充课。 | [逐课交付](../teach-pro/LESSON-DELIVERY-POLICY.md) · [课程工作区](../teach-pro/COURSE-WORKSPACE-SPEC.md) |
| 构建与迁移 | 按目标桌面系统生成启动入口，提供课程构建与资源升级工具。适配的便携课程可在同系统、同架构的电脑之间迁移。 | [课程构建](../teach-pro/AUTHORING.md) · [便携课程说明](../README.md#生成新课时选择环境) |

## 1.4.0 的改写规模

[Teach Pro 1.4.0 的 Skill 源码](https://github.com/RoamerFly/teach-pro-skill/tree/ac4942b4a4879c8e2e5ab814e4635c754de9a49a/teach-pro)中，13 份教学规则文档共含 **252 个正文单元、26,293 个有效字符**。与 teach 基座的 5 份文档逐段对照，按有效字符数加权估算如下。

| 类别 | 正文单元 | 有效字符 | 占比 | 如何判定 |
| --- | ---: | ---: | ---: | --- |
| 新增 | 169 | 19,572 | **74.44%** | 基座中没有对应规则，如作答同步、课内答疑配置和组件验收。 |
| 实质改写 | 82 | 6,693 | **25.46%** | 沿用教学目标，改变判断依据或执行步骤，如根据作答分别安排正式课与补充课。 |
| 语义保留 | 1 | 28 | **0.11%** | 单元整体保留原有含义，包括翻译和同义改述，如确认学习用途。 |

同一段中既有继承又有实质变化时，整段计为改写。保留比例只统计整段同义的内容。百分比各自四舍五入，合计可能有尾差。

**运行层单独统计。** `teach-pro/assets/` 直属的 15 个 Python、JavaScript 和 CSS 文件共 6,932 行，含注释和空行。可选动效扩展包含七组可运行参考，[月相与声波实验](https://roamerfly.github.io/teach-pro-skill/#experiments)展示了参考之外的两种设计。扩展、第三方依赖、模板、示例、测试及构建脚本均在统计范围之外。

## 统计口径与复核

以段落、列表项和表格数据行为单位，去掉标题、纯导航、代码块、空白与 Markdown 格式标记。每类占比等于该类字符数除以全部教学规则的有效字符数。

语义分类由 AI 助手依据[上游固定快照](https://github.com/mattpocock/skills/tree/6f7f7831a625f040a8e06a0e7954826b87ce775a/skills/productivity/teach)逐项判断。比例描述教学规则的正文构成。可在[逐条对照数据](../evals/records/upstream-content-comparison.json)中查看文件、行号、分类理由和基座条目。

在包含完整提交记录的仓库根目录执行以下命令，[复算脚本](../scripts/compare_upstream_content.py)会默认核对当前统计的源码、哈希、覆盖范围、引用和数值。

```sh
git clone https://github.com/mattpocock/skills.git ../teach-baseline
python scripts/compare_upstream_content.py --upstream ../teach-baseline
```
