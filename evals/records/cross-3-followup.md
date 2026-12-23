# 从第一课到第二课

[切换三门课](https://roamerfly.github.io/teach-pro-skill/#subjects) · [第一课独立生成记录](./2026-12-23-cross-3.md)

三位互不共享对话的 Agent 各扮演一位学员，阅读一门课的材料和实验画面，提交自己的操作选择、答案和疑问。模拟时分别给了视觉迁移、生活经验和跟字拍手的倾向。主 Agent 代为操作浏览器，在本地课程服务中保存并回读作答。另一位 Agent 根据记录和课程路线提出续课安排，主 Agent 据此编写并构建课页。下文只列教学判断所需的摘要。

## 摄影 · 已掌握取景，追问镜头与站位

学员能根据车头和洞口之间的空间判断动势，换到桥的画面也能解释取舍。学员想同时留下山尖和双肩，换广角与往后退有什么区别？

- [广角与后退](https://roamerfly.github.io/teach-pro-skill/subjects/photography/lessons/0001-s01-perspective.html) · 10 分钟。把人物调到相同大小，再比山的大小。这样能看清机位变化带来的差别。
- [站位与遮挡](https://roamerfly.github.io/teach-pro-skill/subjects/photography/lessons/0002-position.html) · 30 分钟。跳过重复的取景练习，移动机位露出书角。下一次看学员能否在花瓶与相框场景里预测移动方向，并说明画面边缘的取舍。

## 经济学 · 理解机会成本，追问活动的实际贡献

学员能随时间预算调整最佳备选，还提出调查专程到馆的人。学员不确定，当自述专程来的有 15 人，记录也多了 15 人次，能否把全部增量归给活动。

- [新增人次与净影响](https://roamerfly.github.io/teach-pro-skill/subjects/economics/lessons/0001-s01-visits.html) · 12 分钟。同样从 100 到 115，比较没有活动时预计到馆 100 和 105 的两种情形。净影响分别为 15 和 10 人次。
- [多留十分钟的得失](https://roamerfly.github.io/teach-pro-skill/subjects/economics/lessons/0002-margin.html) · 23 分钟。沿用已理解的时间选择，引入边际收益与成本。换成午餐预算，观察学员能否区分买得起和愿意买。

## 音乐 · 总数正确，第三下提前了半拍

学员写出四拍，描述的动作却在第二拍落了两次手，第三拍停手。只看总数会错过这个困难。

- [第二声和空拍](https://roamerfly.github.io/teach-pro-skill/subjects/music/lessons/0001-s01-rest.html) · 10 分钟。对听两种四下拍法，把第二个字放在抬手途中，让第三下回到空拍。
- [低鼓停一拍](https://roamerfly.github.io/teach-pro-skill/subjects/music/lessons/0002-pulse.html) · 15 分钟。先跟完整鼓声，再去掉第六下的鼓声。记录第七下能否与回来的鼓声重合，失拍时恢复完整鼓声。

## 验证与复现

本轮验证了从一次学习记录到下一次排课的过程。三条路线均保留原来的每日时间预算。第二课中的新任务留给下一次学习，尚未验证学员是否掌握，也没有测量真人学习效果或实际拍点。

在线展示为静态课页，练习保存在当前浏览器。使用本地 Skill 时，Agent 可读取自己的课程记录再续课。

按[展示页说明](../../example/showcase/README.md)构建并启动站点，安装 Python Playwright 和 Chrome 后运行 `python evals/check_subjects.py http://127.0.0.1:8000/`。本地 Chrome 在 1440 和 800 像素宽度下检查了首课实验、路线、连续翻页、六页对照切换、音乐播放状态和停止、作答刷新回读。浏览器状态检查不评价听感。
