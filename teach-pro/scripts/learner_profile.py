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
