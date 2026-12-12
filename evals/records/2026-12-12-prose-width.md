# 课程正文右侧留白复核

2026-12-12，在 Windows Chrome 无头模式对照提交 9cda1f6 与本次修改。第 2 章“用轮廓组织注意力”的标题宽 992 CSS 像素，正文另受 39ic 限制，在 18 像素字号下只有 702 像素。容器居中而段落左对齐，右侧多出 290 像素。段落现在沿用单栏宽度，引用、插图环绕和显式限宽区保留自己的规则。

| 视口宽度 | 环境 | 标题宽 | 第 2 章首段原宽 | 修复后 | 右边差值 |
| ---: | --- | ---: | ---: | ---: | ---: |
| 2048 | 站点副本，浅色，设备像素比 1.25 | 992 | 702 | 992 | 0 |
| 1440 | 站点副本，浅色 | 992 | 702 | 992 | 0 |
| 800 | 本地全书，深色 | 727.22 | 702 | 727.22 | 0 |
| 1920 | 站点副本，禁用脚本 | 992 | 702 | 992 | 0 |

全书 18 章在上述四组环境检查 72 次，共 1,272 次段落宽度检查，无额外缩窄或页面横向溢出。启用脚本时每组挂载 20 个实验实例，另操作第 2 章半径滑块检查胶囊读数。测试不涉及实际学习记录、在线模型或其他操作系统。

新增段落检查在旧样式下复现三个 290 像素差值。修复后运行 node tests/prose-layout.browser.cjs 和 node tests/editorial-reading.browser.cjs 通过，涵盖 10 组正文布局、4 组公式布局、12 组图文布局及打印、键盘和无脚本场景。node --test tests/course-demo-integrity.test.cjs 两项通过。Python 的 test_public_demo、test_readme_visuals、test_interactive_teaching、test_course_check、test_teaching_plan、test_skill_example 和 test_adaptive_example 共 63 项通过。
