# 教学起点与学习证据 · 2026-12-22

在本次留出的朗诵和观月任务中，独立生成者能按学员基础选择第一个判断，说明为什么先学它。另一次实际网页课中，四种学习记录带来了四种不同的下一课。**基线也能写出合理的短讲。最明确的改善是错误声明更容易被拦截，首课有了独立实读，续课有了按能力复核的依据。** 目前没有真人长期学习结果，也没有在同一个未见主题上跟踪数周的证据。

依据仓库 `4f5524c`、[上轮记录](../2026-12-21-course-entry.md)和[实读基线](../2026-12-21-reader/README.md)。实验在 Windows、Python 3.11.9、Chrome 159.0.8154.113 与同一 Codex 宿主的 GPT-6 独立上下文中串行进行。输入均为合成学员资料。实际生成指 Agent 写出了新的讲解，复现脚本只回放已保存的文本。下文的教学判断来自独立 Agent 实读或主执行者对照，未邀请真人教师打分。

## 五项问题与验证边界

|问题|基线与根因|落实位置和修复|实际结果|还需判断的部分|
|---|---|---|---|---|
|1. 先修被遗漏|三句鼓励语占好位置后照样通过，图只能检查已声明的关系。|[知识规划](../../../teach-pro/KNOWLEDGE-PLANNING-SPEC.md)、[质量门禁](../../../teach-pro/TEACHING-QUALITY-GATES.md)、[计划检查](../../../teach-pro/scripts/check_teaching_plan.py)。从最终能力倒推，再从熟悉经验找到第一次陌生判断，核对带做位置及先后顺序。独立首读后再揭示计划。|地图 A、C 同样过结构。读者指出 C 推不出为何乘一万再除一百。只换开头为 A 的路线和单位关系，能解释 5 厘米对应 500 米。节奏课从具体一拍切入也成立。|机器仍允许有位置却缺讲解的文字。没有实读时报告保留 `not_performed`。|
|2. 整门课程和当下请求混淆|省略基础记录并声明单个问题，旧私教入口放行。|[画像](../../../teach-pro/LEARNER-PROFILE-FORMAT.md)、[构建](../../../teach-pro/scripts/render_planned_course.py)、[一致性检查](../../../teach-pro/scripts/learner_profile.py)。记录原意来源、依据、本轮请求与相依能力，和范围交叉检查。可标未知或跳过。|同样只交付一页，多阶段目标填 topic 报 ENTRY_SCOPE。真正的单题、答疑和多阶段第一课分别测试。无私人访谈的系统精讲实建通过。|使命与原话的含义、刻意删掉的整段依赖需读者核对。作者若完全省去新版标志和依据，程序只能发兼容提醒。|
|3. 用途替代项目选择|旧逻辑接受“为了求职”作为项目主线。|[模式](../../../teach-pro/TEACHING-MODES.md)、[画像脚本](../../../teach-pro/scripts/learner_profile.py)。保存按时间排列的选择、原文位置、来源与范围。分开全程和单阶段选择。|仅用途报 PROJECT_SOURCE。默认、教师建议、未提交、范围冲突及后来撤回均有反例。学员主动选择与有效提交通过，阶段选择可留在系统课程内。|记录顺序和语义由教学者对照原表达，结构合理的误引仍需 PROJECT_REVIEW。|
|4. 把讲过当作会做|两页覆盖两个阶段即可过排序，缺少对下一动作的独立判断。|[续课规则](../../../teach-pro/LEARNING-RECORD-FORMAT.md)、[私有证据工具](../../../teach-pro/scripts/next_step.py)、[路线](../../../teach-pro/ROADMAP-FORMAT.md)。公开只报覆盖和未评估。教师在本机核对来源、帮助、任务、日期、独立性及适用范围。|两页仍过排序，学员状态保持 not_assessed。实际生成的四版续课和两段外语任务见下。另测冲突、空答、辅助技术、跳过和需要安全前提的操作。|工具只处理教师选定的摘要。原答是否真独立、作品是否等价、辅助工具是否代做仍要核对。|
|5. 有锚点却读不到|旧版漏掉 visibility:hidden，HTML 也无法代表媒体规则和脚本操作后的现场。|[静态检查](../../../teach-pro/scripts/check_teaching_plan.py)、[离线预览](../../../teach-pro/scripts/readability.py)、[页面探针](../../../teach-pro/scripts/entry_probe.js)。检查目标和祖先，在浏览器中按文字范围核对顺序、可滚动性、裁切、遮挡与操作后状态。|行内隐藏报 PLAN_STATIC、ENTRY_BODY。18 个真实浏览器条件中正常 6、发现障碍 12。新课四种环境各 17 个目标可见。|局部遮挡、图意、交互前提及读屏路径需要复核。浏览器缺失时保留未实测，普通离线构建仍可用。|

