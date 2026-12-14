@echo off
title Set up database
cd /d "%~dp0"
if not exist .env (
  copy .env.example .env >nul
  echo I created .env from .env.example. Fill it in, save it, then run this again.
  notepad .env
  pause
  exit /b
)
call npm run db:setup
pause
