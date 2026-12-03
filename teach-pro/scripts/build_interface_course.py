"""Build a first interaction-design lesson and candidate roadmap, without overwriting a course."""
from __future__ import annotations

import argparse
from html import escape
import json
from pathlib import Path
import re
import shutil
from build_example import SKILL, build as build_base, render

SOURCE = SKILL / 'references/examples/interface-design'
LESSON = '0001-actions-states-and-feedback.html'
TITLE = '交互设计系统学习：概念、原理与案例'
PHASES = [
    ('看懂交互', '从常见行为建立概念', ['动作、状态、反馈与恢复', '心智模型、可发现性与操作线索', '一致性、映射与平台习惯'], '画出一条可解释的交互流程'),
    ('做出选择', '让决定清楚且可修改', ['默认项与记住偏好', '确认、取消、撤销与重做', '模态、非模态与渐进披露'], '为同一任务比较两种选择流程'),
    ('组织任务', '把页面串成可完成的任务', ['导航、返回与位置感', '表单、即时校验与错误恢复', '搜索、筛选与空状态'], '拆解一次从入口到完成的任务'),
    ('处理时间', '让等待和后台状态可理解', ['进度、加载、占位与反馈时机', '异步任务、后台运行与恢复', '保存状态、离线、重试与冲突'], '描述异常情况下的数据与任务状态'),
    ('降低负担', '兼顾不同能力与使用方式', ['信息层次、识别与回忆', '键盘、焦点、触控与可访问性', '通知、打断与上下文帮助'], '为一个页面列出有依据的改进'),
    ('分析与设计', '把概念用于完整案例', ['启发式检查与可用性观察', '界面改版、原型与比较验证'], '完成一个小产品的交互案例分析'),
]


