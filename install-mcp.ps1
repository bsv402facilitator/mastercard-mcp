# Script de instalación del MCP en Claude Desktop
# PowerShell script para Windows

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Mastercard Payment MCP - Installer  " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Detectar ruta de configuración de Claude Desktop
$claudeConfigPath = "$env:APPDATA\Claude\claude_desktop_config.json"

Write-Host "1. Verificando instalación de Claude Desktop..." -ForegroundColor Yellow

if (-not (Test-Path $claudeConfigPath)) {
    Write-Host "   Archivo de configuracion no encontrado" -ForegroundColor Red
    Write-Host "   Creando nuevo archivo de configuracion..." -ForegroundColor Yellow

    # Crear directorio si no existe
    $claudeDir = Split-Path -Parent $claudeConfigPath
    if (-not (Test-Path $claudeDir)) {
        New-Item -ItemType Directory -Path $claudeDir -Force | Out-Null
    }

    # Crear archivo vacío
    '{}' | Out-File -FilePath $claudeConfigPath -Encoding UTF8
    Write-Host "   Archivo de configuracion creado" -ForegroundColor Green
} else {
    Write-Host "   Claude Desktop encontrado" -ForegroundColor Green
}

Write-Host ""

# Obtener ruta absoluta del proyecto
$projectPath = (Get-Location).Path
$distPath = Join-Path $projectPath "dist\index.js"
$certsPath = Join-Path $projectPath "certs"

Write-Host "2. Verificando archivos del proyecto..." -ForegroundColor Yellow

# Verificar que existe dist/index.js
if (-not (Test-Path $distPath)) {
    Write-Host "   No se encuentra dist/index.js" -ForegroundColor Red
    Write-Host "   Ejecuta primero: npm run build" -ForegroundColor Yellow
    exit 1
}
Write-Host "   MCP Server compilado encontrado" -ForegroundColor Green

# Verificar certificados
$signingKey = Join-Path $certsPath "mastercard-signing-key.p12"
$encryptionCert = Join-Path $certsPath "mdes-encryption-cert.pem"

if (-not (Test-Path $signingKey)) {
    Write-Host "   No se encuentra mastercard-signing-key.p12" -ForegroundColor Red
    Write-Host "   Descarga el certificado del portal de Mastercard" -ForegroundColor Yellow
    exit 1
}
Write-Host "   Signing Key encontrado" -ForegroundColor Green

if (-not (Test-Path $encryptionCert)) {
    Write-Host "   No se encuentra mdes-encryption-cert.pem" -ForegroundColor Red
    Write-Host "   Descarga el certificado del portal de Mastercard" -ForegroundColor Yellow
    exit 1
}
Write-Host "   Encryption Certificate encontrado" -ForegroundColor Green

Write-Host ""

# Leer .env para obtener credenciales
Write-Host "3. Leyendo credenciales de .env..." -ForegroundColor Yellow

$envPath = Join-Path $projectPath ".env"
if (-not (Test-Path $envPath)) {
    Write-Host "   No se encuentra archivo .env" -ForegroundColor Red
    Write-Host "   Copia .env.example a .env y configuralo" -ForegroundColor Yellow
    exit 1
}

$envContent = Get-Content $envPath
$consumerKey = ($envContent | Select-String "MASTERCARD_CONSUMER_KEY=(.+)").Matches.Groups[1].Value
$keystorePassword = ($envContent | Select-String "MASTERCARD_KEYSTORE_PASSWORD=(.+)").Matches.Groups[1].Value

if ([string]::IsNullOrWhiteSpace($consumerKey)) {
    Write-Host "   MASTERCARD_CONSUMER_KEY no encontrado en .env" -ForegroundColor Red
    exit 1
}

if ([string]::IsNullOrWhiteSpace($keystorePassword)) {
    Write-Host "   MASTERCARD_KEYSTORE_PASSWORD no encontrado en .env" -ForegroundColor Red
    exit 1
}

Write-Host "   Credenciales encontradas" -ForegroundColor Green
Write-Host ""

