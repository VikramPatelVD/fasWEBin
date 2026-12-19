@echo off
setlocal

echo ==========================================
echo Starting Build and Publish Process...
echo ==========================================

:: 1. Frontend Build
echo [1/5] Building frontend...
cd frontend
call pnpm run build
if %errorlevel% neq 0 (
    echo [Error] Frontend build failed!
    exit /b %errorlevel%
)

:: 2. Clean and copy to wwwroot
echo [2/5] Copying frontend assets to backend...
if exist "..\backend\wwwroot\assets" rmdir /S /Q "..\backend\wwwroot\assets"
xcopy /E /I /Y dist "..\backend\wwwroot" >nul
cd ..\backend

:: 3. Backend Publish
echo [3/5] Publishing backend...
:: Delete the folder entirely before running the command
if exist "..\publish" rmdir /S /Q "..\publish"

:: Run dotnet publish with the DeleteExistingFiles flag as an extra safeguard
dotnet publish -c Release -o "..\publish" /p:DeleteExistingFiles=true
if %errorlevel% neq 0 (
    echo [Error] Backend publish failed!
    exit /b %errorlevel%
)
cd ..

:: 4. Copy config and Git Push
echo [4/5] Committing to GitHub...
copy /Y web.config "publish\" >nul

git add publish/
git commit -m "0616"
git push
if %errorlevel% neq 0 (
    echo [Error] Git push failed! Check your connection or repository status.
    exit /b %errorlevel%
)

:: 5. Cleanup
echo [5/5] Cleaning up local workspace...
if exist "publish" rmdir /S /Q "publish"
if exist "backend\bin" rmdir /S /Q "backend\bin"
if exist "backend\obj" rmdir /S /Q "backend\obj"
if exist "frontend\dist" rmdir /S /Q "frontend\dist"
if exist "backend\wwwroot\assets" rmdir /S /Q "backend\wwwroot\assets"

echo ==========================================
echo Build, publish, and cleanup completed successfully!
echo ==========================================

:: Launch the website
start https://fasweb.in