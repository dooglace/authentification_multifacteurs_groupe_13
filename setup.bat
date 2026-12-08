@echo off
rem Installation de nFactors pour un equipier qui vient de cloner le depot (une seule fois)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\setup.ps1"
echo.
pause
