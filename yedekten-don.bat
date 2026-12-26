@echo off
chcp 65001 >nul
title Kamelya Blok - Yedekten don
cd /d "%~dp0"
node tools\yedek-don.mjs
pause
