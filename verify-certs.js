const { execSync } = require('child_process');
const fs = require('fs');

console.log('🔍 Verificando certificados de Mastercard...\n');

// Verificar signing key
console.log('📝 Signing Key (.p12):');
try {
  const signingInfo = execSync(
    'openssl pkcs12 -in certs/mastercard-signing-key.p12 -passin pass:Mi6iRVtkXPxW6IwZ2i11 -nokeys -clcerts 2>/dev/null | openssl x509 -noout -subject -issuer -dates',
    { encoding: 'utf8' }
  );
  console.log(signingInfo);
} catch (e) {
  console.log('❌ Error al leer signing key');
}

// Verificar encryption cert
console.log('\n🔐 Encryption Certificate (.pem):');
try {
  const encryptInfo = execSync(
    'openssl x509 -in certs/mdes-encryption-cert.pem -noout -subject -issuer -dates',
    { encoding: 'utf8' }
  );
  console.log(encryptInfo);
} catch (e) {
  console.log('❌ Error al leer encryption cert');
}

console.log('\n✅ Si ambos certificados muestran:');
console.log('   - issuer con "mastercard" o "MasterCard"');
console.log('   - Fechas válidas hasta 2026');
console.log('   Entonces los certificados son correctos.');
