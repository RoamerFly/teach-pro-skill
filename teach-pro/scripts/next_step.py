"""Private coaching aid. Reads one explicitly selected, teacher-coded snapshot, never raw answers."""
from __future__ import annotations

import argparse
from datetime import date
import json
from pathlib import Path

SUPPORT = {
    'unknown': '简短衔接，保留待验证',
    'guided': '先示范，再换条件让学员试一次',
    'gap': '先补当前缺口，再带做依赖它的步骤',
    'conflict': '并排核对冲突条件，给一个短示范后再复核',
    'sample': '换一个情境轻量复核',
    'ready': '减少重复讲解，衔接下一步',
    'simulate': '先用安全模拟，实际操作另核安全前提',
}
OBSERVATIONS = {'delivered', 'read', 'draft', 'attempt', 'guided', 'application', 'delayed',
                'transfer', 'work', 'choice', 'empty', 'viewed', 'demo', 'copy', 'sync', 'difficulty'}


def label(item, key):
    value = item.get(key) if isinstance(item, dict) else None
    if not isinstance(value, str) or not value.strip():
        raise ValueError('私人续课记录请核对 ' + key)
    return value.strip()


def assess(need, rows):
    trials, successes = set(), []
    gap = guided = ready = False
    for item in rows:
        kind = label(item, 'kind')
        if kind not in OBSERVATIONS:
            raise ValueError('请核对表现类型 kind')
        label(item, 'source')
        label(item, 'conditions')
        if item.get('actor') != 'learner':
            continue
        if kind == 'guided' or (kind in ('application', 'attempt') and item.get('help') == 'hint'):
            guided = True
            continue
        if kind == 'difficulty':
            gap = True
            continue
        if kind not in ('application', 'delayed', 'transfer', 'work', 'attempt'):
            continue
        # Accessibility support can preserve the assessed action. Unknown help stays unknown.
        if item.get('help') not in ('none', 'access'):
            continue
        label(item, 'observed')
        if item.get('result') == 'gap':
            gap = True
            continue
        if item.get('result') != 'correct' or kind == 'attempt':
            continue
        if kind == 'work':
            ready |= item.get('equivalent') is True and item.get('verified') is True
            continue
        trial = label(item, 'task')
        if trial in trials:
            continue
        trials.add(trial)
        day = date.fromisoformat(item['date']) if item.get('date') else None
        successes.append((kind, trial, day))
    for kind, trial, day in successes:
        if kind == 'delayed' and day and any(t != trial and d and d < day for _, t, d in successes):
            ready = True
        if kind == 'transfer' and len(successes) > 1:
            ready = True
    if need.get('safety') and (need.get('clearance') != 'confirmed' or gap or not need.get('safety_source')):
        return 'simulate'
    if gap:
        return 'conflict' if successes or ready else 'gap'
    if need.get('recheck') and (successes or ready):
        return 'sample'
    if ready:
        return 'ready'
    if successes:
        return 'sample'
    return 'guided' if guided else 'unknown'


def decide(data):
    if not isinstance(data, dict) or not isinstance(data.get('needs'), list) or not data['needs']:
        raise ValueError('列出下一步实际依赖的 needs')
    rows = data.get('observations', [])
    if not isinstance(rows, list) or any(not isinstance(row, dict) for row in rows):
        raise ValueError('observations 需要逐条列出')
    result = []
    seen = set()
    for row in rows:
        label(row, 'id')
    for need in data['needs']:
        key = label(need, 'id')
        if key in seen:
            raise ValueError('本轮 needs 标识重复')
        seen.add(key)
        label(need, 'action')
        indices = [i for i, row in enumerate(rows) if row.get('id') == key]
        status = assess(need, [rows[i] for i in indices])
        support = SUPPORT[status]
        if data.get('skip_check') and status not in ('ready', 'simulate'):
            support = '先补关键缺口，随新课示范，允许直接跟读' if status in ('gap', 'conflict') else '保留待核，随新课示范，允许直接跟读'
        result.append(dict(id=key, evidence_indices=indices, state=status, support=support))
    return dict(dependencies=result, scope='当前任务', next='依赖分别处理，其余内容继续')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('snapshot', type=Path)
    args = parser.parse_args()
    try:
        result = decide(json.loads(args.snapshot.read_text(encoding='utf-8-sig')))
    except (ValueError, OSError, TypeError):
        parser.exit(2, '请核对私人摘要、观察条件与日期。\n')
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
