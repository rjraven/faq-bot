@echo off
title Install
cd /d "%~dp0"
echo Installing the app's packages (first time takes 1-2 minutes)...
call npm install --no-audit --no-fund
pause
