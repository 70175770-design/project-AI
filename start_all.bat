@echo off
title AutoStock - Launcher
echo ====================================================
echo Launching AutoStock System (Backend + Frontend)
echo ====================================================
start "AutoStock Backend" "%~dp0run_backend.bat"
timeout /t 3 /nobreak >nul
start "AutoStock Frontend" "%~dp0run_frontend.bat"
echo.
echo Both servers started!
echo Frontend: http://localhost:5173
echo Backend:  http://localhost:8000
echo Docs:     http://localhost:8000/docs
echo ====================================================
pause
