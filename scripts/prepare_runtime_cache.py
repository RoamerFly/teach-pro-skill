"""Optional repository utility: populate a pinned cache, without extracting or running it."""
import argparse
import hashlib
from http.client import IncompleteRead
from pathlib import Path
import sys
import tempfile
import time
from urllib.error import HTTPError
from urllib.request import urlopen

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'teach-pro/scripts'))
from portable_course import TARGETS, cached_bytes, default_cache, host_target, runtime_sources


def prepare_archive(cache, url, digest):
    path = cache / url.rsplit('/', 1)[1]
    if path.exists() or path.is_symlink():
        cached_bytes(cache, url, digest)
        return
    if not url.startswith('https://'):
        raise ValueError('HTTPS required')
    for attempt in range(3):
        try:
            with urlopen(url, timeout=90) as response:
                data = response.read()
            break
        except (OSError, IncompleteRead) as exc:
            if isinstance(exc, HTTPError) and exc.code not in (408, 429, 500, 502, 503, 504):
                raise
            if attempt == 2:
                raise OSError(f'Could not download {path.name}: {exc}') from exc
            time.sleep(2 ** attempt)
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f'SHA-256 mismatch: {path.name}')
    cache.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=cache) as tmp:
        verified = Path(tmp) / path.name
        verified.write_bytes(data)
        verified.replace(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, default=default_cache())
    parser.add_argument('--runtime', choices=TARGETS, default=host_target())
    args = parser.parse_args()
    try:
        for url, digest in runtime_sources(args.runtime):
            prepare_archive(args.cache, url, digest)
            print('Verified', url.rsplit('/', 1)[1])
    except (OSError, ValueError) as exc:
        parser.exit(1, str(exc) + '\n')


if __name__ == '__main__':
    main()
