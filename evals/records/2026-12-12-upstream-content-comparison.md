# Teach Pro 1.3.0 与 teach 基座的内容对照

[Teach Pro 正式版 1.3.0](https://github.com/RoamerFly/teach-pro-skill/tree/09f15df0f8fc021292ed0eb2bc3302d796c02461/teach-pro) 的 24 份教学规则文档共 792 个正文单元，60,163 个有效字符。对照 [mattpocock/skills 中 teach 的固定快照](https://github.com/mattpocock/skills/tree/6f7f7831a625f040a8e06a0e7954826b87ce775a/skills/productivity/teach) 的 5 份文档、102 个单元。该快照用于版本间一致比较，最早引入的具体提交尚未确定。

| 分类 | 单元数 | 有效字符 | 占 1.3.0 教学正文 | 判断举例 |
| --- | ---: | ---: | ---: | --- |
| 新增 | 522 | 44,925 | 74.67% | 先修关系与示范锚点、作答同步协议、课内答疑、交互组件接入和验收 |
| 实质改写 | 202 | 13,383 | 22.24% | 从读取学习记录选择新课，扩展到按解释、应用和迁移表现分别安排主课与补充课 |
| 语义保留 | 68 | 1,855 | 3.08% | 沿用学习使命、学习记录和术语维护等规则，包含翻译、换序和同义改述 |

## 统计方法

- 范围与[1.2.2 对照](./2026-12-04-upstream-content-comparison.md)保持一致。仅统计两个固定提交中技能根目录的教学 Markdown，排除 README、CHANGELOG、VERSION、子目录、页首元数据、标题、围栏代码、纯链接导航、表头及格式符号等。术语、行内标识符和标点计入。示例课程和运行源码单独处理。
- 以段落、单条列表项和表格数据行为单位。同一路径且原文哈希相同的 638 个单元沿用上次判断，154 个新增或变化的单元重新分类。一个单元兼有继承内容和实质变化时，整体计入实质改写。重复规则保留，完全相同的重复文本多计 4 个字符。
- 每类权重为该类有效字符数除以 60,163。表格独立四舍五入。比例描述正式版教学规则的构成，只适用于所列文档，不能用于推算项目原创率、开发工时或教学效果。后续 main 分支的教材扩充和未发布规则未计入。
- 分类由助手按语义判断。[逐条标注](./2026-12-12-upstream-content-comparison.json)给出路径、行号、摘要哈希、类别、理由及可对应的上游条目。复算脚本核对来源、覆盖、引用和数值，语义归类可依原文另行审阅。

## 各文档组成

| 文档 | 有效字符 | 新增 | 实质改写 | 保留 |
| --- | ---: | ---: | ---: | ---: |
| SKILL.md | 2,327 | 21.0% | 79.0% | 0.0% |
| AUTHORING.md | 2,964 | 88.3% | 11.7% | 0.0% |
| COURSE-WORKSPACE-SPEC.md | 1,264 | 58.5% | 25.3% | 16.2% |
| DAILY-LESSON-FORMAT.md | 2,922 | 25.0% | 73.5% | 1.5% |
| ENTRY-ASSESSMENT-FORMAT.md | 1,197 | 44.3% | 55.7% | 0.0% |
| EXERCISE-FORMAT.md | 2,249 | 71.4% | 26.6% | 2.0% |
| GLOSSARY-FORMAT.md | 382 | 8.9% | 12.0% | 79.1% |
| HTML-OUTPUT-SPEC.md | 11,200 | 90.5% | 7.6% | 1.9% |
| INTERACTIVE-TEACHING-SPEC.md | 4,383 | 73.2% | 26.8% | 0.0% |
| KNOWLEDGE-PLANNING-SPEC.md | 3,417 | 91.2% | 8.8% | 0.0% |
| LEARNER-PROFILE-FORMAT.md | 213 | 0.0% | 84.5% | 15.5% |
| LEARNING-RECORD-FORMAT.md | 688 | 20.2% | 50.0% | 29.8% |
| LESSON-DELIVERY-POLICY.md | 1,518 | 81.4% | 18.6% | 0.0% |
| LOCAL-SYNC-SPEC.md | 1,900 | 97.1% | 2.9% | 0.0% |
| LOCAL-TUTOR-SPEC.md | 8,673 | 98.4% | 1.6% | 0.0% |
| MISSION-FORMAT.md | 217 | 0.0% | 0.0% | 100.0% |
| QUALITY-CHECKLIST.md | 5,716 | 74.0% | 21.5% | 4.5% |
| RESOURCE-SELECTION-POLICY.md | 2,029 | 33.9% | 62.5% | 3.6% |
| RESOURCES-FORMAT.md | 447 | 8.7% | 64.4% | 26.8% |
| ROADMAP-FORMAT.md | 149 | 73.8% | 26.2% | 0.0% |
| TEACHING-MODES.md | 2,062 | 47.3% | 47.8% | 4.9% |
| TEACHING-QUALITY-GATES.md | 2,641 | 100.0% | 0.0% | 0.0% |
| WEEKLY-REVIEW-FORMAT.md | 45 | 0.0% | 22.2% | 77.8% |
| WRITING-POLICY.md | 1,560 | 82.5% | 17.5% | 0.0% |

## 运行层与复算

仅计算技能 assets 目录直接包含的 Python、JavaScript、CSS 文件。上游同一位置没有此类源码，1.3.0 有 15 份，共 6,259 个物理行，含注释与空行。排除第三方依赖、子目录、HTML 模板、启动器、测试、课程示例和构建脚本。逐文件行数见逐条标注中的 runtime.by_file。

在保留相应提交历史的本项目根目录运行以下命令。

```sh
git clone https://github.com/mattpocock/skills.git ../teach-baseline
python scripts/compare_upstream_content.py --upstream ../teach-baseline --record evals/records/2026-12-12-upstream-content-comparison.json
```
