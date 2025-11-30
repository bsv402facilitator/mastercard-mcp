# 🚀 Próximos Pasos - Setup Completo

## ✅ Ya tienes configurado:

- [x] Proyecto MCP completo creado
- [x] Consumer Key configurado en `.env`
- [x] Password del keystore configurado
- [x] Directorio `certs/` creado

---

## 📥 Lo que necesitas hacer AHORA:

### Paso 1: Descargar Signing Key (.p12)

1. Ve a [Mastercard Developer Portal](https://developer.mastercard.com)
2. Entra a tu proyecto MDES
3. Sección **"API Signing Key (OAuth Key)"**
4. Fila `defaultsandboxsigningkey` → clic en **⋮** (3 puntos) → **Download**
5. Guarda el archivo descargado como:
   ```
   D:\programacion\bsv\mastercard-mcp\certs\mastercard-signing-key.p12
   ```

---

### Paso 2: Descargar Encryption Certificate (.pem)

1. En el mismo proyecto MDES
2. Busca la sección **"Encryption Keys"** o **"Certificates"**
3. Haz clic en **"Download Certificate"** o **"Download Public Key"**
4. Formato: **PEM**
5. Guarda el archivo como:
   ```
   D:\programacion\bsv\mastercard-mcp\certs\mdes-encryption-cert.pem
   ```

**Nota:** Si no encuentras "Encryption Keys":
- Busca en "Product Configuration" → "MDES" → "Encryption"
- O descarga el "Public Key" de la sección de Keys

---

### Paso 3: Verificar archivos

```bash
# Abre terminal en: D:\programacion\bsv\mastercard-mcp

# Verifica que los archivos existen:
dir certs

# Deberías ver:
# mastercard-signing-key.p12
# mdes-encryption-cert.pem
# README.md
```

---

### Paso 4: Instalar dependencias

```bash
npm install
```

Esto instalará:
- `@modelcontextprotocol/sdk` - MCP SDK
- `mastercard-client-encryption` - Encryption
- `oauth-1.0a` - OAuth signing
- `zod` - Validation
- TypeScript y types

---

### Paso 5: Build del proyecto

```bash
npm run build
```

Si todo está bien, verás:
```
✓ Compiled successfully
```

Y se creará el directorio `dist/` con el código compilado.

---

### Paso 6: Probar que funciona

```bash
node dist/index.js
```

**Resultado esperado:**
```
✓ Mastercard MCP Server initialized successfully
✓ Fake PSP initialized successfully
Mastercard Tokenization MCP Server running on stdio
```

Si ves estos mensajes, ¡todo está configurado correctamente! 🎉

---

### Paso 7: Configurar en Claude Desktop

#### Windows:
Edita: `%APPDATA%\Claude\claude_desktop_config.json`

#### Mac:
Edita: `~/Library/Application Support/Claude/claude_desktop_config.json`

#### Linux:
Edita: `~/.config/Claude/claude_desktop_config.json`

**Agrega:**

```json
{
  "mcpServers": {
    "mastercard-payment": {
      "command": "node",
      "args": ["D:/programacion/bsv/mastercard-mcp/dist/index.js"],
      "env": {
        "MASTERCARD_CONSUMER_KEY": "t2twETj4JxhVZ0M6KASY3SpT8S_GUsVRXF4NWeQn6bc1ea44!ec462b52ed9a4379adcd12a6bb9834770000000000000000",
        "MASTERCARD_KEYSTORE_PATH": "D:/programacion/bsv/mastercard-mcp/certs/mastercard-signing-key.p12",
        "MASTERCARD_KEYSTORE_PASSWORD": "Mi6iRVtkXPxW6IwZ2i11",
        "MASTERCARD_API_BASE_URL": "https://sandbox.api.mastercard.com",
        "MDES_ENCRYPTION_CERT_PATH": "D:/programacion/bsv/mastercard-mcp/certs/mdes-encryption-cert.pem"
      }
    }
  }
}
```

**⚠️ IMPORTANTE:** Usa **paths absolutos** en la configuración de Claude Desktop.

---

### Paso 8: Reiniciar Claude Desktop

1. Cierra Claude Desktop completamente
2. Abre de nuevo
3. El MCP server debería aparecer disponible

---

### Paso 9: Probar con el agente

En Claude Desktop, escribe:

```
Valida esta tarjeta Mastercard: 5123456789012345
```

El agente debería usar el tool `validate_card` y responderte con:

```json
{
  "valid": true,
  "cardNumber": "************2345",
  "cardType": "Mastercard",
  "checks": {
    "luhn": "passed",
    "format": "valid",
    "issuer": "Mastercard"
  }
}
```

---

### Paso 10: Probar pago completo

```
Procesa un pago de $49.99 con esta tarjeta:
- Número: 5123456789012345
- Expiry: 12/28
- CVV: 123
- Order ID: TEST-001
```

El agente debería usar `pay_service` y completar el pago.

---

## 🐛 Si algo falla

### Error: "Keystore file not found"

```bash
# Verifica que el archivo existe:
dir certs\mastercard-signing-key.p12

# Si no existe, descárgalo del portal
```

### Error: "Encryption certificate not found"

```bash
# Verifica que el archivo existe:
dir certs\mdes-encryption-cert.pem

# Si no existe, descárgalo del portal
```

### Error: "Mastercard API error: 401"

- Verifica Consumer Key en `.env`
- Verifica password del keystore
- Asegúrate que el `.p12` descargado corresponde a ese Consumer Key

### MCP no aparece en Claude Desktop

- Verifica que usaste **paths absolutos** en el config
- Verifica que el build se hizo correctamente (`npm run build`)
- Reinicia Claude Desktop completamente

---

## 📚 Documentación útil

- **[CREDENTIALS-GUIDE.md](./CREDENTIALS-GUIDE.md)** - Guía detallada de credenciales
- **[QUICK-START.md](./QUICK-START.md)** - Guía de inicio rápido
- **[EXAMPLES.md](./EXAMPLES.md)** - Ejemplos de uso
- **[PSP-FAKE.md](./PSP-FAKE.md)** - Documentación del PSP fake

---

## ✅ Checklist completo

### Setup básico
- [ ] Signing Key (.p12) descargado
- [ ] Encryption Cert (.pem) descargado
- [ ] Archivos en `certs/`
- [ ] `npm install` ejecutado
- [ ] `npm run build` exitoso

### Testing local
- [ ] `node dist/index.js` arranca sin errores
- [ ] Ve los mensajes de éxito (✓)

### Claude Desktop
- [ ] `claude_desktop_config.json` editado
- [ ] Paths absolutos configurados
- [ ] Claude Desktop reiniciado
- [ ] MCP server visible en Claude

### Primera prueba
- [ ] Tool `validate_card` funciona
- [ ] Tool `pay_service` funciona
- [ ] Pago de prueba completado

---

## 🎉 ¡Cuando todo funcione!

Tendrás un agente de IA capaz de:

- ✅ Tokenizar tarjetas Mastercard (real MDES)
- ✅ Autorizar pagos
- ✅ Capturar fondos
- ✅ Procesar reembolsos
- ✅ Consultar transacciones

**Todo en un solo comando:** `pay_service`

---

## 🔮 Próximos pasos avanzados

Una vez funcionando:

1. 📖 Lee [EXAMPLES.md](./EXAMPLES.md) para casos de uso
2. 🏗 Revisa [ARCHITECTURE.md](./ARCHITECTURE.md) para entender el diseño
3. 🧪 Prueba diferentes escenarios de pago
4. 🚀 Considera integrar un PSP real (Stripe/Adyen)

---

**¡Estás a 2 descargas de tener todo funcionando!** 🚀

**Descargar:**
1. `mastercard-signing-key.p12`
2. `mdes-encryption-cert.pem`

**Luego:**
```bash
npm install
npm run build
```

**¡Y listo!** ✨
