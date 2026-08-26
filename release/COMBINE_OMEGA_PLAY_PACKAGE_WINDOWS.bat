@echo off
setlocal
cd /d "%~dp0"
set OUTPUT=OMEGA-PROTOCOL-Web-Play-v1.0.0.zip

echo.
echo  Rebuilding %OUTPUT% from five downloaded parts...
copy /b OMEGA-PROTOCOL-Web-Play-v1.0.0.zip.part001+OMEGA-PROTOCOL-Web-Play-v1.0.0.zip.part002+OMEGA-PROTOCOL-Web-Play-v1.0.0.zip.part003+OMEGA-PROTOCOL-Web-Play-v1.0.0.zip.part004+OMEGA-PROTOCOL-Web-Play-v1.0.0.zip.part005 "%OUTPUT%" >nul
if errorlevel 1 (
  echo Failed. Make sure all five part files are in this same folder.
  pause
  exit /b 1
)

echo Done: %OUTPUT%
echo Now right-click the ZIP and choose Extract All. Then run START_WINDOWS.bat inside the extracted folder.
pause
endlocal
