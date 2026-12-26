# 验证与教学行为案例

[四堂短课的跨学科动效盲测](records/motion-blind.md)记录了几何、天文、数据处理与声学的独立选型、库外设计和换位过程遮挡。

## 运行与发布检查

在仓库根目录运行：

```sh
python -X utf8 -B -m unittest discover -s tests -p "test_*.py"
python -X utf8 -B tests/response_limits.py
node --test tests/course-demo-integrity.test.cjs
```

检查覆盖课程结构、题后输入、启动器、作答同步、上下文、流式对话、分支与附件、凭据适配、统一安装包、校验值和引用完整性。跨平台检查由 `.github/workflows/release.yml` 执行。

用已安装的 Playwright 和 Chrome 复测构建后的展示站。`SITE` 指向站点根目录，`REPORT.json` 写在站点外。桌面脚本扫描初态，操作验证覆盖四个实验，判读范围见[独立选型记录](records/independent-motion.md)。

```sh
python -X utf8 -B evals/check_desktop.py SITE REPORT.json
python -X utf8 -B evals/check_studio.py SITE
```

## 固定示例与开发工具

从仓库根目录运行下列命令，输出目录需为新目录。示例由预写素材构建，用于复现页面和检查运行行为。可用环境变量 `EXAMPLE_SKILL_ROOT` 指向已解压的 `teach-pro/`，默认使用当前仓库的 Skill。

```sh
python scripts/build_example.py ../assessment --stage assessment
python scripts/build_adaptive_example.py ../adaptive
python scripts/build_interactive_example.py ../interactive
python scripts/build_deep_example.py ../agent-loop
python scripts/build_interface_course.py ../interface
python scripts/build_representative_courses.py ../representative
```

[五门课程材料](../example/fixtures/reconstructed/README.md)和[最小页面样例](../example/fixtures/statistics/README.md)用于开发验收。维护画廊时运行 `python scripts/build_gallery.py` 会重建所选 Skill 下的展示页，提交前检查差异。

## 教学行为检查

[教学指南精简与独立授课对照](./records/2026-12-23-lean/README.md)包含包内差异、桌面实测与复现步骤。开发用[流程案例](../tests/fixtures/agent-loop/README.md)和[界面案例](../tests/fixtures/interface-design/README.md)由仓库构建器读取。

使用独立课程目录和模拟学员，按 [三项教学关卡](./teaching-gates.md) 验证访谈、第一课和动态续课。[概念条件复核标准](./concept-boundary-rubric.md)用于核对解释、图注、例题与练习的一致性。

- [TeleAgent 高等数学运行记录](./records/2026-11-27-teleagent-live.json)：自然学习请求、访谈、网页作答、补充课与新正式课。
- [Python 3.10 兼容性记录](./records/2026-11-28-python310-compatibility.json)：运行、启动、凭据存储和重启恢复。
- [统计学自适应案例](../teach-pro/references/examples/statistics-adaptive/README.md)：同一首课、不同模拟作答与后续教学安排，可本地构建。

以上运行记录保留产生时的版本与测试条件。模拟学员的运行验证与真实学员的长期学习效果分别记录。

[交互教学升级阶段验收](./records/2026-12-01-stage-acceptance.md)汇总当前实现、浏览器、双包与跨平台CI证据；[新版宿主复测输入](./fixtures/interactive-host-retest.json)用于恢复TeleAgent操作后的串行验证，当前状态为待执行。

浏览器脚本位于 `tests/*.browser.cjs`，按需使用已有 Playwright 与浏览器；通过 `TEACH_PRO_PYTHON` 和 `TEACH_PRO_BROWSER` 指定本地运行环境。测试使用独立临时副本，原始学习记录留在课程工作区。
