# 按目标系统生成课程启动入口

建课时先确认学习者的目标桌面系统和 CPU 架构。优先使用用户指定的目标，未指定时按生成机检测。Windows 用 cmd，macOS 用 command，Linux 用 sh。只在课程根目录生成所选入口，与 serve_course.py 同级。标准构建工具会提取下列对应代码块，生成后核对报告中的 launcher 和 runtime。使用自定义目录或宿主时，AI 据实际情况调整课程里的入口，再移位试启动。

入口始终相对自身定位。便携解释器优先，旧虚拟环境通过探测后复用，最后尝试系统 Python。保留参数透传、回环地址及离线阅读提示。Windows 文本使用 CRLF，两个 Unix 系统使用 LF 并保留执行权限。复制课程前停止服务并排除 .teach-runtime。不要在入口写入任何设备路径、密钥或个人配置。

## start-course.cmd

```bat
@echo off
setlocal
cd /d "%~dp0" || exit /b 1
rem Use the course-local interpreter without re-entering a copied virtual environment.
if exist ".teach-portable\python.exe" (
  ".teach-portable\python.exe" -X utf8 -B -c "import ssl, http.server, keyring, win32ctypes" >nul 2>nul
  if not errorlevel 1 (
    ".teach-portable\python.exe" -X utf8 -B -c "from serve_course import main; main()" %*
    goto :done
  )
)
if exist ".teach-runtime\Scripts\python.exe" (
  ".teach-runtime\Scripts\python.exe" -I -B -c "import sys, ssl, http.server; sys.exit(0 if sys.version_info >= (3, 10) else 1)" >nul 2>nul
  if not errorlevel 1 (
    ".teach-runtime\Scripts\python.exe" -X utf8 -B serve_course.py %*
    goto :done
  )
  echo Skipping an unusable .teach-runtime copied from another computer.
)
python -I -B -c "import sys, ssl, http.server; sys.exit(0 if sys.version_info >= (3, 10) else 1)" >nul 2>nul
if not errorlevel 1 (
  python -X utf8 -B serve_course.py %*
  goto :done
)
py -3 -I -B -c "import sys, ssl, http.server; sys.exit(0 if sys.version_info >= (3, 10) else 1)" >nul 2>nul
if not errorlevel 1 (
  py -3 -X utf8 -B serve_course.py %*
  goto :done
)
echo Local sync and AI need .teach-portable or Python 3.10+. Open index.html for offline reading.
if "%~1"=="" if exist "index.html" start "" "%~dp0index.html"
exit /b 1
:done
if errorlevel 1 (
  echo The course service stopped with an error. Review the message above.
  if "%~1"=="" pause
  exit /b 1
)
exit /b 0
```

## start-course.command

```sh
#!/bin/sh
case "$0" in */*) cd "${0%/*}" || exit 1 ;; esac
portable=.teach-portable/bin/python3.13
if [ -x "$portable" ] &&
  "$portable" -I -B -c 'import ssl, http.server, keyring' >/dev/null 2>&1; then
  if [ -z "${SSL_CERT_FILE:-}" ]; then
    SSL_CERT_FILE="$PWD/.teach-portable/lib/python3.13/site-packages/certifi/cacert.pem"
    export SSL_CERT_FILE
  fi
  exec "$portable" -I -X utf8 -B -c 'import sys; sys.path.insert(0, "."); from serve_course import main; main()' "$@"
fi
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
```

## start-course.sh

```sh
#!/bin/sh
case "$0" in */*) cd "${0%/*}" || exit 1 ;; esac
portable=.teach-portable/bin/python3.13
if [ -x "$portable" ] &&
  "$portable" -I -B -c 'import ssl, http.server, keyring' >/dev/null 2>&1; then
  if [ -z "${SSL_CERT_FILE:-}" ]; then
    SSL_CERT_FILE="$PWD/.teach-portable/lib/python3.13/site-packages/certifi/cacert.pem"
    export SSL_CERT_FILE
  fi
  exec "$portable" -I -X utf8 -B -c 'import sys; sys.path.insert(0, "."); from serve_course import main; main()' "$@"
fi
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
```
