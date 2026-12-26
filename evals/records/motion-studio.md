# 四门动效首课的生成与验证

本次使用 [585ec65](https://github.com/RoamerFly/teach-pro-skill/tree/585ec65/teach-pro) 的开发源码。四个独立会话分别读取一份隔离的 Skill，各 137 个文件与原目录逐字节一致。每个会话单独完成课程规划、首课正文、原创组件和实际构建。任务明确要求试用本地 Anime.js，UI 需求指定了分裂按钮，音乐任务提供了原创听例和鼓点估计。此次观察的是指定动效需求下的生成与操作表现。

| 学习需求 | 实验观察 | 课文字符 / 练习字符 |
| --- | --- | ---: |
| [摄影](../../example/showcase/studio/photography/) · 三个月，40 分钟一天，旅行风景和家人肖像 | 同向移动半米和一米，近人与远塔的中心间隔分别达到 90 和 180 个图中单位。 | 2659 / 342 |
| [经济学](../../example/showcase/studio/economics/) · 半年，35 分钟一天，从家庭收支到读新闻 | 每单 5 元时，08:50 完成第三单，净多 3 元。09:00 对比单价 2、3、5 元，净差分别为 −4、0、8 元。 | 2762 / 380 |
| [音乐](../../example/showcase/studio/music/) · 八周，25 分钟一天，零基础听辨跟拍 | 12 秒打击乐在第 9 声转到第二行。播放速度调成 0.75 倍后，低鼓间隔从约 0.67 秒变为 0.89 秒。 | 2827 / 364 |
| [UI 设计](../../example/showcase/studio/ui/) · 每天 30 分钟，向 AI 描述界面 | 展开菜单、选择 PDF、完成模拟导出三个时刻，请求数和文件数分别为 0/0、1/0、1/1。 | 3001 / 470 |

## 发布处理

- 四次成功构建均使用系统运行环境，表中字符取自构建报告 `content_balance`，仅用于描述篇幅。首个音乐会话因额度中断，另开独立会话重新生成。音乐作者在构建时额外复制了 Sound 生成的原创试听音频，课内使用 AAC。鼓点来自音频低频起音估计，弧线表示跟拍动作。
- 公开课保留路线、首课、组件和必要媒体。移除本机设置与同步入口，浏览器保存练习。跨会话续课另见[模拟作答记录](./cross-3-followup.md)。四个动效首课各自独立，尚未进行真人学习效果评测。
- 经济学报告含两处 SVG 字号提示。复查发现 800 像素窗口的概念图随侧栏缩到约 7.3 像素。展示版改成正文居中图，同窗口整课 SVG 最小字号约 17.7 像素，640 像素窗口约 13.8 像素。UI 和音乐会话在交付前自行调整了图宽。
- README 动图由 Chrome 离线加载课页，逐帧操作实验时间条或机位、报酬控件并采集画面。它们是操作演示，摄影和经济学采用压缩时间，音乐动图无声。Pages 首页展示静帧，点进实验后操作原组件。

## 复测

在已安装 Python、Playwright 和 Chrome 的桌面环境中，从仓库根目录运行。请选一个尚未创建的输出目录。

```sh
python -B -m unittest tests.test_public_demo tests.test_readme_visuals tests.test_demo_inline_inputs tests.test_build_release
node --test tests/course-demo-integrity.test.cjs
python -B scripts/build_public_demo.py ../teach-studio-preview --ref HEAD
python -B evals/check_studio.py ../teach-studio-preview
```

本轮 Windows 桌面 Chrome 直接加载构建后的静态页面，1440、640 像素浅色，800 像素深色并开启减少动态效果。四个实验共 12 组通过，核对入口定位、操作、状态数值、复位和页面横向溢出。首页另查 960 像素窗口。无头 Chrome 默认输出下本机媒体时钟曾停在约 0.02 秒。测试使用 `--disable-audio-output` 验证真实媒体时钟和组件状态，未验收实体扬声器、其他浏览器或其他操作系统。

## 基础包与动效扩展

在仓库根目录用下列命令检查。构建目录选未使用的路径，`--extract` 只安装基础包。扩展包内两个目录直接合并到含 SKILL.md 的根目录。

```sh
python -B -m unittest discover -s tests -p "test_build_release.py"
python -B -m unittest discover -s tests -p "test_motion.py"
python -B scripts/build_release.py ../teach-split --extract
python -B -X utf8 ../teach-split/teach-pro/scripts/local_components.py
python -m zipfile -e ../teach-split/teach-pro-anime.zip ../teach-split/teach-pro
python -B -X utf8 ../teach-split/teach-pro/scripts/local_components.py
```

首次检查应返回 `"anime": false`，安装后为 `"anime": true`。基础包 126 个文件，扩展 11 个文件，路径无重叠。单独的基础包可以生成一般课程，安装扩展后一般课程仍不带引擎。选择动效的课程自带所需脚本和 MIT 许可。这次重建沿用原作者材料，未新增独立生课评测。
