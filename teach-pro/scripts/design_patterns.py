"""Inspect the lightweight pattern index without loading the referenced material."""
import argparse
import json
from pathlib import Path
import re

LIBRARY = Path(__file__).resolve().parents[1] / "template-library"


def catalog(root=LIBRARY):
    entries = json.loads((root / "manifest.json").read_text(encoding="utf-8"))["patterns"]
    by_id = {}
    for entry in entries:
        key = entry["id"]
        if not re.fullmatch(r"[a-z][a-z0-9-]*", key) or key in by_id:
            raise ValueError(f"Invalid or duplicate pattern: {key}")
        for field in ("entry", "example"):
            relative = Path(entry[field])
            path = (root / relative).resolve()
            allowed = [root.resolve()]
            if field == "example" and root == LIBRARY:
                allowed.append((LIBRARY.parent / "references/examples").resolve())
            if relative.is_absolute() or not any(path.is_relative_to(base) for base in allowed) or not path.is_file():
                raise ValueError(f"Invalid {field} for {key}")
        by_id[key] = entry
    for entry in entries:
        if set(entry["combine"]) - by_id.keys():
            raise ValueError(f"Unknown companion for {entry['id']}")
    return by_id


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tags", nargs="*")
    args = parser.parse_args()
    for entry in catalog().values():
        if not args.tags or set(args.tags).intersection(entry["tags"]):
            print(entry["id"], entry["entry"])
