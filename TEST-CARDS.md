# 💳 Tarjetas de Prueba - Mastercard Sandbox

## 🎯 Tarjetas oficiales de Mastercard para testing

### ✅ Tarjeta 1: Mastercard Standard (Más común)

```
Número:  5123456789012346
Expiry:  12/28
CVV:     123
```

**Características:**
- BIN: 51 (rango clásico Mastercard)
- Pasa Luhn check: ✅
- Para: Pruebas generales

---

### ✅ Tarjeta 2: Mastercard World Elite

```
Número:  5555555555554444
Expiry:  12/28
CVV:     123
```

**Características:**
- BIN: 55 (rango clásico Mastercard)
- Pasa Luhn check: ✅
- Para: Pruebas de tarjetas premium

---

### ✅ Tarjeta 3: Mastercard (nuevo rango)

```
Número:  2223000048400011
Expiry:  12/28
CVV:     123
```

**Características:**
- BIN: 22 (nuevo rango 2221-2720)
- Pasa Luhn check: ✅
- Para: Probar nuevo rango BIN

---

### ✅ Tarjeta 4: Mastercard Maestro

```
Número:  5018717409411002
Expiry:  12/28
CVV:     123
```

**Características:**
- BIN: 50 (Maestro)
- Para: Pruebas Maestro

---

## 🧪 Cómo probar con el MCP

### Opción 1: Test directo (sin Claude Desktop)

Crea un archivo `test-real-card.js`:

```javascript
import { FakePSP } from './dist/psp-fake/psp-client.js';

const psp = new FakePSP();

// Simular tokenización (en producción vendría de Mastercard)
const mockToken = {
  networkToken: '5555555555554444',
  cryptogram: 'AjF9a0kF991ASDFasdf12345678',
  eci: '05',
  tokenExpiry: { month: '12', year: '28' }
};

// Probar pago
const result = await psp.authorize({
  ...mockToken,
  amount: 49.99,
  currency: 'USD',
  orderId: 'TEST-' + Date.now()
});

console.log('Resultado:', result);
```

Ejecutar:
```bash
node test-real-card.js
```

---

### Opción 2: Con Claude Desktop

Una vez configurado en Claude Desktop, di:

```
Procesa un pago de $49.99 con esta tarjeta:
- Número: 5555555555554444
- Expiry: 12/28
- CVV: 123
- Order ID: ORD-001
```

El agente usará `pay_service` y procesará el pago completo.

---

## 🎲 Tarjetas para probar diferentes escenarios

### Para el PSP Fake (reglas personalizadas)

Según las reglas que implementamos, puedes forzar resultados:

#### ✅ Aprobación (código 00)
```
Número:  5555555555554444  (último dígito = 4)
Expiry:  12/28
CVV:     123
Amount:  < 5000
```
**Resultado:** AUTHORIZED

---

#### ❌ Declinación por fondos (código 51)
```
Número:  5555555555554444
Expiry:  12/28
CVV:     123
Amount:  5500  (> 5000 y 44 % 3 != 0, pero puedes ajustar)
```
**Resultado:** DECLINED - Insufficient funds

---

#### ❌ Declinación "Do not honor" (código 05)
```
Número:  5555555555554441  (último dígito = 1)
Expiry:  12/28
CVV:     123
Amount:  cualquiera
```
**Resultado:** DECLINED - Do not honor

---

#### ❌ Tarjeta expirada (código 54)
```
Número:  5555555555554444
Expiry:  12/20  (año pasado)
CVV:     123
```
**Resultado:** DECLINED - Expired card

---

#### ❌ Monto muy alto (código 61)
```
Número:  5555555555554444
Expiry:  12/28
CVV:     123
Amount:  15000  (> 10000)
```
**Resultado:** DECLINED - Exceeds withdrawal limit

---

#### ❌ Monto muy bajo (código 57)
```
Número:  5555555555554444
Expiry:  12/28
CVV:     123
Amount:  0.25  (< 0.50)
```
**Resultado:** DECLINED - Transaction not permitted

---

## 📋 Tabla resumen de tarjetas

| Tarjeta | Número | BIN | Tipo | Luhn | Uso |
|---------|--------|-----|------|------|-----|
| MC Standard | 5123456789012346 | 51 | Mastercard | ✅ | General |
| MC Elite | 5555555555554444 | 55 | Mastercard | ✅ | Premium |
| MC Nuevo | 2223000048400011 | 22 | Mastercard | ✅ | Nuevo BIN |
| Maestro | 5018717409411002 | 50 | Maestro | ✅ | Maestro |

---

## 🔧 Generar tus propias tarjetas de prueba

Puedes usar esta herramienta online para generar tarjetas válidas:

1. Ve a: https://www.freeformatter.com/credit-card-number-generator-validator.html
2. Selecciona: **Mastercard**
3. Genera números que pasen Luhn check
4. Usa con el MCP

**O con código:**

```javascript
// Generar tarjeta Mastercard válida
function generateMastercardTest() {
  const prefix = '5555555555'; // BIN Mastercard
  const middle = Math.random().toString().slice(2, 8);
  const base = prefix + middle;

  // Calcular dígito Luhn
  let sum = 0;
  let isEven = true;
  for (let i = base.length - 1; i >= 0; i--) {
    let digit = parseInt(base[i]);
    if (isEven) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    isEven = !isEven;
  }

  const checkDigit = (10 - (sum % 10)) % 10;
  return base + checkDigit;
}

console.log('Tarjeta generada:', generateMastercardTest());
```

---

## ⚠️ IMPORTANTE

**Estas tarjetas son SOLO para testing en sandbox.**

❌ **NO USES** estas tarjetas en producción
❌ **NO PROCESES** dinero real con estas tarjetas
✅ **USA** solo en ambiente sandbox de Mastercard
✅ **USA** con el PSP Fake para pruebas

---

## 🎯 Prueba completa recomendada

```javascript
// test-complete-flow.js
import { FakePSP } from './dist/psp-fake/psp-client.js';

const testCards = [
  {
    name: 'MC Standard',
    card: '5123456789012346',
    expiry: { month: '12', year: '28' },
    cvv: '123',
    amount: 49.99,
    expectedResult: 'AUTHORIZED'
  },
  {
    name: 'MC Elite',
    card: '5555555555554444',
    expiry: { month: '12', year: '28' },
    cvv: '123',
    amount: 99.99,
    expectedResult: 'AUTHORIZED'
  },
  {
    name: 'Amount too high',
    card: '5555555555554444',
    expiry: { month: '12', year: '28' },
    cvv: '123',
    amount: 15000,
    expectedResult: 'DECLINED'
  }
];

const psp = new FakePSP();

for (const test of testCards) {
  console.log(`\nTesting: ${test.name}`);

  const result = await psp.authorize({
    networkToken: test.card,
    cryptogram: 'TEST_CRYPTOGRAM_' + Date.now(),
    eci: '05',
    tokenExpiry: test.expiry,
    amount: test.amount,
    currency: 'USD',
    orderId: 'TEST-' + Date.now()
  });

  const success = result.status === test.expectedResult;
  console.log(`${success ? '✅' : '❌'} Expected: ${test.expectedResult}, Got: ${result.status}`);
  console.log(`   Response: ${result.issuerResponseCode} - ${result.issuerResponseMessage}`);
}
```

Ejecutar:
```bash
node test-complete-flow.js
```

---

**¿Quieres que cree algún test específico con estas tarjetas?**
