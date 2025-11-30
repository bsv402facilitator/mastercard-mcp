# 🚀 Instalación del MCP en Claude Desktop

## ⚡ Instalación Automática (Recomendado)

He creado scripts de instalación automática para diferentes sistemas operativos.

### Windows

**Opción 1: Doble clic (más fácil)**

1. Abre el explorador de archivos
2. Ve a la carpeta del proyecto: `D:\programacion\bsv\mastercard-mcp`
3. Haz **doble clic** en: `install-mcp.bat`
4. Sigue las instrucciones en pantalla

**Opción 2: PowerShell**

```powershell
# Desde la carpeta del proyecto
.\install-mcp.ps1
```

**Opción 3: CMD**

```cmd
install-mcp.bat
```

---

### Linux / macOS

```bash
# Desde la carpeta del proyecto
chmod +x install-mcp.sh
./install-mcp.sh
```

---

## 🔍 ¿Qué hace el script de instalación?

El script automáticamente:

1. ✅ Verifica que Claude Desktop esté instalado
2. ✅ Verifica que el MCP esté compilado (`dist/index.js`)
3. ✅ Verifica que los certificados existan
4. ✅ Lee las credenciales de `.env`
5. ✅ Actualiza `claude_desktop_config.json`
6. ✅ Configura todas las variables de entorno
7. ✅ Muestra un resumen de la configuración

---

## 📋 Pre-requisitos

Antes de ejecutar el instalador, asegúrate de tener:

- [x] Claude Desktop instalado
- [x] Node.js instalado
- [x] Proyecto compilado (`npm run build`)
- [x] Certificados en `certs/`
  - `mastercard-signing-key.p12`
  - `mdes-encryption-cert.pem`
- [x] Archivo `.env` configurado

---

## 🛠 Instalación Manual

Si prefieres instalar manualmente:

### 1. Ubicar archivo de configuración

**Windows:**
```
%APPDATA%\Claude\claude_desktop_config.json
```

**macOS:**
```
~/Library/Application Support/Claude/claude_desktop_config.json
```

**Linux:**
```
~/.config/Claude/claude_desktop_config.json
```

### 2. Editar el archivo

Abre `claude_desktop_config.json` y agrega:

```json
{
  "mcpServers": {
    "mastercard-payment": {
      "command": "node",
      "args": ["D:/programacion/bsv/mastercard-mcp/dist/index.js"],
      "env": {
        "MASTERCARD_CONSUMER_KEY": "tu_consumer_key_aqui",
        "MASTERCARD_KEYSTORE_PATH": "D:/programacion/bsv/mastercard-mcp/certs/mastercard-signing-key.p12",
        "MASTERCARD_KEYSTORE_PASSWORD": "tu_password_aqui",
        "MASTERCARD_API_BASE_URL": "https://sandbox.api.mastercard.com",
        "MDES_ENCRYPTION_CERT_PATH": "D:/programacion/bsv/mastercard-mcp/certs/mdes-encryption-cert.pem"
      }
    }
  }
}
```

**⚠️ IMPORTANTE:**
- Usa **paths absolutos** (no relativos)
- En Windows, usa `/` o `\\` en las rutas
- Reemplaza los valores de ejemplo con tus credenciales reales

### 3. Obtener credenciales

Desde tu archivo `.env`:

```bash
# Windows (PowerShell)
Get-Content .env

# Linux/Mac
cat .env
```

Copia los valores de:
- `MASTERCARD_CONSUMER_KEY`
- `MASTERCARD_KEYSTORE_PASSWORD`

---

## ✅ Verificar instalación

### 1. Reiniciar Claude Desktop

**IMPORTANTE:** Debes cerrar **completamente** Claude Desktop y volver a abrirlo.

En Windows:
1. Cierra todas las ventanas de Claude
2. Abre el Administrador de tareas (`Ctrl+Shift+Esc`)
3. Busca "Claude" y finaliza el proceso si está ejecutándose
4. Abre Claude Desktop de nuevo

### 2. Verificar que el MCP se cargó

En Claude Desktop, deberías ver:
- Un indicador de que hay MCPs cargados
- O puedes preguntar: "¿Qué tools MCP tienes disponibles?"

### 3. Probar el MCP

Escribe en Claude Desktop:

```
Quiero hacer un pago de $49.99 USD
```

El agente debería pedirte los datos de la tarjeta.

---

## 🐛 Troubleshooting

### Error: "MCP no se carga"

**Solución:**

1. Verifica que el archivo de configuración existe:
   ```powershell
   # Windows
   Test-Path "$env:APPDATA\Claude\claude_desktop_config.json"
   ```

