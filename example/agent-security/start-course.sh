#!/bin/sh
case "$0" in */*) cd "${0%/*}" || exit 1 ;; esac
if [ -x .teach-runtime/bin/python ] &&
  .teach-runtime/bin/python -I -B -c 'import sys, ssl, http.server; sys.exit(0 if sys.version_info >= (3, 10) else 1)' >/dev/null 2>&1; then
  exec .teach-runtime/bin/python -X utf8 -B serve_course.py "$@"
fi
for candidate in python3 python; do
  if command -v "$candidate" >/dev/null 2>&1 &&
    "$candidate" -I -B -c 'import sys, ssl, http.server; sys.exit(0 if sys.version_info >= (3, 10) else 1)' >/dev/null 2>&1; then
    exec "$candidate" -X utf8 -B serve_course.py "$@"
  fi
done
printf '%s\n' 'Open index.html for offline reading. Install Python 3.10+ for local sync and AI.' >&2
exit 1
