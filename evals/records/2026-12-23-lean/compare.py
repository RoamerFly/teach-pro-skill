"""Compare two teach-pro/ skill zip files. Count text, not tokens or time."""
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
from zipfile import ZipFile

READING = ("SKILL.md", "DAILY-LESSON-FORMAT.md", "AUTHORING.md",
           "KNOWLEDGE-PLANNING-SPEC.md", "TEACHING-QUALITY-GATES.md")
CUES = r"不得|禁止|严禁|不应|不要|不能|不允许|不可以|不准|避免|务必|必须|不可|切勿|绝不|不将|不把|不建议|不得以"


def measure(path):
    with ZipFile(path) as archive:
        assert not archive.testzip()
        members = [i for i in archive.infolist() if not i.is_dir()]
        assert all(i.filename.startswith('teach-pro/') for i in members)
        files = {i.filename[10:]: archive.read(i) for i in members}
        assert len(files) == len(members)
    md = {k: v.decode("utf-8-sig") for k, v in files.items() if k.endswith(".md")}
    guides = {k: t for k, t in md.items() if "/" not in k}
    result = dict(
        sha256=sha256(path.read_bytes()).hexdigest(),
        zip_bytes=path.stat().st_size, file_count=len(files),
        unpacked_bytes=sum(map(len, files.values())), md_count=len(md),
        md_chars=sum(map(len, md.values())), guide_count=len(guides),
        guide_chars=sum(map(len, guides.values())),
        entry_chars=len(md["SKILL.md"]),
        five_guides_chars=sum(len(md[k]) for k in READING),
        guide_cues=sum(len(re.findall(CUES, text)) for text in guides.values()),
        indexed_patterns=len(json.loads(files["template-library/manifest.json"])["patterns"]),
    )
    return result, files


if __name__ == "__main__":
    before, a = measure(Path(sys.argv[1]))
    after, b = measure(Path(sys.argv[2]))
    keys = sorted(set(a) | set(b))
    stable = [k for k in keys if k.startswith(("assets/", "templates/", "schemas/"))]
    changed = [k for k in keys if k.startswith("scripts/") and a.get(k) != b.get(k)]
    print(json.dumps(dict(before=before, after=after, changed_scripts=changed,
                          runtime_files=len(stable),
                          runtime_diff=[k for k in stable if a.get(k) != b.get(k)]),
                     indent=2, ensure_ascii=False))
