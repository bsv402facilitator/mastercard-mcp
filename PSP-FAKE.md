# Fake PSP - Payment Service Provider Sandbox

## 🎯 ¿Qué es el Fake PSP?

Un **Payment Service Provider (PSP) simulado** completamente funcional que emula el comportamiento de procesadores reales como Stripe, Adyen o Redsys, pero sin dinero real.

## ✨ Características

- ✅ **Autorización de pagos** con network tokens EMV
- ✅ **Captura de fondos** (settle)
- ✅ **Reembolsos** (full/partial)
- ✅ **Códigos de respuesta realistas** (00, 05, 51, 54, 91, etc.)
- ✅ **Validación Luhn** de tokens
- ✅ **Reglas de aprobación configurables**
- ✅ **Transacciones persistentes** (en memoria)
- ✅ **Compatible con DPAN + Cryptogram de Mastercard**

## 🏗 Arquitectura

```
Agent → MCP Tool
         ↓
    1. tokenize_card (Mastercard MDES)
         ↓
    2. psp_authorize (Fake PSP)
         ↓
    3. psp_capture (Fake PSP)
         ↓
    Payment completed ✓
```

## 🔧 Tools disponibles

### 1. `psp_authorize`

Autoriza un pago usando un network token.

**Input:**
```json
{
  "networkToken": "5123456789012345",
  "cryptogram": "AjF9a0kF991ASDFasdf...",
  "eci": "05",
  "tokenExpiryMonth": "12",
  "tokenExpiryYear": "25",
  "amount": 100.00,
  "currency": "USD",
  "orderId": "ORDER-12345"
}
```

**Output (Aprobado):**
```json
{
  "status": "AUTHORIZED",
  "pspReference": "PSP-1701234567890-ABCD123",
  "authorizationCode": "A12345",
  "issuerResponseCode": "00",
  "issuerResponseMessage": "Approved",
  "avsResult": "M",
  "cvvResult": "M",
  "timestamp": "2025-11-29T20:00:00.000Z",
  "amount": 100.00,
  "currency": "USD",
  "orderId": "ORDER-12345"
}
```

**Output (Declinado):**
```json
{
  "status": "DECLINED",
  "pspReference": "PSP-1701234567890-ABCD123",
  "issuerResponseCode": "51",
  "issuerResponseMessage": "Insufficient funds",
  "avsResult": "N",
  "cvvResult": "N",
  "timestamp": "2025-11-29T20:00:00.000Z",
  "amount": 5500.00,
  "currency": "USD",
  "orderId": "ORDER-12346"
}
```

### 2. `psp_capture`

Captura (settle) una autorización previa.

**Input:**
```json
{
  "pspReference": "PSP-1701234567890-ABCD123",
  "amount": 100.00,
  "currency": "USD"
}
```

**Output:**
```json
{
  "status": "CAPTURED",
  "pspReference": "PSP-1701234567890-ABCD123",
  "captureReference": "PSP-1701234567900-XYZ789",
  "amount": 100.00,
  "currency": "USD",
  "timestamp": "2025-11-29T20:01:00.000Z"
}
```

### 3. `psp_refund`

Reembolsa una transacción capturada.

**Input:**
```json
{
  "pspReference": "PSP-1701234567890-ABCD123",
  "amount": 50.00,
  "currency": "USD",
  "reason": "Customer request"
}
```

**Output:**
```json
{
  "status": "REFUNDED",
  "pspReference": "PSP-1701234567890-ABCD123",
  "refundReference": "PSP-1701234567910-REF456",
  "amount": 50.00,
  "currency": "USD",
  "timestamp": "2025-11-29T20:02:00.000Z"
}
```

### 4. `pay_service` ⭐

**Herramienta all-in-one** para agentes: tokeniza, autoriza y captura en una sola llamada.

**Input:**
```json
{
  "cardNumber": "5123456789012345",
  "expiryMonth": "12",
  "expiryYear": "25",
  "cvv": "123",
  "amount": 100.00,
  "currency": "USD",
  "orderId": "ORDER-12345",
  "description": "AI agent service payment"
}
```

**Output (Success):**
```json
{
  "success": true,
  "payment": {
    "status": "COMPLETED",
    "orderId": "ORDER-12345",
    "amount": 100.00,
    "currency": "USD",
    "description": "AI agent service payment",
    "pspReference": "PSP-1701234567890-ABCD123",
    "captureReference": "PSP-1701234567900-XYZ789",
    "authorizationCode": "A12345",
    "timestamp": "2025-11-29T20:01:00.000Z"
  },
  "tokenization": {
    "networkToken": "512345******2345",
    "tokenReference": "DWSPMC000000000123456789"
  }
}
```

**Output (Declined):**
```json
{
  "success": false,
  "payment": {
    "status": "DECLINED",
    "orderId": "ORDER-12346",
    "amount": 5500.00,
    "currency": "USD",
    "issuerResponseCode": "51",
    "issuerResponseMessage": "Insufficient funds",
    "pspReference": "PSP-1701234567891-FAIL12"
  }
}
```

### 5. `psp_get_transaction`

Consulta una transacción por `pspReference` o `orderId`.

**Input:**
```json
{
  "pspReference": "PSP-1701234567890-ABCD123"
}
```

**Output:**
```json
{
  "found": true,
  "transaction": {
    "pspReference": "PSP-1701234567890-ABCD123",
    "orderId": "ORDER-12345",
    "type": "AUTHORIZATION",
    "status": "AUTHORIZED",
    "amount": 100.00,
    "currency": "USD",
    "networkToken": "5123456789012345",
    "timestamp": "2025-11-29T20:00:00.000Z",
    "authorizationCode": "A12345",
    "issuerResponseCode": "00"
  }
}
```

