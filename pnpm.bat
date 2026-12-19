@echo off
TITLE Run Frontend

cls
echo Starting frontend development server...

:: 1. Check if the frontend folder exists
if not exist "frontend\" (
    echo Error: 'frontend' directory not found.
    echo Please run this script from the workspace root.
    pause
    exit /b 1
)

:: 2. Navigate to the frontend folder
cd /d "frontend"

:: 3. Set Edge as the default browser for this session
set BROWSER=msedge

:: 4. Run the dev server and open the browser
call pnpm run dev --open

:: Keep terminal open to see any errors if it crashes
pause