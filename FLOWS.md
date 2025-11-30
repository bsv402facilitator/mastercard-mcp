# Diagramas de flujo - Mastercard Payment MCP

## 📊 Flujo 1: Pago completo con `pay_service` (Recomendado)

```
┌─────────────┐
│  AI Agent   │
└──────┬──────┘
       │
       │ pay_service({
       │   cardNumber: "5123...",
       │   amount: 49.99,
       │   orderId: "ORD-001"
       │ })
       │
       ▼
┌──────────────────────────────────────────┐
│         MCP Server (index.ts)            │
│                                          │
│  ┌────────────────────────────────────┐  │
│  │  STEP 1: Tokenize Card             │  │
│  │  ─────────────────────             │  │
│  │  • Validate card (Luhn)            │  │
│  │  • Encrypt PAN + CVV               │  │
│  │  • Call Mastercard MDES            │  │
│  │  • Get DPAN + cryptogram           │  │
│  └────────────────────────────────────┘  │
│           │                              │
│           │ networkToken: "5123..."      │
│           │ cryptogram: "AjF9..."        │
│           │                              │
│  ┌────────▼────────────────────────────┐  │
│  │  STEP 2: Authorize Payment         │  │
│  │  ─────────────────────             │  │
│  │  • Validate token                  │  │
│  │  • Apply authorization rules       │  │
│  │  • Check amount limits             │  │
│  │  • Generate PSP reference          │  │
│  └────────────────────────────────────┘  │
│           │                              │
│           │ status: AUTHORIZED           │
│           │ pspRef: "PSP-123..."         │
│           │                              │
│  ┌────────▼────────────────────────────┐  │
│  │  STEP 3: Capture Payment           │  │
│  │  ─────────────────────             │  │
│  │  • Mark as captured                │  │
│  │  • Save transaction                │  │
│  │  • Generate capture ref            │  │
│  └────────────────────────────────────┘  │
│           │                              │
└───────────┼──────────────────────────────┘
            │
            │ {
            │   success: true,
            │   status: "COMPLETED",
            │   pspReference: "PSP-123",
            │   authCode: "A8F3B2"
            │ }
            │
       ┌────▼────┐
       │ Agent   │
       └─────────┘
```

---

## 📊 Flujo 2: Tokenización simple

```
┌─────────────┐
│  AI Agent   │
└──────┬──────┘
       │
       │ tokenize_card({
       │   cardNumber: "5123...",
       │   expiryMonth: "12",
       │   expiryYear: "28",
       │   cvv: "123"
       │ })
       │
       ▼
┌────────────────────────────────────┐
│      MCP Server (index.ts)         │
│                                    │
│  Validation.validate()             │
│    ├─ Luhn check ✓                │
│    ├─ Format check ✓              │
│    └─ Mastercard BIN ✓            │
│                                    │
└──────┬─────────────────────────────┘
       │
       ▼
┌────────────────────────────────────┐
│  FieldLevelEncryption              │
│                                    │
│  1. Generate AES-256 session key   │
│  2. Encrypt PAN + CVV with AES     │
│  3. Encrypt key with RSA-2048      │
│  4. Return encrypted payload       │
│                                    │
└──────┬─────────────────────────────┘
       │
       ▼
┌────────────────────────────────────┐
│  MastercardAuth (OAuth 1.0a)       │
│                                    │
│  1. Build OAuth base string        │
│  2. Sign with RSA-SHA256           │
│  3. Generate Auth header           │
│                                    │
└──────┬─────────────────────────────┘
       │
       │ HTTPS POST
       │ Authorization: OAuth ...
       │ Body: { encryptedData, ... }
       │
       ▼
┌────────────────────────────────────┐
│  Mastercard MDES API               │
│  sandbox.api.mastercard.com        │
│                                    │
│  /mdes/digitization/static/1/0/    │
│  tokenize                          │
│                                    │
└──────┬─────────────────────────────┘
       │
       │ Response:
       │ {
       │   tokenUniqueReference,
       │   tokenInfo: {
       │     tokenNumber (DPAN),
       │     tokenExpiry
       │   },
       │   authenticationMethods: {
       │     cryptogram
       │   }
       │ }
       │
       ▼
┌────────────────────────────────────┐
│  MdesClient.parseResponse()        │
│                                    │
│  Extract:                          │
│  • networkToken (DPAN)             │
│  • cryptogram                      │
│  • eci                             │
│  • tokenExpiry                     │
│                                    │
└──────┬─────────────────────────────┘
       │
       │ {
       │   networkToken: "512345******2345",
       │   cryptogram: "AjF9...",
       │   eci: "05",
       │   tokenExpiry: { month, year }
       │ }
       │
       ▼
┌─────────────┐
│  AI Agent   │
└─────────────┘
```

---

## 📊 Flujo 3: Autorización PSP Fake

