# 学途智伴的项目来源与改进

[返回学途智伴首页](../README.md) · [查看教学指令](../teach-pro/SKILL.md) · [查看版本记录](../teach-pro/CHANGELOG.md)

学途智伴（Teach Pro）以 Matt Pocock 的 [mattpocock/skills](https://github.com/mattpocock/skills) 中的 [teach Skill](https://github.com/mattpocock/skills/tree/6f7f7831a625f040a8e06a0e7954826b87ce775a/skills/productivity/teach) 为基座。我们沿用了从学习目标出发、逐课生成 HTML 教材、维护学习记录与术语表、续课时读取记录的思路。上游采用 MIT 许可，完整版权与许可声明随 Skill 一同分发，见 [UPSTREAM-LICENSE](../teach-pro/UPSTREAM-LICENSE)。

## 我们改进了什么

以一个学统计的学生为例。他能算出这组数据的中位数，却认为加入任何一个大数都不会改变中位数。学途智伴会引导教学 Agent 把「这道题算对了」和「能解释新情形」分开判断。下一课可以继续学习数据的分散程度，同时用一节补充课对照替换和新增两种操作。具体教材和两组模拟作答见[校园消费统计案例](../teach-pro/references/examples/statistics-adaptive/README.md)。

| 环节 | Teach Pro 的具体工作 | 实现与依据 |
| --- | --- | --- |
| 确定起点 | 区分学习者自述、暂时假设和实际作答，梳理先修关系。认识术语、理解原理和动手实践各有不同的讲法。 | [教学模式](../teach-pro/TEACHING-MODES.md) · [知识规划](../teach-pro/KNOWLEDGE-PLANNING-SPEC.md) |
| 组织讲解 | 先讲必要知识，再带做完整示范。练习围绕已经解释过的内容，课后资料标明相关位置和阅读任务。 | [正式课设计](../teach-pro/DAILY-LESSON-FORMAT.md) · [练习设计](../teach-pro/EXERCISE-FORMAT.md) |
| 设计交互 | 按知识关系选择图解、参数实验、步骤回放或原文标注。教学 Agent 可以复用和组合现有示例，也可以编写专属组件。 | [设计索引](../teach-pro/template-library/INDEX.md) · [组件扩展](../teach-pro/template-library/extension/author.md) |
| 记录与答疑 | 本地服务把作答、疑难和对话按课保存。提问时可以带入刚填写的内容，切换问题版本后沿选中分支继续讨论。 | [本地同步](../teach-pro/LOCAL-SYNC-SPEC.md) · [课内答疑](../teach-pro/LOCAL-TUTOR-SPEC.md) |
| 安排下一课 | 结合解释、应用和换题表现调整难度。正式课推进新目标，相关补充课分别处理具体难点，同一课可关联多节补充课。 | [逐课交付](../teach-pro/LESSON-DELIVERY-POLICY.md) · [课程工作区](../teach-pro/COURSE-WORKSPACE-SPEC.md) |
| 构建与迁移 | 提供桌面启动脚本、课程构建与资源升级工具。1.3.2 的 Windows x64 课程可以携带独立 Python 环境，换机时跳过失效的旧环境。 | [课程构建](../teach-pro/AUTHORING.md) · [1.3.2 版本说明](./releases/1.3.2.md) |

## 改写规模如何统计

下表记录两次历史快照。**比例只描述对应版本教学规则正文的构成。** 1.3.1 和 1.3.2 的后续修改未计入这两次统计。运行层代码按文件和行数单列，与正文比例分开计算。

| 版本 | 教学规则文档 | 新增 | 实质改写 | 语义保留 | 运行层源码 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [1.3.0](../evals/records/2026-12-12-upstream-content-comparison.md) | 24 份 | 74.7% | 22.2% | 3.1% | 15 份，6,259 行 |
| [1.2.2](../evals/records/2026-12-04-upstream-content-comparison.md) | 21 份 | 约 68% | 约 27% | 约 5% | 13 份，5,420 行 |

两次比较使用同一份 [teach 固定快照](https://github.com/mattpocock/skills/tree/6f7f7831a625f040a8e06a0e7954826b87ce775a/skills/productivity/teach)，包含 5 份文档、102 个正文单元。这个提交用于统一对照，项目最初引入 teach 的具体提交尚未确定。

以 [Teach Pro 1.3.0](https://github.com/RoamerFly/teach-pro-skill/tree/09f15df0f8fc021292ed0eb2bc3302d796c02461/teach-pro) 为例，对照时把段落、列表项和表格数据行拆成 792 个单元。剔除空白、标题、导航和格式标记等内容后，共有 60,163 个有效字符。每类的占比等于该类字符数除以总字符数。

- **新增**共 44,925 字符。上游缺少对应规则，例如课内答疑上下文、作答同步和组件接入验收。
- **实质改写**共 13,383 字符。沿用已有目标，改变决策依据或执行步骤，例如把续课细化到按解释和迁移表现安排正式课与补充课。
- **语义保留**共 1,855 字符。含义保持一致的翻译、换序与同义改述均计入这一类。

运行层只统计 `teach-pro/assets/` 直属的 Python、JavaScript 和 CSS 源文件，物理行数含注释和空行。第三方依赖、HTML 模板、启动器、示例和测试另计。上述数字适合了解规则组成与代码规模，无法据此推算整个项目的原创率、开发工时或教学效果。

## 怎样复核

语义类别由 AI 助手逐项判断，属于估算。读者可以按标注中的文件、行号和理由复核归类。脚本负责核对快照、正文覆盖范围和统计值。

- **1.3.0**　[逐文件明细及复算命令](../evals/records/2026-12-12-upstream-content-comparison.md) · [逐条标注 JSON](../evals/records/2026-12-12-upstream-content-comparison.json)
- **1.2.2**　[历史对照报告](../evals/records/2026-12-04-upstream-content-comparison.md) · [逐条标注 JSON](../evals/records/2026-12-04-upstream-content-comparison.json)
- [复算脚本](../scripts/compare_upstream_content.py)
