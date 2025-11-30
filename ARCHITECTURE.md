# Arquitectura - Mastercard Payment MCP

## 🏗 Arquitectura general

```
┌─────────────────────────────────────────────────────────────┐
│                      AI AGENT (Claude)                       │
└────────────────┬────────────────────────────────────────────┘
                 │
                 │ MCP Protocol
                 │
┌────────────────▼────────────────────────────────────────────┐
│                   MCP SERVER (index.ts)                      │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              7 Tools disponibles                      │   │
│  │  1. tokenize_card                                    │   │
│  │  2. validate_card                                    │   │
│  │  3. psp_authorize                                    │   │
│  │  4. psp_capture                                      │   │
│  │  5. psp_refund                                       │   │
│  │  6. psp_get_transaction                              │   │
│  │  7. pay_service (⭐ all-in-one)                      │   │
│  └──────────────────────────────────────────────────────┘   │
└─────┬──────────────────────────────────────────┬────────────┘
      │                                          │
      │                                          │
┌─────▼──────────────────┐          ┌───────────▼──────────┐
│  MASTERCARD MDES       │          │    FAKE PSP          │
│  (mdes-client.ts)      │          │  (psp-client.ts)     │
│                        │          │                      │
│  • OAuth 1.0a auth     │          │  • Authorization     │
│  • Field encryption    │          │  • Capture           │
│  • API tokenization    │          │  • Refund            │
│  • Returns DPAN +      │          │  • ISO 8583 codes    │
│    cryptogram          │          │  • In-memory store   │
└─────┬──────────────────┘          └──────────────────────┘
      │
      │ HTTPS
      │
┌─────▼──────────────────────────────────────────────────────┐
│       sandbox.api.mastercard.com/mdes/digitization         │
│                    (Mastercard MDES API)                    │
└────────────────────────────────────────────────────────────┘
```

## 🧩 Componentes principales

### 1. MCP Server (`src/index.ts`)

**Responsabilidad:** Servidor MCP que expone tools para agentes.

**Tools:**
- `tokenize_card` - Tokenización Mastercard
- `validate_card` - Validación de tarjetas
- `psp_authorize` - Autorización de pagos
- `psp_capture` - Captura de fondos
- `psp_refund` - Reembolsos
- `psp_get_transaction` - Consulta de transacciones
- `pay_service` - Orquestación completa (tokenize + auth + capture)

**Dependencias:**
- `MdesClient` - Para tokenización
- `FakePSP` - Para procesamiento de pagos

---

### 2. MDES Client (`src/mdes-client.ts`)

**Responsabilidad:** Cliente para Mastercard MDES API.

**Métodos:**
- `tokenize(request)` - Tokeniza PAN → DPAN

**Proceso:**
1. Cifra PAN + CVV con `FieldLevelEncryption`
2. Firma request con `MastercardAuth` (OAuth 1.0a)
3. POST a `/mdes/digitization/static/1/0/tokenize`
4. Devuelve `{ networkToken, cryptogram, eci, tokenExpiry }`

**Dependencias:**
- `MastercardAuth` - OAuth signing
- `FieldLevelEncryption` - RSA + AES encryption

---

### 3. Mastercard Auth (`src/auth.ts`)

**Responsabilidad:** Autenticación OAuth 1.0a con RSA-SHA256.

**Proceso:**
1. Lee keystore .p12
2. Genera firma RSA-SHA256 del request
3. Devuelve header `Authorization: OAuth ...`

**Algoritmo:** OAuth 1.0a + RSA-SHA256 signing

---

### 4. Field Level Encryption (`src/encryption.ts`)

**Responsabilidad:** Cifrado de campos sensibles (PAN, CVV).

**Algoritmo:**
1. Genera session key AES-256 (random)
2. Cifra datos con AES-256-CBC
3. Cifra session key con RSA-2048 (public key de Mastercard)
4. Devuelve `{ encryptedData, encryptedKey, iv }`

**Cumple:** PCI DSS requirements

---

### 5. Fake PSP (`src/psp-fake/psp-client.ts`)

**Responsabilidad:** Simular un Payment Service Provider real.

**Métodos:**
- `authorize(request)` - Autoriza pago
- `capture(request)` - Captura fondos
- `refund(request)` - Reembolsa transacción

**Motor de decisión:**
- `AuthorizationEngine` - Decide aprobación/declinación
- `TransactionStore` - Almacena transacciones en memoria

---

### 6. Authorization Engine (`src/psp-fake/authorization-rules.ts`)

**Responsabilidad:** Reglas de aprobación/declinación.

**Reglas:**

| Condición | Código | Resultado |
|-----------|--------|-----------|
| Token expirado | `54` | DECLINED |
| Último dígito = 0 | `14` | DECLINED |
| Último dígito = 1 | `05` | DECLINED |
| Último dígito = 2 | `91` | DECLINED |
| Amount > 10,000 | `61` | DECLINED |
| Amount > 5,000 y % 3 == 0 | `51` | DECLINED |
| Amount < 0.50 | `57` | DECLINED |
| Todo OK | `00` | APPROVED |

---

### 7. Transaction Store (`src/psp-fake/transaction-store.ts`)

**Responsabilidad:** Almacenamiento en memoria de transacciones.

**Métodos:**
- `save(transaction)` - Guarda transacción
- `get(pspReference)` - Obtiene por referencia
- `getByOrderId(orderId)` - Obtiene por orden
- `markAsCaptured(ref)` - Marca como capturada
- `addRefund(ref, amount)` - Registra reembolso
- `canRefund(ref, amount)` - Valida si puede reembolsar

