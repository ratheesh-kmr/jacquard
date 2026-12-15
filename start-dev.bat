@echo off
where wt >nul 2>&1
if %ERRORLEVEL% EQU 0 (
  wt -d "%~dp0server" cmd /k "npm run api" ; split-pane -H -d "%~dp0server" cmd /k "npm run worker" ; split-pane -V -d "%~dp0client" cmd /k "npm run dev"
) else (
  start "Jacquard API" cmd /k "cd /d %~dp0server && npm run api"
  start "Jacquard Worker" cmd /k "cd /d %~dp0server && npm run worker"
  start "Jacquard Client" cmd /k "cd /d %~dp0client && npm run dev"
)
