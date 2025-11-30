# Plan: Integración de Wallet BSV en PSP de Test Mastercard

## Resumen Ejecutivo

Integrar una wallet BSV en el PSP fake de Mastercard para que cuando se capture un pago, se envíe automáticamente el equivalente en BSV desde una wallet origen a una wallet destino extraída del campo `merchantId` de la transacción.

## Decisiones de Arquitectura

### Confirmadas:
1. **SDK BSV**: Librería oficial `bsv` (npm package `@bsv/sdk`)
2. **Claves privadas**: Variables de entorno (`.env`)
3. **Conversión USD/BSV**: API de precios en tiempo real (CoinGecko)
4. **Manejo de errores**: Rechazar transacción Mastercard si BSV falla (transaccional)
5. **Integración blockchain**: WhatsOnChain API completamente funcional desde el inicio
6. **Source address**: Configuración manual en `.env` con validación
7. **Timing**: Envío de BSV durante **CAPTURE** (no en authorize)
8. **Destination address**: Extraer del campo `merchantId` en el `psp_authorize` request
9. **Formato destination**: Solo la address BSV sin prefijos
10. **Fallback**: Rechazar transacción si no se proporciona `merchantId` con wallet destino válida

## Arquitectura General

```
┌─────────────────────────────────────────────────┐
│         MCP Server (index.ts)                   │
│   Tools: psp_authorize, psp_capture, etc.      │
└─────────────┬───────────────────────────────────┘
              │
              │ merchantId con BSV address
              ▼
┌─────────────────────────────────────────────────┐
│         FakePSP (psp-client.ts)                 │
│  - authorize(): Valida merchantId como BSV addr │
│  - capture(): Envía BSV + actualiza transaction│
└─────────────┬───────────────────────────────────┘
              │
      ┌───────┴───────┐
      │               │
      ▼               ▼
┌─────────────┐ ┌──────────────────┐
│ BSVPrice    │ │ BSVWalletClient  │
│ Service     │ │ - getUTXOs()     │
│ (CoinGecko) │ │ - sendPayment()  │
│             │ │ - broadcast()    │
└─────────────┘ └────────┬─────────┘
                         │
                         ▼
              ┌──────────────────────┐
              │ WhatsOnChain API     │
              │ - UTXOs              │
              │ - Broadcast TX       │
              │ - Balance            │
              └──────────────────────┘
```

---

## Resumen de Cambios

### Nuevos archivos: 7
- `src/bsv-wallet/types.ts` - Interfaces TypeScript
- `src/bsv-wallet/utils.ts` - Validación de addresses
- `src/bsv-wallet/config.ts` - Carga de configuración
- `src/bsv-wallet/price-service.ts` - API de precios CoinGecko
- `src/bsv-wallet/transaction-logger.ts` - Logger de transacciones
- `src/bsv-wallet/wallet-client.ts` - Cliente BSV + WhatsOnChain
- `test-bsv-integration.js` - Script de pruebas

### Archivos modificados: 5
- `src/psp-fake/types.ts` - Extender Transaction con campos BSV
- `src/psp-fake/validators.ts` - Validar merchantId como BSV address
- `src/psp-fake/psp-client.ts` - Lógica de envío BSV en capture()
- `src/index.ts` - Documentar merchantId en tool schema
- `.env` - Variables de configuración BSV

### Dependencias nuevas: 2
- `@bsv/sdk@^1.1.0` - SDK oficial BSV
- `axios@^1.6.0` - Cliente HTTP para APIs

---

## Orden de Implementación

### Fase 1: Setup (15 min)

**1. Instalar dependencias**
```bash
npm install @bsv/sdk@^1.1.0 axios@^1.6.0
```

**2. Crear estructura de carpetas**
```bash
mkdir src\bsv-wallet
mkdir logs
```

**3. Actualizar `.env`**

Agregar al final del archivo `.env` existente:

```bash
# ============================================
# BSV WALLET
# ============================================

# Clave privada en formato WIF
# Generar con: node -e "const {PrivateKey} = require('@bsv/sdk'); console.log(PrivateKey.fromRandom().toWif())"
BSV_PRIVATE_KEY=your_wif_key_here

# Address de origen (debe coincidir con la private key)
BSV_SOURCE_ADDRESS=your_source_address_here

# Red BSV (testnet o mainnet)
BSV_NETWORK=testnet

# ============================================
# BSV PRICE API
# ============================================

# CoinGecko API Key (opcional para free tier)
COINGECKO_API_KEY=

# Cache TTL en milisegundos (60 segundos)
BSV_PRICE_CACHE_TTL=60000

# ============================================
# BSV SETTINGS
# ============================================

# Fee rate en satoshis por byte
BSV_FEE_RATE=1

# Path para logs
BSV_LOG_PATH=./logs/bsv-transactions.json
```

