GATE: PASS

# 学途智伴首页逐项复核

使用原有青绿品牌色，深色强调学习请求，标题和正文用同一套系统字体区分层次。首屏围绕作答与续课，四步教学流程联动模拟记录，课程案例用一次数字动效展示真实规模。保持“说出目标、尝试操作、安装使用”的语气。用户无需先学习 UI 课程即可了解和安装 Skill。

以 519d232 首页的原始 37 个阻断项为基准。本轮三次检查的阻断项数为 14、6、0。含下载包与教材的静态站再次独立检查通过，无豁免。桌面 Chrome 截图逐屏查看，真实归档逐文件检查。脚本测试覆盖 4 个阶段、3 种作答、6 个学习请求、复制及降级选择、键盘关闭菜单、按钮交互和 19 个链接。模拟内容不调用模型，剪贴板为测试替身。未实测不同设备的剪贴板授权、读屏或线上真实用户性能。

| 序号 | 旧检查与位置 | 处理及结果 |
|---|---|---|
| 1 | no-visual        section#workflow "学途智伴怎样教你学完一门课"  [1440, 390] | 教学流程增加可切换的档案展示，通过 |
| 2 | no-visual        section#experience "把学途智伴装进你的 Agent"  [1440, 390] | 安装步骤与课程启动面板并排展示，通过 |
| 3 | button-styles    (one screen)  [1440, 390] | 统一主次按钮的填色、线框和高度，通过 |
| 4 | button-styles    (the page)  [1440] | 统一主次按钮的填色、线框和高度，通过 |
| 5 | hero-enter       section#intro  [1440] | 添加首屏进入过渡，尊重减少动态设置，通过 |
| 6 | moment-none      (the page)  [1440] | 真实课程数量采用一次计数展示，静态值保留，通过 |
| 7 | section-height   footer.wrap "学途智伴 · Teach Pro使用说明 ↗Skill 源码 ↗问题反馈 ↗"  [1440] | 导航层与首屏统一定位，安装和页尾合并为同一区，通过 |
| 8 | section-height (screen-short, screen-height) section#experience "把学途智伴装进你的 Agent 导入 Ski | 导航层与首屏统一定位，安装和页尾合并为同一区，通过 |
| 9 | section-height (screen-short) section#intro "学途智伴 · 自适应教学 Skill让 AI 根据你的作答安排下一课 告诉学途智"  | 导航层与首屏统一定位，安装和页尾合并为同一区，通过 |
| 10 | one-section      section#workflow "学途智伴怎样教你学完一门课 01确定学习起点说出想学的内容和用途。目标还不清楚时"  [1440] | 按屏幕高度设置最小区间，内容可自然增高，通过 |
| 11 | one-section      footer.wrap "学途智伴 · Teach Pro使用说明 ↗Skill 源码 ↗问题反馈 ↗"  [1440] | 按屏幕高度设置最小区间，内容可自然增高，通过 |
| 12 | container-edges  header.site-top "学途智伴 Teach Pro 菜单 教学流程学习方式课程案例安装指南 GitHu"  [1440] | 统一 1200px 容器、导航和页尾结构，快捷跳转沿相同边界，通过 |
| 13 | container-edges  section#intro "学途智伴 · 自适应教学 Skill让 AI 根据你的作答安排下一课 告诉学途智"  [1440] | 统一 1200px 容器、导航和页尾结构，快捷跳转沿相同边界，通过 |
| 14 | container-edges  section#workflow "学途智伴怎样教你学完一门课 01确定学习起点说出想学的内容和用途。目标还不清楚时"  [1440] | 统一 1200px 容器、导航和页尾结构，快捷跳转沿相同边界，通过 |
| 15 | container-edges  a.skip "跳到主要内容"  [1440] | 统一 1200px 容器、导航和页尾结构，快捷跳转沿相同边界，通过 |
| 16 | container-edges  footer.wrap "学途智伴 · Teach Pro使用说明 ↗Skill 源码 ↗问题反馈 ↗"  [1440] | 统一 1200px 容器、导航和页尾结构，快捷跳转沿相同边界，通过 |
| 17 | container-edges  div.pair.split > ol > li:nth-of-type(1) > h3 "新建课程目录"  [1440] | 统一 1200px 容器、导航和页尾结构，快捷跳转沿相同边界，通过 |
| 18 | container-edges  section#labs > div.wrap.pair > div:nth-of-type(1) > p.eyebrow "使用案例 ·  | 统一 1200px 容器、导航和页尾结构，快捷跳转沿相同边界，通过 |
| 19 | split-pair       section#modes > div.wrap.pair "六种学习方式，按目标选 从头学一门课、读懂手上的资料，或只解决眼前的疑问。选一 | 双列顶端对齐并统一列间距，通过 |
| 20 | split-pair       section#intro > div.wrap.pair "学途智伴 · 自适应教学 Skill让 AI 根据你的作答安排下一课 告诉学途 | 双列顶端对齐并统一列间距，通过 |
| 21 | split-pair       section#labs > div.wrap.pair "使用案例 · 交互式网页教材 认识 UI 组件与交互设计 想让 AI 做出心里的 | 双列顶端对齐并统一列间距，通过 |
| 22 | edge-left        #intro div.demo.journey "我的课程 / 学习记录 续课模拟 换一种作答表现，看看下一课怎么"  [1440] | 统一列起点，四列流程改为步骤选择与记录联动，通过 |
| 23 | edge-left        #workflow article "02生成网页教材每课围绕一个具体能力展开，先用完整例子讲清原理，"  [1440] | 统一列起点，四列流程改为步骤选择与记录联动，通过 |
| 24 | edge-left        #workflow h3 "生成网页教材"  [1440] | 统一列起点，四列流程改为步骤选择与记录联动，通过 |
| 25 | edge-left        #workflow p "每课围绕一个具体能力展开，先用完整例子讲清原理，再穿插图解、参数"  [1440] | 统一列起点，四列流程改为步骤选择与记录联动，通过 |
| 26 | edge-left        #workflow article "03边学边问遇到疑问，选中文字或带着刚填的答案提问。配置课内答疑"  [1440] | 统一列起点，四列流程改为步骤选择与记录联动，通过 |
| 27 | edge-left        #workflow h3 "边学边问"  [1440] | 统一列起点，四列流程改为步骤选择与记录联动，通过 |
| 28 | edge-left        #workflow p "遇到疑问，选中文字或带着刚填的答案提问。配置课内答疑模型后，可以"  [1440] | 统一列起点，四列流程改为步骤选择与记录联动，通过 |
| 29 | edge-left        #workflow article "04根据记录续课本地服务把作答、疑难和对话保存在课程目录。下次请"  [1440] | 统一列起点，四列流程改为步骤选择与记录联动，通过 |
| 30 | edge-left        #workflow h3 "根据记录续课"  [1440] | 统一列起点，四列流程改为步骤选择与记录联动，通过 |
| 31 | edge-left        #workflow p "本地服务把作答、疑难和对话保存在课程目录。下次请求续课时，Age"  [1440] | 统一列起点，四列流程改为步骤选择与记录联动，通过 |
| 32 | edge-left        #modes div.composer "想学的主题 发给 Agent 的学习请求 复制学习请求"  [1440] | 统一列起点，四列流程改为步骤选择与记录联动，通过 |
| 33 | edge-left        #labs div.demo.lab "01 / 按钮 点一下文字，会直接执行吗？ 分裂按钮菜单按钮 保"  [1440] | 统一列起点，四列流程改为步骤选择与记录联动，通过 |
| 34 | edge-left        #experience ol "新建课程目录启用学途智伴，在可写入的目录中告诉 Agent 你的"  [1440] | 统一列起点，四列流程改为步骤选择与记录联动，通过 |
| 35 | sparse           #modes section.block.modes "六种学习方式，按目标选 从头学一门课、读懂手上的资料，或只解决眼"  [1440] | 请求编辑区增加功能标题，增大模式选择区域，通过 |
| 36 | neighbour        #experience section.block.install "把学途智伴装进你的 Agent 导入 Skill 文件夹 下载并"   | 收拢案例间距，页尾纳入安装区，通过 |
| 37 | hero-fold        #intro section.intro.hero "学途智伴 · 自适应教学 Skill让 AI 根据你的作答安排下"  [1440, 3 | 首屏为固定导航预留空间，窄窗口压缩操作区间距，通过 |

