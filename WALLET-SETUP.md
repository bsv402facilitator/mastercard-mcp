# Configuración de Wallet BSV Mainnet

## 🔑 Generar Nueva Wallet

Ejecuta este comando para generar una nueva wallet BSV:

```bash
node -e "const {PrivateKey} = require('@bsv/sdk'); const pk = PrivateKey.fromRandom(); console.log('WIF:', pk.toWif()); console.log('Address:', pk.toPublicKey().toAddress().toString())"
```

Ejemplo de output:
```
WIF: L1aW4aubDFB7yfras2S1mN3bqg9nwySY8nkoLmJebSLD5BWv3ENZ
Address: 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa
```

⚠️ **IMPORTANTE:**
- Guarda el WIF de forma segura - es la clave privada
- Nunca compartas el WIF con nadie
- Si pierdes el WIF, pierdes acceso a los fondos

---

## ⚙️ Configurar .env

Actualiza el archivo `.env` con los valores generados:

```bash
# Reemplaza con tus valores reales
BSV_PRIVATE_KEY=L1aW4aubDFB7yfras2S1mN3bqg9nwySY8nkoLmJebSLD5BWv3ENZ
BSV_SOURCE_ADDRESS=1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa

# Mainnet por defecto (producción)
BSV_NETWORK=mainnet

# Para testing, cambiar a:
# BSV_NETWORK=testnet
```

---

## 💰 Fondear la Wallet

### Mainnet (Producción)
1. Envía BSV real a la address generada
2. Verifica en: https://whatsonchain.com/address/TU_ADDRESS

### Testnet (Testing)
1. Cambia `BSV_NETWORK=testnet` en `.env`
2. Genera una nueva wallet (las addresses de testnet son diferentes)
3. Obtén BSV gratis de un faucet testnet:
   - https://testnet.satoshisvision.network/
   - https://faucet.bitcoincloud.net/

---

## ✅ Verificar Configuración

Ejecuta el test de integración:

```bash
node test-bsv-integration.js
```

Si todo está configurado correctamente, verás:
- ✅ Test 1-3 y 5 pasan
- ✅ Test 4 (Capture) debe completarse exitosamente con TXID

---

## 🔍 Verificar Transacciones

Después de un capture exitoso:

**Mainnet:**
```
https://whatsonchain.com/tx/TU_TXID
```

**Testnet:**
```
https://test.whatsonchain.com/tx/TU_TXID
```

---

## 🔒 Seguridad

- ✅ `.env` está en `.gitignore` - no se commitea
- ⚠️ Nunca compartas tu `BSV_PRIVATE_KEY`
- ⚠️ Usa testnet para desarrollo
- ⚠️ Usa mainnet solo para producción con fondos reales
- ✅ Considera usar hardware wallets para grandes cantidades

---

## 📊 Verificar Balance

Puedes verificar el balance de tu wallet en:

**Mainnet:**
```
https://whatsonchain.com/address/TU_ADDRESS
```

**Testnet:**
```
https://test.whatsonchain.com/address/TU_ADDRESS
```

O via API (WhatsOnChain):
```bash
# Mainnet
curl https://api.whatsonchain.com/v1/bsv/main/address/TU_ADDRESS/balance

# Testnet
curl https://api.whatsonchain.com/v1/bsv/test/address/TU_ADDRESS/balance
```

---

## 🧪 Ejemplo de Flujo Completo

1. **Generar wallet:**
```bash
node -e "const {PrivateKey} = require('@bsv/sdk'); const pk = PrivateKey.fromRandom(); console.log('WIF:', pk.toWif()); console.log('Address:', pk.toPublicKey().toAddress().toString())"
```

2. **Actualizar .env:**
```bash
BSV_PRIVATE_KEY=L1aW4aubDFB7...
BSV_SOURCE_ADDRESS=1A1zP1eP5Q...
BSV_NETWORK=testnet  # Para testing primero
```

3. **Fondear wallet testnet:**
   - Ir a faucet: https://testnet.satoshisvision.network/
   - Pegar tu address y recibir BSV gratis

4. **Compilar y testear:**
```bash
npm run build
node test-bsv-integration.js
```

5. **Verificar en blockchain:**
```
https://test.whatsonchain.com/address/TU_ADDRESS
```

6. **Cuando esté listo para producción:**
```bash
# Cambiar en .env
BSV_NETWORK=mainnet

# Generar nueva wallet para mainnet
# Fondear con BSV real
# Ejecutar tests
```

---

## ❓ FAQ

**P: ¿Puedo usar la misma wallet para mainnet y testnet?**
R: No. Las addresses son diferentes entre mainnet y testnet. Genera wallets separadas.

**P: ¿Cuánto BSV necesito en la wallet?**
R: Depende del volumen de transacciones. Cada capture convierte USD a BSV según el precio actual.

**P: ¿Qué pasa si la wallet se queda sin fondos?**
R: El capture fallará con error de fondos insuficientes. La transacción Mastercard se rechazará.

**P: ¿Cómo veo el log de transacciones BSV?**
R: Revisa `./logs/bsv-transactions.json`

**P: ¿Puedo cambiar el fee rate?**
R: Sí, ajusta `BSV_FEE_RATE` en `.env` (en satoshis por byte). Default: 1

---

**Configurado exitosamente?** Ejecuta `node test-bsv-integration.js` para verificar! 🚀
