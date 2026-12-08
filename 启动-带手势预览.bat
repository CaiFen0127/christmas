@echo off
chcp 65001>nul
cd /d "%~dp0"
set "URLFILE=%~dp0last-url.txt"
if exist "%URLFILE%" del /q "%URLFILE%" >nul 2>nul
set "TARGET="
set "LOCALURL=http://127.0.0.1:8788/%%E5%%9C%%A3%%E8%%AF%%9E%%E6%%A0%%91.html"

where node >nul 2>nul
if not errorlevel 1 goto usenode
where python >nul 2>nul
if not errorlevel 1 goto usepython
where py >nul 2>nul
if not errorlevel 1 goto usepy
goto noenv

:usenode
start "" /min node "%~dp0serve.js"
goto waitfile

:usepython
start "" /min python -m http.server 8788 --bind 127.0.0.1 --directory "%CD%"
set "TARGET=%LOCALURL%"
goto wait3

:usepy
start "" /min py -3 -m http.server 8788 --bind 127.0.0.1 --directory "%CD%"
set "TARGET=%LOCALURL%"
goto wait3

:noenv
echo.
echo [!] 这台机器上没找到 Node.js 或 Python。
echo     现在直接用本地文件方式打开页面：鼠标 / 键盘全都能玩，
echo     只有摄像头手势需要 Node 或 Python 起一个本地服务。
echo.
start "" "%~dp0圣诞树.html"
timeout /t 6 >nul
exit /b 1

:waitfile
timeout /t 3 >nul
if exist "%URLFILE%" set /p TARGET=<"%URLFILE%"
if not defined TARGET set "TARGET=%LOCALURL%"
goto open

:wait3
timeout /t 3 >nul

:open
start "" "%TARGET%"
echo.
echo 已打开：%TARGET%
echo 关掉那个最小的黑窗口就停服务；这个窗口可以直接关。
timeout /t 6 >nul
exit /b 0
