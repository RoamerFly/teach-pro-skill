<div align="center">
  <h1>学途智伴 · Teach Pro Skill</h1>
  <p>你的长期 AI 私教，根据每次作答和疑问调整下一课。</p>
</div>

## 开始学习

将完整的 `teach-pro/` 文件夹导入支持 Skill 的 Agent，启用后告诉它你想学什么。升级时先备份旧目录，再整体替换。已有课程保留在各自的工作区。

- 从零开始可以说“我想学交互设计，每天有一小时。”
- 带着资料学习可以说“带我逐章读这份讲义，碰到陌生概念先举例。”
- 回到同一课程工作区，可以说“我做完了上一课，请根据我的答案继续。”

首次长期跟学时，学途智伴会了解你的基础、学习用途、期望成果、可用时间、学习节奏和偏好。已说明的内容会沿用，时间不固定也可以开始。长课可以分几次学，每次都有明确的停点。学习时可以操作图解、做练习、记录疑问。续课时，教学 Agent 会读取已同步的作答和疑问，安排新内容或补充练习。

**可选动效**　需要时间轴与轨迹演示时，将与基础包配套的 `Teach-Pro-1.4.0-anime.zip` 解压到本目录，合并 `assets/` 与 `template-library/`，保留已有文件。运行 `python -X utf8 -B scripts/local_components.py` 检查可用性。基础包独立支持图解、滑杆、分步实验和原生组件。

[在线体验《认识 UI 组件与交互设计》](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/)

## 打开课程与保存进度

打开 `index.html` 可离线阅读和交互。浏览器允许本地存储时会保存作答。需要将答案写入课程目录、供续课读取，或使用可选的课内 AI 答疑时，请启动本地服务。

| 桌面系统 | 在课程根目录启动 |
| --- | --- |
| Windows | 双击 `start-course.cmd` |
| macOS | 双击 `start-course.command`，也可在终端运行 `sh start-course.command` |
| Linux | 运行 `sh start-course.sh` |

便携版使用课程内的 `.teach-portable/`。系统版需要 Python 3.10+。若未自动打开浏览器，可在生成后的课程根目录运行 `python3 serve_course.py --no-browser`，Windows 使用 `py -3 serve_course.py --no-browser`，再打开终端显示的本机地址。

在课程设置中连接模型即可提问。记住密钥需有 keyring 和可用的系统凭据服务，缺少依赖时可取消“记住此设备”。换机后重新配置密钥。

## 迁移和维护

换机前导出浏览器学习记录，关闭服务并复制完整课程目录。迁往同系统、同架构的电脑时，按[便携环境说明](./AUTHORING.md#换机与离线启动)核对本地缓存和随课文件。跳过旧虚拟环境 `.teach-runtime/`。

建课见[作者入口](./AUTHORING.md#新课入口)。更新旧课的共享资源前，请先关闭服务并备份课程。在 Skill 目录用以下命令预览差异，确认后再应用。需要回滚时使用应用操作返回的备份 ID。

```sh
python scripts/upgrade_assets.py "<课程目录>"
python scripts/upgrade_assets.py "<课程目录>" --apply
python scripts/upgrade_assets.py "<课程目录>" --rollback "<备份ID>"
```

工具会识别并升级 1.3.3 的原版同步服务，定制服务保留原文件。重新启动课程并刷新页面，核对作答和疑难记录。

同一服务下，不同题目的修改分别保存。同题冲突时，另一份作答保存在 learner-submissions/history/。课页能恢复确认完成状态。旧课缺少题面标识时，先核对原题与作答。

[版本信息](./VERSION.md) · [项目来源与改进说明](https://github.com/RoamerFly/teach-pro-skill/blob/main/docs/origin-and-contributions.md) · [上游 MIT 许可](./UPSTREAM-LICENSE) · [依赖与许可](./assets/vendor/README.md)
