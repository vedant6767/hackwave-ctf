@echo off
echo Starting HackWave CTF Platform...
echo.
echo [1/2] Starting backend on http://localhost:3001
start "CTF Backend" cmd /k "cd ctf-backend && node server.js"
timeout /t 1 /nobreak >nul
echo [2/2] Starting frontend on http://localhost:5173
start "CTF Frontend" cmd /k "cd ctf-frontend && npm run dev"
echo.
echo Both servers starting. Open http://localhost:5173 in your browser.