## 仍保留的提示

以下均为非阻断项。计数器通过裁切滚动数字实现一次动画，桌面截图确认显示 19、67、531，静态文本也保留。中文标题和“访问 GitHub”按实际功能命名，15px 用于辅助说明。两处安装入口都指向页尾真实安装面板。中文跳转链接指向 main，脚本测试核对了目标。其余为当前导航高亮、分享图、局部对齐和堆叠间距等改进建议。

- cut-text　cut 27px at the bottom by the overflow of ul.stats > li:nth-of-type(1) > b.mo-cr > span.mo-cr__col:nth-of-type(1) (inside a held section or scroll scene, whose motion --quick does not check) (and 6 more like it: "0", "7", "8", "6", ...)

- scroll-reveal　starts an animation (1.4 s) the moment it is scrolled into view (an IntersectionObserver) on span.mo-cr__strip (inside a dealt moment's section, [data-moment]: an enter moment is expected on every kind; its still is judged under reduced motion)

- copy-headings　"认识 UI 组件与交互设计" names no product, part, place or section (the one brand line a page may have)

- copy-buttons　"访问 GitHub ↗" does not start with a verb (book, buy, try, start, get, see...)

- body-size　3 of 3 paragraphs of running text are set under 16px (15px)

- links　"安装指南" goes to #experience, in the footer

- links　"查看安装指南" goes to #experience, in the footer

- nav-current　the nav stays on screen with 4 links to the page's sections, but never marks the one you are in (no link changes as the page scrolls)

- skip-link　the first Tab stop is "跳到主要内容", not a skip link: a keyboard user tabs through the whole nav on every visit

- share-meta　the head lacks og:image, twitter:card: a shared link shows no picture or title of its own

- container-edges　1 text block starts on a left line at x 374, 254px from the container's left: text starts on the container's left, or on one split line (x 630, 732, 834) (it is in a scroll scene: told as a WARN) (SR-6)

- proximity　stacked at this width, the visual starts 18px under the text and buttons above it ("学途智伴 · 自适应教学 Skill 让 AI 根据你的作答"): it reads glued to them

- copy-stat-strip　stat strip x1

## 便携环境补充

首次 CI 在 Linux x64 下载阶段遇到 TLS EOF，另四组独立构建和还原成功。下载增加最多三次尝试，摘要不匹配直接拒绝。新版检查覆盖网络中断、缓存校验、旧课保护、五种目标选择和三种模板生成。实际系统结果以 [迁移流水线](https://github.com/RoamerFly/teach-pro-skill/actions/workflows/portable.yml) 为准。
