"""Keep interview answers separate from plan assumptions and verified performance."""
from __future__ import annotations

import argparse
import hashlib
from html import escape
import json
from pathlib import Path
import re
import unicodedata
from check_teaching_plan import schedule

FIELDS = {
    'background': '基础与经验', 'purpose': '学习目的', 'outcome': '预期成果与深度',
    'availability': '可用时间', 'pace': '节奏与期限', 'preferences': '教学偏好',
}


def interview(data):
    if not isinstance(data, dict):
        raise ValueError('learner.json 应为访谈对象')
    missing = (FIELDS.keys() | {'adaptation', 'session_minutes'}) - data.keys()
    if missing:
        raise ValueError('learner.json 缺项，先补问，跳过的维度填 null：' + ', '.join(sorted(missing)))
    for key in (*FIELDS, 'adaptation', 'environment'):
        value = data.get(key)
        if value is None and key != 'adaptation':
            continue
        if not isinstance(value, str) or not value.strip():
            raise ValueError('learner.json 需要有效文字：' + key)
    limit = data['session_minutes']
    if limit is not None and (not data['availability'] or type(limit) is not int or limit <= 0):
        raise ValueError('session_minutes 需要已确认的可用时间和正整数分钟，未确认填 null')
    if 'foundations' in data:
        base = data['foundations']
        if (not isinstance(base, dict) or base.get('level') not in ('new', 'familiar')
                or any(not isinstance(base.get(k), str) or not base[k].strip() for k in ('domain', 'support'))):
            raise ValueError('foundations 需要目标领域 domain、辅助能力 support 和领域起点 level')
        areas = base.get('areas', [])
        if not isinstance(areas, list) or any(not isinstance(part, dict) or any(
                not isinstance(part.get(k), str) or not part[k].strip() for k in ('name', 'source', 'status'))
                for part in areas):
            raise ValueError('foundations.areas 请分别记录能力、来源与已知或待核范围')
    return data


def check_field_title(manifest):
    """Only check the public name. Whether the lesson actually teaches it needs reading."""
    def normalized(value):
        text = unicodedata.normalize('NFKC', value).casefold() if isinstance(value, str) else ''
        return ' '.join(text.split())

    subject = normalized(manifest.get('subject', manifest['title']))
    if not any(ch.isalnum() for ch in subject):
        raise ValueError('course.json FIELD_SUBJECT 用 subject 写出学员想学的领域名称')
    # Allow typographic spacing at script changes. Keep word boundaries for Latin names.
    parts = re.findall(r'[a-z0-9]+|[^a-z0-9\s]', subject)
    pattern = r'\s*'.join(map(re.escape, parts))
    if re.match('[a-z0-9]', subject):
        pattern = '(?<![a-z0-9])' + pattern
    if re.search('[a-z0-9]$', subject):
        pattern += '(?![a-z0-9])'
    if not re.search(pattern, normalized(manifest['title'])):
        raise ValueError('course.json FIELD_SUBJECT 课程标题应含所学领域，subject 可取标题中的领域短名')
    if not re.search(pattern, normalized(manifest['lessons'][0]['title'])):
        raise ValueError('course.json FIELD_TITLE 首课标题要点明所学领域及基础问题。长课程名可用 subject 指定其中的领域短名。'
                         '把案例问题放回小节，核对目标、讲解与小结是否都在回答同一个学科问题。')


