@echo off
title AURUM - Connect TiDB
cd /d "%~dp0server"
node tools\connect.js
echo.
pause
