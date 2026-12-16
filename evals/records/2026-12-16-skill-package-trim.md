# Skill 安装包精简与独立建课验证

以 cb57b42 对应的本机 Teach-Pro.zip 为对照。旧包 185 个文件，652,536 字节。新包 159 个文件，556,147 字节，解压合计 1,319,007 字节，最大成员 assets/style.css 为 98,443 字节。

- 开发测试移到 tests/，固定示例构建器与画廊生成工具移至仓库 scripts/，五门验收课和基础统计样例移到 example/fixtures/。共用评估题面并入自适应示例。复现命令见 [验收入口](../README.md)。
- 通用渲染与课程资源部署由 teach-pro/scripts/course_runtime.py 提供。版本记录移到仓库根目录，包内保留简明说明、必要的教学示范和版本元数据。保留显式调用设置、旧 Windows 命令兼容入口、画廊预览和许可文件。
- 构建时检查目录边界，防止开发文件、固定验收材料和头像重新进入安装包。

## 本机运行

1. python -B -m unittest discover -s tests -p "test_*.py" 共 253 项，通过 243 项，跳过 10 项。系统解释器缺少 Windows 原生凭据后端 9 项，目录符号链接条件缺失 1 项。发现测试仍从旧相对位置寻找 check_course.py，已修复并重跑。桌面浏览器侧栏及键盘操作检查通过。
2. python -B tests/response_limits.py 通过 40 项。release.yml 中的 Node 回归通过 50 项。对所有变更的 CJS 脚本执行 node --check。浏览器脚本语法检查不代表全套浏览器实测。
3. 新旧 ZIP 分别解压到临时目录，用 python -E -S -B -X utf8 scripts/render_planned_course.py references/examples/recipe-ratios ../course --runtime system --json 独立构建，课程 33 个文件逐字节一致。仓库构建器通过 EXAMPLE_SKILL_ROOT 指向精简包，自适应示例三分支共 113 个文件与旧版一致。五门验收课结构检查均为零问题，194 个文件仅 10 个 BUILD-RECORD.md 的素材路径说明变化。画廊可在临时副本中重建。
4. Windows x64 运行 tests/portable_migration.py build 和 verify，验证隔离 PATH 后启动、HTTP、作答与移位重启恢复。其他平台以本次提交的工作流结果为准。

以上为固定输入、构建及工程回归。没有提交市场审核或执行新一轮模型教学评测。

安装包 SHA-256 为 47dbd61e8fad1e10d41eaa1f1be56b3eb4f00964a774bcebd3903874ef4e6d96。
