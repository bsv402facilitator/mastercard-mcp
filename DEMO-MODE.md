# 🎮 Modo Demo - Pagos sin MDES

## ✅ Solución Implementada

He creado una nueva herramienta **`pay_service_demo`** que te permite probar **TODO el flujo de pagos** sin necesitar acceso a la API real de Mastercard MDES.

## 🎯 Qué hace

### Flujo Completo:

1. ✅ **Validación de tarjeta** - Verifica Luhn check y que sea Mastercard
2. ✅ **Tokenización SIMULADA** - Genera un token localmente (sin MDES)
3. ✅ **Autorización REAL** - Usa el PSP Fake con reglas de aprobación
4. ✅ **Captura REAL** - Completa el pago

### Lo que NO usa:
- ❌ No conecta a Mastercard MDES
- ❌ No necesita certificados de cifrado
- ❌ No requiere OAuth con Mastercard

### Lo que SÍ usa:
- ✅ PSP Fake con reglas de autorización reales
- ✅ Validaciones de formato
- ✅ Simulación realista de tokens y cryptogramas

## 💳 Cómo Usarlo

### En Claude Desktop

Simplemente di:

```
Procesa un pago demo con estos datos:
- Tarjeta: 5555555555554444
- Expiración: 12/25
- CVV: 123
- Monto: 90 USD
- Orden: ABC-123
- Descripción: Test payment
```

Claude automáticamente usará `pay_service_demo` en lugar de `pay_service`.

### Respuesta Esperada

```json
{
  "success": true,
  "mode": "DEMO",
  "note": "Tokenization was simulated (MDES not used). Authorization and capture are real via PSP Fake.",
  "payment": {
    "status": "COMPLETED",
    "orderId": "ABC-123",
    "amount": 90,
    "currency": "USD",
    "pspReference": "PSP-1764462929-ABCD",
    "captureReference": "PSP-1764462930-XYZ",
    "authorizationCode": "A12345",
    "timestamp": "2025-11-30T00:35:30.000Z"
  },
  "tokenization": {
    "mode": "SIMULATED",
    "networkToken": "5555555555554444",
    "cryptogram": "SIMULATED_Kj8sD...",
    "tokenReference": "DEMO-TOKEN-1764462929"
  }
}
```

## 🧪 Tarjetas de Prueba

Usa las mismas tarjetas de prueba de Mastercard:

```
✅ Aprobación automática:
- 5555555555554444
- 5105105105105100
- 2223003122003222

❌ Rechazo automático:
- Cualquier monto >= 9999.99 (fondos insuficientes)
```

## 📊 Reglas del PSP Fake

El PSP Fake incluido tiene reglas de autorización realistas:

### ✅ Aprobaciones
- Tarjetas Mastercard válidas
- Monto < 1000 USD
- CVV correcto
- Tarjeta no expirada

### ❌ Rechazos
- Monto >= 9999.99 → "Fondos insuficientes"
- Tarjeta expirada → "Tarjeta expirada"
- CVV "666" → "CVV inválido"

## 🔄 Cuándo Usar Cada Modo

### Usa `pay_service_demo` cuando:
- 🧪 Estés desarrollando/probando
- 🔧 Las credenciales de MDES no funcionen
- 📚 Quieras hacer demos
- ⚡ Necesites pruebas rápidas

### Usa `pay_service` (con MDES real) cuando:
- 🏭 Estés en producción
- 🔒 Necesites cumplimiento PCI real
- 💳 Quieras tokens reales de Mastercard
- 🌐 Tengas credenciales MDES funcionando

## 🎬 Ejemplo Completo

```
Usuario: Quiero procesar un pago de 50 USD

Claude: Perfecto, voy a procesar el pago en modo demo.
¿Cuál es el número de tarjeta Mastercard?

Usuario: 5555555555554444

Claude: ¿Mes de expiración?

Usuario: 12

Claude: ¿Año?

Usuario: 25

Claude: ¿CVV?

Usuario: 123

Claude: ¿ID de orden?

Usuario: ORDER-001

[Ejecuta pay_service_demo]

✅ Pago completado exitosamente en MODO DEMO:
- Orden: ORDER-001
- Monto: $50.00 USD
- Estado: COMPLETED
- PSP Reference: PSP-1764462929-ABCD
- Modo de tokenización: SIMULATED

Nota: La tokenización fue simulada localmente.
La autorización y captura son reales usando el PSP Fake.
```

## 🔐 Seguridad

**Importante:**
- Este modo es SOLO para desarrollo/testing
- NO usar en producción con datos reales
- Los tokens generados NO son válidos fuera del sistema
- Para producción, configura correctamente MDES

## 🚀 Próximos Pasos

### Para Desarrollo
Continúa usando `pay_service_demo` - está totalmente funcional.

### Para Producción
1. Contacta a Mastercard Developer Support
2. Verifica que tu proyecto tenga acceso a MDES
3. Genera nuevas credenciales si es necesario
4. Cambia a `pay_service` cuando tengas acceso

## ❓ Preguntas Frecuentes

**Q: ¿Es seguro usar pay_service_demo?**
A: Sí, para desarrollo. NO usar con tarjetas reales en producción.

**Q: ¿Puedo migrar de demo a real fácilmente?**
A: Sí, solo cambia de `pay_service_demo` a `pay_service` cuando tengas MDES funcionando.

**Q: ¿El PSP Fake guarda datos?**
A: Solo en memoria durante la ejecución. Se pierde al reiniciar.

**Q: ¿Puedo hacer reembolsos en modo demo?**
A: Sí, usa `psp_refund` con el `pspReference` de la transacción demo.

## 📚 Documentación Relacionada

- [README.md](./README.md) - Documentación principal
- [PSP-FAKE.md](./PSP-FAKE.md) - Detalles del PSP Fake
- [USE-FAKE-PSP.md](./USE-FAKE-PSP.md) - Guía alternativa sin MDES

---

**🎉 ¡El modo demo está listo para usar!**

Ahora puedes probar todo el flujo de pagos sin necesitar la API de Mastercard.
