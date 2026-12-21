@echo off
python -X utf8 "%~dp0figma-export\export.py"
if errorlevel 1 echo Export failed. See message above.
if "%~1"=="" pause
