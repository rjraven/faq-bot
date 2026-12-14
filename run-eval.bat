@echo off
title Eval with the real AI
cd /d "%~dp0"
echo Runs the 30 eval questions through the real AI with prompt v1 and v2.
echo Uses OPENROUTER_API_KEY from .env (cost: well under $0.01).
echo.
call npm run eval
echo.
echo Results saved in eval\RESULTS.md
pause