### 按责任分别计数

- [同输入前后记录](comparison.json)对应 [6 组工程夹具](compare.py)。基线严格入口 6 组全放行。新入口原样重放旧数据 6 组都缺少新声明，含正常输入，因此这轮不计算缺陷检出率。普通兼容入口能建 5 组并提醒，隐藏正文仍拒绝。
- 只补要求的新声明再跑，按**结构**预期，正确放行 3 组（正常、泛化文案、两段覆盖），正确拒绝 3 组（范围、项目、隐藏），误拦 0、漏检 0、待定 0。三组放行的教学意义都未由程序复核。若直接拿结构作教学结论，至少会放过泛化文案。配比夹具与独立地图实读为不同样本。
- [首读](first.md)与[揭示后复测](second.md)按**首次推理能否得到支撑**判断。四段中 3 段有依据、1 段有关键遗漏，对照设定误拦 0、漏检 0。另有两处表达需改。A、B、C 为[手编对照](controls.py)，D 为 Agent 实际生成。初读材料为 [A](read/a.md)、[B](read/b.md)、[C](read/c.md)、[D](read/d.md) 和 [静态课图](read/d.png)。先封存第一遍意见，再核对计划与答案。A 就是 C 最小替换的对照版本。B 改成数拍与桌响一起录，D 说明有按钮时切换、无按钮时看对应图。实际节奏、阅读时长仍待真人验证。
- [浏览器矩阵](matrix.json)中正确放行 6、正确发现 12、误拦 0、漏检 0、待目视判别 0，限这 18 个条件。包括直接与祖先隐藏、外部样式、透明、裁切、固定层、断点、折叠、答案及提交条件、脚本移除、仅供读屏的文字。对照含键盘翻页、横向图框、旁文和可回看示范。[1440 窗口](responsive-1440.png)与[800 分屏](responsive-800.png)使用同一页面。另用 Chromium 独立配置设定真缩放 125% 和 [200%](zoom-2.png)，测得宽 1152 和 720、像素比 1.25 和 2，横向溢出为零。早期缩放取景截到空白，重定位到讲解并等待滚动稳定后复跑，18 项判定一致。

## 留出主题的前后对照

在教学规则冻结后，用两个全新上下文分别读取旧版和候选版，只给[同一份自然请求](requests.md)。每个版本内四次请求共享一个上下文，不同版本独立。没有提供开场答案、测试断言或旧稿。[旧稿](before.md)和[新稿](after.md)为实际短讲，保留 Markdown 换行。主执行者对照，未盲评优劣。任务遵循意图两边均为 4/4，未观察到成功率提升。

|自然请求|基线首讲|候选版第一次判断、依据与变式|
|---|---|---|
|学诗歌朗诵，会剪辑，初学|“窗边还有一把椅子”带到“桥上｜还有一盏灯”。|只听“一把”还在等物件，因而“一盏灯”连读。把“水面”后的停顿移到“替”后，听“替谁”是否悬空。|
|同一首诗，已能划停连与重音|用收尾的声音分辨话是否说完。|改为判断时间感，让“亮、到”和“天、明”占不同拍长，再将末四字恢复原速，比较守夜与一眼天明的听感。|
|想给孩子讲观月，先看示范|灯和球左右移动，对照亮面大小。|“都是半圆。过几天，它们都会更圆吗？”先用球解释观察角度，再比较前几天亮面。只换四天前的图，从一弯换成大半圆，预测方向随之反转。|
|同样的基础和终点，明确做手账|左右页分开观察和核对。|折页写“我猜”和“我看见”。同尺寸圆才能比亮面，阴天画云记缺测，再用下一张有效观察核对。|

