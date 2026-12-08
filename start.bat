@echo off
rem Demarre l'API Laravel (port 8000) et le frontend React (port 5173)
cd /d "%~dp0"
call npm run dev
pause
