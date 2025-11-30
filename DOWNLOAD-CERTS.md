# 📥 Guía para Descargar Certificados de Mastercard

## 🎯 Tienes que descargar 2 archivos

### 1️⃣ Signing Key (.p12) - OAuth Authentication

**Ubicación en el portal:**
- Sección: **"API Signing Key (OAuth Key)"**
- Fila: `defaultsandboxsigningkey`

**Pasos:**

1. En la fila de `defaultsandboxsigningkey`, busca la columna **"Actions"**
2. Haz clic en el botón de **3 puntos verticales** (⋮) o **"ellipsis"**
3. En el menú desplegable, selecciona **"Download"** o **"Download P12"**
4. Se descargará un archivo llamado algo como:
   - `defaultsandboxsigningkey.p12`
   - O `mastercard-production-sandbox.p12`
   - O similar

**⚠️ IMPORTANTE:**
- Cuando descargues el .p12, puede pedirte una contraseña
- Usa: `Mi6iRVtkXPxW6IwZ2i11` (la que aparece en "Password")
- Si no pide contraseña al descargar, la necesitarás al usarlo

**Renombrar archivo descargado:**

Una vez descargado, renómbralo a:
```
mastercard-signing-key.p12
```

---

### 2️⃣ Encryption Certificate (.pem) - Field Encryption

**Ubicación en el portal:**
- Sección: **"Payload Encryption key"**

**Pasos:**

1. En la sección **"Payload Encryption key"**
2. Busca la fila con el **Key ID** (debería haber al menos una)
3. En la columna **"Actions"**, haz clic en el botón **3 puntos** (⋮)
4. Selecciona **"Download"** o **"Download Certificate"** o **"Download Public Key"**

**Opciones que podrías ver:**
- Download Certificate (PEM)
- Download Public Key
- Export Public Key

**Selecciona cualquiera que diga:**
- PEM
- Public Key
- Certificate

**⚠️ Si no ves ninguna clave de encriptación:**

1. Haz clic en el botón **"Add a key"** (en la sección Payload Encryption key)
2. Selecciona **"Create new key"**
3. Formato: **PEM**
4. Haz clic en **"Generate"** o **"Create"**
5. Luego descarga el certificado público

**Renombrar archivo descargado:**

Una vez descargado, renómbralo a:
```
mdes-encryption-cert.pem
```

---

## 📂 Dónde colocar los archivos

```bash
# Mover a la carpeta certs/
# Windows (PowerShell):
Move-Item "C:\Users\TuUsuario\Downloads\*.p12" "D:\programacion\bsv\mastercard-mcp\certs\mastercard-signing-key.p12"
Move-Item "C:\Users\TuUsuario\Downloads\*.pem" "D:\programacion\bsv\mastercard-mcp\certs\mdes-encryption-cert.pem"

# Windows (CMD):
move C:\Users\TuUsuario\Downloads\*.p12 D:\programacion\bsv\mastercard-mcp\certs\mastercard-signing-key.p12
move C:\Users\TuUsuario\Downloads\*.pem D:\programacion\bsv\mastercard-mcp\certs\mdes-encryption-cert.pem
```

O simplemente:
1. Abre tu carpeta de **Downloads**
2. Busca el archivo `.p12` recién descargado
3. Cópialo a: `D:\programacion\bsv\mastercard-mcp\certs\`
4. Renómbralo a: `mastercard-signing-key.p12`
5. Repite con el archivo `.pem` → `mdes-encryption-cert.pem`

---

## ✅ Verificar que los archivos están

```bash
# Ejecuta en terminal:
dir D:\programacion\bsv\mastercard-mcp\certs

# Deberías ver:
# - mastercard-signing-key.p12
# - mdes-encryption-cert.pem
```

---

## 🔄 Si el botón "Download" no aparece

### Para Signing Key (.p12):

**Opción alternativa - Crear nuevo si no puedes descargar:**

1. En "API Signing Key", haz clic en **"Add a key"**
2. Ingresa:
   - **Key alias:** `production-key` (o el que quieras)
   - **Password:** Elige uno seguro (anótalo!)
3. Haz clic en **"Generate"** o **"Create"**
4. **Inmediatamente descarga el .p12** (solo puedes hacerlo una vez)
5. Guarda el Consumer Key nuevo que te muestre
6. Actualiza tu `.env` con el nuevo Consumer Key y password

### Para Encryption Certificate (.pem):

**Si no hay ninguna clave de encriptación:**

1. Haz clic en **"Add a key"** en la sección "Payload Encryption key"
2. Tipo: **Encryption Key**
3. Formato: **PEM**
4. Haz clic en **"Create"**
5. Descarga el certificado público (.pem)

---

## 📸 Capturas de pantalla útiles

### Busca estos botones:

**En "API Signing Key":**
```
┌─────────────────────────────────────────┐
│ defaultsandboxsigningkey | ... | ⋮    │ ← Haz clic aquí
│                                         │
│ Actions:                                │
│   • View Details                        │
│   • Download          ← Selecciona esto│
│   • Revoke                             │
└─────────────────────────────────────────┘
```

**En "Payload Encryption key":**
```
┌─────────────────────────────────────────┐
│ Key-ID-123... | Enabled | ⋮            │ ← Haz clic aquí
│                                         │
│ Actions:                                │
│   • Download Certificate  ← Selecciona │
│   • Revoke                             │
└─────────────────────────────────────────┘
```

---

## ⚠️ IMPORTANTE - Seguridad

**NUNCA hagas:**
- ❌ Compartir los archivos .p12 o .pem públicamente
- ❌ Subirlos a GitHub
- ❌ Enviarlos por email sin encriptar
- ❌ Compartir las contraseñas

**SIEMPRE:**
- ✅ Guárdalos en lugar seguro
- ✅ Haz backup encriptado
- ✅ Úsalos solo en tu máquina local o servidor seguro

---

## ❓ Si tienes problemas

### "No veo el botón de 3 puntos"

- Intenta hacer clic en la fila completa primero
- Puede que se expanda y aparezcan más opciones

### "No aparece opción de Download"

- Verifica que el key esté **Enabled**
- Puede que necesites crear un nuevo key

### "El archivo .p12 pide contraseña al abrir"

- Usa: `Mi6iRVtkXPxW6IwZ2i11`
- Es la misma que aparece en el portal como "Password"

### "No sé cuál archivo es el .pem"

- Busca un archivo que termine en `.pem`
- O un archivo llamado `certificate.crt` (puedes renombrarlo a .pem)
- O que diga "public key"

---

## ✅ Una vez descargados

```bash
# Verificar archivos
cd D:\programacion\bsv\mastercard-mcp
dir certs

# Deberías ver:
# mastercard-signing-key.p12  (1-3 KB)
# mdes-encryption-cert.pem    (1-2 KB)

# Probar el sistema
npm run build
node test-psp.js
```

---

## 🎯 Siguiente paso

Una vez tengas ambos archivos en `certs/`:

👉 **[NEXT-STEPS.md](./NEXT-STEPS.md)** - Ejecutar tests completos

---

**¿Necesitas ayuda?**
Dime en qué paso estás y te ayudo específicamente.
