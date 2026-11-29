"""Verify a pinned, semantically annotated comparison of teaching-rule prose.

Semantic labels are recorded judgments, not a cross-language text-diff score.
This script re-extracts the source blocks and checks anchors, weights and totals.
"""
from __future__ import annotations

import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re
import subprocess


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_RECORD = ROOT / 'evals/records/2026-11-29-upstream-content-comparison.json'
OMIT = {'README.md', 'CHANGELOG.md', 'VERSION.md'}
CATEGORIES = ('added', 'rewritten', 'retained')


def normalize(text: str) -> str:
    """Remove Markdown decoration/link destinations/whitespace; keep prose."""
    text = re.sub(r'!\[([^]]*)\]\([^)]*\)', r'\1', text)
    text = re.sub(r'\[([^]]*)\]\([^)]*\)', r'\1', text)
    text = re.sub(r'^\s*(?:[-+*]|\d+[.)])\s+', '', text)
    text = re.sub(r'^\s*\[[ xX]\]\s*', '', text)
    text = re.sub(r'[`*_>]|\|', '', text)
    return re.sub(r'\s+', '', text)


def extract(text: str, path: str, prefix: str) -> list[dict]:
    rows = text.splitlines()
    front = False
    fence = None
    section = ''
    buffer = []
    start = 0
    units = []

    def flush(end: int) -> None:
        nonlocal buffer
        if not buffer:
            return
        raw = ' '.join(buffer).strip()
        buffer = []
        if re.fullmatch(r'(?:[-*]\s*)?\[[^]]+\]\([^)]*\)', raw):
            return
        clean = normalize(raw)
        if clean:
            units.append({
                'id': f'{prefix}{len(units) + 1:03d}', 'path': path,
                'start': start, 'end': end, 'section': section, 'text': raw,
                'normalized_characters': len(clean),
                'text_sha256': hashlib.sha256(raw.encode()).hexdigest(),
            })

    for i, line in enumerate(rows, 1):
        stripped = line.strip()
        if i == 1 and stripped == '---':
            front = True
            continue
        if front:
            if stripped == '---':
                front = False
            continue
        marker = re.match(r'^(`{3,}|~{3,})', stripped)
        if marker:
            flush(i - 1)
            if fence is None:
                fence = marker[1][0]
            elif marker[1][0] == fence:
                fence = None
            continue
        if fence:
            continue
        heading = re.match(r'^#{1,6}\s+(.+)$', stripped)
        if heading:
            flush(i - 1)
            section = heading[1]
            continue
        if not stripped or re.fullmatch(r'(?:-{3,}|\*{3,}|_{3,})', stripped):
            flush(i - 1)
            continue
        if re.fullmatch(r'\|?[\s:|-]+\|?', stripped):
            continue
        if stripped.startswith('|'):
            flush(i - 1)
            if i < len(rows) and re.fullmatch(r'\|?[\s:|-]+\|?', rows[i].strip()):
                continue
            start = i
            buffer = [stripped]
            flush(i)
            continue
        if re.match(r'^\s*(?:[-+*]|\d+[.)])\s+', line):
            flush(i - 1)
        if not buffer:
            start = i
        buffer.append(stripped)
    flush(len(rows))
    return units


def git(repo: Path, *args: str) -> bytes:
    return subprocess.check_output(['git', *args], cwd=repo)


def extract_snapshot(repo: Path, source: dict, prefix: str) -> list[dict]:
    ref, folder = source['commit'], source['directory']
    names = git(repo, 'ls-tree', '-r', '--name-only', '-z', ref, '--', folder)
    files = [p for p in names.decode().split('\0') if p and
             Path(p).parent.as_posix() == folder and p.endswith('.md') and
             Path(p).name not in OMIT]
    files.sort(key=lambda p: (Path(p).name != 'SKILL.md', p))
    units = []
    for number, path in enumerate(files, 1):
        text = git(repo, 'show', f'{ref}:{path}').decode('utf-8-sig')
        units.extend(extract(text, path, f'{prefix}{number:02d}-'))
    return units


def require(condition: bool, message: str) -> None:
    if not condition:
        raise ValueError(message)


