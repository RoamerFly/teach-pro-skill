"""Build a full synthetic Agent lesson with explicit teaching depth and an offline replay."""
from __future__ import annotations

import argparse
from pathlib import Path
import re
import shutil
from build_example import SKILL, build as build_minimal, render

SOURCE = SKILL / 'references/examples/agent-loop'
LESSON = '0001-agent-loop-and-runtime.html'


def build(output: Path) -> Path:
    course = build_minimal(output, 'assessment')
    (course / 'lessons').mkdir()
    shutil.copy2(SOURCE / 'agent-loop.js', course / 'assets/agent-loop.js')
    title = '智鉴 Agent：从目标到可追溯的执行'
    body = (SOURCE / 'lesson-body.html').read_text(encoding='utf-8')
    values = dict(COURSE_TITLE=title, COURSE_SHORT_TITLE='智鉴 Agent', COURSE_SLUG='deep-agent-loop-example',
                  COURSE_PHASE='智能体开发与安全', LESSON_LABEL='第 1 课', LESSON_NUMBER='0001',
                  LESSON_KIND='formal', LESSON_KIND_LABEL='正式课', LESSON_TITLE='追踪一个安全的Agent循环',
                  LESSON_DESCRIPTION='把目标、状态、工具与观察连成可解释的执行过程，用正常与异常情境建立理解。',
                  PROGRESS_LABEL='示范课已交付 · 待作答', ESTIMATED_TIME='学习预算30—45分钟，选读另计',
                  ORIENTATION_AND_OBJECTIVES_HTML='<p>通过同一条情报任务，解释每轮输入、候选动作、运行时校验、观察和停止。建议先阅读与跟随示范约15—20分钟，再用实验台比较情境约10—15分钟，最后用综合任务与疑难整理约5—10分钟；按自己的理解速度调整。</p>',
                  LESSON_CONTENT_HTML=body,
                  MENTAL_MODEL_HTML='<p>目标约束行动方向，状态承接已有信息，模型提出动作，运行时校验并执行，观察回填后决定继续或交还控制。每次结束都能说明证据和原因。</p>',
                  REVIEW_PLAN_HTML='<p>明天合上本课，画出循环并解释一次工具失败怎样进入下一轮；三天后换成课程资料检索任务，指出状态与权限检查的位置。</p>',
                  COURSE_DESCRIPTION='用充实讲解、执行轨迹与情境对照理解Agent开发和安全。',
                  PROGRESS_NOTE='教学编写的完整示范；学员能力待实际作答验证。',
                  MISSION_HTML='<p>能独立设计和解释一个受控的情报Agent执行过程。</p>',
                  REVIEW_AND_NEXT_HTML='<p>已提供一节完整示范课。先看角色与数据流，再跟随运行记录、比较情境，最后完成一项综合应用。后续正式课根据实际作答决定。</p>',
                  ROADMAP_HTML='<article class="phase-card"><span class="phase-number">01</span><h3>Agent执行与证据</h3><p>当前课建立执行模型；候选后续目标包括工具接口和状态管理。</p></article>',
                  GENERATED_LESSON_CARDS=f'<article class="lesson-card"><h3><a href="./lessons/{LESSON}">第1课：追踪安全Agent循环</a></h3><p>贯穿案例、完整示范与三种情境回放。</p></article>')
    resources = '''<section id="resources" class="content-section"><h2>本课一手阅读与视频</h2>
<article class="resource-card"><h3><a href="https://www.anthropic.com/research/building-effective-agents">原理主读：Building effective agents</a></h3><p>Anthropic，英文。定位“Agents”与工具设计讨论；对照本文的循环图，找出外界反馈进入下一次决策的位置。建议自选10分钟阅读，输出一句与本例观察字段的对应解释。</p></article>
<article class="resource-card"><h3><a href="https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html">安全对照：OWASP提示注入防护</a></h3><p>OWASP，英文。定位最小权限、输入来源与工具验证相关段落；对照send_email候选被拒绝的一轮，指出校验应放在哪里。建议自选10分钟，按页面标题查找对应段落。</p></article>
<details><summary>视频选看：工具与Agent模式讨论</summary><p><a href="https://www.youtube.com/watch?v=uhJJgc-0iTQ">Anthropic · Building more effective AI agents</a>，英文。围绕工具与Agent模式讨论选看，自主预算10分钟；平台可用性随所在网络而异。结合本课解释工具返回结果为何影响下一步，无须看完整视频。</p></details></section>'''
    values['RESOURCES_HTML'] = resources
    values['COURSE_NAVIGATION'] = f'<li><a href="./lessons/{LESSON}">第1课 · 安全Agent循环</a></li>'
    values['CURRENT_PAGE_NAV'] = '<li><a href="#mission">学习目标</a></li><li><a href="#lessons">本课入口</a></li>'
    values['ADDITIONAL_FILES_NAV'] = '<nav class="sidebar-section" aria-label="相关文件"><a href="./practice/entry-assessment.html">入门评估</a></nav>'
    (course / 'index.html').write_text(render('course-index.html', values).replace('data-visual-theme="studio"', 'data-visual-theme="systems"'), encoding='utf-8')
    values['COURSE_NAVIGATION'] = f'<li><a href="./{LESSON}" aria-current="page">第1课 · 安全Agent循环</a></li>'
    values['ADDITIONAL_FILES_NAV'] = '<nav class="sidebar-section" aria-label="相关文件"><a href="../practice/entry-assessment.html">入门评估</a></nav>'
    values['CURRENT_PAGE_NAV'] = ''.join(f'<li><a href="#{anchor}">{text}</a></li>' for anchor, text in re.findall(r'<section id="([^"]+)"[^>]*>\s*<h2>([^<]+)</h2>', body))
    page = render('lesson.html', values).replace('data-visual-theme="studio"', 'data-visual-theme="systems"')
    page = page.replace('<script src="../assets/interactive.js"></script>', '<script src="../assets/interactive.js"></script>\n  <script src="../assets/agent-loop.js"></script>')
    (course / 'lessons' / LESSON).write_text(page, encoding='utf-8')
    values['ASSESSMENT_DESCRIPTION'] = '1 道选择题 + 1 道开放题，了解API调用与状态更新的基础。'
    values['ASSESSMENT_QUESTIONS_WITH_LABELED_TEXTAREAS_AND_COLLAPSED_CRITERIA'] = '''<section data-homework><h3>工具结果从哪里进入下一步？</h3><p data-homework-question>程序调用了一个工具，怎样让下一次模型请求利用结果？先按已有经验选择，再解释。</p><div data-homework-response><div data-quiz data-save-key="entry-loop-choice" data-correct-answer="应用把工具结果写入状态并提供给下一次模型请求。"><div class="quiz-options"><label class="quiz-option"><input type="radio" name="entry-loop" value="state" data-correct="true" data-feedback="应用保存观察并组织后续输入。">应用保存结果并提供给后续请求</label><label class="quiz-option"><input type="radio" name="entry-loop" value="automatic" data-feedback="工具返回后还需应用承接状态与输入。">工具返回就自动加入后续请求</label></div><button type="button" data-quiz-submit>检查回答</button><div data-quiz-feedback aria-live="polite"></div></div></div></section><section data-homework><h3>说说你已做过的API调用</h3><p data-homework-question>你用Python调用过哪些接口？描述一次请求的输入、输出，以及下一次请求怎样利用已有结果。不确定的部分也可以写下来。</p><div data-homework-response><label for="entry-loop-answer">你的经历与解释</label><textarea id="entry-loop-answer" data-save-key="entry-loop-explanation" rows="2"></textarea></div></section>'''
    (course / 'practice/entry-assessment.html').write_text(render('entry-assessment.html', values).replace('data-visual-theme="studio"', 'data-visual-theme="systems"'), encoding='utf-8')
    settings = (course / 'settings.html').read_text(encoding='utf-8').replace('statistics-campus-example', 'deep-agent-loop-example').replace('data-visual-theme="studio"', 'data-visual-theme="systems"')
    (course / 'settings.html').write_text(settings, encoding='utf-8')
    records = {
        'COURSE.md': f'# {title}\n\n完整课节合成示范；视觉方向systems。当前只有正式第1课，尚无作答与掌握判断。学习预算未做真实计时验证。\n',
        'MISSION.md': '# 使命\n\n合成学员目标：独立开发安全的AI情报Agent。\n',
        'LEARNER-PROFILE.md': '# 学员画像\n\n合成场景：大学生，会基础Python与模型API调用，尚未做Agent项目。基础自述待入门评估与课内作答验证。\n',
        'ENTRY-ASSESSMENT.md': '# 入门评估\n\n1 道选择题 + 1 道开放题。仅评估请求与状态理解，尚无实际作答。\n',
        'ROADMAP.md': '# 课程路线\n\n已交付：0001安全Agent循环。候选：工具接口、状态管理。下一轮由实际作答选择一个新目标。\n',
        'NOTES.md': '# 偏好\n\n合成场景：先理解通用原理，再看框架。\n',
        'RESOURCES.md': '# 资源核验\n\n2026-12-01：Anthropic Building effective agents与OWASP LLM Prompt Injection Prevention Cheat Sheet公开正文核对。官方视频Building more effective AI agents仅公开简介核对，未观看完整视频。\n用途：循环与反馈、执行边界、工具模式讨论；HTML给出段落主题定位和自主学习预算，无未核实的精确时间戳。正文原理与案例可独立学习。\n',
        'README.md': '# 完整Agent课节示范\n\n打开index.html或从启动器运行。内容、公告与候选动作是教学合成数据，无真实模型调用。课堂包含完整讲解、一次贯穿运行、三种情境回放与一项综合作业；学习预算待真实学员体验校准。\n',
    }
    for name, text in records.items(): (course / name).write_text(text, encoding='utf-8')
    return course


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    try: print(build(args.output))
    except (OSError, ValueError) as error: parser.exit(2, f'{type(error).__name__}: {error}\n')
