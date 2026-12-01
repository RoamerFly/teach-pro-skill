"""Build four synthetic teaching surfaces, offline; never overwrite a workspace."""
from __future__ import annotations

import argparse
from html import escape, unescape
from pathlib import Path
import re
from build_example import SKILL, LESSON, build as build_minimal, render

PAGES = [
    (LESSON, '均值与中位数', 'statistics', 'studio'),
    ('0002-gradient-descent.html', '学习率与更新轨迹', 'gradient', 'systems'),
    ('0003-binary-search.html', '用候选区间理解二分查找', 'binary', 'systems'),
    ('0004-reading-evidence.html', '读懂研究的证据范围', 'reading', 'reading'),
]


def build(output: Path) -> Path:
    build_minimal(output, 'lesson')
    root = output.resolve()
    home = (root / 'index.html').read_text(encoding='utf-8')
    links = ''.join(f'<li><a href="./lessons/{name}">{title}</a></li>' for name, title, _, _ in PAGES)
    home = home.replace('校园消费统计', '交互教学体验集')
    home = home.replace('<section id="mission"', '<section class="content-section"><h2>四种知识，四种学习方式</h2><p>合成页面夹具：展示参数探索、真实计算、过程步进与文本证据阅读。每个页面用于组件验收，四页是不同主题的独立样例。</p><ol>' + links + '</ol></section><section id="mission"')
    (root / 'index.html').write_text(home, encoding='utf-8')
    for index, (filename, title, fragment, theme) in enumerate(PAGES, 1):
        if index == 1:
            continue
        body = (SKILL / f'references/examples/interactive/{fragment}.html').read_text(encoding='utf-8')
        nav = ''.join(f'<li><a href="./{name}"' + (' aria-current="page"' if name == filename else '') + f'>{text}</a></li>' for name, text, _, _ in PAGES)
        values = dict(COURSE_TITLE='交互教学体验集', COURSE_SLUG='statistics-campus-example',
                      LESSON_LABEL=f'第 {index} 课', LESSON_NUMBER=f'{index:04d}', LESSON_KIND='formal',
                      LESSON_KIND_LABEL='正式课', LESSON_TITLE=title, LESSON_DESCRIPTION='预测、操作、观察，再用自己的话解释。',
                      COURSE_PHASE='独立知识类型样例', ESTIMATED_TIME='学习预算30—45分钟' if fragment == 'gradient' else '学习预算25—35分钟' if fragment == 'reading' else '短篇组件体验，按需探索', PROGRESS_LABEL='合成示例 · 待作答',
                      ORIENTATION_AND_OBJECTIVES_HTML=f'<p>{title}。本页保存独立预测、实验记录与解释，供教学 AI 在继续时参考。</p>',
                      LESSON_CONTENT_HTML=body, MENTAL_MODEL_HTML='<p>先说明现象，再连接规则与条件，用新情境检验理解。</p>',
                      REVIEW_PLAN_HTML='<p>明天先不看解析，换一个输入重新预测并说明依据。</p>',
                      COURSE_NAVIGATION=nav,
                      ADDITIONAL_FILES_NAV='<nav class="sidebar-section" aria-label="相关文件"><a href="../practice/entry-assessment.html">入门评估</a></nav>',
                      CURRENT_PAGE_NAV='<li><a href="#orientation">本课目标</a></li>' + ''.join(f'<li><a href="#{escape(anchor, quote=True)}">{escape(unescape(label))}</a></li>' for anchor, label in re.findall(r'<section\b[^>]*\bid="([^"]+)"[^>]*>\s*<h2>([^<]+)</h2>', body)) + '<li><a href="#learning-input">疑难记录</a></li>')
        if fragment == 'reading':
            values.update(LESSON_DESCRIPTION='从原文定位对象、比较与测量，把证据组织成准确概括。',
                          ORIENTATION_AND_OBJECTIVES_HTML='<p>把一段摘要讲清楚：写出两句话概括，再提出一个可继续观察的问题。</p>',
                          MENTAL_MODEL_HTML='<p>原句定位信息，研究设计连接比较，测量条件界定发现，再按学习目标选择下一项观察。</p>')
        text = render('lesson.html', values).replace('data-visual-theme="studio"', f'data-visual-theme="{theme}"')
        (root / 'lessons' / filename).write_text(text, encoding='utf-8')
    # Update the first page navigation without changing its stable inputs.
    first = root / 'lessons' / LESSON
    text = first.read_text(encoding='utf-8')
    old = f'<li><a href="./{LESSON}" aria-current="page">第 1 课 · 均值与中位数</a></li>'
    text = text.replace(old, ''.join(f'<li><a href="./{name}">{title}</a></li>' for name, title, _, _ in PAGES))
    first.write_text(text, encoding='utf-8')
    resources = root / 'RESOURCES.md'
    resources.write_text(resources.read_text(encoding='utf-8') + '\n## 阅读与论证示例\n\n2026-12-01：Keshav How to Read a Paper公开2页PDF已核对；Karpicke与Roediger 2008原始研究的出版方公开摘要信息核对；iBiology Educational science videos官方YouTube标题与介绍、讲座页文字稿检索正文核对，未观看完整视频。讲座页本次直接访问遇到验证页，视频主链接采用已核对的官方YouTube，讲座页作为文字稿入口。课堂40名学生摘要与60名学生变式均为独立教学编写，非上述论文数据。选读用于将对象、比较、测量与发现的读法迁移到真实资料。\n', encoding='utf-8')
    (root / 'README.md').write_text('# 交互教学体验集\n\n合成内容夹具，无模型调用和学员成效数据。打开index.html或运行课程启动器。\n四页分别展示统计学、机器学习、算法与文本阅读；主题风格按独立样例变化，真实课程保持课程级视觉语言。\n', encoding='utf-8')
    return root


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    try:
        print(build(args.output))
    except (OSError, ValueError) as error:
        parser.exit(2, f'{type(error).__name__}: {error}\n')