2. Verifica que el JSON es válido:
   - Usa un validador JSON online
   - O abre el archivo y busca errores de sintaxis

3. Verifica los paths:
   ```powershell
   # Verifica que dist/index.js existe
   Test-Path "D:\programacion\bsv\mastercard-mcp\dist\index.js"

   # Verifica certificados
   Test-Path "D:\programacion\bsv\mastercard-mcp\certs\mastercard-signing-key.p12"
   Test-Path "D:\programacion\bsv\mastercard-mcp\certs\mdes-encryption-cert.pem"
   ```

4. Reinicia Claude Desktop completamente

---

### Error: "Variables de entorno no encontradas"

**Causa:** Las variables en `env` no se están cargando.

**Solución:**
1. Verifica que las variables estén en `claude_desktop_config.json`
2. Usa paths absolutos
3. Verifica que no haya espacios extra en los valores

---

### Error: "Certificados no encontrados"

**Causa:** Paths incorrectos a los certificados.

**Solución:**
```powershell
# Obtener path absoluto correcto
(Get-Item ".\certs\mastercard-signing-key.p12").FullName
(Get-Item ".\certs\mdes-encryption-cert.pem").FullName
```

Usa esos paths en la configuración.

---

### El agente no responde a comandos de pago

**Causa:** El MCP está cargado pero el agente no sabe usarlo.

**Solución:**
1. Copia el prompt de `AGENT-PROMPT.md`
2. Pégalo al inicio de la conversación
3. Prueba de nuevo

---

## 🔄 Desinstalar el MCP

### Automático

Elimina la sección del MCP en `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    // Elimina todo el bloque "mastercard-payment"
  }
}
```

### Script de desinstalación

```powershell
# Windows PowerShell
$configPath = "$env:APPDATA\Claude\claude_desktop_config.json"
$config = Get-Content $configPath | ConvertFrom-Json
$config.mcpServers.PSObject.Properties.Remove('mastercard-payment')
$config | ConvertTo-Json -Depth 10 | Set-Content $configPath
Write-Host "MCP desinstalado. Reinicia Claude Desktop."
```

---

## 📊 Configuración avanzada

### Cambiar nombre del MCP

En `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "mi-sistema-de-pagos": {  // ← Cambia este nombre
      ...
    }
  }
}
```

### Agregar logs

```json
{
  "mcpServers": {
    "mastercard-payment": {
      "command": "node",
      "args": ["D:/programacion/bsv/mastercard-mcp/dist/index.js"],
      "env": {
        ...
        "DEBUG": "true",           // ← Habilita debug
        "LOG_LEVEL": "verbose"     // ← Nivel de logs
      }
    }
  }
}
```

### Múltiples ambientes

```json
{
  "mcpServers": {
    "mastercard-sandbox": {
      "command": "node",
      "args": ["D:/programacion/bsv/mastercard-mcp/dist/index.js"],
      "env": {
        ...
        "MASTERCARD_API_BASE_URL": "https://sandbox.api.mastercard.com"
      }
    },
    "mastercard-production": {
      "command": "node",
      "args": ["D:/programacion/bsv/mastercard-mcp/dist/index.js"],
      "env": {
        ...
        "MASTERCARD_API_BASE_URL": "https://api.mastercard.com"
      }
    }
  }
}
```

---

## ✅ Checklist de instalación

- [ ] Claude Desktop instalado
- [ ] Proyecto compilado (`npm run build`)
- [ ] Certificados descargados y en `certs/`
- [ ] Archivo `.env` configurado
- [ ] Script de instalación ejecutado
- [ ] `claude_desktop_config.json` actualizado
- [ ] Claude Desktop reiniciado
- [ ] MCP cargado correctamente
- [ ] Prueba exitosa con pago de test

---

## 🎯 Próximos pasos

Una vez instalado:

1. 📖 Lee **AGENT-PROMPT.md** - Prompt para el agente
2. 💳 Revisa **TEST-CARDS.md** - Tarjetas de prueba
3. 📚 Consulta **EXAMPLES.md** - Ejemplos de uso
4. 🧪 Ejecuta tests locales:
   ```bash
   node test-psp.js
   node test-end-to-end.js
   ```

---

## 📞 Soporte

Si tienes problemas:

1. Verifica los logs de Claude Desktop
2. Ejecuta el verificador: `node verify-certs.js`
3. Revisa **TROUBLESHOOTING** arriba
4. Consulta la documentación completa

---

**¡Listo para procesar pagos con tu agente de IA!** 🎉
