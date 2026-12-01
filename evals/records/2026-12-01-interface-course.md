# 交互设计主题重新生成与首课验收

日期：2026-12-01。未发布开发稿，正式版保持1.2.0。

## 教学交付

依照Teach Pro首次访谈取得目标、基础和时间后，按现有教学规范重新编写“看懂界面背后的交互设计”。六阶段候选路线涵盖交互基础、选择与控制、任务组织、时间与后台状态、可访问性和案例分析；本轮只生成首课、入门观察、设置与首页。

首课以窗口关闭为贯穿案例，形成“解释动作、状态、反馈与恢复并设计一条离开路径”的完整能力。包含UI/UX/交互设计基础、三幅状态图、可操作文件助手原型、可暂停/回退/重播的四步动态演示、教师带读、情境对照、一个录音工具设计任务与阅读/视频导学。课内讲解3747字符、练习与解析250字符，保留必要机制和条件；时间是可调整学习预算。

真实学员课程在仓库外建立，画像采用本轮明确回答，原始答案和聊天保持未填写；仓库内的可复现构建器默认使用待确认示范画像。测试仅在独立临时副本作答，不将模拟回答写入学习目录。

## 可复用支持

课节专属状态模型、样式、完整正文与build_interface_course.py加入Skill包。设计教学规范链接这个参考，后续生成可按知识选择表示。主Skill、保存协议和通用运行服务无需新增依赖。

原型区分前台、任务栏、通知区域和应用退出；本课任务由原型应用本身执行，退出暂停并保留进度，重新启动后主动继续。偏好可记住、清除与重置；原型探索和正式作答分开，主动记录时才提交观察。动画只是逐步执行同一状态模型，并非另一套展示数据。

## 资料

核对Microsoft当前Dialog controls与Commanding basics的具体按钮、选择及确认讨论，Notification Area用于对象定义；Apple HIG Windows公开Markdown用于平台视角。NN/G User Control and Freedom、Visibility of System Status用于恢复与状态反馈，官方NNgroup短视频核对标题和公开说明。课程图解与原型由本项目编写，未截取第三方界面，未把旧平台指南当跨平台统一规则。

## 验证

- 新增interface-model.test.cjs：四项测试覆盖后台路径、最小化/取消/退出/启动/继续、偏好记住与撤销，以及对可达状态的重复动作遍历，核对进度、进程、任务与窗口不变量。
- 新增test_interface_course.py：四页结构、三道入门观察、唯一正式课、资源部署、未填写记录、画像来源、保留已有目录；赛事重排测试新增该构建器并实际构建检查。
- 本地Python185项运行，176通过、9项系统凭据环境测试跳过；Node42项通过。CI矩阵新增专属原型模型测试，发布条件保持不变。
- 新增interface-course.browser.cjs：真实隔离服务与后台Edge覆盖7类状态路径、记住偏好、Esc取消、任务暂停/继续/完成、标题与状态一致、动画暂停/继续/回退；1920/1440/1024/390与明暗共8组布局，以及文字放大、打印、file模式和无JS静态解释。
- 模拟学员实际填写入门观察与设计，核对磁盘JSON与刷新恢复；本地模拟模型收到未同步前的最新设计、主动记录的原型状态及课内机制。无真实付费API调用、外部请求、页面异常或资源失败。
- 最终真实学习目录运行check_course通过，4页、0项结构问题、0项视觉或教学提示。当前PATH Python为3.11，课程启动条件可用；未自动打开桌面或TeleAgent。

![首课可操作原型与状态对照](../artifacts/2026-12-01-interface-course/prototype-1440-light.png)

![手机深色原型](../artifacts/2026-12-01-interface-course/prototype-390-dark.png)

![三幅状态图](../artifacts/2026-12-01-interface-course/state-diagrams.png)

[浏览器结果](../artifacts/2026-12-01-interface-course/results.json)

本轮是使用当前Skill规则与模板生成实际主题并验证课程交付，不是TeleAgent加载和生成测试；采用用户本轮指定的直接生成验收方式。

## 复现

```sh
python teach-pro/scripts/build_interface_course.py <新的课程目录>
python teach-pro/scripts/check_course.py <课程目录> --json
node --test tests/interface-model.test.cjs
node tests/interface-course.browser.cjs
```

浏览器验收需要开发环境Playwright和浏览器；学员阅读和操作无需这些测试依赖。实际学习课程下一节仍依据学员作答与疑难生成。
