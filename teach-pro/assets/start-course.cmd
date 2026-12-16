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