补充[十种自然需求](modes.md)与[十段实答](mode-results.md)覆盖统计、和声、语言、建筑、史料、画册、复习和摄影等。主执行者逐项核对，10 段均回应了本轮意图。例如订单与买家分别做分母得到 40 和 60，十分钟语言练习保留长期目标，临时看照片只处理此刻的判断。没有检验演奏、发音或实际考试收益。盲测后仅收紧未提交来源和操作后可见性判定等实现，差异文件与摘要见[结果](results.json)。没有用留出主题给生产逻辑增设分支。

## 从一次访谈到不同的下一课

[原始模拟需求](lesson-request.md)已给出六项信息，直接形成[合成访谈摘要](synthetic-intake.json)，无新增问卷。独立作者生成[课程](author/course.json)、[计划](author/lesson-plans/0001-milk.json)、[讲解](author/bodies/0001-milk.html)和[刻度实验](author/views/0001-milk/markings.json)。初次构建 ENTRY_ORDER 退出 2，作者把关键关系提前，第二次通过但 PLAN_DEPTH_REVIEW 指出变式缺独立内容，第三次补入 #new-pair。独立读者随后指出静态图操作说明有歧义，最终稿同时给出按键和直接看图的路径。

[首课开头](0-1440-opening.png)从半杯和三分之一杯开始。每格要代表同样多的牛奶，两个终点都得落在格线上。三格只能对准一个，六格可以同时对准两个，合计五格、差一格。读者未见答案时换成半杯和五分之一杯，选十格独立算出共 7/10、差 3/10，又用二十格复核。[键盘三格实拍](0-800-3.png)与[观测](observations.json)显示三格、十二格、复位到六格分别对齐 1、2、2 个终点。

续课作者读到[六份分支需求](cases.md)和所需课程，实际生成[六份教学正文和任务](next.json)。主执行者将记录另行编码给本地辅助工具，按[回放脚本](replay.py)配计划、装配课页、追加模拟摘要。这个脚本不调用大模型，工具也不替教师批改。[判断输出](support.json)与教学稿分开保存。

|分支与证据|开场和支撑|这次独立任务|
|---|---|---|
|甲 同步成功，留空，unknown|从南瓜泥 2/3 与 1/4 重新带着看十二格，每份再接成两份。|为 2/5 和 1/3 画同一套刻度，解释分组。|
|乙 提示后答对，guided|[柠檬蛋糕示范](2-800-opening.png)换掉半杯，演示怎样为三分之一和五分之二找到十五格。|换成 1/4 与 2/3，自选刻度。|
|丙 独立做对且隔日换题仍会，ready|沿用上次的十二格，直接把 1/3 变成 2/3，追问终点移动量。|撤去图示，换算 2/5 和 3/4 并反查。|
|丁 可靠独立作品，ready|在原配方卡上加“取几份”一栏，对比同样取两份的不同用量。|填 3/5、2/7 的用量卡，再从格数还原份数。|
|戊 能听出问价，还没开口|从听到问价转为指着咖啡说出来。|遮住文字，换蛋糕问价，保留实际说法。|
|己 能独立问价，听价格靠字幕|减少跟读，转向报价末尾的听辨。|请同伴随机念报价，背对文字区分十五和五十。|

前四组生成可打开的第二课，构建时逐份比较第一课教学正文完全一致。五套网页分别在 1440 浅色、800×650 深色离线验证，10 个视图开头可见、无横向溢出和页面异常。[入口报告](entry.json)另测禁脚本、启脚本、分屏、打印和交互后回看。两份 A4 打印文件各 6 页，提取文字确认刻度讲解先于酸奶题。后两组是文字续课，未实际录音或检测听力。分支证据是模拟记录，不推断学员已有长期掌握。

## 复现与兼容

在仓库根目录使用一个全新的输出路径。标准构建使用 Python，浏览器部分另需 Playwright、Chrome 和可用的本地浏览器路径。教学稿每次独立生成有波动。保留的正文可用下面的命令确定性装配。重做盲测时分别给全新会话基线或候选 Skill 和 requests.md 即可，留出更新主题时应另选未进入测试的新请求。首读只给 read/ 内的材料，提交意见后再看计划与反馈。

