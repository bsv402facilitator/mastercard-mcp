/**
 * Script para extraer la clave privada WIF desde una seed phrase BIP39
 *
 * Uso: node extract-private-key.js
 */

import { Mnemonic, HD } from '@bsv/sdk';

// Seed phrase proporcionada
const seedPhrase = 'sunset bleak year dune anger adult pond midnight drink muffin lottery expire';

// Address objetivo para verificar
const targetAddress = '1LiSSPcm8tLjCDPqQxCR5oPqvTUkYCpJ86';

console.log('========================================');
console.log('🔑 EXTRACCIÓN DE CLAVE PRIVADA BSV');
console.log('========================================\n');

console.log('Seed Phrase:', seedPhrase);
console.log('Address Objetivo:', targetAddress);
console.log('\n⏳ Procesando...\n');

try {
  // Crear mnemonic desde seed phrase
  const mnemonic = Mnemonic.fromString(seedPhrase);

  // Generar HD Private Key desde el mnemonic
  const seed = mnemonic.toSeed();
  const hdPrivateKey = HD.fromSeed(seed);

  // Paths comunes de derivación BIP44 para Bitcoin/BSV
  const commonPaths = [
    "m/44'/0'/0'/0/0",   // BIP44 Bitcoin - External chain, first address
    "m/44'/0'/0'/0",     // Sin el último nivel
    "m/44'/0'/0'",       // Account level
    "m/0/0",             // Simple derivation
    "m/0",               // First child
    "m",                 // Root
    "m/44'/236'/0'/0/0", // BIP44 BSV specific (coin type 236)
    "m/44'/145'/0'/0/0", // Bitcoin Cash (a veces usado para BSV)
  ];

  console.log('📋 Probando paths de derivación comunes:\n');

  let found = false;

  for (const path of commonPaths) {
    try {
      // Derivar la clave privada para este path
      const derived = hdPrivateKey.derive(path);
      const privateKey = derived.privKey;
      const wif = privateKey.toWif();
      const address = privateKey.toPublicKey().toAddress().toString();

      console.log(`Path: ${path}`);
      console.log(`  Address: ${address}`);

      if (address === targetAddress) {
        console.log(`  ✅ ¡COINCIDENCIA ENCONTRADA!`);
        console.log(`  🔑 WIF: ${wif}\n`);

        console.log('========================================');
        console.log('✅ CLAVE PRIVADA ENCONTRADA');
        console.log('========================================\n');
        console.log('Path de derivación:', path);
        console.log('Address:', address);
        console.log('WIF (Clave Privada):', wif);
        console.log('\n⚠️  IMPORTANTE: Guarda esta clave de forma segura!');
        console.log('========================================\n');

        found = true;
        break;
      } else {
        console.log(`  WIF: ${wif.substring(0, 20)}...`);
        console.log('');
      }
    } catch (error) {
      console.log(`Path: ${path}`);
      console.log(`  ❌ Error: ${error.message}\n`);
    }
  }

  if (!found) {
    console.log('========================================');
    console.log('⚠️  NO SE ENCONTRÓ COINCIDENCIA');
    console.log('========================================\n');
    console.log('La address objetivo no coincide con ningún path común.');
    console.log('Posibles razones:');
    console.log('1. La seed phrase es incorrecta');
    console.log('2. La wallet usa un path de derivación no estándar');
    console.log('3. La address fue generada de otra forma\n');

    console.log('Intenta con el path BIP44 estándar manualmente:');
    const standardDerived = hdPrivateKey.derive("m/44'/0'/0'/0/0");
    const standardWif = standardDerived.privKey.toWif();
    const standardAddress = standardDerived.privKey.toPublicKey().toAddress().toString();

    console.log('\nPath estándar BIP44 (m/44\'/0\'/0\'/0/0):');
    console.log('Address:', standardAddress);
    console.log('WIF:', standardWif);
    console.log('\nSi esta address tiene fondos, úsala en su lugar.\n');
  }

} catch (error) {
  console.error('❌ Error procesando la seed phrase:', error.message);
  console.error('\nStack:', error.stack);
  process.exit(1);
}

console.log('========================================\n');
