@echo off
title Toledo Bike Repair chatbot - KEEP THIS WINDOW OPEN
cd /d "%~dp0"
if not exist .env (
  copy .env.example .env >nul
  echo I created .env. Type any password after ADMIN_PASSWORD= for the staff page, save, and close Notepad.
  echo Everything else can stay empty: free mock AI and a temporary database.
  notepad .env
)
echo Starting the chatbot. Keep this window open; close it to stop.
echo Chat:  http://localhost:3000        Staff page:  http://localhost:3000/admin
start "" cmd /c "timeout /t 8 >nul & start http://localhost:3000"
call npm run dev
pause
