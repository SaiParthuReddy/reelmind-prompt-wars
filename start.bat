@echo off
title ReelMind - AI Recommendation Agent & Tech Mentor
echo Starting ReelMind Server...
powershell -ExecutionPolicy Bypass -File "%~dp0server.ps1"
pause
