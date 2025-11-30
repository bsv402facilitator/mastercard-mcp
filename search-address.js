/**
 * Búsqueda exhaustiva de address en derivación HD
 *
 * Prueba múltiples paths e índices para encontrar la address objetivo
 */

import { Mnemonic, HD } from '@bsv/sdk';

const seedPhrase = 'sunset bleak year dune anger adult pond midnight drink muffin lottery expire';
const targetAddress = '1LiSSPcm8tLjCDPqQxCR5oPqvTUkYCpJ86';

console.log('========================================');
console.log('🔍 BÚSQUEDA EXHAUSTIVA DE ADDRESS');
console.log('========================================\n');
console.log('Target:', targetAddress);
console.log('Seed:', seedPhrase);
console.log('\n⏳ Buscando en múltiples paths e índices...\n');

try {
  const mnemonic = Mnemonic.fromString(seedPhrase);
  const seed = mnemonic.toSeed();
  const hdKey = HD.fromSeed(seed);

  let found = false;

  // Paths base comunes
  const basePaths = [
    "m/44'/0'/0'/0",      // BIP44 Bitcoin external
    "m/44'/0'/0'/1",      // BIP44 Bitcoin internal (change)
    "m/44'/236'/0'/0",    // BIP44 BSV
    "m/44'/145'/0'/0",    // Bitcoin Cash
    "m/0",                // Legacy simple
    "m/44'/0'/0'",        // Account level
  ];

  // Buscar en los primeros 20 índices de cada path
  console.log('📊 Escaneando primeros 20 índices por cada path...\n');

  for (const basePath of basePaths) {
    if (found) break;

    for (let i = 0; i < 20; i++) {
      try {
        const fullPath = `${basePath}/${i}`;
        const derived = hdKey.derive(fullPath);
        const privateKey = derived.privKey;
        const address = privateKey.toPublicKey().toAddress().toString();

        if (address === targetAddress) {
          const wif = privateKey.toWif();

          console.log('✅ ¡ENCONTRADA!');
          console.log('========================================');
          console.log('Path de derivación:', fullPath);
          console.log('Address:', address);
          console.log('WIF:', wif);
          console.log('========================================\n');

          found = true;
          break;
        }

        // Mostrar progreso cada 10 addresses
        if (i % 10 === 0 && i > 0) {
          console.log(`  ${basePath}: Escaneados ${i} índices...`);
        }

      } catch (error) {
        // Silenciar errores de paths inválidos
      }
    }
  }

  if (!found) {
    console.log('\n❌ No se encontró la address en los paths comunes.');
    console.log('\nOpciones:');
    console.log('1. La seed phrase puede ser incorrecta');
    console.log('2. La wallet usa un índice mayor (amplía el rango de búsqueda)');
    console.log('3. La wallet usa un path no estándar');
    console.log('\nAddress del path estándar (m/44\'/0\'/0\'/0/0):');

    const standard = hdKey.derive("m/44'/0'/0'/0/0");
    const standardWif = standard.privKey.toWif();
    const standardAddr = standard.privKey.toPublicKey().toAddress().toString();

    console.log('  Address:', standardAddr);
    console.log('  WIF:', standardWif);
    console.log('\n💡 Puedes usar esta address si tiene fondos.\n');
  }

} catch (error) {
  console.error('❌ Error:', error.message);
  process.exit(1);
}

console.log('========================================\n');
