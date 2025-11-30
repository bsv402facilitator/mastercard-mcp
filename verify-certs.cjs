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

  if (signingInfo.includes('mastercard') || signingInfo.includes('MasterCard')) {
    console.log('✅ Certificado oficial de Mastercard');
  } else {
    console.log('⚠️  NO parece ser un certificado oficial de Mastercard');
  }
} catch (e) {
  console.log('❌ Error al leer signing key:', e.message);
}

// Verificar encryption cert
console.log('\n🔐 Encryption Certificate (.pem):');
try {
  const encryptInfo = execSync(
    'openssl x509 -in certs/mdes-encryption-cert.pem -noout -subject -issuer -dates',
    { encoding: 'utf8' }
  );
  console.log(encryptInfo);

  if (encryptInfo.includes('mastercard') || encryptInfo.includes('MasterCard')) {
    console.log('✅ Certificado oficial de Mastercard');
  } else {
    console.log('⚠️  NO parece ser un certificado oficial de Mastercard');
  }
} catch (e) {
  console.log('❌ Error al leer encryption cert:', e.message);
}

console.log('\n' + '='.repeat(60));
console.log('📋 RESUMEN:');
console.log('='.repeat(60));
console.log('✅ Los certificados deben:');
console.log('   1. Tener issuer con "MasterCard" en el nombre');
console.log('   2. Ser válidos hasta 2026');
console.log('   3. NO tener issuer="CN=CA" (eso es autofirmado)');
console.log('\n💡 Si ves "CN=CA", necesitas descargar los certificados');
console.log('   oficiales desde el Mastercard Developer Portal.');