---

### Fase 2: Módulos BSV (1-2 horas)

#### 4. Crear `src/bsv-wallet/types.ts`

```typescript
export interface BSVConfig {
  privateKey: string;
  sourceAddress: string;
  network: 'mainnet' | 'testnet';
  feeRate: number;
}

export interface BSVPaymentRequest {
  toAddress: string;
  amount: number;  // En BSV
  description?: string;
}

export interface BSVPaymentResult {
  txid: string;
  amount: number;
  fee: number;
  rawTx: string;
  timestamp: string;
}

export interface BSVPriceData {
  bsvUsdPrice: number;
  source: 'coingecko' | 'cache';
  timestamp: string;
}

export interface UTXO {
  txid: string;
  vout: number;
  satoshis: number;
  scriptPubKey: string;
}
```

#### 5. Crear `src/bsv-wallet/utils.ts`

```typescript
import { Address } from '@bsv/sdk';

export function isValidBSVAddress(address: string, network: 'mainnet' | 'testnet' = 'mainnet'): boolean {
  try {
    // Validar formato base58
    if (!/^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(address)) {
      return false;
    }

    // Validar con SDK de BSV
    Address.fromString(address);
    return true;
  } catch {
    return false;
  }
}

export function validateBSVDestination(merchantId: string | undefined, network: 'mainnet' | 'testnet'): string {
  if (!merchantId || merchantId.trim() === '') {
    throw new Error('merchantId is required and must contain a valid BSV address');
  }

  const address = merchantId.trim();

  if (!isValidBSVAddress(address, network)) {
    throw new Error(`Invalid BSV destination address in merchantId: ${address}`);
  }

  return address;
}
```

#### 6. Crear `src/bsv-wallet/config.ts`

```typescript
import { BSVConfig } from './types.js';
import { PrivateKey } from '@bsv/sdk';
import dotenv from 'dotenv';

dotenv.config();

export function loadBSVConfig(): BSVConfig {
  const required = ['BSV_PRIVATE_KEY', 'BSV_SOURCE_ADDRESS'];

  for (const key of required) {
    if (!process.env[key]) {
      throw new Error(`Variable de entorno requerida no encontrada: ${key}`);
    }
  }

  // Validar que la private key sea válida
  try {
    PrivateKey.fromWif(process.env.BSV_PRIVATE_KEY!);
  } catch {
    throw new Error('BSV_PRIVATE_KEY inválida (debe estar en formato WIF)');
  }

  return {
    privateKey: process.env.BSV_PRIVATE_KEY!,
    sourceAddress: process.env.BSV_SOURCE_ADDRESS!,
    network: (process.env.BSV_NETWORK as 'mainnet' | 'testnet') || 'testnet',
    feeRate: parseInt(process.env.BSV_FEE_RATE || '1', 10),
  };
}
```

#### 7. Crear `src/bsv-wallet/price-service.ts`

```typescript
import axios from 'axios';
import { BSVPriceData } from './types.js';

export class BSVPriceService {
  private cache: { price: number; timestamp: number } | null = null;
  private cacheTTL: number;
  private apiKey?: string;

  constructor() {
    this.cacheTTL = parseInt(process.env.BSV_PRICE_CACHE_TTL || '60000', 10);
    this.apiKey = process.env.COINGECKO_API_KEY;
  }

  async getBSVPrice(): Promise<number> {
    // Verificar cache
    if (this.cache && Date.now() - this.cache.timestamp < this.cacheTTL) {
      console.error(`[BSV Price] Usando precio en cache: $${this.cache.price}`);
      return this.cache.price;
    }

    try {
      const url = this.apiKey
        ? `https://api.coingecko.com/api/v3/simple/price?ids=bitcoin-sv&vs_currencies=usd&x_cg_demo_api_key=${this.apiKey}`
        : 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin-sv&vs_currencies=usd';

      const response = await axios.get(url, { timeout: 5000 });
      const price = response.data['bitcoin-sv']?.usd;

      if (!price || typeof price !== 'number' || price <= 0) {
        throw new Error('Precio inválido recibido de CoinGecko');
      }

      // Actualizar cache
      this.cache = { price, timestamp: Date.now() };
      console.error(`[BSV Price] Precio actualizado: $${price}`);

      return price;

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
      console.error(`[BSV Price] Fallo al obtener precio: ${errorMsg}`);
      throw new Error(`API de precio BSV falló: ${errorMsg}`);
    }
  }

  async getPriceWithMetadata(): Promise<BSVPriceData> {
    const wasFromCache = this.cache !== null && Date.now() - this.cache.timestamp < this.cacheTTL;
    const price = await this.getBSVPrice();

    return {
      bsvUsdPrice: price,
      source: wasFromCache ? 'cache' : 'coingecko',
      timestamp: new Date().toISOString(),
    };
  }
}
```

#### 8. Crear `src/bsv-wallet/transaction-logger.ts`

```typescript
import fs from 'fs/promises';
import path from 'path';

