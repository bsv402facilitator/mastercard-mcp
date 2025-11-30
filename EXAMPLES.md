# Ejemplos de Uso - Mastercard Payment MCP

## 🎯 Escenarios de uso completos

### 1. Pago simple (Recomendado)

**Usa: `pay_service`** - Tool all-in-one

```json
{
  "tool": "pay_service",
  "args": {
    "cardNumber": "5123456789012345",
    "expiryMonth": "12",
    "expiryYear": "28",
    "cvv": "123",
    "amount": 49.99,
    "currency": "USD",
    "orderId": "ORD-20251129-001",
    "description": "Premium subscription"
  }
}
```

**Resultado:**
```json
{
  "success": true,
  "payment": {
    "status": "COMPLETED",
    "orderId": "ORD-20251129-001",
    "amount": 49.99,
    "currency": "USD",
    "pspReference": "PSP-1701234567890-ABC123",
    "authorizationCode": "A8F3B2"
  }
}
```

---

### 2. Flujo manual (para más control)

#### Paso 1: Tokenizar

```json
{
  "tool": "tokenize_card",
  "args": {
    "cardNumber": "5123456789012345",
    "expiryMonth": "12",
    "expiryYear": "28",
    "cvv": "123"
  }
}
```

**Resultado:**
```json
{
  "networkToken": "512345******2345",
  "tokenExpiry": "12/28",
  "cryptogram": "AjF9a0kF991ASDFasdf...",
  "eci": "05",
  "tokenReference": "DWSPMC000000000123456789"
}
```

#### Paso 2: Autorizar

```json
{
  "tool": "psp_authorize",
  "args": {
    "networkToken": "5123456789012345",
    "cryptogram": "AjF9a0kF991ASDFasdf...",
    "eci": "05",
    "tokenExpiryMonth": "12",
    "tokenExpiryYear": "28",
    "amount": 100.00,
    "currency": "USD",
    "orderId": "ORD-001"
  }
}
```

**Resultado:**
```json
{
  "status": "AUTHORIZED",
  "pspReference": "PSP-1701234567890-ABC123",
  "authorizationCode": "A12345",
  "issuerResponseCode": "00",
  "issuerResponseMessage": "Approved"
}
```

#### Paso 3: Capturar

```json
{
  "tool": "psp_capture",
  "args": {
    "pspReference": "PSP-1701234567890-ABC123"
  }
}
```

**Resultado:**
```json
{
  "status": "CAPTURED",
  "pspReference": "PSP-1701234567890-ABC123",
  "captureReference": "PSP-1701234567900-XYZ789"
}
```

---

### 3. Pago con reembolso

#### 3.1. Procesar pago

```json
{
  "tool": "pay_service",
  "args": {
    "cardNumber": "5123456789012345",
    "expiryMonth": "12",
    "expiryYear": "28",
    "cvv": "123",
    "amount": 99.99,
    "currency": "USD",
    "orderId": "ORD-002",
    "description": "Annual subscription"
  }
}
```

#### 3.2. Reembolso parcial

```json
{
  "tool": "psp_refund",
  "args": {
    "pspReference": "PSP-1701234567890-ABC123",
    "amount": 50.00,
    "currency": "USD",
    "reason": "Partial refund requested by customer"
  }
}
```

**Resultado:**
```json
{
  "status": "REFUNDED",
  "pspReference": "PSP-1701234567890-ABC123",
  "refundReference": "PSP-1701234567910-REF456",
  "amount": 50.00,
  "currency": "USD"
}
```

#### 3.3. Reembolso completo

```json
{
  "tool": "psp_refund",
  "args": {
    "pspReference": "PSP-1701234567890-ABC123"
  }
}
```

---

### 4. Validación previa

```json
{
  "tool": "validate_card",
  "args": {
    "cardNumber": "5123456789012345"
  }
}
```

**Resultado (válida):**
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

**Resultado (inválida):**
```json
{
  "valid": false,
  "errors": [
    "Invalid card number (failed Luhn check)"
  ]
}
```

---

### 5. Consultar transacción

#### Por PSP Reference

```json
{
  "tool": "psp_get_transaction",
  "args": {
    "pspReference": "PSP-1701234567890-ABC123"
  }
}
```

#### Por Order ID

```json
{
  "tool": "psp_get_transaction",
  "args": {
    "orderId": "ORD-001"
  }
}
```

