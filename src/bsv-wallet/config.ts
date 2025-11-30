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
    network: (process.env.BSV_NETWORK as 'mainnet' | 'testnet') || 'mainnet',
    feeRate: parseInt(process.env.BSV_FEE_RATE || '1', 10),
  };
}