def check_intent(manifest, plans, learner, strict, *, new_course=False):
    """Private author inputs. Return only dispositions, never interview text."""
    plan = plans[0]
    entry = plan.get('course_entry')
    values = learner if learner is not None else manifest
    intent = values.get('intent')
    location = 'learner.json' if learner is not None else 'course.json'
    issues = []

    def missing(code, message):
        if strict:
            raise ValueError(f'{location} {code} {message}')
        issues.append(dict(file=location, line=1, location='$.intent', code=code, message=message))

    def text(value):
        return isinstance(value, str) and value.strip()

    if learner is not None and ('intent' in manifest or 'project_request' in manifest):
        raise ValueError('INTENT_SOURCE 有 learner.json 时请把 intent 和 project_request 统一放入私人访谈文件')
    if not entry:
        return issues
    stages = [s['id'] for s in entry.get('stages', [])]
    choices = values.get('project_request', [])
    legacy_choice = isinstance(choices, str)
    if legacy_choice:
        missing('PROJECT_SOURCE', 'project_request 请核对选择原文、来源位置、适用范围及最新选择')
        choices = []
    if not isinstance(choices, list):
        raise ValueError(location + ' project_request 应为按时间排列的学员选择数组')
    active = {}
    for i, choice in enumerate(choices):
        where = f'{location} project_request[{i}]'
        if (not isinstance(choice, dict) or choice.get('submitted', True) is not True
                or choice.get('source') not in ('learner', 'submitted')
                or not text(choice.get('at')) or not text(choice.get('summary'))
                or choice.get('choice') not in ('project', 'systematic')):
            raise ValueError(where + ' PROJECT_SOURCE 请核对学员表达或已提交选项、位置和选择')
        scope = choice.get('scope')
        if scope not in ['course', *stages]:
            raise ValueError(where + ' PROJECT_SCOPE 请核对课程或指定阶段的适用范围')
        if scope == 'course':
            active.clear()
        active[scope] = choice['choice']
    if not legacy_choice and entry['approach'] != active.get('course', 'systematic'):
        missing('PROJECT_SOURCE', 'project_request 缺少一致的全程项目选择，请按最后一次全程指示组织课程')
    if intent is None:
        if strict or plan['mode'] in ('systematic', 'long-term') or learner:
            missing('INTENT_MISSING', '请从已有需求整理 intent，分开课程终点、依赖及本次请求')
        return issues
    if (not isinstance(intent, dict) or intent.get('source') not in ('learner', 'context', 'unknown', 'skipped')
            or intent.get('turn') not in ('lesson', 'question', 'practice', 'course')
            or not text(intent.get('basis'))):
        raise ValueError(location + ' INTENT_SOURCE 请记录 intent.source、basis 和 turn，未知请说明')
    steps = intent.get('sequence')
    if not isinstance(steps, list) or not steps or not all(text(item) for item in steps):
        raise ValueError(location + ' INTENT_SEQUENCE 请用 sequence 记录从起点到目标的必要能力')
    if len(set(item.strip() for item in steps)) != len(steps):
        raise ValueError(location + ' INTENT_SEQUENCE 请合并重复能力')
    if (len(steps) > 1) != (entry['scope'] == 'path'):
        raise ValueError(location + ' ENTRY_SCOPE 多项相依能力用 path，单个独立问题用 topic，请对照使命和路线')
    # Duration and number of stages do not identify the breadth of a subject.
    breadth = intent.get('breadth')
    if 'breadth' in intent and breadth not in ('field', 'focused'):
        raise ValueError(location + ' INTENT_BREADTH 请按原始范围选择 field 或 focused')
    if breadth == 'field' and (entry['scope'] != 'path' or not entry.get('landscape')):
        raise ValueError(location + ' FIELD_MISSING 整个领域用 path，在首课 course_entry.landscape 关联各方向、阶段和正文')
    if breadth == 'focused' and entry.get('landscape'):
        raise ValueError(location + ' INTENT_BREADTH 单项范围和领域路线不一致，请回读原需求')
    opening = breadth == 'field' and entry['level'] == 'new' and entry['approach'] == 'systematic'
    if opening and not entry['landscape'].get('foundations'):
        message = ('首次系统入门先讲清共同概念与边界。按知识规划在 landscape.foundations 关联'
                   '概念及辨析段，areas 用 intro 定位开场讲解或用 defer 说明后置依据。')
        if new_course:
            raise ValueError(location + ' FIELD_FOUNDATION ' + message)
        issues.append(dict(file=location, line=1, location='$.intent', code='FIELD_FOUNDATION', message=message))
    if opening and new_course:
        check_field_title(manifest)
    if entry['scope'] == 'path' and not breadth and plan['mode'] in ('systematic', 'long-term'):
        message = '按整门需求填 intent.breadth，领域或综合能力用 field，明确的单项技能用 focused'
        if new_course:
            raise ValueError(location + ' INTENT_BREADTH ' + message)
        issues.append(dict(file=location, line=1, location='$.intent', code='INTENT_BREADTH', message=message))
    if intent['source'] in ('unknown', 'skipped'):
        issues.append(dict(file=location, line=1, location='$.intent', code='INTENT_PENDING',
                           message='范围暂定，保留易调整的示范并在续课核对'))
    if choices:
        issues.append(dict(file=location, line=1, location='$.project_request', code='PROJECT_REVIEW',
                           message='实读选择原意，核对全程和阶段的教学方式是否符合学员最新指示'))
    return issues