```
┌─────────────┐
│  AI Agent   │
└──────┬──────┘
       │
       │ psp_authorize({
       │   networkToken: "5123...",
       │   cryptogram: "AjF9...",
       │   eci: "05",
       │   amount: 100.00,
       │   orderId: "ORD-001"
       │ })
       │
       ▼
┌────────────────────────────────────────────┐
│  PSP Fake - Authorization                  │
│                                            │
│  ┌──────────────────────────────────────┐  │
│  │  1. Validate Input                   │  │
│  │  ─────────────────                   │  │
│  │  • Token format ✓                    │  │
│  │  • Luhn check ✓                      │  │
│  │  • ECI valid ✓                       │  │
│  │  • Amount > 0 ✓                      │  │
│  └──────────────────────────────────────┘  │
│              │                              │
│              ▼                              │
│  ┌──────────────────────────────────────┐  │
│  │  2. Check Duplicates                 │  │
│  │  ─────────────────                   │  │
│  │  TransactionStore.getByOrderId()     │  │
│  │                                      │  │
│  │  If exists → Error                   │  │
│  └──────────────────────────────────────┘  │
│              │                              │
│              ▼                              │
│  ┌──────────────────────────────────────┐  │
│  │  3. Authorization Engine             │  │
│  │  ─────────────────────               │  │
│  │  • Check card expiry                 │  │
│  │  • Check last digit rules            │  │
│  │  • Check amount limits               │  │
│  │  • Decide: APPROVE / DECLINE         │  │
│  └──────────────────────────────────────┘  │
│              │                              │
│              ├─ APPROVED                    │
│              │  ├─ Code: 00                 │
│              │  ├─ Auth code: A8F3B2        │
│              │  └─ PSP ref: PSP-123...      │
│              │                              │
│              └─ DECLINED                    │
│                 ├─ Code: 51/05/54/...       │
│                 └─ PSP ref: PSP-123...      │
│                                            │
│  ┌──────────────────────────────────────┐  │
│  │  4. Save Transaction                 │  │
│  │  ─────────────────                   │  │
│  │  TransactionStore.save({             │  │
│  │    pspReference,                     │  │
│  │    orderId,                          │  │
│  │    status: AUTHORIZED/DECLINED,      │  │
│  │    amount,                           │  │
│  │    networkToken,                     │  │
│  │    issuerResponseCode                │  │
│  │  })                                  │  │
│  └──────────────────────────────────────┘  │
│                                            │
└────────────┬───────────────────────────────┘
             │
             │ {
             │   status: "AUTHORIZED",
             │   pspReference: "PSP-123",
             │   authorizationCode: "A8F3B2",
             │   issuerResponseCode: "00",
             │   issuerResponseMessage: "Approved"
             │ }
             │
        ┌────▼────┐
        │ Agent   │
        └─────────┘
```

---

## 📊 Flujo 4: Captura de pago

```
┌─────────────┐
│  AI Agent   │
└──────┬──────┘
       │
       │ psp_capture({
       │   pspReference: "PSP-123..."
       │ })
       │
       ▼
┌────────────────────────────────────────────┐
│  PSP Fake - Capture                        │
│                                            │
│  ┌──────────────────────────────────────┐  │
│  │  1. Find Transaction                 │  │
│  │  ─────────────────                   │  │
│  │  TransactionStore.get(pspRef)        │  │
│  │                                      │  │
│  │  If NOT found → Error                │  │
│  └──────────────────────────────────────┘  │
│              │                              │
│              ▼                              │
│  ┌──────────────────────────────────────┐  │
│  │  2. Validate Status                  │  │
│  │  ─────────────────                   │  │
│  │  If status != AUTHORIZED → Error     │  │
│  │  If already captured → Error         │  │
│  └──────────────────────────────────────┘  │
│              │                              │
│              ▼                              │
│  ┌──────────────────────────────────────┐  │
│  │  3. Validate Amount                  │  │
│  │  ─────────────────                   │  │
│  │  If captureAmount > authorized       │  │
│  │    → Error                           │  │
│  └──────────────────────────────────────┘  │
│              │                              │
│              ▼                              │
│  ┌──────────────────────────────────────┐  │
│  │  4. Mark as Captured                 │  │
│  │  ─────────────────                   │  │
│  │  TransactionStore.markAsCaptured()   │  │
│  │                                      │  │
│  │  Save capture transaction            │  │
│  └──────────────────────────────────────┘  │
│              │                              │
└──────────────┼────────────────────────────┘
               │
               │ {
               │   status: "CAPTURED",
               │   captureReference: "PSP-456...",
               │   amount: 100.00
               │ }
               │
          ┌────▼────┐
          │ Agent   │
          └─────────┘
```

---

## 📊 Flujo 5: Reembolso

