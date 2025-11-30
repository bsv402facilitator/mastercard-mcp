@echo off
REM Instalador del MCP en Claude Desktop (Windows)
REM Ejecuta el script PowerShell

echo ========================================
echo   Mastercard Payment MCP - Installer
echo ========================================
echo.

REM Verificar si PowerShell está disponible
where powershell >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: PowerShell no encontrado
    echo Este script requiere PowerShell para ejecutarse
    pause
    exit /b 1
)

REM Ejecutar script PowerShell
echo Ejecutando instalador...
echo.

powershell -ExecutionPolicy Bypass -File "%~dp0install-mcp.ps1"

if %errorlevel% neq 0 (
    echo.
    echo ERROR: La instalacion fallo
    pause
    exit /b 1
)

echo.
pause
