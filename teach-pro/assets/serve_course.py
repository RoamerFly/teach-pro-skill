"""Serve this course on loopback and persist learner answers for the local tutor.

Run ``python3 serve_course.py`` (or a platform launcher); credential storage uses existing dependencies only.
This is a single-user development helper, not a production web server.
"""

from __future__ import annotations

import argparse
import json
import mimetypes
import os
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import NamedTemporaryFile
from threading import Lock
from urllib.parse import unquote, urlsplit
import re
import webbrowser

try:
    import tutor_chat
except ImportError:
    tutor_chat = None


ROOT = Path(__file__).resolve().parent
SUBMISSIONS = ROOT / "learner-submissions"
WRITE_LOCK = Lock()
PAGE_RE = re.compile(r"[a-z0-9][a-z0-9-]{0,79}\Z")
FIELD_RE = re.compile(r"[a-z0-9][a-z0-9-]{0,99}\Z")
MAX_BYTES = 64 * 1024
STREAMS = {".mp4": "video/mp4", ".webm": "video/webm", ".wav": "audio/wav",
           ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".m4a": "audio/mp4"}
MEDIA = set(STREAMS) | {".vtt", ".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif"}


def allowed_page(page: str) -> bool:
    return bool(PAGE_RE.fullmatch(page)) and any(
        (ROOT / folder / f"{page}.html").is_file()
        for folder in ("lessons", "practice")
    )


def allowed_static(raw_path: str) -> Path | None:
    path = unquote(urlsplit(raw_path).path)
    if path == "/":
        path = "/index.html"
    parts = Path(path.lstrip("/")).parts
    if not parts or any(part in (".", "..") or part.startswith(".") for part in parts):
        return None
    if len(parts) == 1 and parts[0] in ("index.html", "settings.html"):
        pass
    elif len(parts) == 2 and parts[0] in ("lessons", "practice", "reference") and parts[1].endswith(".html"):
        pass
    elif len(parts) >= 2 and parts[0] == "assets" and Path(parts[-1]).suffix.lower() in (".css", ".js", ".png", ".jpg", ".jpeg", ".webp", ".svg", ".woff2"):
        pass
    elif len(parts) == 2 and parts[0] == "media" and Path(parts[-1]).suffix.lower() in MEDIA:
        if (ROOT / "media" / parts[-1]).resolve() != ROOT / "media" / parts[-1]:
            return None
        pass
    else:
        return None
    target = (ROOT.joinpath(*parts)).resolve()
    if not target.is_relative_to(ROOT) or not target.is_file():
        return None
    return target


def read_record(page):
    file = SUBMISSIONS / f"{page}.json"
    if SUBMISSIONS.is_symlink() or file.is_symlink():
        raise OSError("submission path is a symlink")
    record = json.loads(file.read_text(encoding="utf-8")) if file.exists() else {"saved_at": None, "fields": {}}
    if not isinstance(record, dict) or not isinstance(record.get('fields'), dict):
        raise ValueError("invalid saved record")
    for key in ('versions', 'evidence'):
        if not isinstance(record.setdefault(key, {}), dict):
            raise ValueError("invalid saved metadata")
    record.update(course=ROOT.name, page=page, sync_version=2)
    return record


def write_record(path, record):
    tmp = None
    try:
        with NamedTemporaryFile("w", encoding="utf-8", dir=path.parent, prefix=".pending-", delete=False) as stream:
            tmp = Path(stream.name)
            json.dump(record, stream, ensure_ascii=False, indent=2)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(tmp, path)
    finally:
        if tmp:
            tmp.unlink(missing_ok=True)


