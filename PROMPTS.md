# 🎯 Prompts Interactivos - Mastercard MCP

Este servidor MCP incluye prompts interactivos que guían a los agentes de IA en tareas comunes de procesamiento de pagos.

## ¿Qué son los Prompts MCP?

Los prompts son plantillas predefinidas que instruyen al agente de IA sobre cómo realizar una tarea específica. A diferencia de las herramientas (tools) que ejecutan acciones, los prompts proporcionan contexto e instrucciones al agente.

## Prompts Disponibles

### `create_payment_transaction` - Creación de Transacciones

**Nombre:** `create_payment_transaction`
**Título:** Crear Transacción de Pago
**Propósito:** Guiar al agente para solicitar todos los datos necesarios y procesar un pago completo

#### ¿Qué hace?

Este prompt instruye al agente de IA para que:

1. **Solicite sistemáticamente** todos los datos necesarios para una transacción
2. **Valide** que los datos tengan el formato correcto
3. **Ejecute** la herramienta `pay_service` con los datos recopilados
4. **Maneje errores** de forma clara e informativa

#### Datos que solicita

**Datos de la Tarjeta:**
- Número de tarjeta (16 dígitos de Mastercard)
- Mes de expiración (MM, formato 01-12)
- Año de expiración (YY, ejemplo: 25 para 2025)
- CVV (3 dígitos)

**Datos de la Transacción:**
- Monto a cobrar (número decimal)
- Moneda (código ISO 4217, ej: USD, EUR, MXN)
- ID de orden único
- Descripción del pago (opcional)

#### Cómo usarlo

##### En Claude Desktop (GUI)

El prompt tiene **argumentos interactivos** que Claude te pedirá automáticamente:

**Opción 1: Dejar que Claude solicite todos los datos**

1. Simplemente menciona que quieres procesar un pago:
   ```
   Quiero procesar un pago con Mastercard
   ```

2. Claude usará el prompt `create_payment_transaction` sin argumentos

3. El prompt le indicará que debe solicitarte cada dato uno por uno

4. A medida que proporciones los datos, Claude los irá guardando

5. Cuando tenga todos los datos, ejecutará `pay_service` automáticamente

**Opción 2: Proporcionar algunos datos inicialmente**

Puedes darle algunos datos desde el inicio:
```
Quiero procesar un pago de 99.99 USD para la orden ORD-001
```

Claude usará el prompt con los argumentos parciales que detectó, y te pedirá solo los datos que faltan (tarjeta, expiración, CVV).

**Opción 3: Proporcionar todos los datos de una vez**

Si proporcionas todos los datos:
```
Procesa un pago con la tarjeta 5123456789012345,
expiración 12/25, CVV 123, monto 99.99 USD, orden ORD-001
```

Claude usará el prompt con todos los argumentos y procesará el pago inmediatamente después de validar.

##### Ejemplo de conversación (Sin argumentos iniciales)

```
👤 Usuario: Quiero cobrar un servicio a un cliente

🤖 Claude: [Usa el prompt create_payment_transaction]
Perfecto, te ayudaré a procesar el pago con Mastercard. Necesito los siguientes datos:

**Datos de la Tarjeta:**
- Número de tarjeta (16 dígitos de Mastercard)
- Mes de expiración (MM, formato 01-12)
- Año de expiración (YY)
- CVV (3 dígitos)

**Datos de la Transacción:**
- Monto a cobrar
- Moneda (USD, EUR, MXN, etc.)
- ID de orden único
- Descripción del pago (opcional)

¿Cuál es el número de tarjeta?

👤 Usuario: 5123456789012345

🤖 Claude: Gracias. ¿Mes de expiración? (MM)

👤 Usuario: 12

🤖 Claude: ¿Año de expiración? (YY)

👤 Usuario: 25

🤖 Claude: ¿CVV?

👤 Usuario: 123

🤖 Claude: ¿Monto a cobrar?

👤 Usuario: 49.99

🤖 Claude: ¿Moneda?

👤 Usuario: USD

🤖 Claude: ¿ID de orden?

👤 Usuario: ORDER-2025-001

🤖 Claude: ¿Descripción del pago? (opcional)

👤 Usuario: Pago por servicio premium

🤖 Claude: [Usa el prompt con todos los argumentos]
Perfecto, tengo todos los datos:
- Tarjeta: 5123456789012345
- Expiración: 12/25
- Monto: 49.99 USD
- Orden: ORDER-2025-001

Voy a procesar el pago...
[Ejecuta pay_service]

✅ Pago procesado exitosamente:
- Orden: ORDER-2025-001
- Monto: $49.99 USD
- Estado: COMPLETED
- PSP Reference: PSP-1701234567890-ABCD123
```

##### Ejemplo de conversación (Con argumentos parciales)

