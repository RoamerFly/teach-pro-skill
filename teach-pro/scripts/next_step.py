"""Private coaching aid. Reads one explicitly selected, teacher-coded snapshot, never raw answers."""
from __future__ import annotations

import argparse
from datetime import date
import json
from pathlib import Path

SUPPORT = {
    'unknown': '简短衔接，保留待验证',
    'guided': '先示范提示承担的动作，再减一条线索，换条件只试这一步',
    'gap': '对照误做与修正，先补当前缺口，再带做依赖它的步骤',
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


def observation(item):
    """Classify one relevant action before combining it with other attempts."""
    kind = label(item, 'kind')
    if kind not in OBSERVATIONS:
        raise ValueError('请核对表现类型 kind')
    for field in ('source', 'conditions'):
        label(item, field)
    if item.get('actor') != 'learner' or item.get('applicable', True) is not True:
        return 'unused', '主体或适用范围不同'
    if kind not in {'attempt', 'application', 'delayed', 'transfer', 'work', 'guided', 'difficulty'}:
        return 'unused', '过程记录'
    # Older records omit this teacher observation. A reported delivery defect
    # invalidates both apparently successful work and apparent misconceptions.
    if item.get('presentation', 'available') != 'available':
        return 'unused', '先核对题面、可见条件与操作，修复后换等价任务重试'
    effect = item.get('effect')
    if effect not in (None, 'access', 'cue', 'replaced', 'unknown'):
        raise ValueError('请核对辅助在目标动作中的作用 effect')
    if effect == 'replaced' or item.get('help') in ('teacher', 'replaced'):
        return 'unused', '目标动作由他人或工具完成'
    if item.get('finished', True) is not True:
        return 'unused', '目标动作尚未完成'
    if effect == 'unknown' or (item.get('help') == 'ai' and effect is None):
        return 'unused', '辅助作用待核'
    if kind == 'work' and not (item.get('verified') is True and item.get('equivalent') is True):
        return 'unused', '作品来源或等价性待核'
    if kind == 'difficulty':
        return 'gap', '具体困难'
    if kind != 'guided':
        label(item, 'observed')
    result = item.get('result', 'unknown')
    if result == 'gap':
        return 'gap', '有效尝试仍有缺口'
    if result != 'correct':
        return 'unused', '结果待核'
    help_type = item.get('help')
    if kind == 'guided' or effect == 'cue' or (help_type == 'hint' and effect != 'access'):
        return 'guided', '关键一步有提示'
    if effect != 'access' and help_type not in ('none', 'access'):
        return 'unused', '辅助作用待核'
    if kind == 'attempt':
        return 'unused', '仅一次尝试，尚未确认独立应用'
    if kind == 'work':
        return 'work', '已核验等价作品'
    label(item, 'task')
    return 'independent', '独立完成当前动作'


def evaluate(need, indexed):
    observations = []
    for index, row in indexed:
        role, reason = observation(row)
        day = date.fromisoformat(row['date']) if row.get('date') and role != 'unused' else None
        observations.append((index, row, role, reason, day))

    # An explicit correction links to a particular gap. A later success by itself never erases it.
    traced, independent, work, gaps = [], [], [], []
    for i, row, role, reason, day in observations:
        if role == 'gap' and row.get('event'):
            for j, proof, outcome, _, later in observations:
                refs = proof.get('resolves', [])
                if (outcome in ('work', 'independent') and isinstance(refs, list)
                        and label(row, 'event') in refs and proof.get('resolution')
                        and proof.get('event') != row['event']
                        and (not day or not later or later >= day)
                        and ((day and later and later > day) or proof.get('after') == row['event'])):
                    label(proof, 'resolution')
                    role, reason = 'resolved', '取代依据见观察 ' + str(j)
                    break
        traced.append(dict(index=i, role=role, reason=reason))
        if role == 'gap':
            gaps.append(i)
        elif role == 'work':
            work.append(i)
        elif role == 'independent':
            independent.append((i, row, day))

    # Compare distinct tasks, never the number or ordering of imported rows.
    pairs = set()
    for i, a, d in independent:
        for j, other, prior in independent:
            if label(a, 'task') == label(other, 'task'):
                continue
            if a.get('event') and a['event'] == other.get('event'):
                continue
            if a['kind'] == 'transfer' or (a['kind'] == 'delayed' and d and prior and prior < d):
                pairs.update((i, j))
    success = bool(independent or work)
    confirmed_days = [d for _, _, role, _, d in observations if d and role in ('independent', 'work')]
    latest = max(confirmed_days, default=None)
    pending_cue = any(not day or not latest or day >= latest
                      for _, _, role, _, day in observations if role == 'guided')
    if need.get('safety') and (need.get('clearance') != 'confirmed' or gaps or not need.get('safety_source')):
        state = 'simulate'
    elif gaps:
        state = 'conflict' if success else 'gap'
    elif pending_cue:
        state = 'guided'
    elif need.get('recheck') and success:
        state = 'sample'
    elif pairs or work:
        state = 'ready'
    elif success:
        state = 'sample'
    else:
        state = 'unknown'
    return state, traced


def assess(need, rows):
    return evaluate(need, enumerate(rows))[0]


def decide(data):
    if not isinstance(data, dict) or not isinstance(data.get('needs'), list) or not data['needs']:
        raise ValueError('列出下一步实际依赖的 needs')
    rows = data.get('observations', [])
    if not isinstance(rows, list) or any(not isinstance(row, dict) for row in rows):
        raise ValueError('observations 需要逐条列出')
    result = []
    seen = set()
    by_action = {}
    for i, row in enumerate(rows):
        by_action.setdefault(label(row, 'id'), []).append((i, row))
    for need in data['needs']:
        key = label(need, 'id')
        if key in seen:
            raise ValueError('本轮 needs 标识重复')
        seen.add(key)
        label(need, 'action')
        state, trace = evaluate(need, by_action.get(key, []))
        support = SUPPORT[state]
        if data.get('skip_check') and state not in ('ready', 'simulate'):
            support = '先补关键缺口，随新课示范，允许直接跟读' if state in ('gap', 'conflict') else '保留待核，随新课示范，允许直接跟读'
        indices = [r['index'] for r in trace if r['role'] not in ('unused', 'resolved')]
        result.append(dict(id=key, evidence_indices=indices, observations=trace, state=state, support=support))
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
