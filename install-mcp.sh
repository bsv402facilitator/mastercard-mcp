#!/bin/bash
# Script de instalación del MCP en Claude Desktop
# Bash script para Linux/Mac

# Colores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${CYAN}========================================${NC}"
echo -e "${CYAN}  Mastercard Payment MCP - Installer  ${NC}"
echo -e "${CYAN}========================================${NC}"
echo ""

# Detectar OS y ruta de configuración
if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    CLAUDE_CONFIG="$HOME/Library/Application Support/Claude/claude_desktop_config.json"
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    # Linux
    CLAUDE_CONFIG="$HOME/.config/Claude/claude_desktop_config.json"
else
    echo -e "${RED}Sistema operativo no soportado${NC}"
    exit 1
fi

echo -e "${YELLOW}1. Verificando instalación de Claude Desktop...${NC}"

if [ ! -f "$CLAUDE_CONFIG" ]; then
    echo -e "${RED}   ⚠️  Archivo de configuración no encontrado${NC}"
    echo -e "${YELLOW}   Creando nuevo archivo de configuración...${NC}"

    # Crear directorio si no existe
    mkdir -p "$(dirname "$CLAUDE_CONFIG")"

    # Crear archivo vacío
    echo '{}' > "$CLAUDE_CONFIG"
    echo -e "${GREEN}   ✅ Archivo de configuración creado${NC}"
else
    echo -e "${GREEN}   ✅ Claude Desktop encontrado${NC}"
fi

echo ""

# Obtener ruta absoluta del proyecto
PROJECT_PATH="$(pwd)"
DIST_PATH="$PROJECT_PATH/dist/index.js"
CERTS_PATH="$PROJECT_PATH/certs"

echo -e "${YELLOW}2. Verificando archivos del proyecto...${NC}"

# Verificar que existe dist/index.js
if [ ! -f "$DIST_PATH" ]; then
    echo -e "${RED}   ❌ No se encuentra dist/index.js${NC}"
    echo -e "${YELLOW}   Ejecuta primero: npm run build${NC}"
    exit 1
fi
echo -e "${GREEN}   ✅ MCP Server compilado encontrado${NC}"

# Verificar certificados
SIGNING_KEY="$CERTS_PATH/mastercard-signing-key.p12"
ENCRYPTION_CERT="$CERTS_PATH/mdes-encryption-cert.pem"

if [ ! -f "$SIGNING_KEY" ]; then
    echo -e "${RED}   ❌ No se encuentra mastercard-signing-key.p12${NC}"
    echo -e "${YELLOW}   Descarga el certificado del portal de Mastercard${NC}"
    exit 1
fi
echo -e "${GREEN}   ✅ Signing Key encontrado${NC}"

if [ ! -f "$ENCRYPTION_CERT" ]; then
    echo -e "${RED}   ❌ No se encuentra mdes-encryption-cert.pem${NC}"
    echo -e "${YELLOW}   Descarga el certificado del portal de Mastercard${NC}"
    exit 1
fi
echo -e "${GREEN}   ✅ Encryption Certificate encontrado${NC}"

echo ""

# Leer .env para obtener credenciales
echo -e "${YELLOW}3. Leyendo credenciales de .env...${NC}"

ENV_PATH="$PROJECT_PATH/.env"
if [ ! -f "$ENV_PATH" ]; then
    echo -e "${RED}   ❌ No se encuentra archivo .env${NC}"
    echo -e "${YELLOW}   Copia .env.example a .env y configúralo${NC}"
    exit 1
fi

# Leer variables de .env
export $(grep -v '^#' "$ENV_PATH" | xargs)

if [ -z "$MASTERCARD_CONSUMER_KEY" ]; then
    echo -e "${RED}   ❌ MASTERCARD_CONSUMER_KEY no encontrado en .env${NC}"
    exit 1
fi

if [ -z "$MASTERCARD_KEYSTORE_PASSWORD" ]; then
    echo -e "${RED}   ❌ MASTERCARD_KEYSTORE_PASSWORD no encontrado en .env${NC}"
    exit 1
fi

echo -e "${GREEN}   ✅ Credenciales encontradas${NC}"
echo ""

# Actualizar configuración de Claude
echo -e "${YELLOW}4. Actualizando configuración de Claude Desktop...${NC}"

# Crear JSON con la configuración
CONFIG_JSON=$(cat <<EOF
{
  "mcpServers": {
    "mastercard-payment": {
      "command": "node",
      "args": ["$DIST_PATH"],
      "env": {
        "MASTERCARD_CONSUMER_KEY": "$MASTERCARD_CONSUMER_KEY",
        "MASTERCARD_KEYSTORE_PATH": "$SIGNING_KEY",
        "MASTERCARD_KEYSTORE_PASSWORD": "$MASTERCARD_KEYSTORE_PASSWORD",
        "MASTERCARD_API_BASE_URL": "https://sandbox.api.mastercard.com",
        "MDES_ENCRYPTION_CERT_PATH": "$ENCRYPTION_CERT"
      }
    }
  }
}
EOF
)

# Si el archivo ya tiene contenido, hacer merge, sino crear nuevo
if [ -s "$CLAUDE_CONFIG" ]; then
    # Usar jq si está disponible
    if command -v jq &> /dev/null; then
        TEMP_CONFIG=$(mktemp)
        jq --argjson new "$CONFIG_JSON" '.mcpServers["mastercard-payment"] = $new.mcpServers["mastercard-payment"]' "$CLAUDE_CONFIG" > "$TEMP_CONFIG"
        mv "$TEMP_CONFIG" "$CLAUDE_CONFIG"
    else
        # Si no hay jq, sobrescribir (advertencia)
        echo -e "${YELLOW}   ⚠️  jq no encontrado, sobrescribiendo configuración${NC}"
        echo "$CONFIG_JSON" > "$CLAUDE_CONFIG"
    fi
else
    echo "$CONFIG_JSON" > "$CLAUDE_CONFIG"
fi

echo -e "${GREEN}   ✅ Configuración actualizada${NC}"
echo ""

# Mostrar resumen
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  ✅ INSTALACIÓN COMPLETADA${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${CYAN}📋 Configuración:${NC}"
echo -e "   • MCP Name: mastercard-payment"
echo -e "   • Config File: $CLAUDE_CONFIG"
echo -e "   • MCP Path: $DIST_PATH"
echo ""
echo -e "${CYAN}🎯 Próximos pasos:${NC}"
echo -e "   1. Reinicia Claude Desktop completamente"
echo -e "   2. Abre una nueva conversación"
echo -e "   3. El MCP debería cargarse automáticamente"
echo ""
echo -e "${CYAN}🧪 Prueba con:${NC}"
echo -e '   "Quiero hacer un pago de \$49.99 USD"'
echo ""
echo -e "${CYAN}📚 Documentación completa en:${NC}"
echo -e "   • AGENT-PROMPT.md - Prompt para el agente"
echo -e "   • TEST-CARDS.md - Tarjetas de prueba"
echo -e "   • EXAMPLES.md - Ejemplos de uso"
echo ""

# Preguntar si desea ver la configuración
read -p "¿Deseas ver la configuración generada? (s/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Ss]$ ]]; then
    echo ""
    echo -e "${CYAN}Configuración guardada:${NC}"
    cat "$CLAUDE_CONFIG"
    echo ""
fi

echo -e "${CYAN}========================================${NC}"
echo -e "${CYAN}  ¡Instalación finalizada con éxito!  ${NC}"
echo -e "${CYAN}========================================${NC}"