# Leer configuración actual de Claude
Write-Host "4. Actualizando configuración de Claude Desktop..." -ForegroundColor Yellow

$config = Get-Content $claudeConfigPath -Raw | ConvertFrom-Json

# Crear estructura mcpServers si no existe
if (-not $config.mcpServers) {
    $config | Add-Member -MemberType NoteProperty -Name "mcpServers" -Value @{} -Force
}

# Crear configuración del MCP
$mcpConfig = @{
    command = "node"
    args = @($distPath)
    env = @{
        MASTERCARD_CONSUMER_KEY = $consumerKey
        MASTERCARD_KEYSTORE_PATH = $signingKey
        MASTERCARD_KEYSTORE_PASSWORD = $keystorePassword
        MASTERCARD_API_BASE_URL = "https://sandbox.api.mastercard.com"
        MDES_ENCRYPTION_CERT_PATH = $encryptionCert
    }
}

# Agregar o actualizar configuración
$config.mcpServers | Add-Member -MemberType NoteProperty -Name "mastercard-payment" -Value $mcpConfig -Force

# Guardar configuración
$config | ConvertTo-Json -Depth 10 | Set-Content $claudeConfigPath -Encoding UTF8

Write-Host "   Configuracion actualizada" -ForegroundColor Green
Write-Host ""

# Mostrar resumen
Write-Host "========================================" -ForegroundColor Green
Write-Host "  INSTALACION COMPLETADA" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Configuración:" -ForegroundColor Cyan
Write-Host "   • MCP Name: mastercard-payment" -ForegroundColor White
Write-Host "   • Config File: $claudeConfigPath" -ForegroundColor White
Write-Host "   • MCP Path: $distPath" -ForegroundColor White
Write-Host ""
Write-Host "🎯 Próximos pasos:" -ForegroundColor Cyan
Write-Host "   1. Reinicia Claude Desktop completamente" -ForegroundColor White
Write-Host "   2. Abre una nueva conversación" -ForegroundColor White
Write-Host "   3. El MCP debería cargarse automáticamente" -ForegroundColor White
Write-Host ""
Write-Host "🧪 Prueba con:" -ForegroundColor Cyan
Write-Host '   "Quiero hacer un pago de $49.99 USD"' -ForegroundColor White
Write-Host ""
Write-Host "📚 Documentación completa en:" -ForegroundColor Cyan
Write-Host "   • AGENT-PROMPT.md - Prompt para el agente" -ForegroundColor White
Write-Host "   • TEST-CARDS.md - Tarjetas de prueba" -ForegroundColor White
Write-Host "   • EXAMPLES.md - Ejemplos de uso" -ForegroundColor White
Write-Host ""

# Preguntar si desea abrir Claude Desktop
$openClaude = Read-Host "¿Deseas abrir Claude Desktop ahora? (S/N)"
if ($openClaude -eq "S" -or $openClaude -eq "s") {
    Write-Host ""
    Write-Host "Intentando abrir Claude Desktop..." -ForegroundColor Yellow

    # Intentar encontrar y abrir Claude Desktop
    $claudePaths = @(
        "$env:LOCALAPPDATA\Programs\Claude\Claude.exe",
        "$env:APPDATA\Claude\Claude.exe",
        "C:\Program Files\Claude\Claude.exe"
    )

    $claudeExe = $claudePaths | Where-Object { Test-Path $_ } | Select-Object -First 1

    if ($claudeExe) {
        Start-Process $claudeExe
        Write-Host "Claude Desktop abierto" -ForegroundColor Green
        Write-Host ""
        Write-Host "IMPORTANTE: Cierra y vuelve a abrir Claude Desktop" -ForegroundColor Yellow
        Write-Host "para que cargue la nueva configuracion del MCP" -ForegroundColor Yellow
    } else {
        Write-Host "No se pudo encontrar Claude Desktop" -ForegroundColor Yellow
        Write-Host "Abrelo manualmente desde el menu de inicio" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Instalacion finalizada con exito!  " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
