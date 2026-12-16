# 课程启动与同平台迁移

Skill 包内使用 templates/launchers.md，目标课程生成一份入口。运行环境与隐私记录都留在课程目录，发布包检查拒绝独立 Shell、批处理和 PowerShell 启动文件。

本地 Windows x64 以 recipe-ratios 构建严格便携课，执行 tests/portable_migration.py build 与 verify。归档 13,152,760 字节（本次测试），解压至中文含空格目录，服务进程的 PATH 无系统 Python，未调用外部模型。首页、设置页、健康接口可访问，作答提交后退出，移到另一目录再启动并读回成功。单元测试 232 项含 9 项跳过，Node 课程完整性测试 2 项通过。

CI 在 Windows x64、Linux x64 / ARM64、macOS Intel / Apple 芯片上先归档，再用另一作业解压、启动、写入与恢复。参见 [迁移工作流](../../.github/workflows/portable.yml) 的实际运行结果。当前记录不代表实体机互迁、系统钥匙串解锁或在线模型调用测试。
