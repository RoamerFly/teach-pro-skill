# 在线展示

运行 `python scripts/build_public_demo.py <新输出目录> --ref HEAD` 构建 GitHub Pages 页面、课程预览与下载包。

展示包含智鉴 Agent 课程、统计学自适应案例、架构图、界面截图与 TeleAgent 高数 60 秒演示。下载课程保留本地启动器与运行组件。

当前课程截图同步1.2.2：图解阅读、作业弹窗、实际两轮课内答疑和模型／上下文设置。README、首页截图展示及课程预览复用同一套图片。截图来源与验收见[更新记录](../../evals/records/2026-12-07-showcase-refresh.md)。

封面是`cover.html`与`assets/course-preview.png`组合导出的图片。更新截图后，使用Playwright与Chromium运行`node scripts/render_showcase_cover.cjs`重新导出；可用`TEACH_PRO_BROWSER`指定浏览器。导出同时更新版本化封面、兼容文件名与`cover-source.json`。公开构建会核对封面及输入摘要，避免内嵌画面落后于课程截图。