```powershell
$e = 'evals/records/2026-12-22-entry'
$t = Join-Path $env:TEMP ("teach-entry-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $t | Out-Null
$chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:PYTHONUTF8 = '1'
git archive -o "$t/base.zip" 4f5524c teach-pro tests/test_intake.py
Expand-Archive "$t/base.zip" "$t/base"
python -B "$e/compare.py" "$t/base" "$t/pairs/before"
python -B "$e/compare.py" . "$t/pairs/latest"
python -B "$e/compare.py" . "$t/pairs/latest-adapted" --adapt
python -B "$e/controls.py" "$t/controls"
python -B "$e/replay.py" "$t/final"
python -B teach-pro/scripts/render_planned_course.py "$t/final/0/author" "$t/new" --runtime system --coaching --json
python -B teach-pro/scripts/render_planned_course.py "$t/controls/a/author" "$t/map" --runtime system --require-entry --json
python -B teach-pro/scripts/check_course.py "$t/new" --strict-plans --strict-exercises --require-entry --json
python -B teach-pro/scripts/next_step.py "$t/final/2/snapshot.json"
python -B teach-pro/scripts/preview_course.py "$t/new" --entry --page lessons/0001-milk.html --width 1440 --height 900 --browser-out "$t/entry" --browser $chrome --steps "$e/steps.json"
python -B tests/browser_entry.py "$t/pairs/before/normal" "$t/matrix" $chrome
python -B "$e/browser.py" "$t/final" "$t/pages"
python -B -X utf8 -m unittest discover -s tests -p "test_intake.py" -v
python -B -X utf8 -m unittest discover -s tests -p "test_*.py" -v
python -B -X utf8 tests/response_limits.py
node --test (Get-ChildItem tests/*.test.cjs).FullName
$env:EXAMPLE_SKILL_ROOT = "$t/base/teach-pro"
python -B scripts/build_interactive_example.py "$t/legacy"
Remove-Item Env:EXAMPLE_SKILL_ROOT
Copy-Item -Recurse "$t/legacy" "$t/copy"
python -B teach-pro/scripts/upgrade_assets.py "$t/copy" --apply
python -B teach-pro/scripts/check_course.py "$t/copy" --json
python -B tests/browser_learning_states.py "$t/copy" "$t/pairs/before/normal" "$t/states"
python -B tests/browser_tutor_feedback.py teach-pro "$t/tutor" --browser $chrome
$env:TEACH_PRO_BROWSER = $chrome
$env:HOMEWORK_QA_DIR = "$t/homework"
node tests/homework-dialog.browser.cjs
```

- [日志摘要、失败和跳过](results.json)。本机 Python 主套件 283 项，273 通过、10 跳过。含访谈 16、[新增专项](../../../tests/test_entry_evidence.py) 12、安装包 8 项，含五类样例构建。另跑响应限制 40、Node 50 均通过。Windows 本机凭据存储未就绪跳过 9 项，目录符号链接权限不足跳过 1 项。初跑包回归时新增文件尚未被 Git 跟踪，纳入后全量重跑。作业浏览器脚本首次找不到 Node Playwright，指定已安装的 NODE_PATH 后通过。
- 旧版课程在副本复验，普通入口 7 页结构通过，原有宽图、练习、计划提醒保留。既有课页无需迁移。旧作者资料要用新版严格入口重建时，补入能力、首次判断和需求依据。普通旧格式只给兼容结论。新长期私教使用 --coaching，新系统精讲使用 --require-entry，含 intent 的新资料默认严格。单独 check_course 只核公开内容，不替代私人访谈核对。作答、草稿、恢复和答疑反馈有合成数据及本地模拟上游回归。未读取或覆盖任何个人课程。
- [执行入口](../../../teach-pro/SKILL.md)和[计划格式](../../../teach-pro/schemas/teaching-plan.schema.json)随实现同步。保留六种模式、离线阅读和本机服务。语义、盲解和向后续能力的迁移分别取证。下一步可请真人在熟悉的设备上用读屏器、键盘或录音实做，隔日换题复核。未测其他生成宿主、实体打印和真实模型服务。本轮沿用 1.3.3 开发线，未创建发布标签。安装包与远端交付在提交后独立核验。
