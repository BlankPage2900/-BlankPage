@echo off
cd /d "%~dp0frontend"
if not exist "..\artifacts\node\package\bin\node.exe" goto standard
setlocal
set "PATH=%~dp0artifacts\node\package\bin;%PATH%"
set "npm_execpath=%~dp0artifacts\npm\package\bin\npm-cli.js"
node node_modules\vite\bin\vite.js build --mode pilot --outDir ../deploy/.wrangler/chat-assets --emptyOutDir && node ../deploy/local-d1.mjs --sqlite
goto done
:standard
call npm run dev:d1 -- --sqlite
:done
pause