**Nota:** Datos en memoria se pierden al reiniciar.

---

### 8. Validation (`src/validation.ts`)

**Responsabilidad:** Validación de tarjetas con Zod.

**Validaciones:**
- Luhn check (algoritmo checksum)
- Formato (13-19 dígitos)
- BIN Mastercard (51-55, 22-27)
- Expiry date válida
- CVV formato (3 dígitos)

---

## 🔄 Flujos de datos

### Flujo 1: Tokenización simple

```
Agent
  │
  ├─→ Call: tokenize_card
  │     ↓
  │   MCP Server
  │     ↓
  │   Validation (Luhn check)
  │     ↓
  │   FieldLevelEncryption (RSA + AES)
  │     ↓
  │   MastercardAuth (OAuth sign)
  │     ↓
  │   HTTPS POST → Mastercard MDES
  │     ↓
  │   Response: { DPAN, cryptogram, eci }
  │     ↓
  └─→ Agent recibe token
```

---

### Flujo 2: Pago manual (3 pasos)

```
Agent
  │
  ├─→ 1. Call: tokenize_card
  │     ↓
  │   Returns: DPAN + cryptogram
  │
  ├─→ 2. Call: psp_authorize
  │     ↓
  │   AuthorizationEngine.decide()
  │     ↓
  │   Returns: { status: AUTHORIZED, pspReference }
  │
  ├─→ 3. Call: psp_capture
  │     ↓
  │   TransactionStore.markAsCaptured()
  │     ↓
  └─→ Returns: { status: CAPTURED }
```

---

### Flujo 3: Pago automático (pay_service)

```
Agent
  │
  └─→ Call: pay_service
        ↓
      MCP Server orchestration:
        ↓
      1. tokenize_card (Mastercard)
        ↓
      2. psp_authorize (Fake PSP)
        ↓
      3. psp_capture (Fake PSP)
        ↓
      Returns: { status: COMPLETED, pspReference, authCode }
```

---

## 🔐 Seguridad

### Capas de seguridad

1. **Transport Layer**
   - TLS 1.2+ (HTTPS)
   - Certificate pinning (opcional)

2. **Authentication**
   - OAuth 1.0a
   - RSA-SHA256 signing
   - Consumer Key + Keystore .p12

3. **Encryption**
   - Field-level encryption (RSA-2048 + AES-256)
   - Session keys (one-time use)
   - IV random por request

4. **Validation**
   - Luhn check
   - BIN verification
   - Expiry validation
   - Schema validation (Zod)

5. **PCI Compliance**
   - No almacena PANs
   - Cifrado inmediato
   - Tokenización en origen

---

## 📦 Módulos y dependencias

```
@modelcontextprotocol/sdk
  └─→ MCP Server implementation

mastercard-client-encryption
  └─→ Field-level encryption utilities

oauth-1.0a
  └─→ OAuth 1.0a signing

zod
  └─→ Schema validation

crypto (Node.js)
  └─→ RSA, AES, signing operations
```

---

## 🧪 Testing

### Tarjetas de prueba

| Objetivo | PAN | Amount | Resultado |
|----------|-----|--------|-----------|
| Aprobación | 5123456789012345 | < 5000 | `00` Approved |
| Fondos insuf. | 5123456789012345 | 5500 | `51` Insufficient funds |
| Do not honor | 5123456789012341 | any | `05` Do not honor |
| Expirada | 5123456789012345 (exp: 12/20) | any | `54` Expired |

---

## 🚀 Deployment

### Local development

```bash
npm install
npm run build
node dist/index.js
```

### Production considerations

1. **No usar Fake PSP en producción**
   - Reemplazar con Stripe/Adyen/Redsys

2. **Secrets management**
   - AWS Secrets Manager
   - Azure Key Vault
   - HashiCorp Vault

3. **Monitoring**
   - Log todas las transacciones
   - Alert on high decline rates
   - Track response codes

4. **Compliance**
   - PCI DSS Level 1 certification
   - Regular security audits
   - Penetration testing

---

## 📊 Métricas recomendadas

```javascript
{
  "tokenization": {
    "total_requests": 1000,
    "successful": 980,
    "failed": 20,
    "avg_latency_ms": 450
  },
  "psp_authorization": {
    "total": 980,
    "approved": 882,  // 90%
    "declined": 98,   // 10%
    "response_codes": {
      "00": 882,
      "51": 65,
      "05": 20,
      "54": 10,
      "91": 3
    }
  },
  "psp_capture": {
    "total": 882,
    "successful": 882,
    "avg_latency_ms": 120
  }
}
```

---

## 🔮 Roadmap futuro

### Fase 2 - Features adicionales

- [ ] Click to Pay integration
- [ ] 3DS authentication
- [ ] Webhooks para eventos asíncronos
- [ ] Persistent storage (PostgreSQL)
- [ ] Real PSP integration (Stripe)
- [ ] x402 protocol support
- [ ] Multi-currency support
- [ ] Recurring payments
- [ ] Tokenization lifecycle (suspend/unsuspend)

### Fase 3 - Producción

- [ ] PCI DSS certification
- [ ] Load balancing
- [ ] Rate limiting
- [ ] DDoS protection
- [ ] Audit logging
- [ ] Compliance reporting
- [ ] Fraud detection
- [ ] Chargeback management

---

**Generado con Claude Code** 🤖
