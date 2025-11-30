# 📝 Ejemplo de Uso del Prompt MCP

## Cómo Usar el Prompt desde Claude Desktop

El MCP incluye un prompt interactivo llamado `create_payment_transaction` que guía todo el flujo de pago.

---

## 🚀 Opción 1: Proporcionar Todos los Datos

Desde Claude Desktop, simplemente di:

```
Usa el prompt create_payment_transaction con estos datos:
- cardNumber: 5204730000001003
- expiryMonth: 12
- expiryYear: 25
- cvv: 123
- amount: 50.00
- currency: USD
- orderId: ORDER-2025-001
- merchantId: 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa
- description: Compra de prueba
```

**Claude automáticamente:**
1. Validará los datos
2. Ejecutará `psp_authorize` con el merchantId
3. Ejecutará `psp_capture` (enviará 100 satoshis BSV)
4. Mostrará el TXID de la transacción BSV

---

## 🤔 Opción 2: Modo Interactivo

Simplemente di:

```
Quiero crear una transacción de pago
```

**Claude preguntará:**
```
Por favor, proporciona los siguientes datos:

Datos de la Tarjeta:
- Número de tarjeta (16 dígitos de Mastercard)
- Mes de expiración (MM, formato 01-12)
- Año de expiración (YY, ejemplo: 25 para 2025)
- CVV (3 dígitos)

Datos de la Transacción:
- Monto a cobrar (número decimal)
- Moneda (código ISO 4217, ej: USD, EUR, MXN)
- ID de orden único
- Descripción del pago (opcional)

Destino BSV:
- BSV wallet address de destino (REQUERIDO)
```

---

## 💡 Opción 3: Lenguaje Natural

También puedes usar lenguaje natural:

```
Procesa un pago de $75 USD con la tarjeta Mastercard 5204730000001003
que expira en 12/25, CVV 123, para la orden SHOP-2025-042.
Envía el BSV a la wallet 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa
```

Claude extraerá automáticamente todos los campos necesarios.

---

## 📊 Ejemplo de Respuesta de Claude

Cuando proporcionas todos los datos, Claude responderá algo como:

```
He recibido los siguientes datos:

**Datos de la Tarjeta:**
- Número de tarjeta: 5204730000001003
- Expiración: 12/25
- CVV: 123

**Datos de la Transacción:**
- Monto: 50.00
- Moneda: USD
- ID de orden: ORDER-2025-001
- Descripción: Compra de prueba

**Destino BSV:**
- Wallet destino: 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa

Voy a procesar el pago:

1. ✅ Autorizando pago...
   PSP Reference: PSP-1764479xxx
   Status: AUTHORIZED

2. ✅ Capturando pago (enviando BSV)...
   🧪 Modo de pruebas: 100 satoshis
   Status: CAPTURED

3. ✅ Transacción BSV:
   TXID: 4747ac1fa22fdba7c9818954158c5c48389584318a6e1f4cf08dde72d0d164a1
   Amount: 0.000001 BSV
   Destination: 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa

Verificar en blockchain:
https://whatsonchain.com/tx/4747ac1fa22fdba7c9818954158c5c48389584318a6e1f4cf08dde72d0d164a1

✅ Pago completado exitosamente
```

---

## 🎯 Campos Disponibles

| Campo | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `cardNumber` | string | ✅ | Número de tarjeta Mastercard (16 dígitos) |
| `expiryMonth` | string | ✅ | Mes de expiración (01-12) |
| `expiryYear` | string | ✅ | Año de expiración (YY) |
| `cvv` | string | ✅ | CVV de la tarjeta (3 dígitos) |
| `amount` | number | ✅ | Monto a cobrar |
| `currency` | string | ✅ | Código de moneda (USD, EUR, etc.) |
| `orderId` | string | ✅ | ID único de la orden |
| `merchantId` | string | ✅ | **BSV wallet address de destino** |
| `description` | string | ❌ | Descripción opcional del pago |

---

## 🔑 Generar Tu Propia Wallet BSV

Si quieres usar tu propia wallet en lugar de la address de Satoshi:

```bash
node -e "const {PrivateKey} = require('@bsv/sdk'); const pk = PrivateKey.fromRandom(); console.log('Address:', pk.toPublicKey().toAddress().toString())"
```

Ejemplo de output:
```
Address: 1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2
```

Luego usa esa address en el campo `merchantId`.

---

## 🧪 Modo de Pruebas Actual

**IMPORTANTE:** El sistema está en modo de pruebas:
- ✅ Siempre envía **100 satoshis fijos**
- ✅ Ignora el monto USD de la transacción
- ✅ Perfecto para testing

Para ver cuánto se enviará realmente, revisa:
```bash
cat .env | grep BSV_TEST
```

Output actual:
```
BSV_TEST_MODE=true
BSV_TEST_AMOUNT_SATS=100
```

---

## 📖 Ejemplos Rápidos

### Ejemplo 1: Pago Simple
```
Prompt: Crea un pago de $25 USD, orden PAY-001, tarjeta 5204730000001003,
expira 12/25, CVV 123, envía BSV a 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa
```

### Ejemplo 2: Con Descripción
```
Prompt: Procesa pago de $100 USD por "Suscripción Premium", orden SUB-2025-042,
tarjeta Mastercard 5204730000001003 (12/25, CVV 123),
destino BSV: 1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2
```

### Ejemplo 3: Datos Estructurados
```
create_payment_transaction:
  cardNumber: "5204730000001003"
  expiryMonth: "12"
  expiryYear: "25"
  cvv: "123"
  amount: 150.50
  currency: "USD"
  orderId: "INV-2025-789"
  merchantId: "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa"
  description: "Pago de factura"
```

---

## ✅ Lo Que Claude Hará Automáticamente

1. **Validar** número de tarjeta Mastercard
2. **Validar** BSV address
3. **Autorizar** el pago con el PSP
4. **Capturar** el pago (enviar BSV)
5. **Mostrar** el TXID de la blockchain
6. **Proporcionar** link de verificación en WhatsOnChain

---

## 🎉 ¡Listo para Usar!

El prompt está configurado y funcionando. Solo necesitas:
1. Abrir Claude Desktop
2. Usar el prompt `create_payment_transaction`
3. Proporcionar los datos
4. ¡Ver tu transacción en la blockchain!

**Verificar última transacción:**
```
https://whatsonchain.com/address/1G8JkEs2RQVUusK3THaJaoZUFWbqiwdpL2
```
(Tu wallet de origen)
