# Teach Pro 1.2.2 教学规则内容对照

对照固定基座与1.2.2教学正文，按现版正文字符量加权估算：**约68%新增、27%实质改写、5%语义保留**。运行层另新增**13份源码、5,420行**，单独核算。

## 范围与方法

- 基座：[mattpocock/skills 的 teach](https://github.com/mattpocock/skills/tree/6f7f7831a625f040a8e06a0e7954826b87ce775a/skills/productivity/teach)，固定提交`6f7f7831a625f040a8e06a0e7954826b87ce775a`，5份顶层教学Markdown。
- 当前：[1.2.2教学正文冻结快照](https://github.com/RoamerFly/teach-pro-skill/tree/6bdb7f661bbd5da11880449ca426fda2750ff90a/teach-pro)，固定提交`6bdb7f661bbd5da11880449ca426fda2750ff90a`，21份顶层教学Markdown。发布前冻结教学正文；版本号、README与更新记录不参与正文计算。
- 沿用[1.2.0对照](./2026-11-29-upstream-content-comparison.md)的提取与分类口径，逐段对照全部102个基座条目；635个规范化内容未变的条目沿用原判断，123个新增或变更条目重新审阅。
- 段落、列表项和表格数据行为单位；翻译、同义改写、顺序调整计入语义保留。对应规则的决策流程、证据门槛或操作要求实质改变时计入重写；混有继承与新要求的整段归入重写。
- README、CHANGELOG、VERSION、YAML元信息、标题、围栏代码、纯导航链接和表头分隔不计入正文。去除空白与Markdown装饰后，保留正文、标点和行内标识符，按Unicode字符计量。
- 各类比例 = 该类现版有效字符量 ÷ 全部现版教学正文有效字符量。源码、模板、第三方依赖、示例、测试和图片与正文比例分开统计。

## 汇总

| 分类 | 条目数 | 有效字符量 | 字符加权占比 |
| --- | ---: | ---: | ---: |
| 新增 | 450 | 35,502 | 67.53% |
| 实质重写 | 216 | 14,301 | 27.20% |
| 语义保留 | 92 | 2,770 | 5.27% |
| 合计 | 758 | 52,573 | 100.00% |

新增内容集中在网页作答与同步、独立课内答疑、交互组件和界面运行协议；实质重写集中在完整课节、访谈评估、学习证据与正式/补充课安排。使命驱动、学习记录、长期保持和共享组件优先等基座思想继续沿用。

## 分文档结果

| 文档 | 有效字符量 | 新增 | 重写 | 保留 |
| --- | ---: | ---: | ---: | ---: |
| SKILL.md | 7,061 | 27.1% | 61.4% | 11.5% |
| COURSE-WORKSPACE-SPEC.md | 1,182 | 55.6% | 27.1% | 17.3% |
| DAILY-LESSON-FORMAT.md | 2,690 | 20.1% | 78.2% | 1.6% |
| ENTRY-ASSESSMENT-FORMAT.md | 1,160 | 45.7% | 54.3% | 0.0% |
| EXERCISE-FORMAT.md | 1,431 | 68.3% | 28.4% | 3.2% |
| GLOSSARY-FORMAT.md | 382 | 8.9% | 12.0% | 79.1% |
| HTML-OUTPUT-SPEC.md | 10,823 | 88.3% | 9.7% | 2.0% |
| INTERACTIVE-TEACHING-SPEC.md | 3,437 | 72.4% | 24.7% | 2.9% |
| LEARNER-PROFILE-FORMAT.md | 213 | 0.0% | 84.5% | 15.5% |
| LEARNING-RECORD-FORMAT.md | 688 | 20.2% | 50.0% | 29.8% |
| LESSON-DELIVERY-POLICY.md | 1,432 | 86.3% | 13.7% | 0.0% |
| LOCAL-SYNC-SPEC.md | 1,900 | 97.1% | 2.9% | 0.0% |
| LOCAL-TUTOR-SPEC.md | 8,488 | 98.4% | 1.6% | 0.0% |
| MISSION-FORMAT.md | 217 | 0.0% | 0.0% | 100.0% |
| QUALITY-CHECKLIST.md | 5,614 | 73.7% | 21.7% | 4.6% |
| RESOURCE-SELECTION-POLICY.md | 2,029 | 33.9% | 62.5% | 3.6% |
| RESOURCES-FORMAT.md | 447 | 8.7% | 64.4% | 26.8% |
| ROADMAP-FORMAT.md | 149 | 73.8% | 26.2% | 0.0% |
| TEACHING-MODES.md | 1,717 | 56.4% | 37.7% | 5.9% |
| WEEKLY-REVIEW-FORMAT.md | 45 | 0.0% | 22.2% | 77.8% |
| WRITING-POLICY.md | 1,468 | 87.7% | 12.3% | 0.0% |

## 运行层与复算

运行规模沿用原口径：只统计`teach-pro/assets/`直接包含的`.py`、`.js`和`.css`，共13份、5,420个物理行（含注释与空行）；基座相同范围没有这些运行源码。第三方库、HTML模板、启动器、课程示例、测试和构建脚本另计。

[逐条数据](./2026-12-04-upstream-content-comparison.json)保存来源路径、行号、正文哈希、字符量、语义分类、理由和对应基座条目。分类是可审阅的语义判断，计算脚本核对来源、覆盖和算术。

```sh
git clone https://github.com/mattpocock/skills.git ../teach-baseline
python scripts/compare_upstream_content.py --upstream ../teach-baseline --record evals/records/2026-12-04-upstream-content-comparison.json
```