interface BSVLogEntry {
  type: 'CAPTURE' | 'REFUND';
  pspReference: string;
  timestamp: string;
  [key: string]: any;
}

export class BSVTransactionLogger {
  private logPath: string;

  constructor() {
    this.logPath = process.env.BSV_LOG_PATH || './logs/bsv-transactions.json';
  }

  async logCapture(data: {
    pspReference: string;
    bsvTxId: string;
    amountUSD: number;
    amountBSV: number;
    exchangeRate: number;
    destinationAddress: string;
  }): Promise<void> {
    const logEntry: BSVLogEntry = {
      type: 'CAPTURE',
      pspReference: data.pspReference,
      timestamp: new Date().toISOString(),
      ...data,
    };

    await this.writeLog(logEntry);
  }

  async logRefund(data: {
    pspReference: string;
    originalBsvTxId?: string;
    refundAmountUSD: number;
    refundAmountBSV?: number;
    reason?: string;
  }): Promise<void> {
    const logEntry: BSVLogEntry = {
      type: 'REFUND',
      pspReference: data.pspReference,
      timestamp: new Date().toISOString(),
      note: 'BSV no devuelto, solo registrado',
      ...data,
    };

    await this.writeLog(logEntry);
  }

  private async writeLog(entry: BSVLogEntry): Promise<void> {
    try {
      let logs: BSVLogEntry[] = [];

      try {
        const content = await fs.readFile(this.logPath, 'utf-8');
        logs = JSON.parse(content);
      } catch {
        await fs.mkdir(path.dirname(this.logPath), { recursive: true });
      }

      logs.push(entry);
      await fs.writeFile(this.logPath, JSON.stringify(logs, null, 2));

      console.error(`[BSV Logger] ${entry.type} registrado: ${entry.pspReference}`);

    } catch (error) {
      console.error(`[BSV Logger] Error al escribir log: ${error}`);
    }
  }
}
```

#### 9. Crear `src/bsv-wallet/wallet-client.ts`

Ver el plan completo para la implementación completa con WhatsOnChain API (~200 líneas).

---

### Fase 3: Integración PSP (1 hora)

#### 10. Modificar `src/psp-fake/types.ts`

Agregar estos campos al final de la interface `Transaction`:

```typescript
export interface Transaction {
  // ... campos existentes ...

  // Campos BSV (agregados)
  bsvDestinationAddress?: string;
  bsvTxId?: string;
  bsvAmount?: number;
  bsvExchangeRate?: number;
  bsvStatus?: 'PENDING' | 'SENT' | 'FAILED';
  bsvTimestamp?: string;
  bsvFee?: number;
  bsvError?: string;
}
```

#### 11. Modificar `src/psp-fake/validators.ts`

Cambiar `merchantId` de opcional a requerido con validación BSV:

```typescript
import { isValidBSVAddress } from '../bsv-wallet/utils.js';

// ... código existente ...

merchantId: z
  .string()
  .min(26)
  .max(35)
  .refine(
    (val) => isValidBSVAddress(val, process.env.BSV_NETWORK as 'mainnet' | 'testnet' || 'testnet'),
    { message: 'merchantId must contain a valid BSV address' }
  ),
