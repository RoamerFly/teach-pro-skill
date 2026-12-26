# 可选动效扩展的使用与验证

[打开七个实验](https://roamerfly.github.io/teach-pro-skill/motion.html) · [能力索引](../../extensions/anime/template-library/motion/capabilities.md) · [参考组件](../../extensions/anime/template-library/motion/README.md)

这些是为生课 Agent 编写的参考实现。每个目录可独立复制到作者材料。选择依据是学习者要观察的变化，原生交互和静态示范仍可独立使用。[此前的独立选型盲测](independent-motion.md)使用当时的两组参考，新增五组没有重新做独立生课盲测。

| 实验 | 实测操作 |
| --- | --- |
| 滚动、行程 | 到达关键停点后播放、暂停、复位，检查末帧及卸载重挂。 |
| 平行四边形 | 键盘移到右端，鼠标拖到左端，水平偏移由 2 到 −2，面积仍为 18。 |
| 振动衰减 | 一秒时实线位移约 0.67，两秒约 0.45。时钟控制播放，曲线按给定函数取样。 |
| 传递 | 并行各路等时，逐站每秒到一站。第二秒到两站，第四秒到四站。 |
| 稳定排序 | 用键盘排序和还原核对 DOM 中甲、丙的相对次序。开启减弱动效后立即重排。 |
| 语句焦点 | 依次选择人、动作、数量，核对词序及选中状态。 |

Windows 桌面 Chrome 159 离线检查 1440、800、640 三个宽度，800 使用深色与减弱动效，另测禁用脚本时的图注和打印布局。临时课页另装配七组组件及重复的几何实例，只加载一份引擎。七个参考采用了数值动画、交错、坐标换算与原生控件等组合。能力索引列出的其他接口没有逐项完成教学实测。

## 复现

在干净工作区用 Python 3.10+、Playwright 和桌面 Chrome。构建读取当前提交，输出目录须为新目录。

```sh
python -B scripts/check_anime_upstream.py
python -B scripts/build_public_demo.py ../site-check
python -B evals/check_motion.py file:///absolute/path/to/site-check/motion.html ../gallery-check
python -B evals/check_studio.py ../site-check
```

[上游检查](../../.github/workflows/anime-upstream.yml)每周一运行，另支持手动和相关文件更新时运行。对照 GitHub 稳定标签、npm 版本和提交，验证 npm 压缩包的 SHA-512、UMD 和许可证字节。本轮本地核验版本为 5.1.0。发现更新时先核对版本说明、许可和接口，再做兼容性测试。自动任务只报告差异，保持安装文件不变。

维护者在确认本次提交通过检查后，可在本机运行 `python -B scripts/install_local.py`。此命令安装当前提交的基础包与扩展，从 `CODEX_HOME` 或默认用户目录确定目标。它会将整个原安装移至技能目录外的 `teach-pro-backups`，校验新文件和手动触发配置，在安装后验证失败时恢复旧目录。只使用基础包的读者可继续按 README 的下载步骤安装。
