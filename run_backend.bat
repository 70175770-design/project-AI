@echo off
title AutoStock - Backend Server
echo ====================================================
echo Starting AutoStock Backend Server (FastAPI)
echo http://localhost:8000
echo API Docs: http://localhost:8000/docs
echo ====================================================
cd /d "%~dp0backend"
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
pause