```

#### 12. Modificar `src/psp-fake/psp-client.ts`

**a) Agregar imports al inicio:**

```typescript
import { BSVWalletClient } from '../bsv-wallet/wallet-client.js';
import { BSVPriceService } from '../bsv-wallet/price-service.js';
import { BSVTransactionLogger } from '../bsv-wallet/transaction-logger.js';
import { validateBSVDestination } from '../bsv-wallet/utils.js';
```

**b) En método `authorize()` - validar merchantId**
**c) En método `capture()` - enviar BSV**
**d) En método `refund()` - loguear (sin enviar)**

Ver el plan completo para el código detallado de cada método.

---

### Fase 4: Actualizar MCP Server (15 min)

#### 13. Modificar `src/index.ts`

Actualizar la descripción de la tool `psp_authorize`:

```typescript
{
  name: 'psp_authorize',
  description:
    'Autoriza un pago con el PSP fake usando el token de Mastercard. ' +
    'IMPORTANTE: El campo merchantId DEBE contener una BSV address válida ' +
    'donde se enviarán los fondos cuando se capture el pago.',
  inputSchema: {
    // ... propiedades existentes ...
    merchantId: {
      type: 'string',
      description: 'REQUERIDO: BSV destination address. Ejemplo: 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
    },
  },
  required: [
    // ... campos existentes ...
    'merchantId',  // Ahora es requerido
  ],
}
```

#### 14. Compilar

```bash
npm run build
```

---

### Fase 5: Testing (30 min)

#### 15. Crear `test-bsv-integration.js`

Ver el plan completo para el script de testing completo.

#### 16-19. Ejecutar tests

```bash
node test-bsv-integration.js
```

Verificar:
- ✅ Rechaza merchantId inválido
- ✅ Autoriza con merchantId válido
- ✅ Envía BSV al hacer capture
- ✅ TXID visible en WhatsOnChain
- ✅ Log creado en `logs/bsv-transactions.json`

---

## Flujo Transaccional

### Caso de Éxito

```
1. psp_authorize({ merchantId: '1BvBMSE...' })
   → Valida BSV address
   → AuthorizationEngine.decide()
   → Guarda transaction con bsvDestinationAddress
   ← { status: 'AUTHORIZED', pspReference: 'PSP-xxx' }

2. psp_capture({ pspReference: 'PSP-xxx' })
   → Obtiene precio BSV: $47.23
   → Calcula: $100 / $47.23 = 2.117 BSV
   → getUTXOs() vía WhatsOnChain
   → Crea TX BSV firmada
   → Broadcast vía WhatsOnChain
   → Actualiza transaction: bsvTxId, bsvAmount, etc.
   ← { status: 'CAPTURED' }

3. psp_get_transaction({ pspReference: 'PSP-xxx' })
   ← { bsvTxId: 'abc123...', bsvAmount: 2.117, ... }
```

### Caso de Error (merchantId inválido)

```
psp_authorize({ merchantId: 'INVALID' })
  → validateBSVDestination() throws
  → Transaction status='DECLINED', code='57'
  ← { status: 'DECLINED', message: 'Invalid BSV address' }
```

### Caso de Error (BSV falla en capture)

```
psp_capture({ pspReference: 'PSP-xxx' })
  → Validaciones OK
  → CoinGecko timeout
  → transaction.bsvStatus = 'FAILED'
  → throw Error('BSV payment failed...')
  ← Error: "BSV payment failed, capture rejected: ..."

Transaction queda AUTHORIZED (no capturada)
```

---

## Consideraciones

### Seguridad

- NUNCA commitear `.env` con claves reales
- Usar testnet durante desarrollo
- Validar todas las addresses BSV
- Implementar rate limiting en producción

### Performance

- Cache de precios: 60 segundos
- Timeout API precios: 5s
- Timeout WhatsOnChain: 10s
- No hay reintentos (fail fast)

### Limitaciones

- Refunds NO devuelven BSV (solo logging)
- Sin verificación de confirmaciones blockchain
- Sin soporte multi-sig/HD wallets
- Sin fee bumping (RBF)

---

## Referencias

- [BSV TypeScript SDK](https://github.com/bitcoin-sv/ts-sdk)
- [CoinGecko API](https://www.coingecko.com/en/api)
- [WhatsOnChain API](https://developers.whatsonchain.com)
- [WhatsOnChain Testnet Explorer](https://test.whatsonchain.com)

---

**Plan completo y ejecutable.** Cada fase está diseñada para ser implementada de forma incremental y testeable.
