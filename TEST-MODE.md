# 🧪 Modo de Pruebas BSV

## Descripción

El modo de pruebas permite realizar transacciones BSV con un **monto fijo de 100 satoshis** independientemente del monto en USD de la transacción Mastercard.

Esto es útil para:
- ✅ Testing sin gastar grandes cantidades de BSV
- ✅ Verificar la funcionalidad end-to-end
- ✅ Probar la integración blockchain sin riesgo financiero
- ✅ Hacer múltiples pruebas con fondos limitados

---

## ⚙️ Configuración

### Activar Modo de Pruebas

En el archivo `.env`, asegúrate de tener:

```bash
# Modo de pruebas activado
BSV_TEST_MODE=true

# Monto fijo en satoshis (100 satoshis = 0.000001 BSV)
BSV_TEST_AMOUNT_SATS=100
```

### Desactivar Modo de Pruebas (Producción)

```bash
# Modo producción - conversión real USD/BSV
BSV_TEST_MODE=false
```

---

## 🔄 Comportamiento

### Con `BSV_TEST_MODE=true`:

```
Usuario hace pago de $100 USD
  ↓
psp_capture()
  ↓
🧪 MODO DE PRUEBAS ACTIVADO
  ↓
Ignora monto USD ($100)
  ↓
Envía SIEMPRE 100 satoshis (0.000001 BSV)
  ↓
Transacción en blockchain
  ↓
Logs registran ambos montos:
  - amountUSD: 100.00
  - amountBSV: 0.000001
  - exchangeRate: 0 (no aplica en pruebas)
```

### Con `BSV_TEST_MODE=false`:

```
Usuario hace pago de $100 USD
  ↓
psp_capture()
  ↓
💼 MODO PRODUCCIÓN
  ↓
Obtiene precio BSV de CoinGecko: $50
  ↓
Calcula: $100 / $50 = 2 BSV
  ↓
Envía 2 BSV reales
  ↓
Transacción en blockchain
  ↓
Logs registran:
  - amountUSD: 100.00
  - amountBSV: 2.0
  - exchangeRate: 50
```

---

## 📊 Ejemplo de Uso

### 1. Activar Modo de Pruebas

```bash
# .env
BSV_TEST_MODE=true
BSV_TEST_AMOUNT_SATS=100
```

### 2. Hacer Transacción

```javascript
// Authorize con merchantId BSV
psp_authorize({
  networkToken: "5204730000001003",
  cryptogram: "AgAAAAAAAIR8CQrF4JNuJEgA=",
  eci: "05",
  tokenExpiryMonth: "12",
  tokenExpiryYear: "25",
  amount: 100.00,  // ← $100 USD (será ignorado)
  currency: "USD",
  orderId: "TEST-001",
  merchantId: "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa"  // BSV address
});

// Capture
psp_capture({
  pspReference: "PSP-xxx"
});
```

### 3. Verificar Logs

```bash
cat logs/bsv-transactions.json
```

Output:
```json
[
  {
    "type": "CAPTURE",
    "timestamp": "2025-11-30T10:00:00.000Z",
    "pspReference": "PSP-xxx",
    "bsvTxId": "abc123...",
    "amountUSD": 100.00,
    "amountBSV": 0.000001,
    "exchangeRate": 0,
    "destinationAddress": "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa"
  }
]
```

### 4. Verificar en Blockchain

```
https://whatsonchain.com/tx/abc123...
```

Verás que se enviaron **100 satoshis** (0.000001 BSV).

---

## 💡 Personalizar Monto de Pruebas

Puedes cambiar el monto fijo de satoshis:

```bash
# Enviar 500 satoshis en lugar de 100
BSV_TEST_AMOUNT_SATS=500

# Enviar 1000 satoshis (0.00001 BSV)
BSV_TEST_AMOUNT_SATS=1000

# Mínimo recomendado: 546 satoshis (dust limit)
BSV_TEST_AMOUNT_SATS=546
```

⚠️ **Nota:** Montos menores a 546 satoshis pueden ser rechazados por la red como "dust".

---

## 🔍 Logs del Console

### Modo de Pruebas:

```
[PSP] Iniciando envío BSV para capture PSP-xxx
[PSP] 🧪 MODO DE PRUEBAS ACTIVADO
[PSP] Enviando monto fijo: 100 satoshis (0.000001 BSV)
[PSP] Monto original de la transacción: $100.00 USD (ignorado)
[BSV Wallet] Creando TX: 0.000001 BSV (100 satoshis) -> 1A1zP...
[BSV Wallet] TX broadcast successful: abc123...
[PSP] BSV enviado exitosamente. TXID: abc123...
```

### Modo Producción:

```
[PSP] Iniciando envío BSV para capture PSP-xxx
[PSP] 💼 MODO PRODUCCIÓN - Conversión USD/BSV
[BSV Price] Precio actualizado: $50.00
[PSP] Conversión: $100.00 USD = 2.0 BSV (rate: $50.00)
[BSV Wallet] Creando TX: 2.0 BSV (200000000 satoshis) -> 1A1zP...
[BSV Wallet] TX broadcast successful: abc123...
[PSP] BSV enviado exitosamente. TXID: abc123...
```

---

## 🧪 Testing Recomendado

### Fase 1: Testing con Modo de Pruebas

1. Activar `BSV_TEST_MODE=true`
2. Fondear wallet con ~0.01 BSV (suficiente para 100+ tests)
3. Ejecutar múltiples captures con diferentes montos USD
4. Verificar que SIEMPRE envía 100 satoshis
5. Verificar logs y blockchain

### Fase 2: Testing en Producción

1. Cambiar `BSV_TEST_MODE=false`
2. Fondear wallet con BSV suficiente
3. Hacer capture pequeño ($1 USD)
4. Verificar conversión USD/BSV correcta
5. Escalar a montos reales

---

## 📈 Costos Estimados

### Modo de Pruebas:

```
100 transacciones × 100 satoshis = 10,000 satoshis = 0.0001 BSV
+ fees (~50 satoshis por TX) = ~5,000 satoshis = 0.00005 BSV

Total: ~0.00015 BSV (~$0.0075 USD a $50/BSV)
```

### Modo Producción:

```
1 transacción de $100 USD a $50/BSV = 2 BSV + fee
Total: ~2.0001 BSV (~$100.005 USD)
```

---

## ⚠️ Importante

### ✅ Usar Modo de Pruebas para:
- Testing inicial
- Desarrollo
- CI/CD pipelines
- Demos
- QA

### ❌ NO usar Modo de Pruebas para:
- Producción
- Transacciones reales de clientes
- Procesamiento de pagos en vivo

---

## 🔄 Cambiar entre Modos

### Durante Desarrollo:
```bash
# .env
BSV_TEST_MODE=true
```

### Antes de Deploy a Producción:
```bash
# .env
BSV_TEST_MODE=false
```

### Para Testing Automatizado:
```bash
# En tu script de test
export BSV_TEST_MODE=true
npm test
```

---

## 🎯 Ventajas del Modo de Pruebas

✅ **Costos mínimos** - 100 satoshis por transacción
✅ **Predecible** - Siempre el mismo monto
✅ **Rápido** - No requiere llamadas a API de precios
✅ **Repetible** - Ideal para testing automatizado
✅ **Seguro** - No arriesgas fondos grandes

---

**Estado actual:** Modo de pruebas ACTIVADO
**Monto fijo:** 100 satoshis
**Network:** Mainnet
**Wallet:** Configurada y lista
