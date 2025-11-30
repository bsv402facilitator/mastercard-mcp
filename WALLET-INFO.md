# 🔑 Información de Wallet BSV Configurada

## ✅ Wallet Derivada de Seed Phrase

**Seed Phrase:**
```
sunset bleak year dune anger adult pond midnight drink muffin lottery expire
```

---

## 📊 Derivación BIP44 Estándar

**Path de derivación:** `m/44'/0'/0'/0/0`

**Address BSV Mainnet:**
```
1G8JkEs2RQVUusK3THaJaoZUFWbqiwdpL2
```

**Private Key (WIF):**
```
Ky6MZPvLZTeaxS3g7hCse5RzurTUbB86SuSgGcQuDbwpCNFsYevM
```

---

## ⚙️ Configuración en .env

La wallet ya está configurada en el archivo `.env`:

```bash
BSV_PRIVATE_KEY=Ky6MZPvLZTeaxS3g7hCse5RzurTUbB86SuSgGcQuDbwpCNFsYevM
BSV_SOURCE_ADDRESS=1G8JkEs2RQVUusK3THaJaoZUFWbqiwdpL2
BSV_NETWORK=mainnet
```

---

## 🔍 Verificación

**Ver balance en blockchain:**
```
https://whatsonchain.com/address/1G8JkEs2RQVUusK3THaJaoZUFWbqiwdpL2
```

**Verificar via API:**
```bash
curl https://api.whatsonchain.com/v1/bsv/main/address/1G8JkEs2RQVUusK3THaJaoZUFWbqiwdpL2/balance
```

---

## ⚠️ Nota sobre la Address Objetivo

La address `1LiSSPcm8tLjCDPqQxCR5oPqvTUkYCpJ86` que mencionaste **NO** se deriva de esta seed phrase usando paths estándar BIP44.

**Posibles razones:**
1. La seed phrase no corresponde a esa address
2. Esa address usa un path de derivación no estándar
3. Esa address fue generada de otra forma (no HD)

**Scripts de búsqueda incluidos:**
- `extract-private-key.js` - Extrae claves de seed phrase
- `search-address.js` - Búsqueda exhaustiva de address

Se probaron estos paths sin encontrar coincidencia:
- `m/44'/0'/0'/0/0` hasta `m/44'/0'/0'/0/19` (BIP44 Bitcoin)
- `m/44'/0'/0'/1/0` hasta `m/44'/0'/0'/1/19` (BIP44 change)
- `m/44'/236'/0'/0/0` hasta `m/44'/236'/0'/0/19` (BIP44 BSV)
- `m/44'/145'/0'/0/0` hasta `m/44'/145'/0'/0/19` (Bitcoin Cash)
- `m/0/0` hasta `m/0/19` (Simple)
- `m/44'/0'/0'/0` hasta `m/44'/0'/0'/19` (Account level)

---

## 💰 Fondear la Wallet

Para que el PSP funcione completamente, necesitas enviar BSV a:

```
1G8JkEs2RQVUusK3THaJaoZUFWbqiwdpL2
```

**Cantidad recomendada:**
- Testnet: Obtener de faucet (gratis)
- Mainnet: Según volumen esperado de transacciones

**Ejemplo de cálculo:**
- Si procesas $100 USD y BSV está a $50, necesitas ~2.1 BSV por transacción
- Agrega 10-20% extra para fees

---

## 🧪 Estado Actual

✅ Wallet configurada correctamente
✅ Private key válida
✅ Address derivada de seed phrase
⏳ Pendiente fondear wallet

**Próximo paso:** Enviar BSV a la address para activar el flujo completo.

---

## 🔒 Seguridad

⚠️ **IMPORTANTE:**
- La seed phrase y WIF están ahora en `.env`
- `.env` está en `.gitignore` (no se commitea)
- Nunca compartas estos valores públicamente
- Considera usar diferentes wallets para dev/prod
- Para testing, usa testnet

---

## 📝 Notas Técnicas

**Formato de clave:**
- WIF (Wallet Import Format): Estándar para BSV
- Comienza con `K` o `L` (compressed keys)
- 52 caracteres en base58

**Path BIP44:**
- `m/44'` = Propósito (BIP44)
- `/0'` = Coin type (Bitcoin/BSV)
- `/0'` = Account (first account)
- `/0` = Chain (external, no change)
- `/0` = Address index (first address)

---

**Generado:** 2025-11-30
**SDK:** @bsv/sdk v1.1.0
