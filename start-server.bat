@echo off
REM Start a simple HTTP server for local testing.
REM Option A: Python (if installed)
python -m http.server 8000

REM Option B: Node (if you have http-server installed)
REM npx http-server -p 8000

pause
