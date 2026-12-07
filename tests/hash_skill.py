"""Hash portable source with normalized text line endings and stable relative paths."""
import hashlib
from pathlib import Path

def digest(root):
    total = hashlib.sha256()
    for path in sorted(root.rglob('*')):
        if not path.is_file() or '__pycache__' in path.parts or path.suffix == '.pyc':
            continue
        data = path.read_bytes()
        if path.suffix in {'.md','.json','.js','.css','.html','.py','.sh','.cmd','.yaml','.yml'}:
            data = data.replace(b'\r\n',b'\n')
        total.update(path.relative_to(root).as_posix().encode() + b'\0' + hashlib.sha256(data).digest())
    return total.hexdigest()

if __name__ == '__main__':
    print(digest(Path(__file__).resolve().parents[1]/'teach-pro'))
