"""Rebuild paired public music controls. No learner files or model calls."""
from pathlib import Path
import json
import re
import shutil
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'2026-12-22-entry'))
import controls
from current import adapt


def change(name, plan, text):
    entry = plan['course_entry']
    field = entry['landscape']
    if name == 'method_first':
        entry['first_decision'] = '#parts'
    elif name == 'same':
        field['areas'][1]['intro'] = '#pulse'
    elif name == 'hidden':
        text = text.replace('id="duo"', 'id="duo" hidden')
    elif name == 'defer_all':
        for area in field['areas']:
            del area['intro']
            area['defer'] = '留到下节课'
    elif name == 'names':
        text = re.sub(r'<p id="duo">[^<]+</p>', '<p id="duo">合奏配合</p>', text)
    elif name == 'too_late':
        field['foundations'][0]['distinction'] = '#example'
    elif name == 'empty_meaning':
        for key, phrase in [('parts','先了解它。'), ('duo','还有别的。'), ('pulse','接着看。')]:
            text = re.sub(f'<p id="{key}">[^<]+</p>', f'<p id="{key}">{phrase}</p>', text)
    elif name == 'more_depth':
        plan['concepts'][0]['depth'] = 4
    elif name == 'first_decision_before_choice':
        plan['concepts'][0]['depth'] = 2
        entry['orientation']['place'] = '#rule'
    return text


def run(root):
    controls.run(root/'baseline', adapt)
    source = root/'baseline/b/author'
    cases = dict(original=None, method_first='FIELD_OPENING', same='FIELD_AREA', hidden='PLAN_STATIC',
                 defer_all='FIELD_AREA', names='FIELD_AREA', too_late='FIELD_CHOICE',
                 empty_meaning=None, more_depth=None, first_decision_before_choice='FIELD_OPENING',
                 case_title='FIELD_TITLE', label_only=None)
    for name, rejection in cases.items():
        trial = root/name
        shutil.copytree(source, trial)
        public = trial/'course.json'
        course = json.loads(public.read_text(encoding='utf8'))
        course.update(title='节奏入门与合奏', subject='节奏')
        course['lessons'][0]['title'] = {
            'case_title': '第四步要拍手吗？',
            'label_only': '节奏 · 第四步要拍手吗？',
        }.get(name, '认识节奏中的拍点与休止')
        controls.put(public, course)
        page = trial/'bodies/0001-b.html'
        plan_file = trial/'lesson-plans/0001-b.json'
        plan = json.loads(plan_file.read_text(encoding='utf8'))
        controls.put(page, change(name, plan, page.read_text(encoding='utf8')))
        controls.put(plan_file, plan)
        try:
            _, result = controls.render_with_report(trial, root/(name+'-built'), require_entry=True)
        except ValueError as exc:
            if str(exc).startswith('course.json FIELD_TITLE '):
                codes = ['FIELD_TITLE']
            else:
                codes = sorted({issue['code'] for issue in json.loads(str(exc))})
            assert rejection in codes, (name, codes)
            print(name, *codes)
        else:
            assert rejection is None, name
            assert result['entry_review']['teaching'] == 'not_performed'
            print(name, 'structure only; read the text')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as directory:
        run(Path(directory))