def build(output: Path, learner: dict | None = None) -> Path:
    course = build_base(output, 'assessment')
    (course / 'lessons').mkdir()
    for name in ('window-behavior.js', 'window-behavior.css', 'search-flow.js', 'interaction-foundations.css', 'interaction-lens.js'):
        shutil.copy2(SOURCE / name, course / 'assets' / name)
    main_body = (SOURCE / 'lesson-body.html').read_text(encoding='utf-8-sig')
    body = main_body.replace('{{OPTIONAL_WINDOW_CASE}}', (SOURCE / 'window-case.html').read_text(encoding='utf-8'))
    roadmap_html = ''.join(f'<article class="phase-card"><span class="phase-number">{i:02d}</span><h3>{escape(name)}</h3><strong>{escape(goal)}</strong><p>{escape("；".join(topics))}</p><p>阶段收获：{escape(outcome)}</p></article>' for i, (name, goal, topics, outcome) in enumerate(PHASES, 1))
    values = dict(COURSE_TITLE=TITLE, COURSE_SHORT_TITLE='交互设计学习', COURSE_SLUG='interface-interaction-design',
                  COURSE_PHASE='阶段一 · 看懂交互', LESSON_LABEL='第 1 课', LESSON_NUMBER='0001',
                  LESSON_KIND='formal', LESSON_KIND_LABEL='正式课', LESSON_TITLE='交互设计是什么，怎样分析一次交互？',
                  LESSON_DESCRIPTION='从目标、操作、状态与反馈入门，用搜索、保存、撤销与返回理解完整交互。',
                  PROGRESS_LABEL='第一课已生成 · 可以开始学习', PROGRESS_NOTE='完成入门观察，再跟随第一课；根据实际作答继续。',
                  COURSE_DESCRIPTION='从熟悉的软件行为出发，图文理解概念，操作原型观察变化，再用案例学会判断与设计。',
                  ESTIMATED_TIME='学习预算45—60分钟，按理解速度调整',
                  ORIENTATION_AND_OBJECTIVES_HTML='<p>理解UI、交互设计与用户体验的关系；用目标、操作、状态、反馈和恢复分析一次完整交互，并提出有依据的改进。</p>',
                  LESSON_CONTENT_HTML=body,
                  MENTAL_MODEL_HTML='<p><strong>用户目标 → 可见操作 → 系统状态 → 结果反馈 → 下一步与恢复。</strong>从任务出发，说明正常、等待、完成与异常时用户知道什么、还能做什么。这套方法适用于搜索、表单、导航与其他界面。</p>',
                  REVIEW_PLAN_HTML='<p>明天先回忆一次交互的五个观察角度，再选一款软件描述搜索或保存流程。三天后换成删除撤销或导航返回，比较目标、状态、反馈与恢复。还有疑问可点顶部“问AI”，或在本课疑难中记录；也可以让我换一种图解或补一个例子。</p>',
                  MISSION_HTML='<p>系统掌握常见界面与交互设计的术语、原理与分析方法，能解释真实产品的设计，比较方案并给出有依据的改进。</p>',
                  REVIEW_AND_NEXT_HTML='<p>建议顺序：先用约5分钟完成<a href="./practice/entry-assessment.html">入门观察</a>，再学习<a href="./lessons/'+LESSON+'">第一课</a>。第一课约30分钟讲解与图解、10—15分钟原型探索，剩余时间整理一项设计与疑难。每天约一小时；下一课依据你的实际回答调整。</p>',
                  ROADMAP_HTML=roadmap_html,
                  GENERATED_LESSON_CARDS=f'<h3>正式课</h3><div class="lesson-grid"><article class="lesson-card" data-status="current"><h3><a href="./lessons/{LESSON}">第1课：交互设计是什么，怎样分析一次交互？</a></h3><p>通用概念、搜索原型、保存流程带读、多场景对照与一项分析任务；窗口行为可选看。</p></article></div>',
                  ASSESSMENT_DESCRIPTION='3个简短观察问题，约5分钟；按已有经验回答。')
    values['ADDITIONAL_FILES_NAV'] = ''
    values['COURSE_NAVIGATION'] = f'<li><a href="./lessons/{LESSON}">第1课 · 交互设计入门</a></li>'
    values['CURRENT_PAGE_NAV'] = '<li><a href="#review">从这里开始</a></li><li><a href="#mission">学习目标</a></li><li><a href="#roadmap">完整学习路线</a></li><li><a href="#lessons">已生成课程</a></li>'
    (course / 'index.html').write_text(render('course-index.html', values).replace('data-course-entry href="./practice/entry-assessment.html">入门评估', 'data-course-entry href="./practice/entry-assessment.html">入门观察'), encoding='utf-8')
    values['COURSE_NAVIGATION_FROM_ASSESSMENT'] = f'<li><a href="../lessons/{LESSON}">第1课 · 交互设计入门</a></li>'
    values['ASSESSMENT_QUESTIONS_WITH_LABELED_TEXTAREAS_AND_COLLAPSED_CRITERIA'] = ''.join(
        f'<section data-homework data-homework-title="{escape(title, quote=True)}"><h3>{escape(title)}</h3><p data-homework-question>{escape(question)}</p><div data-homework-response><label for="{key}">你的观察与想法</label><textarea id="{key}" data-save-key="{key}" rows="2" placeholder="按使用经验描述，不熟悉的部分也可以写下来。"></textarea></div></section>'
        for key, title, question in [
            ('entry-ui-observation', '回忆一次顺手或困惑的操作', '选一款常用软件，描述一次搜索、保存、返回或其他操作：你想做什么，系统怎样回应，哪里顺手或让你疑惑？'),
            ('entry-ui-explanation', '你怎样判断操作是否完成？', '搜索资料或保存内容时，哪些界面变化会让你知道正在处理、已经完成或需要重试？用自己的经验举一个例子。'),
            ('entry-ui-question', '你最想看懂哪个界面？', '你希望系统学习后能分析或设计什么？举一个特别感兴趣的界面或使用场景。')])
    (course / 'practice/entry-assessment.html').write_text(render('entry-assessment.html', values).replace('aria-current="page">入门评估</a>', 'aria-current="page">入门观察</a>'), encoding='utf-8')
    values['ADDITIONAL_FILES_NAV'] = ''
    values['COURSE_NAVIGATION'] = f'<li><a href="./{LESSON}" aria-current="page">第1课 · 交互设计入门</a></li>'
    values['CURRENT_PAGE_NAV'] = ''.join(f'<li><a href="#{anchor}">{escape(title)}</a></li>' for anchor, title in re.findall(r'<section id="([^"]+)"[^>]*>\s*<h2>([^<]+)</h2>', main_body))
    page = render('lesson.html', values).replace('data-course-entry href="../practice/entry-assessment.html">入门评估', 'data-course-entry href="../practice/entry-assessment.html">入门观察').replace('<link rel="stylesheet" href="../assets/interactive.css">', '<link rel="stylesheet" href="../assets/interactive.css">\n<link rel="stylesheet" href="../assets/window-behavior.css">\n<link rel="stylesheet" href="../assets/interaction-foundations.css">')
    page = page.replace('<script src="../assets/interactive.js"></script>', '<script src="../assets/interactive.js"></script>\n<script src="../assets/window-behavior.js"></script>\n<script src="../assets/search-flow.js"></script>\n<script src="../assets/interaction-lens.js"></script>')
    (course / 'lessons' / LESSON).write_text(page, encoding='utf-8')
    settings = (course / 'settings.html').read_text(encoding='utf-8').replace('statistics-campus-example', 'interface-interaction-design')
    settings = settings.replace('>返回课程首页</a>', '>交互设计学习</a>')
    (course / 'settings.html').write_text(settings, encoding='utf-8')
    profile = learner or {}
    foundation = profile.get('foundation', '当前尚无基础信息；本示范按初次系统学习安排。')
    goal = profile.get('goal', '系统学习交互设计的术语、原理与案例分析。')
    time = profile.get('time', '学习节奏待确认，课程按每天一小时给出可调整建议。')
    preference = profile.get('preference', '本示范采用图文、操作与动态演示。')
    evidence = '本轮学习访谈自述，2026-12-01' if learner else '教学示范的规划假设，尚非学员表现'
    roadmap = '# 学习路线：'+TITLE+'\n\n## 规划\n\n每天约一小时可先按4—6周探索，按作答与实际节奏调整。截止日期尚未提供。每次只生成一节正式课，难点按需另做关联补充课。以下为候选主题，不是提前交付的课文。\n'
    for i, (name, purpose, topics, outcome) in enumerate(PHASES, 1):
        roadmap += f'\n## 阶段{i}：{name}\n\n{purpose}。\n' + ''.join(f'- 候选：{topic}\n' for topic in topics) + f'\n阶段证据：{outcome}。复习时换软件、换条件解释，并在隔日回忆。\n'
    roadmap += '\n## 当前状态\n\n已生成正式0001；未收到作答。下一候选为心智模型与可发现性，按当前课解释和疑难决定是否调整；不据原型点击次数推断掌握。\n'
    records = {
        'COURSE.md': '# '+TITLE+'\n\n主题：系统学习整个交互设计领域，包含概念、原理、常见模式与案例分析；用户给出的关闭行为是案例兴趣。视觉方向：studio，使用清晰原型、图解和浅纹理。当前正式课0001，关联补充课尚无；最近作答尚无。课程和原型由Teach Pro生成，能力待实际作答验证。\n',
        'MISSION.md': '# 学习使命\n\n'+goal+'\n\n收获：识别交互概念、解释状态变化、比较方案、完成可复核的案例分析。证据来自学员解释、设计产出与变式应用。\n',
        'LEARNER-PROFILE.md': '# 学员画像\n\n## 证据依据\n\n来源：'+evidence+'。\n\n- 目标：'+goal+'\n- 基础：'+foundation+'\n- 时间：'+time+'\n- 偏好：'+preference+'\n- 截止日期：未提供。\n\n## 当前能力\n\n尚无入门观察或课内作答，具体概念理解待验证；教学从熟悉的软件体验进入。\n',
        'ENTRY-ASSESSMENT.md': '# 入门观察\n\n3道开放观察题；尚未收到回答。题目了解实际软件经历、需求解释和感兴趣的问题。与第一课同次可访问，提示接触情况未知；后续记录按实际条件区分自述和教学后回答。\n',
        'ROADMAP.md': roadmap,
        'RESOURCES.md': '# 资源核对\n\n2026-12-01核对NN/G Ten Usability Heuristics、Visibility of System Status及Microsoft Commanding basics，作为通用交互原理阅读；窗口选看案例参考Microsoft Dialog controls、Notification Area与Apple HIG Windows。官方NNgroup视频MXuk-fdbr0A核对标题与公开说明，未观看完整视频，页面未编造精确片段时间。窗口与任务原型为本课教学设计，暂停/恢复规则不是平台统一规定。当前Microsoft对话框文档用于按钮与决策表达；涉及旧Windows内容的通知区域文档按概念用途引用。\n',
        'GLOSSARY.md': '# 课程术语\n\n待学习：UI、Interaction Design、UX、用户目标、状态、反馈、任务流程、空状态、心智模型、系统状态可见性、用户控制与恢复。窗口行为术语见可选案例。英文、解释与例子见第一课；尚无掌握判断。\n',
        'NOTES.md': '# 教学偏好与续课\n\n'+preference+'\n每次读取learner-submissions、当前课疑难和可得聊天，再决定下一课。术语配常见英文、原型或状态图及具体使用场景；课内解释完整，少量综合任务。\n',
        'README.md': '# '+TITLE+'\n\n打开index.html开始；Windows双击start-course.cmd可自动同步作答。macOS运行start-course.command，Linux执行sh start-course.sh。课程服务需要Python3.10+。直接打开HTML可阅读和操作，当前浏览器保存作答。AI连接在课程设置中按需配置。\n'
    }
    for name, text in records.items(): (course / name).write_text(text, encoding='utf-8')
    (course / '.teach-course.json').write_text(json.dumps({'title': TITLE, 'slug': 'interface-interaction-design', 'created': '2026-12-01', 'visual_theme': 'studio', 'current_lesson': '0001', 'entry': 'index.html'}, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    return course


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    try: print(build(args.output))
    except (OSError, ValueError) as error: parser.exit(2, f'{type(error).__name__}: {error}\n')