def validate_patch(incoming):
    if 'sync_version' not in incoming:
        return
    fields = incoming['fields']
    if incoming['sync_version'] != 2 or not fields:
        raise ValueError("unsupported submission format")
    versions, evidence = incoming['versions'], incoming['evidence']
    if not all(isinstance(obj, dict) and obj.keys() == fields.keys() for obj in (versions, evidence)):
        raise ValueError("inconsistent field set")
    for k, meta in evidence.items():
        if type(versions[k]) is not int or versions[k] < 0:
            raise ValueError("invalid field version")
        if (not isinstance(meta, dict) or set(meta) != {'question', 'prompt', 'finished', 'reviewed'}
                or not isinstance(meta['prompt'], str) or len(meta['prompt']) > 180
                or not isinstance(meta['question'], str) or not re.fullmatch(r'[a-z0-9-]{1,40}', meta['question'])
                or type(meta['finished']) is not bool or type(meta['reviewed']) is not bool
                or (meta['finished'] and not fields[k].strip())):
            raise ValueError("invalid answer metadata")


def save_changes(page, incoming):
    # The compare, merge and replace form one operation for all tabs of this service.
    with WRITE_LOCK:
        record = read_record(page)
        SUBMISSIONS.mkdir(exist_ok=True)
        fields, versions, evidence = (record[k] for k in ('fields', 'versions', 'evidence'))
        stamp = datetime.now(timezone.utc).isoformat()
        conflicts, superseded, accepted = {}, {}, {}
        patch = incoming.get('sync_version') == 2
        for key, value in incoming['fields'].items():
            version = versions.get(key, 0)
            meta = incoming['evidence'][key] if patch else None
            previous = evidence.get(key)
            if fields.get(key) == value and (not patch or previous == meta):
                accepted[key] = version
                continue
            if (patch and incoming['versions'][key] != version) or (not patch and previous):
                conflicts[key] = {'answer': value, 'evidence': meta}
                continue
            if previous and meta and previous.get('question') != meta['question']:
                superseded[key] = {'answer': fields.get(key), 'evidence': previous}
            fields[key] = value
            if meta:
                evidence[key] = meta
            versions[key] = accepted[key] = version + 1
        if conflicts or superseded:
            history = SUBMISSIONS / 'history'
            if history.is_symlink() or not history.resolve().is_relative_to(SUBMISSIONS):
                raise OSError("unsafe history path")
            history.mkdir(exist_ok=True)
            archive = history / f"{page}-{os.urandom(10).hex()}.json"
            write_record(archive, dict(page=page, saved_at=stamp, conflicts=conflicts, superseded=superseded))
        if accepted:
            record['saved_at'] = stamp
            write_record(SUBMISSIONS / f"{page}.json", record)
        return dict(ok=not conflicts, saved_at=record['saved_at'], versions=accepted, conflicts=list(conflicts),
                    backup=archive.name if conflicts else None)


