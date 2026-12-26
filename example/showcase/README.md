# 学途智伴 · Teach Pro 展示站

[Skill 首页](https://roamerfly.github.io/teach-pro-skill/) · [打开 UI 课程案例](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/) · [离线网页包](https://roamerfly.github.io/teach-pro-skill/downloads/modern-ui-ux-handbook.zip)

首页介绍学途智伴的教学流程、学习方式和安装方法。首屏展示三种模拟作答与对应的续课安排。学习请求生成器在浏览器内按主题生成文本，复制到启用了 Skill 的 Agent 后使用。

## 动效试学

[在线体验](https://roamerfly.github.io/teach-pro-skill/#studio) · [摄影](./studio/photography/) · [经济学](./studio/economics/) · [音乐](./studio/music/) · [UI 设计](./studio/ui/) · [验证记录](../../evals/records/motion-studio.md)

每门课包含一份路线和一节可操作的完整首课。仓库里的课页直接读取 `teach-pro/assets/`。Pages 构建时，四门课共用 `subjects/shared/` 的阅读资源和 `motion/` 下的本地 [Anime.js 5.1.0](https://github.com/juliangarnier/anime/tree/271ec6787976305647d63cb4d406a8b3ca4fe447)（Julian Garnier，[MIT 许可证](../../extensions/anime/assets/vendor/anime/anime.LICENSE)）。音乐实验单独带有试听片段。主页预览使用静帧，选择课程后才加载实验。

## 跨学科试学

[摄影](./subjects/photography/) · [经济学](./subjects/economics/) · [音乐](./subjects/music/) · [在线操作](https://roamerfly.github.io/teach-pro-skill/#subjects) · [第三轮独立盲测记录](../../evals/records/2026-12-23-cross-3.md)

每门课包括学习路线、第一课、配套副课和第二课。[续课记录](../../evals/records/cross-3-followup.md)展示模拟学员的作答如何影响教学安排。首页直接加载所选课页的实验，切换科目时卸载上一个实验。点击“进入第一课”读整节课，点击路线查看各阶段的目标。静态版在当前浏览器保存作答，模型连接和跨会话续课在本机课程中使用。

## 使用案例 · 认识 UI 组件与交互设计

示例课程使用 Teach Pro 1.3.3 的网页运行资源。[课程源码](./modern-ui-ux-handbook/)包含 19 节正式课、67 节补充课、531 个中英文术语与用法条目。直接打开 `modern-ui-ux-handbook/index.html` 即可学习。`lessons/` 存放课页，`assets/` 存放交互脚本、术语索引和样式对照图。静态教材仅使用浏览器端功能。

## 在本地构建展示站

在仓库根目录运行以下命令，输出目录须为新目录。

```sh
python scripts/build_public_demo.py _site --ref HEAD
python -m http.server 8000 --directory _site
```

访问 [本地展示页](http://localhost:8000/)。构建脚本从指定 Git 提交读取展示页、[预览图](../../docs/handbook/)、课程和 Skill，校验本地链接。试学课共用 `subjects/shared/` 下的阅读、练习和图解资源。下载区分别提供 Skill 包和 UI 教材包，两者均独立于试学课。构建清单见 `build-audit.json`。

## 动效实验室

[播放与拖动](https://roamerfly.github.io/teach-pro-skill/motion.html) · 构建时将 Skill 的两份静态图文和对应组件装入 motion.html。请从构建输出打开，源码中的同名文件是页面模板。