def learning_files(manifest, plans, learner):
    def line(text):
        return escape(' '.join(text.split()), quote=False)

    values = learner or {}
    pending = [key for key in FIELDS if values.get(key) is None]
    answers = {key: line(values[key]) if key not in pending else '待确认' for key in FIELDS}
    profile = ['# 学习者画像', '', '## 首次访谈 · 学员自述']
    profile.extend(f'- {label}：{answers[key]}' for key, label in FIELDS.items())
    if values.get('environment'):
        profile.append('- 学习环境：' + line(values['environment']))
    limit = values.get('session_minutes')
    if limit:
        profile.append(f'- 单次安排上限：{limit} 分钟')
    mission = ['# 学习目标', manifest['description']]
    route = ['# 学习路线']
    if learner:
        mission.extend(['- 用途：' + answers['purpose'], '- 达成标准：' + answers['outcome'],
                        '- 可用时间：' + answers['availability'], '- 节奏与期限：' + answers['pace']])
        decision = line(values['adaptation'])
        profile.extend(['', '## 本轮教学安排', decision])
        route.extend(['- 可用时间：' + answers['availability'], '- 节奏与期限：' + answers['pace'],
                      '- 本轮安排：' + decision, ''])
    entry = plans[0].get('course_entry', {})
    if entry and values.get('foundations') and entry['scope'] != 'path':
        raise ValueError('画像已按多阶段学习记录 foundations，首课计划应使用 path')
    if entry and values.get('foundations') and entry['level'] != values['foundations']['level']:
        raise ValueError('course_entry.level 应与画像中的目标领域起点一致')
    decisions = learner if learner is not None else manifest
    intent = decisions.get('intent')
    if entry and intent:
        mission.extend(['', '## 需求依据 · ' + intent['source'], line(intent['basis']),
                        '本轮请求 · ' + intent['turn'], '能力顺序 · ' + ' → '.join(map(line, intent['sequence']))])
    history = decisions.get('project_request')
    if entry and isinstance(history, list) and history:
        profile.extend(['', '## 教学组织选择 · 按时间顺序'])
        for item in history:
            profile.append('- ' + ' · '.join(line(item[k]) for k in ('at', 'source', 'scope', 'choice', 'summary')))
    if entry.get('scope') == 'path':
        if learner:
            base = values.get('foundations')
            if not base:
                raise ValueError('learner.json 请用 foundations 分开记录目标领域基础和辅助能力')
            profile.extend(['', '## 课程起点', '- 目标领域：' + line(base['domain']),
                            '- 辅助能力：' + line(base['support'])])
            for part in base.get('areas', []):
                profile.append('- ' + line(part['name']) + ' · ' + line(part['source']) + ' · ' + line(part['status']))
        names = {s['id']: line(s['title']) for s in entry['stages']}
        if 'landscape' in entry:
            field = entry['landscape']
            route.extend(['', '## 领域问题与学习阶段', ''])
            for area in field['areas']:
                titles = '、'.join(names[key] for key in area['stages'])
                note = '　' + line(area['defer']) if 'defer' in area else ''
                route.append(f"- **{line(area['name'])}**　{line(area['question'])}　→ {titles}{note}")
            if field.get('later'):
                route.extend(['', '延伸方向 · ' + line(field['later'])])
            route.append('续课时对照各方向的阶段目标、已讲内容和独立表现，保留尚未展开的方向。')
        route.extend(['', '## 阶段与先修关系', ''])
        for index, stage in enumerate(entry['stages'], 1):
            deps = '、'.join(names[key] for key in stage['requires'])
            route.append(f"{index}. {names[stage['id']]}" + ('（先学' + deps + '）' if deps else ''))
            if stage.get('capability'):
                route.append('   - 待观察 · ' + line(stage['capability']))
        route.extend(['', '## 已生成课节', ''])
    evidence = {'教学假设': [], '计划中的自述': [], '已有表现证据': []}
    for module, plan in zip(manifest['lessons'], plans):
        key = module['id']
        start = plan['starting_point']
        source = f"（lesson-plans/{key}.json · starting_point）"
        for label, field in [('教学假设', 'assumptions'), ('计划中的自述', 'self_report')]:
            evidence[label].extend(line(text) + source for text in start[field])
        for item in start['verified']:
            evidence['已有表现证据'].append(line(f"{item['concept_id']} · {item['evidence']} · {item['anchor']}") + source)
        route.append(key + ' · ' + module['title'])
        if learner or 'sessions' in plan['budget']:
            budget = plan['budget']
            total = sum(budget[k] for k in ('teaching_minutes', 'exploration_minutes', 'assessment_minutes'))
            parts = schedule(key, budget, total, limit)
            route.extend(f'  - 第 {i} 次：{line(part)}' for i, part in enumerate(parts, 1))
    for label, entries in evidence.items():
        profile.extend(['', '## ' + label, *['- ' + entry for entry in entries or ['暂无记录']]])
    files = {'LEARNER-PROFILE': profile, 'MISSION': mission, 'ROADMAP': route,
             'NOTES': ['- 教学偏好（首次自述）：' + answers['preferences']] if values.get('preferences') else []}
    return {name: '\n'.join(rows) + '\n' for name, rows in files.items()}, pending