```
┌─────────────┐
│  AI Agent   │
└──────┬──────┘
       │
       │ psp_refund({
       │   pspReference: "PSP-123...",
       │   amount: 50.00,
       │   reason: "Customer request"
       │ })
       │
       ▼
┌────────────────────────────────────────────┐
│  PSP Fake - Refund                         │
│                                            │
│  ┌──────────────────────────────────────┐  │
│  │  1. Find Transaction                 │  │
│  │  ─────────────────                   │  │
│  │  TransactionStore.get(pspRef)        │  │
│  └──────────────────────────────────────┘  │
│              │                              │
│              ▼                              │
│  ┌──────────────────────────────────────┐  │
│  │  2. Validate Captured                │  │
│  │  ─────────────────                   │  │
│  │  If NOT captured → Error             │  │
│  └──────────────────────────────────────┘  │
│              │                              │
│              ▼                              │
│  ┌──────────────────────────────────────┐  │
│  │  3. Check Refund Amount              │  │
│  │  ─────────────────                   │  │
│  │  alreadyRefunded = 20                │  │
│  │  authorized = 100                    │  │
│  │  requested = 50                      │  │
│  │                                      │  │
│  │  If (20 + 50) > 100 → Error          │  │
│  └──────────────────────────────────────┘  │
│              │                              │
│              ▼                              │
│  ┌──────────────────────────────────────┐  │
│  │  4. Process Refund                   │  │
│  │  ─────────────────                   │  │
│  │  TransactionStore.addRefund(50)      │  │
│  │                                      │  │
│  │  Save refund transaction             │  │
│  └──────────────────────────────────────┘  │
│              │                              │
└──────────────┼────────────────────────────┘
               │
               │ {
               │   status: "REFUNDED",
               │   refundReference: "PSP-789...",
               │   amount: 50.00
               │ }
               │
          ┌────▼────┐
          │ Agent   │
          └─────────┘
```

---

## 🔀 Decisión de autorización (AuthorizationEngine)

```
                    START
                      │
                      ▼
            ┌─────────────────┐
            │ Check Expiry    │
            └────────┬────────┘
                     │
           ┌─────────┴─────────┐
           │                   │
        Expired             Valid
           │                   │
           ▼                   ▼
      ┌────────┐      ┌──────────────┐
      │  54    │      │ Check Last   │
      │EXPIRED │      │ Digit        │
      └────────┘      └──────┬───────┘
                             │
        ┌────────────────────┼────────────────┐
        │                    │                │
    Digit=0              Digit=1          Digit=2
        │                    │                │
        ▼                    ▼                ▼
   ┌────────┐          ┌────────┐       ┌────────┐
   │   14   │          │   05   │       │   91   │
   │INVALID │          │DO NOT  │       │ISSUER  │
   │  CARD  │          │ HONOR  │       │ DOWN   │
   └────────┘          └────────┘       └────────┘
                             │
                      Other digits
                             │
                             ▼
                   ┌──────────────┐
                   │ Check Amount │
                   └──────┬───────┘
                          │
         ┌────────────────┼────────────────┐
         │                │                │
    Amount > 10k     Amount > 5k      Amount < 0.5
         │           && % 3 == 0           │
         ▼                │                ▼
    ┌────────┐            ▼          ┌────────┐
    │   61   │       ┌────────┐      │   57   │
    │EXCEEDS │       │   51   │      │  NOT   │
    │ LIMIT  │       │INSUFFI.│      │PERMITT.│
    └────────┘       │ FUNDS  │      └────────┘
                     └────────┘
                          │
                      All OK
                          │
                          ▼
                    ┌────────┐
                    │   00   │
                    │APPROVED│
                    │        │
                    │Auth:   │
                    │A8F3B2  │
                    └────────┘
```

---

## 🔒 Flujo de seguridad (Field-Level Encryption)

```
┌──────────────────┐
│  Card Data       │
│  PAN: 5123...    │
│  CVV: 123        │
└────────┬─────────┘
         │
         ▼
┌─────────────────────────────────┐
│  1. Generate Session Key        │
│  ────────────────────           │
│  key = random(32 bytes)         │
│  iv = random(16 bytes)          │
└────────┬────────────────────────┘
         │
         ▼
┌─────────────────────────────────┐
│  2. Encrypt Data (AES-256-CBC)  │
│  ────────────────────           │
│  cipher = AES256(key, iv)       │
│  encrypted = cipher(PAN+CVV)    │
└────────┬────────────────────────┘
         │
         ▼
┌─────────────────────────────────┐
│  3. Encrypt Key (RSA-2048)      │
│  ────────────────────           │
│  publicKey = Mastercard.pem     │
│  encKey = RSA(publicKey, key)   │
└────────┬────────────────────────┘
         │
         ▼
┌─────────────────────────────────┐
│  4. Build Payload               │
│  ────────────────────           │
│  {                              │
│    encryptedData,               │
│    encryptedKey,                │
│    publicKeyFingerprint,        │
│    iv,                          │
│    oaepHashingAlgorithm         │
│  }                              │
└────────┬────────────────────────┘
         │
         │ Payload seguro
         │ (nadie puede leer PAN)
         │
         ▼
┌─────────────────────────────────┐
│  Mastercard MDES API            │
└─────────────────────────────────┘
```

---

**Ver [ARCHITECTURE.md](./ARCHITECTURE.md) para detalles técnicos completos.**
