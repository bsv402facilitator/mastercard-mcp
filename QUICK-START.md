# Quick Start - 5 minutos ⚡

## 🚀 Inicio rápido

### 1. Instalar (30 segundos)

```bash
npm install
```

### 2. Configurar credenciales (2 minutos)

```bash
cp .env.example .env
```

Edita `.env`:
```env
MASTERCARD_CONSUMER_KEY=tu_consumer_key
MASTERCARD_KEYSTORE_PATH=./certs/signing.p12
MASTERCARD_KEYSTORE_PASSWORD=tu_password
MASTERCARD_API_BASE_URL=https://sandbox.api.mastercard.com
MDES_ENCRYPTION_CERT_PATH=./certs/encryption.pem
```

### 3. Build (30 segundos)

```bash
npm run build
```

### 4. Probar (1 minuto)

#### Opción A: Con Claude Desktop

Agregar a `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "mastercard-payment": {
      "command": "node",
      "args": ["D:/programacion/bsv/mastercard-mcp/dist/index.js"],
      "env": {
        "MASTERCARD_CONSUMER_KEY": "...",
        "MASTERCARD_KEYSTORE_PATH": "...",
        "MASTERCARD_KEYSTORE_PASSWORD": "...",
        "MASTERCARD_API_BASE_URL": "https://sandbox.api.mastercard.com",
        "MDES_ENCRYPTION_CERT_PATH": "..."
      }
    }
  }
}
```

Reinicia Claude Desktop.

#### Opción B: Standalone

```bash
node dist/index.js
```

---

## 💳 Primera prueba

En Claude Desktop:

```
User: Procesa un pago de $49.99 con esta tarjeta:
- Número: 5123456789012345
- Expiry: 12/28
- CVV: 123
- Order: TEST-001

Agent: [Usa pay_service tool]

Result: ✓ Pago completado - $49.99 USD (AUTH: A8F3B2)
```

---

## 📚 Documentación completa

- [README.md](./README.md) - Documentación principal
- [SETUP.md](./SETUP.md) - Guía de configuración detallada
- [PSP-FAKE.md](./PSP-FAKE.md) - Documentación del PSP fake
- [EXAMPLES.md](./EXAMPLES.md) - Ejemplos de uso
- [ARCHITECTURE.md](./ARCHITECTURE.md) - Arquitectura técnica

---

## 🎯 Tools principales

### `pay_service` - Todo en uno ⭐

Tokeniza + Autoriza + Captura en una llamada.

```json
{
  "cardNumber": "5123456789012345",
  "expiryMonth": "12",
  "expiryYear": "28",
  "cvv": "123",
  "amount": 49.99,
  "currency": "USD",
  "orderId": "ORD-001"
}
```

### `tokenize_card` - Solo tokenización

Para flujos donde solo necesitas el token.

### `psp_authorize` - Autorización manual

Para control granular del flujo de pago.

---

## 🧪 Tarjetas de prueba

**Aprobación:**
```
5123456789012345
12/28
123
```

**Declinación (fondos):**
```
5123456789012345
12/28
123
Amount: 5500
```

**Declinación (do not honor):**
```
5123456789012341
12/28
123
```

---

## ⚠️ Troubleshooting rápido

### Error: "Missing required environment variables"

→ Verifica `.env` con todas las variables

### Error: "Keystore file not found"

→ Usa paths absolutos en `.env`

### Error: "Mastercard API error: 401"

→ Verifica Consumer Key y keystore password

### Pago declinado

→ Usa tarjeta de prueba: `5123456789012345`

---

## 🎓 Próximos pasos

1. ✅ Quick start completado
2. 📖 Lee [EXAMPLES.md](./EXAMPLES.md) para casos de uso
3. 🔧 Configura [SETUP.md](./SETUP.md) para producción
4. 🏗 Revisa [ARCHITECTURE.md](./ARCHITECTURE.md) para entender el diseño

---

**Listo para procesar pagos con agentes de IA!** 🎉
