# Guía de Setup - Mastercard Tokenization MCP

## 📋 Paso a paso completo

### 1️⃣ Obtener credenciales de Mastercard

#### a) Crear cuenta en Mastercard Developer Portal

1. Ve a https://developer.mastercard.com
2. Haz clic en **Sign Up**
3. Completa el formulario de registro
4. Verifica tu email

#### b) Crear un proyecto MDES

1. Una vez logueado, ve a **Dashboard**
2. Clic en **Create New Project**
3. Selecciona **MDES Digital Enablement Service**
4. Nombre del proyecto: `MCP-Tokenization` (o el que prefieras)
5. Selecciona **Sandbox** environment

#### c) Generar credenciales

1. Dentro de tu proyecto, ve a **Keys & Credentials**
2. Haz clic en **Create Credentials**
3. Descarga los siguientes archivos:
   - **Consumer Key** (aparecerá en pantalla - cópialo)
   - **Signing Key** (archivo `.p12`) - descarga y guarda
   - **Keystore Password** (aparecerá una sola vez - guárdalo)

4. Ve a **Encryption Keys**
5. Descarga el **Public Encryption Certificate** (archivo `.pem`)

### 2️⃣ Configurar el proyecto

#### a) Clonar e instalar

```bash
cd mastercard-mcp
npm install
```

#### b) Crear directorio de certificados

```bash
mkdir certs
```

#### c) Mover tus archivos descargados

```bash
# Windows
copy C:\Downloads\your-signing-key.p12 certs\
copy C:\Downloads\mdes-encryption-cert.pem certs\

# Linux/Mac
cp ~/Downloads/your-signing-key.p12 certs/
cp ~/Downloads/mdes-encryption-cert.pem certs/
```

#### d) Crear archivo `.env`

```bash
cp .env.example .env
```

Edita `.env` con tus credenciales:

```env
MASTERCARD_CONSUMER_KEY=abc123xyz456-tu-consumer-key-aqui
MASTERCARD_KEYSTORE_PATH=./certs/your-signing-key.p12
MASTERCARD_KEYSTORE_PASSWORD=tu-password-del-keystore
MASTERCARD_API_BASE_URL=https://sandbox.api.mastercard.com
MDES_ENCRYPTION_CERT_PATH=./certs/mdes-encryption-cert.pem
```

### 3️⃣ Build y verificar

```bash
npm run build
```

Si todo está bien, verás:

```
✓ Mastercard MCP Server initialized successfully
```

### 4️⃣ Configurar en Claude Desktop

Edita tu archivo de configuración de Claude:

**Windows:**
```
%APPDATA%\Claude\claude_desktop_config.json
```

**Mac:**
```
~/Library/Application Support/Claude/claude_desktop_config.json
```

**Linux:**
```
~/.config/Claude/claude_desktop_config.json
```

Agrega:

```json
{
  "mcpServers": {
    "mastercard-tokenization": {
      "command": "node",
      "args": ["D:/programacion/bsv/mastercard-mcp/dist/index.js"],
      "env": {
        "MASTERCARD_CONSUMER_KEY": "tu-consumer-key",
        "MASTERCARD_KEYSTORE_PATH": "D:/programacion/bsv/mastercard-mcp/certs/signing.p12",
        "MASTERCARD_KEYSTORE_PASSWORD": "tu-password",
        "MASTERCARD_API_BASE_URL": "https://sandbox.api.mastercard.com",
        "MDES_ENCRYPTION_CERT_PATH": "D:/programacion/bsv/mastercard-mcp/certs/encryption.pem"
      }
    }
  }
}
```

**⚠️ IMPORTANTE:** Usa paths absolutos, no relativos.

### 5️⃣ Reiniciar Claude Desktop

1. Cierra completamente Claude Desktop
2. Abre de nuevo
3. Deberías ver el server disponible

### 6️⃣ Probar el MCP

En Claude Desktop, prueba:

```
Can you validate this Mastercard: 5123456789012345?
```

Luego:

```
Tokenize this card:
- Number: 5123456789012345
- Expiry: 12/25
- CVV: 123
- Amount: 50.00 USD
```

## 🎯 Tarjetas de prueba Mastercard Sandbox

```
PAN: 5123456789012345
Expiry: 12/25
CVV: 123

PAN: 2221000000000009
Expiry: 12/26
CVV: 999
```

## ❌ Errores comunes

### "Missing required environment variables"

**Solución:** Verifica que `.env` existe y tiene todas las variables.

### "Keystore file not found"

**Solución:**
- Verifica que el archivo `.p12` está en `certs/`
- Usa path absoluto en `claude_desktop_config.json`

### "Mastercard API error: 401"

**Solución:**
- Verifica Consumer Key correcto
- Verifica password del keystore
- Asegúrate de estar usando sandbox URL

### "Invalid card number"

**Solución:** Usa las tarjetas de prueba oficiales de Mastercard sandbox.

## 🔐 Seguridad

**NUNCA** hagas lo siguiente:

❌ Commitear archivos `.p12` o `.pem` al repositorio
❌ Commitear archivo `.env`
❌ Compartir tu Consumer Key públicamente
❌ Usar credenciales de producción en desarrollo

**SIEMPRE** haz lo siguiente:

✅ Mantén `certs/` en `.gitignore`
✅ Usa `.env` para credenciales locales
✅ Usa secrets managers en producción
✅ Rota credenciales regularmente

## 📞 Soporte

Si tienes problemas:

1. Revisa los logs del MCP server
2. Verifica que todas las credenciales son correctas
3. Prueba las credenciales directamente en Mastercard Developer Portal
4. Consulta la [documentación oficial de MDES](https://developer.mastercard.com/mdes-digital-enablement/documentation/)

## ✅ Checklist final

- [ ] Cuenta creada en Mastercard Developer Portal
- [ ] Proyecto MDES creado en Sandbox
- [ ] Consumer Key obtenido
- [ ] Archivo .p12 descargado
- [ ] Password del keystore guardado
- [ ] Certificado de encriptación .pem descargado
- [ ] Archivos movidos a `certs/`
- [ ] `.env` configurado correctamente
- [ ] `npm install` ejecutado
- [ ] `npm run build` exitoso
- [ ] `claude_desktop_config.json` actualizado
- [ ] Claude Desktop reiniciado
- [ ] Prueba con tarjeta sandbox exitosa

---

¡Listo! Ahora tienes un MCP funcional para tokenizar tarjetas Mastercard. 🎉