class CourseHandler(BaseHTTPRequestHandler):
    server_version = "TeachLocal/1.0"

    def _json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def _same_origin(self) -> bool:
        expected = f"http://127.0.0.1:{self.server.server_port}"
        return self.headers.get("Host") == f"127.0.0.1:{self.server.server_port}" and self.headers.get("Origin", expected) == expected

    def do_GET(self) -> None:
        if not self._same_origin():
            self._json(403, {"error": "wrong origin"})
            return
        path = urlsplit(self.path).path
        if tutor_chat and tutor_chat.handle(self, ROOT, path, 'GET'):
            return
        if path == "/api/health":
            self._json(200, {"ok": True, "course": ROOT.name})
            return
        if path.startswith("/api/submissions/"):
            page = path.rsplit("/", 1)[-1]
            if not allowed_page(page):
                self._json(404, {"error": "unknown page"})
                return
            try:
                payload = read_record(page)
            except (OSError, ValueError):
                self._json(500, {"error": "saved record unavailable"})
                return
            self._json(200, payload)
            return
        target = allowed_static(self.path)
        if target is None:
            self.send_error(404)
            return
        try:
            with target.open("rb") as stream:
                self._send_file(target, stream)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            return  # A player can abandon an in-flight request when seeking.
        except OSError:
            self.send_error(500)

    def _send_file(self, target, stream):
        size = os.fstat(stream.fileno()).st_size
        suffix = target.suffix.lower()
        content_type = STREAMS.get(suffix) or ("text/vtt" if suffix == ".vtt" else mimetypes.guess_type(target.name)[0] or "application/octet-stream")
        if content_type.startswith("text/") or suffix == ".js":
            content_type += "; charset=utf-8"
        start, end = 0, size - 1
        ranged = suffix in STREAMS and self.headers.get("Range")
        if ranged:
            match = re.fullmatch(r"bytes=([0-9]{0,20})-([0-9]{0,20})", ranged)
            if match and match[1]:
                start = int(match[1])
                if match[2]:
                    end = min(end, int(match[2]))
            elif match and match[2]:
                start = max(0, size - int(match[2]))
            else:
                start = size
            if start > end:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
        self.send_response(206 if ranged else 200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(end - start + 1))
        if suffix in STREAMS:
            self.send_header("Accept-Ranges", "bytes")
        if ranged:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        stream.seek(start)
        remaining = end - start + 1
        while remaining:
            chunk = stream.read(min(remaining, 128 * 1024))
            if not chunk:
                break
            self.wfile.write(chunk)
            remaining -= len(chunk)

    def do_POST(self) -> None:
        if not self._same_origin():
            self._json(403, {"error": "wrong origin"})
            return
        path = urlsplit(self.path).path
        if tutor_chat and tutor_chat.handle(self, ROOT, path, 'POST'):
            return
        if not path.startswith("/api/submissions/"):
            self._json(404, {"error": "unknown endpoint"})
            return
        page = path.rsplit("/", 1)[-1]
        if not allowed_page(page):
            self._json(404, {"error": "unknown page"})
            return
        if self.headers.get("Content-Type", "").split(";", 1)[0].strip().lower() != "application/json":
            self._json(415, {"error": "JSON required"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 1 <= length <= MAX_BYTES:
                raise ValueError("invalid length")
            incoming = json.loads(self.rfile.read(length))
            fields = incoming["fields"]
            if not isinstance(fields, dict) or len(fields) > 64 or not all(
                isinstance(key, str) and FIELD_RE.fullmatch(key) and isinstance(value, str) and len(value) <= 30000
                for key, value in fields.items()
            ):
                raise ValueError("invalid fields")
            validate_patch(incoming)
        except (ValueError, TypeError, KeyError, UnicodeError):
            self._json(400, {"error": "invalid submission"})
            return
        try:
            result = save_changes(page, incoming)
        except (OSError, ValueError, TypeError, AttributeError):
            self._json(500, {"error": "local save failed"})
            return
        self._json(200 if result["ok"] else 409, result)

    def do_OPTIONS(self) -> None:
        self.send_error(403)


def main() -> None:
    parser = argparse.ArgumentParser(description="Open the course with automatic local answer sync")
    parser.add_argument("--port", type=int, default=0, help="loopback port; 0 chooses a free port")
    parser.add_argument("--no-browser", action="store_true", help="do not open the browser automatically")
    parser.add_argument("--install-keyring", action="store_true", help=argparse.SUPPRESS)
    parser.add_argument("--session-only", action="store_true", help="compatibility option; startup uses existing dependencies only")
    args = parser.parse_args()
    if args.install_keyring:
        parser.error("Automatic installation has been retired. Use a prepared environment or session credentials.")
    if tutor_chat:
        tutor_chat.config_status(ROOT)  # Restore local credentials before any lesson request.
    with ThreadingHTTPServer(("127.0.0.1", args.port), CourseHandler) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"Course ready: {url}", flush=True)
        print("Answers sync to learner-submissions/. Press Ctrl+C to stop.", flush=True)
        if not args.no_browser:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("Course stopped.")


if __name__ == "__main__":
    main()