def verify(upstream: Path, record_path: Path) -> dict:
    record = json.loads(record_path.read_text(encoding='utf-8'))
    actual = {
        'baseline': extract_snapshot(upstream, record['baseline'], 'B'),
        'project': extract_snapshot(ROOT, record['project'], 'P'),
    }
    indexed = {}
    for side in ('baseline', 'project'):
        indexed[side] = {u['id']: u for u in actual[side]}
        saved = record['units'][side]
        require(len({u['id'] for u in saved}) == len(saved), f'{side}: duplicate ids')
        require({u['id'] for u in saved} == set(indexed[side]), f'{side}: source coverage')
        for unit in saved:
            original = indexed[side][unit['id']]
            for key in ('path', 'start', 'end', 'normalized_characters', 'text_sha256'):
                require(unit[key] == original[key], f'{unit["id"]}: stale {key}')
            if side == 'project':
                category, refs = unit['category'], unit['baseline_units']
                require(category in CATEGORIES, f'{unit["id"]}: category')
                require(bool(refs) == (category != 'added'), f'{unit["id"]}: references')
                require(set(refs) <= set(indexed['baseline']), f'{unit["id"]}: source refs')
                require(unit['reason'] in record['rationales'], f'{unit["id"]}: missing rationale')

    totals = {c: {'blocks': 0, 'characters': 0} for c in CATEGORIES}
    for unit in record['units']['project']:
        total = totals[unit['category']]
        total['blocks'] += 1
        total['characters'] += unit['normalized_characters']
    denominator = sum(t['characters'] for t in totals.values())
    for total in totals.values():
        total['percentage'] = round(100 * total['characters'] / denominator, 4)
    require(totals == record['summary']['categories'], 'category totals differ')
    require(denominator == record['summary']['denominator_characters'], 'denominator differs')
    require(len(actual['project']) == record['summary']['project_blocks'], 'block count differs')
    require(len(actual['baseline']) == record['summary']['baseline_blocks'], 'baseline count differs')
    require(len({d['path'] for d in record['documents']}) == len(record['documents']),
            'duplicate document summaries')
    require({d['path'] for d in record['documents']} == {u['path'] for u in actual['project']},
            'document summary coverage')
    for document in record['documents']:
        rows = [u for u in record['units']['project'] if u['path'] == document['path']]
        subtotal = sum(u['normalized_characters'] for u in rows)
        require(subtotal == document['characters'] and len(rows) == document['blocks'],
                f'{document["path"]}: document totals')
        for category in CATEGORIES:
            subset = [u for u in rows if u['category'] == category]
            characters = sum(u['normalized_characters'] for u in subset)
            expected = {'blocks': len(subset), 'characters': characters,
                        'percentage': round(100 * characters / subtotal, 4)}
            require(expected == document['categories'][category],
                    f'{document["path"]}: {category} totals')

    # Source-code volume is a separate metric, never part of the prose percentages.
    def runtime_files(repo: Path, source: dict) -> list[str]:
        folder = source['directory'] + '/assets'
        names = git(repo, 'ls-tree', '-r', '--name-only', '-z', source['commit'], '--', folder)
        return [p for p in names.decode().split('\0') if p and
                Path(p).parent.as_posix() == folder and Path(p).suffix in {'.py', '.js', '.css'}]
    runtime = runtime_files(ROOT, record['project'])
    lines = sum(len(git(ROOT, 'show', f'{record["project"]["commit"]}:{p}').decode().splitlines())
                for p in runtime)
    require(not runtime_files(upstream, record['baseline']), 'baseline runtime differs')
    require(len(runtime) == record['runtime']['files'] and lines == record['runtime']['physical_lines'],
            'runtime totals differ')
    duplicates = Counter(normalize(u['text']) for u in actual['project'])
    duplicate_characters = sum((count - 1) * len(text) for text, count in duplicates.items() if count > 1)
    require(duplicate_characters == record['summary']['exact_duplicate_extra_characters'],
            'duplicate total differs')
    return {'prose_characters': denominator, 'categories': totals,
            'runtime_files': len(runtime), 'runtime_physical_lines': lines,
            'verification': 'source anchors, hashes, coverage, references and arithmetic passed'}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--upstream', type=Path, required=True, help='Local mattpocock/skills Git checkout')
    parser.add_argument('--record', type=Path, default=DEFAULT_RECORD)
    args = parser.parse_args()
    print(json.dumps(verify(args.upstream, args.record), ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
