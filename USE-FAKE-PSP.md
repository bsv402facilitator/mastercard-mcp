# 🎮 Usar el PSP Fake sin MDES

Si tienes problemas con las credenciales de Mastercard MDES, puedes usar el sistema completo con solo el **PSP Fake** (simulado), que no requiere credenciales reales.

## ⚡ Opción 1: Flujo Manual (Sin Tokenización Real)

Puedes usar directamente las herramientas del PSP sin tokenizar:

### 1. Generar un "network token" simulado

Simplemente usa cualquier número de tarjeta Mastercard válido como si fuera el token:

```javascript
{
  "networkToken": "5555555555554444",
  "cryptogram": "SIMULATED_CRYPTOGRAM_ABC123",
  "eci": "05",
  "tokenExpiryMonth": "12",
  "tokenExpiryYear": "25"
}
```

### 2. Autorizar el pago

```bash
# Usando la herramienta psp_authorize
{
  "networkToken": "5555555555554444",
  "cryptogram": "SIMULATED_CRYPTOGRAM_ABC123",
  "eci": "05",
  "tokenExpiryMonth": "12",
  "tokenExpiryYear": "25",
  "amount": 99.99,
  "currency": "USD",
  "orderId": "TEST-001"
}
```

### 3. Capturar

```bash
# Usando el pspReference de la autorización
{
  "pspReference": "PSP-1234567890-ABC"
}
```

## ⚡ Opción 2: Modo Demo Completo

Voy a crear una herramienta especial que simula todo el flujo sin necesitar MDES:

### Nueva herramienta: `pay_service_demo`

Esta herramienta:
1. ✅ Valida la tarjeta (Luhn check)
2. ✅ Genera un "token" simulado
3. ✅ Autoriza con el PSP Fake
4. ✅ Captura el pago

**NO requiere**:
- ❌ Credenciales de Mastercard
- ❌ Certificados de cifrado
- ❌ Conexión a MDES

## 🔧 Solución: Arreglar las credenciales de MDES

Para usar el MDES real, necesitas:

### 1. Verificar el Proyecto en Mastercard Developer Portal

1. Ir a https://developer.mastercard.com/dashboard
2. Seleccionar tu proyecto
3. Verificar que **MDES (Manual PAN Entry)** esté activado
4. Verificar que el estado sea "ACTIVE" no "SANDBOX"

### 2. Regenerar las Credenciales

Si las credenciales han expirado:

1. En tu proyecto de Mastercard Developer Portal
2. Ir a "Keys & Credentials"
3. Regenerar el Consumer Key
4. Descargar nuevos certificados
5. Actualizar tu `.env`

### 3. Verificar Permisos

El Consumer Key debe tener permisos para:
- **MDES - Digital Enablement**
- **Tokenization - Manual PAN Entry**

## 🎯 Recomendación

**Para pruebas y desarrollo**, usa el **PSP Fake** directamente:

```javascript
// No necesitas tokenizar, simplemente usa:
{
  "tool": "psp_authorize",
  "arguments": {
    "networkToken": "5555555555554444",  // Tarjeta de prueba
    "cryptogram": "DEMO_CRYPTOGRAM",      // Cualquier string
    "eci": "05",
    "tokenExpiryMonth": "12",
    "tokenExpiryYear": "25",
    "amount": 99.99,
    "currency": "USD",
    "orderId": "TEST-ORDER-001"
  }
}
```

**Para producción**, necesitas configurar correctamente las credenciales MDES reales con Mastercard.

## ✅ Siguiente Paso

¿Quieres que cree la herramienta `pay_service_demo` para que puedas probar todo el flujo sin MDES?

O prefieres que te ayude a configurar las credenciales de MDES correctamente?
