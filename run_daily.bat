@echo off
REM Windows Task Scheduler এই ফাইলটা চালাবে
cd /d "%~dp0"
if not exist logs mkdir logs
set PYTHONIOENCODING=utf-8
".venv\Scripts\python.exe" agent.py auto >> logs\agent.log 2>&1