```
👤 Usuario: Necesito procesar un pago de 99.99 USD para la orden TEST-001

🤖 Claude: [Usa el prompt con argumentos: amount=99.99, currency=USD, orderId=TEST-001]
Entendido, voy a procesar un pago de 99.99 USD para la orden TEST-001.

Solo me faltan los datos de la tarjeta:
- Número de tarjeta (16 dígitos de Mastercard)
- Mes de expiración (MM)
- Año de expiración (YY)
- CVV (3 dígitos)

¿Cuál es el número de tarjeta?

👤 Usuario: 5123456789012345, expira 12/25, CVV 123

🤖 Claude: [Usa el prompt con todos los argumentos completos]
Perfecto, tengo todos los datos. Procesando pago...
[Ejecuta pay_service]

✅ Pago completado
```

##### En código (usando MCP SDK)

```typescript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';

const client = new Client({
  name: 'my-app',
  version: '1.0.0',
});

// Listar prompts disponibles
const promptsResponse = await client.request({
  method: 'prompts/list',
}, ListPromptsRequestSchema);

console.log(promptsResponse.prompts);
// [{ name: 'create_payment_transaction', title: 'Crear Transacción de Pago', ... }]

// Obtener un prompt específico
const promptResponse = await client.request({
  method: 'prompts/get',
  params: {
    name: 'create_payment_transaction',
  },
}, GetPromptRequestSchema);

console.log(promptResponse.messages);
// [{ role: 'user', content: { type: 'text', text: '...' } }]
```

#### Comportamiento del Prompt según Argumentos

El prompt adapta su mensaje según los argumentos que reciba:

**1. Sin argumentos (prompt inicial):**
```json
{
  "method": "prompts/get",
  "params": {
    "name": "create_payment_transaction"
  }
}
```
**Resultado:** Solicita TODOS los datos (tarjeta + transacción)

**2. Con argumentos parciales:**
```json
{
  "method": "prompts/get",
  "params": {
    "name": "create_payment_transaction",
    "arguments": {
      "amount": "99.99",
      "currency": "USD",
      "orderId": "ORD-001"
    }
  }
}
```
**Resultado:** Solicita SOLO los datos que faltan (tarjeta: número, expiración, CVV)

**3. Con todos los argumentos:**
```json
{
  "method": "prompts/get",
  "params": {
    "name": "create_payment_transaction",
    "arguments": {
      "cardNumber": "5123456789012345",
      "expiryMonth": "12",
      "expiryYear": "25",
      "cvv": "123",
      "amount": "99.99",
      "currency": "USD",
      "orderId": "ORD-001"
    }
  }
}
```
**Resultado:** Muestra resumen de datos y solicita validación + ejecución de `pay_service`

#### Validaciones que realiza

El prompt instruye al agente para validar:

- ✅ **Número de tarjeta:** Debe ser 16 dígitos de Mastercard (empieza con 51-55 o 2221-2720)
- ✅ **Mes de expiración:** Formato MM (01-12)
- ✅ **Año de expiración:** Formato YY
- ✅ **CVV:** 3 dígitos numéricos
- ✅ **Monto:** Número decimal positivo
- ✅ **Moneda:** Código ISO 4217 válido

#### Manejo de errores

Si algún dato es inválido, el agente:

1. Indicará claramente qué dato tiene el problema
2. Explicará cuál es el formato correcto
3. Solicitará el dato nuevamente
4. Opcionalmente, usará la herramienta `validate_card` para pre-validar la tarjeta

## Próximos Prompts (Roadmap)

Planeamos agregar más prompts para casos de uso comunes:

- `create_refund_transaction` - Guía para procesar reembolsos
- `check_transaction_status` - Consultar el estado de una transacción
- `tokenize_card_only` - Solo tokenizar sin procesar pago

## Integración con otros sistemas

Los prompts son útiles cuando:

1. **Integras un agente de IA** en tu aplicación
2. **Quieres experiencias conversacionales** para pagos
3. **Necesitas guiar al agente** en flujos complejos
4. **Deseas consistencia** en cómo el agente solicita información

## Testing

Para probar los prompts, puedes usar el script incluido:

```bash
node test-prompt.cjs
```

Esto listará todos los prompts disponibles y mostrará el contenido del prompt `create_payment_transaction`.

## Recursos

- [Model Context Protocol - Prompts](https://modelcontextprotocol.io/docs/concepts/prompts)
- [MCP SDK Documentation](https://github.com/modelcontextprotocol/sdk)
- [README principal](./README.md)
- [Documentación PSP Fake](./PSP-FAKE.md)

---

**Nota:** Los prompts solo guían al agente. La ejecución real (tokenización, autorización, captura) la realizan las herramientas (tools) del servidor MCP.
