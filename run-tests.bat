@echo off
title Run tests
cd /d "%~dp0"
echo === Type check ===
call npm run typecheck
echo.
echo === Unit and API tests ===
call npm test
echo.
echo === Eval in free mock mode ===
call npm run eval -- --mock
pause
