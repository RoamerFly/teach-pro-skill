"""Keep interview answers separate from plan assumptions and verified performance."""
from __future__ import annotations

from html import escape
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
    if 'project_request' in data and not (isinstance(data['project_request'], str) and data['project_request'].strip()):
        raise ValueError('project_request 请记录学员选择项目驱动的依据')
    return data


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
    if entry and learner and entry['approach'] == 'project' and not values.get('project_request'):
        raise ValueError('项目主线需 project_request 记录学员明确选择。系统学习可用项目作示范')
    if entry.get('scope') == 'path':
        if learner:
            base = values.get('foundations')
            if not base:
                raise ValueError('learner.json 请用 foundations 分开记录目标领域基础和辅助能力')
            profile.extend(['', '## 课程起点', '- 目标领域：' + line(base['domain']),
                            '- 辅助能力：' + line(base['support'])])
            if entry['approach'] == 'project':
                profile.append('- 项目学习意愿：' + line(values['project_request']))
        names = {s['id']: line(s['title']) for s in entry['stages']}
        route.extend(['', '## 阶段与先修关系', ''])
        for index, stage in enumerate(entry['stages'], 1):
            deps = '、'.join(names[key] for key in stage['requires'])
            route.append(f"{index}. {names[stage['id']]}" + ('（先学' + deps + '）' if deps else ''))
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
