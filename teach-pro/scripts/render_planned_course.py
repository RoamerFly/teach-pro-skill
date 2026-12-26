"""Render reviewed local authoring materials into a new, offline course workspace."""
from __future__ import annotations

import argparse
import hashlib
from html import escape
import json
from pathlib import Path
import re
import tempfile
import sys

from course_runtime import SKILL, install_runtime, render
from check_course import check_course
from check_teaching_plan import schema_errors
from portable_course import TARGETS, attach
from launchers import FILES, host_system
from learning_views import compile_views
from local_components import assemble
from learner_profile import interview, learning_files, check_intent
import shutil


def plain(value):
    if not isinstance(value, str) or not value.strip():
        raise ValueError('Expected nonempty author text')
    return escape(value, quote=True)


def write(path, content):
    path.write_text(content, encoding='utf-8')


def field_map(plan):
    """Render only the public plan. Future stages are descriptions, never dead links."""
    entry = plan.get('course_entry')
    if not isinstance(entry, dict) or 'landscape' not in entry or not isinstance(plan.get('page'), str):
        return {}
    schema = json.loads((SKILL / 'schemas/teaching-plan.schema.json').read_text(encoding='utf8'))
    if any(schema_errors(entry, schema['properties']['course_entry'], schema)):
        return {}  # The standard checker reports precise schema locations.
    field = entry['landscape']
    stages = {s['id']: s for s in entry.get('stages', [])}
    rows = []
    for area in field['areas']:
        labels = '、'.join(plain(stages[k]['title']) for k in area['stages'] if k in stages)
        question = plain(area['question'])
        if 'intro' in area:
            target = plain(plan['page'] + '#' + area['intro'].split('#', 1)[1])
            question = f'<a href="./{target}">{question}</a>'
        elif 'defer' in area:
            question += '　' + plain(area['defer'])
        rows.append(f'<article class="phase-card"><h3>{plain(area["name"])}</h3>'
                    f'<p>{question}</p><strong>{labels}</strong></article>')
    route = ''.join(f'<li><strong>{plain(s["title"])}</strong>　{plain(s["capability"])}</li>'
                    for s in stages.values() if s.get("capability"))
    later = '<p>延伸方向 · ' + plain(field['later']) + '</p>' if 'later' in field else ''
    return dict(FIELD_LINK='<a href="#field-map">查看全貌与学习路线</a>',
                FIELD_MAP='<section id="field-map" class="content-section"><h2>学习方向</h2>'
                          f'<div class="phase-grid">{"".join(rows)}</div>'
                          f'<h2>学习路线</h2><ol>{route}</ol>{later}</section>')


def without_entry(template, values):
    # The longitudinal templates also serve workspaces with a real entry assessment.
    return re.sub(r'<!-- optional-entry -->.*?<!-- /optional-entry -->', '',
                  render(template, values), flags=re.S)


def render_course(source, target):
    course, _ = render_with_report(source, target)
    return course


MEDIA = {'.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.mp4', '.webm', '.vtt', '.wav', '.mp3', '.ogg', '.m4a'}


def install_media(source, course, names):
    """Only explicitly selected files travel with the course."""
    if not isinstance(names, list):
        raise ValueError('media 应为文件名列表')
    folder = source / 'media'
    files = {}
    for name in names:
        if (not isinstance(name, str) or not re.fullmatch(r'[\w-][\w. -]*', name)
                or Path(name).suffix.lower() not in MEDIA or name.casefold() in files
                or re.fullmatch(r'(?i:con|prn|aux|nul|com[1-9]|lpt[1-9])', name.split('.')[0].rstrip())):
            raise ValueError(f'media 文件名、格式或重复项请核对 {name!r}')
        path = folder / name
        if (not path.is_file() or path.is_symlink() or folder.is_symlink()
                or path.resolve() != path or not path.stat().st_size):
            raise ValueError(f'media 需要作者目录内的非空普通文件 {name}')
        dest = course / 'media' / name
        dest.parent.mkdir(exist_ok=True)
        digest = hashlib.sha256()
        with path.open('rb') as src, dest.open('xb') as dst:
            while chunk := src.read(262144):
                digest.update(chunk)
                dst.write(chunk)
        files[name.casefold()] = dict(file='media/' + name, size=dest.stat().st_size, sha256=digest.hexdigest())
    return list(files.values())


