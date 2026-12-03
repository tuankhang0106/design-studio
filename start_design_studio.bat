@echo off
title DESIGN STUDIO - Bang Size, Bang Mau & Tao Poster
cd /d "%~dp0"

set PY_EXE=python
if exist "venv\Scripts\python.exe" (
  set PY_EXE=venv\Scripts\python.exe
) else if exist "C:\PHANMEM\FLOW\venv\Scripts\python.exe" (
  set PY_EXE=C:\PHANMEM\FLOW\venv\Scripts\python.exe
)

echo [1/2] Khoi dong API Tach Nen AI U2-Net (127.0.0.1:8200)...
start "Design Studio AI API" cmd /k ""%PY_EXE%" server.py"

echo [2/2] Khoi dong Giao Dien DESIGN STUDIO (http://localhost:5175)...
start "Design Studio Web" cmd /k "npm run dev"
