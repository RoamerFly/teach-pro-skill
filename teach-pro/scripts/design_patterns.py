"""Inspect the lightweight pattern index without loading the referenced material."""
import argparse
import json
from pathlib import Path
import re

LIBRARY = Path(__file__).resolve().parents[1] / "template-library"


def catalog(root=LIBRARY):
    entries = json.loads((root / "manifest.json").read_text(encoding="utf-8"))["patterns"]
    by_id = {}
    headings = {}
    for entry in entries:
        key = entry["id"]
        if not re.fullmatch(r"[a-z][a-z0-9-]*", key) or key in by_id:
            raise ValueError(f"Invalid or duplicate pattern: {key}")
        for field in ("entry", "example", *(field for field in ("preview", "curated") if field in entry)):
            relative = Path(entry[field])
            path = (root / relative).resolve()
            allowed = [root.resolve()]
            if field in ("example", "preview") and root == LIBRARY:
                allowed.append((LIBRARY.parent / "references/examples").resolve())
            if relative.is_absolute() or not any(path.is_relative_to(base) for base in allowed) or not path.is_file():
                raise ValueError(f"Invalid {field} for {key}")
            if field == "entry" and "section" in entry:
                if path not in headings:
                    headings[path] = re.findall(r"^## ([a-z][a-z0-9-]*)$", path.read_text(encoding="utf-8"), re.M)
                if entry["section"] != key or headings[path].count(key) != 1:
                    raise ValueError(f"Missing or ambiguous guide section: {key}")
        by_id[key] = entry
    for entry in entries:
        if set(entry["combine"]) - by_id.keys():
            raise ValueError(f"Unknown companion for {entry['id']}")
    visited = set()
    def visit(key, path):
        if key in path or key not in by_id:
            raise ValueError(f"Invalid dependency: {key} in {path}")
        if key not in visited:
            for dependency in by_id[key].get("dependencies", []):
                visit(dependency, path + [key])
            visited.add(key)
    for key in by_id:
        visit(key, [])
    return by_id


def lookup(tags):
    wanted = {tag.casefold() for tag in tags}
    scored = [(len(wanted.intersection([entry["id"], *entry["tags"], *entry.get("affordances", []), entry.get("composition", "")])), key, entry) for key, entry in catalog().items()
              if entry.get("status", "ready") == "ready"]
    return [entry for score, _, entry in sorted(scored, key=lambda row: (-row[0], row[1]))
            if score or not wanted]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tags", nargs="*")
    args = parser.parse_args()
    matches = lookup(args.tags)
    for entry in matches:
        target = entry["entry"] + ("#" + entry["section"] if "section" in entry else "")
        print(entry["id"], target, entry.get("composition", ""), entry.get("curated", entry.get("preview", "")), " + ".join(entry["combine"]))
    if not matches:
        print("Invent: template-library/extension/author.md")
