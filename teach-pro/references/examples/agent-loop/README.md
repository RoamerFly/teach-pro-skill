# 完整课节示范：追踪一个安全Agent循环

面向会Python、能调用模型API但尚未做过Agent项目的大学生，围绕一项能力展开：沿执行记录解释目标、状态、候选动作、运行时校验、工具观察与停止。

[正文源](./lesson-body.html) 包含贯穿情报案例、角色与状态、数据流、完整运行记录、交互回放、Python伪代码、条件对照和一项综合应用；[回放脚本](./agent-loop.js) 用确定性候选动作展示真实状态更新与权限判断。示例公告、模型候选和学员场景均为合成，无外部模型请求。按建议节奏学习，不把预算当实测用时。

```sh
python teach-pro/scripts/build_deep_example.py <新的课程目录>
python teach-pro/scripts/check_course.py <新的课程目录> --json
```

从仓库根运行；安装包内去掉teach-pro前缀。打开输出index.html或运行课程启动器。保留题旁作业入口、疑难弹窗与原保存机制。

资源使用 [Anthropic构建有效Agent](https://www.anthropic.com/research/building-effective-agents) 的循环与工具反馈部分、[OWASP提示注入防护](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html) 的最小权限与工具边界部分，配套视频选看 [Building more effective AI agents](https://www.youtube.com/watch?v=uhJJgc-0iTQ) 的工具与Agent模式讨论。定位与预算在生成的资源导学和RESOURCES.md中记录。它们提供原理与安全视角，示范中的字段、轮数和回放脚本由本项目编写。

此例用于指导正式课的展开深度；未来课节按目标与学科选择表达，不机械复刻章节结构。宿主生成能力与真实学习效果分别测试。
