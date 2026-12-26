# 动态教材试作与核验

[体验动效实验室](https://roamerfly.github.io/teach-pro-skill/motion.html) · [作者参考](../../../extensions/anime/template-library/motion/README.md) · [验收程序](../../check_motion.py)

## 两次独立生成

两位独立 Agent 先后使用各自的 Skill 副本，只收到一份学生需求和交付目录。没有指定工具库、交互形式或正确答案。两题都要求观察变化，因此这组结果可以说明能否创作过程演示，不能估计任意主题的选用率或真实学习收益。以下图片来自各自课页，课程生成时采用系统 Python。

### 同向追及

学生认识速度和路程，想在十分钟内理解更快的后车为何还要过一阵才能追上，并能改动条件。生成的组件同时呈现两车车头、间距、经过时间与位置，支持拖动和逐秒调整。

![分屏下两车初距十二米，前后车速度可以分别修改](chase.png)

第一位 Agent 已留下教材、构建记录及浏览器脚本，随后因会话用量限制中止。主线程复测原课，起始距离取 6、12、18、24 米，前车速度取 4、6、8 米每秒，后车速度取 4、6、8、10 米每秒。48 组终点与速度差公式一致，包括追不上时观察 8 秒。切换减少动态效果的初次断言早于媒体事件，改为等待播放按钮隐藏后通过，未修改教材。构建有一项 SVG 字号提示，640、800、1024、1280 宽均无横向溢出，800 宽深色截图见上。无溢出不等于所有缩放倍率都易读。

### 一般过去时与过去进行时

学生希望用同一场雨中的走路和碰面理解过去时态。组件让读者改变碰面时间，回放到碰面时刻，比较走路中、刚到站、已到站三种语境。英语例句展示一种自然表达。

![相遇在十分钟步行区间内，走路用过去进行时](rain.png)

第二位 Agent 完成 Edge 控件、边界、复位、作答回读、销毁重挂、静态和打印样式检查。缩放通过等效视口模拟。两份作者材料另用下述候选包重建，在 Windows 本地课程服务和 Chrome 中复测正常与减少动态效果、键盘终点和作业弹窗。

## 手工参考与工程复验

滚轮与行程图是随包编写的两个参考组件，与上面的独立生成分开。动画用本地 Anime.js 5.1.0。引入文件取自上游 271ec67 的 Git 原件，保留 MIT 文件。核对了入口、时钟、SVG 示例、依赖和实际下发脚本，抽查网络及动态执行调用。未逐行审计全部上游源码。

- 运行 `python scripts/build_public_demo.py <新目录>`，然后运行 `python evals/check_motion.py <构建目录内motion.html的file地址> <截图目录>`。Windows Chrome 159 在断网 1440×650、800×650 下通过。验证暂停与恢复、键盘停点、复位、并发播放、销毁重挂、深色与减少动态效果、无脚本图文、打印 PDF。双组件同时播放采样 60 帧，帧间隔中位数约 16.7 毫秒，仅代表本机该次测量。
- `python -B -m unittest discover -s tests` 在 Python 3.11.9 下运行 332 项，331 通过，1 项因 Windows 目录符号链接权限跳过。需设置 TEACH_PRO_BROWSER 和 TEACH_PRO_CHROMIUM，凭据测试在隔离环境使用 keyring 25.7.0。流式专项 40 项、Node 测试 50 项均通过。
- 本地试装包来自 2f23e77，仅对打包输入替换版本号为 1.4.0。137 文件，555211 字节，ZIP CRC 和逐文件校验通过。SHA-256 为 `142f34c6d0ed7cadb3d36754880f11490d5c99b6bcf12383027f029829dc8249`。使用解压目录作为 EXAMPLE_SKILL_ROOT，运行 scripts/build_representative_courses.py，五门原有教材均通过严格检查且未引入 Anime.js。
- 提交 81501a2 的 [三平台构建](https://github.com/RoamerFly/teach-pro-skill/actions/runs/51707267223)、[迁移检查](https://github.com/RoamerFly/teach-pro-skill/actions/runs/51707267148)和 [Pages 部署](https://github.com/RoamerFly/teach-pro-skill/actions/runs/51707267245) 均成功。线上 Chrome 1440、800 与无脚本复测通过。技能市场、TeleAgent 导入和真人学习成效另行验证。未创建正式标签。
