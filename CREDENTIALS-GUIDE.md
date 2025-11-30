# Guía de Credenciales - Mastercard Developer Portal

## ✅ Credenciales que ya tienes

```
Consumer Key: t2twETj4JxhVZ0M6KASY3SpT8S_GUsVRXF4NWeQn6bc1ea44!ec462b52ed9a4379adcd12a6bb9834770000000000000000
Password: Mi6iRVtkXPxW6IwZ2i11
Key Alias: defaultsandboxsigningkey
```

---

## 📥 Paso 1: Descargar el Signing Key (.p12)

### En Mastercard Developer Portal:

1. Ve a tu proyecto MDES
2. En la sección **"API Signing Key (OAuth Key)"**
3. Busca la fila de `defaultsandboxsigningkey`
4. Haz clic en el botón de **3 puntos** (⋮) en la columna "Actions"
5. Selecciona **"Download"** o **"Download P12"**
6. Guarda el archivo como `mastercard-signing-key.p12`

**Archivo descargado:** `mastercard-signing-key.p12`

---

## 📥 Paso 2: Descargar el Encryption Certificate (.pem)

### Opción A: Desde la sección "Encryption Keys"

1. En tu proyecto MDES, busca la sección **"Encryption Keys"**
2. Haz clic en **"Download Certificate"** o **"Download Public Key"**
3. Guarda el archivo como `mdes-encryption-cert.pem`

### Opción B: Si no aparece, generarlo

Si no ves la sección de Encryption Keys:

1. Ve a **"Keys & Credentials"**
2. Busca **"Create Encryption Key"** o **"Download Encryption Certificate"**
3. Selecciona **"Public Key"** o **"Certificate"**
4. Formato: **PEM**
5. Descarga y guarda como `mdes-encryption-cert.pem`

**Archivo descargado:** `mdes-encryption-cert.pem`

---

## 📂 Paso 3: Organizar archivos

```bash
# Crear directorio de certificados
mkdir certs

# Mover archivos descargados
# Windows:
move C:\Users\TuUsuario\Downloads\mastercard-signing-key.p12 certs\
move C:\Users\TuUsuario\Downloads\mdes-encryption-cert.pem certs\

# Linux/Mac:
mv ~/Downloads/mastercard-signing-key.p12 certs/
mv ~/Downloads/mdes-encryption-cert.pem certs/
```

Tu estructura debe quedar:

```
mastercard-mcp/
├── certs/
│   ├── mastercard-signing-key.p12
│   └── mdes-encryption-cert.pem
├── src/
├── .env
└── ...
```

---

## ⚙️ Paso 4: Configurar `.env`

Crea el archivo `.env`:

```bash
cp .env.example .env
```

Edita `.env` con estos valores:

```env
# Mastercard API Configuration
MASTERCARD_CONSUMER_KEY=t2twETj4JxhVZ0M6KASY3SpT8S_GUsVRXF4NWeQn6bc1ea44!ec462b52ed9a4379adcd12a6bb9834770000000000000000
MASTERCARD_KEYSTORE_PATH=./certs/mastercard-signing-key.p12
MASTERCARD_KEYSTORE_PASSWORD=Mi6iRVtkXPxW6IwZ2i11
MASTERCARD_API_BASE_URL=https://sandbox.api.mastercard.com

# MDES Configuration
MDES_ENCRYPTION_CERT_PATH=./certs/mdes-encryption-cert.pem
```

---

## ✅ Paso 5: Verificar archivos

```bash
# Verificar que los archivos existen
ls -la certs/

# Deberías ver:
# mastercard-signing-key.p12
# mdes-encryption-cert.pem
```

---

## 🧪 Paso 6: Probar configuración

```bash
# Instalar dependencias
npm install

# Build
npm run build

# Ejecutar
node dist/index.js
```

Si todo está bien, verás:

```
✓ Mastercard MCP Server initialized successfully
✓ Fake PSP initialized successfully
Mastercard Tokenization MCP Server running on stdio
```

---

## ⚠️ Troubleshooting

### Error: "Keystore file not found"

**Causa:** El archivo `.p12` no está en `certs/`

**Solución:**
```bash
# Verifica la ruta
ls certs/mastercard-signing-key.p12

# Si no existe, vuelve a descargarlo del portal
```

---

### Error: "Encryption certificate not found"

**Causa:** El archivo `.pem` no está en `certs/`

**Solución:**
```bash
# Verifica la ruta
ls certs/mdes-encryption-cert.pem

# Si no existe, descárgalo del portal
```

---

### Error: "Invalid keystore password"

**Causa:** Password incorrecto en `.env`

**Solución:**
```env
# Verifica que sea exactamente:
MASTERCARD_KEYSTORE_PASSWORD=Mi6iRVtkXPxW6IwZ2i11
```

---

### Error: "Mastercard API error: 401 Unauthorized"

**Causa:** Consumer Key incorrecto o problema de firma

**Solución:**
1. Verifica que `MASTERCARD_CONSUMER_KEY` sea correcto
2. Verifica que el `.p12` corresponda a ese Consumer Key
3. Verifica que el password sea correcto

---

## 🔐 Seguridad

### ⚠️ NUNCA hagas esto:

❌ Commitear archivos `.p12` o `.pem` a git
❌ Compartir el archivo `.env`
❌ Publicar tu Consumer Key
❌ Compartir el password del keystore

### ✅ SIEMPRE haz esto:

✅ Mantén `certs/` en `.gitignore`
✅ Usa `.env` para credenciales locales
✅ Usa paths absolutos en producción
✅ Rota credenciales regularmente

---

## 📋 Checklist de configuración

- [ ] Consumer Key copiado
- [ ] Password guardado
- [ ] Archivo `.p12` descargado
- [ ] Archivo `.pem` descargado
- [ ] Archivos movidos a `certs/`
- [ ] Archivo `.env` creado
- [ ] Todas las variables configuradas
- [ ] `npm install` ejecutado
- [ ] `npm run build` exitoso
- [ ] Server arranca sin errores

---

## 📞 Si necesitas ayuda

### Mastercard Developer Portal no muestra Encryption Keys

1. Ve a **"Product Configuration"**
2. Selecciona **"MDES Digital Enablement"**
3. Ve a **"Encryption"** o **"Certificates"**
4. Descarga el **Public Key** en formato PEM

### El archivo .p12 pide password al descargar

- Usa el password: `Mi6iRVtkXPxW6IwZ2i11`
- Es el mismo password que aparece en el portal

### Archivo .pem vs .crt

- Si descargaste `.crt`, renómbralo a `.pem`:
  ```bash
  mv certs/certificate.crt certs/mdes-encryption-cert.pem
  ```

---

## 🎯 Próximo paso

Una vez que todo esté configurado, sigue con:

**[QUICK-START.md](./QUICK-START.md)** - Para probarlo con Claude Desktop

---

**Generado con Claude Code** 🤖