def render_with_report(source, target, *, runtime='system', cache=None, coaching=False, require_entry=False):
    source = Path(source).resolve()
    target = Path(target).absolute()
    if cache is not None and Path(cache).resolve().is_relative_to(target.resolve()):
        raise ValueError('Keep the runtime cache outside the output directory.')
    if target.exists() or target.is_symlink():
        raise FileExistsError('Choose a new output directory; existing courses keep their records.')
    if target.resolve().is_relative_to(SKILL) or target.resolve().is_relative_to(source):
        raise ValueError('Choose an output directory outside the Skill and author sources.')
    def read(relative):
        path = (source / relative).resolve()
        if not path.is_relative_to(source):
            raise ValueError('Author input is outside the selected directory')
        if relative.startswith('views/') and path.stat().st_size > 128 * 1024 + 3:
            raise ValueError(f'{relative}: scene exceeds 128 KiB')
        return path.read_text(encoding='utf-8-sig')

    manifest = json.loads(read('course.json'))
    learner = None
    if (source / 'learner.json').is_file():
        learner = interview(json.loads(read('learner.json')))
    elif coaching:
        raise ValueError('长期私教首次建课需 learner.json，确认可用时间等六项，允许明确跳过')
    title = plain(manifest['title'])
    description = plain(manifest['description'])
    slug = manifest['slug']
    modules = manifest['lessons']
    if not isinstance(modules, list) or not modules:
        raise ValueError('The course needs at least one authored lesson.')
    ids = []
    labels = {}
    for module in modules:
        key = module['id']
        if not re.fullmatch(r'[0-9]{4}-[a-z][a-z0-9]*(?:-[a-z0-9]+)*', key) or len(key) > 80:
            raise ValueError('Use a stable NNNN-dash-case formal lesson ID')
        if key[:4] in {other[:4] for other in ids} or (ids and key[:4] <= ids[-1][:4]):
            raise ValueError('Formal lesson numbers must increase within the learning route.')
        if re.match(r'^\d{4}-s\d{2}-', key):
            raise ValueError('This new-course renderer accepts formal pages; use the continuation workflow for supplements.')
        ids.append(key)
        labels[key] = f'第 {int(key[:4])} 课 · ' + plain(module['title'])
    def nav(prefix):
        return ''.join(f'<li><a href="{prefix}{key}.html">{labels[key]}</a></li>' for key in ids)

    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='.teach-render-', dir=target.parent) as temp:
        course = Path(temp) / 'course'
        course.mkdir()
        system = runtime.split('-')[0] if runtime in TARGETS else host_system()
        install_runtime(course, slug, system)
        media = install_media(source, course, manifest.get('media', []))
        for folder in ('lessons', 'lesson-plans'):
            (course / folder).mkdir()
        common = dict(COURSE_TITLE=title, COURSE_SHORT_TITLE=title, COURSE_SLUG=slug,
                      COURSE_DESCRIPTION=description, COURSE_PHASE="")
        plan_texts = [read('lesson-plans/'+key+'.json') for key in ids]
        plans = [json.loads(text) for text in plan_texts]
        rows = []
        for key, module in zip(ids, modules):
            summary = plain(module["summary"])
            detail = f'<p>{summary}</p>' if summary not in (description, labels[key], plain(module["title"])) else ''
            rows.append(f'<article class="lesson-card"><a href="./lessons/{key}.html" data-reading-link>'
                        f'<span>{labels[key]}</span><span class="reading-action">{"开始学习" if key == ids[0] else "进入课程"}</span>'
                        f'</a>{detail}</article>')
        # Add single-lesson chapter links below once their anchors are validated.
        values = dict(common, COURSE_NAVIGATION=nav('./lessons/'),
                      GENERATED_LESSON_CARDS='<div class="course-outline">'+''.join(rows)+'</div>',
                      CURRENT_PAGE_NAV='<li><a href="#lessons">课程列表</a></li>' if len(ids) > 1 else '')
        home = without_entry('course-index.html', {**values, **field_map(plans[0])})
        home = re.sub(r'<!-- optional-coaching -->.*?<!-- /optional-coaching -->', '', home, flags=re.S)
        if len(ids) == 1:
            home = re.sub(r'<!-- optional-outline -->.*?<!-- /optional-outline -->', '', home, flags=re.S)
        references = manifest.get('references', [])
        if references:
            (course / 'reference').mkdir()
        for entry in references:
            key = entry['id']
            if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', key):
                raise ValueError('Reference IDs must use dash-case')
            destination = course / 'reference' / (key+'.html')
            if destination.exists():
                raise ValueError('Duplicate reference ID: '+key)
            values = dict(common, REFERENCE_TITLE=plain(entry['title']),
                          REFERENCE_DESCRIPTION=plain(entry['description']),
                          COURSE_NAVIGATION=nav('../lessons/'),
                          REFERENCE_CONTENT_HTML=read('references/'+key+'.html'))
            write(destination, without_entry('reference.html', values))
        if (source / 'BUILD-RECORD.md').is_file():
            write(course / 'BUILD-RECORD.md', read('BUILD-RECORD.md'))
        view_runtime_installed = False
        for i, (key, module) in enumerate(zip(ids, modules)):
            plan_text, plan = plan_texts[i], plans[i]
            toc = []
            for chapter in plan['chapters']:
                anchor = chapter['anchor'].lstrip('#')
                if not re.fullmatch(r'[A-Za-z][\w.:-]*', anchor):
                    raise ValueError('chapter.anchor must be a local section ID: '+anchor)
                label = plain(chapter.get('title', chapter.get('question')))
                toc.append(f'<li><a href="#{anchor}">{label}</a></li>')
            if len(ids) == 1 and len(toc) > 1:
                chapters = ''.join(toc).replace('href="#', f'href="./lessons/{key}.html#')
                outline = f'<nav class="chapter-links" aria-label="章节目录"><ol>{chapters}</ol></nav>'
                home = home.replace('</article>', '</article>' + outline, 1)
            body, styles, scripts = assemble(read('bodies/'+key+'.html'), read, course)
            values = dict(common, LESSON_NUMBER=key[:4], LESSON_KIND='formal', LESSON_LABEL=f'第 {int(key[:4])} 课',
                          COURSE_LAUNCHER=FILES[system], LESSON_TITLE=plain(module['title']), LESSON_DESCRIPTION=plain(module['summary']),
                          TEACHING_PLAN_ATTRIBUTE=' data-teaching-plan="1.0"',
                          ORIENTATION_AND_OBJECTIVES_HTML='<p>'+'；'.join(plain(g).rstrip('。；') for g in plan['goals'])+'。</p>',
                          LESSON_CONTENT_HTML=compile_views(body, key, read), COURSE_NAVIGATION=nav('./'),
                          CURRENT_PAGE_NAV=''.join(toc), MENTAL_MODEL_HTML='<p>'+plain(module['takeaway'])+'</p>',
                          REVIEW_PLAN_HTML='<p>'+plain(module['review'])+'</p>')
            sessions = plan.get('budget', {}).get('sessions') if isinstance(plan.get('budget'), dict) else None
            if isinstance(sessions, list) and len(sessions) > 1:
                stops = ''.join('<li>' + plain(part['stop']) + '</li>' for part in sessions if isinstance(part, dict))
                values['ORIENTATION_AND_OBJECTIVES_HTML'] += '<strong>分次学习</strong><ol>' + stops + '</ol>'
            if i:
                values['PREVIOUS_LESSON_LINK'] = f'<a href="./{ids[i-1]}.html">{labels[ids[i-1]]}</a>'
            if i+1 < len(ids):
                values['NEXT_LESSON_LINK_IF_GENERATED'] = f'<a href="./{ids[i+1]}.html">{labels[ids[i+1]]}</a>'
            page = without_entry('lesson.html', values)
            if '<figure class="learning-view"' in values['LESSON_CONTENT_HTML']:
                if not view_runtime_installed:
                    for asset in ('learning-view.css', 'learning-view.js'):
                        shutil.copyfile(SKILL / 'assets' / asset, course / 'assets' / asset)
                    view_runtime_installed = True
                page = page.replace('</head>', '<link rel="stylesheet" href="../assets/learning-view.css">\n</head>')
                page = page.replace('</body>', '<script src="../assets/learning-view.js"></script>\n</body>')
            page = page.replace('</head>', styles + '\n</head>').replace('</body>', scripts + '\n</body>')
            write(course / 'lessons' / (key+'.html'), page)
            write(course / 'lesson-plans' / (key+'.json'), plan_text)
        write(course / 'index.html', home)
        write(course / 'COURSE.md', '# '+manifest['title']+'\n\n'+manifest['description']+'\n')
        for name, text in [('ENTRY-ASSESSMENT','本教程可直接开始，未收集入门作答。'), ('GLOSSARY','暂无已验证的术语掌握记录。'),
                           ('RESOURCES','各课使用的来源及锚点见教学计划。')]:
            write(course / (name+'.md'), text+'\n')
        strict_start = coaching or require_entry or 'intent' in (learner if learner is not None else manifest)
        result = check_course(course, strict_plans=True, strict_exercises=True,
                              require_entry=strict_start)
        if result['issues']:
            raise ValueError(json.dumps(result['issues'], ensure_ascii=False, indent=2))
        long_term = any(plan['mode'] == 'long-term' for plan in plans)
        if coaching and plans[0]['mode'] != 'long-term':
            raise ValueError('--coaching 要求教学计划标明 long-term')
        if strict_start and long_term and learner is None:
            raise ValueError('长期私教请使用 --coaching 并提供 learner.json，系统精讲请用 systematic')
        alerts = check_intent(manifest, plans, learner, strict_start, new_course=coaching or require_entry)
        result['plan_warnings'].extend(alerts)
        result['entry_review'] = {
            'structure': 'passed', 'mode': plans[0]['mode'], 'formal_pages': len(plans),
            'scope': ('pending' if any(w['code'] == 'INTENT_PENDING' for w in alerts) else 'unreviewed')
                     if strict_start else 'compatibility_only',
            'teaching': 'not_performed', 'learner_evidence': 'not_assessed',
            'next': result['teaching_plan']['first_read']['next']}
        files, pending = learning_files(manifest, plans, learner)
        for name, text in files.items():
            write(course / (name + '.md'), text)
        result['intake'] = {'recorded': learner is not None, 'pending': pending,
                            'session_limit_checked': bool(learner and learner['session_minutes'])}
        if long_term and not learner:
            result['plan_warnings'].append({'file': 'learner.json', 'line': 1, 'location': '$', 'code': 'INTAKE_MISSING',
                                            'message': '未提供首次访谈，学习时间待确认。新建长期私教请用 --coaching 和 learner.json。'})
        if target.exists() or target.is_symlink():
            raise FileExistsError(target)
        result['media'] = media
        result['launcher'] = FILES[system]
        result['runtime'] = attach(course, runtime, cache)
        course.rename(target)
    return target, result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--require-entry', action='store_true', help='validate the starting point for a new course')
    parser.add_argument('--coaching', action='store_true', help='require a long-term plan and an explicit learner interview')
    parser.add_argument('--json', action='store_true', help='print the strict check report from this build')
    parser.add_argument('--runtime', choices=('auto', 'system', *TARGETS), default='auto',
                        help='auto uses verified local archives or system Python; explicit targets require a complete local cache')
    parser.add_argument('--runtime-cache', type=Path, help='verified Python and wheel archive cache')
    args = parser.parse_args()
    try:
        course, report = render_with_report(args.source, args.output, runtime=args.runtime, cache=args.runtime_cache,
                                            coaching=args.coaching, require_entry=args.require_entry)
        if not args.json:
            print(report['entry_review']['next'], file=sys.stderr)
            for warning in report['plan_warnings']:
                if warning['code'].startswith(('PLAN_DEPTH_', 'INTAKE_', 'ENTRY_', 'INTENT_', 'PROJECT_')):
                    print(f"{warning['file']} {warning['code']} {warning['message']}", file=sys.stderr)
        print(json.dumps(report, ensure_ascii=False, indent=2) if args.json else course)
    except (OSError, ValueError, KeyError, TypeError) as error:
        parser.exit(2, f'{type(error).__name__}: {error}\n')
