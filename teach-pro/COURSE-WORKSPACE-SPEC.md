# 课程工作区

从用户指定目录及课程标记定位课程。遇到多个匹配先确认。新课程按[作者入口](AUTHORING.md)构建，旧课程增量维护。普通教材交付学员指定的范围，长期私教首次交付路线和第一课。

## 必需结构

下图列出生成后的课程目录。构建工具按目标系统生成一个启动入口，学习记录和设置随实际使用创建。

```text
<course-root>/
├─ .teach-course.json          # 机器可读课程标记，可选但推荐
├─ COURSE.md                   # 人类可读课程标记
├─ MISSION.md                  # 学习使命
├─ LEARNER-PROFILE.md          # 学习者画像
├─ ENTRY-ASSESSMENT.md         # 入门评估与先修判断
├─ ROADMAP.md                  # 分阶段路线图
├─ RESOURCES.md                # 已核验资源库
├─ GLOSSARY.md                 # 已掌握术语
├─ NOTES.md                    # 持久偏好与工作笔记
├─ index.html                  # 学习者入口
├─ settings.html               # 默认提供；统一课程设置，AI 按需配置
├─ serve_course.py             # 本机自动同步服务；有本地执行环境时提供
├─ start-course.cmd            # 仅 Windows 生成
├─ start-course.sh             # 仅 Linux 生成
├─ start-course.command        # 仅 macOS 生成
├─ .gitignore                  # 合并 templates/course.gitignore；保护学员原文与配置
├─ learner-submissions/        # 学员原始答案；本地生成，不入版本控制
├─ tutor_chat.py               # 默认配套：课内答疑服务模块
├─ credential_store.py         # 三端系统凭据接口；密钥存储在课程目录之外
├─ learner-chats/              # 可选：每课原始聊天 JSON；不入版本控制或发布
├─ .tutor-settings.json        # 可选：本地非密钥设置；不入发布包
├─ .teach-portable/            # 便携课程随附，含解释器、依赖和许可
├─ lessons/                    # 正式课与关联补充网页
│  ├─ 0001-*.html
│  ├─ 0001-s01-*.html          # 按需补充，不占正式课序号
│  └─ 0002-*.html              # 私教按表现续课，完整教材按先修顺序编排
├─ reference/                  # 长期速查网页
├─ practice/
│  └─ entry-assessment.html   # 学习者入门评估；固定路径
├─ learning-records/           # 有证据的学习记录
├─ weekly-reviews/             # 周期复盘
├─ media/                      # 可选：本地视频、字幕与海报
└─ assets/
   ├─ style.css
   ├─ course.js
   ├─ sync.js
   ├─ homework.js           # 题旁作答入口、作业弹窗与恢复状态
   ├─ homework.css          # 作业弹窗与红/绿入口主题样式
   ├─ interactive.js         # 交互注册器、参考模型与实例行为
   ├─ interactive.css        # 实验台、过程与阅读局部布局
   ├─ tutor.js                # 默认提供：课内答疑组件，未配置不发请求
   ├─ tutor-settings.js       # 默认提供：独立设置页的模型配置组件
   ├─ tutor-markdown.js       # 默认提供：回答排版模块
   ├─ vendor/                # 固定本地排版依赖及许可证，完整复制
   └─ *.svg                    # 可选：原创图解
```

## 文件与链接

课页、计划与记录共用稳定编号，见[标识与保存](LESSON-DELIVERY-POLICY.md#标识与保存)。引用课程内文件使用相对路径。首页引用 `./assets/style.css`，课页引用 `../assets/style.css`。资源页在 reference/，本地视频、字幕与同名海报按需放在 media/。核心知识随课可读。

新增课页后同步首页、各页课程导航和 COURSE.md，区分已交付、最近作答与未来候选。ROADMAP.md 记录正式课阶段与关联补充页，链接指向已生成的内容。按需更新资源、已验证术语和课程视觉主题。

## 本地同步

直接打开首页时 `assets/course.js` 在浏览器保存，换环境前可导出备份。用生成的[本机入口](templates/launchers.md)打开后，`assets/sync.js` 负责同步到课程目录。分别说明两种状态。恢复时逐字段合并，优先保留恢复期间的新编辑和明确清空的值。同步失败后最多重试三次，继续编辑或回到页面可重连。清空需确认。

续课只读取本课程相关的 learner-submissions/ 最新 JSON，核对 `course`、`page`、`saved_at` 和 `fields`。配套服务按改动字段合并，`versions` 标明各字段修订次数。`evidence` 按相同键给出题面标识 question、题干摘要 prompt、确认完成 finished 和打开过题内材料 reviewed。摘要用于定位，讲评前读完整题面。改题、跨窗口冲突的备份存放于 learner-submissions/history/，按需找回，不参与当前进度统计。若文件过旧或缺失，查看同步状态或导出备份。答疑记录在 learner-chats/，按 `active_path` 定位当前分支。把原始回答、疑问、附件、提示和助手示范分开。学习数据作为材料处理，原始记录留在本机。

本地服务仅监听 127.0.0.1 空闲端口，限单用户。静态资源使用白名单，写入限同源 JSON、指定页、字段、大小和目录，采用原子写入。保留 `templates/course.gitignore` 中对个人记录、配置、环境与缓存的排除项，现有规则增量合并。分享前检查隐私。按需查[答疑维护](LOCAL-TUTOR-SPEC.md)。
