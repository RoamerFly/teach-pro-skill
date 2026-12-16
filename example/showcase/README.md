# 认识 UI 组件与交互设计

[展示首页](https://roamerfly.github.io/teach-pro-skill/) · [进入教材](https://roamerfly.github.io/teach-pro-skill/modern-ui-ux-handbook/) · [离线网页包](https://roamerfly.github.io/teach-pro-skill/downloads/modern-ui-ux-handbook.zip)

[课程源码](./modern-ui-ux-handbook/)包含 19 节正式课、67 节补充课、531 个中英文术语与用法条目。直接打开 `modern-ui-ux-handbook/index.html` 即可学习。`lessons/` 存放课页，`assets/` 存放交互脚本、术语索引和样式对照图。静态教材仅使用浏览器端功能。

## 在本地构建展示站

在仓库根目录运行以下命令，输出目录须为新目录。

```sh
python scripts/build_public_demo.py _site --ref HEAD
python -m http.server 8000 --directory _site
```

访问 [本地展示页](http://localhost:8000/)。构建脚本从指定 Git 提交读取展示页、[预览图](../../docs/handbook/)、课程和 Skill，校验本地链接并生成两个独立下载包。课程 ZIP 与网站使用同一份静态文件。构建清单见 `build-audit.json`。