**Resultado:**
```json
{
  "found": true,
  "transaction": {
    "pspReference": "PSP-1701234567890-ABC123",
    "orderId": "ORD-001",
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

---

## 🧪 Casos de prueba

### Tarjeta que APRUEBA siempre

```
Número: 5123456789012345 (último dígito = 5)
Expiry: 12/28
CVV: 123
Amount: < 5000
```

**Resultado esperado:** `00 - Approved`

---

### Tarjeta que DECLINA por fondos insuficientes

```
Número: 5123456789012345
Expiry: 12/28
CVV: 123
Amount: 5500 (> 5000 y 45 % 3 == 0)
```

**Resultado esperado:** `51 - Insufficient funds`

---

### Tarjeta que DECLINA por "Do not honor"

```
Número: 5123456789012341 (último dígito = 1)
Expiry: 12/28
CVV: 123
Amount: cualquier valor
```

**Resultado esperado:** `05 - Do not honor`

---

### Tarjeta EXPIRADA

```
Número: 5123456789012345
Expiry: 12/20 (año pasado)
CVV: 123
```

**Resultado esperado:** `54 - Expired card`

---

### Monto muy alto

```
Número: 5123456789012345
Expiry: 12/28
CVV: 123
Amount: 15000 (> 10000)
```

**Resultado esperado:** `61 - Exceeds withdrawal amount limit`

---

### Monto muy bajo

```
Número: 5123456789012345
Expiry: 12/28
CVV: 123
Amount: 0.25 (< 0.50)
```

**Resultado esperado:** `57 - Transaction not permitted`

---

## 🤖 Ejemplo de conversación con agente

```
User: Quiero contratar el servicio premium por $49.99

Agent: Perfecto, te ayudaré a procesar el pago.
Necesito los datos de tu tarjeta Mastercard:
- Número de tarjeta (16 dígitos)
- Fecha de expiración (MM/YY)
- CVV (3 dígitos)

User: 5123456789012345, 12/28, 123

Agent: Validando tarjeta...
[Calls validate_card]

Agent: ✓ Tarjeta válida (Mastercard ************2345)

Agent: Procesando pago de $49.99 USD...
[Calls pay_service]

Agent: ✓ ¡Pago completado con éxito!

Detalles del pago:
- Orden: ORD-20251129-143052
- Monto: $49.99 USD
- Estado: COMPLETADO
- Código de autorización: A8F3B2
- Referencia: PSP-1701234567890-ABC123
- Fecha: 2025-11-29 14:30:52

Tu servicio premium ha sido activado. ¡Gracias por tu compra!
```

---

## 🚨 Manejo de errores

### Pago declinado

```
User: [Proporciona tarjeta que termina en 1]

Agent: [Calls pay_service]

Agent: ⚠️ El pago ha sido declinado.

Razón: Do not honor (Código: 05)
Referencia: PSP-1701234567891-FAIL12

Por favor, intenta con otra tarjeta o contacta a tu banco.
```

### Validación de tarjeta fallida

```
User: Mi tarjeta es 4111111111111111

Agent: [Calls validate_card]

Agent: ❌ Tarjeta no válida.

Errores encontrados:
- Solo se aceptan tarjetas Mastercard

Por favor proporciona una tarjeta Mastercard válida.
```

### Order ID duplicado

```
Agent: [Calls pay_service con orderId existente]

Error: Duplicate order ID: ORD-001

Agent: ⚠️ Error interno: esta orden ya fue procesada.
Generando nuevo ID de orden...
```

---

## 💡 Best practices para agentes

### 1. Siempre validar antes de tokenizar

```javascript
// ✅ BUENO
validate_card() → tokenize_card()

// ❌ MALO
tokenize_card() directo
```

### 2. Generar Order IDs únicos

```javascript
const orderId = `ORD-${Date.now()}-${Math.random().toString(36).slice(2)}`;
```

### 3. Usar pay_service para flujos simples

```javascript
// ✅ BUENO para agentes
pay_service()

// ⚠️ Solo para control granular
tokenize_card() → psp_authorize() → psp_capture()
```

### 4. Informar claramente al usuario

```javascript
// ✅ BUENO
"Pago completado. Código: A8F3B2, Referencia: PSP-123"

// ❌ MALO
"Pago OK"
```

### 5. Manejar declinaciones con claridad

```javascript
// ✅ BUENO
"Pago declinado (51 - Fondos insuficientes).
Intenta con otra tarjeta o contacta a tu banco."

// ❌ MALO
"Error en el pago"
```

---

## 🎓 Tutoriales paso a paso

Ver [SETUP.md](./SETUP.md) para configuración inicial.
Ver [PSP-FAKE.md](./PSP-FAKE.md) para documentación completa del PSP.

---

**Generado con Claude Code** 🤖