def review_scope(folder, course=None):
    """Bind a private, pre-planning reading to the actual artifacts. Never score meaning."""
    def read(path):
        return json.loads(path.read_text(encoding='utf-8-sig'))

    def bind(name, paths):
        path = folder / name
        digest = {}
        for key, file in paths.items():
            if not (file.resolve().is_relative_to(folder.resolve()) or
                    course and file.resolve().is_relative_to(course.resolve())):
                raise ValueError('复核文件超出目录')
            hasher = hashlib.sha256()
            with file.open('rb') as stream:
                for chunk in iter(lambda: stream.read(65536), b''):
                    hasher.update(chunk)
            digest[key] = hasher.hexdigest()
        if path.exists():
            if read(path) != digest:
                raise ValueError('材料已变化，请另存本轮核对并重读改动')
        else:
            with path.open('x', encoding='utf-8') as stream:
                json.dump(digest, stream, indent=2)

    def filled(obj, keys):
        return isinstance(obj, dict) and all(isinstance(obj.get(k), str) and obj[k].strip() for k in keys)

    raw, brief = folder / 'request.md', folder / 'needs.json'
    if not raw.read_text(encoding='utf-8-sig').strip():
        raise ValueError('缺少学员原需')
    needs = read(brief)
    if not isinstance(needs, dict) or not needs or not filled(needs, needs):
        raise ValueError('请逐项记录必要判断和成果')
    if course is not None and not (folder / 'before.json').is_file():
        raise ValueError('先单独复核学员原需')
    bind('before.json', {'source': raw, 'needs': brief})
    if course is None:
        return dict(scope='unreviewed', outcomes=len(needs))
    if folder.resolve().is_relative_to(course.resolve()):
        raise ValueError('复核材料保存在课程外')
    ledger = folder / 'links.json'
    links = read(ledger)
    artifacts = {name: course / name for name in ('MISSION.md', 'ROADMAP.md', 'LEARNER-PROFILE.md', 'index.html')}
    stages = set()
    for plan in (course / 'lesson-plans').glob('*.json'):
        stages.update(s['id'] for s in read(plan).get('course_entry', {}).get('stages', []))
        artifacts['plan/' + plan.name] = plan
    pages = list((course / 'lessons').glob('*.html'))
    if not pages:
        raise ValueError('缺少实读页面')
    artifacts.update({'page/' + p.name: p for p in pages})
    for group in ('assets', 'media'):
        for p in (course / group).rglob('*'):
            if p.is_file() and not p.is_symlink() and p.resolve().is_relative_to(course.resolve()):
                artifacts[p.relative_to(course).as_posix()] = p
    if not isinstance(links, dict) or links.keys() - needs.keys():
        raise ValueError('请按原需编号逐项对照')
    missing = []
    for number, key in enumerate(needs, 1):
        link = links.get(key)
        if not filled(link, ('where', 'practice', 'verify')) or link['where'] not in stages | {p.name for p in pages}:
            missing.append(number)
    if missing:
        return dict(scope='needs_revision', missing=missing)
    bind('checked.json', {**artifacts, 'links': ledger, 'request': folder / 'before.json'})
    return dict(scope='mapped', teaching='not_performed', outcomes=len(needs))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='在课程外核对原需、成果与教学位置')
    parser.add_argument('folder', type=Path)
    parser.add_argument('--course', type=Path)
    args = parser.parse_args()
    try:
        result = review_scope(args.folder, args.course)
    except (TypeError, ValueError, OSError, KeyError, AttributeError):
        parser.exit(2, '原需复核未完成，请核对来源、对照记录及材料是否变化。\n')
    print(json.dumps(result))
    if result['scope'] == 'needs_revision':
        raise SystemExit(1)
