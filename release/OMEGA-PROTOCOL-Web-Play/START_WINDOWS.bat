@echo off
setlocal
cd /d "%~dp0"
set PORT=8787

echo.
echo  OMEGA PROTOCOL local play server
echo  Opening http://localhost:%PORT%
echo  Keep this window open while playing.
echo.

rem Prefer the standard Python command; some Windows py aliases only open the Store.
where python >nul 2>nul
if %errorlevel%==0 (
  start "" "http://localhost:%PORT%"
  python -m http.server %PORT%
  goto :end
)

where py >nul 2>nul
if %errorlevel%==0 (
  start "" "http://localhost:%PORT%"
  py -3 -m http.server %PORT%
  goto :end
)

echo Python was not found on this computer.
echo Install Python 3, then run this file again; or upload this folder to a static host.
pause

:end
endlocal
