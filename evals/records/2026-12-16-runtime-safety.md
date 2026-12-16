# 便携课程构建与启动隔离

审核截图指出构建器解压外部 Python 后立即执行导入探测。原流程虽核对归档摘要，仍在生成过程中运行了刚解压的解释器。另一路径会自动探测旧虚拟环境、安装凭据依赖并重启服务。

- 构建仅从本地读取固定清单对应的归档，校验 SHA-256 和文件布局。缓存缺失时 auto 提示并使用系统 Python，指定便携目标时停止。运行时归档不放入 Skill。
- 使用者可在完整仓库单独运行 scripts/prepare_runtime_cache.py。该工具只准备归档。课程入口由用户主动打开，服务不切换解释器或安装依赖。旧课程原有服务不会被自动修改。
- 开发用 Node 和预览命令测试移至 tests/，由仓库回归流程执行。便携依赖导入验证放在独立的迁移恢复任务中。安装包不含上述工具和测试。

## 本地复核

- python -B -m unittest discover -s tests -p "test_*.py" 共 244 项，通过 234 项，跳过 10 项（系统解释器缺少 Windows 原生凭据后端 9 项，符号链接权限 1 项）。覆盖缓存缺失、篡改、文件不完整、禁止构建时联网与新建进程、旧解释器跳过、会话答疑。
- python -B teach-pro/scripts/test_response_limits.py 通过 40 项。release.yml 中的 Node 测试通过 50 项。
- Windows x64 复用本机已有 7 个归档，核对摘要。运行 tests/portable_migration.py build 和 verify，检查便携依赖，在 PATH 隔离环境启动含空格和中文路径的课程，完成首页、设置、健康检查、写入、搬移重启和回读。
- 其他桌面平台以本次提交的 Portable course migration 工作流为准。此记录不代表市场审核结果。