## 📋 Reglas de aprobación/declinación

El PSP fake usa reglas basadas en el **último dígito del network token** y el **monto**:

| Condición | Código | Mensaje |
|-----------|--------|---------|
| Token expiry pasado | `54` | Expired card |
| Último dígito = 0 | `14` | Invalid card number |
| Último dígito = 1 | `05` | Do not honor |
| Último dígito = 2 | `91` | Issuer or switch inoperative |
| Amount > 10,000 | `61` | Exceeds withdrawal amount limit |
| Amount > 5,000 y token % 3 == 0 | `51` | Insufficient funds |
| Amount < 0.50 | `57` | Transaction not permitted |
| Todo OK | `00` | Approved |

### 🧪 Tarjetas de prueba

Para **forzar aprobación**:
```
PAN: 5123456789012345  (último dígito = 5) ✅
Expiry: 12/28
CVV: 123
Amount: < 5000
```

Para **forzar declinación por fondos**:
```
PAN: 5123456789012345
Amount: 5500  (> 5000 y 45 % 3 == 0) ❌
```

Para **forzar declinación por "Do not honor"**:
```
PAN: 5123456789012341  (último dígito = 1) ❌
```

## 🔐 Códigos de respuesta soportados

Basados en el estándar ISO 8583:

| Código | Significado |
|--------|-------------|
| `00` | Approved or completed successfully |
| `05` | Do not honor |
| `14` | Invalid card number |
| `51` | Insufficient funds |
| `54` | Expired card |
| `57` | Transaction not permitted to cardholder |
| `61` | Exceeds withdrawal amount limit |
| `91` | Issuer or switch inoperative |
| `96` | System error |

## 🚀 Ejemplo de flujo completo

### Opción 1: Manual (paso a paso)

```javascript
// Paso 1: Tokenizar
const token = await mcp.call('tokenize_card', {
  cardNumber: '5123456789012345',
  expiryMonth: '12',
  expiryYear: '25',
  cvv: '123'
});

// Paso 2: Autorizar
const auth = await mcp.call('psp_authorize', {
  networkToken: token.networkToken,
  cryptogram: token.cryptogram,
  eci: token.eci,
  tokenExpiryMonth: '12',
  tokenExpiryYear: '25',
  amount: 100,
  currency: 'USD',
  orderId: 'ORDER-001'
});

// Paso 3: Capturar
const capture = await mcp.call('psp_capture', {
  pspReference: auth.pspReference
});
```

### Opción 2: Automático (all-in-one) ⭐

```javascript
const payment = await mcp.call('pay_service', {
  cardNumber: '5123456789012345',
  expiryMonth: '12',
  expiryYear: '25',
  cvv: '123',
  amount: 100,
  currency: 'USD',
  orderId: 'ORDER-001',
  description: 'Service payment'
});
```

## 🧠 Uso con agentes

### Prompt ejemplo para agente:

```
You are a payment agent. When the user wants to pay for a service:

1. Ask for card details (number, expiry, CVV)
2. Ask for the amount and currency
3. Generate a unique order ID
4. Use the 'pay_service' tool to process the payment
5. Inform the user of the result

If the payment is declined, explain the reason and ask if they want to try another card.
```

### Ejemplo de conversación:

```
User: I want to pay for the premium service ($49.99)

Agent: I'll help you process that payment. Please provide your Mastercard details:
- Card number (16 digits)
- Expiry date (MM/YY)
- CVV (3 digits)

User: 5123456789012345, 12/28, 123

Agent: [Calls pay_service tool]

Agent: ✓ Payment successful!
- Order ID: ORD-20251129-001
- Amount: $49.99 USD
- Authorization code: A8F3B2
- PSP Reference: PSP-1701234567890-ABCD123

Your premium service is now active.
```

## 🎯 Casos de uso

### 1. Hackathons
Procesa pagos sin APIs externas ni onboarding.

### 2. POCs / MVPs
Demuestra flujos de pago completos.

### 3. Testing de agentes
Prueba agentes de IA que cobran servicios.

### 4. Integraciones MCP
Backend de pago para agents sin infraestructura real.

### 5. Demos de X402
Combina con el protocolo x402 para pagos HTTP-native.

## ⚠️ Limitaciones

- ❌ **No procesa dinero real**
- ❌ **Transacciones solo en memoria** (se pierden al reiniciar)
- ❌ **No tiene webhooks** ni notificaciones asíncronas
- ❌ **No valida cryptogram criptográficamente** (solo verifica presencia)

## 🔄 Diferencias con PSPs reales

| Característica | Fake PSP | Stripe/Adyen |
|----------------|----------|--------------|
| Procesa dinero real | ❌ | ✅ |
| Requiere onboarding | ❌ | ✅ |
| Requiere compliance | ❌ | ✅ |
| Valida cryptogram | ⚠️ Sintáctico | ✅ Criptográfico |
| Webhooks | ❌ | ✅ |
| 3DS | ❌ | ✅ |
| Disputas/Chargebacks | ❌ | ✅ |
| Reportes | ❌ | ✅ |

## 📚 Referencias

- [ISO 8583 Response Codes](https://en.wikipedia.org/wiki/ISO_8583)
- [EMVCo Tokenization Specification](https://www.emvco.com/emv-technologies/payment-tokenisation/)
- [Mastercard MDES Documentation](https://developer.mastercard.com/mdes-digital-enablement/documentation/)

---

**Generado con Claude Code** 🤖
