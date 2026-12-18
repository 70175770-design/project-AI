@echo off
title AutoStock - Frontend Web App
echo ====================================================
echo Starting AutoStock Frontend (React + Vite)
echo http://localhost:5173
echo ====================================================
set PATH=C:\Program Files\nodejs;%PATH%
cd /d "%~dp0frontend"
npm run dev
pause
